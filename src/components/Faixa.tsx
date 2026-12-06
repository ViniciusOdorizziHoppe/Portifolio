import { TECH } from '../tech-icons'

const SELECIONADAS = ['Python', 'TypeScript', 'JavaScript', 'React', 'Node.js', 'MySQL', 'MongoDB', 'Git']

const ICONES = SELECIONADAS.map((nome) => TECH.find((t) => t.name === nome)).filter(
  (t): t is (typeof TECH)[number] => Boolean(t),
)

/**
 * Faixa com o banner da marca (Engenheiro de IA) e a trilha de tecnologias
 * em mono, do jeito que aparece na arte — mas em DOM de verdade, para o
 * conteúdo existir para leitor de tela e para o Google.
 */
export default function Faixa() {
  return (
    <section className="faixa" aria-labelledby="titulo-faixa">
      <div className="faixa__inner">
        <div className="faixa__topo">
          <p className="mono" id="titulo-faixa">
            Identidade visual
          </p>
          <p className="mono">Banner · 2026</p>
        </div>

        <figure className="faixa__moldura">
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
          <p className="mono">Construindo o futuro com IA</p>

          <ul className="tecnologias" aria-label="Tecnologias que uso">
            {ICONES.map((tec) => (
              <li key={tec.name}>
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
