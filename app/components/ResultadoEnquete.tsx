import type { Pergunta } from '../lib/enquetes'
import styles from './enquetes.module.css'

type Props = {
  perguntas: Pergunta[]
  minhas?: number[] | null
  // Só no painel da coordenação, e nunca numa enquete secreta.
  participantes?: { nome: string; opcoes: number[] }[] | null
}

/** Barras com o resultado de cada pergunta. No quiz, destaca a resposta certa. */
export default function ResultadoEnquete({ perguntas, minhas, participantes }: Props) {
  return (
    <div className={styles.perguntas}>
      {perguntas.map((pergunta) => {
        const total = pergunta.opcoes.reduce((soma, o) => soma + (o.votos ?? 0), 0)
        return (
          <div key={pergunta.id}>
            <p className={styles.perguntaTexto}>{pergunta.texto}</p>
            <ul className={styles.opcoes}>
              {pergunta.opcoes.map((opcao) => {
                const votos = opcao.votos ?? 0
                const percentual = total > 0 ? Math.round((votos / total) * 100) : 0
                const nomes = participantes?.filter((p) => p.opcoes.includes(opcao.id)).map((p) => p.nome)
                const marca = [opcao.correta && 'Resposta certa ✓', minhas?.includes(opcao.id) && 'Sua resposta']
                  .filter(Boolean)
                  .join(' · ')
                return (
                  <li key={opcao.id} className={`${styles.resultado} ${opcao.correta ? styles.certa : ''}`}>
                    <div className={styles.linha}>
                      <span>{opcao.texto}</span>
                      <span className={styles.numero}>{percentual}% ({votos})</span>
                    </div>
                    {marca && <span className={styles.marca}>{marca}</span>}
                    <div className={styles.trilho} aria-hidden="true">
                      <div className={styles.barra} style={{ width: `${percentual}%` }} />
                    </div>
                    {nomes && nomes.length > 0 && <p className={styles.nota}>{nomes.join(', ')}</p>}
                  </li>
                )
              })}
            </ul>
            {pergunta.explicacao && <p className={styles.explicacao}>{pergunta.explicacao}</p>}
          </div>
        )
      })}
    </div>
  )
}
