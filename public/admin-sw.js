/**
 * The owner's alerts. A push carries no content; this asks the site, with the
 * owner's sign-in, who is waiting, and shows it. Signed out, it still says
 * that someone is. Its words come from the page that registered it.
 */
const words = new URL(self.location.href).searchParams;

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("push", (event) => event.waitUntil(show()));

async function show() {
  let alert = { title: words.get("title"), body: words.get("body"), url: "/admin/inbox" };
  try {
    const res = await fetch("/api/admin/alerts/latest");
    if (res.ok) alert = await res.json();
  } catch {
    // Offline or signed out: the general words are shown.
  }
  await self.registration.showNotification(alert.title, {
    body: alert.body,
    icon: "/admin-icon-192.png",
    tag: alert.url,
    renotify: true,
    data: alert.url,
  });
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow(event.notification.data));
});
