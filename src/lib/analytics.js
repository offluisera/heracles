// Analytics próprio (Umami na nossa VPS): sem cookie e só nas páginas públicas.
// Painel da academia, app do aluno, login e master ficam de fora (privacidade dos alunos).
const PUBLIC_EXACT = '/';
const PUBLIC_SECTIONS = ['/termos', '/privacidade', '/demo'];
const MAX_QUEUE = 20;

let script = null;
let blocked = false;
let queue = [];

export function isPublicPath(pathname) {
  if (pathname === PUBLIC_EXACT) return true;
  return PUBLIC_SECTIONS.some((s) => pathname === s || pathname.startsWith(`${s}/`));
}

function isEnabled() {
  if (import.meta.env.VITE_DEMO_MODE === 'true') return false;
  if (!import.meta.env.VITE_UMAMI_SRC || !import.meta.env.VITE_UMAMI_WEBSITE_ID) return false;
  if (typeof window === 'undefined' || navigator.doNotTrack === '1') return false;
  // a demo do aluno roda num iframe da landing: contaria uma visita a mais por visitante
  return window.self === window.top;
}

function loadScript() {
  if (script) return;
  script = document.createElement('script');
  script.async = true;
  script.src = import.meta.env.VITE_UMAMI_SRC;
  script.dataset.websiteId = import.meta.env.VITE_UMAMI_WEBSITE_ID;
  script.dataset.autoTrack = 'false';
  script.onload = () => {
    queue.forEach(deliver);
    queue = [];
  };
  script.onerror = () => {
    blocked = true;
    queue = [];
  };
  document.head.appendChild(script);
}

// Sem auto-track o Umami não acompanha a troca de rota da SPA: a URL vai em cada envio.
function deliver(hit) {
  if (!window.umami) return;
  const referrer = document.referrer.startsWith(window.location.origin) ? '' : document.referrer;
  window.umami.track((props) => ({ ...props, referrer, ...hit }));
}

function send(hit) {
  if (blocked || !isEnabled()) return;
  loadScript();
  if (window.umami) return deliver(hit);
  if (queue.length < MAX_QUEUE) queue.push(hit);
}

export function trackPageview(pathname) {
  if (!isPublicPath(pathname)) return;
  send({ url: pathname });
}

// nunca passe dados pessoais em `data`
export function trackEvent(name, data) {
  if (typeof window === 'undefined' || !isPublicPath(window.location.pathname)) return;
  send({ url: window.location.pathname, name, data });
}
