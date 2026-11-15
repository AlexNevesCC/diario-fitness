import { Calendario } from './progresso/Calendario'
import { EvolucaoExercicio } from './progresso/EvolucaoExercicio'
import { ResumoDaSemana } from './progresso/ResumoDaSemana'

export function Progresso({ aoAbrirDia }: { aoAbrirDia: (data: string) => void }) {
  return (
    <main className="pagina">
      <h1>Progresso</h1>
      <ResumoDaSemana />
      <EvolucaoExercicio />
      <Calendario aoAbrirDia={aoAbrirDia} />
    </main>
  )
}
