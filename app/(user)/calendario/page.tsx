'use client'

import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { apiGet } from '../../lib/api'
import {
  type DiaCalendario,
  type MesCalendario,
  diaPorExtenso,
  nomeDaAula,
  nomeDoMes,
  semanasDoMes,
  somarMes,
} from '../../lib/calendario'
import styles from './calendario.module.css'

const CABECALHO = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']

// Mês aberto pela URL (?mes=2027-02), para o cartão do Início e o voltar do
// navegador funcionarem.
function mesDaUrl(): string | null {
  if (typeof window === 'undefined') return null
  const mes = new URLSearchParams(window.location.search).get('mes')
  return mes && /^\d{4}-\d{2}$/.test(mes) ? mes : null
}

function primeiroDiaComAlgo(dados: MesCalendario): string | null {
  if (dados.hoje.startsWith(dados.mes)) return dados.hoje
  return Object.keys(dados.dias).sort()[0] ?? null
}

function DetalheDoDia({ iso, dia }: { iso: string; dia: DiaCalendario | undefined }) {
  const vazio =
    !dia ||
    (!dia.datas.length && !dia.semAula && !dia.aulas.length && !dia.eventos.length && !dia.avisos.length && !dia.aniversario)

  return (
    <section className={styles.detalhe} aria-live="polite">
      <h2 className={styles.detalheTitulo}>{diaPorExtenso(iso)}</h2>

      {vazio && <p className={styles.texto}>Nada marcado para este dia.</p>}

      {dia?.aniversario && <p className={styles.aniversario}>🎂 Feliz aniversário! Hoje o dia é seu.</p>}

      {dia?.datas.map((d, i) => (
        <p key={i} className={d.feriado ? styles.feriado : styles.data}>
          {d.titulo}
        </p>
      ))}

      {dia?.semAula && <p className={styles.semAula}>Sem aula neste dia. {dia.semAula.startsWith('Feriado') ? '' : dia.semAula}</p>}

      {dia && dia.aulas.length > 0 && (
        <ul className={styles.itens}>
          {dia.aulas.map((aula, i) => (
            <li key={i} className={`${styles.item} ${aula.cancelada ? styles.itemCancelado : ''}`}>
              <span className={styles.itemHora}>{aula.horario ?? 'Aula'}</span>
              <span>
                <span className={styles.itemNome}>{nomeDaAula(aula)}</span>
                {aula.cancelada ? (
                  <span className={styles.itemDetalhe}>Não tem aula</span>
                ) : (
                  aula.local && <span className={styles.itemDetalhe}>{aula.local}</span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}

      {dia && dia.eventos.length > 0 && (
        <ul className={styles.itens}>
          {dia.eventos.map((evento) => (
            <li key={evento.id} className={`${styles.item} ${styles.itemEvento}`}>
              <span className={styles.itemHora}>{evento.hora}</span>
              <span>
                <span className={styles.itemNome}>{evento.titulo}</span>
                <span className={styles.itemDetalhe}>
                  {evento.inscrita ? 'Você vai ✓' : 'Evento'}
                  {evento.local && ` · ${evento.local}`}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}

      {dia?.avisos.map((aviso) => (
        <div key={aviso.id} className={styles.aviso}>
          <p className={styles.avisoTitulo}>{aviso.titulo}</p>
          {aviso.texto && <p className={styles.texto}>{aviso.texto}</p>}
        </div>
      ))}
    </section>
  )
}

export default function CalendarioPage() {
  const [mes, setMes] = useState<string | null>(null)
  const [dados, setDados] = useState<MesCalendario | null>(null)
  const [selecionado, setSelecionado] = useState<string | null>(null)
  const [erro, setErro] = useState(false)
  const [tentativa, setTentativa] = useState(0)

  useEffect(() => {
    const doMes = mes ?? mesDaUrl()
    apiGet<MesCalendario>(doMes ? `/calendario?mes=${doMes}` : '/calendario')
      .then((resposta) => {
        setDados(resposta)
        setSelecionado((atual) => (atual?.startsWith(resposta.mes) ? atual : primeiroDiaComAlgo(resposta)))
        if (!mes) setMes(resposta.mes)
      })
      .catch(() => setErro(true))
  }, [mes, tentativa])

  function irPara(n: number) {
    if (!dados) return
    const novo = somarMes(dados.mes, n)
    setDados(null)
    setSelecionado(null)
    setErro(false)
    setMes(novo)
    window.history.replaceState(null, '', `?mes=${novo}`)
  }

  const campanha = dados?.campanha
  const corDoMes = campanha ? ({ '--cor-mes': campanha.cor, '--fundo-mes': campanha.fundo } as React.CSSProperties) : undefined
  const mesAtual = dados?.mes ?? mes

  return (
    <div className={styles.pagina} style={corDoMes}>
      <h1 className={styles.paginaTitulo}>Calendário</h1>

      <div className={styles.navegacao}>
        <button type="button" className={styles.seta} onClick={() => irPara(-1)} disabled={!dados} aria-label="Mês anterior">
          <ChevronLeft size={26} />
        </button>
        <p className={styles.mesNome}>{mesAtual ? nomeDoMes(mesAtual) : ''}</p>
        <button type="button" className={styles.seta} onClick={() => irPara(1)} disabled={!dados} aria-label="Próximo mês">
          <ChevronRight size={26} />
        </button>
      </div>

      {campanha && (
        <div className={styles.campanha}>
          <p className={styles.campanhaTitulo}>{campanha.titulo}</p>
          <p className={styles.campanhaFrase}>{campanha.frase}</p>
        </div>
      )}

      {erro && (
        <div role="alert" className={styles.erroCaixa}>
          <p className={styles.texto}>Não foi possível carregar o calendário.</p>
          <button type="button" className={styles.botao} onClick={() => {
              setErro(false)
              setTentativa((n) => n + 1)
            }}>
            Tentar de novo
          </button>
        </div>
      )}
      {!dados && !erro && <p className={styles.texto}>Carregando...</p>}

      {dados && (
        <>
          <table className={styles.grade}>
            <thead>
              <tr>
                {CABECALHO.map((d) => (
                  <th key={d} scope="col" className={d === 'Dom' ? styles.domingo : undefined}>
                    {d}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {semanasDoMes(dados.mes).map((semana, i) => (
                <tr key={i}>
                  {semana.map((iso, j) => {
                    if (!iso) return <td key={j} />
                    const dia = dados.dias[iso]
                    const feriado = dia?.datas.some((d) => d.feriado)
                    const temAula = dia?.aulas.some((a) => !a.cancelada)
                    const classes = [
                      styles.casa,
                      iso === dados.hoje ? styles.casaHoje : '',
                      iso === selecionado ? styles.casaSelecionada : '',
                      feriado ? styles.casaFeriado : j === 6 ? styles.casaDomingo : '',
                      dia?.semAula ? styles.casaSemAula : '',
                    ].join(' ')
                    const resumo = [
                      temAula && 'tem aula',
                      dia?.semAula && 'sem aula',
                      dia?.eventos.length && 'evento',
                      dia?.datas.length && dia.datas.map((d) => d.titulo).join(', '),
                      dia?.aniversario && 'seu aniversário',
                    ]
                      .filter(Boolean)
                      .join(', ')
                    return (
                      <td key={j}>
                        <button
                          type="button"
                          className={classes}
                          onClick={() => setSelecionado(iso)}
                          aria-pressed={iso === selecionado}
                          aria-label={`${diaPorExtenso(iso)}${resumo ? ` — ${resumo}` : ''}`}
                        >
                          <span className={styles.numero}>{Number(iso.slice(8))}</span>
                          <span className={styles.marcas} aria-hidden="true">
                            {temAula && <span className={styles.marcaAula} />}
                            {dia && dia.eventos.length > 0 && <span className={styles.marcaEvento} />}
                            {dia?.aniversario && <span className={styles.marcaTexto}>🎂</span>}
                          </span>
                        </button>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>

          <ul className={styles.legenda} aria-label="Legenda">
            <li>
              <span className={styles.marcaAula} /> Sua aula
            </li>
            <li>
              <span className={styles.marcaEvento} /> Evento
            </li>
            <li>
              <span className={styles.legendaFeriado}>15</span> Feriado: sem aula
            </li>
          </ul>

          {selecionado && <DetalheDoDia iso={selecionado} dia={dados.dias[selecionado]} />}
        </>
      )}

      <p className={styles.rodape}>@nvmillenium · (11) 99197-8348</p>
    </div>
  )
}
