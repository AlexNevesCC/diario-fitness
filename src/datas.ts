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
