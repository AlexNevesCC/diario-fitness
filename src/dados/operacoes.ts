import { hoje, somarDias } from '../datas'
import { tipoDiaPredefinido } from '../logica/macros'
import { db, type Definicoes, type SessaoModelo } from './db'

// ---------- Definições ----------

export const DEFINICOES_INICIAIS: Definicoes = {
  metas: {
    normal: { kcal: 1700, proteina: 220 },
    refeed: { kcal: 2500 },
  },
  diaRefeed: 0,
  kcalAbaixoPct: 10,
  kcalAcimaPct: 5,
  proteinaMinPct: 95,
  outrosPct: 10,
}

export async function lerDefinicoes(): Promise<Definicoes> {
  const guardadas = await db.definicoes.get('app')
  if (!guardadas) return structuredClone(DEFINICOES_INICIAIS)
  const { chave: _chave, ...resto } = guardadas
  return { ...structuredClone(DEFINICOES_INICIAIS), ...resto }
}

export async function guardarDefinicoes(alteracoes: Partial<Definicoes>): Promise<void> {
  await db.transaction('rw', db.definicoes, async () => {
    const atuais = await lerDefinicoes()
    await db.definicoes.put({ ...atuais, ...alteracoes, chave: 'app' })
  })
}

// ---------- Biblioteca de exercícios ----------

async function validarNome(nome: string, ignorarId?: number): Promise<string> {
  const limpo = nome.trim()
  if (!limpo) throw new Error('Escreve um nome.')
  const todos = await db.exercicios.toArray()
  const repetido = todos.some(
    (e) => e.id !== ignorarId && e.nome.toLocaleLowerCase('pt-PT') === limpo.toLocaleLowerCase('pt-PT'),
  )
  if (repetido) throw new Error(`Já existe um exercício chamado "${limpo}".`)
  return limpo
}

export async function adicionarExercicio(nome: string, exemplo = false): Promise<number> {
  const limpo = await validarNome(nome)
  return db.exercicios.add({ nome: limpo, arquivado: false, ...(exemplo ? { exemplo } : {}) })
}

export async function renomearExercicio(id: number, nome: string): Promise<void> {
  const limpo = await validarNome(nome, id)
  await db.exercicios.update(id, { nome: limpo })
}

export async function arquivarExercicio(id: number, arquivado: boolean): Promise<void> {
  await db.exercicios.update(id, { arquivado })
}

// ---------- Rotação ----------

export function listarSessoes(): Promise<SessaoModelo[]> {
  return db.sessoesModelo.orderBy('ordem').toArray()
}

async function renumerar(sessoes: SessaoModelo[]): Promise<void> {
  await Promise.all(
    sessoes.map((s, i) => (s.ordem === i ? undefined : db.sessoesModelo.update(s.id!, { ordem: i }))),
  )
}

export async function criarSessao(nome: string, exemplo = false): Promise<number> {
  const limpo = nome.trim()
  if (!limpo) throw new Error('Escreve um nome.')
  return db.transaction('rw', db.sessoesModelo, async () => {
    const ordem = await db.sessoesModelo.count()
    return db.sessoesModelo.add({ nome: limpo, ordem, exercicios: [], ...(exemplo ? { exemplo } : {}) })
  })
}

export async function guardarSessao(sessao: SessaoModelo): Promise<void> {
  await db.sessoesModelo.put(sessao)
}

export async function moverSessao(id: number, delta: -1 | 1): Promise<void> {
  await db.transaction('rw', db.sessoesModelo, async () => {
    const sessoes = await listarSessoes()
    const de = sessoes.findIndex((s) => s.id === id)
    const para = de + delta
    if (de < 0 || para < 0 || para >= sessoes.length) return
    ;[sessoes[de], sessoes[para]] = [sessoes[para], sessoes[de]]
    await renumerar(sessoes)
  })
}

export async function apagarSessao(id: number): Promise<void> {
  await db.transaction('rw', db.sessoesModelo, async () => {
    await db.sessoesModelo.delete(id)
    await renumerar(await listarSessoes())
  })
}

// ---------- Dados de exemplo (só para testes; apagáveis) ----------

export async function temExemplo(): Promise<boolean> {
  return (await db.exercicios.filter((e) => !!e.exemplo).count()) > 0
}

export async function criarExemplo(): Promise<void> {
  if (await temExemplo()) return
  const planeado = (exercicioId: number, descansoSeg: number) => ({
    exercicioId, seriesAlvo: 3, repsMin: 8, repsMax: 12, descansoSeg,
  })
  const { diaRefeed, metas } = await lerDefinicoes()
  const tabelas = [db.exercicios, db.sessoesModelo, db.dias, db.treinos, db.series]
  await db.transaction('rw', tabelas, async () => {
    const nomes = ['Exemplo: Agachamento', 'Exemplo: Supino', 'Exemplo: Remo', 'Exemplo: Curl']
    const ids: number[] = []
    for (const nome of nomes) {
      const existente = await db.exercicios.where('nome').equals(nome).first()
      ids.push(existente?.id ?? (await db.exercicios.add({ nome, arquivado: false, exemplo: true })))
      if (existente) await db.exercicios.update(existente.id!, { exemplo: true, arquivado: false })
    }
    const a = await criarSessao('Exemplo A', true)
    const b = await criarSessao('Exemplo B', true)
    await db.sessoesModelo.update(a, { exercicios: [planeado(ids[0], 180), planeado(ids[1], 120)] })
    await db.sessoesModelo.update(b, { exercicios: [planeado(ids[2], 120), planeado(ids[3], 60)] })

    // Três semanas de histórico inventado, só nos dias que ainda não têm nada registado.
    const sessoes = [
      { id: a, nome: 'Exemplo A', exercicios: [planeado(ids[0], 180), planeado(ids[1], 120)], kg: [90, 70] },
      { id: b, nome: 'Exemplo B', exercicios: [planeado(ids[2], 120), planeado(ids[3], 60)], kg: [55, 14] },
    ]
    let treinosFeitos = 0
    for (let ha = 21; ha >= 1; ha--) {
      const data = somarDias(hoje(), -ha)
      const tipoDia = tipoDiaPredefinido(data, diaRefeed)

      if (!(await db.dias.get(data))) {
        const alvo = metas[tipoDia]
        await db.dias.add({
          data,
          tipoDia,
          kcal: (alvo.kcal ?? 2000) + (ha % 5 === 0 ? 350 : (ha % 3) * 20 - 20),
          proteina: (alvo.proteina ?? 150) - (ha % 6 === 0 ? 40 : ha % 4),
          peso: Math.round((80 + ha * 0.1 + (ha % 3) * 0.2) * 10) / 10,
          exemplo: true,
        })
      }

      if (ha % 7 === 0 || ha % 2 === 0 || (await db.treinos.get(data))) continue // dias sem treino
      const s = sessoes[treinosFeitos % 2]
      const volta = Math.floor(treinosFeitos / 2)
      treinosFeitos++
      await db.treinos.add({
        data,
        tipo: 'sessao',
        sessaoModeloId: s.id,
        nomeSessao: s.nome,
        notas: '',
        feito: true,
        exercicios: s.exercicios.map((p) => ({ ...p, estado: 'feito' })),
        exemplo: true,
      })
      for (const [i, p] of s.exercicios.entries()) {
        for (let ordem = 0; ordem < 3; ordem++) {
          await db.series.add({
            data,
            exercicioId: p.exercicioId,
            ordem,
            kg: s.kg[i] + volta * 2.5,
            reps: 10 - ordem,
            rpe: 7 + ordem,
            tipo: 'normal',
            confirmada: true,
            recorde: volta > 0 && ordem === 0,
            exemplo: true,
          })
        }
      }
    }
  })
}

export async function apagarExemplo(): Promise<void> {
  await db.transaction('rw', [db.exercicios, db.sessoesModelo, db.dias, db.treinos, db.series], async () => {
    const idsExemplo = new Set(
      (await db.exercicios.filter((e) => !!e.exemplo).toArray()).map((e) => e.id!),
    )
    await db.series.filter((s) => !!s.exemplo || idsExemplo.has(s.exercicioId)).delete()
    await db.treinos.filter((t) => !!t.exemplo).delete()
    await db.dias.filter((d) => !!d.exemplo).delete()
    await db.sessoesModelo.filter((s) => !!s.exemplo).delete()
    // tira os exercícios de exemplo das sessões criadas pelo utilizador
    for (const s of await db.sessoesModelo.toArray()) {
      const limpos = s.exercicios.filter((e) => !idsExemplo.has(e.exercicioId))
      if (limpos.length !== s.exercicios.length) await db.sessoesModelo.update(s.id!, { exercicios: limpos })
    }
    await db.exercicios.bulkDelete([...idsExemplo])
    await renumerar(await listarSessoes())
  })
}
