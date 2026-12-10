import { diaSemanaHoje } from '../lib/dias'
import styles from './comunidade.module.css'

type Turma = {
  nome: string
  horario: string | null
  local?: string | null
  diasContratados: string[]
}

const SEMANA = [
  ['SEGUNDA', 'Seg'],
  ['TERCA', 'Ter'],
  ['QUARTA', 'Qua'],
  ['QUINTA', 'Qui'],
  ['SEXTA', 'Sex'],
  ['SABADO', 'Sáb'],
  ['DOMINGO', 'Dom'],
]

export default function MinhaSemana({ turmas }: { turmas: Turma[] }) {
  const hoje = diaSemanaHoje()
  const dias = SEMANA.map(([chave, rotulo]) => ({
    chave,
    rotulo,
    aulas: turmas
      .filter((t) => t.diasContratados.includes(chave))
      .sort((a, b) => (a.horario ?? '').localeCompare(b.horario ?? '')),
  })).filter((d) => d.aulas.length > 0)

  if (dias.length === 0) return null

  return (
    <section className={styles.bloco}>
      <h2 className={styles.titulo}>Minha semana</h2>
      <div className={styles.cartao}>
        {dias.map((dia) => (
          <div key={dia.chave} className={styles.semana}>
            <div className={styles.semanaDia}>
              {dia.rotulo}
              {dia.chave === hoje && <span className={styles.hojeSelo}>hoje</span>}
            </div>
            <div>
              {dia.aulas.map((aula, i) => (
                <p key={i} className={styles.forte}>
                  {aula.horario ? `${aula.horario} · ` : ''}
                  {aula.nome}
                  {aula.local && <span className={styles.texto}> — {aula.local}</span>}
                </p>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
