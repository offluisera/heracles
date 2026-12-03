// Base do worker: Admin SDK (conta de serviço), datas no fuso de São Paulo, registro de ações.
import { readFileSync } from 'node:fs';
import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const SA_PATH = process.env.GOOGLE_APPLICATION_CREDENTIALS || '/run/secrets/service-account.json';
if (!getApps().length) initializeApp({ credential: cert(JSON.parse(readFileSync(SA_PATH, 'utf8'))) });

export const db = getFirestore();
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

// Mesmo formato do painel master (coleção audit_log)
export async function logAction(action, detail = {}) {
  const id = `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  await db.collection('audit_log').doc(id).set({
    id,
    at: new Date().toISOString(),
    action,
    actor_id: null,
    actor_name: 'Sistema',
    ...detail,
  });
}

export const log = (...args) => console.log(new Date().toISOString(), ...args);
