import type { ReactNode } from 'react'
import { useMagnetico } from '../movimento'

type Props = {
  href: string
  children: ReactNode
  variante?: 'primario' | 'fantasma'
  externo?: boolean
  className?: string
}

/**
 * Botão com atração magnética e press imediato (feedback no pointerdown,
 * não no release). A mola nunca bloqueia o clique.
 */
export default function Botao({ href, children, variante = 'primario', externo, className = '' }: Props) {
  const ref = useMagnetico<HTMLAnchorElement>(5)

  return (
    <a
      ref={ref}
      className={`btn btn--${variante} ${className}`.trim()}
      href={href}
      {...(externo ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      {children}
    </a>
  )
}
