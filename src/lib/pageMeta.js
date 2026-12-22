// Título, canonical e robots por rota. O index.html é um só (SPA), então sem isto
// /termos e /privacidade diriam ao Google que são cópia da landing (canonical "/").
const SITE = 'https://heraclesfit.com.br';
const BASE_TITLE = 'HERACLES. — Gestão de academia sem catraca';

// Só estas entram no índice (as mesmas do public/sitemap.xml).
const PUBLIC = {
  '/': BASE_TITLE,
  '/termos': 'Termos de uso — HERACLES.',
  '/privacidade': 'Política de privacidade — HERACLES.',
};

const PRIVATE_TITLES = [
  ['/status', 'Status do sistema — HERACLES.'],
  ['/login', 'Entrar — HERACLES.'],
  ['/app', 'Minha ficha — HERACLES.'],
  ['/gym', 'Painel da academia — HERACLES.'],
  ['/master', 'Master — HERACLES.'],
  ['/demo', 'Demonstração — HERACLES.'],
  ['/auth', 'Conta — HERACLES.'],
];

export function pageMetaFor(pathname) {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  if (PUBLIC[path]) return { title: PUBLIC[path], canonical: SITE + path, index: true };
  const hit = PRIVATE_TITLES.find(([p]) => path === p || path.startsWith(p + '/'));
  return { title: hit ? hit[1] : BASE_TITLE, canonical: null, index: false };
}

function setMeta(name, content) {
  let el = document.head.querySelector(`meta[name="${name}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute('name', name);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function applyPageMeta(pathname) {
  const meta = pageMetaFor(pathname);
  document.title = meta.title;
  setMeta('robots', meta.index ? 'index, follow' : 'noindex, nofollow');
  const link = document.head.querySelector('link[rel="canonical"]');
  if (meta.canonical) {
    if (link) link.setAttribute('href', meta.canonical);
    else {
      const el = document.createElement('link');
      el.rel = 'canonical';
      el.href = meta.canonical;
      document.head.appendChild(el);
    }
  } else if (link) link.remove();
  const og = document.head.querySelector('meta[property="og:url"]');
  if (og && meta.canonical) og.setAttribute('content', meta.canonical);
}
