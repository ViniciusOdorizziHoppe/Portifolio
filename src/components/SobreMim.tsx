import type { CSSProperties } from 'react'
import { SOBRE } from '../conteudo'
import { useRevelar } from '../movimento'

const i = (n: number) => ({ '--i': n }) as CSSProperties

export default function SobreMim() {
  const ref = useRevelar<HTMLElement>()

  return (
    <section className="sessao" id="sobre-mim" aria-labelledby="titulo-sobre" ref={ref}>
      <p className="rotulo">01 / Sobre mim</p>

      <div className="sobre">
        <div className="sobre__texto stagger">
          <h2 className="titulo" id="titulo-sobre" style={i(0)}>
            {SOBRE.titulo}
          </h2>
          {SOBRE.paragrafos.map((paragrafo, n) => (
            <p key={paragrafo.slice(0, 24)} className="corpo" style={i(n + 1)}>
              {paragrafo}
            </p>
          ))}
        </div>

        <dl className="fatos stagger">
          {SOBRE.fatos.map((fato, n) => (
            <div key={fato.rotulo} style={i(n)}>
              <dt>{fato.rotulo}</dt>
              <dd>{fato.valor}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
