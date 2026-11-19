// Cobrança automática das academias (licença do SaaS).
//  - billingDailyRun (todo dia 06:00): gera fatura + cobrança 5 dias antes do vencimento
//  - billingWebhook (HTTPS): o gateway avisa que pagou -> fatura paga + licença renovada
//  - createChargeNow (master): gera a cobrança na hora, pelo painel
// Fica DESLIGADO até BILLING_ENABLED=true (assim dá para publicar as outras funções antes).
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { onRequest, onCall, HttpsError } from 'firebase-functions/v2/https';
import { defineSecret, defineString } from 'firebase-functions/params';
import { db, REGION, TZ, todayISO, addDaysISO, diffDays, logAction, requireMaster } from './lib/core.js';
import * as asaas from './billing/asaas.js';

const BILLING_ENABLED = defineString('BILLING_ENABLED', { default: 'false' });
const BILLING_ENV = defineString('BILLING_ENV', { default: 'sandbox' }); // sandbox | production
const ASAAS_API_KEY = defineSecret('ASAAS_API_KEY');
const ASAAS_WEBHOOK_TOKEN = defineSecret('ASAAS_WEBHOOK_TOKEN');

const DAYS_BEFORE = 5; // cobrança sai 5 dias antes do vencimento
const provider = asaas;
const enabled = () => BILLING_ENABLED.value() === 'true';
const cfg = () => ({ env: BILLING_ENV.value(), apiKey: ASAAS_API_KEY.value() });

async function chargeAcademy(acadSnap, today) {
  const academy = { id: acadSnap.id, ...acadSnap.data() };
  const cycleDue = academy.due_date;
  const invoiceId = `inv_${academy.id}_${cycleDue}`; // 1 fatura por ciclo (não duplica)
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
    due_date: cycleDue,
    paid_at: null,
    source: 'auto',
  };
  const customerId = await provider.ensureCustomer(cfg(), academy);
  if (customerId !== academy.billing_customer_id) await acadSnap.ref.update({ billing_customer_id: customerId });
  const charge = await provider.createCharge(cfg(), { customerId, invoice });
  await invRef.set({ ...invoice, ...charge, provider: 'asaas' });
  await logAction('billing_charge_created', { academy_id: academy.id, academy_name: academy.name, invoice_id: invoiceId, amount: invoice.amount });
  return invoiceId;
}

export const billingDailyRun = onSchedule(
  { schedule: 'every day 06:00', timeZone: TZ, region: REGION, secrets: [ASAAS_API_KEY] },
  async () => {
    if (!enabled()) return;
    const today = todayISO();
    const limit = addDaysISO(today, DAYS_BEFORE);
    const snap = await db.collection('academies').where('status', 'in', ['active', 'overdue']).get();
    for (const acad of snap.docs) {
      const due = acad.data().due_date;
      if (!due || due > limit) continue;
      try {
        await chargeAcademy(acad, today);
      } catch (err) {
        console.error('cobrança falhou', acad.id, err.message);
        await logAction('billing_charge_failed', { academy_id: acad.id, academy_name: acad.data().name, reason: err.message.slice(0, 200) });
      }
    }
  }
);

export const createChargeNow = onCall({ region: REGION, secrets: [ASAAS_API_KEY] }, async (request) => {
  const actor = requireMaster(request);
  if (!enabled()) throw new HttpsError('failed-precondition', 'Cobrança automática está desligada (BILLING_ENABLED).');
  const acad = await db.collection('academies').doc(String(request.data?.academyId || '')).get();
  if (!acad.exists) throw new HttpsError('not-found', 'Academia não encontrada.');
  const id = await chargeAcademy(acad, todayISO());
  await logAction('billing_charge_manual', { academy_id: acad.id, academy_name: acad.data().name, invoice_id: id }, actor);
  return { invoiceId: id };
});

export const billingWebhook = onRequest(
  { region: REGION, secrets: [ASAAS_WEBHOOK_TOKEN], cors: false },
  async (req, res) => {
    if (req.method !== 'POST') return res.status(405).send('Método não permitido');
    const evt = provider.parseWebhook(req, ASAAS_WEBHOOK_TOKEN.value());
    if (!evt.ok) return res.status(401).send('Não autorizado');
    if (!evt.invoiceId || !evt.status) return res.status(200).send('Ignorado');

    const invRef = db.collection('saas_invoices').doc(evt.invoiceId);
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
          const base = diffDays(acad.data().due_date, today) > 15 ? today : acad.data().due_date;
          tx.update(acadRef, { status: 'active', due_date: addDaysISO(base, 30) });
        }
      } else if (evt.status === 'overdue' && data.status === 'pending') {
        tx.update(invRef, { status: 'overdue' });
      }
    });
    await logAction(evt.status === 'paid' ? 'billing_paid' : 'billing_overdue', { invoice_id: evt.invoiceId, charge_id: evt.chargeId });
    return res.status(200).send('OK');
  }
);
