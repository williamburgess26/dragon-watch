// Keeps the player's progress in the browser's local storage, so it survives closing the app.
// Storage can be missing or full (some private modes), so failures are ignored: the game
// still runs, it just doesn't remember.

import { restoreMeta, toSaveData } from './game/save-data.js';

const SAVE_KEY = 'dragon-watch-save';

export function loadMeta() {
  try {
    const text = localStorage.getItem(SAVE_KEY);
    return restoreMeta(text ? JSON.parse(text) : null);
  } catch {
    return restoreMeta(null);
  }
}

/** save(meta) writes only when something changed since the last save. */
export function createSaver() {
  let lastSaved = null;
  return function save(meta) {
    const text = JSON.stringify(toSaveData(meta));
    if (text === lastSaved) return;
    try {
      localStorage.setItem(SAVE_KEY, text);
      lastSaved = text;
    } catch {
      // Not saved; the next change tries again.
    }
  };
}
