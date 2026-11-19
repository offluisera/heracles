// PWA: registra o service worker, guarda o convite de instalação e conversa com o lembrete de treino.
let deferredPrompt = null;
const listeners = new Set();
const notify = () => listeners.forEach((fn) => fn());

export const isStandalone = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true);

export const isIOS = () =>
  typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;

export function registerServiceWorker() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    notify();
  });
  // em desenvolvimento o service worker atrapalha o recarregamento do Vite
  if (!import.meta.env.PROD) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

export const canPromptInstall = () => Boolean(deferredPrompt);
export function subscribeInstall(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export async function promptInstall() {
  if (!deferredPrompt) return false;
  deferredPrompt.prompt();
  const { outcome } = await deferredPrompt.userChoice;
  deferredPrompt = null;
  notify();
  return outcome === 'accepted';
}

// ---------- Lembrete de treino ----------
export const REMINDER_OPTIONS = [
  { days: 0, label: 'Desligado' },
  { days: 2, label: '2 dias' },
  { days: 3, label: '3 dias' },
  { days: 5, label: '5 dias' },
  { days: 7, label: '7 dias' },
];
export const DEFAULT_REMINDER_DAYS = 3;

export const notificationsSupported = () => typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator;
export const notificationPermission = () => (notificationsSupported() ? Notification.permission : 'unsupported');

async function swReady() {
  if (!('serviceWorker' in navigator)) return null;
  const reg = await navigator.serviceWorker.getRegistration();
  return reg ? navigator.serviceWorker.ready : null;
}

// Grava no service worker o último treino e o limite de dias (para o aviso com o app fechado)
export async function syncReminder({ name, lastWorkoutAt, days }) {
  const reg = await swReady().catch(() => null);
  reg?.active?.postMessage({ type: 'reminder:set', data: { name, lastWorkoutAt, days } });
}

// Pede permissão e liga o aviso periódico (Android com o app instalado). Retorna o que ficou ativo.
export async function enableReminderNotifications() {
  if (!notificationsSupported()) return { notify: false, background: false };
  const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
  if (perm !== 'granted') return { notify: false, background: false };
  const reg = await swReady().catch(() => null);
  let background = false;
  if (reg && 'periodicSync' in reg) {
    try {
      const status = await navigator.permissions.query({ name: 'periodic-background-sync' });
      if (status.state === 'granted') {
        await reg.periodicSync.register('heracles-treino', { minInterval: 12 * 60 * 60 * 1000 });
        background = true;
      }
    } catch {
      background = false;
    }
  }
  return { notify: true, background };
}
