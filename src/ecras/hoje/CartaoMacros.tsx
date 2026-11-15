import { useLiveQuery } from 'dexie-react-hooks'
import { CampoNumero } from '../../componentes/CampoNumero'
import type { TipoDia } from '../../dados/db'
import { guardarDia, lerDia } from '../../dados/dias'
import { lerDefinicoes } from '../../dados/operacoes'
import { diaCumprido, estadoMacro, MACROS, type Macro } from '../../logica/macros'

const NOME: Record<Macro, string> = {
  kcal: 'kcal',
  proteina: 'Proteína (g)',
  hidratos: 'Hidratos (g)',
  gordura: 'Gordura (g)',
}
const TIPOS: { id: TipoDia; nome: string }[] = [
  { id: 'normal', nome: 'Normal' },
  { id: 'refeed', nome: 'Refeed' },
]

export function CartaoMacros({ data }: { data: string }) {
  const dia = useLiveQuery(() => lerDia(data), [data])
  const def = useLiveQuery(lerDefinicoes, [])
  if (!dia || !def) return <section className="cartao" />

  const metas = def.metas[dia.tipoDia]

  return (
    <>
      <section className="cartao">
        <div className="cabecalho-linha">
          <h2 className="estica">
            Macros
            {diaCumprido(dia, def) && <small className="cumprido"> ✓ dentro da meta</small>}
          </h2>
          <div className="alternar" role="group" aria-label="Tipo de dia">
            {TIPOS.map((t) => (
              <button
                key={t.id}
                className={dia.tipoDia === t.id ? 'ativa' : ''}
                aria-pressed={dia.tipoDia === t.id}
                onClick={() => guardarDia(data, { tipoDia: t.id })}
              >
                {t.nome}
              </button>
            ))}
          </div>
        </div>

        <div className="grelha-2">
          {MACROS.map((m) => {
            const meta = metas[m]
            const estado = estadoMacro(m, dia[m], meta, def)
            const largura = meta && dia[m] != null ? Math.min(100, (dia[m]! / meta) * 100) : 0
            return (
              <div key={m} className={`macro ${estado}`}>
                <CampoNumero rotulo={NOME[m]} valor={dia[m]} aoMudar={(v) => guardarDia(data, { [m]: v })} />
                <div
                  className="progresso"
                  role="progressbar"
                  aria-label={`${NOME[m]} face à meta`}
                  aria-valuemin={0}
                  aria-valuemax={meta ?? 0}
                  aria-valuenow={dia[m] ?? 0}
                >
                  <div style={{ width: `${largura}%` }} />
                </div>
                <small className="suave">
                  {meta ? `meta ${meta}` : 'sem meta'}
                  {estado === 'dentro' && ' · dentro'}
                  {estado === 'fora' && (dia[m]! > meta! ? ' · acima' : ' · abaixo')}
                </small>
              </div>
            )
          })}
        </div>
      </section>

      <section className="cartao">
        <CampoNumero
          rotulo="Peso corporal da manhã (kg), opcional"
          decimal
          valor={dia.peso}
          aoMudar={(peso) => guardarDia(data, { peso })}
        />
      </section>
    </>
  )
}
