import { CONTATO } from '../conteudo'
import { ICONES_REDE } from '../redes-icons'
import { useRevelar } from '../movimento'

const EMAIL_ICON =
  'M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 4.4-8 5-8-5V6.2l8 5 8-5v2.2z'

const LINKS = [
  { rotulo: 'WhatsApp', valor: CONTATO.whatsappTexto, href: CONTATO.whatsapp, caminho: ICONES_REDE.WhatsApp },
  { rotulo: 'E-mail', valor: CONTATO.email, href: `mailto:${CONTATO.email}`, caminho: EMAIL_ICON },
  { rotulo: 'GitHub', valor: '@ViniciusOdorizziHoppe', href: CONTATO.github, caminho: ICONES_REDE.GitHub },
  { rotulo: 'LinkedIn', valor: 'in/vinicius-odorizzi', href: CONTATO.linkedin, caminho: ICONES_REDE.LinkedIn },
]

export default function Contato() {
  const ref = useRevelar<HTMLElement>()

  return (
    <section className="secao" id="contato" aria-labelledby="titulo-contato" ref={ref}>
      <div className="container">
        <div className="secao__cabeca">
          <p className="selo">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <rect x="3.5" y="5.5" width="17" height="13" rx="2.4" />
              <path d="m4 7 8 5.6L20 7" strokeLinecap="round" />
            </svg>
            Contatos
          </p>

          <h2 className="secao__titulo" id="titulo-contato">
            <span className="linha">Me mostre suas ideias</span>
            <span className="linha">
              <span className="script">Vamos trabalhar juntos?</span>
            </span>
          </h2>
        </div>

        <div className="contato stagger">
          <div className="contato__perfil">
            <div className="contato__avatar">
              <img src="/eu.jpg" alt="" width={112} height={112} loading="lazy" decoding="async" />
            </div>
            <div>
              <b>Vinícius Odorizzi</b>
              <span>
                Engenheiro de IA · desenvolvedor fullstack · {CONTATO.cidade}
              </span>
            </div>
            <span className="selo" style={{ marginLeft: 'auto' }}>
              <i aria-hidden="true" />
              Disponível
            </span>
          </div>

          <ul className="contato__links">
            {LINKS.map((link) => (
              <li key={link.rotulo}>
                <a
                  className="contato__link"
                  href={link.href}
                  target={link.href.startsWith('http') ? '_blank' : undefined}
                  rel={link.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d={link.caminho} fill="currentColor" />
                  </svg>
                  <span>
                    {link.rotulo}
                    <small>{link.valor}</small>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
