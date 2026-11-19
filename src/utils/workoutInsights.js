// src/utils/workoutInsights.js
// Regras puras do App do Aluno: treino do dia, região muscular, calorias e resumos mensais

export const WEEKDAYS_PT = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
];

export const MONTHS_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

export const MONTHS_SHORT = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
];

export const DIVISION_KEYS = ['A', 'B', 'C', 'D', 'E'];

const pad = (n) => String(n).padStart(2, '0');

export function monthKeyOf(dateLike) {
  const d = dateLike instanceof Date ? dateLike : new Date(dateLike);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export function dayKeyOf(dateLike) {
  const d = dateLike instanceof Date ? dateLike : new Date(dateLike);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function monthLabel(key) {
  const [y, m] = key.split('-');
  return `${MONTHS_PT[Number(m) - 1]} ${y}`;
}

export function daysInMonthOf(key) {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

/** Região muscular a partir do nome do grupo ("Peitoral Superior" -> "Peito") */
export function regionFromMuscle(name = '') {
  const n = String(name)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (/peit/.test(n)) return 'Peito';
  if (/ombro|delt/.test(n)) return 'Ombros';
  if (/bicep|tricep|braco|antebr/.test(n)) return 'Braços';
  if (/dors|costa|trapez|remad/.test(n)) return 'Costas';
  if (/quadr|poster|glut|coxa|panturr|perna|aduto|abduto/.test(n)) return 'Pernas';
  if (/abd|core|lombar/.test(n)) return 'Core';
  return 'Full Body';
}

/** Região predominante de uma lista de exercícios */
export function regionOfItems(items = []) {
  if (!items.length) return 'Full Body';
  const count = {};
  items.forEach((it) => {
    const r = regionFromMuscle(it.muscle_group);
    count[r] = (count[r] || 0) + 1;
  });
  return Object.entries(count).sort((a, b) => b[1] - a[1])[0][0];
}

/** Divisões (A–E) que realmente têm exercícios na ficha */
export function activeDivisions(sheet) {
  return DIVISION_KEYS.filter((k) => (sheet?.divisions?.[k] || []).length > 0);
}

/**
 * Treino do dia: segunda a sábado percorrem as divisões ativas em ordem.
 * Domingo continua a sequência a partir do último treino registrado.
 */
export function pickTodayDivision(sheet, date = new Date(), lastDivision = null) {
  const active = activeDivisions(sheet);
  if (!active.length) return null;
  const dow = date.getDay();
  if (dow >= 1 && dow <= 6) return active[(dow - 1) % active.length];
  const idx = lastDivision ? active.indexOf(lastDivision) : -1;
  return active[(idx + 1) % active.length];
}

/** Gasto calórico estimado (MET 5,0 para musculação moderada) */
export function estimateCalories(durationSeconds = 0, weightKg = 75) {
  const kg = Number(weightKg) > 0 ? Number(weightKg) : 75;
  return Math.round(5 * kg * (Number(durationSeconds) / 3600));
}

export function formatDuration(totalSeconds = 0) {
  const mins = Math.round(Number(totalSeconds) / 60);
  if (mins < 60) return `${mins}min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h ${pad(m)}min` : `${h}h`;
}

export function formatClock(totalSeconds = 0) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

export function summarizeMonth(logs = [], key) {
  const list = logs.filter((l) => monthKeyOf(l.completed_at) === key);
  const days = new Set(list.map((l) => dayKeyOf(l.completed_at))).size;
  const totalSec = list.reduce((acc, l) => acc + Number(l.duration_seconds || 0), 0);
  const totalKcal = list.reduce((acc, l) => acc + Number(l.calories || 0), 0);
  return {
    list,
    count: list.length,
    days,
    totalSec,
    totalKcal,
    avgSec: list.length ? Math.round(totalSec / list.length) : 0,
    avgKcal: list.length ? Math.round(totalKcal / list.length) : 0,
  };
}

export function getAge(birthIso) {
  if (!birthIso) return null;
  const b = new Date(`${birthIso}T00:00:00`);
  if (Number.isNaN(b.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - b.getFullYear();
  const beforeBirthday =
    now.getMonth() < b.getMonth() ||
    (now.getMonth() === b.getMonth() && now.getDate() < b.getDate());
  if (beforeBirthday) age -= 1;
  return age;
}

export function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'A';
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return `${first}${last}`.toUpperCase();
}

const TIPS = [
  'Hidrate-se bem durante o treino: pequenos goles entre as séries.',
  'Sono de 7 a 9 horas é quando o músculo realmente cresce.',
  'Proteína em todas as refeições ajuda na recuperação muscular.',
  'Aqueça 5 a 8 minutos antes da primeira série pesada.',
  'Anote suas cargas: progressão pequena e constante vence.',
  'Descanso entre séries é parte do treino. Respeite o cronômetro.',
  'Consistência bate intensidade: vá mesmo nos dias sem vontade.',
];

export function tipOfDay(date = new Date()) {
  const start = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((date - start) / 86400000);
  return TIPS[dayOfYear % TIPS.length];
}
