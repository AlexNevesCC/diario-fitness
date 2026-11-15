import { db } from './db'
import { guardarDefinicoes } from './operacoes'

const TABELAS = ['exercicios', 'sessoesModelo', 'dias', 'treinos', 'series', 'definicoes'] as const
type NomeTabela = (typeof TABELAS)[number]

export interface Copia {
  app: 'diario-fitness'
  versao: 1
  exportadoEm: string
  tabelas: Record<NomeTabela, unknown[]>
}

/** Junta todos os dados num objeto pronto a guardar como JSON e regista a data da cópia. */
export async function exportar(): Promise<Copia> {
  const exportadoEm = new Date().toISOString()
  await guardarDefinicoes({ ultimaExportacao: exportadoEm })
  const tabelas = {} as Copia['tabelas']
  await db.transaction('r', db.tables, async () => {
    for (const nome of TABELAS) tabelas[nome] = await db.table(nome).toArray()
  })
  return { app: 'diario-fitness', versao: 1, exportadoEm, tabelas }
}

function validar(dados: unknown): Copia {
  const copia = dados as Partial<Copia> | null
  if (!copia || typeof copia !== 'object' || copia.app !== 'diario-fitness') {
    throw new Error('Este ficheiro não é uma cópia de segurança do Diário Fitness.')
  }
  if (copia.versao !== 1) {
    throw new Error('Esta cópia foi feita por uma versão mais recente da app. Atualiza a app e tenta de novo.')
  }
  for (const nome of TABELAS) {
    if (!Array.isArray(copia.tabelas?.[nome])) throw new Error('O ficheiro da cópia está incompleto ou danificado.')
  }
  return copia as Copia
}

/** Substitui TODOS os dados pelos da cópia. Se o ficheiro for inválido, não toca em nada. */
export async function importar(dados: unknown): Promise<void> {
  const copia = validar(dados)
  await db.transaction('rw', db.tables, async () => {
    for (const nome of TABELAS) {
      await db.table(nome).clear()
      await db.table(nome).bulkAdd(copia.tabelas[nome])
    }
  })
}

export const nomeDoFicheiro = (copia: Copia) => `diario-fitness-${copia.exportadoEm.slice(0, 10)}.json`

const SETE_DIAS = 7 * 24 * 60 * 60 * 1000

/** Há dados e a última exportação tem mais de 7 dias (ou nunca se fez)? */
export function precisaDeAviso(ultimaExportacao: string | undefined, temDados: boolean, agora = new Date()): boolean {
  if (!temDados) return false
  if (!ultimaExportacao) return true
  return agora.getTime() - new Date(ultimaExportacao).getTime() > SETE_DIAS
}

export async function temDados(): Promise<boolean> {
  return (await db.treinos.count()) + (await db.dias.count()) > 0
}
