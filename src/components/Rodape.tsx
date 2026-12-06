import { CONTATO } from '../conteudo'

export default function Rodape() {
  return (
    <footer className="rodape">
      <div className="container rodape__in">
        <p>
          © 2026 Vinícius Odorizzi · {CONTATO.cidade}
        </p>

        <nav className="rodape__links" aria-label="Links do rodapé">
          <a href={CONTATO.github} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
          <a href={CONTATO.linkedin} target="_blank" rel="noopener noreferrer">
            LinkedIn
          </a>
          <a href={CONTATO.instagram} target="_blank" rel="noopener noreferrer">
            Instagram
          </a>
          <a href={CONTATO.whatsapp} target="_blank" rel="noopener noreferrer">
            WhatsApp
          </a>
          <a href={`mailto:${CONTATO.email}`}>E-mail</a>
        </nav>
      </div>
    </footer>
  )
}
