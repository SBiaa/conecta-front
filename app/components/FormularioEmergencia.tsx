'use client'

import { useState } from 'react'
import { apiPatch } from '../lib/api'
import type { Emergencia } from '../lib/comunidade'
import styles from './comunidade.module.css'

const paraCampos = (d: Emergencia) => ({
  contatoEmergenciaNome: d.contatoEmergenciaNome ?? '',
  contatoEmergenciaTelefone: d.contatoEmergenciaTelefone ?? '',
  contatoEmergenciaParentesco: d.contatoEmergenciaParentesco ?? '',
  qualMedicamento: d.tomaMedicamento ? d.qualMedicamento ?? '' : '',
  alergias: d.alergias ?? '',
  observacoesSaude: d.observacoesSaude ?? '',
})

const ROTULOS: [keyof ReturnType<typeof paraCampos>, string, string][] = [
  ['contatoEmergenciaNome', 'Quem avisar', 'Nome'],
  ['contatoEmergenciaTelefone', 'Telefone dessa pessoa', '(11) 99999-9999'],
  ['contatoEmergenciaParentesco', 'O que ela é sua', 'Filha, marido, vizinha...'],
  ['qualMedicamento', 'Remédios que você toma', 'Deixe em branco se não toma'],
  ['alergias', 'Alergias', 'Deixe em branco se não tem'],
  ['observacoesSaude', 'Algo mais que a professora deve saber', ''],
]

/** A associada mantém o próprio contato de emergência. */
export default function FormularioEmergencia({ inicial }: { inicial: Emergencia }) {
  const [campos, setCampos] = useState(() => paraCampos(inicial))
  const [enviando, setEnviando] = useState(false)
  const [salvo, setSalvo] = useState(false)
  const [erro, setErro] = useState('')

  async function salvar(evento: React.FormEvent) {
    evento.preventDefault()
    setEnviando(true)
    setErro('')
    try {
      const { qualMedicamento, ...resto } = campos
      const remedio = qualMedicamento.trim()
      await apiPatch('/me/emergencia', {
        ...resto,
        // Em branco e sem nada antes: não mexe no que está no cadastro.
        ...(remedio
          ? { tomaMedicamento: true, qualMedicamento: remedio }
          : inicial.tomaMedicamento
            ? { tomaMedicamento: false }
            : {}),
      })
      setSalvo(true)
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível salvar.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <section className={styles.bloco} style={{ maxWidth: 540, marginTop: '1.5rem' }}>
      <h2 className={styles.titulo}>Em caso de emergência</h2>
      <form className={`${styles.cartao} ${styles.form}`} onSubmit={salvar}>
        <p className={styles.texto}>
          Só você, a professora da sua turma e a coordenação veem estas informações.
        </p>
        {ROTULOS.map(([chave, rotulo, exemplo]) => (
          <div key={chave} className={styles.campo}>
            <label htmlFor={chave}>{rotulo}</label>
            <input
              id={chave}
              type={chave === 'contatoEmergenciaTelefone' ? 'tel' : 'text'}
              placeholder={exemplo}
              maxLength={300}
              value={campos[chave]}
              onChange={(e) => {
                setCampos({ ...campos, [chave]: e.target.value })
                setSalvo(false)
              }}
            />
          </div>
        ))}
        {erro && <p className={styles.erro} role="alert">{erro}</p>}
        <button type="submit" className={styles.botao} disabled={enviando}>
          {enviando ? 'Salvando...' : salvo ? 'Salvo ✓' : 'Salvar'}
        </button>
      </form>
    </section>
  )
}
