import { useEffect } from 'react'
import Botao from './components/Botao'
import Faixa from './components/Faixa'
import Hero from './components/Hero'
import Menu from './components/Menu'
import Projetos from './components/Projetos'
import Rodape from './components/Rodape'
import SobreMim from './components/SobreMim'
import Trajetoria from './components/Trajetoria'
import { CONTATO } from './conteudo'
import { useRevelar } from './movimento'

/**
 * Estrutura: hero (retrato binário + chuva de dígitos) → faixa com o banner
 * → sobre → trajetória → projetos → chamada → rodapé.
 */
export default function App() {
  const chamada = useRevelar<HTMLElement>()

  // Link direto com #secao precisa rolar depois que o React monta a página.
  useEffect(() => {
    const id = window.location.hash.slice(1)
    if (!id) return
    const alvo = document.getElementById(id)
    if (alvo) requestAnimationFrame(() => alvo.scrollIntoView({ block: 'start' }))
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

        <section className="chamada" aria-labelledby="titulo-chamada" ref={chamada}>
          <div>
            <h2 id="titulo-chamada">Tem algo que trava e dá para resolver com código?</h2>
            <p>
              Me conta o problema em uma mensagem. Se der para entregar em pouco tempo e no ar, eu
              entrego; se não der, eu falo antes de começar.
            </p>
          </div>
          <div className="acoes">
            <Botao href={CONTATO.whatsapp} externo>
              Chamar no WhatsApp
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M7 17 17 7M9 7h8v8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Botao>
            <Botao href={`mailto:${CONTATO.email}`} variante="fantasma">
              Mandar e-mail
            </Botao>
          </div>
        </section>
      </main>

      <Rodape />
    </>
  )
}
