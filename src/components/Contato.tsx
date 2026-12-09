import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { CONTATO, FORMULARIO } from '../conteudo'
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

type CampoNome = 'nome' | 'tipo' | 'mensagem'

export default function Contato() {
  const ref = useRevelar<HTMLElement>()
  const idBase = useId()

  const [nome, setNome] = useState('')
  const [tipo, setTipo] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [tocado, setTocado] = useState<Record<CampoNome, boolean>>({
    nome: false,
    tipo: false,
    mensagem: false,
  })
  const [sucesso, setSucesso] = useState(false)

  const erroNome = nome.trim().length >= 2 ? '' : FORMULARIO.nome.erro
  const erroTipo = tipo ? '' : FORMULARIO.tipo.erro
  const erroMensagem = mensagem.trim().length >= 5 ? '' : FORMULARIO.mensagem.erro
  const valido = !erroNome && !erroTipo && !erroMensagem

  const marcar = (campo: CampoNome) => setTocado((v) => ({ ...v, [campo]: true }))

  const aoEnviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!valido) {
      setTocado({ nome: true, tipo: true, mensagem: true })
      return
    }

    // Só no navegador: monta o texto e abre o WhatsApp em nova aba. Sem backend.
    const texto = `Olá, Vinícius! Me chamo ${nome.trim()}.\n\nProjeto: ${tipo}\n\n${mensagem.trim()}`
    window.open(`${CONTATO.whatsapp}?text=${encodeURIComponent(texto)}`, '_blank', 'noopener,noreferrer')
    setSucesso(true)
  }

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

          <form className="contato__form" onSubmit={aoEnviar} noValidate>
            <div className="contato__form__cabeca">
              <h3>{FORMULARIO.titulo}</h3>
              <p>{FORMULARIO.sub}</p>
            </div>

            <div className="contato__form__grade">
              <div className="campo">
                <label htmlFor={`${idBase}-nome`}>{FORMULARIO.nome.rotulo}</label>
                <input
                  id={`${idBase}-nome`}
                  type="text"
                  value={nome}
                  onChange={(e) => {
                    setNome(e.target.value)
                    setSucesso(false)
                  }}
                  onBlur={() => marcar('nome')}
                  placeholder={FORMULARIO.nome.placeholder}
                  autoComplete="name"
                  required
                  aria-required="true"
                  aria-invalid={tocado.nome && erroNome ? true : undefined}
                  aria-describedby={tocado.nome && erroNome ? `${idBase}-erro-nome` : undefined}
                />
                {tocado.nome && erroNome && (
                  <p className="campo__erro" id={`${idBase}-erro-nome`}>
                    {erroNome}
                  </p>
                )}
              </div>

              <div className="campo">
                <label htmlFor={`${idBase}-tipo`}>{FORMULARIO.tipo.rotulo}</label>
                <select
                  id={`${idBase}-tipo`}
                  value={tipo}
                  onChange={(e) => {
                    setTipo(e.target.value)
                    setSucesso(false)
                  }}
                  onBlur={() => marcar('tipo')}
                  required
                  aria-required="true"
                  aria-invalid={tocado.tipo && erroTipo ? true : undefined}
                  aria-describedby={tocado.tipo && erroTipo ? `${idBase}-erro-tipo` : undefined}
                >
                  <option value="">{FORMULARIO.tipo.placeholder}</option>
                  {FORMULARIO.tipo.opcoes.map((opcao) => (
                    <option key={opcao} value={opcao}>
                      {opcao}
                    </option>
                  ))}
                </select>
                {tocado.tipo && erroTipo && (
                  <p className="campo__erro" id={`${idBase}-erro-tipo`}>
                    {erroTipo}
                  </p>
                )}
              </div>
            </div>

            <div className="campo">
              <label htmlFor={`${idBase}-mensagem`}>{FORMULARIO.mensagem.rotulo}</label>
              <textarea
                id={`${idBase}-mensagem`}
                value={mensagem}
                onChange={(e) => {
                  setMensagem(e.target.value)
                  setSucesso(false)
                }}
                onBlur={() => marcar('mensagem')}
                placeholder={FORMULARIO.mensagem.placeholder}
                rows={4}
                required
                aria-required="true"
                aria-invalid={tocado.mensagem && erroMensagem ? true : undefined}
                aria-describedby={tocado.mensagem && erroMensagem ? `${idBase}-erro-mensagem` : undefined}
              />
              {tocado.mensagem && erroMensagem && (
                <p className="campo__erro" id={`${idBase}-erro-mensagem`}>
                  {erroMensagem}
                </p>
              )}
            </div>

            <div className="contato__form__pe">
              <div className="contato__form__notas" aria-live="polite">
                <p className="contato__ajuda">{FORMULARIO.ajuda}</p>
                {sucesso && (
                  <p className="contato__sucesso" role="status">
                    {FORMULARIO.sucesso}
                  </p>
                )}
              </div>

              <button type="submit" className="btn btn--primario" disabled={!valido}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d={ICONES_REDE.WhatsApp} fill="currentColor" />
                </svg>
                {FORMULARIO.botao}
              </button>
            </div>
          </form>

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
