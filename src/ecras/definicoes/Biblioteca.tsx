import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db, type Exercicio } from '../../dados/db'
import { adicionarExercicio, arquivarExercicio, renomearExercicio } from '../../dados/operacoes'

async function tentar(acao: () => Promise<unknown>) {
  try {
    await acao()
  } catch (erro) {
    window.alert((erro as Error).message)
  }
}

export function Biblioteca() {
  const [verArquivados, setVerArquivados] = useState(false)
  const [novo, setNovo] = useState('')
  const todos = useLiveQuery(() => db.exercicios.toArray(), [])

  const ordenar = (lista: Exercicio[]) => lista.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-PT'))
  const ativos = ordenar(todos?.filter((e) => !e.arquivado) ?? [])
  const arquivados = ordenar(todos?.filter((e) => e.arquivado) ?? [])

  function renomear(e: Exercicio) {
    const nome = window.prompt('Novo nome do exercício', e.nome)
    if (nome == null || nome.trim() === e.nome) return
    void tentar(() => renomearExercicio(e.id!, nome))
  }

  return (
    <section className="cartao">
      <h2>Biblioteca de exercícios</h2>

      {todos?.length === 0 && <p className="vazio">Ainda não adicionaste exercícios.</p>}

      <ul className="lista">
        {ativos.map((e) => (
          <li key={e.id}>
            <span className="linha-principal texto">{e.nome}</span>
            <button className="botao pequeno" onClick={() => renomear(e)}>
              Renomear
            </button>
            <button className="botao pequeno" onClick={() => arquivarExercicio(e.id!, true)}>
              Arquivar
            </button>
          </li>
        ))}
      </ul>

      <form
        className="linha-form"
        onSubmit={(ev) => {
          ev.preventDefault()
          void tentar(async () => {
            await adicionarExercicio(novo)
            setNovo('')
          })
        }}
      >
        <input
          type="text"
          value={novo}
          placeholder="Nome do exercício"
          aria-label="Nome do novo exercício"
          onChange={(e) => setNovo(e.target.value)}
        />
        <button className="botao" type="submit" disabled={!novo.trim()}>
          Adicionar
        </button>
      </form>

      {arquivados.length > 0 && (
        <>
          <button className="ligacao" onClick={() => setVerArquivados(!verArquivados)}>
            {verArquivados ? 'Esconder' : 'Mostrar'} arquivados ({arquivados.length})
          </button>
          {verArquivados && (
            <ul className="lista">
              {arquivados.map((e) => (
                <li key={e.id}>
                  <span className="linha-principal texto suave">{e.nome}</span>
                  <button className="botao pequeno" onClick={() => arquivarExercicio(e.id!, false)}>
                    Repor
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  )
}
