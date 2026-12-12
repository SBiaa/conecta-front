'use client'

import { useEffect, useState } from 'react'
import { apiGet } from '../lib/api'
import styles from './comunidade.module.css'

type Dados = { mesesSeguidos: number; conquistas: number[]; proximoMarco: number | null }

const meses = (n: number) => (n === 1 ? '1 mês' : `${n} meses`)

/** Só o caminho dela: sem ranking e sem comparar com ninguém. */
export default function Constancia() {
  const [dados, setDados] = useState<Dados | null>(null)

  useEffect(() => {
    apiGet<Dados>('/me/conquistas').then(setDados).catch(() => {})
  }, [])

  if (!dados || (dados.conquistas.length === 0 && dados.mesesSeguidos === 0)) return null

  return (
    <section className={styles.bloco}>
      <h2 className={styles.titulo}>Minhas conquistas</h2>
      <div className={styles.cartao}>
        {dados.mesesSeguidos > 0 && (
          <p className={styles.forte}>
            {meses(dados.mesesSeguidos)} {dados.mesesSeguidos === 1 ? '' : 'seguidos '}com boa presença 👏
          </p>
        )}
        {dados.conquistas.map((m) => (
          <span key={m} className={styles.selo}>
            🏅 {meses(m)}
          </span>
        ))}
      </div>
    </section>
  )
}
