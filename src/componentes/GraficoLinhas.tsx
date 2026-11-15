export interface SerieGrafico {
  nome: string
  cor: string
  valores: number[]
}

const L = 320
const A = 170
const MARGEM = { cima: 10, baixo: 22, esq: 36, dir: 10 }

const numero = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',')

/** Gráfico de linhas simples. Todas as séries partilham o eixo e os mesmos rótulos em baixo. */
export function GraficoLinhas({ series, rotulos }: { series: SerieGrafico[]; rotulos: string[] }) {
  const todos = series.flatMap((s) => s.valores)
  let min = Math.min(...todos)
  let max = Math.max(...todos)
  if (min === max) {
    min -= 5
    max += 5
  }
  const folga = (max - min) * 0.1
  min -= folga
  max += folga

  const n = rotulos.length
  const x = (i: number) =>
    n === 1 ? (MARGEM.esq + L - MARGEM.dir) / 2 : MARGEM.esq + (i / (n - 1)) * (L - MARGEM.esq - MARGEM.dir)
  const y = (v: number) => MARGEM.cima + (1 - (v - min) / (max - min)) * (A - MARGEM.cima - MARGEM.baixo)
  const linhasGuia = [max - folga, (min + max) / 2, min + folga]

  return (
    <figure className="grafico">
      <svg viewBox={`0 0 ${L} ${A}`} role="img" aria-label={series.map((s) => s.nome).join(' e ')}>
        {linhasGuia.map((v, i) => (
          <g key={i}>
            <line x1={MARGEM.esq} x2={L - MARGEM.dir} y1={y(v)} y2={y(v)} className="guia" />
            <text x={MARGEM.esq - 6} y={y(v) + 4} textAnchor="end">
              {numero(v)}
            </text>
          </g>
        ))}
        <text x={MARGEM.esq} y={A - 5} textAnchor="start">
          {rotulos[0]}
        </text>
        {n > 1 && (
          <text x={L - MARGEM.dir} y={A - 5} textAnchor="end">
            {rotulos[n - 1]}
          </text>
        )}
        {series.map((s) => (
          <g key={s.nome} stroke={s.cor} fill={s.cor}>
            <polyline fill="none" strokeWidth="2" points={s.valores.map((v, i) => `${x(i)},${y(v)}`).join(' ')} />
            {s.valores.map((v, i) => (
              <circle key={i} cx={x(i)} cy={y(v)} r={n > 25 ? 1.5 : 3} stroke="none" />
            ))}
          </g>
        ))}
      </svg>
      <figcaption>
        {series.map((s) => (
          <span key={s.nome}>
            <i style={{ background: s.cor }} />
            {s.nome}
          </span>
        ))}
      </figcaption>
    </figure>
  )
}
