self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      try {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      } catch {}
      await self.clients.claim();
    })()
  );
});

self.addEventListener("push", (event) => {
  let payload = {
    title: "Titan Shilajit — New Year Sale",
    body: "Festive Himalayan Shilajit deals are now live for a limited time.",
    url: "/new-year-sale",
    icon: "/assets/titan_official_logo.jpg",
  };
  try {
    if (event.data) {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    }
  } catch {
    if (event.data) {
      payload.body = event.data.text();
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: payload.icon || "/assets/titan_official_logo.jpg",
      badge: "/assets/titan_official_logo.jpg",
      data: { url: payload.url || "/new-year-sale" },
      tag: payload.id || "titan-new-year-sale",
      requireInteraction: false,
    })
  );
});

self.addEventListener("message", (event) => {
  const msg = event.data || {};
  if (msg.type === "SHOW_SALE_NOTIFICATION" && msg.payload) {
    const p = msg.payload;
    self.registration.showNotification(p.title || "Titan Shilajit — New Year Sale", {
      body: p.message || p.body || "Limited-time festive deal is live now!",
      icon: p.imageUrl || "/assets/titan_official_logo.jpg",
      badge: "/assets/titan_official_logo.jpg",
      data: { url: p.targetUrl || "/new-year-sale" },
      tag: p.id || "titan-new-year-sale",
    });
  }
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = (event.notification && event.notification.data && event.notification.data.url) || "/new-year-sale";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ("focus" in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
