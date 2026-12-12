'use client'

import { useEffect, useState } from 'react'
import { apiGet, apiPost } from '../../lib/api'
import {
  type Enquete, faltaResponder, nomeDoTipo, quantasResponderam, situacaoDaEnquete,
} from '../../lib/enquetes'
import ResultadoEnquete from '../../components/ResultadoEnquete'
import comum from '../../components/comunidade.module.css'
import styles from '../../components/enquetes.module.css'

export default function EnquetesPage() {
  const [enquetes, setEnquetes] = useState<Enquete[] | null>(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    apiGet<Enquete[]>('/enquetes')
      // Primeiro o que falta responder. A ordem só muda ao abrir a página, para
      // o resultado aparecer no mesmo lugar em que a pessoa respondeu.
      .then((lista) =>
        setEnquetes([...lista].sort((a, b) => Number(faltaResponder(b)) - Number(faltaResponder(a))))
      )
      .catch(() => setErro('Não foi possível carregar as enquetes.'))
  }, [])

  const trocar = (nova: Enquete) =>
    setEnquetes((lista) => lista?.map((e) => (e.id === nova.id ? nova : e)) ?? null)

  return (
    <div className={comum.pagina}>
      <h1 className={comum.paginaTitulo}>Enquetes e quizzes</h1>
      {erro && <p className={`${comum.erro} ${comum.bloco}`} role="alert">{erro}</p>}
      {!enquetes && !erro && <p className={comum.texto}>Carregando...</p>}
      {enquetes?.length === 0 && <p className={comum.texto}>Nenhuma enquete por enquanto.</p>}
      <ul className={comum.lista}>
        {enquetes?.map((enquete) => <Cartao key={enquete.id} enquete={enquete} trocar={trocar} />)}
      </ul>
    </div>
  )
}

function Cartao({ enquete, trocar }: { enquete: Enquete; trocar: (e: Enquete) => void }) {
  const [aberto, setAberto] = useState(false)
  const pendente = faltaResponder(enquete)
  const ehQuiz = enquete.tipo === 'QUIZ'

  return (
    <li className={comum.cartao}>
      <p className={comum.forte}>{enquete.titulo}</p>
      <p className={comum.texto}>
        {nomeDoTipo(enquete.tipo)} · {situacaoDaEnquete(enquete)}
        {enquete.perguntas.length > 1 && ` · ${enquete.perguntas.length} perguntas`}
      </p>
      {enquete.descricao && <p className={comum.texto}>{enquete.descricao}</p>}

      {enquete.minhasRespostas && (
        <p className={styles.placar} role="status">
          {ehQuiz
            ? `Você acertou ${enquete.acertos} de ${enquete.perguntas.length}. Que bom que participou!`
            : 'Você já respondeu ✓'}
        </p>
      )}

      {aberto && pendente && <Formulario enquete={enquete} trocar={trocar} />}
      {aberto && !pendente && (
        <>
          <ResultadoEnquete perguntas={enquete.perguntas} minhas={enquete.minhasRespostas} />
          <p className={styles.nota}>{quantasResponderam(enquete.totalRespostas)}</p>
        </>
      )}

      {!(aberto && pendente) && (
        <div className={comum.acoes}>
          <button
            type="button"
            className={pendente ? comum.botao : comum.botaoContorno}
            aria-expanded={aberto}
            onClick={() => setAberto(!aberto)}
          >
            {pendente ? (ehQuiz ? 'Começar' : 'Responder') : aberto ? 'Esconder resultado' : 'Ver resultado'}
          </button>
        </div>
      )}
    </li>
  )
}

function Formulario({ enquete, trocar }: { enquete: Enquete; trocar: (e: Enquete) => void }) {
  const [escolhas, setEscolhas] = useState<Record<number, number>>({})
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const varias = enquete.perguntas.length > 1
  const faltam = enquete.perguntas.length - Object.keys(escolhas).length

  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    if (faltam > 0) {
      setErro(!varias ? 'Escolha uma resposta.' : faltam === 1 ? 'Falta responder 1 pergunta.' : `Faltam ${faltam} perguntas.`)
      return
    }
    setEnviando(true)
    setErro('')
    try {
      trocar(await apiPost<Enquete>(`/enquetes/${enquete.id}/respostas`, { opcoes: Object.values(escolhas) }))
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível enviar.')
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={enviar}>
      <div className={styles.perguntas}>
        {enquete.perguntas.map((pergunta, i) => (
          <fieldset key={pergunta.id} className={styles.pergunta}>
            <legend>{varias && `${i + 1}. `}{pergunta.texto}</legend>
            <div className={styles.opcoes}>
              {pergunta.opcoes.map((opcao) => (
                <label key={opcao.id} className={styles.opcao}>
                  <input
                    type="radio"
                    name={`pergunta-${pergunta.id}`}
                    checked={escolhas[pergunta.id] === opcao.id}
                    onChange={() => {
                      setErro('')
                      setEscolhas({ ...escolhas, [pergunta.id]: opcao.id })
                    }}
                  />
                  <span>{opcao.texto}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      <p className={styles.nota}>
        {enquete.secreta
          ? 'Resposta secreta: a coordenação vê só o total, sem o seu nome.'
          : 'A coordenação vê o seu nome junto da resposta.'}
        {' '}Depois de enviar não dá para mudar.
      </p>
      {erro && <p className={comum.erro} role="alert">{erro}</p>}
      <div className={comum.acoes}>
        <button type="submit" className={comum.botao} disabled={enviando}>
          {enviando ? 'Enviando...' : varias ? 'Enviar respostas' : 'Enviar resposta'}
        </button>
      </div>
    </form>
  )
}
