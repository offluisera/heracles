// Envio de e-mail por SMTP no servidor de e-mail da VPS (Postfix/Dovecot do aaPanel, no host do Docker).
// Liga com SMTP_USER, SMTP_PASS e MAIL_FROM no .env; as demais variáveis têm padrão (ver .env.example).
import nodemailer from 'nodemailer';
import { log } from './log.js';

const DEFAULT_HOST = 'host.docker.internal';
const SUBMISSION_PORT = 587;
const DEFAULT_FROM_NAME = 'HERACLES.';
const TIMEOUT_MS = 15_000;

export const mailEnabled = () => Boolean(process.env.SMTP_USER && process.env.SMTP_PASS && process.env.MAIL_FROM);

const maskEmails = (s) => String(s).replace(/([^\s<>@]{1,2})[^\s<>@]*@/g, '$1***@');

let transporter;
function getTransporter() {
  if (transporter) return transporter;
  const secure = process.env.SMTP_SECURE === 'true';
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || DEFAULT_HOST,
    port: Number(process.env.SMTP_PORT || SUBMISSION_PORT),
    secure,
    requireTLS: !secure, // sem STARTTLS não envia: a senha nunca vai em texto puro
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    tls: {
      // o certificado é do nome público do servidor, não de host.docker.internal
      servername: process.env.SMTP_TLS_SERVERNAME || undefined,
      rejectUnauthorized: process.env.SMTP_TLS_INSECURE !== 'true',
    },
    connectionTimeout: TIMEOUT_MS,
    greetingTimeout: TIMEOUT_MS,
    socketTimeout: TIMEOUT_MS,
  });
  return transporter;
}

export async function sendMail({ to, subject, html, text }) {
  if (!mailEnabled()) throw new Error('E-mail não configurado');
  try {
    await getTransporter().sendMail({
      from: { name: process.env.MAIL_FROM_NAME || DEFAULT_FROM_NAME, address: process.env.MAIL_FROM },
      to,
      replyTo: process.env.MAIL_REPLY_TO || undefined,
      subject,
      html,
      text,
    });
  } catch (err) {
    const reason = err.responseCode || err.code || 'erro';
    log(`e-mail para ${maskEmails(to)} falhou: ${reason} ${maskEmails(err.message).slice(0, 300)}`);
    // a mensagem original pode trazer o endereço; quem chama registra só o código
    throw new Error(`SMTP ${reason}`);
  }
}
