import Dexie, { type Table } from 'dexie'

export interface Exercicio {
  id?: number
  nome: string
  arquivado: boolean
  exemplo?: boolean
}

export interface ExercicioPlaneado {
  exercicioId: number
  seriesAlvo: number
  repsMin: number
  repsMax: number
  descansoSeg: number
}

export interface SessaoModelo {
  id?: number
  nome: string
  ordem: number
  exercicios: ExercicioPlaneado[]
  exemplo?: boolean
}

export type TipoDia = 'normal' | 'refeed'

export interface Dia {
  data: string // AAAA-MM-DD
  tipoDia: TipoDia
  kcal?: number
  proteina?: number
  hidratos?: number
  gordura?: number
  peso?: number
  exemplo?: boolean
}

/** Cópia do plano no momento do treino, mais o que aconteceu ao exercício nesse dia. */
export interface ExercicioDoTreino extends ExercicioPlaneado {
  estado: 'feito' | 'saltado' | 'substituido'
  substitutoId?: number
}

export interface Treino {
  data: string // AAAA-MM-DD
  tipo: 'sessao' | 'bjj' | 'descanso'
  sessaoModeloId?: number
  nomeSessao?: string
  notas: string
  feito: boolean
  exercicios: ExercicioDoTreino[]
  exemplo?: boolean
}

export type TipoSerie = 'normal' | 'aquecimento' | 'dropset' | 'restpause'

export interface Serie {
  id?: number
  data: string
  exercicioId: number
  ordem: number
  kg?: number
  reps?: number
  rpe?: number
  tipo: TipoSerie
  confirmada: boolean
  recorde: boolean
  exemplo?: boolean
}

export interface Metas {
  kcal?: number
  proteina?: number
  hidratos?: number
  gordura?: number
}

export interface Definicoes {
  metas: Record<TipoDia, Metas>
  /** 0 = domingo … 6 = sábado */
  diaRefeed: number
  /** Tolerâncias em percentagem */
  kcalAbaixoPct: number
  kcalAcimaPct: number
  proteinaMinPct: number
  outrosPct: number
  ultimaExportacao?: string
}

export class BaseDeDados extends Dexie {
  exercicios!: Table<Exercicio, number>
  sessoesModelo!: Table<SessaoModelo, number>
  dias!: Table<Dia, string>
  treinos!: Table<Treino, string>
  series!: Table<Serie, number>
  definicoes!: Table<Definicoes & { chave: string }, string>

  constructor() {
    super('diario-fitness')
    this.version(1).stores({
      exercicios: '++id, nome',
      sessoesModelo: '++id, ordem',
      dias: 'data',
      treinos: 'data',
      series: '++id, data, exercicioId, [exercicioId+data]',
      definicoes: 'chave',
    })
  }
}

export const db = new BaseDeDados()
