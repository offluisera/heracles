// POST /api/auth/reset {email} — "Esqueci minha senha" com o e-mail do HERACLES (o Firebase não deixa
// editar o modelo neste projeto). O Admin SDK gera o link; o e-mail sai pelo servidor de e-mail da VPS (mail.js).
// Sempre responde igual (não revela se o e-mail existe). Sem e-mail configurado: {fallback:true} e o
// navegador usa o e-mail padrão do Firebase.
import { readFileSync } from 'node:fs';
import { getAuth } from 'firebase-admin/auth';
import { log } from './core.js';
import { mailEnabled, sendMail } from './mail.js';

const SITE = process.env.SITE_URL || 'https://heraclesfit.com.br';
const TEMPLATE = readFileSync(new URL('./templates/redefinir-senha.html', import.meta.url), 'utf8');
const STUDENT_DOMAIN = '@aluno.heracles.app';

// limites: por IP e por e-mail (zera de hora em hora)
const byIp = new Map();
const byEmail = new Map();
setInterval(() => {
  byIp.clear();
  byEmail.clear();
}, 60 * 60_000).unref();
const bump = (map, key, max) => {
  const n = (map.get(key) || 0) + 1;
  map.set(key, n);
  return n <= max;
};

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const mask = (e) => e.replace(/^(.{2}).*@/, '$1***@');

export async function passwordReset(req, body) {
  if (!mailEnabled()) return { fallback: true };
  const email = String(body?.email || '').trim().toLowerCase();
  const ok = { ok: true };
  if (!/^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(email) || email.endsWith(STUDENT_DOMAIN)) return ok;
  const ip = String(req.headers['x-real-ip'] || req.socket.remoteAddress || '?');
  if (!bump(byIp, ip, 10) || !bump(byEmail, email, 3)) return ok;

  let link;
  try {
    link = await getAuth().generatePasswordResetLink(email, { url: `${SITE}/login` });
  } catch (err) {
    // conta inexistente: responde igual. Com a proteção contra enumeração de e-mail do Firebase ligada,
    // conta inexistente volta como auth/internal-error ("Unable to create the email action link").
    const quiet = ['auth/user-not-found', 'auth/email-not-found', 'auth/internal-error'];
    if (!quiet.includes(err?.code)) log('reset de senha falhou:', err?.code || err.message);
    return ok;
  }
  // o link do Firebase abre a página padrão; troca pela nossa (/auth/acao) com o mesmo código
  const code = new URL(link).searchParams.get('oobCode');
  const ours = `${SITE}/auth/acao?mode=resetPassword&oobCode=${encodeURIComponent(code)}&lang=pt-BR`;

  const html = TEMPLATE.replaceAll('%EMAIL%', esc(email)).replaceAll('%LINK%', esc(ours));
  const text = `Olá! Recebemos um pedido para trocar a senha da conta ${email} no HERACLES.\n\nCrie a senha nova neste link (vale por 1 hora):\n${ours}\n\nNão pediu? Ignore este e-mail: sua senha continua a mesma.`;
  try {
    await sendMail({ to: email, subject: 'Crie sua senha nova no HERACLES.', html, text });
    log(`reset de senha enviado para ${mask(email)}`);
  } catch {
    /* já registrado em mail.js */
  }
  return ok;
}
