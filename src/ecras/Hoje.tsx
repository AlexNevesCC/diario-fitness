import { hoje, porExtenso, somarDias } from '../datas'
import { CartaoMacros } from './hoje/CartaoMacros'
import { CartaoTreino } from './hoje/CartaoTreino'

interface Props {
  data: string
  setData: (data: string) => void
  iniciarDescanso: (segundos: number) => void
}

export function Hoje({ data, setData, iniciarDescanso }: Props) {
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

      <CartaoMacros key={`macros-${data}`} data={data} />
    </main>
  )
}
