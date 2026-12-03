// Adaptador do Asaas (cópia de functions/src/billing/asaas.js: as Functions não rodam no plano Spark).
// Docs: https://docs.asaas.com  ·  sandbox: https://sandbox.asaas.com
// Para trocar de gateway, crie outro arquivo com as mesmas 3 funções e mude BILLING_PROVIDER.

const BASE = {
  sandbox: 'https://api-sandbox.asaas.com/v3',
  production: 'https://api.asaas.com/v3',
};

async function call(env, apiKey, method, path, body) {
  const res = await fetch(`${BASE[env] || BASE.sandbox}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', access_token: apiKey, 'User-Agent': 'heracles-saas' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = json?.errors?.map((e) => e.description).join('; ') || `HTTP ${res.status}`;
    throw new Error(`Asaas: ${msg}`);
  }
  return json;
}

// Cliente da cobrança = a academia (dono). Guarda o id para não duplicar.
export async function ensureCustomer({ env, apiKey }, academy) {
  if (academy.billing_customer_id) return academy.billing_customer_id;
  const doc = String(academy.cnpj || '').replace(/\D/g, '');
  const c = await call(env, apiKey, 'POST', '/customers', {
    name: academy.name,
    cpfCnpj: doc || undefined,
    email: academy.owner_email || undefined,
    mobilePhone: String(academy.owner_phone || '').replace(/\D/g, '') || undefined,
    externalReference: academy.id,
    notificationDisabled: false,
  });
  return c.id;
}

// Cria a cobrança. billingType UNDEFINED = a academia escolhe PIX, boleto ou cartão no link.
export async function createCharge({ env, apiKey }, { customerId, invoice }) {
  const p = await call(env, apiKey, 'POST', '/payments', {
    customer: customerId,
    billingType: 'UNDEFINED',
    value: Number(invoice.amount),
    dueDate: invoice.due_date,
    description: `HERACLES · plano ${invoice.saas_plan} · ${invoice.academy_name}`,
    externalReference: invoice.id,
  });
  let pix = null;
  try {
    pix = await call(env, apiKey, 'GET', `/payments/${p.id}/pixQrCode`);
  } catch {
    // PIX pode não estar liberado na conta ainda: o link de pagamento continua valendo
  }
  return {
    charge_id: p.id,
    payment_url: p.invoiceUrl,
    boleto_url: p.bankSlipUrl || null,
    pix_copy_paste: pix?.payload || null,
  };
}

// Webhook: transforma o evento do Asaas no nosso formato.
// Configure no painel do Asaas: URL da função billingWebhook + "token de autenticação".
export function parseWebhook(req, expectedToken) {
  if (!expectedToken || req.get('asaas-access-token') !== expectedToken) return { ok: false, reason: 'token' };
  const event = req.body?.event;
  const payment = req.body?.payment || {};
  const paidEvents = ['PAYMENT_RECEIVED', 'PAYMENT_CONFIRMED'];
  const overdueEvents = ['PAYMENT_OVERDUE'];
  const canceledEvents = ['PAYMENT_DELETED'];
  // outros eventos (INVOICE_* = nota fiscal, estorno etc.): status null -> ignorado
  return {
    ok: true,
    invoiceId: payment.externalReference || null,
    chargeId: payment.id,
    status: paidEvents.includes(event)
      ? 'paid'
      : overdueEvents.includes(event)
        ? 'overdue'
        : canceledEvents.includes(event)
          ? 'canceled'
          : null,
    paidAt: payment.clientPaymentDate || payment.paymentDate || null,
    amount: payment.value,
    raw: event,
  };
}
