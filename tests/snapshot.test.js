import test from 'node:test';
import assert from 'node:assert/strict';
import { RULES } from '../src/game/config.js';
import { createGame } from '../src/game/game.js';
import { restoreGame, snapshotGame } from '../src/game/snapshot.js';
import { playGame } from './playtest-bot.js';

/** The same trip a resumed level takes: snapshot, saved as text, read back. */
function saveAndLoad(game) {
  return restoreGame(JSON.parse(JSON.stringify(snapshotGame(game))));
}

test('a level saved mid-play with shots in flight loads and can still be won', () => {
  const game = createGame(3, RULES.startingCoins);
  playGame(game, { stopWhen: (current) => current.destroyedSegments > 10 && current.shots.length > 1 });
  assert.equal(game.status, 'playing');
  const loaded = saveAndLoad(game);
  assert.equal(loaded.hearts, game.hearts);
  assert.equal(loaded.destroyedSegments, game.destroyedSegments);
  playGame(loaded);
  assert.equal(loaded.status, 'won');
  assert.equal(loaded.destroyedSegments, loaded.totalSegments, 'every segment was still hittable');
});

test('shots in flight go back to their cannons, and their segments can be aimed at again', () => {
  const game = createGame(3, RULES.startingCoins);
  playGame(game, { stopWhen: (current) => current.shots.length > 0 });
  const shotsLeft = (current) => current.slots.reduce((sum, slot) => sum + (slot.cannon?.shotsLeft ?? 0), 0);
  const loaded = saveAndLoad(game);
  assert.equal(shotsLeft(loaded), shotsLeft(game) + game.shots.length);
  assert.equal(loaded.shots.length, 0);
  assert.ok(loaded.dragons.every((dragon) => dragon.segments.every((segment) => !segment.targeted)));
});

test('loaded dragons follow their own paths again', () => {
  const game = createGame(2, RULES.startingCoins);
  playGame(game, { stopWhen: (current) => current.destroyedSegments > 3 });
  const loaded = saveAndLoad(game);
  assert.deepEqual(loaded.dragons.map((dragon) => dragon.path), game.dragons.map((dragon) => dragon.path));
});

test('crates still flying up are in their slots after loading', () => {
  const game = createGame(1, RULES.startingCoins);
  playGame(game, { stopWhen: (current) => current.flyingCrates.length > 0 });
  const loaded = saveAndLoad(game);
  const cannons = loaded.slots.filter((slot) => slot.cannon).map((slot) => slot.cannon);
  assert.ok(cannons.length > 0);
  assert.ok(cannons.every((cannon) => cannon.arrivalTimer <= 0));
});

test('only a running level that has been played is saved', () => {
  const game = createGame(1, RULES.startingCoins);
  assert.equal(snapshotGame(game), null, 'nothing to lose before the first crate');
  playGame(game, { stopWhen: (current) => current.slots.some((slot) => slot.cannon) });
  assert.ok(snapshotGame(game));
  game.status = 'won';
  assert.equal(snapshotGame(game), null);
});

test('missing or broken level data loads as nothing', () => {
  const game = createGame(1, RULES.startingCoins);
  playGame(game, { stopWhen: (current) => current.slots.some((slot) => slot.cannon) });
  for (const data of [null, {}, { status: 'playing', level: 2 }, { ...snapshotGame(game), dragons: [] }]) {
    assert.equal(restoreGame(data), null);
  }
});
