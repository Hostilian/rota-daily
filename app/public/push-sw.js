// Phone notifications, added to the app's service worker (see vite.config.ts). The server sends a title, a line
// and where to open; nothing else about the farm is in the message.
self.addEventListener('push', event => {
  let m = { title: 'Rota Unica', body: '', url: './' };
  try { m = { ...m, ...event.data.json() }; } catch { /* a message that is not ours still shows the app's name */ }
  event.waitUntil(self.registration.showNotification(m.title, { body: m.body, icon: 'favicon.svg', badge: 'favicon.svg', data: { url: m.url } }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || './', self.registration.scope).href;
  event.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const here = open.find(c => c.url.startsWith(self.registration.scope));
    if (here) { await here.focus(); return here.navigate(url); }
    return self.clients.openWindow(url);
  })());
});
