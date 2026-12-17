import test from 'node:test';
import assert from 'node:assert/strict';
import { useBooster } from '../src/game/boosters.js';
import { CHAPTERS, META, RULES } from '../src/game/config.js';
import { createGame, update } from '../src/game/game.js';
import { buyShopItem, createMeta, isLevelUnlocked, mapLevels, settleWin, toggleSetting } from '../src/game/meta.js';
import { canSpin, claimSignIn, daysBetween, signInRewardDue, spinWheel } from '../src/game/rewards.js';
import { createRandom } from '../src/game/util.js';

const FRAME = 1 / 60;

function winLevel(game, hearts = RULES.startingHearts) {
  game.hearts = hearts;
  for (const dragon of game.dragons) dragon.segments = [];
  game.destroyedSegments = game.totalSegments;
  for (let t = 0; t < RULES.winDelay + 0.1; t += FRAME) update(game, FRAME);
}

test('a new player starts on level 1 with the starting coins', () => {
  const meta = createMeta();
  assert.equal(meta.coins, RULES.startingCoins);
  assert.equal(isLevelUnlocked(meta, 1), true);
  assert.equal(isLevelUnlocked(meta, 2), false);
  const levels = mapLevels(meta);
  assert.equal(levels.length, CHAPTERS.size, 'the first chapter, filled out');
  assert.deepEqual(levels[0], { level: 1, stars: 0, isUnlocked: true });
});

test('a win saves coins and boosters, records stars and opens the next level', () => {
  const meta = createMeta();
  meta.boosterStock.freeze = 2;
  const game = createGame(1, meta.coins, { boosterStock: meta.boosterStock });
  useBooster(game, 'freeze');
  winLevel(game, 2);
  settleWin(meta, game);
  assert.equal(meta.coins, game.coins);
  assert.equal(meta.boosterStock.freeze, 1);
  assert.equal(meta.bestStars[1], 2);
  assert.equal(isLevelUnlocked(meta, 2), true);
});

test('a game never changes the saved progress until the win is settled', () => {
  const meta = createMeta();
  meta.boosterStock.shuffle = 1;
  const game = createGame(1, meta.coins, { boosterStock: meta.boosterStock });
  useBooster(game, 'shuffle', createRandom(1));
  game.coins += 99;
  assert.equal(meta.boosterStock.shuffle, 1);
  assert.equal(meta.coins, RULES.startingCoins);
});

test('replaying a level keeps the best stars', () => {
  const meta = createMeta();
  const first = createGame(1, meta.coins);
  winLevel(first, 3);
  settleWin(meta, first);
  const replay = createGame(1, meta.coins);
  winLevel(replay, 1);
  settleWin(meta, replay);
  assert.equal(meta.bestStars[1], 3);
  assert.equal(meta.furthestLevel, 2);
});

test('an owned booster is used before any coins are spent', () => {
  const game = createGame(1, 0, { boosterStock: { extraSlot: 1, shuffle: 0, freeze: 0, clearColor: 0 } });
  assert.equal(useBooster(game, 'extraSlot'), true);
  assert.equal(game.boosterStock.extraSlot, 0);
  assert.equal(game.coins, 0);
});

test('the shop sells bundles for coins and refuses stubbed purchases', () => {
  const meta = createMeta();
  meta.coins = 1000;
  const bundle = META.shop.find((item) => item.booster === 'shuffle');
  assert.equal(buyShopItem(meta, bundle.id), 'bought');
  assert.equal(meta.boosterStock.shuffle, bundle.count);
  assert.equal(meta.coins, 1000 - bundle.coins);

  meta.coins = 0;
  assert.equal(buyShopItem(meta, bundle.id), 'not-enough-coins');
  assert.equal(meta.boosterStock.shuffle, bundle.count);

  for (const item of META.shop.filter((entry) => entry.isPurchase)) {
    assert.equal(buyShopItem(meta, item.id), 'purchase-unavailable');
  }
  assert.equal(meta.coins, 0, 'a stub never grants anything');
});

test('days between dates count whole days, across months and years', () => {
  assert.equal(daysBetween('2026-12-31', '2027-01-01'), 1);
  assert.equal(daysBetween('2026-02-28', '2026-03-01'), 1);
  assert.equal(daysBetween('2026-12-17', '2026-12-17'), 0);
});

test('the wheel spins once a day and pays its prize', () => {
  const meta = createMeta();
  const index = spinWheel(meta, '2026-12-17', createRandom(3));
  assert.ok(index >= 0 && index < META.spinPrizes.length);
  const prize = META.spinPrizes[index];
  if (prize.coins) assert.equal(meta.coins, RULES.startingCoins + prize.coins);
  else assert.equal(meta.boosterStock[prize.booster], prize.count);

  assert.equal(canSpin(meta, '2026-12-17'), false);
  assert.equal(spinWheel(meta, '2026-12-17', createRandom(4)), null);
  assert.equal(canSpin(meta, '2026-12-18'), true);
});

test('signing in on following days walks through the rewards and loops after 7', () => {
  const meta = createMeta();
  const days = META.signInRewards.length + 1;
  for (let i = 0; i < days; i++) {
    const today = `2026-12-${String(10 + i).padStart(2, '0')}`;
    assert.equal(claimSignIn(meta, today), i % META.signInRewards.length);
    assert.equal(signInRewardDue(meta, today), null, 'only once a day');
  }
});

test('missing a day starts the sign-in streak again', () => {
  const meta = createMeta();
  claimSignIn(meta, '2026-12-10');
  claimSignIn(meta, '2026-12-11');
  assert.equal(signInRewardDue(meta, '2026-12-12'), 2);
  assert.equal(signInRewardDue(meta, '2026-12-13'), 0);
  assert.equal(claimSignIn(meta, '2026-12-13'), 0);
});

test('sound and vibration start on and switch off and on independently', () => {
  const meta = createMeta();
  assert.deepEqual(meta.settings, { isSoundOn: true, isMusicOn: true, isVibrationOn: true, showSymbols: true });
  toggleSetting(meta, 'isSoundOn');
  assert.deepEqual(meta.settings, { isSoundOn: false, isMusicOn: true, isVibrationOn: true, showSymbols: true });
  toggleSetting(meta, 'isSoundOn');
  assert.equal(meta.settings.isSoundOn, true);
});
