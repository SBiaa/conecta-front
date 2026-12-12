'use client'

import { useState } from 'react'
import { apiPatch } from '../lib/api'
import styles from './comunidade.module.css'

export type DadosContato = {
  email: string | null
  telefone: string | null
  cep: string | null
  logradouro: string | null
  numero: string | null
  complemento: string | null
  bairro: string | null
  cidade: string | null
  uf: string | null
}

type Chave = keyof DadosContato

// [campo, rótulo, tipo do teclado, exemplo, tamanho máximo]
const CAMPOS: [Chave, string, string, string, number][] = [
  ['telefone', 'Celular (com DDD)', 'tel', '(11) 99999-9999', 20],
  ['email', 'E-mail', 'email', 'nome@exemplo.com', 120],
  ['cep', 'CEP', 'text', '00000-000', 9],
  ['logradouro', 'Rua', 'text', '', 120],
  ['numero', 'Número', 'text', '', 20],
  ['complemento', 'Complemento', 'text', 'Apto, bloco...', 60],
  ['bairro', 'Bairro', 'text', '', 60],
  ['cidade', 'Cidade', 'text', '', 60],
  ['uf', 'Estado', 'text', 'SP', 2],
]

const paraCampos = (d: DadosContato) =>
  Object.fromEntries(CAMPOS.map(([chave]) => [chave, d[chave] ?? ''])) as Record<Chave, string>

/**
 * A pessoa mantém o próprio contato e endereço. Nome, CPF, RG e data de
 * nascimento só a coordenação altera: identificam a pessoa nos registros.
 */
export default function FormularioDados({
  inicial,
  aoSalvar,
}: {
  inicial: DadosContato
  aoSalvar: (dados: DadosContato) => void
}) {
  const [aberto, setAberto] = useState(false)
  const [campos, setCampos] = useState(() => paraCampos(inicial))
  const [enviando, setEnviando] = useState(false)
  const [salvo, setSalvo] = useState(false)
  const [erro, setErro] = useState('')

  function abrir() {
    setCampos(paraCampos(inicial))
    setErro('')
    setSalvo(false)
    setAberto(true)
  }

  async function salvar(evento: React.FormEvent) {
    evento.preventDefault()
    setEnviando(true)
    setErro('')
    try {
      const novos = await apiPatch<DadosContato>('/me/dados', campos)
      aoSalvar(novos)
      setSalvo(true)
      setAberto(false)
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível salvar.')
    } finally {
      setEnviando(false)
    }
  }

  if (!aberto) {
    return (
      <div className={styles.acoes}>
        <button type="button" className={styles.botaoContorno} onClick={abrir}>
          Editar meus dados
        </button>
        {salvo && (
          <span className={styles.texto} role="status">
            Dados salvos ✓
          </span>
        )}
      </div>
    )
  }

  return (
    <section className={styles.bloco} style={{ maxWidth: 540, marginTop: '1rem' }}>
      <h2 className={styles.titulo}>Meus dados</h2>
      <form className={`${styles.cartao} ${styles.form}`} onSubmit={salvar}>
        <p className={styles.texto}>
          Nome, CPF, RG e data de nascimento só a coordenação altera. Se algum estiver errado, fale
          com ela.
        </p>
        {CAMPOS.map(([chave, rotulo, tipo, exemplo, max]) => (
          <div key={chave} className={styles.campo}>
            <label htmlFor={`dados-${chave}`}>{rotulo}</label>
            <input
              id={`dados-${chave}`}
              type={tipo}
              inputMode={chave === 'cep' ? 'numeric' : undefined}
              autoCapitalize={chave === 'uf' ? 'characters' : undefined}
              placeholder={exemplo}
              maxLength={max}
              value={campos[chave]}
              onChange={(e) => setCampos({ ...campos, [chave]: e.target.value })}
            />
          </div>
        ))}
        {erro && (
          <p className={styles.erro} role="alert">
            {erro}
          </p>
        )}
        <div className={styles.acoes}>
          <button type="submit" className={styles.botao} disabled={enviando}>
            {enviando ? 'Salvando...' : 'Salvar'}
          </button>
          <button type="button" className={styles.botaoContorno} onClick={() => setAberto(false)}>
            Cancelar
          </button>
        </div>
      </form>
    </section>
  )
}
