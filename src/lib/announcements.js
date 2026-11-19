// Tipos de comunicado do master para as academias
export const ANN_LEVELS = [
  { id: 'novidade', label: 'Novidade', color: '#CCFF00' },
  { id: 'manutencao', label: 'Manutenção', color: '#3B82F6' },
  { id: 'importante', label: 'Importante', color: '#F59E0B' },
  { id: 'info', label: 'Aviso', color: '#B8B8BE' },
];
export const annLevel = (id) => ANN_LEVELS.find((l) => l.id === id) || ANN_LEVELS[3];

// comunicados que valem para esta academia agora
export function announcementsFor(list = [], academyId, now = new Date()) {
  const today = now.toISOString().slice(0, 10);
  return list
    .filter((a) => a.active !== false)
    .filter((a) => !a.expires_at || a.expires_at >= today)
    .filter((a) => a.audience === 'all' || !a.audience || (Array.isArray(a.audience) && a.audience.includes(academyId)))
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
}
