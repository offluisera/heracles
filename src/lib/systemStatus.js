// Níveis do aviso de status (painel master → faixa no app e página /status)
export const STATUS_LEVELS = [
  { id: 'ok', label: 'Tudo funcionando', short: 'Funcionando', color: '#22C55E', hint: 'Nenhum aviso aparece para os clientes.' },
  { id: 'degraded', label: 'Lento ou instável', short: 'Instável', color: '#F59E0B', hint: 'Algumas telas podem demorar ou falhar.' },
  { id: 'down', label: 'Fora do ar', short: 'Fora do ar', color: '#EF4444', hint: 'O sistema não está abrindo para os clientes.' },
  { id: 'maintenance', label: 'Manutenção programada', short: 'Manutenção', color: '#3B82F6', hint: 'Aviso com antecedência de uma parada planejada.' },
];

export const statusLevel = (id) => STATUS_LEVELS.find((l) => l.id === id) || STATUS_LEVELS[0];

export const DEFAULT_STATUS_MESSAGE = {
  degraded: 'Algumas telas estão lentas. Já estamos resolvendo. Seus dados estão seguros.',
  down: 'O sistema está fora do ar no momento. Já estamos resolvendo. Seus dados estão seguros.',
  maintenance: 'Manutenção programada: o sistema pode ficar indisponível por alguns minutos.',
};
