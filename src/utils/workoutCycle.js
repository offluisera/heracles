// Ciclo da ficha (troca a cada 6–8 semanas) e como o aluno sentiu os treinos (fácil / na medida / difícil)
import { addDaysISO, getTodayISO } from './formatters';
import { MUSCLE_GROUPS, normalizeExerciseName } from '../lib/exerciseCatalog';

export const CYCLE_OPTIONS = [0, 6, 7, 8]; // 0 = sem troca automática

const daysBetween = (fromISO, toISO) => {
  const a = Date.parse(`${fromISO}T00:00:00`);
  const b = Date.parse(`${toISO}T00:00:00`);
  return Math.round((b - a) / 86400000);
};

// situação do ciclo da ficha: quando termina e se já passou
export function cycleStatus(sheet, today = getTodayISO()) {
  const weeks = Number(sheet?.cycle_weeks || 0);
  if (!sheet || sheet.is_template || !weeks) return { enabled: false };
  const start = String(sheet.cycle_start || sheet.updated_at || today).slice(0, 10);
  const endsAt = addDaysISO(start, weeks * 7);
  const daysLeft = daysBetween(today, endsAt);
  return {
    enabled: true,
    weeks,
    start,
    endsAt,
    daysLeft,
    due: daysLeft <= 0,
    soon: daysLeft > 0 && daysLeft <= 7,
    phase: Number(sheet.phase || 1),
    auto: sheet.auto_rotate !== false,
    hasNext: Boolean(sheet.next_divisions && Object.values(sheet.next_divisions).some((l) => (l || []).length)),
  };
}

// grupo do catálogo para um exercício da ficha ("Peitoral Superior" -> "Peitoral")
function groupOf(item, catalog) {
  const key = normalizeExerciseName(item.exercise_name || '');
  const hit = catalog.find((c) => normalizeExerciseName(c.name) === key);
  if (hit) return hit.muscle_group;
  const mg = normalizeExerciseName(item.muscle_group || '');
  return MUSCLE_GROUPS.find((g) => mg.startsWith(normalizeExerciseName(g).split(' ')[0])) || null;
}

const tokens = (s) => new Set(normalizeExerciseName(s).split(' ').filter((w) => w.length > 2));
const hashOf = (s) => [...String(s)].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);

// variação automática: troca cada exercício por outro do mesmo grupo, de preferência parecido
// (ex.: um supino por outro supino). Mantém séries, repetições e descanso; a carga recomeça.
export function buildNextPhase(divisions = {}, catalog = [], phase = 2) {
  const used = new Set(
    Object.values(divisions)
      .flat()
      .map((it) => normalizeExerciseName(it?.exercise_name || ''))
  );
  const out = {};
  Object.entries(divisions).forEach(([key, list]) => {
    out[key] = (list || []).map((it) => {
      const group = groupOf(it, catalog);
      const pool = catalog.filter((c) => c.muscle_group === group && !used.has(normalizeExerciseName(c.name)));
      if (!group || pool.length === 0) return { ...it };
      const mine = tokens(it.exercise_name);
      const scored = pool.map((c) => ({ c, score: [...tokens(c.name)].filter((w) => mine.has(w)).length }));
      const best = Math.max(...scored.map((x) => x.score));
      const top = scored.filter((x) => x.score === best).map((x) => x.c);
      const pick = top[hashOf(`${it.id}_${phase}`) % top.length];
      used.add(normalizeExerciseName(pick.name));
      return {
        ...it,
        id: `${it.id}_f${phase}`,
        exercise_name: pick.name,
        weight_kg: '',
        notes: `Variação da fase ${phase} (antes: ${it.exercise_name}). Ajuste a carga.`,
      };
    });
  });
  return out;
}

// troca a ficha para a próxima fase (usa a preparada pelo professor, se houver)
export function rotateSheet(sheet, catalog = [], today = getTodayISO()) {
  const phase = Number(sheet.phase || 1) + 1;
  const prepared = sheet.next_divisions && Object.values(sheet.next_divisions).some((l) => (l || []).length);
  const divisions = prepared ? sheet.next_divisions : buildNextPhase(sheet.divisions || {}, catalog, phase);
  const history = [
    { phase: Number(sheet.phase || 1), divisions: sheet.divisions || {}, ended_at: today },
    ...(sheet.history || []),
  ].slice(0, 3);
  return {
    ...sheet,
    divisions,
    next_divisions: null,
    phase,
    cycle_start: today,
    history,
    rotated_at: new Date().toISOString(),
    rotated_auto: !prepared,
    updated_at: new Date().toISOString(),
  };
}

// ---------- como o aluno sentiu o treino ----------
export const FEELINGS = {
  facil: { label: 'Fácil', short: 'Fácil', tone: 'bg-[#22C55E]/15 text-[#22C55E]' },
  ok: { label: 'Na medida', short: 'Na medida', tone: 'bg-white/10 text-white' },
  dificil: { label: 'Difícil', short: 'Difícil', tone: 'bg-[#EF4444]/15 text-[#EF4444]' },
};

// últimos 5 treinos com avaliação + dica para o professor
export function feelingSummary(logs = [], studentId, n = 5) {
  const rated = logs
    .filter((l) => l.student_id === studentId && FEELINGS[l.feeling])
    .sort((a, b) => String(b.completed_at).localeCompare(String(a.completed_at)))
    .slice(0, n);
  const count = (k) => rated.filter((l) => l.feeling === k).length;
  const last3 = rated.slice(0, 3).map((l) => l.feeling);
  let tip = null;
  if (last3.length === 3 && last3.every((f) => f === 'facil')) tip = 'Achou fácil nos 3 últimos treinos: dá para subir a carga.';
  else if (last3.length === 3 && last3.every((f) => f === 'dificil')) tip = 'Achou difícil nos 3 últimos treinos: vale baixar a carga ou o volume.';
  else if (rated.length >= 4 && count('facil') >= Math.ceil(rated.length * 0.75)) tip = 'Na maioria dos treinos achou fácil: considere subir a carga.';
  return {
    total: rated.length,
    easy: count('facil'),
    hard: count('dificil'),
    recent: rated.map((l) => FEELINGS[l.feeling]),
    tip,
    trend: tip ? (last3[0] === 'dificil' ? 'down' : 'up') : null,
  };
}
