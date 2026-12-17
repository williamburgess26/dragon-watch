// Game code reports what happened by pushing events; the UI reads and clears them.

export function emit(game, type, data = {}) {
  game.events.push({ type, ...data });
}
