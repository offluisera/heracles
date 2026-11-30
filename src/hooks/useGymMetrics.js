// src/hooks/useGymMetrics.js
import { useMemo } from 'react';
import { useHeracles } from '../context/HeraclesContext';
import { evaluateStudentSemaphore } from '../utils/semaphore';
import { getTodayISO } from '../utils/formatters';
import { addMoney } from '../utils/money';

const weekOfMonth = (iso) => {
  if (!iso) return 0;
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return 0;
    return Math.min(3, Math.floor((d.getDate() - 1) / 7)); // 0..3
  } catch {
    return 0;
  }
};

export function useGymMetrics() {
  const { store, session } = useHeracles();

  return useMemo(() => {
    const academyId = session?.academyId || 'acad_olympus';
    const academy =
      (store?.academies || []).find((a) => a.id === academyId) ||
      (store?.academies || [])[0] || {
        id: academyId,
        name: 'Academia Olympus',
        tolerance_days: 3,
        monthly_goal: 42000,
      };

    const tolerance = Number(academy?.tolerance_days ?? 0);
    const monthKey = getTodayISO().slice(0, 7);

    const students = (store?.students || [])
      .filter((s) => s.academy_id === academyId && s.active !== false)
      .map((s) => ({ ...s, sem: evaluateStudentSemaphore(s, tolerance) }));

    const pays = (store?.payments || []).filter(
      (p) => p.academy_id === academyId && p.month_key === monthKey
    );
    const exps = (store?.expenses || []).filter(
      (e) => e.academy_id === academyId && e.month_key === monthKey
    );

    const weeklyRevenue = [0, 0, 0, 0];
    const weeklyExpenses = [0, 0, 0, 0];

    pays.forEach((p) => {
      const w = weekOfMonth(p.paid_at);
      weeklyRevenue[w] += Number(p.amount || 0);
    });

    exps.forEach((e) => {
      const w = weekOfMonth(e.paid_at);
      weeklyExpenses[w] += Number(e.amount || 0);
    });

    const revenue = weeklyRevenue.reduce((a, b) => a + b, 0);
    const expenses = weeklyExpenses.reduce((a, b) => a + b, 0);

    const by = (k) => students.filter((s) => s.sem.paymentStatus === k);
    const sum = (arr) => arr.reduce(addMoney('plan_price'), 0);

    const missing = students
      .filter((s) => s.sem.isMissing10d)
      .sort((a, b) => b.sem.daysSinceWorkout - a.sem.daysSinceWorkout);

    const workoutRequests = students.filter((s) => s.workout_request);

    // Agrupamento por plano
    const planCounts = {};
    students.forEach((s) => {
      const pName = s.plan_name || 'Geral';
      planCounts[pName] = (planCounts[pName] || 0) + 1;
    });

    return {
      academy,
      students,
      revenue,
      expenses,
      profit: revenue - expenses,
      weeklyRevenue,
      weeklyExpenses,
      counts: {
        all: students.length,
        ok: by('ok').length,
        expiring: by('expiring').length,
        overdue: by('overdue').length,
        missing: missing.length,
        requests: workoutRequests.length,
      },
      amounts: {
        overdue: sum(by('overdue')),
        expiring: sum(by('expiring')),
      },
      missing,
      workoutRequests,
      planCounts,
      goal: Number(academy?.monthly_goal || 42000),
      monthKey,
    };
  }, [
    store?.students,
    store?.payments,
    store?.expenses,
    store?.academies,
    session?.academyId,
  ]);
}
