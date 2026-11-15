/** Datas guardadas como texto AAAA-MM-DD, na hora local do telemóvel. */

export function paraTexto(d: Date): string {
  const mes = String(d.getMonth() + 1).padStart(2, '0')
  const dia = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mes}-${dia}`
}

export function paraData(texto: string): Date {
  const [ano, mes, dia] = texto.split('-').map(Number)
  return new Date(ano, mes - 1, dia)
}

export const hoje = () => paraTexto(new Date())

export function somarDias(texto: string, dias: number): string {
  const d = paraData(texto)
  d.setDate(d.getDate() + dias)
  return paraTexto(d)
}

/** Ex.: "domingo, 15 de novembro" */
export function porExtenso(texto: string): string {
  return paraData(texto).toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long' })
}

/** Segunda-feira da semana a que o dia pertence. */
export function inicioDaSemana(texto: string): string {
  const diaSemana = paraData(texto).getDay() // 0 = domingo
  return somarDias(texto, diaSemana === 0 ? -6 : 1 - diaSemana)
}

/** Ex.: "12 nov" */
export function curta(texto: string): string {
  return paraData(texto).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short' }).replace('.', '')
}

/**
 * Semanas de um mês (mes: 1–12), de segunda a domingo.
 * As posições fora do mês ficam a null.
 */
export function semanasDoMes(ano: number, mes: number): (string | null)[][] {
  const primeiro = paraTexto(new Date(ano, mes - 1, 1))
  const diasNoMes = new Date(ano, mes, 0).getDate()
  const vaziosAntes = (paraData(primeiro).getDay() + 6) % 7
  const celulas: (string | null)[] = Array(vaziosAntes).fill(null)
  for (let d = 0; d < diasNoMes; d++) celulas.push(somarDias(primeiro, d))
  while (celulas.length % 7 !== 0) celulas.push(null)
  const semanas: (string | null)[][] = []
  for (let i = 0; i < celulas.length; i += 7) semanas.push(celulas.slice(i, i + 7))
  return semanas
}
