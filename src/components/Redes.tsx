import { REDES } from '../conteudo'
import { ICONES_REDE } from '../redes-icons'

/**
 * Redes no hero, agora monocromáticas: o traço herda a cor do texto,
 * então o conjunto fica no mesmo tom do resto da página.
 */
export default function Redes() {
  return (
    <ul className="redes">
      {REDES.map((rede) => (
        <li key={rede.nome}>
          <a
            href={rede.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={rede.nome}
            title={rede.nome}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={ICONES_REDE[rede.nome as keyof typeof ICONES_REDE]} fill="currentColor" />
            </svg>
          </a>
        </li>
      ))}
    </ul>
  )
}
