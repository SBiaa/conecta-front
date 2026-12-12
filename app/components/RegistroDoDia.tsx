'use client'

import { useEffect, useState } from 'react'
import { apiGet, apiPost } from '../lib/api'
import { dataHojeISO } from '../lib/formato'
import {
  LABELS_LOCAL_DOR,
  LOCAIS_DOR,
  type LocalDor,
  type RegistroSaude,
  ROTULOS_DISPOSICAO,
  ROTULOS_DOR,
} from '../lib/saude'
import styles from './comunidade.module.css'

// Escolha guardada no aparelho: é uma preferência de tela, não um dado dela.
const CHAVE_LEMBRETE = 'conecta.lembreteHumor'

const EMOJI_DISPOSICAO = ['', '😞', '🙁', '😐', '🙂', '😄']

function lerLembrete() {
  try {
    return localStorage.getItem(CHAVE_LEMBRETE) === 'sim'
  } catch {
    return false
  }
}

/**
 * A associada conta como está hoje: disposição, dor, onde dói e um recado.
 * Só informa — nada aqui dá nota nem veredito. A professora lê isso pra
 * adaptar a aula; peso e balança continuam sendo lançados por ela.
 *
 * O lembrete é opcional e fica desligado até a associada pedir.
 */
export default function RegistroDoDia() {
  const [hoje] = useState(dataHojeISO)
  const [registro, setRegistro] = useState<RegistroSaude | null>(null)
  const [carregou, setCarregou] = useState(false)
  const [lembrar, setLembrar] = useState(lerLembrete)
  const [aberto, setAberto] = useState(false)

  const [disposicao, setDisposicao] = useState<number | null>(null)
  const [nivelDor, setNivelDor] = useState<number | null>(null)
  const [locaisDor, setLocaisDor] = useState<LocalDor[]>([])
  const [observacao, setObservacao] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')

  useEffect(() => {
    apiGet<RegistroSaude[]>(`/me/saude?mes=${hoje.slice(0, 7)}`)
      .then((lista) => setRegistro(lista.find((r) => r.data === hoje) ?? null))
      .catch(() => {})
      .finally(() => setCarregou(true))
  }, [hoje])

  // Antes de saber se ela já contou, não mostra nada: evita o cartão "piscar".
  if (!carregou) return null

  const jaContou = registro !== null && (registro.disposicao !== null || registro.nivelDor !== null)

  function mudarLembrete(valor: boolean) {
    setLembrar(valor)
    try {
      localStorage.setItem(CHAVE_LEMBRETE, valor ? 'sim' : 'nao')
    } catch {
      // modo anônimo: vale só nesta visita
    }
  }

  function abrir() {
    setDisposicao(registro?.disposicao ?? null)
    setNivelDor(registro?.nivelDor ?? null)
    setLocaisDor(registro?.locaisDor ?? [])
    setObservacao(registro?.observacao ?? '')
    setErro('')
    setAberto(true)
  }

  function alternarLocal(local: LocalDor) {
    setLocaisDor((atuais) =>
      atuais.includes(local) ? atuais.filter((l) => l !== local) : [...atuais, local]
    )
  }

  async function salvar(evento: React.FormEvent) {
    evento.preventDefault()
    setErro('')

    if (disposicao === null && nivelDor === null) {
      setErro('Escolha como você está se sentindo ou se tem dor.')
      return
    }

    setSalvando(true)
    try {
      const salvo = await apiPost<RegistroSaude>('/me/saude', {
        disposicao,
        nivelDor,
        locaisDor: nivelDor !== null && nivelDor > 0 ? locaisDor : [],
        observacao,
      })
      setRegistro(salvo)
      setAberto(false)
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível salvar. Tente de novo.')
    } finally {
      setSalvando(false)
    }
  }

  if (aberto) {
    return (
      <section className={styles.bloco}>
        <h2 className={styles.titulo}>Como você está hoje?</h2>
        <form className={`${styles.cartao} ${styles.form}`} onSubmit={salvar}>
          <fieldset className={styles.grupo}>
            <legend>Como você está se sentindo?</legend>
            <div className={styles.escala}>
              {[1, 2, 3, 4, 5].map((valor) => (
                <button
                  key={valor}
                  type="button"
                  aria-pressed={disposicao === valor}
                  className={`${styles.escolha} ${disposicao === valor ? styles.escolhaAtiva : ''}`}
                  onClick={() => setDisposicao(disposicao === valor ? null : valor)}
                >
                  {EMOJI_DISPOSICAO[valor]} {ROTULOS_DISPOSICAO[valor]}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className={styles.grupo}>
            <legend>Sente alguma dor?</legend>
            <div className={styles.escala}>
              {[0, 1, 2, 3, 4, 5].map((valor) => (
                <button
                  key={valor}
                  type="button"
                  aria-pressed={nivelDor === valor}
                  className={`${styles.escolha} ${nivelDor === valor ? styles.escolhaAtiva : ''}`}
                  onClick={() => setNivelDor(nivelDor === valor ? null : valor)}
                >
                  {ROTULOS_DOR[valor]}
                </button>
              ))}
            </div>
          </fieldset>

          {nivelDor !== null && nivelDor > 0 && (
            <fieldset className={styles.grupo}>
              <legend>Onde dói?</legend>
              <div className={styles.escala}>
                {LOCAIS_DOR.map((local) => (
                  <button
                    key={local}
                    type="button"
                    aria-pressed={locaisDor.includes(local)}
                    className={`${styles.escolha} ${locaisDor.includes(local) ? styles.escolhaAtiva : ''}`}
                    onClick={() => alternarLocal(local)}
                  >
                    {LABELS_LOCAL_DOR[local]}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <div className={styles.campo}>
            <label htmlFor="humor-observacao">Quer contar mais alguma coisa? (opcional)</label>
            <textarea
              id="humor-observacao"
              rows={2}
              maxLength={500}
              value={observacao}
              onChange={(e) => setObservacao(e.target.value)}
            />
          </div>

          {erro && (
            <p className={styles.erro} role="alert">
              {erro}
            </p>
          )}

          <div className={styles.acoes}>
            <button type="submit" className={styles.botao} disabled={salvando}>
              {salvando ? 'Salvando...' : 'Salvar'}
            </button>
            <button type="button" className={styles.botaoContorno} onClick={() => setAberto(false)}>
              Cancelar
            </button>
          </div>
        </form>
      </section>
    )
  }

  return (
    <section className={styles.bloco}>
      <h2 className={styles.titulo}>Como você está hoje?</h2>

      {jaContou ? (
        <div className={styles.cartao}>
          <p className={styles.forte}>Obrigada por contar 💙</p>
          <p className={styles.texto}>
            {[
              registro?.disposicao != null && `Sentindo-se: ${ROTULOS_DISPOSICAO[registro.disposicao]}`,
              registro?.nivelDor != null && `Dor: ${ROTULOS_DOR[registro.nivelDor]}`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
          <div className={styles.acoes}>
            <button type="button" className={styles.botaoContorno} onClick={abrir}>
              Mudar
            </button>
          </div>
        </div>
      ) : (
        <div className={lembrar ? styles.aviso : styles.cartao} role={lembrar ? 'status' : undefined}>
          <p className={styles.forte}>
            {lembrar ? 'Quando quiser, conte como você está hoje 🙂' : 'Conte como você está hoje'}
          </p>
          <p className={styles.texto}>A professora usa isso para adaptar a aula pra você.</p>
          <div className={styles.acoes}>
            <button type="button" className={styles.botao} onClick={abrir}>
              Contar agora
            </button>
          </div>
        </div>
      )}

      <label className={styles.opcao}>
        <input type="checkbox" checked={lembrar} onChange={(e) => mudarLembrete(e.target.checked)} />
        Me lembrar quando eu abrir o Conecta
      </label>
    </section>
  )
}
