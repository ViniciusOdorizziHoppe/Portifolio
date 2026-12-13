import { useEffect } from 'react'
import Contato from './components/Contato'
import Hero from './components/Hero'
import Marquee from './components/Marquee'
import Menu from './components/Menu'
import Projetos from './components/Projetos'
import Rodape from './components/Rodape'
import Servicos from './components/Servicos'
import Sobre from './components/Sobre'

/**
 * Estrutura: nav em pílula → hero centralizado (+ trilha de tecnologias)
 * → sobre (retrato + como eu trabalho + banner "Engenheiro de IA") →
 * serviços (3 cards com prova real) → projetos (cards com tela real) →
 * contato → rodapé.
 */
export default function App() {
  // Link direto com #secao precisa rolar depois que o React monta a página.
  useEffect(() => {
    const id = window.location.hash.slice(1)
    if (!id) return
    const alvo = document.getElementById(id)
    if (alvo) requestAnimationFrame(() => alvo.scrollIntoView({ block: 'start' }))
  }, [])

  return (
    <>
      <Menu />

      <main>
        <Hero />
        <div className="hero-trilha">
          <Marquee />
        </div>
        <Sobre />
        <Servicos />
        <Projetos />
        <Contato />
      </main>

      <Rodape />
    </>
  )
}
