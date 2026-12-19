import test from 'node:test';
import assert from 'node:assert/strict';
import { allCrates, canLeave, isUncovered } from '../src/game/board.js';
import { DRAGON, RULES, STARS } from '../src/game/config.js';
import { createGame, tapCrate, update } from '../src/game/game.js';
import { createRandom } from '../src/game/util.js';

const FRAME = 1 / 60;

function newGame(seed = 7) {
  return createGame(1, RULES.startingCoins, { random: createRandom(seed) });
}

function crates(game) {
  return allCrates(game.grid);
}

function run(game, seconds) {
  for (let t = 0; t < seconds; t += FRAME) update(game, FRAME);
}

test('a blocked crate stays on the board', () => {
  const game = newGame();
  const blocked = crates(game).find((crate) => isUncovered(game.grid, crate) && !canLeave(game.grid, crate));
  assert.ok(blocked, 'expected at least one blocked crate');
  assert.equal(tapCrate(game, blocked.col, blocked.row), 'blocked');
  assert.ok(game.grid[blocked.row][blocked.col].includes(blocked));
});

test('a free crate becomes a cannon in the first open slot', () => {
  const game = newGame();
  const free = crates(game).find((crate) => canLeave(game.grid, crate));
  assert.equal(tapCrate(game, free.col, free.row), 'launched');
  assert.ok(!game.grid[free.row][free.col].includes(free));
  assert.equal(game.slots[0].cannon.color, free.color);
  assert.equal(game.slots[0].cannon.shotsLeft, free.shots);
});

test('with every open slot full, tapping a crate asks for more slots', () => {
  const game = newGame();
  const openSlots = game.slots.filter((slot) => slot.kind === 'open').length;
  for (let i = 0; i < openSlots; i++) {
    const free = crates(game).find((crate) => canLeave(game.grid, crate));
    assert.equal(tapCrate(game, free.col, free.row), 'launched');
  }
  const next = crates(game).find((crate) => canLeave(game.grid, crate));
  assert.equal(tapCrate(game, next.col, next.row), 'no-slot');
  assert.ok(game.events.some((event) => event.type === 'toast' && event.text === 'Need more cannon slots'));
});

test('a cannon only destroys segments of its own colour', () => {
  const game = newGame();
  const free = crates(game).find((crate) => canLeave(game.grid, crate));
  tapCrate(game, free.col, free.row);
  run(game, 20);
  const bursts = game.events.filter((event) => event.type === 'burst');
  assert.ok(bursts.every((event) => event.color === free.color));
  assert.ok(game.destroyedSegments <= free.shots);
});

test('freeing a crate, each shot and each hit are reported for sounds', () => {
  const game = newGame();
  const leading = new Set(game.dragons.flatMap((dragon) => dragon.segments.slice(0, 6).map((segment) => segment.color)));
  const free = crates(game).find((crate) => canLeave(game.grid, crate) && leading.has(crate.color));
  tapCrate(game, free.col, free.row);
  run(game, 20);
  const count = (type) => game.events.filter((event) => event.type === type).length;
  assert.equal(count('crate-launched'), 1);
  assert.ok(count('shot') > 0);
  assert.equal(count('segment-hit'), game.destroyedSegments);
});

test('a dragon reaching the girl costs a heart and is knocked back', () => {
  const game = newGame();
  const dragon = game.dragons[0];
  dragon.head = dragon.path.total;
  update(game, FRAME);
  assert.equal(game.hearts, RULES.startingHearts - 1);
  assert.ok(dragon.head <= dragon.path.total - DRAGON.knockback + 0.01);
});

test('losing every heart ends the level', () => {
  const game = newGame();
  for (let i = 0; i < RULES.startingHearts; i++) {
    game.dragons[0].head = game.dragons[0].path.total;
    update(game, FRAME);
  }
  assert.equal(game.status, 'lost');
});

test('destroying every segment wins and pays the bonus', () => {
  const game = newGame();
  for (const dragon of game.dragons) dragon.segments = [];
  game.destroyedSegments = game.totalSegments;
  const coins = game.coins;
  run(game, RULES.winDelay + 0.1);
  assert.equal(game.status, 'won');
  assert.equal(game.coins, coins + RULES.winBonus);
});

function winWithHeartsLeft(game, hearts) {
  game.hearts = hearts;
  for (const dragon of game.dragons) dragon.segments = [];
  game.destroyedSegments = game.totalSegments;
  run(game, RULES.winDelay + 0.1);
}

test('a win earns one star per heart left', () => {
  for (let hearts = 1; hearts <= RULES.startingHearts; hearts++) {
    const game = newGame();
    winWithHeartsLeft(game, hearts);
    assert.equal(game.stars, STARS.byHeartsLeft[hearts]);
    assert.ok(game.events.some((event) => event.type === 'won' && event.stars === game.stars));
  }
  const flawless = newGame();
  winWithHeartsLeft(flawless, RULES.startingHearts);
  assert.equal(flawless.stars, STARS.max);
});

test('coins earned counts every hit plus the win bonus', () => {
  const game = newGame();
  const free = crates(game).find((crate) => canLeave(game.grid, crate));
  tapCrate(game, free.col, free.row);
  run(game, 20);
  assert.equal(game.coinsEarned, game.destroyedSegments * RULES.coinsPerSegment);

  const before = game.coinsEarned;
  winWithHeartsLeft(game, RULES.startingHearts);
  assert.equal(game.coinsEarned, before + RULES.winBonus);
  assert.equal(game.coins, RULES.startingCoins + game.coinsEarned);
});

test('a level number always builds the same board', () => {
  const layout = (game) => crates(game).map(({ col, row, layer, direction, color }) => [col, row, layer, direction, color]);
  for (const level of [1, 4, 9]) {
    const first = createGame(level, RULES.startingCoins);
    const second = createGame(level, RULES.startingCoins);
    assert.deepEqual(layout(second), layout(first), `level ${level}`);
  }
  assert.notDeepEqual(layout(createGame(1, 0)), layout(createGame(2, 0)));
});
