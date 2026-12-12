import Link from 'next/link'
import { CalendarDays, ChevronRight } from 'lucide-react'
import { type ResumoCalendario, diaCurto, nomeMesSolto } from '../lib/calendario'
import styles from './CartaoCalendario.module.css'

const ICONE: Record<string, string> = {
  feriado: '🔴',
  recesso: '🌴',
  evento: '⭐',
  aniversario: '🎂',
  data: '📌',
}

/** Campanha do mês e o que vem por aí. Abre o Calendário completo. */
export default function CartaoCalendario({ resumo }: { resumo: ResumoCalendario | null }) {
  if (!resumo) return null

  // Sem campanha neste mês (ex.: dezembro/2026): mostra a do mês que vem.
  const campanha = resumo.campanha ?? resumo.proximaCampanha
  const daqui = !resumo.campanha && resumo.proximaCampanha
  const mesQueVem = (() => {
    const [ano, mes] = resumo.hoje.split('-').map(Number)
    return new Date(Date.UTC(ano, mes, 1)).toISOString().slice(0, 7)
  })()
  const cor = campanha ? ({ '--cor-mes': campanha.cor, '--fundo-mes': campanha.fundo } as React.CSSProperties) : undefined

  return (
    <Link href="/calendario" className={styles.cartao} style={cor}>
      <div className={styles.topo}>
        <CalendarDays size={26} aria-hidden="true" />
        <div className={styles.topoTexto}>
          {campanha ? (
            <>
              <p className={styles.campanha}>
                {daqui ? `Em ${nomeMesSolto(mesQueVem)}: ` : ''}
                {campanha.titulo}
              </p>
              <p className={styles.frase}>{campanha.frase}</p>
            </>
          ) : (
            <p className={styles.campanha}>Calendário</p>
          )}
        </div>
      </div>

      {resumo.proximos.length > 0 && (
        <ul className={styles.lista}>
          {resumo.proximos.slice(0, 3).map((item, i) => (
            <li key={i} className={styles.item}>
              <span className={styles.quando}>{diaCurto(item.data)}</span>
              <span className={styles.oque}>
                <span aria-hidden="true">{ICONE[item.tipo]} </span>
                {item.titulo}
                {item.tipo === 'feriado' && item.semAula && ' (sem aula)'}
                {item.tipo === 'evento' && item.inscrita && ' · você vai ✓'}
              </span>
            </li>
          ))}
        </ul>
      )}

      <span className={styles.verTudo}>
        Ver calendário <ChevronRight size={18} aria-hidden="true" />
      </span>
    </Link>
  )
}
