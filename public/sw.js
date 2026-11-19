// Service worker do HERACLES: abre o app sem internet e lembra o aluno de treinar.
// - Páginas: tenta a rede; sem rede, usa a última versão salva (index.html).
// - Arquivos de /assets (nome com hash): salva na primeira vez e reaproveita.
// - Firebase e outros domínios: não passam por aqui (o Firestore já guarda os dados no aparelho).
const VERSION = 'heracles-v1';
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/heracles-icon.svg', '/icon-192.png', '/icon-512.png'];
const REMINDER_KEY = '/__heracles/reminder';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== 'heracles-data').map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // fontes do Google: salva para o app abrir com a mesma letra sem internet
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            const copy = res.clone();
            caches.open(VERSION).then((c) => c.put(req, copy));
            return res;
          })
      )
    );
    return;
  }
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put('/index.html', copy));
          return res;
        })
        .catch(() => caches.match('/index.html'))
    );
    return;
  }

  if (url.pathname.startsWith('/assets/') || SHELL.includes(url.pathname)) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(VERSION).then((c) => c.put(req, copy));
            }
            return res;
          })
      )
    );
  }
});

// ---------- Lembrete de treino ----------
// O app grava { name, lastWorkoutAt, days } aqui. Com o app instalado no Android, o navegador
// acorda o service worker de tempos em tempos (periodic sync) e ele avisa se passou do limite.
async function readReminder() {
  const res = await (await caches.open('heracles-data')).match(REMINDER_KEY);
  return res ? res.json() : null;
}
async function writeReminder(data) {
  await (await caches.open('heracles-data')).put(REMINDER_KEY, new Response(JSON.stringify(data)));
}

async function checkReminder() {
  const r = await readReminder();
  if (!r || !r.days || !r.lastWorkoutAt) return;
  const today = new Date().toISOString().slice(0, 10);
  if (r.notifiedOn === today) return;
  const days = Math.floor((Date.now() - new Date(r.lastWorkoutAt).getTime()) / 86400000);
  if (days < r.days) return;
  await self.registration.showNotification('Bora treinar? 💪', {
    body: `${r.name ? `${r.name}, já` : 'Já'} são ${days} dias sem treino. Sua ficha está pronta no app.`,
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag: 'heracles-treino',
    data: { url: '/app' },
  });
  await writeReminder({ ...r, notifiedOn: today });
}

self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'heracles-treino') event.waitUntil(checkReminder());
});

self.addEventListener('message', (event) => {
  const msg = event.data || {};
  if (msg.type === 'reminder:set') {
    // mantém "já avisei hoje" se o último treino não mudou
    event.waitUntil(
      readReminder().then((old) => {
        const next = msg.data || {};
        const keep = old && old.lastWorkoutAt === next.lastWorkoutAt ? { notifiedOn: old.notifiedOn } : {};
        return writeReminder({ ...next, ...keep });
      })
    );
  }
  if (msg.type === 'reminder:check') event.waitUntil(checkReminder());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = event.notification.data?.url || '/app';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const open = list.find((c) => new URL(c.url).pathname.startsWith('/app'));
      return open ? open.focus() : self.clients.openWindow(target);
    })
  );
});
