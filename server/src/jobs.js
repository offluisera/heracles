// Rotinas do HERACLES. Mesma regra das Cloud Functions (functions/src) e da rotina do painel master.
import { db, todayISO, addDaysISO, diffDays, logAction, log } from './core.js';
import * as asaas from './asaas.js';
import { backupRun } from './backup.js';

const SUSPEND_AFTER = 15; // dias atrasada até suspender
const DAYS_BEFORE = 5; // cobrança sai 5 dias antes do vencimento

// Uma chave por ambiente: trocar BILLING_ENV não apaga a outra.
const ENV = () => (process.env.BILLING_ENV === 'production' ? 'production' : 'sandbox');
const KEY = () => (ENV() === 'production' ? process.env.ASAAS_API_KEY : process.env.ASAAS_API_KEY_SANDBOX) || '';

export const billing = {
  enabled: () => process.env.BILLING_ENABLED === 'true' && Boolean(KEY()),
  hasKey: () => Boolean(KEY()),
  env: ENV,
  cfg: () => ({ env: ENV(), apiKey: KEY() }),
};

// trial/ativa vencida além da tolerância -> atrasada; atrasada há 15+ dias -> suspensa
export async function licenseSweep() {
  const today = todayISO();
  const now = new Date().toISOString();
  const snap = await db.collection('academies').where('status', 'in', ['active', 'trial', 'overdue']).get();
  let n = 0;
  for (const doc of snap.docs) {
    const a = doc.data();
    if (a.internal === true || !a.due_date) continue; // conta interna de teste: licença não muda
    const late = diffDays(a.due_date, today);
    const tolerance = Number(a.tolerance_days || 0);
    let next = null;
    if ((a.status === 'active' || a.status === 'trial') && late > tolerance) next = 'overdue';
    else if (a.status === 'overdue' && late > SUSPEND_AFTER) next = 'suspended';
    if (!next) continue;
    await doc.ref.update({ status: next, status_changed_at: now, ...(next === 'suspended' ? { churned_at: now } : {}) });
    await logAction('academy_status', { academy_id: doc.id, academy_name: a.name, status: next, auto: true });
    n++;
  }
  log(`licenças: ${n} mudança(s)`);
}

// mantém só os últimos 180 dias do registro
export async function auditCleanup() {
  const cutoff = new Date(Date.now() - 180 * 86400000).toISOString();
  let total = 0;
  for (;;) {
    const old = await db.collection('audit_log').where('at', '<', cutoff).limit(400).get();
    if (old.empty) break;
    const batch = db.batch();
    old.forEach((d) => batch.delete(d.ref));
    await batch.commit();
    total += old.size;
  }
  log(`registro: ${total} apagado(s)`);
}

// 1 fatura por ciclo (id fixo: não duplica se rodar 2x)
export async function chargeAcademy(acadSnap, today = todayISO()) {
  const academy = { id: acadSnap.id, ...acadSnap.data() };
  if (academy.internal === true) throw new Error('academia interna (teste): não é cobrada');
  const invoiceId = `inv_${academy.id}_${academy.due_date}`;
  const invRef = db.collection('saas_invoices').doc(invoiceId);
  if ((await invRef.get()).exists) return null;

  const invoice = {
    id: invoiceId,
    academy_id: academy.id,
    academy_name: academy.name,
    saas_plan: academy.saas_plan,
    amount: Number(academy.monthly_fee || 0),
    status: 'pending',
    created_at: today,
    due_date: academy.due_date,
    paid_at: null,
    source: 'auto',
  };
  if (!(invoice.amount > 0)) throw new Error('mensalidade da academia está zerada');
  if (!String(academy.cnpj || '').replace(/\D/g, '')) throw new Error('academia sem CNPJ/CPF (o Asaas exige)');

  const customerId = await asaas.ensureCustomer(billing.cfg(), academy);
  if (customerId !== academy.billing_customer_id) await acadSnap.ref.update({ billing_customer_id: customerId });
  const charge = await asaas.createCharge(billing.cfg(), { customerId, invoice });
  await invRef.set({ ...invoice, ...charge, provider: 'asaas' });
  await logAction('billing_charge_created', { academy_id: academy.id, academy_name: academy.name, invoice_id: invoiceId, amount: invoice.amount });
  return invoiceId;
}

// gera fatura + cobrança no Asaas para quem vence nos próximos 5 dias
export async function billingRun() {
  if (!billing.enabled()) return log('cobrança: desligada (BILLING_ENABLED/ASAAS_API_KEY)');
  const today = todayISO();
  const limit = addDaysISO(today, DAYS_BEFORE);
  const snap = await db.collection('academies').where('status', 'in', ['active', 'overdue']).get();
  let created = 0;
  for (const acad of snap.docs) {
    if (acad.data().internal === true) continue; // conta interna de teste: nunca cobra
    const due = acad.data().due_date;
    if (!due || due > limit) continue;
    try {
      if (await chargeAcademy(acad, today)) created++;
    } catch (err) {
      log('cobrança falhou', acad.id, err.message);
      await logAction('billing_charge_failed', { academy_id: acad.id, academy_name: acad.data().name, reason: String(err.message).slice(0, 200) });
    }
  }
  log(`cobrança: ${created} fatura(s) criada(s)`);
}

// evento do Asaas já validado -> fatura paga/atrasada + licença renovada
export async function applyPaymentEvent(evt) {
  const invRef = db.collection('saas_invoices').doc(evt.invoiceId);
  let changed = false;
  await db.runTransaction(async (tx) => {
    const inv = await tx.get(invRef);
    if (!inv.exists) return;
    const data = inv.data();
    if (evt.status === 'paid' && data.status !== 'paid') {
      const acadRef = db.collection('academies').doc(data.academy_id);
      const acad = await tx.get(acadRef);
      tx.update(invRef, { status: 'paid', paid_at: new Date().toISOString(), paid_amount: evt.amount ?? data.amount });
      if (acad.exists) {
        // renova a partir do vencimento do ciclo (ou de hoje, se estava muito atrasada)
        const today = todayISO();
        const base = diffDays(acad.data().due_date, today) > SUSPEND_AFTER ? today : acad.data().due_date;
        tx.update(acadRef, { status: 'active', due_date: addDaysISO(base, 30) });
      }
      changed = true;
    } else if (evt.status === 'overdue' && data.status === 'pending') {
      tx.update(invRef, { status: 'overdue' });
      changed = true;
    } else if (evt.status === 'canceled' && ['pending', 'overdue'].includes(data.status)) {
      // cobrança apagada no Asaas: fatura cancelada, licença não muda
      tx.update(invRef, { status: 'canceled', canceled_at: new Date().toISOString() });
      changed = true;
    }
  });
  if (changed) await logAction(`billing_${evt.status}`, { invoice_id: evt.invoiceId, charge_id: evt.chargeId });
  return changed;
}

export const JOBS = { billing: billingRun, licenses: licenseSweep, audit: auditCleanup, backup: backupRun };
