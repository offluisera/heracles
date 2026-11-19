// Conquistas e medalhas do aluno. Tudo calculado a partir dos dados do próprio aluno
// (treinos, cargas, entradas na recepção, avaliações, indicações, tempo de casa).

export const TIERS = {
  bronze: { label: 'Bronze', xp: 10, color: '#CD7F32' },
  prata: { label: 'Prata', xp: 25, color: '#C0C0C0' },
  ouro: { label: 'Ouro', xp: 50, color: '#F5C542' },
  diamante: { label: 'Diamante', xp: 100, color: '#67E8F9' },
  lenda: { label: 'Lenda', xp: 250, color: '#CCFF00' },
};

// níveis no tema HERACLES (XP somado das medalhas)
export const LEVELS = [
  { name: 'Iniciante', xp: 0 },
  { name: 'Aprendiz', xp: 60 },
  { name: 'Atleta', xp: 180 },
  { name: 'Guerreiro', xp: 400 },
  { name: 'Espartano', xp: 750 },
  { name: 'Titã', xp: 1250 },
  { name: 'Semideus', xp: 2000 },
  { name: 'Olimpiano', xp: 3200 },
  { name: 'Heracles', xp: 5000 },
];

export const CATEGORIES = [
  { id: 'streak', label: 'Ofensiva' },
  { id: 'total', label: 'Treinos' },
  { id: 'month', label: 'Frequência no mês' },
  { id: 'records', label: 'Recordes de carga' },
  { id: 'time', label: 'Horários' },
  { id: 'variety', label: 'Variedade' },
  { id: 'endurance', label: 'Resistência' },
  { id: 'presence', label: 'Presença e aulas' },
  { id: 'body', label: 'Corpo' },
  { id: 'social', label: 'Social e ranking' },
  { id: 'loyalty', label: 'Tempo de casa' },
  { id: 'special', label: 'Especiais' },
];

const DAY = 86400000;
const dayKey = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
const monthKey = (d) => dayKey(d).slice(0, 7);
const weekKey = (d) => {
  const x = new Date(d);
  x.setHours(12, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); // segunda-feira
  return dayKey(x);
};

// ---------- estatísticas a partir dos dados ----------
export function buildStats({ student = {}, logs = [], checkins = [], assessments = [], sheet = null, ranking = null, now = new Date() }) {
  const sorted = [...logs].filter((l) => l.completed_at).sort((a, b) => String(a.completed_at).localeCompare(String(b.completed_at)));
  const days = [...new Set(sorted.map((l) => dayKey(l.completed_at)))].sort();

  // maior sequência de dias seguidos e sequência atual
  let best = 0;
  let run = 0;
  let prev = null;
  days.forEach((d) => {
    const t = new Date(`${d}T12:00:00`).getTime();
    run = prev !== null && Math.round((t - prev) / DAY) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = t;
  });
  const lastDay = days[days.length - 1];
  const gapToday = lastDay ? Math.round((new Date(`${dayKey(now)}T12:00:00`) - new Date(`${lastDay}T12:00:00`)) / DAY) : 99;
  const currentStreak = gapToday <= 1 ? run : 0;

  // semanas seguidas com 3+ treinos
  const perWeek = {};
  sorted.forEach((l) => {
    const w = weekKey(l.completed_at);
    perWeek[w] = (perWeek[w] || 0) + 1;
  });
  const goodWeeks = Object.keys(perWeek).filter((w) => perWeek[w] >= 3).sort();
  let bestWeeks = 0;
  let wrun = 0;
  let wprev = null;
  goodWeeks.forEach((w) => {
    const t = new Date(`${w}T12:00:00`).getTime();
    wrun = wprev !== null && Math.round((t - wprev) / (7 * DAY)) === 1 ? wrun + 1 : 1;
    bestWeeks = Math.max(bestWeeks, wrun);
    wprev = t;
  });

  // frequência por mês
  const perMonth = {};
  sorted.forEach((l) => {
    const m = monthKey(l.completed_at);
    perMonth[m] = (perMonth[m] || 0) + 1;
  });
  const thisMonth = perMonth[monthKey(now)] || 0;
  const bestMonth = Math.max(0, ...Object.values(perMonth));
  const goal = Number(student.month_goal || 12);
  const monthsHit = Object.keys(perMonth).filter((m) => perMonth[m] >= goal).sort();
  let goalRun = 0;
  let bestGoalRun = 0;
  let mprev = null;
  monthsHit.forEach((m) => {
    const [y, mo] = m.split('-').map(Number);
    const idx = y * 12 + mo;
    goalRun = mprev !== null && idx - mprev === 1 ? goalRun + 1 : 1;
    bestGoalRun = Math.max(bestGoalRun, goalRun);
    mprev = idx;
  });

  // recordes de carga (cada vez que a carga de um exercício passa a maior anterior)
  const bestLoad = {};
  const firstLoad = {};
  let records = 0;
  let maxKg = 0;
  sorted.forEach((l) =>
    (l.loads || []).forEach((x) => {
      const kg = Number(x.weight_kg);
      if (!(kg > 0)) return;
      const k = String(x.exercise_name || x.item_id);
      if (firstLoad[k] === undefined) firstLoad[k] = kg;
      if (bestLoad[k] !== undefined && kg > bestLoad[k]) records += 1;
      bestLoad[k] = Math.max(bestLoad[k] || 0, kg);
      maxKg = Math.max(maxKg, kg);
    })
  );
  const gains = Object.keys(bestLoad).map((k) => (firstLoad[k] ? bestLoad[k] / firstLoad[k] - 1 : 0));
  const bestGain = Math.max(0, ...gains);
  const loadedExercises = Object.keys(bestLoad).length;

  // horários, dias, duração, regiões
  const hourOf = (l) => new Date(l.started_at || l.completed_at).getHours();
  const early = sorted.filter((l) => hourOf(l) < 7).length;
  const late = sorted.filter((l) => hourOf(l) >= 21).length;
  const lunch = sorted.filter((l) => hourOf(l) >= 11 && hourOf(l) < 14).length;
  const weekend = sorted.filter((l) => [0, 6].includes(new Date(l.completed_at).getDay())).length;
  const sundays = sorted.filter((l) => new Date(l.completed_at).getDay() === 0).length;
  const mondays = sorted.filter((l) => new Date(l.completed_at).getDay() === 1).length;
  const long60 = sorted.filter((l) => Number(l.duration_seconds) >= 3600).length;
  const long90 = sorted.filter((l) => Number(l.duration_seconds) >= 5400).length;
  const kcal = sorted.reduce((a, l) => a + Number(l.calories || 0), 0);
  const region = (r) => sorted.filter((l) => (l.region || '') === r).length;
  const regions = new Set(sorted.map((l) => l.region).filter(Boolean));
  const divisions = new Set(sorted.map((l) => l.division).filter(Boolean));
  const sheetDivs = sheet ? Object.keys(sheet.divisions || {}).filter((k) => (sheet.divisions[k] || []).length) : [];

  // voltou depois de 14+ dias parado
  let comeback = 0;
  for (let i = 1; i < days.length; i++) {
    if ((new Date(days[i]) - new Date(days[i - 1])) / DAY >= 14) comeback += 1;
  }

  // corpo (avaliações)
  const ass = [...assessments].sort((a, b) => String(a.assessed_at).localeCompare(String(b.assessed_at)));
  const delta = (k) => (ass.length >= 2 && ass[0][k] != null && ass[ass.length - 1][k] != null ? Number(ass[ass.length - 1][k]) - Number(ass[0][k]) : 0);

  // tempo de casa
  const since = student.created_at ? Date.parse(student.created_at) : null;
  const months = since ? Math.floor((now.getTime() - since) / (30.44 * DAY)) : 0;

  // especiais
  const birthday = student.birth_date ? student.birth_date.slice(5, 10) : null;
  const onBirthday = birthday ? sorted.some((l) => dayKey(l.completed_at).slice(5) === birthday) : false;
  const newYear = sorted.some((l) => ['12-31', '01-01'].includes(dayKey(l.completed_at).slice(5)));
  const twiceDay = Object.values(
    sorted.reduce((a, l) => {
      const d = dayKey(l.completed_at);
      a[d] = (a[d] || 0) + 1;
      return a;
    }, {})
  ).some((n) => n >= 2);

  return {
    total: sorted.length,
    bestStreak: best,
    currentStreak,
    bestWeeks,
    thisMonth,
    bestMonth,
    goal,
    monthsHitCount: monthsHit.length,
    bestGoalRun,
    records,
    maxKg,
    bestGain,
    loadedExercises,
    early,
    late,
    lunch,
    weekend,
    sundays,
    mondays,
    long60,
    long90,
    kcal,
    legs: region('Pernas'),
    chest: region('Peito'),
    back: region('Costas'),
    arms: region('Braços'),
    shoulders: region('Ombros'),
    core: region('Core'),
    regions: regions.size,
    allDivisions: sheetDivs.length >= 3 && sheetDivs.every((d) => divisions.has(d)),
    divisionsDone: divisions.size,
    comeback,
    checkins: checkins.length,
    classes: Number(student.classes_booked || 0),
    assessments: ass.length,
    waistDrop: -delta('waist_cm'),
    armGain: delta('arm_cm'),
    fatDrop: -delta('body_fat_pct'),
    weightChange: Math.abs(delta('weight_kg')),
    referrals: Number(student.referral_count || 0),
    inRanking: Boolean(student.ranking_opt_in),
    rankPos: ranking?.position || null,
    months,
    onBirthday,
    newYear,
    twiceDay,
    installed: typeof window !== 'undefined' && (window.matchMedia?.('(display-mode: standalone)').matches || window.navigator?.standalone === true),
    // só conta quando o aluno escolheu o lembrete (o padrão ligado não vale medalha)
    reminderOn: student.reminder_opt !== undefined && student.reminder_opt !== null && Number(student.reminder_opt) > 0,
  };
}

// ---------- catálogo de medalhas ----------
// cada medalha: (id, categoria, ícone, nome, descrição, (stats) => valor, meta, nível?)
const B = [];
const add = (id, cat, icon, name, desc, value, goal, tier) => B.push({ id, cat, tier, icon, name, desc, value, goal });
const ladder = (prefix, cat, icon, steps, name, desc, value) =>
  steps.forEach(([goal, tier, title], i) => add(`${prefix}_${goal}`, cat, icon, title || name(goal, i), desc(goal), value, goal, tier));

// Ofensiva: dias seguidos
ladder('streak', 'streak', 'Flame', [[3, 'bronze', 'Fagulha'], [5, 'bronze', 'Chama acesa'], [7, 'prata', 'Semana de fogo'], [10, 'prata', 'Dez seguidos'], [14, 'ouro', 'Quinzena imparável'], [21, 'ouro', 'Hábito formado'], [30, 'diamante', 'Mês de ferro'], [50, 'diamante', 'Cinquentão'], [75, 'lenda', 'Fogo eterno'], [100, 'lenda', 'Cem dias de glória']], null, (g) => `Treine ${g} dias seguidos`, (s) => s.bestStreak);
// semanas consistentes
ladder('weeks', 'streak', 'CalendarCheck', [[2, 'bronze', 'Ritmo'], [4, 'prata', 'Um mês no ritmo'], [8, 'ouro', 'Disciplina'], [12, 'ouro', 'Trimestre de aço'], [26, 'diamante', 'Meio ano firme'], [52, 'lenda', 'Ano inteiro']], null, (g) => `${g} semanas seguidas com 3+ treinos`, (s) => s.bestWeeks);
// total de treinos
ladder('total', 'total', 'Dumbbell', [[1, 'bronze', 'Primeiro treino'], [5, 'bronze', 'Pegando o jeito'], [10, 'bronze', 'Dez na conta'], [25, 'prata', 'Vinte e cinco'], [50, 'prata', 'Meio centenário'], [75, 'ouro', 'Setenta e cinco'], [100, 'ouro', 'Centurião'], [150, 'ouro', 'Cento e cinquenta'], [200, 'diamante', 'Duzentos'], [300, 'diamante', 'Os 300 de Esparta'], [500, 'lenda', 'Quinhentos'], [1000, 'lenda', 'Mil batalhas']], null, (g) => `Conclua ${g} ${g === 1 ? 'treino' : 'treinos'} no app`, (s) => s.total);
// frequência no mês
ladder('month', 'month', 'CalendarDays', [[4, 'bronze', 'Mês iniciado'], [8, 'bronze', 'Duas por semana'], [12, 'prata', 'Três por semana'], [16, 'ouro', 'Quatro por semana'], [20, 'diamante', 'Quase todo dia'], [25, 'lenda', 'Mês lendário']], null, (g) => `Faça ${g} treinos em um mesmo mês`, (s) => s.bestMonth);
add('goal_1', 'month', 'Target', 'Meta batida', 'Bata sua meta do mês', (s) => s.monthsHitCount, 1);
add('goal_3', 'month', 'Target', 'Três metas', 'Bata a meta do mês 3 vezes', (s) => s.monthsHitCount, 3);
add('goal_run3', 'month', 'Trophy', 'Trimestre perfeito', 'Bata a meta 3 meses seguidos', (s) => s.bestGoalRun, 3);
add('goal_run6', 'month', 'Trophy', 'Semestre perfeito', 'Bata a meta 6 meses seguidos', (s) => s.bestGoalRun, 6);
add('goal_run12', 'month', 'Crown', 'Ano perfeito', 'Bata a meta 12 meses seguidos', (s) => s.bestGoalRun, 12);
// recordes de carga
ladder('pr', 'records', 'TrendingUp', [[1, 'bronze', 'Primeiro recorde'], [5, 'bronze', 'Subindo a carga'], [10, 'prata', 'Dez recordes'], [25, 'ouro', 'Máquina de PR'], [50, 'diamante', 'Recordista'], [100, 'lenda', 'Sem teto']], null, (g) => `Bata ${g} ${g === 1 ? 'recorde' : 'recordes'} de carga`, (s) => s.records);
add('gain_10', 'records', 'ArrowUpRight', '+10% de força', 'Aumente 10% a carga de um exercício', (s) => Math.round(s.bestGain * 100), 10);
B[B.length - 1].tier = 'bronze';
add('gain_25', 'records', 'ArrowUpRight', '+25% de força', 'Aumente 25% a carga de um exercício', (s) => Math.round(s.bestGain * 100), 25);
B[B.length - 1].tier = 'prata';
add('gain_50', 'records', 'ArrowUpRight', '+50% de força', 'Aumente 50% a carga de um exercício', (s) => Math.round(s.bestGain * 100), 50);
B[B.length - 1].tier = 'ouro';
add('gain_100', 'records', 'Rocket', 'Dobrou a carga', 'Dobre a carga inicial de um exercício', (s) => Math.round(s.bestGain * 100), 100);
B[B.length - 1].tier = 'diamante';
ladder('kg', 'records', 'Weight', [[40, 'bronze', 'Clube dos 40 kg'], [60, 'bronze', 'Clube dos 60 kg'], [80, 'prata', 'Clube dos 80 kg'], [100, 'ouro', 'Clube dos 100 kg'], [140, 'diamante', 'Clube dos 140 kg'], [200, 'lenda', 'Clube dos 200 kg']], null, (g) => `Use ${g} kg ou mais em algum exercício`, (s) => s.maxKg);
add('loaded_10', 'records', 'ListChecks', 'Caderno de cargas', 'Registre carga em 10 exercícios diferentes', (s) => s.loadedExercises, 10);
// horários e dias
add('early_1', 'time', 'Sunrise', 'Madrugador', 'Treine antes das 7h', (s) => s.early, 1);
add('early_10', 'time', 'Sunrise', 'Galo de ferro', '10 treinos antes das 7h', (s) => s.early, 10);
add('late_1', 'time', 'Moon', 'Coruja', 'Treine depois das 21h', (s) => s.late, 1);
add('late_10', 'time', 'Moon', 'Turno da noite', '10 treinos depois das 21h', (s) => s.late, 10);
add('lunch_5', 'time', 'Sun', 'Hora do almoço', '5 treinos entre 11h e 14h', (s) => s.lunch, 5);
add('weekend_1', 'time', 'PartyPopper', 'Fim de semana ativo', 'Treine num sábado ou domingo', (s) => s.weekend, 1);
add('weekend_10', 'time', 'PartyPopper', 'Sem folga', '10 treinos no fim de semana', (s) => s.weekend, 10);
add('sunday_5', 'time', 'Sparkles', 'Domingo é dia', '5 treinos aos domingos', (s) => s.sundays, 5);
add('monday_10', 'time', 'Zap', 'Segunda sem desculpa', '10 treinos às segundas', (s) => s.mondays, 10);
add('twice', 'time', 'Repeat', 'Dois num dia', 'Conclua 2 treinos no mesmo dia', (s) => (s.twiceDay ? 1 : 0), 1);
// variedade
add('legs_10', 'variety', 'Footprints', 'Dia de perna', '10 treinos de pernas', (s) => s.legs, 10);
add('legs_50', 'variety', 'Footprints', 'Pernas de aço', '50 treinos de pernas', (s) => s.legs, 50);
add('chest_10', 'variety', 'Shield', 'Peito de bronze', '10 treinos de peito', (s) => s.chest, 10);
add('back_10', 'variety', 'Mountain', 'Costas largas', '10 treinos de costas', (s) => s.back, 10);
add('arms_10', 'variety', 'BicepsFlexed', 'Braço forte', '10 treinos de braços', (s) => s.arms, 10);
add('shoulders_10', 'variety', 'Triangle', 'Ombros de Atlas', '10 treinos de ombros', (s) => s.shoulders, 10);
add('core_10', 'variety', 'Hexagon', 'Abdômen trincado', '10 treinos de core', (s) => s.core, 10);
add('regions_3', 'variety', 'Layers', 'Corpo inteiro', 'Treine 3 regiões diferentes', (s) => s.regions, 3);
add('regions_5', 'variety', 'Layers', 'Completo', 'Treine 5 regiões diferentes', (s) => s.regions, 5);
add('divisions_all', 'variety', 'Grid3x3', 'Ficha completa', 'Faça todas as divisões da sua ficha', (s) => (s.allDivisions ? 1 : 0), 1);
// resistência
add('long60_1', 'endurance', 'Timer', 'Uma hora', 'Treino de 60 minutos ou mais', (s) => s.long60, 1);
add('long60_10', 'endurance', 'Timer', 'Maratonista', '10 treinos de 60+ minutos', (s) => s.long60, 10);
add('long90_1', 'endurance', 'Hourglass', 'Noventa minutos', 'Treino de 90 minutos ou mais', (s) => s.long90, 1);
ladder('kcal', 'endurance', 'Flame', [[1000, 'bronze', 'Mil calorias'], [5000, 'prata', 'Forno ligado'], [10000, 'ouro', 'Dez mil calorias'], [25000, 'diamante', 'Fornalha'], [50000, 'lenda', 'Vulcão']], null, (g) => `Queime ${g.toLocaleString('pt-BR')} kcal somando os treinos`, (s) => s.kcal);
// presença e aulas
ladder('checkin', 'presence', 'QrCode', [[1, 'bronze', 'Presente'], [10, 'bronze', 'Rosto conhecido'], [50, 'prata', 'Da casa'], [100, 'ouro', 'Morador'], [250, 'diamante', 'Parte da mobília']], null, (g) => `${g} ${g === 1 ? 'entrada' : 'entradas'} com QR na recepção`, (s) => s.checkins);
ladder('class', 'presence', 'Users', [[1, 'bronze', 'Primeira aula'], [10, 'prata', 'Turma boa'], [25, 'ouro', 'Frequentador de aulas'], [50, 'diamante', 'Rei das aulas']], null, (g) => `Reserve ${g} ${g === 1 ? 'aula coletiva' : 'aulas coletivas'}`, (s) => s.classes);
// corpo
add('ass_1', 'body', 'ClipboardList', 'Ponto de partida', 'Faça sua primeira avaliação física', (s) => s.assessments, 1);
add('ass_3', 'body', 'ClipboardList', 'Acompanhando', 'Faça 3 avaliações físicas', (s) => s.assessments, 3);
add('ass_6', 'body', 'ClipboardCheck', 'Evolução medida', 'Faça 6 avaliações físicas', (s) => s.assessments, 6);
add('waist_2', 'body', 'Ruler', 'Cinturinha', 'Perca 2 cm de cintura', (s) => Math.max(0, Math.round(s.waistDrop * 10) / 10), 2);
add('waist_5', 'body', 'Ruler', 'Nova silhueta', 'Perca 5 cm de cintura', (s) => Math.max(0, Math.round(s.waistDrop * 10) / 10), 5);
add('arm_1', 'body', 'BicepsFlexed', 'Braço crescendo', 'Ganhe 1 cm de braço', (s) => Math.max(0, Math.round(s.armGain * 10) / 10), 1);
add('arm_2', 'body', 'BicepsFlexed', 'Manga apertada', 'Ganhe 2 cm de braço', (s) => Math.max(0, Math.round(s.armGain * 10) / 10), 2);
add('fat_2', 'body', 'Activity', 'Mais definido', 'Reduza 2% de gordura corporal', (s) => Math.max(0, Math.round(s.fatDrop * 10) / 10), 2);
add('weight_3', 'body', 'Scale', 'Transformação', 'Mude 3 kg de peso (para mais ou para menos)', (s) => Math.round(s.weightChange * 10) / 10, 3);
// social e ranking
add('ref_1', 'social', 'Gift', 'Trouxe um amigo', 'Indique 1 amigo que se matriculou', (s) => s.referrals, 1);
add('ref_3', 'social', 'Gift', 'Recrutador', 'Indique 3 amigos', (s) => s.referrals, 3);
add('ref_5', 'social', 'Megaphone', 'Embaixador', 'Indique 5 amigos', (s) => s.referrals, 5);
add('rank_in', 'social', 'BarChart3', 'Na disputa', 'Entre no ranking do mês', (s) => (s.inRanking ? 1 : 0), 1);
add('rank_top10', 'social', 'Medal', 'Top 10', 'Fique entre os 10 do ranking do mês', (s) => (s.rankPos && s.rankPos <= 10 ? 1 : 0), 1);
add('rank_top3', 'social', 'Medal', 'Pódio', 'Fique entre os 3 do ranking do mês', (s) => (s.rankPos && s.rankPos <= 3 ? 1 : 0), 1);
add('rank_1', 'social', 'Crown', 'Campeão do mês', 'Fique em 1º no ranking do mês', (s) => (s.rankPos === 1 ? 1 : 0), 1);
// tempo de casa
ladder('loyal', 'loyalty', 'Heart', [[1, 'bronze', 'Primeiro mês'], [3, 'bronze', 'Três meses'], [6, 'prata', 'Seis meses'], [12, 'ouro', 'Um ano de casa'], [24, 'diamante', 'Dois anos'], [36, 'lenda', 'Veterano']], null, (g) => `${g} ${g === 1 ? 'mês' : 'meses'} de academia`, (s) => s.months);
// especiais
add('comeback', 'special', 'RotateCcw', 'Voltei!', 'Volte a treinar depois de 14+ dias parado', (s) => s.comeback, 1);
add('birthday', 'special', 'Cake', 'Treino de aniversário', 'Treine no dia do seu aniversário', (s) => (s.onBirthday ? 1 : 0), 1);
add('newyear', 'special', 'PartyPopper', 'Virada fitness', 'Treine em 31/12 ou 1/1', (s) => (s.newYear ? 1 : 0), 1);
add('install', 'special', 'Smartphone', 'App na tela', 'Instale o app no celular', (s) => (s.installed ? 1 : 0), 1);
add('reminder', 'special', 'BellRing', 'Lembrete ligado', 'Escolha os dias do lembrete de treino no Perfil', (s) => (s.reminderOn ? 1 : 0), 1);

// nível de cada medalha quando não veio pela escada
B.forEach((b) => {
  if (!b.tier) b.tier = b.goal <= 1 ? 'bronze' : b.goal <= 5 ? 'prata' : b.goal <= 10 ? 'ouro' : 'diamante';
});
// ajustes finos
const setTier = (id, t) => {
  const b = B.find((x) => x.id === id);
  if (b) b.tier = t;
};
[['goal_1', 'prata'], ['goal_3', 'ouro'], ['goal_run3', 'ouro'], ['goal_run6', 'diamante'], ['goal_run12', 'lenda'], ['loaded_10', 'prata'], ['early_10', 'ouro'], ['late_10', 'ouro'], ['weekend_10', 'ouro'], ['legs_50', 'diamante'], ['long60_10', 'ouro'], ['ass_6', 'ouro'], ['waist_5', 'diamante'], ['arm_2', 'ouro'], ['fat_2', 'ouro'], ['weight_3', 'ouro'], ['ref_5', 'diamante'], ['rank_top10', 'prata'], ['rank_top3', 'ouro'], ['rank_1', 'lenda'], ['twice', 'prata'], ['comeback', 'prata'], ['birthday', 'ouro'], ['newyear', 'ouro']].forEach(([id, t]) => setTier(id, t));

export const BADGES = B;

export function evaluateBadges(stats) {
  return BADGES.map((b) => {
    const v = Number(b.value(stats)) || 0;
    const unlocked = v >= b.goal;
    return { ...b, current: Math.min(v, b.goal), progress: Math.min(1, v / b.goal), unlocked };
  });
}

export function levelOf(xp) {
  let i = 0;
  while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1].xp) i += 1;
  const cur = LEVELS[i];
  const next = LEVELS[i + 1] || null;
  return { index: i + 1, name: cur.name, xp, from: cur.xp, to: next?.xp ?? cur.xp, next: next?.name || null, pct: next ? (xp - cur.xp) / (next.xp - cur.xp) : 1 };
}

export function summarize(badges) {
  const unlocked = badges.filter((b) => b.unlocked);
  const xp = unlocked.reduce((a, b) => a + TIERS[b.tier].xp, 0);
  const nextUp = badges
    .filter((b) => !b.unlocked && b.progress > 0)
    .sort((a, b) => b.progress - a.progress)
    .slice(0, 3);
  return { unlocked, total: badges.length, xp, level: levelOf(xp), nextUp };
}
