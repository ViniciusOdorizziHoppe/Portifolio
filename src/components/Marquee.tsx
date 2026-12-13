import { TECH } from '../tech-icons'

const ORDEM = ['TypeScript', 'React', 'Node.js', 'Python', 'JavaScript', 'MySQL', 'MongoDB', 'Git', 'Vite', 'GitHub']

const ICONES = ORDEM.map((nome) => TECH.find((t) => t.name === nome)).filter(
  (t): t is (typeof TECH)[number] => Boolean(t),
)

/**
 * Trilha de tecnologias que fica abaixo do hero (antes vivia dentro de Hero.tsx).
 * O CSS continua em index.css (.marquee) para não duplicar.
 */
export default function Marquee() {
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
