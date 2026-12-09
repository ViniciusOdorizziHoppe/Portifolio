import type { CSSProperties } from 'react'
import { CONTATO, SERVICOS, TITULO_SERVICOS } from '../conteudo'
import type { Servico } from '../conteudo'
import { useHolofote, useRevelar } from '../movimento'
import { ICONES_REDE } from '../redes-icons'

const i = (n: number) => ({ '--i': n }) as CSSProperties

/** Link wa.me com a mensagem pronta de cada serviço. */
const linkOrcamento = (servico: Servico) =>
  `${CONTATO.whatsapp}?text=${encodeURIComponent(servico.cta)}`

function Card({ servico, ordem }: { servico: Servico; ordem: number }) {
  const foco = useHolofote<HTMLLIElement>()

  return (
    <li className="servico" ref={foco} style={i(ordem)}>
      <div className="servico__topo">
        <span className="servico__num" aria-hidden="true">
          {servico.numero}
        </span>
        <h3>{servico.nome}</h3>
      </div>

      <div className="servico__para">
        <span className="mono">Para quem é</span>
        <p>{servico.paraQuem}</p>
      </div>

      <ul className="servico__entregas" aria-label={`O que entrega em ${servico.nome}`}>
        {servico.entregas.map((entrega) => (
          <li key={entrega}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
              <path d="M5 12.5l4.2 4.2L19 7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {entrega}
          </li>
        ))}
      </ul>

      <p className="servico__prova">
        {servico.provaLink ? (
          <a href={servico.provaLink} target="_blank" rel="noopener noreferrer">
            {servico.prova}
          </a>
        ) : (
          servico.prova
        )}
      </p>

      <a className="servico__cta" href={linkOrcamento(servico)} target="_blank" rel="noopener noreferrer">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d={ICONES_REDE.WhatsApp} fill="currentColor" />
        </svg>
        Pedir orçamento
      </a>
    </li>
  )
}

export default function Servicos() {
  const ref = useRevelar<HTMLElement>()

  return (
    <section className="secao" id="servicos" aria-labelledby="titulo-servicos" ref={ref}>
      <div className="container">
        <div className="secao__cabeca">
          <p className="selo">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <rect x="3.5" y="7" width="17" height="13" rx="2.4" />
              <path d="M9 7V5.6A1.6 1.6 0 0 1 10.6 4h2.8A1.6 1.6 0 0 1 15 5.6V7" strokeLinecap="round" />
              <path d="M3.5 12.5h17" strokeLinecap="round" />
            </svg>
            Serviços
          </p>

          <h2 className="secao__titulo" id="titulo-servicos">
            <span className="linha">
              Como eu posso <span className="apagado">ajudar?</span>
            </span>
            <span className="linha">
              O que eu <span className="script">construo</span>
            </span>
          </h2>

          <p className="secao__sub">{TITULO_SERVICOS}</p>
        </div>

        <ul className="servicos stagger">
          {SERVICOS.map((servico, n) => (
            <Card servico={servico} ordem={n} key={servico.numero} />
          ))}
        </ul>
      </div>
    </section>
  )
}
