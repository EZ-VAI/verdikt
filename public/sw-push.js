// Custom service worker additions for push notifications
self.addEventListener('push', function(event) {
  const options = {
    body: 'Your partner has submitted their side! Tap to see the verdict.',
    icon: '/icons/icon-192x192.png',
    badge: '/icons/icon-192x192.png',
    vibrate: [200, 100, 200],
    data: {
      url: '/',
    },
    actions: [
      { action: 'open', title: 'See Verdict 🐱' },
    ],
  };

  try {
    if (event.data) {
      const data = event.data.json();
      options.body = data.body || options.body;
      if (data.url) options.data.url = data.url;
    }
  } catch (e) {
    // Use defaults
  }

  event.waitUntil(
    self.registration.showNotification('Verdikt 🐱⚖️', options)
  );
});

self.addEventListener('notificationclick', function(event) {
  event.notification.close();

  const urlToOpen = event.notification.data?.url || '/';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(clientList) {
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          client.navigate(urlToOpen);
          return client.focus();
        }
      }
      return clients.openWindow(urlToOpen);
    })
  );
});
