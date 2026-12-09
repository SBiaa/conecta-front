'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Check } from 'lucide-react'
import { apiGet, apiPost } from '../../lib/api'
import styles from './desafio-recesso.module.css'

type ConfiguracaoCampanha = {
  desafioInicio: string
  desafioFim: string
  desafioMinimoCheckins: number
  desafioAbertoATodos: boolean
  desafioPermiteRetroativo: boolean
}

type StatusDesafio = {
  config: ConfiguracaoCampanha
  hoje: string
  diasMarcados: string[]
  totalCheckins: number
  completou: boolean
  emDia: boolean
  bloqueado: boolean
}

// Lista todos os dias do desafio, do início ao fim (inclusive).
function diasDoDesafio(inicio: string, fim: string): string[] {
  const dias: string[] = []
  let atual = new Date(`${inicio}T00:00:00.000Z`)
  const ultimo = new Date(`${fim}T00:00:00.000Z`)
  while (atual <= ultimo) {
    dias.push(atual.toISOString().slice(0, 10))
    atual = new Date(atual.getTime() + 24 * 60 * 60 * 1000)
  }
  return dias
}

function formatarDDMM(iso: string): string {
  const [, mes, dia] = iso.split('-')
  return `${dia}/${mes}`
}

export default function DesafioRecessoPage() {
  const [status, setStatus] = useState<StatusDesafio | null>(null)
  const [erro, setErro] = useState('')
  const [marcando, setMarcando] = useState<string | null>(null)
  const [tentativa, setTentativa] = useState(0)

  useEffect(() => {
    setErro('')
    apiGet<StatusDesafio>('/me/desafio-recesso')
      .then(setStatus)
      .catch(() => setErro('Não foi possível carregar o desafio.'))
  }, [tentativa])

  async function marcarHoje() {
    if (!status) return
    setMarcando(status.hoje)
    try {
      await apiPost('/me/desafio-recesso/checkins', {})
      setTentativa((n) => n + 1)
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível marcar o check-in.')
    } finally {
      setMarcando(null)
    }
  }

  if (erro) {
    return (
      <div className={styles.pagina}>
        <h1 className={styles.titulo}>Desafio do Recesso</h1>
        <p className={styles.mensagemErro}>{erro}</p>
        <button type="button" className={styles.botaoTentar} onClick={() => setTentativa((n) => n + 1)}>
          Tentar de novo
        </button>
      </div>
    )
  }

  if (!status) {
    return (
      <div className={styles.pagina}>
        <h1 className={styles.titulo}>Desafio do Recesso</h1>
        <p className={styles.mensagem}>Carregando...</p>
      </div>
    )
  }

  const dias = diasDoDesafio(status.config.desafioInicio, status.config.desafioFim)
  const faltam = Math.max(0, status.config.desafioMinimoCheckins - status.totalCheckins)

  return (
    <div className={styles.pagina}>
      <h1 className={styles.titulo}>Desafio do Recesso</h1>
      <p className={styles.subtitulo}>Meu lugar tá guardado — marque os dias em que você lembrou da gente.</p>

      {status.bloqueado && (
        <div className={styles.aviso}>
          <p className={styles.avisoTexto}>
            Para participar do desafio, regularize sua contribuição.
          </p>
          <Link href="/contribuicoes" className={styles.avisoBotao}>
            Ver minha contribuição
          </Link>
        </div>
      )}

      <div className={styles.progresso}>
        {status.completou ? (
          <span className={styles.progressoCompleto}>
            Desafio completo! Você já garantiu a Figurinha do Recesso 🎉
          </span>
        ) : (
          <span className={styles.progressoTexto}>
            {status.totalCheckins} de {dias.length} dias marcados
            {faltam > 0 && ` · faltam ${faltam} para completar o desafio`}
          </span>
        )}
      </div>

      <div className={styles.grade}>
        {dias.map((dia, indice) => {
          const marcado = status.diasMarcados.includes(dia)
          const ehHoje = dia === status.hoje
          const passou = dia <= status.hoje
          const clicavel =
            !status.bloqueado &&
            !marcado &&
            passou &&
            (ehHoje || status.config.desafioPermiteRetroativo)

          return (
            <button
              key={dia}
              type="button"
              disabled={!clicavel || marcando !== null}
              onClick={() => {
                if (ehHoje) {
                  marcarHoje()
                } else {
                  setMarcando(dia)
                  apiPost('/me/desafio-recesso/checkins', { data: dia })
                    .then(() => setTentativa((n) => n + 1))
                    .catch((e) => setErro(e instanceof Error ? e.message : 'Não foi possível marcar o check-in.'))
                    .finally(() => setMarcando(null))
                }
              }}
              className={`${styles.dia} ${marcado ? styles.diaMarcado : ''} ${ehHoje ? styles.diaHoje : ''} ${
                !clicavel && !marcado ? styles.diaDesabilitado : ''
              }`}
              aria-label={`Dia ${indice + 1}, ${formatarDDMM(dia)}${marcado ? ', marcado' : ''}`}
            >
              {marcado ? <Check size={20} /> : <span className={styles.diaNumero}>{indice + 1}</span>}
              <span className={styles.diaData}>{formatarDDMM(dia)}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
