import { useEffect, useRef } from 'react'
import { Mola, semMovimento } from '../mola'
import { animarMolas, podeAnimar, ponteiroFino } from '../movimento'
import { CONTATO } from '../conteudo'
import Botao from './Botao'
import Redes from './Redes'

/** Números que caem atrás do texto, como no retrato em binário do banner. */
function ChuvaBinaria() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reduzido = semMovimento()
    let largura = 0
    let altura = 0
    let fonte = 13
    let colunas = 0
    let gotas: number[] = []
    let raf = 0
    let rodando = false
    let visivel = true

    const medir = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const r = canvas.getBoundingClientRect()
      largura = r.width
      altura = r.height
      canvas.width = Math.max(1, Math.floor(largura * dpr))
      canvas.height = Math.max(1, Math.floor(altura * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      fonte = largura < 640 ? 11 : 13
      colunas = Math.max(8, Math.floor(largura / (fonte * 1.2)))
      gotas = Array.from({ length: colunas }, () => Math.random() * (altura / fonte))
      ctx.clearRect(0, 0, largura, altura)
    }

    const desenhar = () => {
      // some com o rastro sem pintar fundo: o canvas continua transparente
      ctx.globalCompositeOperation = 'destination-out'
      ctx.fillStyle = 'rgba(0, 0, 0, 0.10)'
      ctx.fillRect(0, 0, largura, altura)
      ctx.globalCompositeOperation = 'source-over'
      ctx.font = `${fonte}px "JetBrains Mono", ui-monospace, monospace`
      for (let i = 0; i < colunas; i++) {
        const x = i * fonte * 1.2 + 3
        const y = gotas[i] * fonte
        const brilho = Math.random() > 0.97
        ctx.fillStyle = brilho ? 'rgba(255,255,255,0.40)' : 'rgba(255,255,255,0.12)'
        ctx.fillText(Math.random() > 0.5 ? '1' : '0', x, y)
        if (y > altura && Math.random() > 0.975) gotas[i] = 0
        gotas[i] += 1
      }
    }

    const quadro = () => {
      if (!rodando) return
      desenhar()
      raf = requestAnimationFrame(quadro)
    }

    const iniciar = () => {
      if (reduzido || rodando) return
      rodando = true
      raf = requestAnimationFrame(quadro)
    }

    const parar = () => {
      rodando = false
      cancelAnimationFrame(raf)
    }

    medir()
    if (reduzido) {
      for (let i = 0; i < 60; i++) desenhar()
    } else {
      iniciar()
    }

    const io = new IntersectionObserver(
      ([entrada]) => {
        visivel = entrada.isIntersecting
        if (visivel && !reduzido) iniciar()
        else parar()
      },
      { threshold: 0 },
    )
    io.observe(canvas)

    const aoRedimensionar = () => medir()
    const aoTrocarAba = () => (document.hidden || !visivel ? parar() : iniciar())
    window.addEventListener('resize', aoRedimensionar)
    document.addEventListener('visibilitychange', aoTrocarAba)

    return () => {
      parar()
      io.disconnect()
      window.removeEventListener('resize', aoRedimensionar)
      document.removeEventListener('visibilitychange', aoTrocarAba)
    }
  }, [])

  return <canvas ref={canvasRef} className="hero__chuva" aria-hidden="true" />
}

/** Fio de circuito dos cantos, o mesmo desenho do banner. */
function Circuito() {
  return (
    <div className="hero__circuito" aria-hidden="true">
      <svg width="220" height="120" viewBox="0 0 220 120" style={{ top: '18%', left: 0 }}>
        <path d="M0 12 H120 L148 40 H220" fill="none" stroke="currentColor" strokeWidth="1" />
        <circle cx="120" cy="12" r="2.6" fill="currentColor" />
        <circle cx="148" cy="40" r="2.6" fill="currentColor" />
      </svg>
      <svg width="260" height="140" viewBox="0 0 260 140" style={{ bottom: '9%', right: 0 }}>
        <path d="M260 128 H150 L118 96 H0" fill="none" stroke="currentColor" strokeWidth="1" />
        <path d="M260 96 H196 L170 70 H96" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.6" />
        <circle cx="150" cy="128" r="2.6" fill="currentColor" />
        <circle cx="196" cy="96" r="2.6" fill="currentColor" />
      </svg>
    </div>
  )
}

/** Ordem da entrada: cascata curta, uma vez só, sem segurar interação. */
const d = (n: number) => ({ '--d': n }) as React.CSSProperties

export default function Hero() {
  const heroRef = useRef<HTMLElement>(null)
  const retratoRef = useRef<HTMLImageElement>(null)

  // Parallax do retrato: mola, só com ponteiro fino.
  useEffect(() => {
    const hero = heroRef.current
    const retrato = retratoRef.current
    if (!hero || !retrato || !ponteiroFino()) return

    const px = new Mola(0, 1, 0.55)
    const py = new Mola(0, 1, 0.55)
    // o parallax vai na imagem: a figura fica livre para a animação de entrada
    const laco = animarMolas([px, py], () => {
      retrato.style.setProperty('--px', `${px.v.toFixed(2)}px`)
      retrato.style.setProperty('--py', `${py.v.toFixed(2)}px`)
    })

    const mover = (e: PointerEvent) => {
      if (!podeAnimar()) return
      const r = hero.getBoundingClientRect()
      const nx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2)
      const ny = (e.clientY - (r.top + r.height / 2)) / (r.height / 2)
      px.irPara(nx * -9)
      py.irPara(ny * -7)
      laco.iniciar()
    }

    const sair = () => {
      px.irPara(0)
      py.irPara(0)
      laco.iniciar()
    }

    hero.addEventListener('pointermove', mover)
    hero.addEventListener('pointerleave', sair)
    return () => {
      hero.removeEventListener('pointermove', mover)
      hero.removeEventListener('pointerleave', sair)
      laco.parar()
      retrato.style.removeProperty('--px')
      retrato.style.removeProperty('--py')
    }
  }, [])

  return (
    <section className="hero" ref={heroRef} aria-label="Apresentação">
      <ChuvaBinaria />
      <Circuito />

      <div className="hero__texto">
        <p className="disponivel entra" style={d(0)}>
          <i aria-hidden="true" />
          Disponível para projetos · 2026
        </p>

        <h1 className="nome">
          <span className="linha entra" style={d(1)}>
            Vinícius
          </span>
          <span className="linha linha--cinza entra" style={d(2)}>
            Odorizzi
          </span>
        </h1>

        <p className="cargo entra" style={d(3)}>
          Engenheiro de IA
        </p>

        <p className="legenda entra" style={d(4)}>
          Desenvolvimento <b>·</b> Inteligência Artificial <b>·</b> Soluções escaláveis
        </p>

        <div className="acoes entra" style={d(5)}>
          <Botao href={CONTATO.whatsapp} externo>
            Falar comigo
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Botao>
          <Botao href="#projetos" variante="fantasma">
            Ver projetos
          </Botao>
        </div>

        <Redes className="entra" style={d(6)} />
      </div>

      <figure className="hero__retrato materializa" style={d(3)}>
        <span className="cantos" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
        <img
          ref={retratoRef}
          src="/eu.jpg"
          alt="Retrato de Vinícius Odorizzi formado por dígitos binários"
          width={1000}
          height={1000}
          fetchPriority="high"
          decoding="async"
        />
        <figcaption className="entra" style={d(6)}>
          Eu, em binário · 2026
        </figcaption>
      </figure>

      <div className="hero__dados">
        <span className="entra" style={d(7)}>
          IFC Ibirama · <em>Técnico em Informática</em>
        </span>
        <span className="entra" style={d(8)}>
          Bolsa <em>PVI2822-2025</em> · LexiCube
        </span>
        <span className="entra" style={d(9)}>
          Alto Vale · <em>SC</em>
        </span>
        <span className="rolar entra" style={d(10)} aria-hidden="true">
          rolar
        </span>
      </div>
    </section>
  )
}
