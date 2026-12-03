'use client'

import { useEffect, useState } from 'react'
import { HardDrive } from 'lucide-react'
import { apiDelete, apiGet, apiPost } from '../../lib/api'
import ConfirmDialog from '../../components/ConfirmDialog'
import styles from './viagens.module.css'

type StatusDrive = { configurado: boolean; conectado: boolean; email: string | null }

const MENSAGEM_RETORNO: Record<string, { texto: string; ok: boolean }> = {
  conectado: { texto: 'Google Drive conectado! Os vídeos das viagens vão para lá.', ok: true },
  cancelado: { texto: 'A conexão foi cancelada na tela do Google.', ok: false },
  'sem-permissao': { texto: 'Faltou marcar a permissão do Google Drive. Conecte de novo e marque a caixa do Drive.', ok: false },
  erro: { texto: 'Não deu certo conectar o Google Drive. Tente de novo.', ok: false },
}

// A conta Google da ONG onde ficam os vídeos das viagens (o espaço gratuito de
// fotos é pequeno). Vale pra todas as viagens; a coordenação conecta uma vez.
export default function PainelGoogleDrive() {
  const [status, setStatus] = useState<StatusDrive | null>(null)
  // Volta do Google: /viagens?drive=conectado (ou o motivo de não ter dado).
  // A tela da coordenação só é desenhada no navegador, então dá pra ler a URL.
  const [retorno, setRetorno] = useState<string | null>(() =>
    typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('drive'),
  )
  const [erro, setErro] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [confirmando, setConfirmando] = useState(false)

  const carregar = () => apiGet<StatusDrive>('/integracoes/google').then(setStatus).catch(() => setStatus(null))

  useEffect(() => {
    if (new URLSearchParams(window.location.search).has('drive')) {
      window.history.replaceState(null, '', window.location.pathname)
    }
    apiGet<StatusDrive>('/integracoes/google').then(setStatus).catch(() => setStatus(null))
  }, [])

  const conectar = async () => {
    setOcupado(true)
    setErro(null)
    try {
      const { url } = await apiPost<{ url: string }>('/integracoes/google/conectar', { voltarPara: window.location.origin })
      window.location.href = url
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível conectar')
      setOcupado(false)
    }
  }

  const desconectar = async () => {
    setOcupado(true)
    try {
      await apiDelete('/integracoes/google')
      setConfirmando(false)
      setRetorno(null)
      await carregar()
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível desconectar')
    } finally {
      setOcupado(false)
    }
  }

  if (!status) return null
  const mensagem = retorno ? MENSAGEM_RETORNO[retorno] ?? MENSAGEM_RETORNO.erro : null

  return (
    <section className={styles.card}>
      <h2 className={styles.secaoTitulo}>
        <HardDrive size={20} style={{ verticalAlign: '-3px', marginRight: '0.4rem' }} />
        Vídeos no Google Drive
      </h2>
      {!status.configurado && (
        <p className={styles.ajuda}>
          Ainda falta configurar o Google na API. Enquanto isso, os vídeos vão para o espaço gratuito, que é pequeno.
        </p>
      )}
      {status.configurado && !status.conectado && (
        <>
          <p className={styles.ajuda}>
            Conecte a conta Google da ONG para os vídeos das viagens irem direto para uma pasta no Drive. Fotos continuam
            no Conecta. O Conecta só mexe nas pastas e vídeos que ele mesmo cria.
          </p>
          <div className={styles.rodapeForm} style={{ justifyContent: 'flex-start' }}>
            <button className={styles.botao} disabled={ocupado} onClick={conectar}>
              {ocupado ? 'Abrindo o Google...' : 'Conectar Google Drive'}
            </button>
          </div>
        </>
      )}
      {status.conectado && (
        <>
          <p className={styles.ajuda}>
            Conectado como <strong>{status.email}</strong>. Cada viagem ganha uma pasta &quot;Vídeos da viagem …&quot; no
            Drive dessa conta.
          </p>
          <div className={styles.rodapeForm} style={{ justifyContent: 'flex-start' }}>
            <button className={styles.botaoSecundario} onClick={() => setConfirmando(true)}>
              Desconectar
            </button>
          </div>
        </>
      )}
      {mensagem && <p className={mensagem.ok ? styles.ok : styles.erro}>{mensagem.texto}</p>}
      {erro && <p className={styles.erro}>{erro}</p>}

      <ConfirmDialog
        aberto={confirmando}
        titulo="Desconectar o Google Drive?"
        mensagem="Os vídeos que já estão no Drive continuam lá e na galeria. Os próximos vídeos voltam para o espaço gratuito do Conecta, que é pequeno."
        confirmarLabel="Desconectar"
        perigoso
        carregando={ocupado}
        onConfirmar={desconectar}
        onCancelar={() => setConfirmando(false)}
      />
    </section>
  )
}
