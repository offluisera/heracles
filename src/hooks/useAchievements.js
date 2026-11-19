// Conquistas do aluno logado (ou do aluno em prévia) + medalhas novas ainda não vistas
import { useMemo } from 'react';
import { useHeracles } from '../context/HeraclesContext';
import { buildStats, evaluateBadges, summarize } from '../lib/achievements';
import { rankingFor } from '../lib/ranking';

const SEEN_KEY = (id) => `heracles_badges_seen_${id}`;

export function readSeen(studentId) {
  try {
    const raw = localStorage.getItem(SEEN_KEY(studentId));
    return raw ? new Set(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}
export function markSeen(studentId, ids) {
  try {
    localStorage.setItem(SEEN_KEY(studentId), JSON.stringify([...ids]));
  } catch {
    /* sem armazenamento: o aviso pode repetir */
  }
}

export function useAchievements(student) {
  const { store, getStudentWorkoutSheet } = useHeracles();
  return useMemo(() => {
    if (!student) return null;
    const logs = (store?.workout_logs || []).filter((l) => l.student_id === student.id);
    const checkins = (store?.checkins || []).filter((c) => c.student_id === student.id);
    const assessments = (store?.assessments || []).filter((a) => a.student_id === student.id);
    const sheet = getStudentWorkoutSheet ? getStudentWorkoutSheet(student.id) : null;
    const ranking = rankingFor(store?.ranking || [], student);
    const stats = buildStats({ student, logs, checkins, assessments, sheet, ranking: ranking.me });
    const badges = evaluateBadges(stats);
    return { stats, badges, ranking, ...summarize(badges) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student, store?.workout_logs, store?.checkins, store?.assessments, store?.ranking, store?.workout_sheets]);
}
