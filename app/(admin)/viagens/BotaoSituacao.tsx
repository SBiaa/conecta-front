'use client'

import { useState } from 'react'
import ConfirmDialog from '../../components/ConfirmDialog'
import { apiPut } from '../../lib/api'
import { viagemJaAconteceu, type ViagemResumo } from '../../lib/viagem'
import styles from './viagens.module.css'

// Encerrar (já aconteceu), desativar (ainda não) ou ativar de novo. Usado na
// lista de viagens e dentro da viagem.
export default function BotaoSituacao({ viagem, aoMudar }: { viagem: ViagemResumo; aoMudar: () => void }) {
  const [confirmando, setConfirmando] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const acao = !viagem.ativa ? 'Ativar' : viagemJaAconteceu(viagem) ? 'Encerrar' : 'Desativar'

  const confirmar = async () => {
    setOcupado(true)
    setErro(null)
    try {
      await apiPut(`/viagens/${viagem.id}/situacao`, { ativa: !viagem.ativa })
      setConfirmando(false)
      aoMudar()
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível salvar')
    } finally {
      setOcupado(false)
    }
  }

  return (
    <>
      <button type="button" className={styles.botaoSecundario} onClick={() => setConfirmando(true)}>
        {acao}
      </button>
      <ConfirmDialog
        aberto={confirmando}
        titulo={`${acao} a viagem ${viagem.nome}?`}
        mensagem={
          viagem.ativa
            ? 'Ela some do celular de quem está na lista e o link do grupo para de funcionar. As fotos, as notas e a lista continuam guardadas aqui, e dá para ativar de novo quando quiser.'
            : 'Ela volta a aparecer no celular de quem está na lista. O link do grupo também volta, se ainda estiver no prazo.'
        }
        confirmarLabel={acao}
        carregandoLabel="Salvando..."
        perigoso={false}
        carregando={ocupado}
        erro={erro}
        onConfirmar={confirmar}
        onCancelar={() => {
          setConfirmando(false)
          setErro(null)
        }}
      />
    </>
  )
}
