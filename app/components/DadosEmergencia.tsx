import type { Emergencia } from '../lib/comunidade'

export function temDadosDeEmergencia(e: Emergencia) {
  return Boolean(
    e.contatoEmergenciaNome || e.contatoEmergenciaTelefone || e.alergias || e.observacoesSaude || e.tomaMedicamento
  )
}

/** Linhas de leitura, para a professora e a coordenação. */
export default function DadosEmergencia({ dados }: { dados: Emergencia }) {
  const telefone = dados.contatoEmergenciaTelefone
  return (
    <>
      <p>
        <strong>Contato de emergência:</strong>{' '}
        {dados.contatoEmergenciaNome || (telefone ? '' : 'não informado')}
        {dados.contatoEmergenciaParentesco && ` (${dados.contatoEmergenciaParentesco})`}{' '}
        {telefone && <a href={`tel:${telefone.replace(/[^\d+]/g, '')}`}>{telefone}</a>}
      </p>
      <p>
        <strong>Medicamento:</strong>{' '}
        {dados.tomaMedicamento ? dados.qualMedicamento || 'toma (não informado qual)' : 'nenhum informado'}
      </p>
      <p>
        <strong>Alergias:</strong> {dados.alergias || 'nenhuma informada'}
      </p>
      {dados.observacoesSaude && (
        <p>
          <strong>Observações:</strong> {dados.observacoesSaude}
        </p>
      )}
    </>
  )
}
