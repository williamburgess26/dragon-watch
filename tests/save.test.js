import test from 'node:test';
import assert from 'node:assert/strict';
import { createMeta, freshStart, settleWin } from '../src/game/meta.js';
import { createGame } from '../src/game/game.js';
import { claimSignIn, spinWheel } from '../src/game/rewards.js';
import { SAVE_VERSION, restoreMeta, toSaveData } from '../src/game/save-data.js';
import { createRandom } from '../src/game/util.js';

/** Saving goes through JSON text, like local storage. */
function saveAndLoad(meta) {
  return restoreMeta(JSON.parse(JSON.stringify(toSaveData(meta))));
}

function playedMeta() {
  const meta = createMeta();
  const game = createGame(1, meta.coins);
  game.status = 'won';
  game.stars = 2;
  game.coins += 75;
  game.boosterStock.freeze = 2;
  settleWin(meta, game);
  spinWheel(meta, '2026-12-17', createRandom(5));
  claimSignIn(meta, '2026-12-17');
  meta.settings.isSoundOn = false;
  return meta;
}

test('everything the player has earned comes back after saving', () => {
  const meta = playedMeta();
  assert.deepEqual(saveAndLoad(meta), meta);
});

test('no save, or a damaged one, starts fresh', () => {
  for (const data of [null, undefined, 'oops', 42, [], {}, { version: SAVE_VERSION }]) {
    assert.deepEqual(restoreMeta(data), createMeta());
  }
});

test('a save from an unknown version starts fresh instead of guessing', () => {
  const data = toSaveData(playedMeta());
  data.version = SAVE_VERSION + 1;
  assert.deepEqual(restoreMeta(data), createMeta());
});

test('missing parts of a save are filled in and the rest is kept', () => {
  const restored = restoreMeta({ version: SAVE_VERSION, meta: { coins: 420, furthestLevel: 6 } });
  const fresh = createMeta();
  assert.equal(restored.coins, 420);
  assert.equal(restored.furthestLevel, 6);
  assert.deepEqual(restored.boosterStock, fresh.boosterStock);
  assert.deepEqual(restored.signIn, fresh.signIn);
  assert.deepEqual(restored.settings, fresh.settings);
});

test('impossible values are replaced, one field at a time', () => {
  const restored = restoreMeta({
    version: SAVE_VERSION,
    meta: {
      coins: -5,
      furthestLevel: 0,
      boosterStock: { shuffle: 2, freeze: 'lots', rocket: 9 },
      bestStars: { 1: 3, 2: 7, 0: 1, 3: 1.5 },
      lastSpinDay: 'yesterday',
      signIn: { lastDay: '2026-12-16', streak: 3 },
      settings: { isSoundOn: 'no', isVibrationOn: false },
    },
  });
  const fresh = createMeta();
  assert.equal(restored.coins, fresh.coins);
  assert.equal(restored.furthestLevel, 1);
  assert.deepEqual(restored.boosterStock, { ...fresh.boosterStock, shuffle: 2 });
  assert.deepEqual(restored.bestStars, { 1: 3 });
  assert.equal(restored.lastSpinDay, null);
  assert.deepEqual(restored.signIn, { lastDay: '2026-12-16', streak: 3 });
  assert.deepEqual(restored.settings, { isSoundOn: true, isMusicOn: true, isVibrationOn: false, showSymbols: true });
});

test('starting over clears progress but keeps sound and vibration choices', () => {
  const meta = playedMeta();
  const restarted = freshStart(meta);
  assert.deepEqual(restarted, { ...createMeta(), settings: { ...createMeta().settings, isSoundOn: false } });
  assert.notEqual(restarted.settings, meta.settings, 'a copy, not shared');
});
