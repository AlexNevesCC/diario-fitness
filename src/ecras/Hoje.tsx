import { useState } from 'react'
import { hoje, porExtenso, somarDias } from '../datas'
import { CartaoTreino } from './hoje/CartaoTreino'

export function Hoje({ iniciarDescanso }: { iniciarDescanso: (segundos: number) => void }) {
  const [data, setData] = useState(hoje())
  const eHoje = data === hoje()

  return (
    <main className="pagina">
      <header className="cabecalho-dia">
        <button className="icone" aria-label="Dia anterior" onClick={() => setData(somarDias(data, -1))}>
          ‹
        </button>
        <div>
          <h1>{eHoje ? 'Hoje' : data === somarDias(hoje(), -1) ? 'Ontem' : porExtenso(data).split(',')[0]}</h1>
          <small className="suave">{porExtenso(data)}</small>
        </div>
        <button
          className="icone"
          aria-label="Dia seguinte"
          disabled={eHoje}
          onClick={() => setData(somarDias(data, 1))}
        >
          ›
        </button>
      </header>

      {!eHoje && (
        <button className="ligacao centro" onClick={() => setData(hoje())}>
          Voltar a hoje
        </button>
      )}

      <CartaoTreino key={data} data={data} iniciarDescanso={iniciarDescanso} />

      <section className="cartao">
        <h2>Macros</h2>
        <p className="suave">Chega na etapa c.</p>
      </section>
    </main>
  )
}
