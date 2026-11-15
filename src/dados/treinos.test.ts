import { beforeEach, describe, expect, it } from 'vitest'
import { db } from './db'
import { adicionarExercicio, criarSessao, guardarSessao } from './operacoes'
import {
  adicionarSerie,
  atualizarSerie,
  confirmarSerie,
  iniciarTreino,
  removerUltimaSerie,
  reporExercicio,
  saltarExercicio,
  seriesDoDia,
  substituirExercicio,
  sugerirSessao,
  ultimaVez,
} from './treinos'

let supino: number
let remo: number
let a: number
let b: number

const plano = (exercicioId: number) => ({ exercicioId, seriesAlvo: 2, repsMin: 6, repsMax: 8, descansoSeg: 120 })

beforeEach(async () => {
  await db.delete()
  await db.open()
  supino = await adicionarExercicio('Supino')
  remo = await adicionarExercicio('Remo')
  a = await criarSessao('A')
  b = await criarSessao('B')
  await guardarSessao({ ...(await db.sessoesModelo.get(a))!, exercicios: [plano(supino)] })
  await guardarSessao({ ...(await db.sessoesModelo.get(b))!, exercicios: [plano(remo)] })
})

/** Faz a sessão num dia, com os mesmos valores em todas as séries. */
async function fazer(data: string, sessaoId: number, kg: number, reps: number, rpe?: number) {
  await iniciarTreino(data, { tipo: 'sessao', sessaoId })
  for (const s of await db.series.where('data').equals(data).toArray()) {
    await atualizarSerie(s.id!, { kg, reps, rpe })
    await confirmarSerie(s.id!, true)
  }
}

describe('sugestão da próxima sessão', () => {
  it('começa na primeira e avança com cada sessão feita', async () => {
    expect((await sugerirSessao('2026-11-02'))?.nome).toBe('A')
    await fazer('2026-11-02', a, 80, 8)
    expect((await sugerirSessao('2026-11-03'))?.nome).toBe('B')
    await fazer('2026-11-03', b, 60, 10)
    expect((await sugerirSessao('2026-11-04'))?.nome).toBe('A')
  })

  it('BJJ, descanso e sessões sem séries confirmadas não avançam a rotação', async () => {
    await fazer('2026-11-02', a, 80, 8)
    await iniciarTreino('2026-11-03', { tipo: 'bjj' })
    await iniciarTreino('2026-11-04', { tipo: 'descanso' })
    await iniciarTreino('2026-11-05', { tipo: 'sessao', sessaoId: b }) // escolhida mas não feita
    expect((await sugerirSessao('2026-11-06'))?.nome).toBe('B')
  })

  it('num dia antigo, só olha para o que veio antes', async () => {
    await fazer('2026-11-02', a, 80, 8)
    await fazer('2026-11-05', b, 60, 10)
    expect((await sugerirSessao('2026-11-03'))?.nome).toBe('B')
  })
})

describe('pré-preenchimento com a última vez', () => {
  it('a primeira vez vem em branco, com as séries alvo', async () => {
    await iniciarTreino('2026-11-02', { tipo: 'sessao', sessaoId: a })
    const series = await seriesDoDia('2026-11-02', supino)
    expect(series).toHaveLength(2)
    expect(series[0].kg).toBeUndefined()
    expect(series.every((s) => !s.confirmada)).toBe(true)
  })

  it('a vez seguinte traz kg, reps e RPE da última, por confirmar', async () => {
    await fazer('2026-11-02', a, 80, 8, 8)
    await iniciarTreino('2026-11-09', { tipo: 'sessao', sessaoId: a })
    const series = await seriesDoDia('2026-11-09', supino)
    expect(series.map((s) => [s.kg, s.reps, s.rpe, s.confirmada])).toEqual([
      [80, 8, 8, false],
      [80, 8, 8, false],
    ])
    expect((await ultimaVez(supino, '2026-11-09')).map((s) => s.data)).toEqual(['2026-11-02', '2026-11-02'])
  })

  it('séries por confirmar não contam como "última vez"', async () => {
    await fazer('2026-11-02', a, 80, 8)
    await iniciarTreino('2026-11-05', { tipo: 'sessao', sessaoId: a }) // nada confirmado
    expect((await ultimaVez(supino, '2026-11-09'))[0].data).toBe('2026-11-02')
  })

  it('trocar de sessão no mesmo dia substitui as séries e mantém as notas', async () => {
    await iniciarTreino('2026-11-02', { tipo: 'sessao', sessaoId: a })
    await db.treinos.update('2026-11-02', { notas: 'ombro dorido' })
    await iniciarTreino('2026-11-02', { tipo: 'sessao', sessaoId: b })
    expect(await seriesDoDia('2026-11-02', supino)).toHaveLength(0)
    expect(await seriesDoDia('2026-11-02', remo)).toHaveLength(2)
    expect((await db.treinos.get('2026-11-02'))?.notas).toBe('ombro dorido')
  })
})

describe('séries e recordes', () => {
  it('marca recorde ao confirmar mais reps para a mesma carga', async () => {
    await fazer('2026-11-02', a, 80, 8)
    await iniciarTreino('2026-11-09', { tipo: 'sessao', sessaoId: a })
    const [s1, s2] = await seriesDoDia('2026-11-09', supino)
    expect(await confirmarSerie(s1.id!, true)).toBe(false) // igual à última vez
    await atualizarSerie(s2.id!, { reps: 9 })
    expect(await confirmarSerie(s2.id!, true)).toBe(true)
    expect((await db.series.get(s2.id!))?.recorde).toBe(true)
  })

  it('corrigir uma série confirmada volta a avaliar o recorde', async () => {
    await fazer('2026-11-02', a, 80, 8)
    await iniciarTreino('2026-11-09', { tipo: 'sessao', sessaoId: a })
    const [s1] = await seriesDoDia('2026-11-09', supino)
    await confirmarSerie(s1.id!, true)
    await atualizarSerie(s1.id!, { kg: 82.5 })
    expect((await db.series.get(s1.id!))?.recorde).toBe(true)
    await confirmarSerie(s1.id!, false)
    expect((await db.series.get(s1.id!))?.recorde).toBe(false)
  })

  it('o treino conta como feito enquanto houver séries confirmadas', async () => {
    await iniciarTreino('2026-11-02', { tipo: 'sessao', sessaoId: a })
    const [s1] = await seriesDoDia('2026-11-02', supino)
    await confirmarSerie(s1.id!, true)
    expect((await db.treinos.get('2026-11-02'))?.feito).toBe(true)
    await confirmarSerie(s1.id!, false)
    expect((await db.treinos.get('2026-11-02'))?.feito).toBe(false)
  })

  it('adiciona uma série igual à anterior e remove a última', async () => {
    await fazer('2026-11-02', a, 80, 8)
    await adicionarSerie('2026-11-02', supino)
    let series = await seriesDoDia('2026-11-02', supino)
    expect(series).toHaveLength(3)
    expect([series[2].kg, series[2].reps, series[2].confirmada]).toEqual([80, 8, false])
    await removerUltimaSerie('2026-11-02', supino)
    series = await seriesDoDia('2026-11-02', supino)
    expect(series).toHaveLength(2)
  })
})

describe('saltar e substituir', () => {
  it('saltar apaga as séries; repor volta a criá-las', async () => {
    await iniciarTreino('2026-11-02', { tipo: 'sessao', sessaoId: a })
    await saltarExercicio('2026-11-02', 0)
    expect((await db.treinos.get('2026-11-02'))?.exercicios[0].estado).toBe('saltado')
    expect(await seriesDoDia('2026-11-02', supino)).toHaveLength(0)
    await reporExercicio('2026-11-02', 0)
    expect((await db.treinos.get('2026-11-02'))?.exercicios[0].estado).toBe('feito')
    expect(await seriesDoDia('2026-11-02', supino)).toHaveLength(2)
  })

  it('a substituição fica registada e usa o histórico do substituto', async () => {
    await fazer('2026-11-03', b, 60, 10) // histórico do remo
    await iniciarTreino('2026-11-09', { tipo: 'sessao', sessaoId: a })
    await substituirExercicio('2026-11-09', 0, remo)

    const item = (await db.treinos.get('2026-11-09'))!.exercicios[0]
    expect(item).toMatchObject({ exercicioId: supino, estado: 'substituido', substitutoId: remo })
    expect(await seriesDoDia('2026-11-09', supino)).toHaveLength(0)
    const series = await seriesDoDia('2026-11-09', remo)
    expect(series.map((s) => [s.kg, s.reps])).toEqual([[60, 10], [60, 10]])

    await reporExercicio('2026-11-09', 0)
    expect(await seriesDoDia('2026-11-09', remo)).toHaveLength(0)
    expect(await seriesDoDia('2026-11-09', supino)).toHaveLength(2)
  })
})
