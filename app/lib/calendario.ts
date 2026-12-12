// Tipos e textos do Calendário (o impresso de 2027 + a vida de cada uma).

export type Campanha = { titulo: string; frase: string; cor: string; fundo: string }

export type AulaDoDia = {
  turmaId: number
  nome: string
  horario: string | null
  local: string | null
  /** Primeiro nome do filho, quando a aula é dele. */
  de: string | null
  cancelada: boolean
}

export type DiaCalendario = {
  datas: { titulo: string; feriado: boolean }[]
  /** Por que não tem aula (feriado, recesso) ou null. */
  semAula: string | null
  aulas: AulaDoDia[]
  eventos: { id: number; titulo: string; hora: string; local: string | null; inscrita: boolean }[]
  avisos: { id: number; titulo: string; texto: string | null }[]
  aniversario: boolean
}

export type MesCalendario = {
  mes: string
  hoje: string
  campanha: Campanha | null
  dias: Record<string, DiaCalendario>
}

export type ProximoItem = {
  data: string
  titulo: string
  tipo: 'feriado' | 'data' | 'evento' | 'aniversario' | 'recesso'
  hora?: string
  inscrita?: boolean
  semAula?: boolean
}

export type ResumoCalendario = {
  hoje: string
  campanha: Campanha | null
  proximaCampanha: Campanha | null
  diaDeHoje: DiaCalendario | null
  proximos: ProximoItem[]
}

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
const SEMANA_CURTA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
const SEMANA_LONGA = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado']

function data(iso: string) {
  return new Date(`${iso}T12:00:00Z`)
}

export function nomeDoMes(mes: string): string {
  const [ano, m] = mes.split('-').map(Number)
  const nome = MESES[m - 1]
  return `${nome.charAt(0).toUpperCase()}${nome.slice(1)} ${ano}`
}

export function nomeMesSolto(mes: string): string {
  return MESES[Number(mes.split('-')[1]) - 1]
}

export function somarMes(mes: string, n: number): string {
  const [ano, m] = mes.split('-').map(Number)
  const d = new Date(Date.UTC(ano, m - 1 + n, 1))
  return d.toISOString().slice(0, 7)
}

/** "Seg, 8/2" */
export function diaCurto(iso: string): string {
  const d = data(iso)
  return `${SEMANA_CURTA[d.getUTCDay()]}, ${d.getUTCDate()}/${d.getUTCMonth() + 1}`
}

/** "segunda-feira, 8 de fevereiro" */
export function diaPorExtenso(iso: string): string {
  const d = data(iso)
  return `${SEMANA_LONGA[d.getUTCDay()]}, ${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}`
}

/** Semanas do mês começando na segunda, como no impresso. null = casa vazia. */
export function semanasDoMes(mes: string): (string | null)[][] {
  const [ano, m] = mes.split('-').map(Number)
  const total = new Date(Date.UTC(ano, m, 0)).getUTCDate()
  const primeiro = (new Date(Date.UTC(ano, m - 1, 1)).getUTCDay() + 6) % 7 // seg = 0
  const casas: (string | null)[] = Array(primeiro).fill(null)
  for (let dia = 1; dia <= total; dia++) casas.push(`${mes}-${String(dia).padStart(2, '0')}`)
  while (casas.length % 7) casas.push(null)
  const semanas = []
  for (let i = 0; i < casas.length; i += 7) semanas.push(casas.slice(i, i + 7))
  return semanas
}

export function nomeDaAula(aula: AulaDoDia): string {
  return aula.de ? `${aula.nome} (${aula.de})` : aula.nome
}
