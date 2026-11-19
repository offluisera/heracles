// Tarefas diárias no servidor (antes dependiam de alguém abrir a tela).
//  - licenseDailySweep (03:00): trial/ativa vencida -> atrasada; atrasada há 15+ dias -> suspensa
//  - studentsDailySweep (03:30): marca alunos sumidos há 10+ dias (radar anti-evasão)
//  - auditCleanup (domingo 04:00): mantém só os últimos 180 dias do registro
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { db, REGION, TZ, todayISO, diffDays, logAction } from './lib/core.js';

const SUSPEND_AFTER = 15; // dias atrasada até suspender
const MISSING_DAYS = 10;

export const licenseDailySweep = onSchedule({ schedule: 'every day 03:00', timeZone: TZ, region: REGION }, async () => {
  const today = todayISO();
  const snap = await db.collection('academies').where('status', 'in', ['active', 'trial', 'overdue']).get();
  const batch = db.batch();
  const changes = [];
  snap.forEach((doc) => {
    const a = doc.data();
    if (!a.due_date) return;
    const late = diffDays(a.due_date, today); // >0 = dias depois do vencimento
    const tolerance = Number(a.tolerance_days || 0);
    let next = null;
    if ((a.status === 'active' || a.status === 'trial') && late > tolerance) next = 'overdue';
    else if (a.status === 'overdue' && late > SUSPEND_AFTER) next = 'suspended';
    if (next) {
      batch.update(doc.ref, { status: next, status_changed_at: new Date().toISOString() });
      changes.push({ id: doc.id, name: a.name, from: a.status, to: next });
    }
  });
  if (!changes.length) return;
  await batch.commit();
  for (const c of changes) {
    await logAction('academy_status', { academy_id: c.id, academy_name: c.name, status: c.to, auto: true });
  }
});

export const studentsDailySweep = onSchedule({ schedule: 'every day 03:30', timeZone: TZ, region: REGION }, async () => {
  const today = todayISO();
  const snap = await db.collectionGroup('students').get();
  let batch = db.batch();
  let n = 0;
  for (const doc of snap.docs) {
    const s = doc.data();
    const last = s.last_workout_at ? String(s.last_workout_at).slice(0, 10) : null;
    const missing = last ? diffDays(last, today) >= MISSING_DAYS : false;
    if (Boolean(s.is_missing) !== missing) {
      batch.update(doc.ref, { is_missing: missing });
      if (++n % 400 === 0) {
        await batch.commit();
        batch = db.batch();
      }
    }
  }
  if (n % 400) await batch.commit();
});

export const auditCleanup = onSchedule({ schedule: 'every sunday 04:00', timeZone: TZ, region: REGION }, async () => {
  const cutoff = new Date(Date.now() - 180 * 86400000).toISOString();
  const old = await db.collection('audit_log').where('at', '<', cutoff).limit(450).get();
  if (old.empty) return;
  const batch = db.batch();
  old.forEach((d) => batch.delete(d.ref));
  await batch.commit();
});
