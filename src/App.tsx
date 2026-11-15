import { useState } from 'react'
import { Definicoes } from './ecras/Definicoes'

type Separador = 'hoje' | 'progresso' | 'definicoes'

const SEPARADORES: { id: Separador; nome: string; icone: string }[] = [
  { id: 'hoje', nome: 'Hoje', icone: 'M5 4h14v16H5zM5 9h14M9 2v4M15 2v4' },
  { id: 'progresso', nome: 'Progresso', icone: 'M4 20V4M4 20h16M8 15l4-5 3 3 4-6' },
  { id: 'definicoes', nome: 'Definições', icone: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 4v6M8 14v6' },
]

function EmBreve({ titulo, etapa }: { titulo: string; etapa: string }) {
  return (
    <main className="pagina">
      <h1>{titulo}</h1>
      <section className="cartao">
        <p className="suave">Este ecrã chega na {etapa}.</p>
      </section>
    </main>
  )
}

export function App() {
  const [separador, setSeparador] = useState<Separador>('definicoes')

  return (
    <>
      {separador === 'hoje' && <EmBreve titulo="Hoje" etapa="etapa b" />}
      {separador === 'progresso' && <EmBreve titulo="Progresso" etapa="etapa d" />}
      {separador === 'definicoes' && <Definicoes />}

      <nav className="barra-inferior">
        {SEPARADORES.map((s) => (
          <button
            key={s.id}
            className={s.id === separador ? 'ativo' : ''}
            aria-current={s.id === separador ? 'page' : undefined}
            onClick={() => setSeparador(s.id)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={s.icone} />
            </svg>
            {s.nome}
          </button>
        ))}
      </nav>
    </>
  )
}
