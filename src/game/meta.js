// The player's progress between levels: coins, owned boosters, the furthest level
// reached and best stars, the shop, tips already shown, and the player's settings.
// Levels start from it, and only a win writes back.

import { BOOSTERS, CHAPTERS, META, RULES } from './config.js';
import { coinsKeptOnLoss } from './outcome.js';
import { TUTORIAL_TIP } from './tips.js';

export function emptyBoosterStock() {
  return Object.fromEntries(Object.keys(BOOSTERS).map((kind) => [kind, 0]));
}

export function createMeta() {
  return {
    coins: RULES.startingCoins,
    boosterStock: emptyBoosterStock(),
    furthestLevel: 1,
    bestStars: {}, // level number -> best stars earned
    lastSpinDay: null, // 'YYYY-MM-DD' of the last daily spin
    signIn: { lastDay: null, streak: 0 }, // days claimed in a row
    seenTips: [], // ids of "New!" tips already shown, so each appears once
    openedChests: [], // chapter numbers whose star chest has been opened
    settings: { isSoundOn: true, isMusicOn: true, isVibrationOn: true, showSymbols: true },
  };
}

/** A fresh start for Start over: all progress cleared, but sound and vibration choices kept. */
export function freshStart(meta) {
  return { ...createMeta(), settings: { ...meta.settings } };
}

export function markTipSeen(meta, id) {
  if (!meta.seenTips.includes(id)) meta.seenTips.push(id);
}

/** Flips one on/off setting, for example 'isSoundOn'. */
export function toggleSetting(meta, name) {
  meta.settings[name] = !meta.settings[name];
}

export function isLevelUnlocked(meta, level) {
  return level >= 1 && level <= meta.furthestLevel;
}

/** Every level reached, plus a few locked ones ahead, for the map, filled out to a whole chapter. */
export function mapLevels(meta) {
  const count = Math.ceil((meta.furthestLevel + META.mapPreviewLevels) / CHAPTERS.size) * CHAPTERS.size;
  return Array.from({ length: count }, (_, i) => {
    const level = i + 1;
    return { level, stars: meta.bestStars[level] ?? 0, isUnlocked: isLevelUnlocked(meta, level) };
  });
}

export function grantReward(meta, reward) {
  if (reward.coins) meta.coins += reward.coins;
  if (reward.booster) meta.boosterStock[reward.booster] += reward.count;
}

/** A lost level keeps a share of the coins it earned. Anything it spent comes back. */
export function settleLoss(meta, game) {
  meta.coins += coinsKeptOnLoss(game);
}

/** A won level keeps its coins and boosters, records its stars and opens the next level. */
export function settleWin(meta, game) {
  meta.coins = game.coins;
  meta.boosterStock = { ...game.boosterStock };
  meta.bestStars[game.level] = Math.max(meta.bestStars[game.level] ?? 0, game.stars);
  meta.furthestLevel = Math.max(meta.furthestLevel, game.level + 1);
  markTipSeen(meta, TUTORIAL_TIP); // any win means the basics are learned
}

/** Returns 'bought' | 'not-enough-coins' | 'purchase-unavailable' (real-money items are stubs). */
export function buyShopItem(meta, itemId) {
  const item = META.shop.find((entry) => entry.id === itemId);
  if (!item || item.isPurchase) return 'purchase-unavailable';
  if (meta.coins < item.coins) return 'not-enough-coins';
  meta.coins -= item.coins;
  grantReward(meta, { booster: item.booster, count: item.count });
  return 'bought';
}
