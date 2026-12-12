'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { MessageCircle } from 'lucide-react'
import { apiGet, apiPost } from '../../../lib/api'
import { formatarData, formatarMoeda, formatarMes } from '../../../lib/formato'
import { mensagemDeErro } from '../../../lib/admin-pagamentos'
import base from '../financeiro.module.css'
import styles from '../atrasados/atrasados.module.css'

type AVencer = {
  id: number
  tipo: 'MENSALIDADE' | 'INSCRICAO'
  valor: string
  vencimento: string
  mesReferencia: string
  lembreteEnviadoEm: string | null
  usuario: {
    id: string
    nome: string
    telefone: string | null
    responsavel: { nome: string; telefone: string | null } | null
  }
}

// Criança não tem telefone: a mensagem vai para quem é responsável.
function linkLembrete(p: AVencer) {
  const { usuario } = p
  const telefone = usuario.responsavel?.telefone ?? usuario.telefone
  const digitos = (telefone ?? '').replace(/\D/g, '')
  if (digitos.length < 10) return null
  const numero = digitos.startsWith('55') && digitos.length > 11 ? digitos : `55${digitos}`

  const nome = (usuario.responsavel?.nome ?? usuario.nome).split(' ')[0]
  const oQue = p.tipo === 'INSCRICAO' ? 'a taxa de inscrição' : `a mensalidade de ${formatarMes(p.mesReferencia)}`
  const deQuem = usuario.responsavel ? ` de ${usuario.nome.split(' ')[0]}` : ''
  const mensagem =
    `Olá, ${nome}! Passando para lembrar que ${oQue}${deQuem} (${formatarMoeda(p.valor)}) ` +
    `vence em ${formatarData(p.vencimento)}. Se já pagou, pode desconsiderar. Qualquer dúvida, é só chamar!`

  return `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`
}

export default function LembretesPage() {
  const [dias, setDias] = useState(5)
  const [itens, setItens] = useState<AVencer[] | null>(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    setItens(null)
    apiGet<AVencer[]>(`/pagamentos/a-vencer?dias=${dias}`)
      .then((dados) => {
        setItens(dados)
        setErro('')
      })
      .catch((e) => setErro(mensagemDeErro(e, 'Não foi possível carregar. Tente de novo.')))
  }, [dias])

  async function marcar(id: number) {
    try {
      const { lembreteEnviadoEm } = await apiPost<{ lembreteEnviadoEm: string }>(`/pagamentos/${id}/lembrete`, {})
      setItens((lista) => lista?.map((i) => (i.id === id ? { ...i, lembreteEnviadoEm } : i)) ?? null)
    } catch (e) {
      setErro(mensagemDeErro(e, 'A conversa abriu, mas não deu para marcar como lembrada.'))
    }
  }

  return (
    <div className={base.pagina}>
      <div className={base.cabecalho}>
        <h1 className={base.titulo}>Lembretes de vencimento</h1>
      </div>

      <p className={styles.explicacao}>
        Quem tem cobrança vencendo nos próximos dias. O botão abre o WhatsApp com a mensagem pronta; é
        só conferir e enviar.
      </p>

      <div className={`${base.card} ${base.cardDestaque}`}>
        <div className={styles.barra}>
          {[3, 5, 10].map((n) => (
            <button
              key={n}
              type="button"
              className={dias === n ? styles.botaoRegistrar : styles.botaoInativar}
              onClick={() => setDias(n)}
            >
              Próximos {n} dias
            </button>
          ))}
        </div>

        {erro && <p className={base.erro} role="alert">{erro}</p>}
        {!itens && !erro && <p className={base.mensagem}>Carregando...</p>}
        {itens?.length === 0 && <p className={base.mensagem}>Nenhuma cobrança vencendo nesse período.</p>}

        {itens && itens.length > 0 && (
          <ul className={base.lista}>
            {itens.map((p) => {
              const link = linkLembrete(p)
              return (
                <li key={p.id} className={`${base.item} ${styles.item}`}>
                  <div className={`${base.infoPagamento} ${styles.info}`}>
                    <Link href={`/associados/${p.usuario.id}`} className={styles.nome}>
                      {p.usuario.nome}
                    </Link>
                    <span className={base.detalhe}>
                      {formatarMoeda(p.valor)} · vence {formatarData(p.vencimento)}
                    </span>
                    {p.lembreteEnviadoEm && (
                      <span className={base.detalhe}>
                        Lembrete aberto em {new Date(p.lembreteEnviadoEm).toLocaleDateString('pt-BR')}
                      </span>
                    )}
                  </div>
                  <div className={styles.acoes}>
                    {link ? (
                      <a
                        href={link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={p.lembreteEnviadoEm ? styles.botaoInativar : styles.botaoRegistrar}
                        onClick={() => marcar(p.id)}
                      >
                        <MessageCircle size={14} aria-hidden="true" />{' '}
                        {p.lembreteEnviadoEm ? 'Lembrar de novo' : 'Lembrar'}
                      </a>
                    ) : (
                      <span className={base.detalhe}>Sem telefone no cadastro</span>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
