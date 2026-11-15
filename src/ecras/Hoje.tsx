import { useLiveQuery } from 'dexie-react-hooks'
import { precisaDeAviso, temDados } from '../dados/copia'
import { lerDefinicoes } from '../dados/operacoes'
import { hoje, porExtenso, somarDias } from '../datas'
import { CartaoMacros } from './hoje/CartaoMacros'
import { CartaoTreino } from './hoje/CartaoTreino'

interface Props {
  data: string
  setData: (data: string) => void
  iniciarDescanso: (segundos: number) => void
  aoAbrirDefinicoes: () => void
}

export function Hoje({ data, setData, iniciarDescanso, aoAbrirDefinicoes }: Props) {
  const avisarCopia = useLiveQuery(
    async () => precisaDeAviso((await lerDefinicoes()).ultimaExportacao, await temDados()),
    [],
  )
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

      {avisarCopia && (
        <button className="aviso" onClick={aoAbrirDefinicoes}>
          Está na altura de fazer uma cópia de segurança. <u>Exportar</u>
        </button>
      )}

      <CartaoMacros key={`macros-${data}`} data={data} />
    </main>
  )
}
