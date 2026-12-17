// Keeps the player's progress in the browser's local storage, so it survives closing the app,
// and a level in progress, so closing the app mid-level can be resumed (same version only).
// Storage can be missing or full (some private modes), so failures are ignored: the game
// still runs, it just doesn't remember.

import { restoreMeta, toSaveData } from './game/save-data.js';
import { restoreGame, snapshotGame } from './game/snapshot.js';
import { APP_VERSION } from './version.js';

const SAVE_KEY = 'dragon-watch-save';

export function loadMeta() {
  try {
    const text = localStorage.getItem(SAVE_KEY);
    return restoreMeta(text ? JSON.parse(text) : null);
  } catch {
    return restoreMeta(null);
  }
}

/** A level saved mid-play by this version of the app, ready to carry on, or null. */
export function loadLevel() {
  try {
    const level = JSON.parse(localStorage.getItem(SAVE_KEY))?.level;
    return level?.appVersion === APP_VERSION ? restoreGame(level.game) : null;
  } catch {
    return null;
  }
}

/**
 * save(meta, game) writes only when something changed since the last save.
 * game is the level on screen, if any: kept only while it's running.
 */
export function createSaver() {
  let lastSaved = null;
  return function save(meta, game = null) {
    const snapshot = game && snapshotGame(game);
    const level = snapshot ? { level: { appVersion: APP_VERSION, game: snapshot } } : {};
    const text = JSON.stringify({ ...toSaveData(meta), ...level });
    if (text === lastSaved) return;
    try {
      localStorage.setItem(SAVE_KEY, text);
      lastSaved = text;
    } catch {
      // Not saved; the next change tries again.
    }
  };
}
