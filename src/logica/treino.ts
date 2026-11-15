import type { Serie, SessaoModelo, TipoSerie } from '../dados/db'

/** Sessão seguinte na rotação, a partir da última sessão feita. `sessoes` vem ordenada. */
export function proximaSessao(
  sessoes: SessaoModelo[],
  ultimaSessaoId: number | undefined,
): SessaoModelo | undefined {
  if (sessoes.length === 0) return undefined
  const indice = sessoes.findIndex((s) => s.id === ultimaSessaoId)
  return sessoes[(indice + 1) % sessoes.length]
}

export interface SerieInicial {
  kg?: number
  reps?: number
  rpe?: number
  tipo: TipoSerie
}

function copiar(s: Serie, tipo: TipoSerie = s.tipo): SerieInicial {
  return {
    ...(s.kg != null ? { kg: s.kg } : {}),
    ...(s.reps != null ? { reps: s.reps } : {}),
    ...(s.rpe != null ? { rpe: s.rpe } : {}),
    tipo,
  }
}

/**
 * Séries com que um exercício começa: as da última vez (por ordem). Se da última vez
 * houve menos séries de trabalho do que o alvo, repete a última até lá chegar.
 */
export function seriesIniciais(seriesAlvo: number, ultimas: Serie[]): SerieInicial[] {
  const series = ultimas.map((s) => copiar(s))
  const trabalho = ultimas.filter((s) => s.tipo !== 'aquecimento')
  const modelo: SerieInicial = trabalho.length ? copiar(trabalho[trabalho.length - 1], 'normal') : { tipo: 'normal' }
  const alvo = Math.max(1, seriesAlvo)
  for (let n = trabalho.length; n < alvo; n++) series.push({ ...modelo })
  return series
}

/**
 * Recorde pessoal: mais carga para as mesmas reps ou mais reps para a mesma carga.
 * Na prática: nenhuma série anterior teve, ao mesmo tempo, carga e reps iguais ou superiores.
 * Só contam séries normais confirmadas, e a primeira vez de um exercício não é recorde.
 */
export function eRecorde(serie: Serie, historico: Serie[]): boolean {
  if (serie.tipo !== 'normal' || !serie.reps) return false
  const anteriores = historico.filter((h) => h.confirmada && h.tipo === 'normal' && h.reps)
  if (anteriores.length === 0) return false
  const kg = serie.kg ?? 0
  return !anteriores.some((h) => (h.kg ?? 0) >= kg && h.reps! >= serie.reps!)
}

const numero = (n: number) => String(n).replace('.', ',')

/** Ex.: "80 kg × 8 @8" */
export function textoSerie(s: Pick<Serie, 'kg' | 'reps' | 'rpe'>): string {
  const base = s.kg ? `${numero(s.kg)} kg × ${s.reps ?? '?'}` : `${s.reps ?? '?'} reps`
  return s.rpe != null ? `${base} @${numero(s.rpe)}` : base
}
