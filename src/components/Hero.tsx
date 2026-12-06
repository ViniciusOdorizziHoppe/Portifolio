import type { CSSProperties } from 'react'
import { TECH } from '../tech-icons'
import { CONTATO } from '../conteudo'
import { useMagnetico } from '../movimento'

const d = (n: number) => ({ '--d': n }) as CSSProperties

const ORDEM = ['TypeScript', 'React', 'Node.js', 'Python', 'JavaScript', 'MySQL', 'MongoDB', 'Git', 'Vite', 'GitHub']

const ICONES = ORDEM.map((nome) => TECH.find((t) => t.name === nome)).filter(
  (t): t is (typeof TECH)[number] => Boolean(t),
)

function Marquee() {
  const lista = [...ICONES, ...ICONES]
  return (
    <div className="marquee" aria-label="Tecnologias que uso">
      <div className="marquee__trilha">
        {lista.map((tec, i) => (
          <span className="marquee__item" key={`${tec.name}-${i}`} aria-hidden={i >= ICONES.length}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={tec.path} />
            </svg>
            {tec.name}
          </span>
        ))}
      </div>
    </div>
  )
}

/** Botão com magnetismo (mola) e press imediato. */
function Botao({
  href,
  children,
  variante = 'primario',
  externo,
}: {
  href: string
  children: React.ReactNode
  variante?: 'primario' | 'fantasma'
  externo?: boolean
}) {
  const ref = useMagnetico<HTMLAnchorElement>(5)
  return (
    <a
      ref={ref}
      className={`btn btn--${variante}`}
      href={href}
      {...(externo ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      {children}
    </a>
  )
}

export default function Hero() {
  return (
    <section className="hero" id="topo" aria-label="Apresentação">
      <div className="hero__brilho" aria-hidden="true" />
      <div className="hero__grade" aria-hidden="true" />

      <div className="hero__conteudo">
        <p className="selo entra" style={d(0)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="7" cy="7" r="1.4" fill="currentColor" stroke="none" />
            <circle cx="17" cy="7" r="1.4" fill="currentColor" stroke="none" />
            <circle cx="7" cy="17" r="1.4" fill="currentColor" stroke="none" />
            <circle cx="17" cy="17" r="1.4" fill="currentColor" stroke="none" />
          </svg>
          Seja bem-vindo ao meu site
        </p>

        <h1 className="hero__titulo">
          <span className="linha entra" style={d(1)}>
            Olá, sou <span className="script">Vinícius</span>
          </span>
          <span className="linha entra" style={d(2)}>
            Engenheiro de IA.
          </span>
        </h1>

        <p className="hero__sub entra" style={d(3)}>
          Desenvolvimento, inteligência artificial e soluções escaláveis. Faço produto web do
          primeiro commit ao deploy, aqui no Alto Vale (SC).
        </p>

        <div className="acoes entra" style={d(4)}>
          <Botao href={CONTATO.whatsapp} externo>
            Entre em contato
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Botao>
          <Botao href="#sobre" variante="fantasma">
            Sobre mim
          </Botao>
        </div>
      </div>

      <Marquee />
    </section>
  )
}
