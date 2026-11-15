import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { CampoNumero } from '../../componentes/CampoNumero'
import { db, type ExercicioPlaneado, type SessaoModelo } from '../../dados/db'
import { adicionarExercicio, apagarSessao, guardarSessao } from '../../dados/operacoes'

const NOVO = '__novo__'

export function EditorSessao({ id, aoFechar }: { id: number; aoFechar: () => void }) {
  const [sessao, setSessao] = useState<SessaoModelo | null>(null)
  const [escolha, setEscolha] = useState('')
  const exercicios = useLiveQuery(() => db.exercicios.toArray(), [])

  useEffect(() => {
    db.sessoesModelo.get(id).then((s) => (s ? setSessao(s) : aoFechar()))
  }, [id])

  if (!sessao || !exercicios) return <main className="pagina" />

  // Cada alteração é guardada de imediato: não há botão "Guardar".
  function mudar(alteracoes: Partial<SessaoModelo>) {
    const nova = { ...sessao!, ...alteracoes }
    setSessao(nova)
    void guardarSessao(nova)
  }

  function mudarExercicio(indice: number, alteracoes: Partial<ExercicioPlaneado>) {
    mudar({
      exercicios: sessao!.exercicios.map((e, i) => (i === indice ? { ...e, ...alteracoes } : e)),
    })
  }

  function mover(indice: number, delta: -1 | 1) {
    const lista = [...sessao!.exercicios]
    const para = indice + delta
    if (para < 0 || para >= lista.length) return
    ;[lista[indice], lista[para]] = [lista[para], lista[indice]]
    mudar({ exercicios: lista })
  }

  async function adicionar(valor: string) {
    let exercicioId: number
    if (valor === NOVO) {
      const nome = window.prompt('Nome do novo exercício')
      if (!nome?.trim()) return
      try {
        exercicioId = await adicionarExercicio(nome)
      } catch (erro) {
        window.alert((erro as Error).message)
        return
      }
    } else {
      exercicioId = Number(valor)
    }
    mudar({
      exercicios: [
        ...sessao!.exercicios,
        { exercicioId, seriesAlvo: 3, repsMin: 8, repsMax: 12, descansoSeg: 120 },
      ],
    })
    setEscolha('')
  }

  async function apagar() {
    if (!window.confirm(`Apagar a sessão "${sessao!.nome}" da rotação? O histórico de treinos mantém-se.`)) return
    await apagarSessao(id)
    aoFechar()
  }

  const usados = new Set(sessao.exercicios.map((e) => e.exercicioId))
  const disponiveis = exercicios
    .filter((e) => !e.arquivado && !usados.has(e.id!))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-PT'))

  return (
    <main className="pagina">
      <button className="voltar" onClick={aoFechar}>
        ‹ Definições
      </button>

      <section className="cartao">
        <label className="campo">
          <span>Nome da sessão</span>
          <input
            type="text"
            value={sessao.nome}
            onChange={(e) => mudar({ nome: e.target.value })}
            onBlur={() => !sessao.nome.trim() && mudar({ nome: 'Sem nome' })}
          />
        </label>
      </section>

      {sessao.exercicios.length === 0 && (
        <p className="vazio">Esta sessão ainda não tem exercícios.</p>
      )}

      {sessao.exercicios.map((plano, i) => {
        const exercicio = exercicios.find((e) => e.id === plano.exercicioId)
        return (
          <section className="cartao" key={plano.exercicioId}>
            <div className="cabecalho-linha">
              <h3>
                {exercicio?.nome ?? 'Exercício apagado'}
                {exercicio?.arquivado && <small> (arquivado)</small>}
              </h3>
              <button className="icone" aria-label="Subir" disabled={i === 0} onClick={() => mover(i, -1)}>
                ▲
              </button>
              <button
                className="icone"
                aria-label="Descer"
                disabled={i === sessao.exercicios.length - 1}
                onClick={() => mover(i, 1)}
              >
                ▼
              </button>
              <button
                className="icone perigo"
                aria-label={`Remover ${exercicio?.nome ?? 'exercício'}`}
                onClick={() => mudar({ exercicios: sessao.exercicios.filter((_, j) => j !== i) })}
              >
                ✕
              </button>
            </div>
            <div className="grelha-4">
              <CampoNumero
                rotulo="Séries"
                valor={plano.seriesAlvo}
                aoMudar={(v) => mudarExercicio(i, { seriesAlvo: v ?? 0 })}
              />
              <CampoNumero
                rotulo="Reps mín."
                valor={plano.repsMin}
                aoMudar={(v) => mudarExercicio(i, { repsMin: v ?? 0 })}
              />
              <CampoNumero
                rotulo="Reps máx."
                valor={plano.repsMax}
                aoMudar={(v) => mudarExercicio(i, { repsMax: v ?? 0 })}
              />
              <CampoNumero
                rotulo="Descanso (s)"
                valor={plano.descansoSeg}
                aoMudar={(v) => mudarExercicio(i, { descansoSeg: v ?? 0 })}
              />
            </div>
          </section>
        )
      })}

      <section className="cartao">
        <label className="campo">
          <span>Adicionar exercício</span>
          <select value={escolha} onChange={(e) => adicionar(e.target.value)}>
            <option value="" disabled>
              Escolher…
            </option>
            {disponiveis.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nome}
              </option>
            ))}
            <option value={NOVO}>+ Criar novo exercício…</option>
          </select>
        </label>
      </section>

      <button className="botao largo perigo" onClick={apagar}>
        Apagar sessão
      </button>
    </main>
  )
}
