// Base compartilhada das Functions: Admin SDK, datas no fuso de São Paulo, registro de ações.
import { initializeApp, getApps } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import { HttpsError } from 'firebase-functions/v2/https';

if (!getApps().length) initializeApp();

export const db = getFirestore();
export const auth = getAuth();
export { FieldValue };

export const REGION = 'southamerica-east1';
export const TZ = 'America/Sao_Paulo';

// "hoje" como YYYY-MM-DD no fuso de São Paulo (as datas do app são só dia, sem hora)
export function todayISO(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

export function addDaysISO(iso, days) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + Number(days));
  return d.toISOString().slice(0, 10);
}

export function diffDays(fromISO, toISO) {
  return Math.round((new Date(`${toISO}T12:00:00Z`) - new Date(`${fromISO}T12:00:00Z`)) / 86400000);
}

// Registro de ações (mesmo formato do painel master: coleção audit_log)
export async function logAction(action, detail = {}, actor = null) {
  const id = `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  await db.collection('audit_log').doc(id).set({
    id,
    at: new Date().toISOString(),
    action,
    actor_id: actor?.uid ?? null,
    actor_name: actor?.name ?? 'Sistema',
    ...detail,
  });
}

// Guardas para as funções chamáveis
export function requireMaster(request) {
  const t = request.auth?.token;
  if (!t) throw new HttpsError('unauthenticated', 'Faça login.');
  if (t.role !== 'super_admin') throw new HttpsError('permission-denied', 'Só o master pode fazer isso.');
  return { uid: request.auth.uid, name: t.name || t.email || 'Master' };
}

export const ROLES_STAFF = ['super_admin', 'gym_admin', 'instructor'];
