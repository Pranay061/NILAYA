/* Firebase Cloud Messaging service worker for browser push notifications.
   Populate your Firebase config before deploying to production if using background FCM. */
self.addEventListener('push', (event) => {
  if (!event.data) return;
  try {
    const payload = event.data.json();
    const { title = 'NILAYA Notification', body = '', link = '/' } = payload.notification || payload.data || {};
    event.waitUntil(
      self.registration.showNotification(title, {
        body,
        icon: '/favicon.ico',
        data: { link },
      })
    );
  } catch {
    // Ignore malformed push payloads
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification?.data?.link || '/';
  event.waitUntil(self.clients.openWindow(targetUrl));
});
