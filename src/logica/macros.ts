import type { Definicoes, Dia, Metas, TipoDia } from '../dados/db'
import { paraData } from '../datas'

export type Macro = keyof Metas
export const MACROS: Macro[] = ['kcal', 'proteina', 'hidratos', 'gordura']

export type EstadoMacro = 'sem-meta' | 'vazio' | 'dentro' | 'fora'

export function tipoDiaPredefinido(data: string, diaRefeed: number): TipoDia {
  return paraData(data).getDay() === diaRefeed ? 'refeed' : 'normal'
}

type Tolerancias = Pick<Definicoes, 'kcalAbaixoPct' | 'kcalAcimaPct' | 'proteinaMinPct' | 'outrosPct'>

export function estadoMacro(
  macro: Macro,
  valor: number | undefined,
  meta: number | undefined,
  t: Tolerancias,
): EstadoMacro {
  if (!meta) return 'sem-meta'
  if (valor == null) return 'vazio'
  // Compara valor×100 com meta×percentagem: sem divisões, não há erros de arredondamento no limite.
  const entre = (minPct: number, maxPct: number) =>
    valor * 100 >= meta * minPct && valor * 100 <= meta * maxPct
  let dentro: boolean
  if (macro === 'kcal') dentro = entre(100 - t.kcalAbaixoPct, 100 + t.kcalAcimaPct)
  else if (macro === 'proteina') dentro = entre(t.proteinaMinPct, Infinity)
  else dentro = entre(100 - t.outrosPct, 100 + t.outrosPct)
  return dentro ? 'dentro' : 'fora'
}

/** Um dia está cumprido quando todos os macros que têm meta estão dentro dela. */
export function diaCumprido(dia: Dia | undefined, def: Definicoes): boolean {
  if (!dia) return false
  const metas = def.metas[dia.tipoDia]
  const estados = MACROS.map((m) => estadoMacro(m, dia[m], metas[m], def)).filter((e) => e !== 'sem-meta')
  return estados.length > 0 && estados.every((e) => e === 'dentro')
}
