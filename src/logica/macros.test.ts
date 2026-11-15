import { describe, expect, it } from 'vitest'
import type { Definicoes, Dia } from '../dados/db'
import { diaCumprido, estadoMacro, tipoDiaPredefinido } from './macros'

const def: Definicoes = {
  metas: { normal: { kcal: 1700, proteina: 220 }, refeed: { kcal: 2500 } },
  diaRefeed: 0,
  kcalAbaixoPct: 10,
  kcalAcimaPct: 5,
  proteinaMinPct: 95,
  outrosPct: 10,
}

const dia = (extra: Partial<Dia>): Dia => ({ data: '2026-11-16', tipoDia: 'normal', ...extra })

describe('tipoDiaPredefinido', () => {
  it('o dia de Refeed é Refeed, os outros são Normal', () => {
    expect(tipoDiaPredefinido('2026-11-15', 0)).toBe('refeed') // domingo
    expect(tipoDiaPredefinido('2026-11-16', 0)).toBe('normal') // segunda
    expect(tipoDiaPredefinido('2026-11-21', 6)).toBe('refeed') // sábado
  })
})

describe('estadoMacro', () => {
  it('kcal: dentro entre -10% e +5% da meta', () => {
    expect(estadoMacro('kcal', 1530, 1700, def)).toBe('dentro')
    expect(estadoMacro('kcal', 1785, 1700, def)).toBe('dentro')
    expect(estadoMacro('kcal', 1529, 1700, def)).toBe('fora')
    expect(estadoMacro('kcal', 1786, 1700, def)).toBe('fora')
  })
  it('proteína: basta chegar a 95% da meta, sem limite por cima', () => {
    expect(estadoMacro('proteina', 209, 220, def)).toBe('dentro')
    expect(estadoMacro('proteina', 300, 220, def)).toBe('dentro')
    expect(estadoMacro('proteina', 208, 220, def)).toBe('fora')
  })
  it('hidratos e gordura: ±10%', () => {
    expect(estadoMacro('hidratos', 90, 100, def)).toBe('dentro')
    expect(estadoMacro('gordura', 110, 100, def)).toBe('dentro')
    expect(estadoMacro('gordura', 111, 100, def)).toBe('fora')
  })
  it('sem meta ou sem valor não há estado', () => {
    expect(estadoMacro('hidratos', 150, undefined, def)).toBe('sem-meta')
    expect(estadoMacro('kcal', undefined, 1700, def)).toBe('vazio')
  })
})

describe('diaCumprido', () => {
  it('cumprido quando todos os macros com meta estão dentro', () => {
    expect(diaCumprido(dia({ kcal: 1700, proteina: 215, hidratos: 999 }), def)).toBe(true)
  })
  it('não cumprido se um macro com meta está fora ou por preencher', () => {
    expect(diaCumprido(dia({ kcal: 1900, proteina: 220 }), def)).toBe(false)
    expect(diaCumprido(dia({ kcal: 1700 }), def)).toBe(false)
  })
  it('usa as metas do tipo de dia', () => {
    expect(diaCumprido(dia({ tipoDia: 'refeed', kcal: 2500 }), def)).toBe(true)
    expect(diaCumprido(dia({ tipoDia: 'refeed', kcal: 1700 }), def)).toBe(false)
  })
  it('sem registo, ou sem nenhuma meta definida, não conta como cumprido', () => {
    expect(diaCumprido(undefined, def)).toBe(false)
    expect(diaCumprido(dia({ kcal: 1700 }), { ...def, metas: { normal: {}, refeed: {} } })).toBe(false)
  })
})
