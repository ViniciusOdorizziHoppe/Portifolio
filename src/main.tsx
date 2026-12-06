import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'
import { iniciarMovimento, semMovimento } from './movimento'

// marca que o JS rodou: o CSS só esconde o que vai ser revelado se essa marca existir
document.documentElement.dataset.js = '1'

// preferência de movimento: escolha manual salva, senão segue o sistema
iniciarMovimento()

// usuário que nunca escolheu manualmente acompanha mudanças do sistema
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => {
  if (localStorage.getItem('movimento') === null) {
    document.documentElement.dataset.movimento = semMovimento() ? 'reduzido' : 'normal'
  }
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
