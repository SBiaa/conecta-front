'use client'

import { useEffect, useState } from 'react'
import { apiGet } from '../lib/api'
import styles from './comunidade.module.css'

type Pessoa = { id: string; nome: string; dia: number }

export default function Aniversariantes() {
  const [pessoas, setPessoas] = useState<Pessoa[]>([])

  useEffect(() => {
    apiGet<Pessoa[]>('/posts/aniversariantes').then(setPessoas).catch(() => {})
  }, [])

  if (pessoas.length === 0) return null

  const mes = String(new Date().getMonth() + 1).padStart(2, '0')

  return (
    <details className={`${styles.cartao} ${styles.emergencia} ${styles.bloco}`}>
      <summary>🎂 Aniversariantes do mês ({pessoas.length})</summary>
      {pessoas.map((p) => (
        <p key={p.id}>
          <strong>
            {String(p.dia).padStart(2, '0')}/{mes}
          </strong>{' '}
          · {p.nome}
        </p>
      ))}
    </details>
  )
}
