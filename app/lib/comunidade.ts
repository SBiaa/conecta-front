export type AvisoAula = {
  id: number
  titulo: string
  texto: string | null
  dataInicio: string
  dataFim: string
  projeto: { id: number; nome: string } | null
  turma: { id: number; nome: string } | null
}

export type Evento = {
  id: number
  titulo: string
  descricao: string | null
  local: string | null
  inicio: string
  vagas: number | null
  totalInscritos: number
  inscrita: boolean
  inscritos?: { id: string; nome: string; telefone: string | null }[]
}

export type Emergencia = {
  contatoEmergenciaNome: string | null
  contatoEmergenciaTelefone: string | null
  contatoEmergenciaParentesco: string | null
  alergias: string | null
  observacoesSaude: string | null
  tomaMedicamento: boolean | null
  qualMedicamento: string | null
}

// "2026-12-24" → "24/12"
export const diaMes = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`

export function periodoDoAviso(aviso: AvisoAula) {
  return aviso.dataInicio === aviso.dataFim
    ? diaMes(aviso.dataInicio)
    : `de ${diaMes(aviso.dataInicio)} a ${diaMes(aviso.dataFim)}`
}

export const alcanceDoAviso = (aviso: AvisoAula) =>
  aviso.turma?.nome ?? aviso.projeto?.nome ?? 'Todas as turmas'

// Ex.: "sábado, 19/12 às 15:00"
export function quandoEvento(inicio: string) {
  const data = new Date(inicio)
  const dia = data.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' })
  const hora = data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  return `${dia} às ${hora}`
}
