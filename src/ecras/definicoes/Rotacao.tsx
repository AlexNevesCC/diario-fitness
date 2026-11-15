import { useLiveQuery } from 'dexie-react-hooks'
import { criarSessao, listarSessoes, moverSessao } from '../../dados/operacoes'

export function Rotacao({ aoAbrir }: { aoAbrir: (id: number) => void }) {
  const sessoes = useLiveQuery(listarSessoes, [])

  async function nova() {
    const nome = window.prompt('Nome da nova sessão (ex.: A, B, Pernas)')
    if (!nome?.trim()) return
    aoAbrir(await criarSessao(nome))
  }

  return (
    <section className="cartao">
      <h2>Rotação</h2>
      <p className="suave">
        A app sugere as sessões por esta ordem e volta ao início no fim da lista.
      </p>

      {sessoes?.length === 0 && <p className="vazio">Ainda não criaste nenhuma sessão.</p>}

      <ul className="lista">
        {sessoes?.map((s, i) => (
          <li key={s.id}>
            <button className="linha-principal" onClick={() => aoAbrir(s.id!)}>
              <span className="numero">{i + 1}</span>
              <span>
                <strong>{s.nome}</strong>
                <small>
                  {s.exercicios.length === 1 ? '1 exercício' : `${s.exercicios.length} exercícios`}
                </small>
              </span>
            </button>
            <button
              className="icone"
              aria-label={`Subir ${s.nome}`}
              disabled={i === 0}
              onClick={() => moverSessao(s.id!, -1)}
            >
              ▲
            </button>
            <button
              className="icone"
              aria-label={`Descer ${s.nome}`}
              disabled={i === sessoes.length - 1}
              onClick={() => moverSessao(s.id!, 1)}
            >
              ▼
            </button>
          </li>
        ))}
      </ul>

      <button className="botao largo" onClick={nova}>
        + Nova sessão
      </button>
    </section>
  )
}
