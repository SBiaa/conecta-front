'use client'

import { useEffect, useMemo, useState } from 'react'
import { CalendarCheck, Sparkles } from 'lucide-react'
import { apiGet, apiPost, apiPut } from '../../lib/api'
import { useToast } from '../../components/Toast'
import ModalBase from '../../components/ModalBase'
import base from '../financeiro/financeiro.module.css'
import styles from './campanha-recesso.module.css'

type Configuracao = {
  chavePix: string | null
  pixCopiaCola: string | null
  desafioInicio: string
  desafioFim: string
  desafioMinimoCheckins: number
  desafioAbertoATodos: boolean
  desafioPermiteRetroativo: boolean
}

type Associada = {
  usuarioId: string
  nome: string
  totalCheckins: number
  completou: boolean
  elegivelFigurinha: boolean
}

type Filtro = '' | 'completas' | 'elegiveis'

function dataHojeISO() {
  const agora = new Date()
  const mes = String(agora.getMonth() + 1).padStart(2, '0')
  const dia = String(agora.getDate()).padStart(2, '0')
  return `${agora.getFullYear()}-${mes}-${dia}`
}

export default function CampanhaRecessoPage() {
  const { avisar, toast } = useToast()

  const [config, setConfig] = useState<Configuracao | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [erroConfig, setErroConfig] = useState('')

  const [associadas, setAssociadas] = useState<Associada[] | null>(null)
  const [erroLista, setErroLista] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('')
  const [busca, setBusca] = useState('')
  const [versao, setVersao] = useState(0)

  const [registrando, setRegistrando] = useState<Associada | null>(null)
  const [dataRegistro, setDataRegistro] = useState(dataHojeISO())
  const [erroRegistro, setErroRegistro] = useState('')
  const [enviandoRegistro, setEnviandoRegistro] = useState(false)

  useEffect(() => {
    apiGet<Configuracao>('/admin/campanha-recesso/configuracao')
      .then(setConfig)
      .catch(() => setErroConfig('Não foi possível carregar a configuração.'))
  }, [])

  useEffect(() => {
    const params = filtro ? `?filtro=${filtro}` : ''
    apiGet<{ associadas: Associada[] }>(`/admin/campanha-recesso/desafio${params}`)
      .then((dados) => setAssociadas(dados.associadas))
      .catch(() => setErroLista('Não foi possível carregar a lista.'))
  }, [filtro, versao])

  const visiveis = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    return (associadas ?? []).filter((a) => !termo || a.nome.toLowerCase().includes(termo))
  }, [associadas, busca])

  async function salvarConfig(evento: React.FormEvent) {
    evento.preventDefault()
    if (!config) return
    setSalvando(true)
    setErroConfig('')
    try {
      const atualizado = await apiPut<Configuracao>('/admin/campanha-recesso/configuracao', config)
      setConfig(atualizado)
      avisar('Configuração salva')
      setVersao((v) => v + 1)
    } catch (e) {
      setErroConfig(e instanceof Error ? e.message : 'Não foi possível salvar.')
    } finally {
      setSalvando(false)
    }
  }

  function abrirRegistro(aluna: Associada) {
    setRegistrando(aluna)
    setDataRegistro(dataHojeISO())
    setErroRegistro('')
  }

  async function enviarRegistro() {
    if (!registrando) return
    setEnviandoRegistro(true)
    setErroRegistro('')
    try {
      await apiPost(`/usuarios/${registrando.usuarioId}/desafio-recesso/checkins`, { data: dataRegistro })
      avisar(`Check-in registrado para ${registrando.nome}`)
      setRegistrando(null)
      setVersao((v) => v + 1)
    } catch (e) {
      setErroRegistro(e instanceof Error ? e.message : 'Não foi possível registrar o check-in.')
    } finally {
      setEnviandoRegistro(false)
    }
  }

  return (
    <div className={base.pagina}>
      <div className={base.cabecalho}>
        <h1 className={base.titulo}>Campanha Recesso — Meu lugar tá guardado</h1>
      </div>

      <div className={base.card} style={{ marginBottom: '1.5rem' }}>
        <h2 className={base.subtitulo}>
          <CalendarCheck size={18} style={{ verticalAlign: 'middle', marginRight: '0.4rem' }} />
          Configuração do desafio
        </h2>

        {!config ? (
          <p className={base.mensagem}>{erroConfig || 'Carregando...'}</p>
        ) : (
          <form onSubmit={salvarConfig}>
            <div className={styles.linhaCampos}>
              <div className={base.campo}>
                <label htmlFor="inicio">Início do desafio</label>
                <input
                  type="date"
                  id="inicio"
                  value={config.desafioInicio}
                  onChange={(e) => setConfig({ ...config, desafioInicio: e.target.value })}
                />
              </div>
              <div className={base.campo}>
                <label htmlFor="fim">Fim do desafio</label>
                <input
                  type="date"
                  id="fim"
                  value={config.desafioFim}
                  onChange={(e) => setConfig({ ...config, desafioFim: e.target.value })}
                />
              </div>
              <div className={base.campo}>
                <label htmlFor="minimo">Mínimo de check-ins para completar</label>
                <input
                  type="number"
                  id="minimo"
                  min={1}
                  value={config.desafioMinimoCheckins}
                  onChange={(e) => setConfig({ ...config, desafioMinimoCheckins: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className={base.campoCheckbox}>
              <input
                type="checkbox"
                id="abertoATodos"
                checked={config.desafioAbertoATodos}
                onChange={(e) => setConfig({ ...config, desafioAbertoATodos: e.target.checked })}
              />
              <label htmlFor="abertoATodos">Aberto a todas (desmarque para exigir contribuição em dia)</label>
            </div>

            <div className={base.campoCheckbox}>
              <input
                type="checkbox"
                id="retroativo"
                checked={config.desafioPermiteRetroativo}
                onChange={(e) => setConfig({ ...config, desafioPermiteRetroativo: e.target.checked })}
              />
              <label htmlFor="retroativo">Permitir marcar dias passados (cartela de papel)</label>
            </div>

            <div className={base.campo}>
              <label htmlFor="chavePix">Chave Pix</label>
              <input
                type="text"
                id="chavePix"
                value={config.chavePix ?? ''}
                onChange={(e) => setConfig({ ...config, chavePix: e.target.value })}
              />
            </div>

            <div className={base.campo}>
              <label htmlFor="pixCopiaCola">Pix copia e cola (opcional)</label>
              <input
                type="text"
                id="pixCopiaCola"
                value={config.pixCopiaCola ?? ''}
                onChange={(e) => setConfig({ ...config, pixCopiaCola: e.target.value })}
              />
            </div>

            {erroConfig && <p className={base.mensagemErro}>{erroConfig}</p>}

            <button type="submit" className={base.botao} disabled={salvando}>
              {salvando ? 'Salvando...' : 'Salvar configuração'}
            </button>
          </form>
        )}
      </div>

      <div className={base.card}>
        <h2 className={base.subtitulo}>
          <Sparkles size={18} style={{ verticalAlign: 'middle', marginRight: '0.4rem' }} />
          Quem completou o desafio
        </h2>

        <div className={base.filtros}>
          <div className={`${base.campo} ${base.campoBusca}`}>
            <label htmlFor="busca">Buscar por nome</label>
            <input type="text" id="busca" value={busca} onChange={(e) => setBusca(e.target.value)} />
          </div>
          <div className={base.campo}>
            <label htmlFor="filtro">Mostrar</label>
            <select id="filtro" value={filtro} onChange={(e) => setFiltro(e.target.value as Filtro)}>
              <option value="">Todas</option>
              <option value="completas">Completaram</option>
              <option value="elegiveis">Elegíveis à figurinha</option>
            </select>
          </div>
        </div>

        {erroLista && <p className={base.erro}>{erroLista}</p>}
        {!associadas && !erroLista && <p className={base.mensagem}>Carregando...</p>}
        {associadas && visiveis.length === 0 && <p className={base.mensagem}>Nenhuma associada neste filtro.</p>}

        {associadas && visiveis.length > 0 && (
          <ul className={base.lista}>
            {visiveis.map((a) => (
              <li key={a.usuarioId} className={base.item}>
                <div className={base.infoPagamento}>
                  <span className={styles.nome}>{a.nome}</span>
                  <span className={base.detalhe}>
                    {a.totalCheckins} check-in{a.totalCheckins === 1 ? '' : 's'}
                    {a.completou && ' · Completou 🎉'}
                  </span>
                </div>
                <div className={base.acoesItem}>
                  <button type="button" className={base.botaoRegistrarTexto} onClick={() => abrirRegistro(a)}>
                    Registrar check-in
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {registrando && (
        <ModalBase titulo={`Registrar check-in — ${registrando.nome}`} onFechar={() => setRegistrando(null)} sujo={false}>
          <div className={base.campo}>
            <label htmlFor="dataRegistro">Dia da cartela</label>
            <input
              type="date"
              id="dataRegistro"
              value={dataRegistro}
              max={dataHojeISO()}
              onChange={(e) => setDataRegistro(e.target.value)}
            />
          </div>
          {erroRegistro && <p className={base.erroModal}>{erroRegistro}</p>}
          <div className={base.acoesModal}>
            <button type="button" className={base.botaoCancelar} onClick={() => setRegistrando(null)}>
              Cancelar
            </button>
            <button type="button" className={base.botaoConfirmar} onClick={enviarRegistro} disabled={enviandoRegistro}>
              {enviandoRegistro ? 'Registrando...' : 'Registrar'}
            </button>
          </div>
        </ModalBase>
      )}

      {toast}
    </div>
  )
}
