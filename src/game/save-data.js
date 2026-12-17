// Turns progress (meta) into plain save data and back. Reading is forgiving: anything
// missing, broken or from an unknown save version falls back to a fresh start, field by field,
// so an old or damaged save never stops the game from opening.

import { STARS } from './config.js';
import { createMeta } from './meta.js';
import { TUTORIAL_TIP, isKnownTip } from './tips.js';

export const SAVE_VERSION = 1;

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function toSaveData(meta) {
  return { version: SAVE_VERSION, meta };
}

/** Always returns a complete, valid meta. */
export function restoreMeta(data) {
  const fresh = createMeta();
  if (!isObject(data) || data.version !== SAVE_VERSION || !isObject(data.meta)) return fresh;
  const saved = data.meta;
  return {
    coins: wholeNumber(saved.coins, fresh.coins),
    boosterStock: restoreCounts(saved.boosterStock, fresh.boosterStock),
    furthestLevel: Math.max(1, wholeNumber(saved.furthestLevel, fresh.furthestLevel)),
    bestStars: restoreBestStars(saved.bestStars),
    lastSpinDay: dayOrNull(saved.lastSpinDay),
    signIn: {
      lastDay: dayOrNull(saved.signIn?.lastDay),
      streak: wholeNumber(saved.signIn?.streak, fresh.signIn.streak),
    },
    seenTips: restoreSeenTips(saved),
    openedChests: restoreChapterList(saved.openedChests),
    settings: restoreSwitches(saved.settings, fresh.settings),
  };
}

/** Saves from before tips existed: anyone past level 1 has already learned the basics. */
function restoreSeenTips(saved) {
  const seen = Array.isArray(saved.seenTips) ? saved.seenTips.filter(isKnownTip) : [];
  if (wholeNumber(saved.furthestLevel, 1) > 1) seen.push(TUTORIAL_TIP);
  return [...new Set(seen)];
}

function restoreChapterList(value) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((chapter) => Number.isInteger(chapter) && chapter >= 1))];
}

function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function wholeNumber(value, fallback) {
  return Number.isInteger(value) && value >= 0 ? value : fallback;
}

function dayOrNull(value) {
  return typeof value === 'string' && DAY_PATTERN.test(value) ? value : null;
}

/** Only the booster kinds the game knows, each a whole number. */
function restoreCounts(saved, fresh) {
  const counts = { ...fresh };
  for (const kind of Object.keys(fresh)) counts[kind] = wholeNumber(saved?.[kind], fresh[kind]);
  return counts;
}

function restoreBestStars(saved) {
  const bestStars = {};
  if (!isObject(saved)) return bestStars;
  for (const [level, stars] of Object.entries(saved)) {
    const isValid = Number(level) >= 1 && Number.isInteger(stars) && stars >= 0 && stars <= STARS.max;
    if (isValid) bestStars[level] = stars;
  }
  return bestStars;
}

function restoreSwitches(saved, fresh) {
  const switches = { ...fresh };
  for (const name of Object.keys(fresh)) {
    if (typeof saved?.[name] === 'boolean') switches[name] = saved[name];
  }
  return switches;
}
