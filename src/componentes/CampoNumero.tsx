import { useEffect, useState } from 'react'

function paraNumero(texto: string): number | undefined {
  const limpo = texto.trim().replace(',', '.')
  if (!limpo) return undefined
  const n = Number(limpo)
  return Number.isFinite(n) && n >= 0 ? n : undefined
}

const paraTexto = (n: number | undefined) => (n == null ? '' : String(n).replace('.', ','))

interface Props {
  rotulo: string
  valor: number | undefined
  aoMudar: (valor: number | undefined) => void
  /** aceita casas decimais (ex.: kg) */
  decimal?: boolean
  placeholder?: string
}

/** Campo numérico grande que abre o teclado de números no telemóvel. Vazio = sem valor. */
export function CampoNumero({ rotulo, valor, aoMudar, decimal, placeholder }: Props) {
  const [texto, setTexto] = useState(paraTexto(valor))

  useEffect(() => {
    setTexto((atual) => (paraNumero(atual) === valor ? atual : paraTexto(valor)))
  }, [valor])

  return (
    <label className="campo">
      <span>{rotulo}</span>
      <input
        type="text"
        inputMode={decimal ? 'decimal' : 'numeric'}
        value={texto}
        placeholder={placeholder ?? '–'}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          const novo = e.target.value.replace(decimal ? /[^\d.,]/g : /\D/g, '')
          setTexto(novo)
          aoMudar(paraNumero(novo))
        }}
      />
    </label>
  )
}
