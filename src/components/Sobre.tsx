import type { CSSProperties } from 'react'
import { PROCESSO, SOBRE, TRAJETORIA } from '../conteudo'
import { useRevelar } from '../movimento'

const i = (n: number) => ({ '--i': n }) as CSSProperties

/** Destaca trechos sem sujar o arquivo de conteúdo com HTML. */
function realcar(texto: string, marcas: string[]) {
  if (!marcas.length) return texto
  const padrao = new RegExp(`(${marcas.map((m) => m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'g')
  return texto.split(padrao).map((parte, n) =>
    marcas.includes(parte) ? <b key={n}>{parte}</b> : <span key={n}>{parte}</span>,
  )
}

const MARCAS = [
  'IFC de Ibirama',
  'bolsista de iniciação científica',
  'interface, API, banco de dados e deploy',
  'marketplace local',
  'agente de vendas no WhatsApp',
  'pipeline de análise de notícias com LLMs',
]

export default function Sobre() {
  const ref = useRevelar<HTMLElement>()

  return (
    <section className="secao" id="sobre" aria-labelledby="titulo-sobre" ref={ref}>
      <div className="container">
        <div className="secao__cabeca">
          <p className="selo">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="12" cy="8" r="3.4" />
              <path d="M5 20c0-3.3 3.1-5.6 7-5.6s7 2.3 7 5.6" strokeLinecap="round" />
            </svg>
            Sobre mim
          </p>

          <h2 className="secao__titulo" id="titulo-sobre">
            <span className="linha">
              <span className="script">Quem</span> sou eu?
            </span>
            <span className="linha">
              O que eu <span className="apagado">faço?</span>
            </span>
          </h2>
        </div>

        <article className="card apresenta">
          <div className="apresenta__foto">
            <img
              src="/eu.jpg"
              alt="Retrato de Vinícius Odorizzi formado por dígitos binários"
              width={1000}
              height={1000}
              loading="lazy"
              decoding="async"
            />
          </div>

          <div className="apresenta__corpo">
            <div className="apresenta__topo">
              <span className="apresenta__nome">Vinícius Odorizzi</span>
              <span className="selo">
                <i aria-hidden="true" />
                Disponível para projetos
              </span>
            </div>

            {SOBRE.paragrafos.map((paragrafo, n) => (
              <p className="apresenta__bio" key={n}>
                {realcar(paragrafo, MARCAS)}
              </p>
            ))}

            <dl className="fatos">
              {SOBRE.fatos.map((fato) => (
                <div key={fato.rotulo}>
                  <dt>{fato.rotulo}</dt>
                  <dd>{fato.valor}</dd>
                </div>
              ))}
            </dl>
          </div>
        </article>

        <ul className="marcos stagger">
          {TRAJETORIA.map((etapa, n) => (
            <li key={`${etapa.ano}-${etapa.titulo}`} style={i(n)}>
              <span className="ano">{etapa.ano}</span>
              <span>
                <b>{etapa.titulo}</b>
                <br />
                {etapa.texto}
              </span>
            </li>
          ))}
        </ul>

        <div className="passos stagger">
          {PROCESSO.map((passo, n) => (
            <div className="passo" key={passo.titulo} style={i(n)}>
              <span className="passo__num" aria-hidden="true">
                {passo.numero}
              </span>
              <div>
                <h3>
                  {passo.numero}. {passo.titulo}
                </h3>
                <p>{passo.texto}</p>
              </div>
            </div>
          ))}
        </div>

        <figure className="faixa">
          <img
            src="/banner-ia.jpg"
            alt="Banner do Vinícius: Engenheiro de IA, construindo o futuro com IA, com um cérebro em malha de pontos"
            width={2000}
            height={744}
            loading="lazy"
            decoding="async"
          />
          <figcaption className="faixa__pe">
            <span className="mono">Identidade visual · 2026</span>
            <span className="mono">Construindo o futuro com IA</span>
          </figcaption>
        </figure>
      </div>
    </section>
  )
}
