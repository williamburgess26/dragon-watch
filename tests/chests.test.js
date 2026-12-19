import test from 'node:test';
import assert from 'node:assert/strict';
import { chapterOf, chapterStars, chestRewards, chestState, hasReadyChest, openChest, totalStars } from '../src/game/chests.js';
import { CHAPTERS, RULES } from '../src/game/config.js';
import { createMeta } from '../src/game/meta.js';
import { SAVE_VERSION, restoreMeta } from '../src/game/save-data.js';

/** A player with these best stars on levels 1, 2, 3... */
function metaWithStars(stars, firstLevel = 1) {
  const meta = createMeta();
  stars.forEach((count, i) => (meta.bestStars[firstLevel + i] = count));
  return meta;
}

test('levels 1-10 are chapter 1 and 11-20 chapter 2', () => {
  assert.deepEqual([1, 10, 11, 20, 21].map(chapterOf), [1, 1, 2, 2, 3]);
});

test("a chapter's chest counts only its own levels' best stars", () => {
  const meta = metaWithStars([3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]); // levels 1-12
  assert.equal(chapterStars(meta, 1), 30);
  assert.equal(chapterStars(meta, 2), 6);
});

test('the chest is filling until it holds enough stars, then ready', () => {
  const almost = metaWithStars(Array(CHAPTERS.chestStars - 1).fill(1));
  assert.equal(chestState(almost, 1), 'filling');
  const enough = metaWithStars([3, 3, 3, 3, 3, 3, 2]); // 20 stars
  assert.equal(chestState(enough, 1), 'ready');
});

test('opening a full chest grants coins and a booster, once', () => {
  const meta = metaWithStars([3, 3, 3, 3, 3, 3, 3]);
  const rewards = openChest(meta, 1);
  assert.deepEqual(rewards, chestRewards(1));
  assert.equal(meta.coins, RULES.startingCoins + CHAPTERS.chestCoins);
  assert.equal(meta.boosterStock[CHAPTERS.chestBoosters[0]], 1);
  assert.equal(chestState(meta, 1), 'opened');
  assert.equal(openChest(meta, 1), null, 'only once');
  assert.equal(meta.coins, RULES.startingCoins + CHAPTERS.chestCoins);
});

test('a chest without enough stars stays shut and gives nothing', () => {
  const meta = metaWithStars([3, 3]);
  assert.equal(openChest(meta, 1), null);
  assert.equal(meta.coins, RULES.startingCoins);
});

test('each chapter in turn gives a different booster', () => {
  const boosters = [1, 2, 3, 4, 5].map((chapter) => chestRewards(chapter)[1].booster);
  assert.deepEqual(boosters, [...CHAPTERS.chestBoosters, CHAPTERS.chestBoosters[0]]);
});

test('opened chests are saved, and junk in the list is dropped', () => {
  const saved = { version: SAVE_VERSION, meta: { openedChests: [1, 2, 2, 0, -1, 'x', 1.5] } };
  assert.deepEqual(restoreMeta(saved).openedChests, [1, 2]);
});

test('the home screen knows the total stars and when a chest is waiting in Past levels', () => {
  const meta = metaWithStars([3, 3, 3, 3, 3, 3, 2, 0, 0, 0]);
  meta.furthestLevel = 11;
  assert.equal(totalStars(meta), 20);
  assert.equal(hasReadyChest(meta), true);
  openChest(meta, 1);
  assert.equal(hasReadyChest(meta), false, 'an opened chest is no longer waiting');
  assert.equal(hasReadyChest(metaWithStars([3, 3])), false);
});
