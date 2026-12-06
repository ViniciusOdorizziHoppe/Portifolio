import type { CSSProperties } from 'react'
import { REDES } from '../conteudo'
import { ICONES_REDE } from '../redes-icons'

/**
 * Redes no hero, monocromáticas: o traço herda a cor do texto.
 * Alvos de 44px no toque, como a HIG pede para controles.
 */
export default function Redes({ className = '', style }: { className?: string; style?: CSSProperties }) {
  return (
    <ul className={`redes ${className}`.trim()} style={style}>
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
