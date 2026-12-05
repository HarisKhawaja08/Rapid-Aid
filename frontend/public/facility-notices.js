self.addEventListener("notificationclick", event => {
  event.notification.close();
  const inbox = new URL("/facilities/sign-in", self.location.origin).href;
  event.waitUntil((async () => {
    const tabs = await self.clients.matchAll({type: "window", includeUncontrolled: true});
    const existing = tabs.find(tab => tab.url === inbox);
    return existing ? existing.focus() : self.clients.openWindow(inbox);
  })());
});
