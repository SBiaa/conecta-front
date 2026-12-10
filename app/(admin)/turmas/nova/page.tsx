'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { apiGet, apiPost } from '../../../lib/api'
import styles from './nova.module.css'

const turmaSchema = z.object({
  nome: z.string().min(1, 'Informe o nome'),
  projetoId: z.coerce.number({ message: 'Escolha um projeto' }),
  horario: z.string().min(1, 'Informe o horário'),
  local: z.string().optional(),
  professorId: z.string().optional(),
})

type TurmaFormInput = z.input<typeof turmaSchema>
type TurmaFormOutput = z.output<typeof turmaSchema>

type Projeto = {
  id: string
  nome: string
}

type Professor = {
  id: string
  nome: string
}

const DIAS_OPCOES = [
  { valor: 'SEGUNDA', label: 'Seg' },
  { valor: 'TERCA', label: 'Ter' },
  { valor: 'QUARTA', label: 'Qua' },
  { valor: 'QUINTA', label: 'Qui' },
  { valor: 'SEXTA', label: 'Sex' },
  { valor: 'SABADO', label: 'Sáb' },
  { valor: 'DOMINGO', label: 'Dom' },
]

export default function NovaTurmaPage() {
  const searchParams = useSearchParams()
  const projetoIdParam = searchParams.get('projetoId')

  const [projetos, setProjetos] = useState<Projeto[]>([])
  const [professores, setProfessores] = useState<Professor[]>([])
  const [diasSelecionados, setDiasSelecionados] = useState<string[]>([])
  const [erroDias, setErroDias] = useState('')
  const [sucesso, setSucesso] = useState(false)
  const [erro, setErro] = useState('')

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<TurmaFormInput, unknown, TurmaFormOutput>({
    resolver: zodResolver(turmaSchema),
  })

  useEffect(() => {
    apiGet<Projeto[]>('/projetos').then((lista) => {
      setProjetos(lista)
      if (projetoIdParam) {
        setValue('projetoId', Number(projetoIdParam))
      }
    })
    apiGet<Professor[]>('/usuarios?papel=PROFESSOR').then(setProfessores)
  }, [projetoIdParam, setValue])

  function alternarDia(dia: string) {
    setDiasSelecionados((atual) =>
      atual.includes(dia) ? atual.filter((item) => item !== dia) : [...atual, dia]
    )
  }

  async function onSubmit(dados: TurmaFormOutput) {
    setErro('')
    setSucesso(false)

    if (diasSelecionados.length === 0) {
      setErroDias('Selecione pelo menos um dia')
      return
    }

    setErroDias('')
    try {
      await apiPost('/turmas', {
        nome: dados.nome,
        projetoId: dados.projetoId,
        horario: dados.horario,
        local: dados.local,
        dias: diasSelecionados,
        professorId: dados.professorId || undefined,
      })
      setSucesso(true)
      reset()
      setDiasSelecionados([])
    } catch {
      setErro('Não foi possível criar a turma')
    }
  }

  return (
    <div className={styles.pagina}>
      <div className={styles.card}>
        <h1 className={styles.titulo}>Nova turma</h1>

        <form onSubmit={handleSubmit(onSubmit)}>
          <div className={styles.campo}>
            <label htmlFor="nome">Nome</label>
            <input type="text" id="nome" {...register('nome')} />
            {errors.nome && <span className={styles.erro}>{errors.nome.message}</span>}
          </div>

          <div className={styles.campo}>
            <label htmlFor="projetoId">Projeto</label>
            <select id="projetoId" {...register('projetoId')}>
              <option value="">Selecione...</option>
              {projetos.map((projeto) => (
                <option key={projeto.id} value={projeto.id}>
                  {projeto.nome}
                </option>
              ))}
            </select>
            {errors.projetoId && <span className={styles.erro}>{errors.projetoId.message}</span>}
          </div>

          <div className={styles.campo}>
            <label>Dias</label>
            <div className={styles.chips}>
              {DIAS_OPCOES.map((dia) => (
                <button
                  key={dia.valor}
                  type="button"
                  className={`${styles.chip} ${
                    diasSelecionados.includes(dia.valor) ? styles.chipSelecionado : ''
                  }`}
                  onClick={() => alternarDia(dia.valor)}
                >
                  {dia.label}
                </button>
              ))}
            </div>
            {erroDias && <span className={styles.erro}>{erroDias}</span>}
          </div>

          <div className={styles.campo}>
            <label htmlFor="local">Local (opcional)</label>
            <input type="text" id="local" placeholder="Piscina do clube" {...register('local')} />
          </div>

          <div className={styles.campo}>
            <label htmlFor="horario">Horário</label>
            <input type="time" id="horario" {...register('horario')} />
            {errors.horario && <span className={styles.erro}>{errors.horario.message}</span>}
          </div>

          <div className={styles.campo}>
            <label htmlFor="professorId">Professora responsável</label>
            <select id="professorId" {...register('professorId')}>
              <option value="">Sem professora definida</option>
              {professores.map((professor) => (
                <option key={professor.id} value={professor.id}>
                  {professor.nome}
                </option>
              ))}
            </select>
          </div>

          <button className={styles.botao} disabled={isSubmitting}>
            Cadastrar
          </button>
        </form>

        {sucesso && <p className={styles.sucesso}>Turma criada!</p>}
        {erro && <p className={styles.mensagemErro}>{erro}</p>}
      </div>
    </div>
  )
}