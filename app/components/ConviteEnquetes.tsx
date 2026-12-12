'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { MessageCircleQuestion } from 'lucide-react'
import { apiGet } from '../lib/api'
import { type Enquete, faltaResponder } from '../lib/enquetes'
import styles from './enquetes.module.css'

/** Convite no Início para responder o que está aberto. Some quando não há nada. */
export default function ConviteEnquetes() {
  const [pendentes, setPendentes] = useState<Enquete[]>([])

  useEffect(() => {
    apiGet<Enquete[]>('/enquetes')
      .then((lista) => setPendentes(lista.filter(faltaResponder)))
      .catch(() => {})
  }, [])

  if (pendentes.length === 0) return null

  const unica = pendentes.length === 1 ? pendentes[0] : null
  return (
    <Link href="/enquetes" className={styles.convite}>
      <MessageCircleQuestion size={30} aria-hidden="true" />
      <div>
        <p className={styles.conviteTitulo}>
          {unica ? unica.titulo : `${pendentes.length} enquetes e quizzes para você`}
        </p>
        <p className={styles.conviteTexto}>
          {unica?.tipo === 'QUIZ' ? 'Tem quiz novo. Toque para jogar.' : 'Toque para responder.'}
        </p>
      </div>
    </Link>
  )
}
