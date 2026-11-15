import type { Definicoes, Dia, Serie, Treino } from '../dados/db'
import { somarDias } from '../datas'
import { diaCumprido } from './macros'

const umaCasa = (n: number) => Math.round(n * 10) / 10

/** 1RM estimado pela fórmula de Epley. */
export function umRM(kg: number, reps: number): number {
  if (kg <= 0 || reps <= 0) return 0
  if (reps === 1) return kg
  return umaCasa(kg * (1 + reps / 30))
}

export interface PontoExercicio {
  data: string
  /** A série de trabalho com maior 1RM estimado nesse dia. */
  melhor: Serie
  umRM: number
  /** Todas as séries confirmadas do dia, por ordem. */
  series: Serie[]
}

/** Evolução de um exercício: um ponto por dia em que foi feito, por ordem de data. */
export function historicoExercicio(series: Serie[]): PontoExercicio[] {
  const porDia = new Map<string, Serie[]>()
  for (const s of series) {
    if (!s.confirmada) continue
    porDia.set(s.data, [...(porDia.get(s.data) ?? []), s])
  }
  const estimado = (s: Serie) => umRM(s.kg ?? 0, s.reps ?? 0)

  const pontos: PontoExercicio[] = []
  for (const [data, doDia] of porDia) {
    const trabalho = doDia.filter((s) => s.tipo !== 'aquecimento' && s.reps)
    if (trabalho.length === 0) continue
    const melhor = trabalho.reduce((a, b) =>
      estimado(b) > estimado(a) || (estimado(b) === estimado(a) && (b.reps ?? 0) > (a.reps ?? 0)) ? b : a,
    )
    pontos.push({ data, melhor, umRM: estimado(melhor), series: doDia.sort((a, b) => a.ordem - b.ordem) })
  }
  return pontos.sort((a, b) => a.data.localeCompare(b.data))
}

export interface ResumoSemanal {
  sessoes: number
  bjj: number
  diasCumpridos: number
  mediaKcal: number | undefined
  mediaProteina: number | undefined
}

function media(valores: (number | undefined)[]): number | undefined {
  const comValor = valores.filter((v): v is number => v != null)
  return comValor.length ? Math.round(comValor.reduce((a, b) => a + b, 0) / comValor.length) : undefined
}

/** Resumo dos dias e treinos que lhe forem dados (os de uma semana). */
export function resumoSemanal(dias: Dia[], treinos: Treino[], def: Definicoes): ResumoSemanal {
  return {
    sessoes: treinos.filter((t) => t.tipo === 'sessao' && t.feito).length,
    bjj: treinos.filter((t) => t.tipo === 'bjj' && t.feito).length,
    diasCumpridos: dias.filter((d) => diaCumprido(d, def)).length,
    mediaKcal: media(dias.map((d) => d.kcal)),
    mediaProteina: media(dias.map((d) => d.proteina)),
  }
}

/** Média dos pesos registados nos `janela` dias que acabam em `ate` (inclusive). */
export function mediaMovel(
  pesos: Pick<Dia, 'data' | 'peso'>[],
  ate: string,
  janela = 7,
): number | undefined {
  const desde = somarDias(ate, -(janela - 1))
  const valores = pesos.filter((p) => p.peso != null && p.data >= desde && p.data <= ate).map((p) => p.peso!)
  return valores.length ? umaCasa(valores.reduce((a, b) => a + b, 0) / valores.length) : undefined
}
