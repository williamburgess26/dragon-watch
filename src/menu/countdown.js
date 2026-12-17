// Time left until tomorrow's free spin and sign-in reward, which both reset at local midnight.

const MINUTE_MS = 60 * 1000;
const TICK_MS = 30 * 1000; // a minutes display only needs checking twice a minute

export function msUntilTomorrow(now) {
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  return midnight - now;
}

/** 5h 12m, or 12m in the last hour. Rounds up, so it never shows 0m while time is left. */
export function formatTimeLeft(ms) {
  const minutes = Math.max(1, Math.ceil(ms / MINUTE_MS));
  const hours = Math.floor(minutes / 60);
  return hours > 0 ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
}

/**
 * Keeps node's text as describe(timeLeft) until midnight, then calls onNewDay.
 * Stops by itself once node leaves the page.
 */
export function startCountdown(node, describe, onNewDay) {
  const update = () => {
    if (!node.isConnected) return clearInterval(timer);
    const left = msUntilTomorrow(new Date());
    if (left <= TICK_MS) {
      clearInterval(timer);
      setTimeout(onNewDay, left + 1000);
    }
    node.textContent = describe(formatTimeLeft(left));
  };
  const timer = setInterval(update, TICK_MS);
  node.textContent = describe(formatTimeLeft(msUntilTomorrow(new Date())));
}
