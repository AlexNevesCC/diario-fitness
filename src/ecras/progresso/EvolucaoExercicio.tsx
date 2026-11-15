import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { GraficoLinhas } from '../../componentes/GraficoLinhas'
import { db } from '../../dados/db'
import { curta } from '../../datas'
import { historicoExercicio } from '../../logica/progresso'
import { textoSerie } from '../../logica/treino'

const numero = (n: number) => String(n).replace('.', ',')

export function EvolucaoExercicio() {
  const [escolhido, setEscolhido] = useState<number | null>(null)
  const exercicios = useLiveQuery(() => db.exercicios.toArray(), [])
  // Por omissão, mostra o exercício treinado mais recentemente.
  const maisRecente = useLiveQuery(
    () => db.series.orderBy('data').reverse().filter((s) => s.confirmada).first().then((s) => s?.exercicioId ?? null),
    [],
  )
  const exercicioId = escolhido ?? maisRecente ?? null
  const pontos = useLiveQuery(
    async () =>
      exercicioId == null ? [] : historicoExercicio(await db.series.where('exercicioId').equals(exercicioId).toArray()),
    [exercicioId],
  )

  if (!exercicios || maisRecente === undefined) return <section className="cartao" />

  const ordenados = [...exercicios].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-PT'))
  const comCarga = pontos?.filter((p) => p.melhor.kg) ?? []

  return (
    <section className="cartao">
      <h2>Evolução por exercício</h2>

      {exercicios.length === 0 ? (
        <p className="vazio">Ainda não há exercícios.</p>
      ) : (
        <select
          aria-label="Exercício"
          value={exercicioId ?? ''}
          onChange={(e) => setEscolhido(Number(e.target.value))}
        >
          <option value="" disabled>
            Escolher exercício…
          </option>
          {ordenados.map((e) => (
            <option key={e.id} value={e.id}>
              {e.nome}
              {e.arquivado ? ' (arquivado)' : ''}
            </option>
          ))}
        </select>
      )}

      {exercicioId != null && pontos?.length === 0 && (
        <p className="vazio">Ainda não há séries confirmadas deste exercício.</p>
      )}

      {comCarga.length > 0 && (
        <GraficoLinhas
          rotulos={comCarga.map((p) => curta(p.data))}
          series={[
            { nome: '1RM estimado (kg)', cor: '#f5c542', valores: comCarga.map((p) => p.umRM) },
            { nome: 'Melhor série (kg)', cor: '#4cc38a', valores: comCarga.map((p) => p.melhor.kg!) },
          ]}
        />
      )}

      {pontos && pontos.length > 0 && (
        <>
          <h3>Últimas sessões</h3>
          <ul className="lista historico">
            {[...pontos]
              .reverse()
              .slice(0, 10)
              .map((p) => (
                <li key={p.data}>
                  <span className="data">{curta(p.data)}</span>
                  <span className="estica">
                    <strong>{textoSerie(p.melhor)}</strong>
                    <small className="suave">
                      {p.series
                        .map((s) => textoSerie(s) + (s.tipo === 'aquecimento' ? ' (aq.)' : '') + (s.recorde ? ' ★' : ''))
                        .join(' · ')}
                    </small>
                  </span>
                  {p.umRM > 0 && (
                    <span className="direita">
                      <strong>{numero(p.umRM)}</strong>
                      <small className="suave">1RM est.</small>
                    </span>
                  )}
                </li>
              ))}
          </ul>
        </>
      )}
    </section>
  )
}
