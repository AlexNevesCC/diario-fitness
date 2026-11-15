import { useEffect, useState } from 'react'

export interface Descanso {
  /** momento em que o descanso acaba (Date.now()) */
  fim: number
  total: number
}

const relogio = (seg: number) => `${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}`

/** Barra de descanso por cima da barra inferior. Pode ser ignorada a qualquer momento. */
export function Temporizador({ descanso, aoFechar }: { descanso: Descanso; aoFechar: () => void }) {
  const [agora, setAgora] = useState(Date.now())
  const falta = Math.max(0, Math.ceil((descanso.fim - agora) / 1000))
  const acabou = falta === 0

  useEffect(() => {
    const relogioId = setInterval(() => setAgora(Date.now()), 250)
    return () => clearInterval(relogioId)
  }, [])

  useEffect(() => {
    if (!acabou) return
    navigator.vibrate?.([200, 100, 200])
    const fechar = setTimeout(aoFechar, 4000)
    return () => clearTimeout(fechar)
  }, [acabou])

  return (
    <div className={`temporizador ${acabou ? 'acabou' : ''}`} role="timer">
      <div className="temporizador-barra" style={{ width: `${(falta / descanso.total) * 100}%` }} />
      <span>{acabou ? 'Descanso terminado' : `Descanso ${relogio(falta)}`}</span>
      <button className="botao pequeno" onClick={aoFechar}>
        {acabou ? 'Fechar' : 'Ignorar'}
      </button>
    </div>
  )
}
