import type { CSSProperties } from 'react'
import { TECH } from '../tech-icons'
import { useRevelar } from '../movimento'

const SELECIONADAS = ['Python', 'TypeScript', 'JavaScript', 'React', 'Node.js', 'MySQL', 'MongoDB', 'Git']

const ICONES = SELECIONADAS.map((nome) => TECH.find((t) => t.name === nome)).filter(
  (t): t is (typeof TECH)[number] => Boolean(t),
)

const i = (n: number) => ({ '--i': n }) as CSSProperties

/**
 * Faixa com o banner da marca e a trilha de tecnologias em mono.
 * O banner entra materializando (desfoque + escala), a lista entra em cascata.
 */
export default function Faixa() {
  const ref = useRevelar<HTMLElement>()

  return (
    <section className="faixa" aria-labelledby="titulo-faixa" ref={ref}>
      <div className="faixa__inner">
        <div className="faixa__topo stagger">
          <p className="mono" id="titulo-faixa">
            Identidade visual
          </p>
          <p className="mono" style={i(1)}>
            Banner · 2026
          </p>
        </div>

        <figure className="faixa__moldura" style={i(2)}>
          <img
            src="/banner-ia.jpg"
            alt="Banner do Vinícius: Engenheiro de IA, construindo o futuro com IA, com um cérebro em malha de pontos e ícones de Python, TypeScript, Java, JavaScript, Docker e AWS"
            width={2000}
            height={744}
            loading="lazy"
            decoding="async"
          />
        </figure>

        <div className="faixa__perna">
          <p className="mono" style={i(3)}>
            Construindo o futuro com IA
          </p>

          <ul className="tecnologias stagger" aria-label="Tecnologias que uso">
            {ICONES.map((tec, n) => (
              <li key={tec.name} style={i(n)}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d={tec.path} />
                </svg>
                {tec.name}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
