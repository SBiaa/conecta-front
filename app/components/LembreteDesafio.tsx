'use client'

import { useState } from 'react'
import Link from 'next/link'
import styles from './comunidade.module.css'

// Escolha guardada no aparelho: é uma preferência de tela, não um dado dela.
const CHAVE = 'conecta.lembreteCheckin'

function lerPreferencia() {
  try {
    return localStorage.getItem(CHAVE) === 'sim'
  } catch {
    return false
  }
}

/** Lembrete opcional do check-in do desafio. Desligado até ela pedir. */
export default function LembreteDesafio({ marcouHoje }: { marcouHoje: boolean }) {
  const [ligado, setLigado] = useState(lerPreferencia)

  function mudar(valor: boolean) {
    setLigado(valor)
    try {
      localStorage.setItem(CHAVE, valor ? 'sim' : 'nao')
    } catch {
      // modo anônimo: vale só nesta visita
    }
  }

  return (
    <div className={styles.bloco}>
      {ligado && !marcouHoje && (
        <div className={styles.aviso} role="status">
          <p className={styles.forte}>Quando quiser, marque seu check-in de hoje 🙂</p>
          <div className={styles.acoes}>
            <Link href="/desafio-recesso" className={styles.botao}>
              Marcar agora
            </Link>
          </div>
        </div>
      )}
      <label className={styles.opcao}>
        <input type="checkbox" checked={ligado} onChange={(e) => mudar(e.target.checked)} />
        Me lembrar do check-in quando eu abrir o Conecta
      </label>
    </div>
  )
}
