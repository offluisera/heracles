// Aviso de lead novo: o formulário "Agendar demonstração" grava em `leads` (sem login) e ninguém ficava
// sabendo. O worker escuta a coleção e:
//  - sempre escreve uma linha no log (`docker compose logs worker | grep lead`);
//  - com e-mail ligado (servidor de e-mail da VPS) e LEAD_NOTIFY_EMAIL no .env, manda um e-mail e marca `notified_at`.
// Pedidos com mais de 7 dias não geram aviso (evita enxurrada quando o e-mail é ligado depois).
import { db, log } from './core.js';
import { mailEnabled, sendMail } from './mail.js';

const SITE = process.env.SITE_URL || 'https://heraclesfit.com.br';
const MAX_AGE_MS = 7 * 24 * 60 * 60_000;
const logged = new Set();

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const digits = (s) => String(s || '').replace(/\D/g, '');
const maskPhone = (s) => {
  const d = digits(s);
  return d.length > 4 ? `${'*'.repeat(d.length - 4)}${d.slice(-4)}` : '****';
};

export function leadEmail(lead) {
  const wa = digits(lead.phone);
  const waLink = wa ? `https://wa.me/${wa.startsWith('55') ? wa : `55${wa}`}` : '';
  const rows = [
    ['Nome', lead.name],
    ['Academia', lead.gym_name],
    ['Cidade/UF', lead.city_state],
    ['Alunos', lead.students_count],
    ['WhatsApp', lead.phone],
    ['Origem', lead.plan_interest],
    ['Quando', lead.created_at],
  ];
  const subject = `Novo pedido de demonstração: ${lead.gym_name || lead.name || 'sem nome'}`;
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#111">
<h2 style="margin:0 0 12px">Novo pedido de demonstração</h2>
<table cellpadding="6" style="border-collapse:collapse">${rows
    .map(([k, v]) => `<tr><td style="color:#666">${k}</td><td><b>${esc(v || '—')}</b></td></tr>`)
    .join('')}</table>
<p>${waLink ? `<a href="${waLink}">Chamar no WhatsApp</a> · ` : ''}<a href="${SITE}/master">Abrir o painel Master</a></p>
</div>`;
  const text = `${subject}\n\n${rows.map(([k, v]) => `${k}: ${v || '—'}`).join('\n')}\n\n${waLink}`;
  return { subject, html, text };
}

export function shouldNotify(lead, now = Date.now()) {
  if (!lead || lead.notified_at) return false;
  const t = Date.parse(lead.created_at || '');
  return Number.isFinite(t) && now - t <= MAX_AGE_MS;
}

async function handle(doc) {
  const lead = doc.data();
  if (!shouldNotify(lead)) return;
  if (!logged.has(doc.id)) {
    logged.add(doc.id);
    log(`lead novo ${doc.id}: ${lead.gym_name || '?'} · ${lead.city_state || '?'} · tel ${maskPhone(lead.phone)}`);
  }
  const to = process.env.LEAD_NOTIFY_EMAIL;
  if (!to || !mailEnabled()) return;
  try {
    await sendMail({ to, ...leadEmail(lead) });
    await doc.ref.update({ notified_at: new Date().toISOString() });
    log(`lead ${doc.id}: aviso enviado por e-mail`);
  } catch (err) {
    log(`lead ${doc.id}: aviso falhou: ${err.message}`);
  }
}

export function watchLeads() {
  db.collection('leads')
    .where('status', '==', 'new')
    .onSnapshot(
      (snap) => {
        for (const ch of snap.docChanges()) if (ch.type !== 'removed') handle(ch.doc);
      },
      (err) => {
        log('escuta de leads caiu, volta em 1 min:', err.message);
        setTimeout(watchLeads, 60_000).unref();
      }
    );
}
