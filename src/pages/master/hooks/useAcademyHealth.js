// Saúde das academias: último acesso da equipe e alunos ativos / que treinaram nos últimos 30 dias.
// Modo demo: conta pelos alunos carregados. Login real: o master não baixa os alunos de todas as
// academias, então usa contagens no servidor (1 leitura por contagem, sem trazer os documentos).
import { useCallback, useEffect, useMemo, useState } from 'react';
import { collection, getCountFromServer, query, where } from 'firebase/firestore';
import { db } from '../../../lib/firebase';

export const IDLE_LOGIN_DAYS = 7;
const DAY = 86400000;
const since30 = () => new Date(Date.now() - 30 * DAY).toISOString();

async function countStudents(academyId) {
  const col = collection(db, 'academies', academyId, 'students');
  const [all, ended, trained] = await Promise.all([
    getCountFromServer(col),
    getCountFromServer(query(col, where('active', '==', false))),
    getCountFromServer(query(col, where('last_workout_at', '>=', since30()))),
  ]);
  return {
    active: all.data().count - ended.data().count,
    trained30: trained.data().count,
  };
}

export function useAcademyHealth({ academies = [], users = [], students = [], realAuth = false }) {
  const [remote, setRemote] = useState({});
  const [loading, setLoading] = useState(false);
  const [checkedAt, setCheckedAt] = useState(null);

  const refresh = useCallback(async () => {
    if (!realAuth || !db || academies.length === 0) return;
    setLoading(true);
    const entries = await Promise.all(
      academies.map((a) =>
        countStudents(a.id)
          .then((c) => [a.id, c])
          .catch(() => [a.id, null])
      )
    );
    setRemote(Object.fromEntries(entries));
    setCheckedAt(new Date());
    setLoading(false);
  }, [realAuth, academies.map((a) => a.id).join('|')]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    refresh();
  }, [refresh]);

  const rows = useMemo(() => {
    const cutoff = since30();
    return academies
      .map((a) => {
        const logins = users
          .filter((u) => u.academy_id === a.id && u.role !== 'student' && u.active !== false)
          .map((u) => u.last_login_at)
          .concat(a.last_staff_login_at)
          .filter(Boolean)
          .sort();
        const lastLogin = logins[logins.length - 1] || null;
        const daysSinceLogin = lastLogin ? Math.floor((Date.now() - Date.parse(lastLogin)) / DAY) : null;

        let active = null;
        let trained30 = null;
        if (realAuth) {
          active = remote[a.id]?.active ?? null;
          trained30 = remote[a.id]?.trained30 ?? null;
        } else {
          const list = students.filter((s) => s.academy_id === a.id && s.active !== false);
          if (list.length === 0 && Number(a.active_students_count) > 0) {
            // demo: academias de exemplo só têm o número, sem os alunos
            active = Number(a.active_students_count);
          } else {
            active = list.length;
            trained30 = list.filter((s) => s.last_workout_at && s.last_workout_at >= cutoff).length;
          }
        }
        const engagement = active && trained30 !== null ? Math.round((trained30 / active) * 100) : null;
        const idle = daysSinceLogin === null || daysSinceLogin >= IDLE_LOGIN_DAYS;
        return { ...a, lastLogin, daysSinceLogin, active, trained30, engagement, idle };
      })
      .sort((x, y) => Number(y.idle) - Number(x.idle) || (y.daysSinceLogin ?? 9999) - (x.daysSinceLogin ?? 9999));
  }, [academies, users, students, remote, realAuth]);

  return {
    rows,
    idleCount: rows.filter((r) => r.idle && r.status !== 'suspended').length,
    loading,
    refresh: realAuth ? refresh : null,
    checkedAt,
  };
}
