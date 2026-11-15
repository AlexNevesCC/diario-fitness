import { useLiveQuery } from 'dexie-react-hooks'
import { apagarExemplo, criarExemplo, temExemplo } from '../../dados/operacoes'

export function DadosExemplo() {
  const existe = useLiveQuery(temExemplo, [])

  return (
    <section className="cartao">
      <h2>Dados de exemplo</h2>
      <p className="suave">
        Só para experimentar a app: duas sessões, quatro exercícios e três semanas de histórico inventado. Apagar
        o exemplo não toca nos teus dados.
      </p>
      {existe ? (
        <button
          className="botao largo perigo"
          onClick={() => window.confirm('Apagar todos os dados de exemplo?') && apagarExemplo()}
        >
          Apagar dados de exemplo
        </button>
      ) : (
        <button className="botao largo" onClick={() => criarExemplo()}>
          Criar dados de exemplo
        </button>
      )}
    </section>
  )
}
