import { useEffect, useRef, useState } from 'react'
import { CONTATO } from '../conteudo'
import { Mola } from '../mola'
import { animarMolas, definirMovimento, movimentoReduzido, useProgresso } from '../movimento'

const LINKS = [
  { rotulo: 'Início', href: '#topo', id: 'topo' },
  { rotulo: 'Sobre', href: '#sobre', id: 'sobre' },
  { rotulo: 'Serviços', href: '#servicos', id: 'servicos' },
  { rotulo: 'Projetos', href: '#projetos', id: 'projetos' },
  { rotulo: 'Contato', href: '#contato', id: 'contato' },
]

/**
 * Nav em pílula flutuante. No desktop: links com traço que desliza por mola.
 * No mobile: os links entram num painel que abre/fecha com mola, sem prender
 * o usuário (clique fora, Esc ou toque em um link fecham na hora).
 */
export default function Menu() {
  const [solido, setSolido] = useState(false)
  const [ativo, setAtivo] = useState<string>('topo')
  const [reduzido, setReduzido] = useState(() => movimentoReduzido())
  const [aberto, setAberto] = useState(false)

  const quadro = useRef(0)
  const linksRef = useRef<HTMLDivElement>(null)
  const traco = useRef<HTMLSpanElement>(null)
  const painel = useRef<HTMLDivElement>(null)
  const progresso = useProgresso<HTMLDivElement>()
  const medirTraco = useRef<() => void>(() => {})
  const sPainel = useRef(new Mola(0, 1, 0.35))

  // traço do item em leitura
  useEffect(() => {
    const links = linksRef.current
    const elemento = traco.current
    if (!links || !elemento) return

    const mx = new Mola(0, 1, 0.32)
    const mw = new Mola(0, 1, 0.32)
    const mo = new Mola(0, 1, 0.4)
    const laco = animarMolas([mx, mw, mo], () => {
      elemento.style.transform = `translate3d(${mx.v.toFixed(2)}px, 0, 0)`
      elemento.style.width = `${Math.max(0, mw.v).toFixed(2)}px`
      elemento.style.opacity = mo.v.toFixed(3)
    })

    const medir = () => {
      const alvo = links.querySelector<HTMLElement>('a.ativo')
      if (!alvo) {
        mo.irPara(0)
        laco.iniciar()
        return
      }
      const rl = links.getBoundingClientRect()
      const ra = alvo.getBoundingClientRect()
      mx.irPara(ra.left - rl.left + 10)
      mw.irPara(Math.max(0, ra.width - 20))
      mo.irPara(1)
      laco.iniciar()
    }

    medirTraco.current = medir
    medir()
    window.addEventListener('resize', medir)
    return () => {
      window.removeEventListener('resize', medir)
      laco.parar()
    }
  }, [])

  useEffect(() => {
    medirTraco.current()
  }, [ativo])

  // painel do mobile
  useEffect(() => {
    const el = painel.current
    if (!el) return
    const laco = animarMolas([sPainel.current], () => {
      const p = sPainel.current.v
      el.style.setProperty('--pp', p.toFixed(3))
      el.style.setProperty('--py', `${((1 - p) * -14).toFixed(2)}px`)
      el.style.visibility = p > 0.01 ? 'visible' : 'hidden'
      el.style.pointerEvents = p > 0.5 ? 'auto' : 'none'
    })
    laco.iniciar()
    return () => laco.parar()
  }, [aberto])

  useEffect(() => {
    sPainel.current.irPara(aberto ? 1 : 0)
    if (!aberto) return
    const fechar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAberto(false)
    }
    window.addEventListener('keydown', fechar)
    return () => window.removeEventListener('keydown', fechar)
  }, [aberto])

  // rolagem: sólido + seção em leitura
  useEffect(() => {
    const medir = () => {
      quadro.current = 0
      setSolido(window.scrollY > 30)

      const linha = window.scrollY + window.innerHeight * 0.35
      let atual = 'topo'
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
      <header className={`nav${solido ? ' nav--solido' : ''}`}>
        <a className="nav__marca" href="#topo" aria-label="Vinícius Odorizzi, ir para o topo">
          <i aria-hidden="true">VO</i>
          <b>Vinícius Odorizzi</b>
        </a>

        <div className="nav__links" ref={linksRef}>
          <span className="nav__traco" aria-hidden="true" ref={traco} />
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
        </div>

        <button
          type="button"
          className="nav__mov"
          onClick={alternarMovimento}
          aria-pressed={reduzido}
          aria-label={reduzido ? 'Ligar animações' : 'Reduzir animações'}
          title={reduzido ? 'Ligar animações' : 'Reduzir animações'}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <path d="M3 12h4l2.5-6 4 12 2.5-6h5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <button
          type="button"
          className="nav__abrir"
          onClick={() => setAberto((v) => !v)}
          aria-expanded={aberto}
          aria-controls="menu-mobile"
          aria-label={aberto ? 'Fechar menu' : 'Abrir menu'}
        >
          <span data-aberto={aberto} aria-hidden="true">
            <i />
            <i />
          </span>
        </button>
      </header>

      <div
        className={`painel-fundo${aberto ? ' ativo' : ''}`}
        onClick={() => setAberto(false)}
        aria-hidden="true"
      />

      <div className="painel" id="menu-mobile" ref={painel}>
        {LINKS.map((link) => (
          <a
            key={link.href}
            href={link.href}
            className={ativo === link.id ? 'ativo' : undefined}
            onClick={() => setAberto(false)}
          >
            {link.rotulo}
          </a>
        ))}

        <div className="painel__pe">
          <a href={`mailto:${CONTATO.email}`}>{CONTATO.email}</a>
          <button
            type="button"
            className="nav__mov"
            onClick={alternarMovimento}
            aria-pressed={reduzido}
            aria-label={reduzido ? 'Ligar animações' : 'Reduzir animações'}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
              <path d="M3 12h4l2.5-6 4 12 2.5-6h5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>

      <div className="progresso" aria-hidden="true">
        <div ref={progresso} />
      </div>
    </>
  )
}
