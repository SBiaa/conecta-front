'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useSearchParams, useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ApiError, apiGet, apiPatch, apiPost } from '../../../lib/api'
import { montarMensagemAcesso, montarLinkWhatsapp, type AcessoGerado } from '../../../lib/acesso'
import SeletorTurmasSemana, {
  chaveDiaSelecao,
  agruparSelecoesPorTurma,
} from '../../../components/SeletorTurmasSemana'
import BlocoInscricao, {
  INSCRICAO_INICIAL,
  inscricaoParaPayload,
  type EstadoInscricao,
} from '../../../components/BlocoInscricao'
import { buscarValoresDoProjeto, rotuloPlano, type PlanoValor } from '../../../lib/valores'
import styles from './nova.module.css'

const matriculaSchema = z.object({
  telefone: z.string().optional(),
  rg: z.string().optional(),
  dataNascimento: z.string().optional(),
  tomaMedicamento: z.boolean().optional(),
  qualMedicamento: z.string().optional(),
  cep: z.string().optional(),
  logradouro: z.string().optional(),
  numero: z.string().optional(),
  complemento: z.string().optional(),
  bairro: z.string().optional(),
  cidade: z.string().optional(),
  uf: z.string().optional(),
  projetoId: z.coerce.number({ message: 'Escolha um projeto' }),
  frequenciaSemanal: z.coerce.number().int().min(1, { message: 'Escolha um plano' }),
  diaSelecoes: z.array(z.string()).min(1, { message: 'Escolha os dias que a aluna vai frequentar' }),
  exameMedico: z.enum(['APTO', 'NAO_APTO', 'AGUARDANDO'], {
    message: 'Escolha o exame médico',
  }),
})

type MatriculaFormInput = z.input<typeof matriculaSchema>
type MatriculaFormOutput = z.output<typeof matriculaSchema>

type AssociadaResumo = {
  id: string
  nome: string
  cpf: string | null
  responsavel: { id: string; nome: string } | null
}

type AssociadaCompleta = {
  id: string
  nome: string
  cpf: string | null
  responsavel: { id: string; nome: string; telefone: string | null } | null
  telefone: string | null
  rg: string | null
  dataNascimento: string | null
  tomaMedicamento: boolean
  qualMedicamento: string | null
  cep: string | null
  logradouro: string | null
  numero: string | null
  complemento: string | null
  bairro: string | null
  cidade: string | null
  uf: string | null
  // Usado só pra saber se é a primeira matrícula (e portanto o primeiro acesso).
  matriculas?: { id: string }[]
}

type Projeto = {
  id: string
  nome: string
}

type Turma = {
  id: string
  nome: string
  horario: string | null
  dias: string[]
}

type RespostaViaCep = {
  erro?: boolean
  logradouro?: string
  bairro?: string
  localidade?: string
  uf?: string
}

const VALORES_PADRAO: MatriculaFormInput = {
  telefone: '',
  rg: '',
  dataNascimento: '',
  tomaMedicamento: false,
  qualMedicamento: '',
  cep: '',
  logradouro: '',
  numero: '',
  complemento: '',
  bairro: '',
  cidade: '',
  uf: '',
  projetoId: '' as unknown as number,
  frequenciaSemanal: '' as unknown as number,
  diaSelecoes: [],
  exameMedico: 'AGUARDANDO',
}

function dadosAssociadaParaFormulario(dados: AssociadaCompleta): MatriculaFormInput {
  return {
    ...VALORES_PADRAO,
    telefone: dados.telefone ?? '',
    rg: dados.rg ?? '',
    dataNascimento: dados.dataNascimento ? dados.dataNascimento.slice(0, 10) : '',
    tomaMedicamento: dados.tomaMedicamento,
    qualMedicamento: dados.qualMedicamento ?? '',
    cep: dados.cep ?? '',
    logradouro: dados.logradouro ?? '',
    numero: dados.numero ?? '',
    complemento: dados.complemento ?? '',
    bairro: dados.bairro ?? '',
    cidade: dados.cidade ?? '',
    uf: dados.uf ?? '',
  }
}

export default function NovaMatriculaPage() {
  const searchParams = useSearchParams()
  const associadoIdParam = searchParams.get('associadoId')
  const turmaIdParam = searchParams.get('turmaId')
  // Vindo direto do cadastro: a senha acabou de ser mostrada lá. Gerar outra
  // aqui invalidaria a mensagem que a coordenação já pode ter enviado.
  const acessoEnviadoNoCadastro = searchParams.get('acessoEnviado') === '1'
  const router = useRouter()

  // When turmaId param is given, we find the project, set projetoId, then need to
  // set turmaId AFTER the projetoId effect loads turmas. This ref stores the
  // pending turmaId so the projetoId effect can apply it instead of clearing.
  const pendingTurmaIdRef = useRef<number | null>(null)

  const [buscaTexto, setBuscaTexto] = useState('')
  const [resultadosBusca, setResultadosBusca] = useState<AssociadaResumo[]>([])
  const [buscando, setBuscando] = useState(false)
  const [associadaSelecionada, setAssociadaSelecionada] = useState<AssociadaCompleta | null>(
    null
  )
  const [erroAssociada, setErroAssociada] = useState('')
  const [cepNaoEncontrado, setCepNaoEncontrado] = useState(false)

  const [projetos, setProjetos] = useState<Projeto[]>([])
  const [turmas, setTurmas] = useState<Turma[]>([])

  const [sucesso, setSucesso] = useState(false)
  const [erro, setErro] = useState('')
  const [acesso, setAcesso] = useState<AcessoGerado | null>(null)
  const [copiado, setCopiado] = useState(false)
  const [erroAcesso, setErroAcesso] = useState('')
  const [gerandoAcesso, setGerandoAcesso] = useState(false)
  const [telefoneInformado, setTelefoneInformado] = useState<string | null>(null)
  const [jaTinhaAcesso, setJaTinhaAcesso] = useState(false)
  const [inscricao, setInscricao] = useState<EstadoInscricao>(INSCRICAO_INICIAL)
  // Planos do projeto escolhido (cada projeto tem os seus — Financeiro > Valores).
  const [planos, setPlanos] = useState<PlanoValor[]>([])

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    getValues,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<MatriculaFormInput, unknown, MatriculaFormOutput>({
    resolver: zodResolver(matriculaSchema),
    defaultValues: VALORES_PADRAO,
  })

  const tomaMedicamento = watch('tomaMedicamento')
  const projetoId = watch('projetoId')
  const temProjeto = Boolean(projetoId)
  const frequenciaSemanal = watch('frequenciaSemanal')
  const frequenciaSemanalNum = frequenciaSemanal ? Number(frequenciaSemanal) : 0
  const diaSelecoes = watch('diaSelecoes') ?? []
  const registroCep = register('cep')

  const totalDiasSelecionados = diaSelecoes.length

  useEffect(() => {
    apiGet<Projeto[]>('/projetos').then(setProjetos)
  }, [])

  // Pre-fill associada when ?associadoId= is given
  useEffect(() => {
    if (!associadoIdParam) return

    apiGet<AssociadaCompleta>(`/usuarios/${associadoIdParam}`)
      .then((dados) => {
        setAssociadaSelecionada(dados)
        setBuscaTexto(dados.nome)
        reset(dadosAssociadaParaFormulario(dados))
      })
      .catch(() => setErroAssociada('Não foi possível carregar a associada'))
  }, [associadoIdParam, reset])

  // Debounced search for associada
  useEffect(() => {
    if (associadaSelecionada) return

    if (buscaTexto.trim() === '') {
      setResultadosBusca([])
      return
    }

    const timeout = setTimeout(() => {
      setBuscando(true)
      apiGet<AssociadaResumo[]>(
        `/usuarios?papel=ASSOCIADO&busca=${encodeURIComponent(buscaTexto)}`
      )
        .then(setResultadosBusca)
        .finally(() => setBuscando(false))
    }, 400)

    return () => clearTimeout(timeout)
  }, [buscaTexto, associadaSelecionada])

  // Load turmas when projetoId changes.
  // If pendingTurmaIdRef has a value (set by the ?turmaId= preselect effect),
  // apply it instead of clearing turmaId.
  useEffect(() => {
    if (!projetoId) {
      setTurmas([])
      setPlanos([])
      return
    }

    Promise.all([
      apiGet<Turma[]>(`/turmas?projetoId=${projetoId}`),
      buscarValoresDoProjeto(Number(projetoId)),
    ]).then(([data, valores]) => {
      setTurmas(data)
      setPlanos(valores.planos)
      const temPlano = (aulas: number) => valores.planos.some((plano) => plano.aulasPorSemana === aulas)
      // O plano escolhido antes pode não existir no projeto novo.
      if (!temPlano(Number(getValues('frequenciaSemanal')))) {
        setValue('frequenciaSemanal', '' as unknown as number)
      }
      if (pendingTurmaIdRef.current !== null) {
        const turmaPreSelecionada = data.find((t) => Number(t.id) === pendingTurmaIdRef.current)
        setValue(
          'diaSelecoes',
          turmaPreSelecionada
            ? turmaPreSelecionada.dias.map((dia) => chaveDiaSelecao(turmaPreSelecionada.id, dia))
            : []
        )
        if (turmaPreSelecionada && temPlano(turmaPreSelecionada.dias.length)) {
          setValue('frequenciaSemanal', turmaPreSelecionada.dias.length)
        }
        pendingTurmaIdRef.current = null
      } else {
        setValue('diaSelecoes', [])
      }
    })
  }, [projetoId, setValue, getValues])

  // Pre-select project + turma when ?turmaId= is given.
  // Searches projects sequentially until the turma is found.
  useEffect(() => {
    if (!turmaIdParam || projetos.length === 0) return

    const turmaId = Number(turmaIdParam)

    ;(async () => {
      for (const projeto of projetos) {
        const turmasDP = await apiGet<Turma[]>(`/turmas?projetoId=${projeto.id}`)
        if (turmasDP.some((t) => Number(t.id) === turmaId)) {
          pendingTurmaIdRef.current = turmaId
          setValue('projetoId', Number(projeto.id))
          break
        }
      }
    })()
  }, [turmaIdParam, projetos, setValue])

  async function selecionarAssociada(resumo: AssociadaResumo) {
    setErroAssociada('')
    const dadosCompletos = await apiGet<AssociadaCompleta>(`/usuarios/${resumo.id}`)
    setAssociadaSelecionada(dadosCompletos)
    setBuscaTexto(dadosCompletos.nome)
    setResultadosBusca([])
    setCepNaoEncontrado(false)

    reset(dadosAssociadaParaFormulario(dadosCompletos))
  }

  function alternarDia(chave: string) {
    const atual = getValues('diaSelecoes') ?? []
    setValue(
      'diaSelecoes',
      atual.includes(chave) ? atual.filter((item) => item !== chave) : [...atual, chave],
      { shouldValidate: true }
    )
  }

  function trocarAssociada() {
    setAssociadaSelecionada(null)
    setBuscaTexto('')
    setResultadosBusca([])
    setTurmas([])
    setCepNaoEncontrado(false)
    reset(VALORES_PADRAO)
  }

  async function buscarCep() {
    const cepLimpo = (getValues('cep') ?? '').replace(/\D/g, '')

    if (cepLimpo.length !== 8) {
      return
    }

    setCepNaoEncontrado(false)

    try {
      const resposta = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`)
      const dados: RespostaViaCep = await resposta.json()

      if (dados.erro) {
        setCepNaoEncontrado(true)
        return
      }

      setValue('logradouro', dados.logradouro ?? '')
      setValue('bairro', dados.bairro ?? '')
      setValue('cidade', dados.localidade ?? '')
      setValue('uf', dados.uf ?? '')
    } catch {
      setCepNaoEncontrado(true)
    }
  }

  async function onSubmit(dados: MatriculaFormOutput) {
    setErro('')
    setSucesso(false)
    setAcesso(null)
    setErroAcesso('')

    if (!associadaSelecionada) {
      setErroAssociada('Selecione uma associada')
      return
    }

    if (dados.diaSelecoes.length !== dados.frequenciaSemanal) {
      setErro(
        `A quantidade de dias escolhidos (${dados.diaSelecoes.length}) precisa bater com o plano (${dados.frequenciaSemanal} aulas)`
      )
      return
    }

    setErroAssociada('')

    // Dependente (criança) não tem login — quem acessa é o responsável.
    // Quem já tem matrícula já recebeu o acesso antes: não mexemos na senha
    // dela sem ninguém pedir (isso deixaria a senha antiga inválida).
    const primeiraMatricula =
      (associadaSelecionada.matriculas?.length ?? 1) === 0 &&
      !(acessoEnviadoNoCadastro && associadaSelecionada.id === associadoIdParam)

    try {
      await apiPatch(`/usuarios/${associadaSelecionada.id}`, {
        telefone: dados.telefone,
        rg: dados.rg,
        dataNascimento: dados.dataNascimento,
        tomaMedicamento: dados.tomaMedicamento,
        qualMedicamento: dados.tomaMedicamento ? dados.qualMedicamento : undefined,
        cep: dados.cep,
        logradouro: dados.logradouro,
        numero: dados.numero,
        complemento: dados.complemento,
        bairro: dados.bairro,
        cidade: dados.cidade,
        uf: dados.uf,
      })
    } catch (e) {
      setErro(
        `Não foi possível salvar os dados da aluna, então a matrícula não foi criada. ${
          e instanceof ApiError && e.status < 500 ? e.message : 'Confira os dados e tente de novo.'
        }`
      )
      return
    }

    try {
      await apiPost('/matriculas', {
        usuarioId: associadaSelecionada.id,
        turmas: agruparSelecoesPorTurma(dados.diaSelecoes),
        frequenciaSemanal: dados.frequenciaSemanal,
        exameMedico: dados.exameMedico,
        inscricao: inscricaoParaPayload(inscricao),
      })
    } catch (e) {
      setErro(
        `Os dados da aluna foram salvos, mas a matrícula não foi criada. ${
          e instanceof ApiError && e.status < 500 ? e.message : 'Confira turmas e plano e tente de novo.'
        }`
      )
      return
    }

    setSucesso(true)
    setTelefoneInformado(dados.telefone || associadaSelecionada.telefone)
    if (associadaSelecionada.responsavel) return

    if (primeiraMatricula) {
      await gerarAcesso(dados.telefone || associadaSelecionada.telefone)
    } else {
      setJaTinhaAcesso(true)
    }
  }

  // Não há como recuperar a senha atual (fica só o hash), então gerar o acesso
  // cria uma senha nova de verdade — por isso só roda sozinho na primeira vez.
  async function gerarAcesso(telefone: string | null) {
    if (!associadaSelecionada) return
    setErroAcesso('')
    setGerandoAcesso(true)
    try {
      const respostaSenha = await apiPatch<{ senha: string }>(
        `/usuarios/${associadaSelecionada.id}/senha`,
        {}
      )
      setAcesso({
        nome: associadaSelecionada.nome,
        cpf: associadaSelecionada.cpf ?? '',
        senha: respostaSenha.senha,
        telefone,
      })
      setJaTinhaAcesso(false)
    } catch {
      setErroAcesso('Matrícula feita, mas não foi possível gerar a senha de acesso')
    } finally {
      setGerandoAcesso(false)
    }
  }

  function copiarMensagem() {
    if (!acesso) return
    navigator.clipboard.writeText(
      montarMensagemAcesso(acesso, `Olá, ${acesso.nome}! Sua matrícula na Conecta foi confirmada.`)
    )
    setCopiado(true)
  }

  function irParaPerfil() {
    if (associadaSelecionada) {
      router.push(`/associados/${associadaSelecionada.id}`)
    }
  }

  return (
    <div className={styles.pagina}>
      <div className={styles.card}>
        <h1 className={styles.titulo}>Nova matrícula</h1>

        {!associadaSelecionada && (
          <div className={styles.campo}>
            <label htmlFor="busca">Buscar associada</label>
            <input
              type="text"
              id="busca"
              placeholder="Digite o nome..."
              value={buscaTexto}
              onChange={(evento) => setBuscaTexto(evento.target.value)}
            />
            {buscando && <span className={styles.erro}>Buscando...</span>}
            {erroAssociada && <span className={styles.erro}>{erroAssociada}</span>}

            {!buscando && buscaTexto.trim() !== '' && resultadosBusca.length === 0 && (
              <p className={styles.semResultado}>
                Nenhuma associada encontrada.{' '}
                <Link href="/associados/novo" className={styles.linkCadastrar}>
                  Não encontrou? Cadastrar
                </Link>
              </p>
            )}

            {resultadosBusca.length > 0 && (
              <ul className={styles.resultados}>
                {resultadosBusca.map((resumo) => (
                  <li key={resumo.id}>
                    <button
                      type="button"
                      className={styles.resultadoItem}
                      onClick={() => selecionarAssociada(resumo)}
                    >
                      <span className={styles.resultadoNome}>{resumo.nome}</span>
                      <span className={styles.resultadoCpf}>
                        {resumo.responsavel ? `Dependente de ${resumo.responsavel.nome}` : resumo.cpf}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {associadaSelecionada && !acesso && !sucesso && (
          <>
            <div className={styles.associadaSelecionada}>
              <span className={styles.associadaNome}>{associadaSelecionada.nome}</span>
              <button type="button" className={styles.botaoTrocar} onClick={trocarAssociada}>
                Trocar
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)}>
              <h2 className={styles.subtitulo}>Dados da aluna</h2>

              <div className={styles.campo}>
                <label htmlFor="telefone">Telefone</label>
                <input type="text" id="telefone" {...register('telefone')} />
              </div>

              <div className={styles.campo}>
                <label htmlFor="rg">RG</label>
                <input type="text" id="rg" {...register('rg')} />
              </div>

              <div className={styles.campo}>
                <label htmlFor="dataNascimento">Data de nascimento</label>
                <input type="date" id="dataNascimento" {...register('dataNascimento')} />
              </div>

              <div className={styles.campoCheckbox}>
                <input
                  type="checkbox"
                  id="tomaMedicamento"
                  {...register('tomaMedicamento')}
                />
                <label htmlFor="tomaMedicamento">Toma medicamento</label>
              </div>

              {tomaMedicamento && (
                <div className={styles.campo}>
                  <label htmlFor="qualMedicamento">Qual medicamento</label>
                  <input type="text" id="qualMedicamento" {...register('qualMedicamento')} />
                </div>
              )}

              <h2 className={styles.subtitulo}>Endereço</h2>

              <div className={styles.campo}>
                <label htmlFor="cep">CEP</label>
                <input
                  type="text"
                  id="cep"
                  {...registroCep}
                  onBlur={(evento) => {
                    registroCep.onBlur(evento)
                    buscarCep()
                  }}
                />
                {cepNaoEncontrado && <span className={styles.aviso}>CEP não encontrado</span>}
              </div>

              <div className={styles.campo}>
                <label htmlFor="logradouro">Logradouro</label>
                <input type="text" id="logradouro" {...register('logradouro')} />
              </div>

              <div className={styles.linha}>
                <div className={styles.campo}>
                  <label htmlFor="numero">Número</label>
                  <input type="text" id="numero" {...register('numero')} />
                </div>

                <div className={styles.campo}>
                  <label htmlFor="complemento">Complemento</label>
                  <input type="text" id="complemento" {...register('complemento')} />
                </div>
              </div>

              <div className={styles.campo}>
                <label htmlFor="bairro">Bairro</label>
                <input type="text" id="bairro" {...register('bairro')} />
              </div>

              <div className={styles.linha}>
                <div className={styles.campo}>
                  <label htmlFor="cidade">Cidade</label>
                  <input type="text" id="cidade" {...register('cidade')} />
                </div>

                <div className={styles.campo}>
                  <label htmlFor="uf">UF</label>
                  <input type="text" id="uf" {...register('uf')} />
                </div>
              </div>

              <h2 className={styles.subtitulo}>Matrícula</h2>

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
                {errors.projetoId && (
                  <span className={styles.erro}>{errors.projetoId.message}</span>
                )}
              </div>

              <div className={styles.campo}>
                <label htmlFor="frequenciaSemanal">Plano</label>
                <select id="frequenciaSemanal" {...register('frequenciaSemanal')}>
                  <option value="">Selecione...</option>
                  {planos.map((plano) => (
                    <option key={plano.aulasPorSemana} value={plano.aulasPorSemana}>
                      {rotuloPlano(plano.aulasPorSemana)} — R$ {plano.valorMensal}
                    </option>
                  ))}
                </select>
                {temProjeto && planos.length === 0 && (
                  <span className={styles.aviso}>
                    Este projeto ainda não tem planos. Cadastre em Financeiro &gt; Valores.
                  </span>
                )}
                {errors.frequenciaSemanal && (
                  <span className={styles.erro}>{errors.frequenciaSemanal.message}</span>
                )}
              </div>

              <div className={styles.campo}>
                <label>Turmas</label>
                {!temProjeto && <span className={styles.mensagem}>Escolha um projeto primeiro</span>}
                {temProjeto && turmas.length === 0 && (
                  <span className={styles.mensagem}>Nenhuma turma cadastrada neste projeto</span>
                )}
                {temProjeto && turmas.length > 0 && (
                  <>
                    <SeletorTurmasSemana turmas={turmas} selecionados={diaSelecoes} onToggle={alternarDia} />
                    {frequenciaSemanalNum ? (
                      <span
                        className={
                          totalDiasSelecionados === frequenciaSemanalNum ? styles.contadorOk : styles.aviso
                        }
                      >
                        {totalDiasSelecionados} de {frequenciaSemanalNum} aulas selecionadas
                      </span>
                    ) : (
                      <span className={styles.mensagem}>Escolha o plano para ver o total necessário</span>
                    )}
                  </>
                )}
                {errors.diaSelecoes && <span className={styles.erro}>{errors.diaSelecoes.message}</span>}
              </div>

              <div className={styles.campo}>
                <label htmlFor="exameMedico">Exame médico</label>
                <select id="exameMedico" {...register('exameMedico')}>
                  <option value="APTO">Apto</option>
                  <option value="NAO_APTO">Não apto</option>
                  <option value="AGUARDANDO">Aguardando</option>
                </select>
                {errors.exameMedico && (
                  <span className={styles.erro}>{errors.exameMedico.message}</span>
                )}
              </div>

              <BlocoInscricao
                valor={inscricao}
                onChange={setInscricao}
                styles={styles}
                titulo="Taxa de inscrição"
                projetoId={projetoId ? Number(projetoId) : undefined}
              />

              <button
                className={styles.botao}
                disabled={isSubmitting || (!!frequenciaSemanalNum && totalDiasSelecionados !== frequenciaSemanalNum)}
              >
                Matricular
              </button>
            </form>
          </>
        )}

        {acesso && (
          <div className={styles.avisoSenha}>
            <p className={styles.avisoSenhaTexto}>
              Aluna matriculada! Envie a mensagem abaixo para ela.
            </p>
            <pre className={styles.mensagemAcesso}>
              {montarMensagemAcesso(
                acesso,
                `Olá, ${acesso.nome}! Sua matrícula na Conecta foi confirmada.`
              )}
            </pre>
            <div className={styles.avisoSenhaAcoes}>
              <a
                className={styles.avisoSenhaWhatsapp}
                href={montarLinkWhatsapp(
                  acesso,
                  `Olá, ${acesso.nome}! Sua matrícula na Conecta foi confirmada.`
                )}
                target="_blank"
                rel="noopener noreferrer"
              >
                Enviar no WhatsApp
              </a>
              <button type="button" className={styles.avisoSenhaCopiar} onClick={copiarMensagem}>
                {copiado ? 'Copiado!' : 'Copiar mensagem'}
              </button>
            </div>
            <div className={styles.avisoSenhaAcoesSecundarias}>
              <button type="button" className={styles.avisoSenhaDispensar} onClick={irParaPerfil}>
                Ir para o perfil da aluna
              </button>
            </div>
          </div>
        )}

        {!acesso && sucesso && (
          <div className={styles.cartaoSucesso} role="status">
            <p className={styles.sucesso}>Aluna matriculada!</p>
            {jaTinhaAcesso && (
              <p className={styles.mensagem}>
                {associadaSelecionada?.nome} já recebeu o acesso ao aplicativo, então a senha dela não
                foi alterada. Só gere um novo acesso se ela não tiver recebido ou tiver perdido a senha
                — a senha antiga deixa de valer.
              </p>
            )}
            <div className={styles.avisoSenhaAcoes}>
              {jaTinhaAcesso && (
                <button
                  type="button"
                  className={styles.avisoSenhaCopiar}
                  onClick={() => gerarAcesso(telefoneInformado)}
                  disabled={gerandoAcesso}
                >
                  {gerandoAcesso ? 'Gerando...' : 'Gerar e enviar novo acesso'}
                </button>
              )}
              <button type="button" className={styles.avisoSenhaDispensar} onClick={irParaPerfil}>
                Ir para o perfil da aluna
              </button>
            </div>
          </div>
        )}
        {erroAcesso && <p className={styles.mensagemErro}>{erroAcesso}</p>}
        {erro && <p className={styles.mensagemErro}>{erro}</p>}
      </div>
    </div>
  )
}
