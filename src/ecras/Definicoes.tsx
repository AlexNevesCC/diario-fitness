import { useState } from 'react'
import { CopiaSeguranca } from './definicoes/CopiaSeguranca'
import { Biblioteca } from './definicoes/Biblioteca'
import { DadosExemplo } from './definicoes/DadosExemplo'
import { EditorSessao } from './definicoes/EditorSessao'
import { MetasDia } from './definicoes/MetasDia'
import { Rotacao } from './definicoes/Rotacao'

export function Definicoes() {
  const [sessaoAberta, setSessaoAberta] = useState<number | null>(null)

  if (sessaoAberta != null) {
    return <EditorSessao id={sessaoAberta} aoFechar={() => setSessaoAberta(null)} />
  }

  return (
    <main className="pagina">
      <h1>Definições</h1>
      <Rotacao aoAbrir={setSessaoAberta} />
      <Biblioteca />
      <MetasDia />
      <CopiaSeguranca />
      <DadosExemplo />
    </main>
  )
}
