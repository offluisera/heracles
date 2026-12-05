// Manda erros do navegador para o worker (/api/client-error), que grava no log da VPS.
// Só em produção e fora do demo. No máximo 5 por página aberta, sem repetir o mesmo erro.
import { IS_DEMO } from './env';

const MAX_PER_PAGE = 5;
const sent = new Set();
let count = 0;
const ON = import.meta.env.PROD && !IS_DEMO && typeof window !== 'undefined';

// sem query nem hash: podem ter token
const cleanUrl = (u) => String(u || '').split(/[?#]/)[0];

export function reportError(err, extra = {}) {
  if (!ON || count >= MAX_PER_PAGE) return;
  const message = String(err?.message || err || 'erro sem mensagem').slice(0, 300);
  const key = `${extra.kind || 'error'}|${message}|${extra.line || ''}`;
  if (sent.has(key)) return;
  sent.add(key);
  count++;
  const body = JSON.stringify({
    kind: extra.kind || 'error',
    message,
    stack: String(err?.stack || '').slice(0, 1500),
    source: cleanUrl(extra.source),
    line: extra.line,
    col: extra.col,
    page: cleanUrl(window.location.href),
    release: __RELEASE__,
    ua: navigator.userAgent,
  });
  try {
    const blob = new Blob([body], { type: 'application/json' });
    if (navigator.sendBeacon?.('/api/client-error', blob)) return;
    fetch('/api/client-error', { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true }).catch(() => {});
  } catch {
    /* sem rede: deixa para lá */
  }
}

export function installErrorReporting() {
  if (!ON) return;
  window.addEventListener('error', (e) => {
    // erro de carregar <img>/<script> não tem e.error nem mensagem útil
    if (!e.message && !e.error) return;
    reportError(e.error || e.message, { kind: 'error', source: e.filename, line: e.lineno, col: e.colno });
  });
  window.addEventListener('unhandledrejection', (e) => reportError(e.reason, { kind: 'promise' }));
}
