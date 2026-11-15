import { eRecorde, proximaSessao, seriesIniciais } from '../logica/treino'
import { db, type ExercicioDoTreino, type Serie, type SessaoModelo, type Treino } from './db'
import { listarSessoes } from './operacoes'

export type Escolha = { tipo: 'sessao'; sessaoId: number } | { tipo: 'bjj' } | { tipo: 'descanso' }

/** O exercício realmente feito: o substituto, se houve substituição. */
export const exercicioEfetivo = (item: ExercicioDoTreino) =>
  item.estado === 'substituido' && item.substitutoId != null ? item.substitutoId : item.exercicioId

// ---------- Leitura ----------

export function seriesDoDia(data: string, exercicioId: number): Promise<Serie[]> {
  return db.series.where('[exercicioId+data]').equals([exercicioId, data]).sortBy('ordem')
}

/** Séries confirmadas da última vez que o exercício foi feito antes de `antesDe`. */
export async function ultimaVez(exercicioId: number, antesDe: string): Promise<Serie[]> {
  const anteriores = await db.series
    .where('[exercicioId+data]')
    .between([exercicioId, ''], [exercicioId, antesDe], true, false)
    .filter((s) => s.confirmada)
    .toArray()
  const ultimaData = anteriores.reduce((max, s) => (s.data > max ? s.data : max), '')
  return anteriores.filter((s) => s.data === ultimaData).sort((x, y) => x.ordem - y.ordem)
}

/** Sessão sugerida para um dia: a seguinte à última sessão feita antes dele. */
export async function sugerirSessao(data: string): Promise<SessaoModelo | undefined> {
  const ultimo = await db.treinos
    .where('data')
    .below(data)
    .reverse()
    .filter((t) => t.tipo === 'sessao' && t.feito)
    .first()
  return proximaSessao(await listarSessoes(), ultimo?.sessaoModeloId)
}

// ---------- Começar o treino do dia ----------

async function criarSeries(data: string, exercicioId: number, seriesAlvo: number): Promise<void> {
  const iniciais = seriesIniciais(seriesAlvo, await ultimaVez(exercicioId, data))
  await db.series.bulkAdd(
    iniciais.map((s, ordem) => ({ ...s, data, exercicioId, ordem, confirmada: false, recorde: false })),
  )
}

function apagarSeries(data: string, exercicioId: number) {
  return db.series.where('[exercicioId+data]').equals([exercicioId, data]).delete()
}

/** Cria (ou troca) o treino do dia. As notas mantêm-se; as séries são refeitas. */
export async function iniciarTreino(data: string, escolha: Escolha): Promise<void> {
  await db.transaction('rw', db.treinos, db.series, db.sessoesModelo, async () => {
    const anterior = await db.treinos.get(data)
    await db.series.where('data').equals(data).delete()
    const base = { data, notas: anterior?.notas ?? '', feito: false, exercicios: [] }

    if (escolha.tipo !== 'sessao') {
      await db.treinos.put({ ...base, tipo: escolha.tipo })
      return
    }
    const modelo = await db.sessoesModelo.get(escolha.sessaoId)
    if (!modelo) throw new Error('Essa sessão já não existe.')
    await db.treinos.put({
      ...base,
      tipo: 'sessao',
      sessaoModeloId: modelo.id,
      nomeSessao: modelo.nome,
      exercicios: modelo.exercicios.map((p) => ({ ...p, estado: 'feito' })),
    })
    for (const p of modelo.exercicios) await criarSeries(data, p.exercicioId, p.seriesAlvo)
  })
}

export async function removerTreino(data: string): Promise<void> {
  await db.transaction('rw', db.treinos, db.series, async () => {
    await db.series.where('data').equals(data).delete()
    await db.treinos.delete(data)
  })
}

export async function guardarTreino(data: string, alteracoes: Partial<Pick<Treino, 'notas' | 'feito'>>) {
  await db.treinos.update(data, alteracoes)
}

// ---------- Séries ----------

async function atualizarFeito(data: string): Promise<void> {
  const treino = await db.treinos.get(data)
  if (treino?.tipo !== 'sessao') return
  const confirmadas = await db.series.where('data').equals(data).filter((s) => s.confirmada).count()
  await db.treinos.update(data, { feito: confirmadas > 0 })
}

async function avaliarRecorde(serie: Serie): Promise<boolean> {
  if (!serie.confirmada) return false
  const historico = await db.series
    .where('[exercicioId+data]')
    .between([serie.exercicioId, ''], [serie.exercicioId, serie.data], true, true)
    .filter((h) => h.id !== serie.id)
    .toArray()
  return eRecorde(serie, historico)
}

/** Altera uma série e devolve se ela ficou marcada como recorde. */
async function mudarSerie(id: number, alteracoes: Partial<Serie>): Promise<boolean> {
  return db.transaction('rw', db.series, db.treinos, async () => {
    const atual = await db.series.get(id)
    if (!atual) return false
    const nova = { ...atual, ...alteracoes }
    nova.recorde = await avaliarRecorde(nova)
    await db.series.put(nova)
    await atualizarFeito(nova.data)
    return nova.recorde
  })
}

export const atualizarSerie = (id: number, alteracoes: Partial<Pick<Serie, 'kg' | 'reps' | 'rpe' | 'tipo'>>) =>
  mudarSerie(id, alteracoes)

export const confirmarSerie = (id: number, confirmada: boolean) => mudarSerie(id, { confirmada })

/** Nova série no fim, com os valores da série anterior. */
export async function adicionarSerie(data: string, exercicioId: number): Promise<void> {
  await db.transaction('rw', db.series, async () => {
    const series = await seriesDoDia(data, exercicioId)
    const ultima = series[series.length - 1]
    await db.series.add({
      data,
      exercicioId,
      ordem: ultima ? ultima.ordem + 1 : 0,
      kg: ultima?.kg,
      reps: ultima?.reps,
      rpe: ultima?.rpe,
      tipo: 'normal',
      confirmada: false,
      recorde: false,
    })
  })
}

export async function removerUltimaSerie(data: string, exercicioId: number): Promise<void> {
  await db.transaction('rw', db.series, db.treinos, async () => {
    const series = await seriesDoDia(data, exercicioId)
    const ultima = series[series.length - 1]
    if (!ultima) return
    await db.series.delete(ultima.id!)
    await atualizarFeito(data)
  })
}

// ---------- Saltar e substituir ----------

async function mudarExercicio(
  data: string,
  indice: number,
  novo: (item: ExercicioDoTreino) => ExercicioDoTreino,
): Promise<void> {
  await db.transaction('rw', db.treinos, db.series, async () => {
    const treino = await db.treinos.get(data)
    const item = treino?.exercicios[indice]
    if (!treino || !item) return
    await apagarSeries(data, exercicioEfetivo(item))
    const alterado = novo(item)
    await db.treinos.update(data, {
      exercicios: treino.exercicios.map((e, i) => (i === indice ? alterado : e)),
    })
    if (alterado.estado !== 'saltado') await criarSeries(data, exercicioEfetivo(alterado), alterado.seriesAlvo)
    await atualizarFeito(data)
  })
}

const semSubstituto = ({ substitutoId: _fora, ...resto }: ExercicioDoTreino) => resto

export const saltarExercicio = (data: string, indice: number) =>
  mudarExercicio(data, indice, (item) => ({ ...semSubstituto(item), estado: 'saltado' }))

/** Desfaz o "saltado" ou a substituição e volta ao exercício planeado. */
export const reporExercicio = (data: string, indice: number) =>
  mudarExercicio(data, indice, (item) => ({ ...semSubstituto(item), estado: 'feito' }))

export const substituirExercicio = (data: string, indice: number, substitutoId: number) =>
  mudarExercicio(data, indice, (item) => ({ ...item, estado: 'substituido', substitutoId }))
