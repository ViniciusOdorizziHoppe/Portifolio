import { useEffect, useRef, useState } from 'react'
import { CONTATO } from '../conteudo'

const LINKS = [
  { rotulo: 'Sobre', href: '#sobre-mim', id: 'sobre-mim' },
  { rotulo: 'Trajetória', href: '#trajetoria', id: 'trajetoria' },
  { rotulo: 'Projetos', href: '#projetos', id: 'projetos' },
]

/**
 * Menu fixo: transparente sobre o hero, vidro fosco depois que rola.
 * O link da seção em leitura ganha o traço de baixo.
 */
export default function Menu() {
  const [solido, setSolido] = useState(false)
  const [ativo, setAtivo] = useState<string | null>(null)
  const quadro = useRef(0)

  useEffect(() => {
    const medir = () => {
      quadro.current = 0
      setSolido(window.scrollY > 24)

      const linha = window.scrollY + window.innerHeight * 0.32
      let atual: string | null = null
      for (const link of LINKS) {
        const el = document.getElementById(link.id)
        if (el && el.getBoundingClientRect().top + window.scrollY <= linha) atual = link.id
      }
      setAtivo(atual)
    }

    const aoRolar = () => {
      if (quadro.current) return
      quadro.current = requestAnimationFrame(medir)
    }

    window.addEventListener('scroll', aoRolar, { passive: true })
    window.addEventListener('resize', aoRolar)
    medir()

    return () => {
      window.removeEventListener('scroll', aoRolar)
      window.removeEventListener('resize', aoRolar)
      if (quadro.current) cancelAnimationFrame(quadro.current)
    }
  }, [])

  return (
    <header className={`menu${solido ? ' menu--solido' : ''}`}>
      <a className="menu__marca" href="#topo" aria-label="Vinícius Odorizzi, ir para o topo">
        <span aria-hidden="true">VO</span>
        <small>Engenheiro de IA</small>
      </a>

      <nav aria-label="Navegação principal">
        {LINKS.map((link) => (
          <a
            key={link.href}
            href={link.href}
            className={ativo === link.id ? 'ativo' : undefined}
            aria-current={ativo === link.id ? 'true' : undefined}
          >
            {link.rotulo}
          </a>
        ))}
      </nav>

      <a className="menu__contato" href={`mailto:${CONTATO.email}`}>
        {CONTATO.email}
      </a>
    </header>
  )
}
