import test from 'node:test';
import assert from 'node:assert/strict';
import { createCannon } from '../src/game/combat.js';
import { CRATE_SHOTS, RANDOM_EVENTS, RULES } from '../src/game/config.js';
import { isOnScreen, segmentPosition } from '../src/game/dragon.js';
import { createGame, tapSlot, update } from '../src/game/game.js';
import { jamCannon } from '../src/game/random-events.js';
import { createRandom } from '../src/game/util.js';

const FRAME = 1 / 60;

function run(game, seconds, random = createRandom(1)) {
  for (let t = 0; t < seconds; t += FRAME) update(game, FRAME, random);
}

/** Puts a ready cannon in the first slot, matching a segment the first dragon shows on screen. */
function placeCannon(game) {
  const dragon = game.dragons[0];
  dragon.head = dragon.path.total * 0.7; // well inside the plaza, short of the girl
  const onScreen = dragon.segments.find((_, i) => isOnScreen(segmentPosition(dragon, i)));
  const cannon = { ...createCannon(onScreen.color), arrivalTimer: 0 };
  game.slots[0].cannon = cannon;
  return cannon;
}

function eventToasts(game) {
  return game.events.filter((event) => event.type === 'toast' && /jammed/.test(event.text));
}

test('level 1 has no random events', () => {
  const game = createGame(1, RULES.startingCoins);
  assert.equal(game.nextEventIn, null);
  for (const dragon of game.dragons) dragon.head = 1; // bring segments on screen
  run(game, RANDOM_EVENTS.firstDelay + RANDOM_EVENTS.maxGap);
  assert.equal(eventToasts(game).length, 0);
});

test('from the starting level, an event arrives after the first delay', () => {
  const game = createGame(RANDOM_EVENTS.fromLevel, RULES.startingCoins);
  game.freezeTimer = Infinity; // keep the dragons still so the girl isn't reached while we wait
  for (const dragon of game.dragons) dragon.head = 1;
  placeCannon(game).shotsLeft = 999; // a loaded cannon, so there is something to jam
  run(game, RANDOM_EVENTS.firstDelay - 1);
  assert.equal(eventToasts(game).length, 0, 'nothing before the delay');
  run(game, 2);
  assert.equal(eventToasts(game).length, 1);
  assert.ok(game.nextEventIn >= RANDOM_EVENTS.minGap - 1 && game.nextEventIn <= RANDOM_EVENTS.maxGap);
});

test('a jammed cannon holds its fire until the jam clears', () => {
  const game = createGame(1, RULES.startingCoins);
  game.freezeTimer = Infinity; // keep its target in view
  const cannon = placeCannon(game);
  jamCannon(game, 0);
  const shots = cannon.shotsLeft;
  for (let t = 0; t < RANDOM_EVENTS.jamDuration - 0.1; t += FRAME) update(game, FRAME);
  assert.equal(cannon.shotsLeft, shots, 'no shots while jammed');
  for (let t = 0; t < 0.5; t += FRAME) update(game, FRAME);
  assert.equal(cannon.jamTimer, 0, 'the jam clears by itself');
  assert.ok(cannon.shotsLeft < shots, 'and it fires again');
});

test('tapping a jammed cannon fixes it straight away', () => {
  const game = createGame(1, RULES.startingCoins);
  game.freezeTimer = Infinity;
  const cannon = placeCannon(game);
  jamCannon(game, 0);
  tapSlot(game, 0);
  assert.equal(cannon.jamTimer, 0);
  update(game, FRAME);
  assert.ok(cannon.shotsLeft < CRATE_SHOTS.plain, 'it fires on the next frame');
});

test('jams and fixes are reported for sounds', () => {
  const game = createGame(1, RULES.startingCoins);
  placeCannon(game);
  jamCannon(game, 0);
  tapSlot(game, 0);
  const types = game.events.map((event) => event.type);
  assert.ok(['jam', 'unjam'].every((type) => types.includes(type)));
});

test('dragons are never frozen by a random event: only cannons jam', () => {
  const game = createGame(RANDOM_EVENTS.fromLevel + 3, RULES.startingCoins);
  game.freezeTimer = Infinity; // keep the dragons still so the girl isn't reached while we wait
  for (const dragon of game.dragons) dragon.head = 1;
  placeCannon(game).shotsLeft = 999; // a cannon that is always there to jam
  run(game, RANDOM_EVENTS.firstDelay + RANDOM_EVENTS.maxGap * 3);
  const types = new Set(game.events.map((event) => event.type));
  assert.ok(types.has('jam'));
  assert.ok(![...types].some((type) => type.includes('ice')));
});
