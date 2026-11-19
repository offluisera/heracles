// Motivos de saída do aluno (usados na ficha, na aba Ex-alunos e no relatório)
export const EXIT_REASONS = [
  { id: 'price', label: 'Preço / financeiro' },
  { id: 'moved', label: 'Mudou de cidade ou bairro' },
  { id: 'time', label: 'Falta de tempo' },
  { id: 'health', label: 'Saúde / lesão' },
  { id: 'competitor', label: 'Foi para outra academia' },
  { id: 'unpaid', label: 'Parou de pagar' },
  { id: 'other', label: 'Outro motivo' },
];
// motivo gravado pela exclusão de dados (não aparece na lista de escolha)
const SYSTEM_REASONS = { lgpd: 'Pediu exclusão dos dados (LGPD)' };

export const exitReasonLabel = (id) => EXIT_REASONS.find((r) => r.id === id)?.label || SYSTEM_REASONS[id] || 'Sem motivo informado';
