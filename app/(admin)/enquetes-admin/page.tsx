'use client'

import { useEffect, useState } from 'react'
import { Plus, X } from 'lucide-react'
import { apiDelete, apiGet, apiPatch, apiPost } from '../../lib/api'
import {
  type EnqueteAdmin, type TipoEnquete, nomeDoTipo, quantasResponderam, situacaoDaEnquete,
} from '../../lib/enquetes'
import { dataHojeISO } from '../../lib/formato'
import ConfirmDialog from '../../components/ConfirmDialog'
import ResultadoEnquete from '../../components/ResultadoEnquete'
import { useToast } from '../../components/Toast'
import comum from '../../components/comunidade.module.css'
import styles from '../../components/enquetes.module.css'

type Projeto = { id: number; nome: string }
type Turma = { id: number; nome: string; projeto: { nome: string } }
type PerguntaNova = { chave: number; texto: string; explicacao: string; opcoes: string[]; certa: number | null }

// Os mesmos limites da API.
const MAX_PERGUNTAS = 20
const MAX_OPCOES = 8

const perguntaVazia = (chave: number): PerguntaNova => ({
  chave, texto: '', explicacao: '', opcoes: ['', ''], certa: null,
})
const formVazio = () => ({
  tipo: 'ENQUETE' as TipoEnquete,
  titulo: '',
  descricao: '',
  encerraEm: '',
  alcance: '',
  secreta: false,
  perguntas: [perguntaVazia(1)],
})

export default function EnquetesAdminPage() {
  const { avisar, toast } = useToast()
  const [enquetes, setEnquetes] = useState<EnqueteAdmin[] | null>(null)
  const [projetos, setProjetos] = useState<Projeto[]>([])
  const [turmas, setTurmas] = useState<Turma[]>([])
  const [form, setForm] = useState(formVazio)
  const [apagando, setApagando] = useState<EnqueteAdmin | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [versao, setVersao] = useState(0)
  const ehQuiz = form.tipo === 'QUIZ'

  useEffect(() => {
    apiGet<Projeto[]>('/projetos').then(setProjetos).catch(() => {})
    apiGet<Turma[]>('/turmas').then(setTurmas).catch(() => {})
  }, [])

  useEffect(() => {
    apiGet<EnqueteAdmin[]>('/enquetes')
      .then(setEnquetes)
      .catch(() => avisar('Não foi possível carregar as enquetes.', 'erro'))
  }, [versao, avisar])

  async function enviar(acao: () => Promise<unknown>, sucesso: string) {
    setEnviando(true)
    try {
      await acao()
      avisar(sucesso)
      setVersao((v) => v + 1)
    } catch (e) {
      avisar(e instanceof Error ? e.message : 'Não foi possível salvar.', 'erro')
    } finally {
      setEnviando(false)
    }
  }

  function mudarPergunta(indice: number, mudanca: Partial<PerguntaNova>) {
    setForm((f) => ({
      ...f,
      perguntas: f.perguntas.map((p, i) => (i === indice ? { ...p, ...mudanca } : p)),
    }))
  }

  function tirarOpcao(indice: number, pergunta: PerguntaNova, opcao: number) {
    const { certa } = pergunta
    mudarPergunta(indice, {
      opcoes: pergunta.opcoes.filter((_, i) => i !== opcao),
      // A marca de "certa" acompanha a resposta, não a posição.
      certa: certa === null || certa === opcao ? null : certa > opcao ? certa - 1 : certa,
    })
  }

  function publicar(e: React.FormEvent) {
    e.preventDefault()
    const [alvo, id] = form.alcance.split(':')
    enviar(async () => {
      await apiPost('/enquetes', {
        tipo: form.tipo,
        titulo: form.titulo,
        descricao: form.descricao,
        secreta: form.secreta,
        encerraEm: form.encerraEm || null,
        projetoId: alvo === 'projeto' ? Number(id) : null,
        turmaId: alvo === 'turma' ? Number(id) : null,
        perguntas: form.perguntas.map((p) => ({
          texto: p.texto,
          explicacao: p.explicacao,
          opcoes: p.opcoes.map((texto, i) => ({ texto, correta: ehQuiz && p.certa === i })),
        })),
      })
      setForm(formVazio())
    }, ehQuiz ? 'Quiz publicado' : 'Enquete publicada')
  }

  return (
    <div className={comum.pagina}>
      <h1 className={comum.paginaTitulo}>Enquetes e quizzes</h1>

      <section className={comum.bloco}>
        <h2 className={comum.titulo}>Criar</h2>
        <form className={`${comum.cartao} ${comum.form}`} onSubmit={publicar}>
          <fieldset className={comum.grupo}>
            <legend>O que você quer criar?</legend>
            <div className={comum.escala}>
              {(['ENQUETE', 'QUIZ'] as const).map((tipo) => (
                <button key={tipo} type="button" aria-pressed={form.tipo === tipo}
                  className={`${comum.escolha} ${form.tipo === tipo ? comum.escolhaAtiva : ''}`}
                  onClick={() => setForm({ ...form, tipo })}>
                  {nomeDoTipo(tipo)}
                </button>
              ))}
            </div>
            <p className={styles.nota}>
              {ehQuiz
                ? 'Tem resposta certa. Cada pessoa vê quantas acertou.'
                : 'Para ouvir opiniões. Não tem certo nem errado.'}
            </p>
          </fieldset>

          <div className={comum.campo}>
            <label htmlFor="titulo">Título</label>
            <input id="titulo" required value={form.titulo}
              placeholder={ehQuiz ? 'Quiz da água' : 'Festa de fim de ano'}
              onChange={(e) => setForm({ ...form, titulo: e.target.value })} />
          </div>
          <div className={comum.campo}>
            <label htmlFor="descricao">Detalhes (opcional)</label>
            <textarea id="descricao" rows={2} value={form.descricao}
              onChange={(e) => setForm({ ...form, descricao: e.target.value })} />
          </div>

          {form.perguntas.map((pergunta, i) => (
            <fieldset key={pergunta.chave} className={styles.bloco}>
              <legend>Pergunta {i + 1}</legend>
              <div className={comum.campo}>
                <label htmlFor={`pergunta-${pergunta.chave}`}>Pergunta</label>
                <input id={`pergunta-${pergunta.chave}`} required value={pergunta.texto}
                  onChange={(e) => mudarPergunta(i, { texto: e.target.value })} />
              </div>
              <div className={comum.campo}>
                <span className={styles.rotulo}>{ehQuiz ? 'Respostas (marque a certa)' : 'Respostas'}</span>
                {pergunta.opcoes.map((opcao, j) => (
                  <div key={j} className={styles.linhaOpcao}>
                    {ehQuiz && (
                      <input type="radio" required name={`certa-${pergunta.chave}`} checked={pergunta.certa === j}
                        aria-label={`A resposta ${j + 1} é a certa`}
                        onChange={() => mudarPergunta(i, { certa: j })} />
                    )}
                    <input type="text" required value={opcao} placeholder={`Resposta ${j + 1}`}
                      aria-label={`Resposta ${j + 1} da pergunta ${i + 1}`}
                      onChange={(e) =>
                        mudarPergunta(i, {
                          opcoes: pergunta.opcoes.map((o, k) => (k === j ? e.target.value : o)),
                        })
                      } />
                    {pergunta.opcoes.length > 2 && (
                      <button type="button" className={styles.remover} aria-label={`Tirar a resposta ${j + 1}`}
                        onClick={() => tirarOpcao(i, pergunta, j)}>
                        <X size={20} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {ehQuiz && (
                <div className={comum.campo}>
                  <label htmlFor={`explicacao-${pergunta.chave}`}>
                    Explicação (opcional, aparece depois de responder)
                  </label>
                  <textarea id={`explicacao-${pergunta.chave}`} rows={2} value={pergunta.explicacao}
                    onChange={(e) => mudarPergunta(i, { explicacao: e.target.value })} />
                </div>
              )}
              <div className={comum.acoes}>
                {pergunta.opcoes.length < MAX_OPCOES && (
                  <button type="button" className={comum.botaoContorno}
                    onClick={() => mudarPergunta(i, { opcoes: [...pergunta.opcoes, ''] })}>
                    <Plus size={18} /> Resposta
                  </button>
                )}
                {form.perguntas.length > 1 && (
                  <button type="button" className={comum.botaoContorno}
                    onClick={() => setForm({ ...form, perguntas: form.perguntas.filter((_, k) => k !== i) })}>
                    Tirar pergunta
                  </button>
                )}
              </div>
            </fieldset>
          ))}
          {form.perguntas.length < MAX_PERGUNTAS && (
            <button type="button" className={comum.botaoContorno}
              onClick={() => {
                const chave = Math.max(...form.perguntas.map((p) => p.chave)) + 1
                setForm({ ...form, perguntas: [...form.perguntas, perguntaVazia(chave)] })
              }}>
              <Plus size={18} /> Outra pergunta
            </button>
          )}

          <div className={comum.campo}>
            <label htmlFor="alcance">Para quem</label>
            <select id="alcance" value={form.alcance} onChange={(e) => setForm({ ...form, alcance: e.target.value })}>
              <option value="">Todas as turmas</option>
              <optgroup label="Um projeto">
                {projetos.map((p) => <option key={p.id} value={`projeto:${p.id}`}>{p.nome}</option>)}
              </optgroup>
              <optgroup label="Uma turma">
                {turmas.map((t) => <option key={t.id} value={`turma:${t.id}`}>{t.projeto.nome} · {t.nome}</option>)}
              </optgroup>
            </select>
          </div>
          <div className={comum.campo}>
            <label htmlFor="encerraEm">Último dia para responder (em branco = sem prazo)</label>
            <input id="encerraEm" type="date" min={dataHojeISO()} value={form.encerraEm}
              onChange={(e) => setForm({ ...form, encerraEm: e.target.value })} />
          </div>
          <label className={comum.opcao}>
            <input type="checkbox" checked={form.secreta}
              onChange={(e) => setForm({ ...form, secreta: e.target.checked })} />
            Respostas secretas (nem a coordenação vê quem respondeu)
          </label>
          <p className={styles.nota}>Depois de publicar não dá para editar. Confira antes.</p>
          <button type="submit" className={comum.botao} disabled={enviando}>
            {ehQuiz ? 'Publicar quiz' : 'Publicar enquete'}
          </button>
        </form>
      </section>

      <section className={comum.bloco}>
        <h2 className={comum.titulo}>Publicadas</h2>
        {enquetes?.length === 0 && <p className={comum.texto}>Nenhuma ainda.</p>}
        <ul className={comum.lista}>
          {enquetes?.map((enquete) => (
            <li key={enquete.id} className={comum.cartao}>
              <p className={comum.forte}>{enquete.titulo}</p>
              <p className={comum.texto}>
                {nomeDoTipo(enquete.tipo)} · {situacaoDaEnquete(enquete)} ·{' '}
                {enquete.turma?.nome ?? enquete.projeto?.nome ?? 'Todas as turmas'}
                {enquete.secreta && ' · Secreta'}
              </p>
              <details className={comum.emergencia}>
                <summary>{quantasResponderam(enquete.totalRespostas)}</summary>
                <ResultadoEnquete perguntas={enquete.perguntas}
                  participantes={enquete.tipo === 'ENQUETE' ? enquete.participantes : null} />
                {enquete.tipo === 'QUIZ' && <Placar enquete={enquete} />}
              </details>
              <div className={comum.acoes}>
                <button type="button" className={comum.botaoContorno} disabled={enviando}
                  onClick={() =>
                    enviar(
                      () => apiPatch(`/enquetes/${enquete.id}/situacao`, { aberta: !enquete.aberta }),
                      enquete.aberta ? 'Respostas encerradas' : 'Respostas abertas de novo',
                    )
                  }>
                  {enquete.aberta ? 'Encerrar' : 'Reabrir'}
                </button>
                <button type="button" className={comum.botaoContorno} onClick={() => setApagando(enquete)}>
                  Apagar
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <ConfirmDialog
        aberto={apagando !== null}
        titulo={`Apagar "${apagando?.titulo}"?`}
        mensagem="As respostas são apagadas junto e não dá para desfazer. Para só parar de receber respostas, use Encerrar."
        confirmarLabel="Apagar"
        cancelarLabel="Manter"
        perigoso
        onConfirmar={() => {
          const alvo = apagando!
          setApagando(null)
          enviar(() => apiDelete(`/enquetes/${alvo.id}`), 'Apagado')
        }}
        onCancelar={() => setApagando(null)}
      />
      {toast}
    </div>
  )
}

function Placar({ enquete }: { enquete: EnqueteAdmin }) {
  if (!enquete.participantes?.length) return null
  const certas = new Set(enquete.perguntas.flatMap((p) => p.opcoes.filter((o) => o.correta).map((o) => o.id)))
  return (
    <>
      <p className={styles.placar}>Quem participou</p>
      {enquete.participantes.map((p) => (
        <p key={p.id}>
          {p.nome} · acertou {p.opcoes.filter((id) => certas.has(id)).length} de {enquete.perguntas.length}
        </p>
      ))}
    </>
  )
}
