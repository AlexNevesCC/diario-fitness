import { useLiveQuery } from 'dexie-react-hooks'
import { CampoNumero } from '../../componentes/CampoNumero'
import type { Metas, TipoDia } from '../../dados/db'
import { guardarDefinicoes, lerDefinicoes } from '../../dados/operacoes'

const DIAS_SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
const TIPOS: { id: TipoDia; nome: string }[] = [
  { id: 'normal', nome: 'Normal' },
  { id: 'refeed', nome: 'Refeed' },
]
const MACROS: { id: keyof Metas; nome: string }[] = [
  { id: 'kcal', nome: 'kcal' },
  { id: 'proteina', nome: 'Proteína (g)' },
  { id: 'hidratos', nome: 'Hidratos (g)' },
  { id: 'gordura', nome: 'Gordura (g)' },
]

export function MetasDia() {
  const def = useLiveQuery(lerDefinicoes, [])
  if (!def) return null

  function mudarMeta(tipo: TipoDia, macro: keyof Metas, valor: number | undefined) {
    const metas = { ...def!.metas, [tipo]: { ...def!.metas[tipo], [macro]: valor } }
    if (valor == null) delete metas[tipo][macro]
    void guardarDefinicoes({ metas })
  }

  return (
    <section className="cartao">
      <h2>Metas por tipo de dia</h2>

      {TIPOS.map((tipo) => (
        <div key={tipo.id}>
          <h3>{tipo.nome}</h3>
          <div className="grelha-4">
            {MACROS.map((m) => (
              <CampoNumero
                key={m.id}
                rotulo={m.nome}
                valor={def.metas[tipo.id][m.id]}
                aoMudar={(v) => mudarMeta(tipo.id, m.id, v)}
              />
            ))}
          </div>
        </div>
      ))}

      <label className="campo">
        <span>Dia da semana que é Refeed</span>
        <select
          value={def.diaRefeed}
          onChange={(e) => guardarDefinicoes({ diaRefeed: Number(e.target.value) })}
        >
          {DIAS_SEMANA.map((nome, i) => (
            <option key={i} value={i}>
              {nome}
            </option>
          ))}
        </select>
      </label>

      <h3>Tolerâncias (%)</h3>
      <p className="suave">
        Um dia conta como "dentro da meta" se ficar dentro destas margens. Hidratos e gordura só contam se
        tiverem meta.
      </p>
      <div className="grelha-4">
        <CampoNumero
          rotulo="kcal abaixo"
          valor={def.kcalAbaixoPct}
          aoMudar={(v) => guardarDefinicoes({ kcalAbaixoPct: v ?? 0 })}
        />
        <CampoNumero
          rotulo="kcal acima"
          valor={def.kcalAcimaPct}
          aoMudar={(v) => guardarDefinicoes({ kcalAcimaPct: v ?? 0 })}
        />
        <CampoNumero
          rotulo="Proteína mín."
          valor={def.proteinaMinPct}
          aoMudar={(v) => guardarDefinicoes({ proteinaMinPct: v ?? 0 })}
        />
        <CampoNumero
          rotulo="Hidr./gord. ±"
          valor={def.outrosPct}
          aoMudar={(v) => guardarDefinicoes({ outrosPct: v ?? 0 })}
        />
      </div>
    </section>
  )
}
