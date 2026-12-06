/**
 * Mola — a mesma física que a Apple usa em "Designing Fluid Interfaces":
 * dois parâmetros (amortecimento e resposta), sem duração fixa.
 * Reapontar o alvo preserva a velocidade atual, então dá para agarrar e
 * reverter no meio do movimento sem salto.
 */
export class Mola {
  v: number
  alvo: number
  vel = 0
  amortecimento: number
  resposta: number
  parada = true

  constructor(valor = 0, amortecimento = 1, resposta = 0.4) {
    this.v = valor
    this.alvo = valor
    this.amortecimento = amortecimento
    this.resposta = resposta
  }

  irPara(alvo: number, velocidade?: number) {
    this.alvo = alvo
    if (typeof velocidade === 'number') this.vel = velocidade
    this.parada = false
  }

  saltar(valor: number) {
    this.v = valor
    this.alvo = valor
    this.vel = 0
    this.parada = true
  }

  /** Avança dt segundos. Devolve true se ainda está em movimento. */
  passo(dt: number): boolean {
    if (this.parada) return false
    const passo = Math.min(dt, 0.032)
    const omega = (2 * Math.PI) / Math.max(0.01, this.resposta)
    const k = omega * omega
    const c = 2 * this.amortecimento * omega
    const n = Math.max(1, Math.ceil(passo / 0.004))
    const h = passo / n
    let x = this.v
    let v = this.vel
    for (let i = 0; i < n; i++) {
      const a = -k * (x - this.alvo) - c * v
      v += a * h
      x += v * h
    }
    this.v = x
    this.vel = v
    if (Math.abs(x - this.alvo) < 0.05 && Math.abs(v) < 0.05) {
      this.v = this.alvo
      this.vel = 0
      this.parada = true
    }
    return !this.parada
  }
}

export const semMovimento = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
