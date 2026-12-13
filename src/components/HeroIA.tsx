import { useEffect, useRef } from 'react'
import { CONTATO } from '../conteudo'
import './HeroIA.css'

/**
 * Peça "Engenheiro de IA": chuva binária em canvas + cérebro neural em SVG.
 *
 * Regras que este arquivo mantém (ver pedido do Planejador):
 * - o rAF só roda com a seção visível e com movimento permitido;
 * - `prefers-reduced-motion` e o desligamento manual do menu
 *   (`html[data-movimento='reduzido']`) param o canvas de verdade;
 * - canvas medido em 0x0 (grid min-width) reagenda a medição em vez de desenhar lixo;
 * - a faixa do rodapé carrega a data e as ações do hero antigo.
 */

type BrainNode = { x: number; y: number }

const brainNodes: BrainNode[] = [
  { x: 48, y: 91 }, { x: 61, y: 65 }, { x: 80, y: 43 }, { x: 104, y: 32 },
  { x: 130, y: 36 }, { x: 155, y: 30 }, { x: 180, y: 43 }, { x: 198, y: 62 },
  { x: 210, y: 87 }, { x: 198, y: 111 }, { x: 181, y: 132 }, { x: 155, y: 145 },
  { x: 128, y: 139 }, { x: 105, y: 151 }, { x: 81, y: 132 }, { x: 63, y: 111 },
  { x: 91, y: 82 }, { x: 116, y: 62 }, { x: 145, y: 67 }, { x: 172, y: 86 },
  { x: 166, y: 112 }, { x: 137, y: 112 }, { x: 109, y: 119 }, { x: 87, y: 105 },
  { x: 143, y: 91 }, { x: 119, y: 91 }, { x: 181, y: 62 }, { x: 72, y: 87 },
]

const brainEdges = [
  [0, 1], [0, 15], [0, 27], [1, 2], [1, 16], [1, 27], [2, 3], [2, 16], [2, 17],
  [3, 4], [3, 17], [4, 5], [4, 17], [4, 18], [5, 6], [5, 18], [6, 7], [6, 18], [6, 26],
  [7, 8], [7, 19], [7, 26], [8, 9], [8, 19], [9, 10], [9, 20], [10, 11], [10, 20],
  [11, 12], [11, 20], [12, 13], [12, 21], [12, 22], [13, 14], [13, 22], [14, 15],
  [14, 23], [15, 23], [16, 17], [16, 23], [16, 27], [17, 18], [17, 25], [18, 19],
  [18, 24], [19, 20], [19, 24], [20, 21], [20, 24], [21, 22], [21, 24], [21, 25],
  [22, 23], [22, 25], [23, 25], [24, 25], [24, 26], [25, 17], [26, 18], [27, 16],
] as const

const technologies = [
  { short: 'Py', name: 'Python' },
  { short: 'TS', name: 'TypeScript' },
  { short: 'J', name: 'Java' },
  { short: 'JS', name: 'Node.js' },
  { short: 'D', name: 'Docker' },
  { short: 'AWS', name: 'AWS' },
]

/** Mede a preferência do sistema e o interruptor manual do menu. */
function movimentoPermitido() {
  if (typeof window === 'undefined') return false
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  if (document.documentElement.dataset.movimento === 'reduzido') return false
  return true
}

/**
 * As duas ações que o hero antigo tinha. O `<i>` no `.btn` neutraliza a
 * sobrescrita `html[data-movimento='reduzido'] .btn { transform: none !important }`
 * de index.css: com ela, o botão teria `animation-fill-mode: both` congelado no
 * quadro 0 (transparência zero) e sumiria para quem desliga o movimento.
 */
const ESTILO_BOTAO = { animation: 'none' } as const

function BinaryRain() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const alvo = canvasRef.current
    if (!alvo) return
    const ctx = alvo.getContext('2d')
    if (!ctx) return

    // aliases fixos: as funções internas não perdem o tipo (nunca são null)
    const canvas: HTMLCanvasElement = alvo
    const context: CanvasRenderingContext2D = ctx

    let animationFrame = 0
    let medicao = 0
    let lastFrame = 0
    let width = 0
    let height = 0
    let drops: number[] = []
    let pixelRatio = 1
    let visivel = true
    let desenhando = false

    function parar() {
      if (animationFrame) window.cancelAnimationFrame(animationFrame)
      animationFrame = 0
      desenhando = false
      if (medicao) window.clearTimeout(medicao)
      medicao = 0
    }

    function medir(): boolean {
      const bounds = canvas.getBoundingClientRect()
      width = bounds.width
      height = bounds.height
      // canvas em 0x0 (grid com min-width, aba oculta): nada de desenhar lixo
      if (!width || !height) return false
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(width * pixelRatio)
      canvas.height = Math.floor(height * pixelRatio)
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
      const colunas = Math.ceil(width / 15)
      drops = Array.from({ length: colunas }, () => Math.random() * (height / 12))
      context.font = "10px 'SFMono-Regular', Consolas, monospace"
      return true
    }

    /**
     * Quadro estático: só quando a chuva não vai correr (movimento desligado) e o
     * canvas está vazio (primeira carga, troca de tamanho). Com a chuva apenas
     * fora da tela, o último quadro fica como está, sem redesenhar por cima.
     */
    function quadroParado(seVazio = false) {
      if (!width || !height) return
      if (!movimentoPermitido()) {
        if (seVazio) context.clearRect(0, 0, width, height)
      } else return
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
      context.clearRect(0, 0, width, height)
      context.font = "10px 'SFMono-Regular', Consolas, monospace"
      const colunas = Math.ceil(width / 15)
      const linhas = Math.ceil(height / 12)
      for (let coluna = 0; coluna < colunas; coluna += 1) {
        for (let linha = 0; linha < linhas; linha += 1) {
          const opacidade = 0.1 + ((coluna * 7 + linha * 3) % 9) * 0.022
          context.fillStyle = `rgba(190, 198, 207, ${opacidade})`
          context.fillText((coluna + linha) % 2 === 0 ? '0' : '1', coluna * 15, linha * 12)
        }
      }
    }

    function draw(time: number) {
      if (!desenhando) {
        animationFrame = 0
        return
      }
      animationFrame = window.requestAnimationFrame(draw)
      if (time - lastFrame < 42) return
      lastFrame = time

      if (!width || !height) {
        parar()
        agendarMedicao()
        return
      }

      // rastro: limpar em vez de pintar preto por cima (com a escala do canvas
      // o alfa ficava em faixas e a chuva aparecia cortada em degraus)
      context.clearRect(0, 0, width, height)
      context.font = "10px 'SFMono-Regular', Consolas, monospace"

      drops.forEach((drop, index) => {
        const digit = Math.random() > 0.5 ? '1' : '0'
        const opacity = 0.12 + Math.random() * 0.2
        context.fillStyle = `rgba(190, 198, 207, ${opacity})`
        context.fillText(digit, index * 15, drop * 12)

        if (drop * 12 > height && Math.random() > 0.975) {
          drops[index] = 0
        } else {
          drops[index] += 0.45 + Math.random() * 0.55
        }
      })
    }

    function agendarMedicao() {
      if (medicao) return
      medicao = window.setTimeout(() => {
        medicao = 0
        if (medir()) sincronizar()
      }, 120)
    }

    /** Único lugar que decide se o rAF corre: visível e com movimento permitido. */
    function sincronizar() {
      if (!visivel || !movimentoPermitido()) {
        parar()
        // fora da tela: mantém o último quadro; movimento desligado: garante desenho parado
        quadroParado(!visivel)
        return
      }
      if (!medir()) {
        parar()
        agendarMedicao()
        return
      }
      if (desenhando && animationFrame) return
      context.clearRect(0, 0, width, height)
      desenhando = true
      lastFrame = 0
      animationFrame = window.requestAnimationFrame(draw)
    }

    function apenasRedesenhar() {
      if (!medir()) return
      if (!visivel || !movimentoPermitido()) {
        parar()
        quadroParado(true)
      }
    }

    sincronizar()

    const tamanho = new ResizeObserver(apenasRedesenhar)
    tamanho.observe(canvas)

    // fora do viewport: para o desenho (economiza CPU e bateria)
    const visibilidade = new IntersectionObserver(
      (entradas) => {
        const entrada = entradas[entradas.length - 1]
        visivel = entrada.isIntersecting && entrada.intersectionRatio > 0
        sincronizar()
      },
      { threshold: 0.01 },
    )
    visibilidade.observe(canvas)

    const consultaMovimento = window.matchMedia('(prefers-reduced-motion: reduce)')
    const aoMudarMovimento = () => sincronizar()
    consultaMovimento.addEventListener('change', aoMudarMovimento)

    // o menu do site grava data-movimento no <html>
    const interruptor = new MutationObserver(aoMudarMovimento)
    interruptor.observe(document.documentElement, { attributes: true, attributeFilter: ['data-movimento'] })

    return () => {
      parar()
      tamanho.disconnect()
      visibilidade.disconnect()
      interruptor.disconnect()
      consultaMovimento.removeEventListener('change', aoMudarMovimento)
    }
  }, [])

  return <canvas ref={canvasRef} className="ai-hero__binary" aria-hidden="true" />
}

function NeuralBrain() {
  return (
    <div className="ai-hero__brain" aria-hidden="true">
      <svg viewBox="0 0 250 190" role="presentation">
        <defs>
          <clipPath id="ai-brain-clip">
            <path d="M43 105 C28 91 30 70 45 57 C48 38 68 25 91 30 C105 15 127 18 141 30 C159 20 180 29 185 47 C205 49 218 68 211 87 C225 103 215 123 198 130 C196 147 179 157 162 151 C151 166 131 168 119 157 C104 167 83 160 78 144 C58 147 43 130 49 114 Z" />
          </clipPath>
        </defs>

        <path
          className="ai-hero__brain-outline"
          d="M43 105 C28 91 30 70 45 57 C48 38 68 25 91 30 C105 15 127 18 141 30 C159 20 180 29 185 47 C205 49 218 68 211 87 C225 103 215 123 198 130 C196 147 179 157 162 151 C151 166 131 168 119 157 C104 167 83 160 78 144 C58 147 43 130 49 114 Z"
        />
        <g clipPath="url(#ai-brain-clip)" className="ai-hero__brain-mesh">
          {brainEdges.map(([from, to], index) => {
            const a = brainNodes[from]
            const b = brainNodes[to]
            return (
              <line
                key={`${from}-${to}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                style={{ animationDelay: `${(index % 13) * 0.17}s` }}
              />
            )
          })}
          {brainNodes.map((node, index) => (
            <circle
              key={`${node.x}-${node.y}`}
              cx={node.x}
              cy={node.y}
              r={index % 5 === 0 ? 2.1 : 1.35}
              style={{ animationDelay: `${(index % 9) * 0.22}s` }}
            />
          ))}
        </g>
        <path className="ai-hero__brain-stem" d="M158 147 C159 159 170 165 173 177" />
        <path className="ai-hero__brain-stem" d="M173 177 L181 184" />
      </svg>
    </div>
  )
}

function CircuitLines() {
  return (
    <svg className="ai-hero__circuits" viewBox="0 0 1200 450" preserveAspectRatio="none" aria-hidden="true">
      <g className="ai-hero__circuit-set ai-hero__circuit-set--top">
        <path d="M675 78 H900 L927 51 H1125 L1170 8" />
        <path d="M760 100 H905 L938 67 H1128 L1195 0" />
        <path d="M810 60 H910 L935 36 H1120 L1160 0" />
        <circle cx="675" cy="78" r="2.2" />
        <circle cx="760" cy="100" r="2.2" />
        <circle cx="810" cy="60" r="2.2" />
      </g>
      <g className="ai-hero__circuit-set ai-hero__circuit-set--bottom">
        <path d="M650 393 H770 L795 369 H915 L950 335 H1160 L1200 294" />
        <path d="M700 415 H785 L812 390 H930 L972 350 H1165 L1200 316" />
        <path d="M755 435 H800 L823 414 H940 L980 374 H1170 L1200 342" />
        <circle cx="650" cy="393" r="2.2" />
        <circle cx="700" cy="415" r="2.2" />
        <circle cx="755" cy="435" r="2.2" />
      </g>
      <g className="ai-hero__circuit-set ai-hero__circuit-set--left">
        <path d="M0 160 H35 L60 185 H112" />
        <path d="M0 183 H28 L53 208 H217" />
        <circle cx="112" cy="185" r="2" />
        <circle cx="217" cy="208" r="2" />
      </g>
    </svg>
  )
}

export default function HeroIA() {
  return (
    <section className="ai-hero" id="topo" aria-labelledby="ai-hero-title">
      <BinaryRain />
      <div className="ai-hero__vignette" aria-hidden="true" />
      <CircuitLines />

      <div className="ai-hero__content">
        <aside className="ai-hero__sidecopy">
          <span className="ai-hero__side-dot" aria-hidden="true" />
          <p>
            CONSTRUINDO
            <br />
            O FUTURO COM IA
          </p>
          <span className="ai-hero__side-rule" aria-hidden="true" />
        </aside>

        <div className="ai-hero__main">
          <span className="ai-hero__kicker">TECNOLOGIA · AUTOMAÇÃO · INOVAÇÃO</span>
          <h1 id="ai-hero-title" className="ai-hero__title">
            <span className="ai-hero__title-conteudo">
              Engenheiro de <strong>IA</strong>
            </span>
          </h1>
          <p className="ai-hero__subtitle">
            Desenvolvimento <i aria-hidden="true" /> Inteligência Artificial <i aria-hidden="true" /> Soluções Escaláveis
          </p>

          <ul className="ai-hero__tech-stack" aria-label="Tecnologias">
            {technologies.map((technology, index) => (
              <li className="ai-hero__tech-item" key={technology.name}>
                <span className={`ai-hero__tech-mark ai-hero__tech-mark--${index}`} aria-hidden="true">
                  {technology.short}
                </span>
                <span className="ai-hero__tech-name">{technology.name}</span>
              </li>
            ))}
          </ul>
        </div>

        <NeuralBrain />
      </div>

      <footer className="ai-hero__footer">
        <span className="ai-hero__carimbo">
          IDENTIDADE VISUAL <b>·</b> 2026
        </span>
        <div className="ai-hero__acoes">
          <a
            className="btn btn--primario ai-hero__acao"
            href={CONTATO.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            style={ESTILO_BOTAO}
          >
            Entre em contato
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </a>
          <a className="btn btn--fantasma ai-hero__acao" href="#sobre" style={ESTILO_BOTAO}>
            Sobre mim
          </a>
        </div>
      </footer>
    </section>
  )
}
