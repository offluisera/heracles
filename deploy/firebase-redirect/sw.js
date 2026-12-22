/* global self */
// Service worker antigo do web.app: se desinstala e manda para heraclesfit.com.br
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', async () => {
  await self.registration.unregister();
  const clients = await self.clients.matchAll({ type: 'window' });
  clients.forEach((c) => c.navigate('https://heraclesfit.com.br/'));
});
