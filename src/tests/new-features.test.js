import { describe, it, expect } from 'vitest';
import { cycleStatus, buildNextPhase, rotateSheet, feelingSummary } from '../utils/workoutCycle';
import { bookingForCheckin } from '../utils/classSchedule';
import { churnStats, revenueByAcademy, lastMonths } from '../lib/saasMetrics';
import { multiUnitError } from '../lib/license';
import { buildExerciseCatalog } from '../lib/exerciseCatalog';
import { RE2JS } from '../lib/re2js-lite';

const catalog = buildExerciseCatalog();

describe('ciclo da ficha', () => {
  const sheet = {
    id: 'sheet_1',
    student_id: 'stu_1',
    cycle_weeks: 6,
    cycle_start: '2026-10-01',
    divisions: {
      A: [
        { id: 'a1', exercise_name: 'Supino Inclinado com Halteres', muscle_group: 'Peitoral Superior', sets: 4, reps: '8 a 10', weight_kg: '32' },
        { id: 'a2', exercise_name: 'Rosca Direta com Barra', muscle_group: 'Bíceps', sets: 3, reps: '10', weight_kg: '20' },
      ],
    },
  };

  it('sem semanas = desligado', () => {
    expect(cycleStatus({ ...sheet, cycle_weeks: 0 }).enabled).toBe(false);
  });
  it('conta os dias até a troca', () => {
    const c = cycleStatus(sheet, '2026-11-05');
    expect(c.endsAt).toBe('2026-11-12');
    expect(c.daysLeft).toBe(7);
    expect(c.due).toBe(false);
    expect(cycleStatus(sheet, '2026-11-12').due).toBe(true);
  });
  it('variação troca por exercício do mesmo grupo, mantém séries e zera a carga', () => {
    const next = buildNextPhase(sheet.divisions, catalog, 2);
    const [n1, n2] = next.A;
    expect(n1.exercise_name).not.toBe('Supino Inclinado com Halteres');
    expect(catalog.find((c) => c.name === n1.exercise_name).muscle_group).toBe('Peitoral');
    expect(n1.sets).toBe(4);
    expect(n1.weight_kg).toBe('');
    expect(catalog.find((c) => c.name === n2.exercise_name).muscle_group).toBe('Bíceps');
    // a mesma fase gera sempre a mesma variação
    expect(buildNextPhase(sheet.divisions, catalog, 2).A[0].exercise_name).toBe(n1.exercise_name);
  });
  it('rotateSheet sobe a fase, recomeça o ciclo e guarda a fase anterior', () => {
    const r = rotateSheet(sheet, catalog, '2026-11-12');
    expect(r.phase).toBe(2);
    expect(r.cycle_start).toBe('2026-11-12');
    expect(r.history[0].divisions.A[0].exercise_name).toBe('Supino Inclinado com Halteres');
    expect(r.rotated_auto).toBe(true);
  });
  it('usa a próxima fase preparada pelo professor', () => {
    const prepared = { A: [{ id: 'p1', exercise_name: 'Crucifixo', sets: 3 }] };
    const r = rotateSheet({ ...sheet, next_divisions: prepared }, catalog, '2026-11-12');
    expect(r.divisions).toEqual(prepared);
    expect(r.next_divisions).toBe(null);
    expect(r.rotated_auto).toBe(false);
  });
});

describe('fácil / difícil', () => {
  const log = (feeling, day) => ({ student_id: 's', feeling, completed_at: `2026-11-${String(day).padStart(2, '0')}T10:00:00Z` });
  it('3 fáceis seguidos sugerem subir a carga', () => {
    const f = feelingSummary([log('facil', 3), log('facil', 2), log('facil', 1)], 's');
    expect(f.tip).toMatch(/subir a carga/);
  });
  it('3 difíceis seguidos sugerem baixar', () => {
    const f = feelingSummary([log('dificil', 3), log('dificil', 2), log('dificil', 1), log('facil', 0o1)], 's');
    expect(f.tip).toMatch(/baixar/);
  });
  it('sem avaliação não mostra nada', () => {
    expect(feelingSummary([{ student_id: 's', completed_at: 'x' }], 's').total).toBe(0);
  });
});

describe('presença na aula pela recepção', () => {
  const classes = [{ id: 'spin', start: '19:00', duration_min: 45 }];
  const bookings = [{ id: 'spin_2026-11-19_s1', class_id: 'spin', date: '2026-11-19', start: '19:00', student_id: 's1' }];
  it('vale de 1 h antes até o fim da aula', () => {
    expect(bookingForCheckin(bookings, classes, 's1', new Date(2026, 10, 19, 18, 10))?.id).toBe('spin_2026-11-19_s1');
    expect(bookingForCheckin(bookings, classes, 's1', new Date(2026, 10, 19, 19, 40))?.id).toBe('spin_2026-11-19_s1');
    expect(bookingForCheckin(bookings, classes, 's1', new Date(2026, 10, 19, 17, 30))).toBe(null);
    expect(bookingForCheckin(bookings, classes, 's1', new Date(2026, 10, 19, 20, 0))).toBe(null);
  });
  it('não pega reserva de outro aluno ou de outro dia', () => {
    expect(bookingForCheckin(bookings, classes, 's2', new Date(2026, 10, 19, 19, 0))).toBe(null);
    expect(bookingForCheckin(bookings, classes, 's1', new Date(2026, 10, 20, 19, 0))).toBe(null);
  });
});

describe('receita e churn', () => {
  const academies = [
    { id: 'a', name: 'A', status: 'active', monthly_fee: 200, created_at: '2026-05-19T00:00:00Z' },
    { id: 'b', name: 'B', status: 'overdue', monthly_fee: 100, created_at: '2026-11-02T00:00:00Z' },
    { id: 'c', name: 'C', status: 'suspended', monthly_fee: 100, created_at: '2026-01-10T00:00:00Z', churned_at: '2026-11-09T10:00:00Z' },
    { id: 'd', name: 'D', status: 'trial', monthly_fee: 300, created_at: '2026-11-10T00:00:00Z' },
  ];
  const invoices = [
    { academy_id: 'a', status: 'paid', amount: 200, paid_at: '2026-10-05T10:00:00Z' },
    { academy_id: 'a', status: 'paid', amount: 200, paid_at: '2026-11-05T10:00:00Z' },
    { academy_id: 'b', status: 'pending', amount: 100 },
  ];
  it('MRR conta só quem paga (ativa e atrasada)', () => {
    const s = churnStats(academies, invoices, '2026-11-19');
    expect(s.mrr).toBe(300);
    expect(s.churned30.map((a) => a.id)).toEqual(['c']);
    expect(s.logoChurn).toBeCloseTo(1 / 3);
    expect(s.revenueChurn).toBeCloseTo(100 / 400);
    expect(s.thisMonth.newMrr).toBe(100); // B entrou em novembro (trial não conta)
    expect(s.thisMonth.lostMrr).toBe(100);
    expect(s.thisMonth.received).toBe(200);
  });
  it('quanto cada academia rende', () => {
    const r = revenueByAcademy(academies, invoices, '2026-11-19');
    const a = r.find((x) => x.id === 'a');
    expect(a.paidTotal).toBe(400);
    expect(a.months).toBe(6);
    expect(r.find((x) => x.id === 'b').open).toBe(100);
    expect(r[0].id).toBe('a');
  });
  it('lastMonths vira o ano', () => {
    expect(lastMonths(3, '2026-01-15')).toEqual(['2025-11', '2025-12', '2026-01']);
  });
});

describe('várias unidades', () => {
  it('só o plano Olympus libera', () => {
    expect(multiUnitError({ name: 'X', saas_plan: 'titan' }, ['y'])).toMatch(/Olympus/);
    expect(multiUnitError({ name: 'X', saas_plan: 'olympus' }, ['y'])).toBe(null);
    expect(multiUnitError({ name: 'X', saas_plan: 'titan' }, [])).toBe(null);
  });
});

describe('re2js leve (Firestore)', () => {
  it('test e matches', () => {
    expect(RE2JS.compile('ab+').test('xxabbb')).toBe(true);
    expect(RE2JS.compile('ab+').matches('xxabbb')).toBe(false);
    expect(RE2JS.compile('ab+').matches('abbb')).toBe(true);
  });
});
