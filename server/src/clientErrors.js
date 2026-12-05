// POST /api/client-error — erros do navegador vão para o log do worker (docker compose logs worker).
// Sem login: aceita pouco, corta tudo e limita por IP para não virar lixeira.
import { log } from './core.js';

const PER_IP_PER_MIN = 10;
const GLOBAL_PER_MIN = 120;
const hits = new Map();
let globalCount = 0;
setInterval(() => {
  hits.clear();
  globalCount = 0;
}, 60_000).unref();

const cut = (v, n) => String(v ?? '').replace(/[\r\n\t]+/g, ' ').slice(0, n);
// tira query e hash: podem ter token
const cleanUrl = (u) => cut(String(u ?? '').split(/[?#]/)[0], 200);

export function clientError(req, body) {
  const ip = String(req.headers['x-real-ip'] || req.socket.remoteAddress || '?');
  const n = (hits.get(ip) || 0) + 1;
  hits.set(ip, n);
  if (n > PER_IP_PER_MIN || ++globalCount > GLOBAL_PER_MIN) return { ok: false };

  const e = body && typeof body === 'object' ? body : {};
  if (!e.message) return { ok: false };
  const where = e.source ? ` @ ${cleanUrl(e.source)}:${Number(e.line) || 0}:${Number(e.col) || 0}` : '';
  log(
    `erro no navegador [${cut(e.kind, 20)}] ${cut(e.message, 300)}${where}`,
    `| tela ${cleanUrl(e.page)} | versão ${cut(e.release, 40)} | ${cut(e.ua, 120)}`
  );
  if (e.stack) log(`  pilha: ${cut(e.stack, 800)}`);
  return { ok: true };
}
