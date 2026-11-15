import { beforeEach, describe, expect, it } from 'vitest'
import { exportar, importar, precisaDeAviso } from './copia'
import { db } from './db'
import { guardarDia } from './dias'
import { adicionarExercicio, criarExemplo, criarSessao, guardarDefinicoes, guardarSessao, lerDefinicoes } from './operacoes'
import { atualizarSerie, confirmarSerie, iniciarTreino, seriesDoDia, substituirExercicio } from './treinos'

beforeEach(async () => {
  await db.delete()
  await db.open()
})

/** Enche a base de dados com um pouco de tudo o que a app guarda. */
async function encher() {
  await criarExemplo()
  const supino = await adicionarExercicio('Supino')
  const remo = await adicionarExercicio('Remo')
  const a = await criarSessao('A')
  await guardarSessao({
    ...(await db.sessoesModelo.get(a))!,
    exercicios: [{ exercicioId: supino, seriesAlvo: 2, repsMin: 6, repsMax: 8, descansoSeg: 150 }],
  })
  await iniciarTreino('2026-11-16', { tipo: 'sessao', sessaoId: a })
  const [s1] = await seriesDoDia('2026-11-16', supino)
  await atualizarSerie(s1.id!, { kg: 82.5, reps: 8, rpe: 8.5, tipo: 'restpause' })
  await confirmarSerie(s1.id!, true)
  await iniciarTreino('2026-11-17', { tipo: 'sessao', sessaoId: a })
  await substituirExercicio('2026-11-17', 0, remo)
  await db.treinos.update('2026-11-17', { notas: 'Notas com "aspas", acentos e\nduas linhas' })
  await iniciarTreino('2026-11-18', { tipo: 'bjj' })
  await guardarDia('2026-11-16', { kcal: 1700, proteina: 220, hidratos: 150, gordura: 50, peso: 81.4 })
  await guardarDefinicoes({ diaRefeed: 6, metas: { normal: { kcal: 1800, proteina: 200, gordura: 60 }, refeed: { kcal: 2600 } } })
}

const tudo = async () => ({
  exercicios: await db.exercicios.toArray(),
  sessoesModelo: await db.sessoesModelo.toArray(),
  dias: await db.dias.toArray(),
  treinos: await db.treinos.toArray(),
  series: await db.series.toArray(),
  definicoes: await lerDefinicoes(),
})

describe('exportar e importar', () => {
  it('ida e volta por um ficheiro JSON não perde nem altera nada', async () => {
    await encher()
    const antes = await tudo()
    const ficheiro = JSON.stringify(await exportar())

    await db.delete()
    await db.open()
    expect(await db.series.count()).toBe(0)

    await importar(JSON.parse(ficheiro))
    const depois = await tudo()
    expect(depois).toEqual({ ...antes, definicoes: { ...antes.definicoes, ultimaExportacao: expect.any(String) } })
    expect(depois.series.length).toBeGreaterThan(10)
  })

  it('depois de importar, os novos registos não chocam com os antigos', async () => {
    await encher()
    const copia = JSON.parse(JSON.stringify(await exportar()))
    await db.delete()
    await db.open()
    await importar(copia)
    const novo = await adicionarExercicio('Novo depois de importar')
    expect((await db.exercicios.toArray()).filter((e) => e.id === novo)).toHaveLength(1)
  })

  it('importar substitui os dados que lá estavam', async () => {
    await adicionarExercicio('Supino')
    const copia = await exportar()
    await adicionarExercicio('Só existe depois da cópia')
    await guardarDia('2026-11-20', { kcal: 999 })
    await importar(copia)
    expect((await db.exercicios.toArray()).map((e) => e.nome)).toEqual(['Supino'])
    expect(await db.dias.count()).toBe(0)
  })

  it('recusa ficheiros que não são cópias desta app, sem tocar nos dados', async () => {
    await adicionarExercicio('Supino')
    await expect(importar({ qualquer: 'coisa' })).rejects.toThrow()
    await expect(importar(null)).rejects.toThrow()
    await expect(importar({ app: 'diario-fitness', versao: 99, tabelas: {} })).rejects.toThrow()
    const semTabela = { ...(await exportar()), tabelas: { exercicios: [] } }
    await expect(importar(semTabela)).rejects.toThrow()
    expect(await db.exercicios.count()).toBe(1)
  })

  it('exportar regista a data da cópia', async () => {
    await adicionarExercicio('Supino')
    const copia = await exportar()
    expect((await lerDefinicoes()).ultimaExportacao).toBe(copia.exportadoEm)
  })
})

describe('aviso de cópia de segurança', () => {
  const agora = new Date('2026-11-20T10:00:00')
  it('não avisa quando ainda não há dados', () => {
    expect(precisaDeAviso(undefined, false, agora)).toBe(false)
  })
  it('avisa se há dados e nunca se exportou', () => {
    expect(precisaDeAviso(undefined, true, agora)).toBe(true)
  })
  it('avisa só quando a última cópia tem mais de 7 dias', () => {
    expect(precisaDeAviso('2026-11-14T10:00:00', true, agora)).toBe(false)
    expect(precisaDeAviso('2026-11-13T10:00:00', true, agora)).toBe(false) // 7 dias certos
    expect(precisaDeAviso('2026-11-13T09:00:00', true, agora)).toBe(true)
  })
})
