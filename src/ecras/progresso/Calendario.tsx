import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from '../../dados/db'
import { lerDefinicoes } from '../../dados/operacoes'
import { hoje, paraData, semanasDoMes } from '../../datas'
import { diaCumprido } from '../../logica/macros'

const DIAS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']
const NOMES_DIAS = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo']

export function Calendario({ aoAbrirDia }: { aoAbrirDia: (data: string) => void }) {
  const agora = paraData(hoje())
  const [ano, setAno] = useState(agora.getFullYear())
  const [mes, setMes] = useState(agora.getMonth() + 1)
  const semanas = semanasDoMes(ano, mes)
  const prefixo = `${ano}-${String(mes).padStart(2, '0')}`
  const mesAtual = ano === agora.getFullYear() && mes === agora.getMonth() + 1

  const marcas = useLiveQuery(async () => {
    const def = await lerDefinicoes()
    const treinos = await db.treinos.where('data').startsWith(prefixo).toArray()
    const dias = await db.dias.where('data').startsWith(prefixo).toArray()
    return {
      treino: new Map(treinos.filter((t) => t.feito).map((t) => [t.data, t.tipo])),
      macros: new Set(dias.filter((d) => diaCumprido(d, def)).map((d) => d.data)),
    }
  }, [prefixo])

  function mudarMes(delta: number) {
    const d = new Date(ano, mes - 1 + delta, 1)
    setAno(d.getFullYear())
    setMes(d.getMonth() + 1)
  }

  const titulo = new Date(ano, mes - 1, 1).toLocaleDateString('pt-PT', { month: 'long', year: 'numeric' })

  return (
    <section className="cartao">
      <div className="cabecalho-linha">
        <button className="icone" aria-label="Mês anterior" onClick={() => mudarMes(-1)}>
          ‹
        </button>
        <h2 className="titulo-centro maiuscula">{titulo}</h2>
        <button className="icone" aria-label="Mês seguinte" disabled={mesAtual} onClick={() => mudarMes(1)}>
          ›
        </button>
      </div>

      <div className="calendario">
        {DIAS.map((d, i) => (
          <span key={i} className="dia-semana" title={NOMES_DIAS[i]}>
            {d}
          </span>
        ))}
        {semanas.flat().map((data, i) => {
          if (!data) return <span key={i} />
          const treino = marcas?.treino.get(data)
          const macros = marcas?.macros.has(data)
          const descricao = [
            String(Number(data.slice(8))),
            treino === 'bjj' ? 'BJJ feito' : treino ? 'treino feito' : '',
            macros ? 'macros cumpridos' : '',
          ]
            .filter(Boolean)
            .join(', ')
          return (
            <button
              key={i}
              className={`dia ${data === hoje() ? 'hoje' : ''}`}
              disabled={data > hoje()}
              aria-label={descricao}
              onClick={() => aoAbrirDia(data)}
            >
              {Number(data.slice(8))}
              <span className="marcas">
                {treino && <i className={treino === 'bjj' ? 'marca-bjj' : 'marca-treino'} />}
                {macros && <i className="marca-macros" />}
              </span>
            </button>
          )
        })}
      </div>

      <p className="legenda suave">
        <span>
          <i className="marca-treino" /> treino
        </span>
        <span>
          <i className="marca-bjj" /> BJJ
        </span>
        <span>
          <i className="marca-macros" /> macros cumpridos
        </span>
      </p>
      <p className="suave">Toca num dia para o abrir e editar.</p>
    </section>
  )
}
