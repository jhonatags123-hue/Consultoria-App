/* Service worker do app do aluno: recebe as notificações mesmo com o app fechado */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch (e) { d = { body: event.data ? event.data.text() : '' }; }
  const titulo = d.title || 'Jhonata Consultoria';
  event.waitUntil(self.registration.showNotification(titulo, {
    body: d.body || '',
    icon: 'minhafoto.jpg',
    badge: 'minhafoto.jpg',
    tag: d.tag || 'geral',
    renotify: true,
    data: { url: d.url || 'app.html' }
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const alvo = new URL((event.notification.data && event.notification.data.url) || 'app.html', self.registration.scope).href;
  event.waitUntil((async () => {
    const abertas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of abertas) {
      if (c.url.includes('app.html') && 'focus' in c) { await c.focus(); if ('navigate' in c) { try { await c.navigate(alvo); } catch (e) {} } return; }
    }
    if (self.clients.openWindow) await self.clients.openWindow(alvo);
  })());
});
