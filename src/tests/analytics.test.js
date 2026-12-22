import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const SRC = 'https://analytics.example.com/hf.js';
let scripts;
let sent;

// ambiente node: só o mínimo de window/document que o módulo usa
function stubBrowser({ doNotTrack = null, framed = false } = {}) {
  scripts = [];
  sent = [];
  const window = { location: { origin: 'https://heraclesfit.com.br', pathname: '/' } };
  window.self = window;
  window.top = framed ? {} : window;
  vi.stubGlobal('window', window);
  vi.stubGlobal('navigator', { doNotTrack });
  vi.stubGlobal('document', {
    referrer: 'https://google.com/',
    createElement: () => ({ dataset: {} }),
    head: { appendChild: (el) => scripts.push(el) },
  });
}

function finishLoading() {
  window.umami = { track: (build) => sent.push(build({ website: 'site-id' })) };
  scripts[0].onload();
}

async function load({ src = SRC, id = 'site-id', demo = 'false' } = {}) {
  vi.stubEnv('VITE_UMAMI_SRC', src);
  vi.stubEnv('VITE_UMAMI_WEBSITE_ID', id);
  vi.stubEnv('VITE_DEMO_MODE', demo);
  vi.resetModules();
  return import('../lib/analytics');
}

beforeEach(() => stubBrowser());
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('analytics', () => {
  it('registra pageview só em rota pública', async () => {
    const { isPublicPath, trackPageview } = await load();
    for (const p of ['/', '/termos', '/privacidade', '/demo/aluno']) expect(isPublicPath(p), p).toBe(true);
    for (const p of ['/login', '/auth/acao', '/master', '/gym/alunos', '/app', '/status', '/demonstrativo']) {
      expect(isPublicPath(p), p).toBe(false);
      trackPageview(p);
    }
    expect(scripts).toHaveLength(0);
  });

  it('carrega o script uma vez, sem auto-track, e envia o que ficou na fila', async () => {
    const { trackPageview, trackEvent } = await load();
    trackPageview('/');
    trackEvent('cta-demonstracao');
    expect(scripts).toHaveLength(1);
    expect(scripts[0].src).toBe(SRC);
    expect(scripts[0].dataset).toEqual({ websiteId: 'site-id', autoTrack: 'false' });
    finishLoading();
    trackPageview('/termos');
    expect(sent.map((e) => [e.url, e.name])).toEqual([
      ['/', undefined],
      ['/', 'cta-demonstracao'],
      ['/termos', undefined],
    ]);
  });

  it('não envia evento em rota privada', async () => {
    const { trackPageview, trackEvent } = await load();
    trackPageview('/');
    finishLoading();
    window.location.pathname = '/gym/alunos';
    trackEvent('cta-whatsapp');
    expect(sent).toHaveLength(1);
  });

  it('não carrega nada sem as variáveis, em modo demo, com Do Not Track ou dentro de iframe', async () => {
    for (const [env, browser] of [
      [{ src: '' }, {}],
      [{ id: '' }, {}],
      [{ demo: 'true' }, {}],
      [{}, { doNotTrack: '1' }],
      [{}, { framed: true }],
    ]) {
      stubBrowser(browser);
      const { trackPageview, trackEvent } = await load(env);
      trackPageview('/');
      expect(() => trackEvent('lead-enviado')).not.toThrow();
      expect(scripts).toHaveLength(0);
    }
  });

  it('não quebra quando o script é bloqueado', async () => {
    const { trackPageview, trackEvent } = await load();
    trackPageview('/');
    scripts[0].onerror();
    expect(() => trackEvent('lead-enviado')).not.toThrow();
    expect(sent).toHaveLength(0);
  });
});
