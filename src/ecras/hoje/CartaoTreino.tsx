import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { db } from '../../dados/db'
import { listarSessoes } from '../../dados/operacoes'
import { guardarTreino, iniciarTreino, removerTreino, sugerirSessao, type Escolha } from '../../dados/treinos'
import { CartaoExercicio } from './CartaoExercicio'

interface Props {
  data: string
  iniciarDescanso: (segundos: number) => void
}

export function CartaoTreino({ data, iniciarDescanso }: Props) {
  // null = carregado e não existe; undefined = ainda a carregar
  const treino = useLiveQuery(() => db.treinos.get(data).then((t) => t ?? null), [data])
  const sessoes = useLiveQuery(listarSessoes, [])
  const sugerida = useLiveQuery(() => sugerirSessao(data).then((s) => s ?? null), [data])
  const exercicios = useLiveQuery(() => db.exercicios.toArray(), [])

  if (treino === undefined || !sessoes || sugerida === undefined || !exercicios) {
    return <section className="cartao" />
  }

  async function escolher(escolha: Escolha) {
    const mesma =
      treino?.tipo === escolha.tipo &&
      (escolha.tipo !== 'sessao' || treino.sessaoModeloId === escolha.sessaoId)
    if (mesma) return
    if (treino?.tipo === 'sessao' && treino.feito) {
      if (!window.confirm('Já confirmaste séries neste dia. Trocar apaga-as. Continuar?')) return
    }
    await iniciarTreino(data, escolha)
  }

  async function limpar() {
    if (!window.confirm('Apagar o treino deste dia?')) return
    await removerTreino(data)
  }

  const escolhida = (id: number) => treino?.tipo === 'sessao' && treino.sessaoModeloId === id
  const sessaoApagada =
    treino?.tipo === 'sessao' && !sessoes.some((s) => s.id === treino.sessaoModeloId)

  return (
    <>
      <section className="cartao">
        <h2>
          Treino
          {sessaoApagada && <small> · {treino.nomeSessao}</small>}
        </h2>

        {!treino && sugerida && (
          <p className="suave">
            Próxima na rotação: <strong>{sugerida.nome}</strong>. Toca para começar.
          </p>
        )}
        {sessoes.length === 0 && (
          <p className="suave">Ainda não há sessões. Cria a tua rotação nas Definições.</p>
        )}

        <div className="escolhas">
          {sessoes.map((s) => (
            <button
              key={s.id}
              className={`escolha ${escolhida(s.id!) ? 'ativa' : ''} ${!treino && sugerida?.id === s.id ? 'sugerida' : ''}`}
              aria-pressed={escolhida(s.id!)}
              onClick={() => escolher({ tipo: 'sessao', sessaoId: s.id! })}
            >
              {s.nome}
            </button>
          ))}
          <button
            className={`escolha ${treino?.tipo === 'bjj' ? 'ativa' : ''}`}
            aria-pressed={treino?.tipo === 'bjj'}
            onClick={() => escolher({ tipo: 'bjj' })}
          >
            BJJ
          </button>
          <button
            className={`escolha ${treino?.tipo === 'descanso' ? 'ativa' : ''}`}
            aria-pressed={treino?.tipo === 'descanso'}
            onClick={() => escolher({ tipo: 'descanso' })}
          >
            Descanso
          </button>
        </div>

        {treino?.tipo === 'bjj' && (
          <button
            className={`botao largo ${treino.feito ? '' : 'contorno'}`}
            aria-pressed={treino.feito}
            onClick={() => guardarTreino(data, { feito: !treino.feito })}
          >
            {treino.feito ? '✓ BJJ feito' : 'Marcar BJJ como feito'}
          </button>
        )}
        {treino?.tipo === 'descanso' && <p className="suave">Dia de descanso.</p>}
      </section>

      {treino?.tipo === 'sessao' &&
        treino.exercicios.map((item, indice) => (
          <CartaoExercicio
            key={`${indice}-${item.estado}-${item.substitutoId ?? ''}`}
            data={data}
            indice={indice}
            item={item}
            treino={treino}
            exercicios={exercicios}
            iniciarDescanso={iniciarDescanso}
          />
        ))}

      {treino?.tipo === 'sessao' && treino.exercicios.length === 0 && (
        <p className="vazio">Esta sessão não tem exercícios. Adiciona-os nas Definições.</p>
      )}

      {treino && (
        <section className="cartao">
          <Notas data={data} iniciais={treino.notas} />
          <button className="ligacao" onClick={limpar}>
            Apagar o treino deste dia
          </button>
        </section>
      )}
    </>
  )
}

function Notas({ data, iniciais }: { data: string; iniciais: string }) {
  const [texto, setTexto] = useState(iniciais)

  // Guarda pouco depois de parar de escrever.
  useEffect(() => {
    if (texto === iniciais) return
    const espera = setTimeout(() => guardarTreino(data, { notas: texto }), 400)
    return () => clearTimeout(espera)
  }, [texto])

  return (
    <label className="campo sem-margem">
      <span>Notas da sessão</span>
      <textarea
        rows={3}
        value={texto}
        placeholder="Como correu?"
        onChange={(e) => setTexto(e.target.value)}
        onBlur={() => texto !== iniciais && guardarTreino(data, { notas: texto })}
      />
    </label>
  )
}
