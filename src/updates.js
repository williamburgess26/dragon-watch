// Registers the service worker for offline play, and spots when a new version has
// taken over, so the player can switch to it with one tap instead of relaunching twice.

/** onUpdateReady() is called once a newer version is installed and ready. */
export function registerServiceWorker({ onUpdateReady }) {
  // Where registration isn't allowed (claude.ai artifact hosting, file://) the game
  // still runs online, so failures are ignored.
  if (!('serviceWorker' in navigator)) return;

  // The very first install also takes control, but that isn't an update.
  let hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController) onUpdateReady();
    hadController = true;
  });

  navigator.serviceWorker
    .register('./service-worker.js')
    .then((registration) => {
      // A Home Screen app can stay open for days, so check again whenever it comes back.
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) registration.update().catch(() => {});
      });
    })
    .catch(() => {});
}
