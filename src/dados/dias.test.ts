import { beforeEach, describe, expect, it } from 'vitest'
import { db } from './db'
import { guardarDia, lerDia } from './dias'
import { guardarDefinicoes } from './operacoes'

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('registo do dia', () => {
  it('um dia sem registo vem em branco, com domingo como Refeed', async () => {
    expect(await lerDia('2026-11-15')).toEqual({ data: '2026-11-15', tipoDia: 'refeed' })
    expect(await lerDia('2026-11-16')).toEqual({ data: '2026-11-16', tipoDia: 'normal' })
    expect(await db.dias.count()).toBe(0)
  })

  it('guarda macros e peso sem perder o que já lá estava', async () => {
    await guardarDia('2026-11-16', { kcal: 1700, proteina: 220 })
    await guardarDia('2026-11-16', { peso: 81.4 })
    expect(await lerDia('2026-11-16')).toEqual({
      data: '2026-11-16', tipoDia: 'normal', kcal: 1700, proteina: 220, peso: 81.4,
    })
  })

  it('apagar um campo deixa-o em branco', async () => {
    await guardarDia('2026-11-16', { kcal: 1700, peso: 81.4 })
    await guardarDia('2026-11-16', { kcal: undefined })
    const dia = await lerDia('2026-11-16')
    expect('kcal' in dia).toBe(false)
    expect(dia.peso).toBe(81.4)
  })

  it('o tipo de dia escolhido à mão mantém-se, mesmo mudando o dia de Refeed', async () => {
    await guardarDia('2026-11-16', { tipoDia: 'refeed' })
    await guardarDia('2026-11-15', { kcal: 2500 }) // domingo: fica Refeed
    await guardarDefinicoes({ diaRefeed: 6 })
    expect((await lerDia('2026-11-16')).tipoDia).toBe('refeed')
    expect((await lerDia('2026-11-15')).tipoDia).toBe('refeed')
    expect((await lerDia('2026-11-22')).tipoDia).toBe('normal') // domingo sem registo
  })
})
