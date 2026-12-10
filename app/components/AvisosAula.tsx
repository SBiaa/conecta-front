'use client'

import { useEffect, useState } from 'react'
import { apiGet } from '../lib/api'
import { type AvisoAula, alcanceDoAviso, periodoDoAviso } from '../lib/comunidade'
import styles from './comunidade.module.css'

/** Aula cancelada, feriado, recado da coordenação. Some quando não há nada. */
export default function AvisosAula() {
  const [avisos, setAvisos] = useState<AvisoAula[]>([])

  useEffect(() => {
    apiGet<AvisoAula[]>('/avisos').then(setAvisos).catch(() => {})
  }, [])

  if (avisos.length === 0) return null

  return (
    <ul className={`${styles.lista} ${styles.bloco}`} aria-label="Avisos">
      {avisos.map((aviso) => (
        <li key={aviso.id} className={styles.aviso}>
          <p className={styles.avisoTitulo}>{aviso.titulo}</p>
          <p className={styles.texto}>
            {periodoDoAviso(aviso)} · {alcanceDoAviso(aviso)}
          </p>
          {aviso.texto && <p className={styles.texto}>{aviso.texto}</p>}
        </li>
      ))}
    </ul>
  )
}
