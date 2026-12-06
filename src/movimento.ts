import { useEffect, useLayoutEffect, useRef } from 'react'
import { Mola } from './mola'

/**
 * Camada de movimento, toda em molas (amortecimento + resposta).
 * Segue a HIG de Motion: propósito, opcional, cancelável e nunca bloqueante.
 * Nada aqui espera animação terminar para liberar interação.
 */

/** O sistema pede menos movimento? */
export const semMovimento = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Toggle manual (menu) ou preferência do sistema. */
export const movimentoReduzido = () =>
  typeof document !== 'undefined' && document.documentElement.dataset.movimento === 'reduzido'

export const podeAnimar = () => !semMovimento() && !movimentoReduzido()

export const ponteiroFino = () =>
  typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches

/** Aplica a preferência salva (ou a do sistema) no <html>. */
export function iniciarMovimento() {
  const salvo = localStorage.getItem('movimento')
  const reduzido = salvo === 'reduzido' || (salvo === null && semMovimento())
  document.documentElement.dataset.movimento = reduzido ? 'reduzido' : 'normal'
}

export function definirMovimento(reduzido: boolean) {
  document.documentElement.dataset.movimento = reduzido ? 'reduzido' : 'normal'
  localStorage.setItem('movimento', reduzido ? 'reduzido' : 'normal')
}

type Laco = { iniciar: () => void; parar: () => void }

/** Um único rAF para um grupo de molas. */
export function animarMolas(molas: Mola[], aplicar: () => void): Laco {
  let raf = 0
  let anterior = performance.now()

  const laco = (agora: number) => {
    const dt = Math.min((agora - anterior) / 1000, 0.05)
    anterior = agora

    // movimento desligado no meio do caminho: assenta tudo agora
    if (!podeAnimar()) {
      molas.forEach((m) => m.saltar(m.alvo))
      aplicar()
      raf = 0
      return
    }

    let segue = false
    for (const m of molas) segue = m.passo(dt) || segue
    aplicar()
    raf = segue ? requestAnimationFrame(laco) : 0
  }

  return {
    iniciar() {
      if (raf) return
      anterior = performance.now()
      raf = requestAnimationFrame(laco)
    },
    parar() {
      if (raf) cancelAnimationFrame(raf)
      raf = 0
    },
  }
}

/**
 * Revelação ao entrar na viewport: opacidade, deslocamento e desfoque
 * (materializar, não só aparecer). Tem rede de segurança para nunca
 * deixar conteúdo invisível.
 */
export function useRevelar<T extends HTMLElement>(atraso = 0) {
  const ref = useRef<T>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    if (!podeAnimar()) {
      // movimento desligado: nada é escondido, só marca como pronto
      el.dataset.revelado = '1'
      return
    }

    const m = new Mola(0, 1, 0.55)
    const aplicar = () => {
      const p = m.v
      el.style.opacity = String(0.001 + p * 0.999)
      el.style.transform = `translate3d(0, ${((1 - p) * 24).toFixed(2)}px, 0)`
      el.style.filter = p > 0.995 ? '' : `blur(${((1 - p) * 7).toFixed(2)}px)`
    }

    aplicar()
    const laco = animarMolas([m], aplicar)
    let disparado = false
    let timeout = 0

    const revelar = () => {
      if (disparado) return
      disparado = true
      clearTimeout(timeout)
      // avisa o CSS para soltar os filhos em cascata
      el.dataset.revelado = '1'
      m.irPara(1)
      laco.iniciar()
    }

    const io = new IntersectionObserver(
      ([entrada]) => {
        if (entrada.isIntersecting) {
          io.disconnect()
          if (atraso > 0) window.setTimeout(revelar, atraso)
          else revelar()
        }
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.02 },
    )
    io.observe(el)

    // Se a página monta já rolada (reload no meio, #ancora, volta do bfcache),
    // o observer não entrega o estado inicial: checar o retângulo resolve.
    const verificarInicio = requestAnimationFrame(() => {
      const r = el.getBoundingClientRect()
      if (r.top < window.innerHeight * 0.94 && r.bottom > 0) revelar()
    })

    // Rede de segurança: se o observer não disparar, revela assim que o bloco
    // chegar perto da tela (e, no limite, depois de duas tentativas).
    const rede = (tentativa = 0) => {
      timeout = window.setTimeout(() => {
        if (disparado) return
        const r = el.getBoundingClientRect()
        if (r.top < window.innerHeight * 1.4 || tentativa >= 2) revelar()
        else rede(tentativa + 1)
      }, atraso + 2500)
    }
    rede()

    return () => {
      cancelAnimationFrame(verificarInicio)
      io.disconnect()
      clearTimeout(timeout)
      laco.parar()
      el.style.opacity = ''
      el.style.transform = ''
      el.style.filter = ''
    }
  }, [atraso])

  return ref
}

/** Botão que é atraído pelo ponteiro (magnetismo leve, com mola). */
export function useMagnetico<T extends HTMLElement>(forca = 6) {
  const ref = useRef<T>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || !ponteiroFino()) return

    const mx = new Mola(0, 1, 0.4)
    const my = new Mola(0, 1, 0.4)
    // escreve em variáveis: assim o :active do CSS ainda consegue compor o scale
    const laco = animarMolas([mx, my], () => {
      el.style.setProperty('--mag-x', `${mx.v.toFixed(2)}px`)
      el.style.setProperty('--mag-y', `${my.v.toFixed(2)}px`)
    })

    const mover = (e: PointerEvent) => {
      if (!podeAnimar()) return
      const r = el.getBoundingClientRect()
      const dx = (e.clientX - (r.left + r.width / 2)) / r.width
      const dy = (e.clientY - (r.top + r.height / 2)) / r.height
      mx.irPara(dx * forca * 2)
      my.irPara(dy * forca)
      laco.iniciar()
    }

    const sair = () => {
      mx.irPara(0)
      my.irPara(0)
      laco.iniciar()
    }

    el.addEventListener('pointermove', mover)
    el.addEventListener('pointerleave', sair)
    return () => {
      el.removeEventListener('pointermove', mover)
      el.removeEventListener('pointerleave', sair)
      laco.parar()
      el.style.removeProperty('--mag-x')
      el.style.removeProperty('--mag-y')
    }
  }, [forca])

  return ref
}

/** Luz que segue o ponteiro dentro de um bloco (projetos, banner). */
export function useHolofote<T extends HTMLElement>() {
  const ref = useRef<T>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || !ponteiroFino()) return

    const mover = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      el.style.setProperty('--mx', `${e.clientX - r.left}px`)
      el.style.setProperty('--my', `${e.clientY - r.top}px`)
    }
    const entrar = () => el.style.setProperty('--holofote', '1')
    const sair = () => el.style.setProperty('--holofote', '0')

    el.addEventListener('pointermove', mover)
    el.addEventListener('pointerenter', entrar)
    el.addEventListener('pointerleave', sair)
    return () => {
      el.removeEventListener('pointermove', mover)
      el.removeEventListener('pointerenter', entrar)
      el.removeEventListener('pointerleave', sair)
    }
  }, [])

  return ref
}

/** Progresso de leitura da página, 0 a 1, escrito direto no elemento. */
export function useProgresso<T extends HTMLElement>() {
  const ref = useRef<T>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    let raf = 0

    const medir = () => {
      raf = 0
      const total = document.documentElement.scrollHeight - window.innerHeight
      const p = total > 0 ? Math.min(1, Math.max(0, window.scrollY / total)) : 0
      el.style.transform = `scaleX(${p.toFixed(4)})`
    }
    const pedir = () => {
      if (!raf) raf = requestAnimationFrame(medir)
    }

    window.addEventListener('scroll', pedir, { passive: true })
    window.addEventListener('resize', pedir)
    medir()
    return () => {
      window.removeEventListener('scroll', pedir)
      window.removeEventListener('resize', pedir)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  return ref
}
