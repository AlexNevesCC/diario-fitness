import { describe, expect, it } from 'vitest'
import type { Definicoes, Dia, Serie, Treino } from '../dados/db'
import { inicioDaSemana, semanasDoMes } from '../datas'
import { historicoExercicio, mediaMovel, resumoSemanal, umRM } from './progresso'

const serie = (data: string, kg: number | undefined, reps: number, extra: Partial<Serie> = {}): Serie => ({
  data, exercicioId: 1, ordem: 0, kg, reps, tipo: 'normal', confirmada: true, recorde: false, ...extra,
})

describe('umRM (fórmula de Epley)', () => {
  it('kg × (1 + reps/30), arredondado a uma casa', () => {
    expect(umRM(100, 10)).toBe(133.3)
    expect(umRM(80, 8)).toBe(101.3)
    expect(umRM(60, 30)).toBe(120)
  })
  it('uma repetição é o próprio peso', () => {
    expect(umRM(120, 1)).toBe(120)
  })
  it('sem carga ou sem reps é zero', () => {
    expect(umRM(0, 10)).toBe(0)
    expect(umRM(100, 0)).toBe(0)
  })
})

describe('historicoExercicio', () => {
  const series = [
    serie('2026-11-09', 82.5, 6, { ordem: 1 }),
    serie('2026-11-02', 80, 8),
    serie('2026-11-09', 80, 8, { ordem: 0 }),
    serie('2026-11-09', 100, 10, { ordem: 2, confirmada: false }),
    serie('2026-11-09', 120, 10, { ordem: 3, tipo: 'aquecimento' }),
  ]

  it('um ponto por dia, do mais antigo para o mais recente', () => {
    expect(historicoExercicio(series).map((p) => p.data)).toEqual(['2026-11-02', '2026-11-09'])
  })
  it('a melhor série é a de maior 1RM estimado; ignora aquecimento e séries por confirmar', () => {
    const [, ponto] = historicoExercicio(series)
    expect([ponto.melhor.kg, ponto.melhor.reps]).toEqual([80, 8])
    expect(ponto.umRM).toBe(101.3)
  })
  it('lista as séries confirmadas do dia pela ordem em que foram feitas', () => {
    const [, ponto] = historicoExercicio(series)
    expect(ponto.series.map((s) => s.ordem)).toEqual([0, 1, 3])
  })
  it('um dia só com aquecimento não entra', () => {
    expect(historicoExercicio([serie('2026-11-02', 40, 10, { tipo: 'aquecimento' })])).toEqual([])
  })
})

describe('resumoSemanal', () => {
  const def: Definicoes = {
    metas: { normal: { kcal: 1700, proteina: 220 }, refeed: { kcal: 2500 } },
    diaRefeed: 0, kcalAbaixoPct: 10, kcalAcimaPct: 5, proteinaMinPct: 95, outrosPct: 10,
  }
  const dias: Dia[] = [
    { data: '2026-11-09', tipoDia: 'normal', kcal: 1700, proteina: 220 },
    { data: '2026-11-10', tipoDia: 'normal', kcal: 2100, proteina: 200 },
    { data: '2026-11-11', tipoDia: 'normal', peso: 81 },
    { data: '2026-11-15', tipoDia: 'refeed', kcal: 2500 },
  ]
  const treino = (data: string, tipo: Treino['tipo'], feito: boolean): Treino => ({
    data, tipo, feito, notas: '', exercicios: [],
  })
  const treinos = [
    treino('2026-11-09', 'sessao', true),
    treino('2026-11-10', 'sessao', false),
    treino('2026-11-11', 'bjj', true),
    treino('2026-11-12', 'descanso', false),
    treino('2026-11-13', 'sessao', true),
  ]

  it('conta sessões feitas, BJJ e dias dentro da meta', () => {
    const r = resumoSemanal(dias, treinos, def)
    expect(r.sessoes).toBe(2)
    expect(r.bjj).toBe(1)
    expect(r.diasCumpridos).toBe(2)
  })
  it('as médias só usam os dias com valor', () => {
    const r = resumoSemanal(dias, treinos, def)
    expect(r.mediaKcal).toBe(2100)
    expect(r.mediaProteina).toBe(210)
  })
  it('semana vazia não tem médias', () => {
    const r = resumoSemanal([], [], def)
    expect(r).toEqual({ sessoes: 0, bjj: 0, diasCumpridos: 0, mediaKcal: undefined, mediaProteina: undefined })
  })
})

describe('mediaMovel (peso, 7 dias)', () => {
  const pesos = [
    { data: '2026-11-01', peso: 90 },
    { data: '2026-11-09', peso: 82 },
    { data: '2026-11-12', peso: 81 },
    { data: '2026-11-13' },
    { data: '2026-11-15', peso: 80.4 },
  ]
  it('média dos pesos registados nos 7 dias que acabam nesse dia', () => {
    expect(mediaMovel(pesos, '2026-11-15')).toBe(81.1)
    expect(mediaMovel(pesos, '2026-11-14')).toBe(81.5)
  })
  it('sem pesos nesse intervalo não há média', () => {
    expect(mediaMovel(pesos, '2026-10-20')).toBeUndefined()
  })
})

describe('datas do calendário', () => {
  it('a semana começa à segunda', () => {
    expect(inicioDaSemana('2026-11-15')).toBe('2026-11-09') // domingo
    expect(inicioDaSemana('2026-11-09')).toBe('2026-11-09') // segunda
    expect(inicioDaSemana('2026-11-11')).toBe('2026-11-09')
  })
  it('novembro de 2026 começa num domingo e tem 30 dias', () => {
    const semanas = semanasDoMes(2026, 11)
    expect(semanas[0]).toEqual([null, null, null, null, null, null, '2026-11-01'])
    expect(semanas.flat().filter(Boolean)).toHaveLength(30)
    expect(semanas[semanas.length - 1][0]).toBe('2026-11-30')
    expect(semanas.every((s) => s.length === 7)).toBe(true)
  })
})
