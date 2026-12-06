import type { CSSProperties } from 'react'
import { OUTROS, PROJETOS, TITULO_PROJETOS } from '../conteudo'
import type { Projeto } from '../conteudo'
import { useHolofote, useRevelar } from '../movimento'

const i = (n: number) => ({ '--i': n }) as CSSProperties

function Card({ projeto, ordem }: { projeto: Projeto; ordem: number }) {
  const revelar = useRevelar<HTMLLIElement>(ordem * 70)
  const foco = useHolofote<HTMLAnchorElement>()
  const ref = (el: HTMLLIElement | null) => {
    revelar.current = el
  }

  const corpo = (
    <>
      {projeto.novo && <span className="projeto__selo">Novo</span>}

      {projeto.imagem ? (
        <div className="projeto__tela">
          <img
            src={projeto.imagem}
            alt={`Tela do projeto ${projeto.nome}`}
            width={1280}
            height={720}
            loading="lazy"
            decoding="async"
          />
        </div>
      ) : (
        <div className="projeto__poster" aria-hidden="true">
          <span>{projeto.nome}</span>
        </div>
      )}

      <div className="projeto__corpo">
        <div className="projeto__cabeca">
          <h3 className="projeto__nome">{projeto.nome}</h3>
          <span className="projeto__papel">{projeto.papel}</span>
        </div>

        <p className="projeto__desc">{projeto.resumo}</p>

        <div className="projeto__rodape">
          <ul className="tags" aria-label="Tecnologias">
            {projeto.stack.map((tec) => (
              <li className="tag" key={tec}>
                {tec}
              </li>
            ))}
          </ul>

          <span className={`status status--${projeto.status}`}>{projeto.statusTexto}</span>

          {projeto.link && (
            <span className="projeto__seta" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M7 17 17 7M9 7h8v8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          )}
        </div>
      </div>
    </>
  )

  return (
    <li ref={ref}>
      {projeto.link ? (
        <a
          className="projeto"
          href={projeto.link}
          ref={foco}
          target={projeto.link.startsWith('http') ? '_blank' : undefined}
          rel={projeto.link.startsWith('http') ? 'noopener noreferrer' : undefined}
        >
          {corpo}
        </a>
      ) : (
        <div className="projeto">{corpo}</div>
      )}
    </li>
  )
}

export default function Projetos() {
  const ref = useRevelar<HTMLElement>()

  return (
    <section className="secao" id="projetos" aria-labelledby="titulo-projetos" ref={ref}>
      <div className="container">
        <div className="secao__cabeca">
          <p className="selo">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <rect x="4" y="7" width="16" height="13" rx="2.4" />
              <path d="M9 7V5.6A1.6 1.6 0 0 1 10.6 4h2.8A1.6 1.6 0 0 1 15 5.6V7" strokeLinecap="round" />
            </svg>
            Projetos
          </p>

          <h2 className="secao__titulo" id="titulo-projetos">
            <span className="linha">
              O que eu já <span className="apagado">fiz?</span>
            </span>
            <span className="linha">
              Meus <span className="script">trabalhos</span>
            </span>
          </h2>

          <p className="secao__sub">{TITULO_PROJETOS} Cada card é uma tela real do que está no ar.</p>
        </div>

        <ul className="projetos">
          {PROJETOS.map((projeto, n) => (
            <Card projeto={projeto} ordem={n} key={projeto.numero} />
          ))}
        </ul>

        <ul className="outros">
          {OUTROS.map((outro) => (
            <li key={outro.nome}>
              <span>
                <b>{outro.nome}</b> · {outro.papel}
              </span>
              {outro.link ? (
                <a href={outro.link} target="_blank" rel="noopener noreferrer">
                  ver
                  <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M7 17 17 7M9 7h8v8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </a>
              ) : (
                <span className="mono">interno</span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
