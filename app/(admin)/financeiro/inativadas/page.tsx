'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { apiGet, apiPost } from '../../../lib/api'
import { formatarMoeda, formatarData, formatarMes } from '../../../lib/formato'
import { mensagemDeErro } from '../../../lib/admin-pagamentos'
import ModalBase from '../../../components/ModalBase'
import { useToast } from '../../../components/Toast'
import base from '../financeiro.module.css'
import styles from '../atrasados/atrasados.module.css'

type Inativacao = {
  id: number
  criadaEm: string
  mensalidadesEmAtraso: number
  valorEmAtraso: string
  mesesEmAtraso: string[]
  revisadaEm: string | null
  resultado: 'REATIVADA' | 'MANTIDA_INATIVA' | null
  cobrancasRestauradas: number | null
  matriculaId: number
  matriculaAtiva: boolean
  usuario: { id: string; nome: string }
  turmas: { nome: string; projeto: { nome: string } }[]
}

type Aba = 'aguardando' | 'revisadas'

function plural(n: number, singular: string, pluralForma: string) {
  return `${n} ${n === 1 ? singular : pluralForma}`
}

export default function InativadasPage() {
  const { avisar, toast } = useToast()
  const [itens, setItens] = useState<Inativacao[]>([])
  const [aba, setAba] = useState<Aba>('aguardando')
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [versao, setVersao] = useState(0)
  const [reativando, setReativando] = useState<Inativacao | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [erroAcao, setErroAcao] = useState('')

  useEffect(() => {
    apiGet<Inativacao[]>('/inativacoes')
      .then((dados) => {
        setItens(dados)
        setErro('')
      })
      .catch((e) => setErro(mensagemDeErro(e, 'Não foi possível carregar as inativações. Tente de novo.')))
      .finally(() => setCarregando(false))
  }, [versao])

  const visiveis = itens.filter((i) => (aba === 'aguardando' ? !i.revisadaEm : !!i.revisadaEm))
  const aguardando = itens.filter((i) => !i.revisadaEm).length

  async function reativar(restaurarCobrancas: boolean) {
    if (!reativando) return
    setEnviando(true)
    setErroAcao('')
    try {
      const r = await apiPost<{ cobrancasRestauradas: number }>(
        `/inativacoes/${reativando.id}/reativar`,
        { restaurarCobrancas }
      )
      avisar(
        restaurarCobrancas
          ? `${reativando.usuario.nome} reativada · ${plural(r.cobrancasRestauradas, 'cobrança voltou', 'cobranças voltaram')} para pendente`
          : `${reativando.usuario.nome} reativada`
      )
      setReativando(null)
      setVersao((v) => v + 1)
    } catch (e) {
      setErroAcao(mensagemDeErro(e, 'Não foi possível reativar. Tente de novo.'))
    } finally {
      setEnviando(false)
    }
  }

  async function manter(item: Inativacao) {
    try {
      await apiPost(`/inativacoes/${item.id}/manter`, {})
      avisar('Inativação confirmada')
      setVersao((v) => v + 1)
    } catch (e) {
      setErro(mensagemDeErro(e, 'Não foi possível confirmar. Tente de novo.'))
    }
  }

  return (
    <div className={base.pagina}>
      <div className={base.cabecalho}>
        <h1 className={base.titulo}>Inativadas por atraso</h1>
      </div>

      <p className={styles.explicacao}>
        Matrículas que o sistema inativou sozinho por atraso de mensalidades. Confira cada uma: se a
        aluna na verdade pagou e só faltou lançar, use <strong>Reativar</strong>. Se a inativação
        estava certa, use <strong>Confirmar</strong> para tirar da fila.
      </p>

      <div className={`${base.card} ${base.cardDestaque}`}>
        <div className={styles.barra}>
          <button
            type="button"
            className={aba === 'aguardando' ? styles.botaoRegistrar : styles.botaoInativar}
            onClick={() => setAba('aguardando')}
          >
            Para conferir ({aguardando})
          </button>
          <button
            type="button"
            className={aba === 'revisadas' ? styles.botaoRegistrar : styles.botaoInativar}
            onClick={() => setAba('revisadas')}
          >
            Já conferidas
          </button>
        </div>

        {carregando && <p className={base.mensagem}>Carregando...</p>}
        {!carregando && erro && <p className={base.erro}>{erro}</p>}
        {!carregando && !erro && visiveis.length === 0 && (
          <p className={base.mensagem}>
            {aba === 'aguardando' ? 'Nenhuma inativação para conferir.' : 'Nada conferido ainda.'}
          </p>
        )}

        {!carregando && !erro && visiveis.length > 0 && (
          <ul className={base.lista}>
            {visiveis.map((item) => (
              <li key={item.id} className={`${base.item} ${styles.item}`}>
                <div className={`${base.infoPagamento} ${styles.info}`}>
                  <Link href={`/associados/${item.usuario.id}`} className={styles.nome}>
                    {item.usuario.nome}
                  </Link>
                  <span className={base.detalhe}>
                    {item.turmas.map((t) => `${t.projeto.nome} · ${t.nome}`).join(', ') || 'Sem turma'}
                  </span>
                  <span className={base.vencimentoAtrasado}>
                    Inativada em {formatarData(item.criadaEm)} ·{' '}
                    {plural(item.mensalidadesEmAtraso, 'mensalidade', 'mensalidades')} ·{' '}
                    {formatarMoeda(item.valorEmAtraso)}
                  </span>
                  <span className={base.detalhe}>
                    Meses: {item.mesesEmAtraso.map(formatarMes).join(', ')}
                  </span>
                  {item.revisadaEm && (
                    <span className={base.detalhe}>
                      {item.resultado === 'REATIVADA'
                        ? `Reativada em ${formatarData(item.revisadaEm)}` +
                          (item.cobrancasRestauradas
                            ? ` · ${plural(item.cobrancasRestauradas, 'cobrança restaurada', 'cobranças restauradas')}`
                            : '')
                        : `Confirmada em ${formatarData(item.revisadaEm)}`}
                    </span>
                  )}
                </div>
                {!item.revisadaEm && (
                  <div className={styles.acoes}>
                    <button
                      type="button"
                      className={styles.botaoRegistrar}
                      onClick={() => {
                        setErroAcao('')
                        setReativando(item)
                      }}
                      disabled={item.matriculaAtiva}
                      title={item.matriculaAtiva ? 'Esta matrícula já está ativa' : undefined}
                    >
                      Reativar
                    </button>
                    <button type="button" className={styles.botaoInativar} onClick={() => manter(item)}>
                      Confirmar
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {reativando && (
        <ModalBase
          titulo={`Reativar — ${reativando.usuario.nome}`}
          onFechar={() => setReativando(null)}
          sujo={false}
        >
          <p className={styles.explicacaoModal}>
            A matrícula volta a ser ativa e entra de novo nas chamadas. As{' '}
            {plural(reativando.mensalidadesEmAtraso, 'mensalidade', 'mensalidades')} que foram canceladas
            ({formatarMoeda(reativando.valorEmAtraso)}) podem voltar para pendente, e você dá baixa pela
            tela de cobranças.
          </p>
          {erroAcao && <p className={base.mensagemErro} role="alert">{erroAcao}</p>}
          <div className={styles.acoes}>
            <button type="button" className={styles.botaoRegistrar} disabled={enviando} onClick={() => reativar(true)}>
              {enviando ? 'Reativando...' : 'Reativar e restaurar cobranças'}
            </button>
            <button type="button" className={styles.botaoInativar} disabled={enviando} onClick={() => reativar(false)}>
              Reativar sem restaurar
            </button>
          </div>
        </ModalBase>
      )}
      {toast}
    </div>
  )
}
