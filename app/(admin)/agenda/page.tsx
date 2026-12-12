'use client'

import { useEffect, useState } from 'react'
import { apiDelete, apiGet, apiPost, apiPut } from '../../lib/api'
import { diaCurto } from '../../lib/calendario'
import { type AvisoAula, type Evento, alcanceDoAviso, periodoDoAviso, quandoEvento } from '../../lib/comunidade'
import { dataHojeISO } from '../../lib/formato'
import ConfirmDialog from '../../components/ConfirmDialog'
import { useToast } from '../../components/Toast'
import styles from '../../components/comunidade.module.css'

type Projeto = { id: number; nome: string }
type Turma = { id: number; nome: string; projeto: { nome: string } }
type Apagar = { caminho: string; nome: string }
type Feriado = { data: string; titulo: string; temAula: boolean }

const AVISO_VAZIO = { titulo: '', texto: '', dataInicio: '', dataFim: '', alcance: '' }
const EVENTO_VAZIO = { titulo: '', descricao: '', local: '', inicio: '', vagas: '' }

export default function AgendaPage() {
  const { avisar, toast } = useToast()
  const [avisos, setAvisos] = useState<AvisoAula[]>([])
  const [eventos, setEventos] = useState<Evento[]>([])
  const [feriados, setFeriados] = useState<Feriado[]>([])
  const [projetos, setProjetos] = useState<Projeto[]>([])
  const [turmas, setTurmas] = useState<Turma[]>([])
  const [aviso, setAviso] = useState(() => ({ ...AVISO_VAZIO, dataInicio: dataHojeISO() }))
  const [evento, setEvento] = useState(EVENTO_VAZIO)
  const [apagando, setApagando] = useState<Apagar | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    apiGet<Projeto[]>('/projetos').then(setProjetos).catch(() => {})
    apiGet<Turma[]>('/turmas').then(setTurmas).catch(() => {})
  }, [])

  useEffect(() => {
    const falhou = () => avisar('Não foi possível carregar a agenda.', 'erro')
    apiGet<AvisoAula[]>('/avisos').then(setAvisos).catch(falhou)
    apiGet<Evento[]>('/eventos').then(setEventos).catch(falhou)
    apiGet<Feriado[]>('/calendario/feriados').then(setFeriados).catch(falhou)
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

  function publicarAviso(e: React.FormEvent) {
    e.preventDefault()
    const [tipo, id] = aviso.alcance.split(':')
    enviar(async () => {
      await apiPost('/avisos', {
        titulo: aviso.titulo,
        texto: aviso.texto,
        dataInicio: aviso.dataInicio,
        dataFim: aviso.dataFim || aviso.dataInicio,
        projetoId: tipo === 'projeto' ? Number(id) : null,
        turmaId: tipo === 'turma' ? Number(id) : null,
      })
      setAviso({ ...AVISO_VAZIO, dataInicio: dataHojeISO() })
    }, 'Aviso publicado')
  }

  function criarEvento(e: React.FormEvent) {
    e.preventDefault()
    enviar(async () => {
      // o campo devolve a hora local; a API guarda o instante
      await apiPost('/eventos', { ...evento, inicio: new Date(evento.inicio).toISOString() })
      setEvento(EVENTO_VAZIO)
    }, 'Evento criado')
  }

  // Regra do calendário: feriado = sem aula. Marcar aqui libera a aula do dia.
  function alternarFeriado(f: Feriado) {
    const caminho = `/calendario/dias-com-aula/${f.data}`
    enviar(
      () => (f.temAula ? apiDelete(caminho) : apiPut(caminho, {})),
      f.temAula ? `${f.titulo}: sem aula` : `${f.titulo}: vai ter aula`
    )
  }

  return (
    <div className={styles.pagina}>
      <h1 className={styles.paginaTitulo}>Avisos e eventos</h1>

      <section className={styles.bloco}>
        <h2 className={styles.titulo}>Novo aviso (aula cancelada, feriado...)</h2>
        <form className={`${styles.cartao} ${styles.form}`} onSubmit={publicarAviso}>
          <div className={styles.campo}>
            <label htmlFor="avisoTitulo">Título</label>
            <input id="avisoTitulo" required placeholder="Não haverá aula" value={aviso.titulo}
              onChange={(e) => setAviso({ ...aviso, titulo: e.target.value })} />
          </div>
          <div className={styles.campo}>
            <label htmlFor="avisoTexto">Detalhes (opcional)</label>
            <textarea id="avisoTexto" rows={2} value={aviso.texto}
              onChange={(e) => setAviso({ ...aviso, texto: e.target.value })} />
          </div>
          <div className={styles.campo}>
            <label htmlFor="avisoInicio">Dia</label>
            <input id="avisoInicio" type="date" required value={aviso.dataInicio}
              onChange={(e) => setAviso({ ...aviso, dataInicio: e.target.value })} />
          </div>
          <div className={styles.campo}>
            <label htmlFor="avisoFim">Até (só se for mais de um dia)</label>
            <input id="avisoFim" type="date" min={aviso.dataInicio} value={aviso.dataFim}
              onChange={(e) => setAviso({ ...aviso, dataFim: e.target.value })} />
          </div>
          <div className={styles.campo}>
            <label htmlFor="avisoAlcance">Para quem</label>
            <select id="avisoAlcance" value={aviso.alcance}
              onChange={(e) => setAviso({ ...aviso, alcance: e.target.value })}>
              <option value="">Todas as turmas</option>
              <optgroup label="Um projeto">
                {projetos.map((p) => (
                  <option key={p.id} value={`projeto:${p.id}`}>{p.nome}</option>
                ))}
              </optgroup>
              <optgroup label="Uma turma">
                {turmas.map((t) => (
                  <option key={t.id} value={`turma:${t.id}`}>{t.projeto.nome} · {t.nome}</option>
                ))}
              </optgroup>
            </select>
          </div>
          <button type="submit" className={styles.botao} disabled={enviando}>Publicar aviso</button>
        </form>

        <ul className={styles.lista} style={{ marginTop: '0.75rem' }}>
          {avisos.map((a) => (
            <li key={a.id} className={styles.aviso}>
              <p className={styles.avisoTitulo}>{a.titulo}</p>
              <p className={styles.texto}>{periodoDoAviso(a)} · {alcanceDoAviso(a)}</p>
              {a.texto && <p className={styles.texto}>{a.texto}</p>}
              <div className={styles.acoes}>
                <button type="button" className={styles.botaoContorno}
                  onClick={() => setApagando({ caminho: `/avisos/${a.id}`, nome: a.titulo })}>
                  Apagar
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.bloco}>
        <h2 className={styles.titulo}>Novo evento (festa, passeio, palestra)</h2>
        <form className={`${styles.cartao} ${styles.form}`} onSubmit={criarEvento}>
          <div className={styles.campo}>
            <label htmlFor="eventoTitulo">Nome</label>
            <input id="eventoTitulo" required value={evento.titulo}
              onChange={(e) => setEvento({ ...evento, titulo: e.target.value })} />
          </div>
          <div className={styles.campo}>
            <label htmlFor="eventoInicio">Dia e hora</label>
            <input id="eventoInicio" type="datetime-local" required value={evento.inicio}
              onChange={(e) => setEvento({ ...evento, inicio: e.target.value })} />
          </div>
          <div className={styles.campo}>
            <label htmlFor="eventoLocal">Local (opcional)</label>
            <input id="eventoLocal" value={evento.local}
              onChange={(e) => setEvento({ ...evento, local: e.target.value })} />
          </div>
          <div className={styles.campo}>
            <label htmlFor="eventoDescricao">Detalhes (opcional)</label>
            <textarea id="eventoDescricao" rows={2} value={evento.descricao}
              onChange={(e) => setEvento({ ...evento, descricao: e.target.value })} />
          </div>
          <div className={styles.campo}>
            <label htmlFor="eventoVagas">Vagas (em branco = sem limite)</label>
            <input id="eventoVagas" type="number" min={1} value={evento.vagas}
              onChange={(e) => setEvento({ ...evento, vagas: e.target.value })} />
          </div>
          <button type="submit" className={styles.botao} disabled={enviando}>Criar evento</button>
        </form>

        <ul className={styles.lista} style={{ marginTop: '0.75rem' }}>
          {eventos.map((ev) => (
            <li key={ev.id} className={styles.cartao}>
              <p className={styles.forte}>{ev.titulo}</p>
              <p className={styles.texto}>{quandoEvento(ev.inicio)}{ev.local && ` · ${ev.local}`}</p>
              <details className={styles.emergencia}>
                <summary>
                  {ev.totalInscritos} {ev.totalInscritos === 1 ? 'inscrição' : 'inscrições'}
                  {ev.vagas !== null && ` de ${ev.vagas} ${ev.vagas === 1 ? 'vaga' : 'vagas'}`}
                </summary>
                {ev.inscritos?.map((p) => (
                  <p key={p.id}>{p.nome}{p.telefone && ` · ${p.telefone}`}</p>
                ))}
              </details>
              <div className={styles.acoes}>
                <button type="button" className={styles.botaoContorno}
                  onClick={() => setApagando({ caminho: `/eventos/${ev.id}`, nome: ev.titulo })}>
                  Apagar
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.bloco}>
        <h2 className={styles.titulo}>Feriados</h2>
        <div className={styles.cartao}>
          <p className={styles.texto}>
            Nos feriados do calendário não tem aula, e isso já aparece para todo mundo no app. Se num
            feriado for ter aula, marque o dia aqui.
          </p>
          {feriados.map((f) => (
            <label key={f.data} className={styles.opcao}>
              <input type="checkbox" style={{ flexShrink: 0 }} checked={f.temAula} disabled={enviando} onChange={() => alternarFeriado(f)} />
              <span>
                <strong>{diaCurto(f.data)}</strong> · {f.titulo} — {f.temAula ? 'vai ter aula' : 'sem aula'}
              </span>
            </label>
          ))}
        </div>
      </section>

      <ConfirmDialog
        aberto={apagando !== null}
        titulo={`Apagar "${apagando?.nome}"?`}
        mensagem="Deixa de aparecer para todo mundo e não dá para desfazer."
        confirmarLabel="Apagar"
        cancelarLabel="Manter"
        perigoso
        onConfirmar={() => {
          const alvo = apagando!
          setApagando(null)
          enviar(() => apiDelete(alvo.caminho), 'Apagado')
        }}
        onCancelar={() => setApagando(null)}
      />
      {toast}
    </div>
  )
}
