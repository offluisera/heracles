// Envio de e-mail pelo Brevo (API HTTP, grátis até 300/dia). Liga com BREVO_API_KEY e MAIL_FROM no .env.
// MAIL_FROM: endereço de um remetente/domínio verificado no Brevo (ex.: nao-responda@heraclesfit.com.br).
import { log } from './core.js';

export const mailEnabled = () => Boolean(process.env.BREVO_API_KEY && process.env.MAIL_FROM);

export async function sendMail({ to, subject, html, text }) {
  if (!mailEnabled()) throw new Error('E-mail não configurado');
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': process.env.BREVO_API_KEY, 'Content-Type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: { name: process.env.MAIL_FROM_NAME || 'HERACLES.', email: process.env.MAIL_FROM },
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text,
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) {
    const body = (await res.text()).slice(0, 300);
    log(`e-mail para ${to.replace(/^(.{2}).*@/, '$1***@')} falhou: ${res.status} ${body}`);
    throw new Error(`Brevo ${res.status}`);
  }
}
