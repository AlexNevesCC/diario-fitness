import { beforeEach, describe, expect, it } from 'vitest'
import { hoje, somarDias } from '../datas'
import { db } from './db'
import {
  adicionarExercicio,
  apagarExemplo,
  apagarSessao,
  arquivarExercicio,
  criarExemplo,
  criarSessao,
  guardarDefinicoes,
  guardarSessao,
  lerDefinicoes,
  listarSessoes,
  moverSessao,
  renomearExercicio,
} from './operacoes'

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('definições', () => {
  it('começa com as metas pedidas e domingo como Refeed', async () => {
    const d = await lerDefinicoes()
    expect(d.metas.normal).toEqual({ kcal: 1700, proteina: 220 })
    expect(d.metas.refeed).toEqual({ kcal: 2500 })
    expect(d.diaRefeed).toBe(0)
  })

  it('guarda alterações sem perder o resto', async () => {
    await guardarDefinicoes({ diaRefeed: 6 })
    const d = await lerDefinicoes()
    expect(d.diaRefeed).toBe(6)
    expect(d.metas.normal.kcal).toBe(1700)
  })
})

describe('biblioteca de exercícios', () => {
  it('corta espaços e recusa nomes vazios ou repetidos', async () => {
    const id = await adicionarExercicio('  Supino  ')
    expect((await db.exercicios.get(id))?.nome).toBe('Supino')
    await expect(adicionarExercicio('supino')).rejects.toThrow()
    await expect(adicionarExercicio('   ')).rejects.toThrow()
  })

  it('renomeia, mas não para um nome já usado', async () => {
    const a = await adicionarExercicio('Supino')
    await adicionarExercicio('Remo')
    await renomearExercicio(a, 'Supino inclinado')
    expect((await db.exercicios.get(a))?.nome).toBe('Supino inclinado')
    await expect(renomearExercicio(a, 'REMO')).rejects.toThrow()
    // manter o próprio nome (mudando só maiúsculas) é permitido
    await renomearExercicio(a, 'SUPINO INCLINADO')
  })

  it('arquivar não apaga o histórico', async () => {
    const id = await adicionarExercicio('Supino')
    await db.series.add({
      data: '2026-11-01', exercicioId: id, ordem: 0, kg: 80, reps: 8,
      tipo: 'normal', confirmada: true, recorde: false,
    })
    await arquivarExercicio(id, true)
    expect((await db.exercicios.get(id))?.arquivado).toBe(true)
    expect(await db.series.where('exercicioId').equals(id).count()).toBe(1)
    await arquivarExercicio(id, false)
    expect((await db.exercicios.get(id))?.arquivado).toBe(false)
  })
})

describe('rotação', () => {
  const nomes = async () => (await listarSessoes()).map((s) => s.nome)

  it('novas sessões vão para o fim', async () => {
    await criarSessao('A')
    await criarSessao('B')
    await criarSessao('C')
    expect(await nomes()).toEqual(['A', 'B', 'C'])
  })

  it('move sessões para cima e para baixo, sem sair dos limites', async () => {
    const a = await criarSessao('A')
    await criarSessao('B')
    const c = await criarSessao('C')
    await moverSessao(c, -1)
    expect(await nomes()).toEqual(['A', 'C', 'B'])
    await moverSessao(a, 1)
    expect(await nomes()).toEqual(['C', 'A', 'B'])
    await moverSessao(c, -1)
    expect(await nomes()).toEqual(['C', 'A', 'B'])
  })

  it('apagar uma sessão mantém a ordem das restantes', async () => {
    await criarSessao('A')
    const b = await criarSessao('B')
    await criarSessao('C')
    await apagarSessao(b)
    const sessoes = await listarSessoes()
    expect(sessoes.map((s) => s.nome)).toEqual(['A', 'C'])
    expect(sessoes.map((s) => s.ordem)).toEqual([0, 1])
  })

  it('guarda os exercícios da sessão', async () => {
    const ex = await adicionarExercicio('Supino')
    const id = await criarSessao('A')
    const s = (await db.sessoesModelo.get(id))!
    await guardarSessao({
      ...s,
      exercicios: [{ exercicioId: ex, seriesAlvo: 4, repsMin: 6, repsMax: 8, descansoSeg: 180 }],
    })
    expect((await db.sessoesModelo.get(id))?.exercicios[0].descansoSeg).toBe(180)
  })
})

describe('dados de exemplo', () => {
  it('apagar o exemplo não toca nos meus dados', async () => {
    const meu = await adicionarExercicio('Supino')
    const minha = await criarSessao('A')
    await criarExemplo()
    expect(await db.exercicios.count()).toBeGreaterThan(1)
    expect(await db.sessoesModelo.count()).toBeGreaterThan(1)

    // uso um exercício de exemplo numa sessão minha
    const exemplo = (await db.exercicios.toArray()).find((e) => e.exemplo)!
    const s = (await db.sessoesModelo.get(minha))!
    await guardarSessao({
      ...s,
      exercicios: [
        { exercicioId: meu, seriesAlvo: 3, repsMin: 8, repsMax: 12, descansoSeg: 120 },
        { exercicioId: exemplo.id!, seriesAlvo: 3, repsMin: 8, repsMax: 12, descansoSeg: 120 },
      ],
    })

    await apagarExemplo()
    expect((await db.exercicios.toArray()).map((e) => e.nome)).toEqual(['Supino'])
    const sessoes = await listarSessoes()
    expect(sessoes.map((x) => x.nome)).toEqual(['A'])
    expect(sessoes[0].ordem).toBe(0)
    expect(sessoes[0].exercicios.map((e) => e.exercicioId)).toEqual([meu])
  })

  it('o exemplo traz histórico, respeita os dias já registados e sai todo ao apagar', async () => {
    const ontem = somarDias(hoje(), -1)
    await db.dias.add({ data: ontem, tipoDia: 'normal', kcal: 1234 })
    await db.treinos.add({ data: ontem, tipo: 'bjj', notas: 'meu', feito: true, exercicios: [] })

    await criarExemplo()
    expect(await db.series.count()).toBeGreaterThan(10)
    expect(await db.dias.count()).toBe(21)
    expect((await db.dias.get(ontem))?.kcal).toBe(1234)
    expect((await db.treinos.get(ontem))?.notas).toBe('meu')

    await apagarExemplo()
    expect(await db.series.count()).toBe(0)
    expect((await db.dias.toArray()).map((d) => d.data)).toEqual([ontem])
    expect((await db.treinos.toArray()).map((t) => t.data)).toEqual([ontem])
  })

  it('criar o exemplo duas vezes não duplica', async () => {
    await criarExemplo()
    const n = await db.exercicios.count()
    await criarExemplo()
    expect(await db.exercicios.count()).toBe(n)
  })
})
