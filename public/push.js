// Part of the service worker: shows a reminder when it arrives, even with the
// app closed, and opens its screen when tapped.

self.addEventListener('push', (event) => {
  const { title, body, path } = event.data.json()
  event.waitUntil(
    self.registration.showNotification(title, { body, icon: 'icon-192.png', data: path }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = `${self.registration.scope}#${event.notification.data}`
  event.waitUntil(open(url))
})

async function open(url) {
  const [app] = await self.clients.matchAll({ type: 'window' })
  if (!app) return self.clients.openWindow(url)
  await app.focus()
  return app.navigate(url)
}
