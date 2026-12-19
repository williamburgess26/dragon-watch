import test from 'node:test';
import assert from 'node:assert/strict';
import { allCrates, canLeave, isClearable } from '../src/game/board.js';
import { useBooster } from '../src/game/boosters.js';
import { BOOSTERS } from '../src/game/config.js';
import { segmentDistance } from '../src/game/dragon.js';
import { createGame, tapCrate, update } from '../src/game/game.js';
import { createRandom } from '../src/game/util.js';

const FRAME = 1 / 60;
const PLENTY_OF_COINS = 1000;

function newGame(level = 3) {
  return createGame(level, PLENTY_OF_COINS);
}

function colorCounts(colors) {
  const counts = new Map();
  for (const color of colors) counts.set(color, (counts.get(color) ?? 0) + 1);
  return counts;
}

/** Every colour must have exactly as many segments left as shots, or the level can't be won. */
function shotsMatchSegments(game) {
  const shots = new Map();
  const addShots = (color, count) => shots.set(color, (shots.get(color) ?? 0) + count);
  for (const crate of allCrates(game.grid)) addShots(crate.color, crate.shots);
  for (const slot of game.slots) if (slot.cannon) addShots(slot.cannon.color, slot.cannon.shotsLeft);
  for (const shot of game.shots) addShots(shot.color, 1);
  const segments = colorCounts(game.dragons.flatMap((dragon) => dragon.segments.map((segment) => segment.color)));
  return [...new Set([...shots.keys(), ...segments.keys()])].every(
    (color) => (shots.get(color) ?? 0) === (segments.get(color) ?? 0),
  );
}

test('a booster the player cannot afford does nothing and says why', () => {
  const game = createGame(1, BOOSTERS.freeze.cost - 1);
  assert.equal(useBooster(game, 'freeze'), false);
  assert.equal(game.freezeTimer, 0);
  assert.equal(game.coins, BOOSTERS.freeze.cost - 1);
  assert.ok(game.events.some((event) => event.type === 'toast' && event.text.includes('coins')));
  assert.ok(game.events.some((event) => event.type === 'denied'), 'plays the no sound');
});

test('+1 slot turns the VIP socket into a cannon slot, once per level', () => {
  const game = newGame();
  assert.equal(useBooster(game, 'extraSlot'), true);
  assert.equal(game.coins, PLENTY_OF_COINS - BOOSTERS.extraSlot.cost);
  const openSlots = game.slots.filter((slot) => slot.kind === 'open' || slot.kind === 'temporary').length;
  for (let i = 0; i < openSlots; i++) {
    const free = allCrates(game.grid).find((crate) => canLeave(game.grid, crate));
    assert.equal(tapCrate(game, free.col, free.row), 'launched');
  }
  assert.ok(game.slots.find((slot) => slot.kind === 'temporary').cannon);
  assert.equal(useBooster(game, 'extraSlot'), false, 'a second one is refused and not charged');
  assert.equal(game.coins, PLENTY_OF_COINS - BOOSTERS.extraSlot.cost);
});

test('shuffle keeps every colour, moves crates and leaves a clearable board', () => {
  for (const level of [1, 4, 9]) {
    const game = newGame(level);
    const before = allCrates(game.grid);
    assert.equal(useBooster(game, 'shuffle', createRandom(level)), true);
    const after = allCrates(game.grid);
    assert.deepEqual(colorCounts(after.map((c) => c.color)), colorCounts(before.map((c) => c.color)));
    assert.ok(isClearable(game.grid), `level ${level}`);
    assert.ok(shotsMatchSegments(game));
  }
});

test('freeze stops the dragons for its duration, then they move again', () => {
  const game = newGame();
  const startHead = game.dragons[0].head;
  useBooster(game, 'freeze');
  for (let t = 0; t < BOOSTERS.freeze.duration - 0.1; t += FRAME) update(game, FRAME);
  assert.equal(game.dragons[0].head, startHead);
  for (let t = 0; t < 1; t += FRAME) update(game, FRAME);
  assert.ok(game.dragons[0].head > startHead);
});

test('clear a colour removes its crates and the matching segments', () => {
  for (const level of [1, 4, 9, 18]) {
    const game = newGame(level);
    const segmentsBefore = game.dragons.reduce((sum, dragon) => sum + dragon.segments.length, 0);
    const cratesBefore = allCrates(game.grid).length;
    const shotsBefore = allCrates(game.grid).reduce((sum, crate) => sum + crate.shots, 0);
    assert.equal(useBooster(game, 'clearColor', createRandom(level)), true);
    const cratesRemoved = cratesBefore - allCrates(game.grid).length;
    const shotsRemoved = shotsBefore - allCrates(game.grid).reduce((sum, crate) => sum + crate.shots, 0);
    const segmentsAfter = game.dragons.reduce((sum, dragon) => sum + dragon.segments.length, 0);
    assert.ok(cratesRemoved > 0);
    assert.equal(segmentsBefore - segmentsAfter, shotsRemoved);
    assert.equal(game.destroyedSegments, shotsRemoved);
    assert.ok(isClearable(game.grid), `level ${level}`);
    assert.ok(shotsMatchSegments(game));
    assert.ok(allCrates(game.grid).every((crate) => game.grid[crate.row][crate.col][crate.layer] === crate));
  }
});

test('clear a colour picks the colour closest to the girl', () => {
  const game = newGame();
  const boardColors = new Set(allCrates(game.grid).map((crate) => crate.color));
  const leader = game.dragons
    .map((dragon) => {
      const index = dragon.segments.findIndex((segment) => boardColors.has(segment.color));
      return { color: dragon.segments[index].color, distance: segmentDistance(dragon, index) };
    })
    .sort((a, b) => b.distance - a.distance)[0];
  useBooster(game, 'clearColor', createRandom(1));
  assert.ok(allCrates(game.grid).every((crate) => crate.color !== leader.color));
});

test('a level can still be won after every booster is used', () => {
  const game = newGame(4);
  const random = createRandom(4);
  for (const kind of ['extraSlot', 'shuffle', 'freeze', 'clearColor', 'clearColor']) useBooster(game, kind, random);
  assert.ok(isClearable(game.grid));
  assert.ok(shotsMatchSegments(game));
  assert.ok(game.destroyedSegments <= game.totalSegments);
});
