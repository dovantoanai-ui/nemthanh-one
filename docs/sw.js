// Chỉ nhận chuông đẩy và mở app khi chạm vào thông báo. Không bắt fetch, không cache.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data.json(); } catch (x) {}
  e.waitUntil(self.registration.showNotification(d.title || 'NemThanh One', { body: d.body || '', tag: d.tag || 'one', renotify: true, icon: './icon.svg', vibrate: [300, 120, 300] }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const mo = e.notification.tag || '';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ws) => {
    const w = ws.find((x) => x.url.startsWith(self.registration.scope));
    if (w) { w.postMessage({ mo }); return w.focus(); }
    return self.clients.openWindow('./?mo=' + encodeURIComponent(mo));
  }));
});
