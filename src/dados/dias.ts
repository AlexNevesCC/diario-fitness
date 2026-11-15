import { tipoDiaPredefinido } from '../logica/macros'
import { db, type Dia } from './db'
import { lerDefinicoes } from './operacoes'

/** O registo do dia, ou um registo em branco com o tipo de dia predefinido. */
export async function lerDia(data: string): Promise<Dia> {
  const guardado = await db.dias.get(data)
  if (guardado) return guardado
  const { diaRefeed } = await lerDefinicoes()
  return { data, tipoDia: tipoDiaPredefinido(data, diaRefeed) }
}

/** Guarda alterações ao dia. Um valor `undefined` apaga esse campo. */
export async function guardarDia(data: string, alteracoes: Partial<Omit<Dia, 'data'>>): Promise<void> {
  await db.transaction('rw', db.dias, db.definicoes, async () => {
    const novo: Dia = { ...(await lerDia(data)), ...alteracoes }
    for (const chave of Object.keys(novo) as (keyof Dia)[]) {
      if (novo[chave] === undefined) delete novo[chave]
    }
    await db.dias.put(novo)
  })
}
