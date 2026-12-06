import { useEffect } from 'react'
import Faixa from './components/Faixa'
import Hero from './components/Hero'
import Menu from './components/Menu'
import Projetos from './components/Projetos'
import Rodape from './components/Rodape'
import SobreMim from './components/SobreMim'
import Trajetoria from './components/Trajetoria'
import { CONTATO } from './conteudo'

/**
 * Estrutura: hero (retrato binário + chuva de dígitos) → faixa com o banner
 * → sobre → trajetória → projetos → chamada → rodapé.
 */
export default function App() {
  // Link direto com #secao precisa rolar depois que o React monta a página.
  useEffect(() => {
    const id = window.location.hash.slice(1)
    if (!id) return
    const alvo = document.getElementById(id)
    if (alvo) requestAnimationFrame(() => alvo.scrollIntoView({ block: 'start' }))
  }, [])

  // Revelação: só desloca o bloco (transform). Nunca esconde conteúdo,
  // então nada desaparece em print, crawler ou com JS lento.
  useEffect(() => {
    const alvos = Array.from(document.querySelectorAll<HTMLElement>('.revelar'))
    if (!('IntersectionObserver' in window)) {
      alvos.forEach((a) => a.classList.add('visivel'))
      return
    }
    const observador = new IntersectionObserver(
      (entradas) => {
        entradas.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('visivel')
            observador.unobserve(e.target)
          }
        })
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.04 },
    )
    alvos.forEach((a) => observador.observe(a))
    return () => observador.disconnect()
  }, [])

  return (
    <>
      <span id="topo" aria-hidden="true" />
      <Menu />

      <main>
        <Hero />
        <Faixa />
        <SobreMim />
        <Trajetoria />
        <Projetos />

        <section className="chamada revelar" aria-labelledby="titulo-chamada">
          <div>
            <h2 id="titulo-chamada">Tem algo que trava e dá para resolver com código?</h2>
            <p>
              Me conta o problema em uma mensagem. Se der para entregar em pouco tempo e no ar, eu
              entrego; se não der, eu falo antes de começar.
            </p>
          </div>
          <div className="acoes">
            <a className="btn btn--primario" href={CONTATO.whatsapp} target="_blank" rel="noopener noreferrer">
              Chamar no WhatsApp
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M7 17 17 7M9 7h8v8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </a>
            <a className="btn btn--fantasma" href={`mailto:${CONTATO.email}`}>
              Mandar e-mail
            </a>
          </div>
        </section>
      </main>

      <Rodape />
    </>
  )
}
