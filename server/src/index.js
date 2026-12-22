// HERACLES worker (VPS): agenda das rotinas + webhook do Asaas + acesso do aluno (PIN).
// Escuta só em 127.0.0.1; o Nginx manda https://heraclesfit.com.br/api/ para cá.
import http from 'node:http';
import { timingSafeEqual } from 'node:crypto';
import { TZ, log } from './core.js';
import { JOBS, billing, applyPaymentEvent } from './jobs.js';
import { parseWebhook } from './asaas.js';
import { resetPin, deleteLogin, HttpError } from './students.js';
import { clientError } from './clientErrors.js';
import { passwordReset } from './passwordReset.js';
import { mailEnabled } from './mail.js';
import { watchLeads } from './leads.js';

const PORT = Number(process.env.PORT || 3200);
const WEBHOOK_TOKEN = process.env.ASAAS_WEBHOOK_TOKEN || '';

// ---------------------------------------------------------------- agenda (horário de São Paulo)
const SCHEDULE = [
  { job: 'backup', at: '02:00' },
  { job: 'licenses', at: '03:00' },
  { job: 'audit', at: '04:00', weekday: 'Sun' },
  { job: 'billing', at: '06:00' },
];
const lastRun = new Map();
const running = new Set();

function nowSP() {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour12: false, weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
      .formatToParts(new Date())
      .map((x) => [x.type, x.value])
  );
  return { day: `${p.year}-${p.month}-${p.day}`, hm: `${p.hour === '24' ? '00' : p.hour}:${p.minute}`, weekday: p.weekday };
}

async function runJob(name) {
  if (running.has(name)) return;
  running.add(name);
  try {
    await JOBS[name]();
  } catch (err) {
    log(`rotina ${name} falhou:`, err.message);
  } finally {
    running.delete(name);
  }
}

function tick() {
  const { day, hm, weekday } = nowSP();
  for (const s of SCHEDULE) {
    if (hm < s.at || (s.weekday && s.weekday !== weekday) || lastRun.get(s.job) === day) continue;
    // só roda na hora certa (até 59 min de atraso, ex.: container reiniciou)
    const [h, m] = s.at.split(':').map(Number);
    const [nh, nm] = hm.split(':').map(Number);
    if (nh * 60 + nm - (h * 60 + m) > 59) {
      lastRun.set(s.job, day);
      continue;
    }
    lastRun.set(s.job, day);
    runJob(s.job);
  }
}
setInterval(tick, 30_000);
tick();
watchLeads();

// ---------------------------------------------------------------- HTTP
const sameToken = (a, b) => {
  const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || ''));
  return x.length === y.length && x.length > 0 && timingSafeEqual(x, y);
};

function readJson(req, max = 256 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > max) {
        reject(new Error('corpo grande demais'));
        req.destroy();
      } else chunks.push(c);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch {
        reject(new Error('JSON inválido'));
      }
    });
    req.on('error', reject);
  });
}

const send = (res, code, text) => {
  res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(text);
};

const sendJson = (res, code, obj) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
};

// rotas do app (chamadas pelo navegador da equipe, com o ID token do Firebase)
const APP_ROUTES = {
  '/api/students/pin': resetPin,
  '/api/students/delete-login': deleteLogin,
  '/api/auth/reset': passwordReset,
};

const server = http.createServer(async (req, res) => {
  const path = (req.url || '').split('?')[0];
  if (path === '/api/health') return send(res, 200, `ok · ${billing.env()} · cobrança ${billing.enabled() ? "ligada" : "desligada"} · e-mail ${mailEnabled() ? "ligado" : "desligado"}`);
  if (path === '/api/client-error') {
    if (req.method !== 'POST') return sendJson(res, 405, { error: 'Método não permitido' });
    try {
      return sendJson(res, 200, clientError(req, await readJson(req, 8 * 1024)));
    } catch {
      return sendJson(res, 400, { ok: false });
    }
  }
  if (APP_ROUTES[path]) {
    if (req.method !== 'POST') return sendJson(res, 405, { error: 'Método não permitido' });
    try {
      return sendJson(res, 200, await APP_ROUTES[path](req, await readJson(req, 16 * 1024)));
    } catch (err) {
      if (err instanceof HttpError) return sendJson(res, err.status, { error: err.message });
      log(`${path} falhou:`, err.message);
      return sendJson(res, 500, { error: 'Erro no servidor. Tente de novo.' });
    }
  }
  if (path !== '/api/asaas/webhook') return send(res, 404, 'Não encontrado');
  if (req.method !== 'POST') return send(res, 405, 'Método não permitido');
  if (!sameToken(req.headers['asaas-access-token'], WEBHOOK_TOKEN)) {
    log('webhook recusado: token errado', req.headers['asaas-access-token'] ? '(veio outro)' : '(veio vazio)');
    return send(res, 401, 'Não autorizado');
  }

  let body;
  try {
    body = await readJson(req);
  } catch (err) {
    return send(res, 400, err.message);
  }
  const evt = parseWebhook({ get: () => WEBHOOK_TOKEN, body }, WEBHOOK_TOKEN);
  if (!evt.invoiceId || !evt.status) return send(res, 200, 'Ignorado');
  try {
    await applyPaymentEvent(evt);
    log(`webhook ${evt.raw} ${evt.invoiceId}`);
    return send(res, 200, 'OK');
  } catch (err) {
    // 500 faz o Asaas tentar de novo depois
    log('webhook falhou:', err.message);
    return send(res, 500, 'Erro');
  }
});

server.listen(PORT, '0.0.0.0', () => log(`worker na porta ${PORT} · cobrança ${billing.enabled() ? `ligada (${process.env.BILLING_ENV})` : 'desligada'}`));
