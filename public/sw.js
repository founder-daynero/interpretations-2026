/* The guide no longer uses a service worker (push reminders were replaced by in-site notifications).
   Phones that registered this one pick up this version, which removes itself. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil(self.registration.unregister());
});
