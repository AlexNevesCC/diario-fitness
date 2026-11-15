import { useState } from 'react'
import { Temporizador, type Descanso } from './componentes/Temporizador'
import { Definicoes } from './ecras/Definicoes'
import { Hoje } from './ecras/Hoje'
import { Progresso } from './ecras/Progresso'
import { hoje } from './datas'

type Separador = 'hoje' | 'progresso' | 'definicoes'

const SEPARADORES: { id: Separador; nome: string; icone: string }[] = [
  { id: 'hoje', nome: 'Hoje', icone: 'M5 4h14v16H5zM5 9h14M9 2v4M15 2v4' },
  { id: 'progresso', nome: 'Progresso', icone: 'M4 20V4M4 20h16M8 15l4-5 3 3 4-6' },
  { id: 'definicoes', nome: 'Definições', icone: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 4v6M8 14v6' },
]

export function App() {
  const [separador, setSeparador] = useState<Separador>('hoje')
  // O dia aberto no ecrã Hoje vive aqui para o calendário do Progresso o poder mudar.
  const [data, setData] = useState(hoje())
  // O descanso vive aqui para continuar a contar ao mudar de separador.
  const [descanso, setDescanso] = useState<Descanso | null>(null)

  function iniciarDescanso(segundos: number) {
    setDescanso(segundos > 0 ? { fim: Date.now() + segundos * 1000, total: segundos } : null)
  }

  return (
    <>
      {separador === 'hoje' && (
        <Hoje
          data={data}
          setData={setData}
          iniciarDescanso={iniciarDescanso}
          aoAbrirDefinicoes={() => setSeparador('definicoes')}
        />
      )}
      {separador === 'progresso' && (
        <Progresso
          aoAbrirDia={(dia) => {
            setData(dia)
            setSeparador('hoje')
          }}
        />
      )}
      {separador === 'definicoes' && <Definicoes />}

      {descanso && <Temporizador key={descanso.fim} descanso={descanso} aoFechar={() => setDescanso(null)} />}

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
