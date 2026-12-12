import { diaMes } from './comunidade'

export type TipoEnquete = 'ENQUETE' | 'QUIZ'

// `votos`, `correta` e `explicacao` só vêm depois que a pessoa respondeu ou
// quando a enquete encerrou (a coordenação recebe sempre).
export type Opcao = { id: number; texto: string; votos?: number; correta?: boolean }
export type Pergunta = { id: number; texto: string; explicacao?: string | null; opcoes: Opcao[] }

export type Enquete = {
  id: number
  tipo: TipoEnquete
  titulo: string
  descricao: string | null
  secreta: boolean
  encerraEm: string | null
  aberta: boolean
  projeto: { id: number; nome: string } | null
  turma: { id: number; nome: string } | null
  totalRespostas: number
  minhasRespostas: number[] | null
  acertos: number | null
  perguntas: Pergunta[]
}

export type EnqueteAdmin = Enquete & {
  // null = enquete secreta: a API não conta quem respondeu
  participantes: { id: string; nome: string; opcoes: number[] }[] | null
}

export const nomeDoTipo = (tipo: TipoEnquete) => (tipo === 'QUIZ' ? 'Quiz' : 'Enquete')

export const faltaResponder = (e: Enquete) => e.aberta && e.minhasRespostas === null

export const quantasResponderam = (n: number) =>
  `${n} ${n === 1 ? 'pessoa respondeu' : 'pessoas responderam'}`

export const situacaoDaEnquete = (e: Enquete) =>
  !e.aberta ? 'Encerrada' : e.encerraEm ? `Até ${diaMes(e.encerraEm)}` : 'Sem prazo'
