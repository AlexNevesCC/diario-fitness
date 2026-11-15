import { describe, expect, it } from 'vitest'
import type { Serie, SessaoModelo } from '../dados/db'
import { eRecorde, proximaSessao, seriesIniciais, textoSerie } from './treino'

const sessao = (id: number, nome: string, ordem: number): SessaoModelo => ({ id, nome, ordem, exercicios: [] })
const rotacao = [sessao(1, 'A', 0), sessao(2, 'B', 1), sessao(3, 'C', 2)]

const serie = (kg: number | undefined, reps: number | undefined, extra: Partial<Serie> = {}): Serie => ({
  data: '2026-11-01', exercicioId: 1, ordem: 0, kg, reps, tipo: 'normal', confirmada: true, recorde: false, ...extra,
})

describe('proximaSessao', () => {
  it('sem histórico sugere a primeira', () => {
    expect(proximaSessao(rotacao, undefined)?.nome).toBe('A')
  })
  it('sugere a seguinte à última feita', () => {
    expect(proximaSessao(rotacao, 1)?.nome).toBe('B')
    expect(proximaSessao(rotacao, 2)?.nome).toBe('C')
  })
  it('volta ao início no fim da rotação', () => {
    expect(proximaSessao(rotacao, 3)?.nome).toBe('A')
  })
  it('se a última sessão já não existe, sugere a primeira', () => {
    expect(proximaSessao(rotacao, 99)?.nome).toBe('A')
  })
  it('sem sessões não sugere nada', () => {
    expect(proximaSessao([], 1)).toBeUndefined()
  })
})

describe('seriesIniciais', () => {
  it('sem histórico cria as séries alvo em branco', () => {
    const s = seriesIniciais(3, [])
    expect(s).toHaveLength(3)
    expect(s[0]).toEqual({ tipo: 'normal' })
  })
  it('copia kg, reps, RPE e tipo da última vez', () => {
    const ultimas = [
      serie(40, 10, { tipo: 'aquecimento', ordem: 0 }),
      serie(80, 8, { rpe: 8, ordem: 1 }),
      serie(80, 7, { rpe: 9, ordem: 2 }),
    ]
    expect(seriesIniciais(2, ultimas)).toEqual([
      { kg: 40, reps: 10, tipo: 'aquecimento' },
      { kg: 80, reps: 8, rpe: 8, tipo: 'normal' },
      { kg: 80, reps: 7, rpe: 9, tipo: 'normal' },
    ])
  })
  it('se da última vez fiz menos séries que o alvo, repete a última', () => {
    const s = seriesIniciais(3, [serie(80, 8, { rpe: 8 })])
    expect(s).toHaveLength(3)
    expect(s[2]).toEqual({ kg: 80, reps: 8, rpe: 8, tipo: 'normal' })
  })
  it('cria sempre pelo menos uma série', () => {
    expect(seriesIniciais(0, [])).toHaveLength(1)
  })
})

describe('eRecorde', () => {
  const historico = [serie(80, 8), serie(85, 5)]

  it('mais carga para as mesmas reps', () => {
    expect(eRecorde(serie(82.5, 8), historico)).toBe(true)
  })
  it('mais reps para a mesma carga', () => {
    expect(eRecorde(serie(80, 9), historico)).toBe(true)
  })
  it('igualar não é recorde', () => {
    expect(eRecorde(serie(80, 8), historico)).toBe(false)
  })
  it('menos carga e menos reps não é recorde', () => {
    expect(eRecorde(serie(80, 6), historico)).toBe(false)
    expect(eRecorde(serie(82.5, 5), historico)).toBe(false)
  })
  it('a primeira vez de um exercício não é recorde', () => {
    expect(eRecorde(serie(80, 8), [])).toBe(false)
  })
  it('aquecimento, drop set e rest pause nunca contam', () => {
    expect(eRecorde(serie(100, 10, { tipo: 'dropset' }), historico)).toBe(false)
    expect(eRecorde(serie(80, 9), [serie(200, 20, { tipo: 'aquecimento' })])).toBe(false)
  })
  it('séries não confirmadas do histórico são ignoradas', () => {
    expect(eRecorde(serie(80, 9), [serie(80, 8), serie(80, 12, { confirmada: false })])).toBe(true)
  })
  it('sem reps não há recorde; sem kg conta como peso corporal', () => {
    expect(eRecorde(serie(80, undefined), historico)).toBe(false)
    expect(eRecorde(serie(undefined, 12), [serie(undefined, 10)])).toBe(true)
  })
})

describe('textoSerie', () => {
  it('formata como "80 kg × 8 @8"', () => {
    expect(textoSerie(serie(80, 8, { rpe: 8 }))).toBe('80 kg × 8 @8')
  })
  it('usa vírgula decimal e omite o RPE em falta', () => {
    expect(textoSerie(serie(82.5, 6))).toBe('82,5 kg × 6')
  })
  it('sem kg mostra só as reps', () => {
    expect(textoSerie(serie(undefined, 12))).toBe('12 reps')
  })
})
