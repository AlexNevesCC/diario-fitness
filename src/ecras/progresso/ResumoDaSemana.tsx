import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from '../../dados/db'
import { lerDefinicoes } from '../../dados/operacoes'
import { curta, hoje, inicioDaSemana, somarDias } from '../../datas'
import { mediaMovel, resumoSemanal } from '../../logica/progresso'

const numero = (n: number) => String(n).replace('.', ',')

export function ResumoDaSemana() {
  const estaSemana = inicioDaSemana(hoje())
  const [inicio, setInicio] = useState(estaSemana)
  const fim = somarDias(inicio, 6)
  // A tendência do peso olha para o último dia da semana que já passou.
  const ate = fim > hoje() ? hoje() : fim

  const dados = useLiveQuery(async () => {
    const def = await lerDefinicoes()
    const dias = await db.dias.where('data').between(inicio, fim, true, true).toArray()
    const treinos = await db.treinos.where('data').between(inicio, fim, true, true).toArray()
    const pesos = await db.dias.where('data').between(somarDias(ate, -13), ate, true, true).toArray()
    return {
      resumo: resumoSemanal(dias, treinos, def),
      pesoAgora: mediaMovel(pesos, ate),
      pesoAntes: mediaMovel(pesos, somarDias(ate, -7)),
    }
  }, [inicio])

  if (!dados) return <section className="cartao" />
  const { resumo, pesoAgora, pesoAntes } = dados
  const variacao = pesoAgora != null && pesoAntes != null ? Math.round((pesoAgora - pesoAntes) * 10) / 10 : undefined

  return (
    <section className="cartao">
      <div className="cabecalho-linha">
        <button className="icone" aria-label="Semana anterior" onClick={() => setInicio(somarDias(inicio, -7))}>
          ‹
        </button>
        <div className="titulo-centro">
          <h2>{inicio === estaSemana ? 'Esta semana' : 'Semana'}</h2>
          <small className="suave">
            {curta(inicio)} a {curta(fim)}
          </small>
        </div>
        <button
          className="icone"
          aria-label="Semana seguinte"
          disabled={inicio === estaSemana}
          onClick={() => setInicio(somarDias(inicio, 7))}
        >
          ›
        </button>
      </div>

      <dl className="numeros">
        <div>
          <dt>Sessões feitas</dt>
          <dd>
            {resumo.sessoes}
            {resumo.bjj > 0 && <small> + {resumo.bjj} BJJ</small>}
          </dd>
        </div>
        <div>
          <dt>Dias dentro da meta</dt>
          <dd>
            {resumo.diasCumpridos}
            <small> de 7</small>
          </dd>
        </div>
        <div>
          <dt>Média de kcal</dt>
          <dd>{resumo.mediaKcal ?? '–'}</dd>
        </div>
        <div>
          <dt>Média de proteína</dt>
          <dd>
            {resumo.mediaProteina ?? '–'}
            {resumo.mediaProteina != null && <small> g</small>}
          </dd>
        </div>
        <div className="largo">
          <dt>Peso (média móvel de 7 dias)</dt>
          <dd>
            {pesoAgora != null ? numero(pesoAgora) : '–'}
            {pesoAgora != null && <small> kg</small>}
            {variacao != null && (
              <small>
                {' '}
                · {variacao > 0 ? '+' : variacao < 0 ? '−' : ''}
                {numero(Math.abs(variacao))} kg face aos 7 dias anteriores
              </small>
            )}
          </dd>
        </div>
      </dl>
    </section>
  )
}
