'use client'

import { useEffect, useState } from 'react'
import { apiDelete, apiGet, apiPost } from '../../lib/api'
import { type Evento, quandoEvento } from '../../lib/comunidade'
import styles from '../../components/comunidade.module.css'

export default function EventosPage() {
  const [eventos, setEventos] = useState<Evento[] | null>(null)
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState<number | null>(null)
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    apiGet<Evento[]>('/eventos')
      .then(setEventos)
      .catch(() => setErro('Não foi possível carregar os eventos.'))
  }, [versao])

  async function alternar(evento: Evento) {
    setEnviando(evento.id)
    setErro('')
    try {
      const caminho = `/eventos/${evento.id}/inscricao`
      if (evento.inscrita) await apiDelete(caminho)
      else await apiPost(caminho, {})
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível salvar.')
    } finally {
      setEnviando(null)
      setVersao((v) => v + 1)
    }
  }

  return (
    <div className={styles.pagina}>
      <h1 className={styles.paginaTitulo}>Eventos</h1>
      {erro && <p className={`${styles.erro} ${styles.bloco}`} role="alert">{erro}</p>}
      {!eventos && !erro && <p className={styles.texto}>Carregando...</p>}
      {eventos?.length === 0 && <p className={styles.texto}>Nenhum evento marcado por enquanto.</p>}

      <ul className={styles.lista}>
        {eventos?.map((evento) => {
          const lotado = evento.vagas !== null && evento.totalInscritos >= evento.vagas
          return (
            <li key={evento.id} className={styles.cartao}>
              <p className={styles.forte}>{evento.titulo}</p>
              <p className={styles.texto}>
                {quandoEvento(evento.inicio)}
                {evento.local && ` · ${evento.local}`}
              </p>
              {evento.descricao && <p className={styles.texto}>{evento.descricao}</p>}
              <p className={styles.texto}>
                {evento.totalInscritos} {evento.totalInscritos === 1 ? 'pessoa vai' : 'pessoas vão'}
                {evento.vagas !== null && ` · ${evento.vagas} ${evento.vagas === 1 ? 'vaga' : 'vagas'}`}
              </p>
              <div className={styles.acoes}>
                {evento.inscrita && <strong>Você vai ✓</strong>}
                <button
                  type="button"
                  className={evento.inscrita ? styles.botaoContorno : styles.botao}
                  disabled={enviando === evento.id || (!evento.inscrita && lotado)}
                  onClick={() => alternar(evento)}
                >
                  {evento.inscrita ? 'Não vou mais' : lotado ? 'Vagas esgotadas' : 'Vou participar'}
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
