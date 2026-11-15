import { useLiveQuery } from 'dexie-react-hooks'
import { useRef, useState } from 'react'
import { exportar, importar, nomeDoFicheiro } from '../../dados/copia'
import { lerDefinicoes } from '../../dados/operacoes'

function paraFicheiro(copia: Awaited<ReturnType<typeof exportar>>): File {
  return new File([JSON.stringify(copia, null, 2)], nomeDoFicheiro(copia), { type: 'application/json' })
}

function descarregar(ficheiro: File) {
  const url = URL.createObjectURL(ficheiro)
  const ligacao = document.createElement('a')
  ligacao.href = url
  ligacao.download = ficheiro.name
  document.body.append(ligacao)
  ligacao.click()
  ligacao.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export function CopiaSeguranca() {
  const def = useLiveQuery(lerDefinicoes, [])
  const [mensagem, setMensagem] = useState('')
  const escolherFicheiro = useRef<HTMLInputElement>(null)

  // Em telemóveis, "Partilhar" deixa guardar o ficheiro nos Ficheiros, no Drive, no email, etc.
  const podePartilhar =
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [new File(['{}'], 'teste.json', { type: 'application/json' })] })

  async function guardarNoAparelho() {
    const ficheiro = paraFicheiro(await exportar())
    descarregar(ficheiro)
    setMensagem(`Cópia guardada: ${ficheiro.name} (vê na pasta de transferências).`)
  }

  async function partilhar() {
    const ficheiro = paraFicheiro(await exportar())
    try {
      await navigator.share({ files: [ficheiro], title: 'Cópia de segurança do Diário Fitness' })
      setMensagem(`Cópia partilhada: ${ficheiro.name}.`)
    } catch {
      setMensagem('Partilha cancelada. Podes usar "Guardar no aparelho".')
    }
  }

  async function restaurar(ficheiro: File | undefined) {
    if (!ficheiro) return
    try {
      const dados = JSON.parse(await ficheiro.text())
      if (!window.confirm('Importar SUBSTITUI todos os dados atuais pelos da cópia. Continuar?')) return
      await importar(dados)
      setMensagem('Cópia restaurada com sucesso.')
    } catch (erro) {
      setMensagem(
        erro instanceof SyntaxError
          ? 'Não consegui ler o ficheiro: não é um JSON válido.'
          : (erro as Error).message,
      )
    } finally {
      if (escolherFicheiro.current) escolherFicheiro.current.value = ''
    }
  }

  const ultima = def?.ultimaExportacao
    ? new Date(def.ultimaExportacao).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric' })
    : 'nunca'

  return (
    <section className="cartao" id="copia-seguranca">
      <h2>Cópia de segurança</h2>
      <p className="suave">
        Os teus dados só existem neste telemóvel. Exporta uma cópia de vez em quando e guarda-a noutro sítio.
        Última exportação: <strong>{ultima}</strong>.
      </p>

      <div className="coluna">
        {podePartilhar && (
          <button className="botao largo" onClick={partilhar}>
            Exportar e partilhar…
          </button>
        )}
        <button className={`botao largo ${podePartilhar ? 'contorno' : ''}`} onClick={guardarNoAparelho}>
          Exportar para o aparelho
        </button>
        <button className="botao largo contorno" onClick={() => escolherFicheiro.current?.click()}>
          Importar cópia…
        </button>
      </div>
      <input
        ref={escolherFicheiro}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(e) => restaurar(e.target.files?.[0])}
      />

      {mensagem && (
        <p className="mensagem" role="status">
          {mensagem}
        </p>
      )}
    </section>
  )
}
