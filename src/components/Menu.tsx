import { useEffect, useRef, useState } from 'react'
import { CONTATO } from '../conteudo'
import { Mola } from '../mola'
import {
  animarMolas,
  definirMovimento,
  movimentoReduzido,
  useProgresso,
} from '../movimento'

const LINKS = [
  { rotulo: 'Sobre', href: '#sobre-mim', id: 'sobre-mim' },
  { rotulo: 'Trajetória', href: '#trajetoria', id: 'trajetoria' },
  { rotulo: 'Projetos', href: '#projetos', id: 'projetos' },
]

/**
 * Menu fixo. Sobre o hero fica transparente; depois que rola vira vidro.
 * O item em leitura ganha uma pílula que desliza por mola até ele, e uma
 * linha no topo mostra o quanto da página já foi lido.
 */
export default function Menu() {
  const [solido, setSolido] = useState(false)
  const [ativo, setAtivo] = useState<string | null>(null)
  const [reduzido, setReduzido] = useState(() => movimentoReduzido())

  const quadro = useRef(0)
  const navRef = useRef<HTMLElement>(null)
  const pilula = useRef<HTMLSpanElement>(null)
  const progresso = useProgresso<HTMLDivElement>()
  const medirPilula = useRef<() => void>(() => {})

  // pílula do item ativo: molas de posição e largura
  useEffect(() => {
    const nav = navRef.current
    const elemento = pilula.current
    if (!nav || !elemento) return

    const mx = new Mola(0, 1, 0.35)
    const mw = new Mola(0, 1, 0.35)
    const mo = new Mola(0, 1, 0.4)

    const laco = animarMolas([mx, mw, mo], () => {
      elemento.style.transform = `translate3d(${mx.v.toFixed(2)}px, 0, 0)`
      elemento.style.width = `${Math.max(0, mw.v).toFixed(2)}px`
      elemento.style.opacity = mo.v.toFixed(3)
    })

    const medir = () => {
      const alvo = nav.querySelector<HTMLElement>('a.ativo')
      if (!alvo) {
        mo.irPara(0)
        laco.iniciar()
        return
      }
      const rn = nav.getBoundingClientRect()
      const ra = alvo.getBoundingClientRect()
      mx.irPara(ra.left - rn.left)
      mw.irPara(ra.width)
      mo.irPara(1)
      laco.iniciar()
    }

    medirPilula.current = medir
    medir()
    window.addEventListener('resize', medir)
    return () => {
      window.removeEventListener('resize', medir)
      laco.parar()
    }
  }, [])

  useEffect(() => {
    medirPilula.current()
  }, [ativo])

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

  const alternarMovimento = () => {
    const novo = !reduzido
    setReduzido(novo)
    definirMovimento(novo)
  }

  return (
    <>
      <header className={`menu${solido ? ' menu--solido' : ''}`}>
        <a className="menu__marca" href="#topo" aria-label="Vinícius Odorizzi, ir para o topo">
          <span aria-hidden="true">VO</span>
          <small>Engenheiro de IA</small>
        </a>

        <nav aria-label="Navegação principal" ref={navRef}>
          <span className="menu__pilula" aria-hidden="true" ref={pilula} />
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

        <div className="menu__acoes">
          <button
            type="button"
            className="menu__mov"
            onClick={alternarMovimento}
            aria-pressed={reduzido}
            aria-label={reduzido ? 'Ligar animações' : 'Reduzir animações'}
            title={reduzido ? 'Ligar animações' : 'Reduzir animações'}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M3 12h4l2.5-6 4 12 2.5-6h5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          <a className="menu__contato" href={`mailto:${CONTATO.email}`}>
            {CONTATO.email}
          </a>
        </div>
      </header>

      <div className="progresso" aria-hidden="true">
        <div ref={progresso} />
      </div>
    </>
  )
}
