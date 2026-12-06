import type { CSSProperties } from 'react'
import { TRAJETORIA } from '../conteudo'
import { useRevelar } from '../movimento'

const i = (n: number) => ({ '--i': n }) as CSSProperties

export default function Trajetoria() {
  const ref = useRevelar<HTMLElement>()

  return (
    <section className="sessao" id="trajetoria" aria-labelledby="titulo-trajetoria" ref={ref}>
      <p className="rotulo">02 / Trajetória</p>

      <h2 className="titulo" id="titulo-trajetoria">
        Onde eu estou e como cheguei aqui.
      </h2>

      <ol className="linha-tempo stagger">
        {TRAJETORIA.map((etapa, n) => (
          <li className="etapa" key={`${etapa.ano}-${etapa.titulo}`} style={i(n)}>
            <span className="etapa__ano">{etapa.ano}</span>
            <div>
              <h3 className="etapa__titulo">
                {etapa.titulo}
                {etapa.agora && <span className="marca">próximo</span>}
              </h3>
              <p className="etapa__texto">{etapa.texto}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
