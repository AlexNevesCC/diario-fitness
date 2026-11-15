import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { CampoNumero } from '../../componentes/CampoNumero'
import type { Exercicio, ExercicioDoTreino, Serie, TipoSerie, Treino } from '../../dados/db'
import {
  adicionarSerie,
  atualizarSerie,
  confirmarSerie,
  exercicioEfetivo,
  removerUltimaSerie,
  reporExercicio,
  saltarExercicio,
  seriesDoDia,
  substituirExercicio,
  ultimaVez,
} from '../../dados/treinos'
import { textoSerie } from '../../logica/treino'

const ORDEM_TIPOS: TipoSerie[] = ['normal', 'aquecimento', 'dropset', 'restpause']
const NOME_TIPO: Record<TipoSerie, string> = {
  normal: 'Normal',
  aquecimento: 'Aquecimento',
  dropset: 'Drop set',
  restpause: 'Rest pause',
}
const SIGLA_TIPO: Record<TipoSerie, string> = { normal: '', aquecimento: 'Aq', dropset: 'Drop', restpause: 'RP' }

const relogio = (seg: number) => `${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}`

interface Props {
  data: string
  indice: number
  item: ExercicioDoTreino
  treino: Treino
  exercicios: Exercicio[]
  iniciarDescanso: (segundos: number) => void
}

export function CartaoExercicio({ data, indice, item, treino, exercicios, iniciarDescanso }: Props) {
  const [opcoes, setOpcoes] = useState(false)
  const efetivoId = exercicioEfetivo(item)
  const series = useLiveQuery(() => seriesDoDia(data, efetivoId), [data, efetivoId])
  const ultimas = useLiveQuery(() => ultimaVez(efetivoId, data), [data, efetivoId])

  const nome = (id: number) => exercicios.find((e) => e.id === id)?.nome ?? 'Exercício apagado'
  const noTreino = new Set(treino.exercicios.flatMap((e) => [e.exercicioId, exercicioEfetivo(e)]))
  const substitutos = exercicios
    .filter((e) => !e.arquivado && !noTreino.has(e.id!))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-PT'))

  async function confirmar(s: Serie) {
    await confirmarSerie(s.id!, !s.confirmada)
    if (!s.confirmada) iniciarDescanso(item.descansoSeg)
  }

  function mudarTipo(s: Serie) {
    const seguinte = ORDEM_TIPOS[(ORDEM_TIPOS.indexOf(s.tipo) + 1) % ORDEM_TIPOS.length]
    void atualizarSerie(s.id!, { tipo: seguinte })
  }

  async function saltar() {
    if (series?.some((s) => s.confirmada) && !window.confirm('Saltar apaga as séries já confirmadas. Continuar?')) return
    setOpcoes(false)
    await saltarExercicio(data, indice)
  }

  async function substituir(substitutoId: number) {
    if (series?.some((s) => s.confirmada) && !window.confirm('Substituir apaga as séries já confirmadas. Continuar?')) return
    setOpcoes(false)
    await substituirExercicio(data, indice, substitutoId)
  }

  let numeroSerie = 0

  return (
    <section className={`cartao ${item.estado === 'saltado' ? 'saltado' : ''}`}>
      <div className="cabecalho-linha">
        <div className="titulo-exercicio">
          <h3>{nome(efetivoId)}</h3>
          <small className="suave">
            {item.estado === 'substituido' && <>Em vez de: {nome(item.exercicioId)} · </>}
            {item.estado === 'saltado'
              ? 'Saltado'
              : `${item.seriesAlvo} × ${item.repsMin}–${item.repsMax}` +
                (item.descansoSeg > 0 ? ` · descanso ${relogio(item.descansoSeg)}` : '')}
          </small>
        </div>
        {item.estado === 'feito' ? (
          <button
            className="icone"
            aria-label={`Opções de ${nome(efetivoId)}`}
            aria-expanded={opcoes}
            onClick={() => setOpcoes(!opcoes)}
          >
            ⋯
          </button>
        ) : (
          <button className="botao pequeno" onClick={() => reporExercicio(data, indice)}>
            Repor
          </button>
        )}
      </div>

      {opcoes && (
        <div className="opcoes">
          <button className="botao pequeno" onClick={saltar}>
            Saltar exercício
          </button>
          <select
            value=""
            aria-label="Substituir por outro exercício"
            onChange={(e) => substituir(Number(e.target.value))}
          >
            <option value="" disabled>
              Substituir por…
            </option>
            {substitutos.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nome}
              </option>
            ))}
          </select>
        </div>
      )}

      {item.estado !== 'saltado' && series && (
        <>
          <div className="serie cabecalho-series" aria-hidden="true">
            <span />
            <span>kg</span>
            <span>reps</span>
            <span>RPE</span>
            <span />
          </div>

          {series.map((s, i) => {
            if (s.tipo !== 'aquecimento') numeroSerie++
            const anterior = ultimas?.[i]
            return (
              <div key={s.id} className={`linha-serie ${s.confirmada ? 'confirmada' : ''}`}>
                <div className="serie">
                  <button
                    className={`tipo-serie tipo-${s.tipo}`}
                    aria-label={`Tipo de série: ${NOME_TIPO[s.tipo]}. Tocar para mudar.`}
                    onClick={() => mudarTipo(s)}
                  >
                    {SIGLA_TIPO[s.tipo] || numeroSerie}
                  </button>
                  <CampoNumero compacto decimal rotulo="kg" valor={s.kg} aoMudar={(kg) => atualizarSerie(s.id!, { kg })} />
                  <CampoNumero compacto rotulo="reps" valor={s.reps} aoMudar={(reps) => atualizarSerie(s.id!, { reps })} />
                  <CampoNumero compacto decimal rotulo="RPE" valor={s.rpe} aoMudar={(rpe) => atualizarSerie(s.id!, { rpe })} />
                  <button
                    className="visto"
                    aria-label={s.confirmada ? 'Série confirmada. Tocar para desfazer.' : 'Confirmar série'}
                    aria-pressed={s.confirmada}
                    onClick={() => confirmar(s)}
                  >
                    ✓
                  </button>
                </div>
                <small className="suave por-baixo">
                  {s.recorde && <strong className="recorde">★ Recorde pessoal </strong>}
                  {anterior && <>Última vez: {textoSerie(anterior)}</>}
                  {s.tipo !== 'normal' && <> · {NOME_TIPO[s.tipo]}</>}
                </small>
              </div>
            )
          })}

          <div className="botoes-series">
            <button className="botao pequeno" disabled={series.length <= 1} onClick={() => removerUltimaSerie(data, efetivoId)}>
              − Série
            </button>
            <button className="botao pequeno" onClick={() => adicionarSerie(data, efetivoId)}>
              + Série
            </button>
          </div>
        </>
      )}
    </section>
  )
}
