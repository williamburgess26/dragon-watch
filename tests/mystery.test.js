import test from 'node:test';
import assert from 'node:assert/strict';
import { allCrates, canLeave, createGrid, isUncovered } from '../src/game/board.js';
import { MYSTERY, RULES } from '../src/game/config.js';
import { createGame, tapCrate, update } from '../src/game/game.js';
import { useBooster } from '../src/game/boosters.js';
import { findHintCrate } from '../src/game/hints.js';
import { createLevel } from '../src/game/level.js';
import { hasMysteryCrates, revealFreeCrates } from '../src/game/mystery.js';
import { restoreGame, snapshotGame } from '../src/game/snapshot.js';
import { levelTip } from '../src/game/tips.js';
import { createRandom } from '../src/game/util.js';

const FRAME = 1 / 60;
const mysteryLevels = Array.from({ length: 80 }, (_, i) => i + 1).filter(hasMysteryCrates);
const isFree = (grid, crate, tunnels) => isUncovered(grid, crate) && canLeave(grid, crate, tunnels);

test('mystery crates come in from level 15, on about half the levels', () => {
  assert.ok(mysteryLevels.every((level) => level >= MYSTERY.from));
  const share = mysteryLevels.length / (80 - MYSTERY.from + 1);
  assert.ok(share > 0.3 && share < 0.7, `share ${share}`);
});

test('a mystery level hides some crates, but never a free one or one in a tunnel', () => {
  for (const level of mysteryLevels) {
    const { grid, tunnels } = createLevel(level, createRandom(level));
    const hidden = allCrates(grid).filter((crate) => crate.isHidden);
    assert.ok(hidden.length > 0, `level ${level}`);
    assert.ok(hidden.every((crate) => !isFree(grid, crate, tunnels)), `level ${level}`);
    assert.ok(tunnels.every((tunnel) => tunnel.crates.every((crate) => !crate.isHidden)));
  }
});

test('mystery crates leave the rest of the level unchanged', () => {
  const level = mysteryLevels[0];
  const strip = ({ isHidden, ...crate }) => crate;
  const once = createLevel(level, createRandom(1));
  const again = createLevel(level, createRandom(1));
  assert.deepEqual(allCrates(once.grid).map(strip), allCrates(again.grid).map(strip));
  assert.deepEqual(once.dragonColors, again.dragonColors);
});

test('a hidden crate shows its colour once its way out is clear, with an event', () => {
  const grid = createGrid();
  const blocker = { col: 3, row: 3, layer: 0, direction: 'down', color: 1, shots: 3 };
  const hidden = { col: 3, row: 2, layer: 0, direction: 'down', color: 0, shots: 4, isHidden: true };
  grid[3][3].push(blocker);
  grid[2][3].push(hidden);
  const game = { grid, tunnels: [], events: [] };
  revealFreeCrates(game);
  assert.equal(hidden.isHidden, true, 'still blocked');
  grid[3][3].pop();
  revealFreeCrates(game);
  assert.equal(hidden.isHidden, false);
  assert.deepEqual(game.events, [{ type: 'crate-revealed', crate: hidden }]);
});

test('in play, no free crate stays hidden and the hint never points at a hidden one', () => {
  const game = createGame(mysteryLevels[0], RULES.startingCoins, { hintDelay: 0 });
  for (let move = 0; move < 30 && game.status === 'playing'; move++) {
    const crate = findHintCrate(game);
    assert.ok(!crate?.isHidden);
    if (crate) tapCrate(game, crate.col, crate.row);
    for (let i = 0; i < 40; i++) update(game, FRAME);
    const stuck = allCrates(game.grid).filter((other) => other.isHidden && isFree(game.grid, other, game.tunnels));
    assert.deepEqual(stuck, []);
  }
});

test('shuffling keeps hidden crates hidden until they come free', () => {
  const game = createGame(mysteryLevels[0], 1000);
  const hiddenBefore = allCrates(game.grid).filter((crate) => crate.isHidden).length;
  useBooster(game, 'shuffle', createRandom(7));
  assert.equal(allCrates(game.grid).filter((crate) => crate.isHidden).length, hiddenBefore);
});

test('a saved level keeps its mystery crates hidden', () => {
  const game = createGame(mysteryLevels[0], RULES.startingCoins);
  const free = allCrates(game.grid).find((crate) => !crate.isHidden && isFree(game.grid, crate, game.tunnels));
  tapCrate(game, free.col, free.row);
  for (let i = 0; i < 60; i++) update(game, FRAME);
  const restored = restoreGame(JSON.parse(JSON.stringify(snapshotGame(game))));
  const hiddenCount = (grid) => allCrates(grid).filter((crate) => crate.isHidden).length;
  assert.ok(hiddenCount(restored.grid) > 0);
  assert.equal(hiddenCount(restored.grid), hiddenCount(game.grid));
});

test('the mystery crates tip waits for a level that has them', () => {
  const seen = ['arrows', 'boosters', 'two-dragons', 'stacked'];
  const plain = Array.from({ length: 10 }, (_, i) => MYSTERY.from + i).find((level) => !hasMysteryCrates(level));
  assert.notEqual(levelTip(plain, seen)?.id, 'mystery');
  assert.equal(levelTip(mysteryLevels[0], seen).id, 'mystery');
});
