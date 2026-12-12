export type Pessoa = { id: string; nome: string; fotoUrl: string | null }

export type ViagemResumo = {
  id: number
  nome: string
  destino: string | null
  dataSaida: string | null
  dataRetorno: string | null
  localSaida: string | null
  descricao: string | null
  premio: string | null
  ativa: boolean
  _count?: { participantes: number; midias: number }
}

export type SituacaoViagem = 'ativa' | 'encerrada' | 'desativada'

export function viagemJaAconteceu(viagem: Pick<ViagemResumo, 'dataSaida' | 'dataRetorno'>) {
  const fim = viagem.dataRetorno ?? viagem.dataSaida
  return fim !== null && new Date(fim) < new Date()
}

// Fora do ar, é "encerrada" se já aconteceu e "desativada" se ainda não. A
// mesma regra está em mensagemForaDoAr, no lib/acessoViagem.js da API.
export function situacaoDaViagem(viagem: Pick<ViagemResumo, 'ativa' | 'dataSaida' | 'dataRetorno'>): SituacaoViagem {
  if (viagem.ativa) return 'ativa'
  return viagemJaAconteceu(viagem) ? 'encerrada' : 'desativada'
}

export const NOME_SITUACAO: Record<SituacaoViagem, string> = {
  ativa: 'Ativa',
  encerrada: 'Encerrada',
  desativada: 'Desativada',
}

export type EventoViagem = {
  id: number
  inicio: string
  titulo: string
  local: string | null
  observacao: string | null
}

export type AvisoViagem = {
  id: number
  titulo: string
  texto: string
  importante: boolean
  criadoEm: string
  autor: { id: string; nome: string }
}

export type ItemChecklist = { id: number; texto: string; ordem: number; marcado: boolean }

export type ViagemDetalhe = ViagemResumo & {
  eventos: EventoViagem[]
  avisos: AvisoViagem[]
  checklist: ItemChecklist[]
  participantes: (Pessoa & { papel: string; celular?: string | null })[]
  // Só vêm pra coordenação.
  codigoAcesso?: string | null
  acessoAte?: string | null
}

// Uma linha da lista colada pela coordenação, já lida pela API.
export type LinhaImportacao = {
  nome: string
  celular: string | null
  sugestao: { id: string; nome: string; papel: string } | null
  jaNaViagem: boolean
  celularRepetido: boolean
}

// Miniatura gerada pelo próprio Drive. Logo depois do envio o Drive ainda está
// processando o vídeo e a miniatura pode não existir: a galeria mostra um fundo
// escuro com o ícone de play até ela aparecer.
export function miniaturaDoDrive(driveId: string) {
  return `https://drive.google.com/thumbnail?id=${encodeURIComponent(driveId)}&sz=w480`
}

export function linkDaViagem(codigo: string) {
  const origem = typeof window !== 'undefined' ? window.location.origin : ''
  return `${origem}/v/${codigo}`
}

export type MidiaViagem = {
  id: number
  tipo: 'FOTO' | 'VIDEO'
  url: string
  legenda: string | null
  criadoEm: string
  autor: Pessoa
  // Vídeo guardado no Google Drive da ONG: a url é a página de reprodução do Drive.
  driveId?: string | null
  nota?: number | null
  podeApagar: boolean
}

export type LinhaRanking = {
  usuario: Pessoa
  pontos: number
  envios: number
  avaliados: number
  tresEstrelas: number
  posicao: number
}

// Datas e horários da viagem são momentos reais (com hora), então aqui a
// leitura é no fuso do navegador — diferente de formatarData, que trata datas
// "sem hora" salvas como meia-noite UTC.
export function formatarDiaSemana(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' })
}

export function formatarHora(iso: string) {
  return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

export function formatarDiaCurto(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
}

// "2026-12-05T06:00" pro <input type="datetime-local">, no fuso do navegador.
export function paraInputDataHora(iso: string | null) {
  if (!iso) return ''
  const d = new Date(iso)
  const doisDigitos = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}T${doisDigitos(d.getHours())}:${doisDigitos(d.getMinutes())}`
}

// O valor do datetime-local vem sem fuso; new Date() lê como hora local e o
// toISOString manda pra API já em UTC.
export function deInputDataHora(valor: string) {
  return valor ? new Date(valor).toISOString() : null
}
