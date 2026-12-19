// Chapters and their star chests. Each chapter of levels has one chest. It fills with the
// best stars earned in the chapter's levels and opens once, when it holds enough.

import { CHAPTERS } from './config.js';
import { grantReward } from './meta.js';

export function chapterOf(level) {
  return Math.ceil(level / CHAPTERS.size);
}

export function chapterFirstLevel(chapter) {
  return (chapter - 1) * CHAPTERS.size + 1;
}

/** Best stars across the chapter's levels. */
export function chapterStars(meta, chapter) {
  const first = chapterFirstLevel(chapter);
  let stars = 0;
  for (let level = first; level < first + CHAPTERS.size; level++) stars += meta.bestStars[level] ?? 0;
  return stars;
}

/** 'opened' | 'ready' | 'filling' */
export function chestState(meta, chapter) {
  if (meta.openedChests.includes(chapter)) return 'opened';
  return chapterStars(meta, chapter) >= CHAPTERS.chestStars ? 'ready' : 'filling';
}

export function chestRewards(chapter) {
  const { chestCoins, chestBoosters } = CHAPTERS;
  return [{ coins: chestCoins }, { booster: chestBoosters[(chapter - 1) % chestBoosters.length], count: 1 }];
}

/** Opens a full chest and grants its rewards. Returns the rewards, or null if it can't open. */
export function openChest(meta, chapter) {
  if (chestState(meta, chapter) !== 'ready') return null;
  const rewards = chestRewards(chapter);
  rewards.forEach((reward) => grantReward(meta, reward));
  meta.openedChests.push(chapter);
  return rewards;
}

/** True when a chest in a chapter the player has reached is full and waiting to be opened. */
export function hasReadyChest(meta) {
  for (let chapter = 1; chapter <= chapterOf(meta.furthestLevel); chapter++) {
    if (chestState(meta, chapter) === 'ready') return true;
  }
  return false;
}

/** Every best star earned so far, across all levels. */
export function totalStars(meta) {
  return Object.values(meta.bestStars).reduce((sum, stars) => sum + stars, 0);
}
