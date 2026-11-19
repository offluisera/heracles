// Ranking de frequência do mês (só alunos que escolheram participar).
// Cada aluno participante tem um registro academies/{id}/ranking/{alunoId} com o nome curto e os treinos do mês.

export const monthKeyNow = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

// "Gabriel Costa Almeida" → "Gabriel C." (não expõe o nome completo)
export const shortName = (name = '') => {
  const p = String(name).trim().split(/\s+/);
  return p.length > 1 ? `${p[0]} ${p[p.length - 1][0]}.` : p[0] || 'Aluno';
};

export function rankingFor(entries = [], student, month = monthKeyNow()) {
  const list = entries
    .filter((e) => e.academy_id === student?.academy_id && e.month_key === month && e.opt_in !== false)
    .sort((a, b) => b.workouts - a.workouts || (b.streak || 0) - (a.streak || 0) || String(a.updated_at).localeCompare(String(b.updated_at)));
  let pos = 0;
  let last = null;
  const ranked = list.map((e, i) => {
    if (e.workouts !== last) pos = i + 1;
    last = e.workouts;
    return { ...e, position: pos };
  });
  const me = ranked.find((e) => e.student_id === student?.id) || null;
  return { list: ranked, me, month };
}
