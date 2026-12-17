import test from 'node:test';
import assert from 'node:assert/strict';
import { canLeave } from '../src/game/board.js';
import { RULES, levelSettings } from '../src/game/config.js';
import { createLevel } from '../src/game/level.js';
import { createRandom } from '../src/game/util.js';

/** Keeps removing any crate that can leave. Removing a crate never blocks another, so greedy is enough. */
function canClearBoard(grid) {
  let removedOne = true;
  while (removedOne) {
    removedOne = false;
    for (const row of grid) {
      for (const crate of row) {
        if (crate && canLeave(grid, crate)) {
          grid[crate.row][crate.col] = null;
          removedOne = true;
        }
      }
    }
  }
  return grid.every((row) => row.every((cell) => cell === null));
}

test('every generated board can be cleared', () => {
  for (let level = 1; level <= 20; level++) {
    for (let seed = 1; seed <= 25; seed++) {
      const { grid } = createLevel(level, createRandom(seed));
      assert.ok(canClearBoard(grid), `level ${level}, seed ${seed}`);
    }
  }
});

test('each colour has exactly as many segments as shots', () => {
  for (let level = 1; level <= 10; level++) {
    const { crates, dragonColors } = createLevel(level, createRandom(level));
    const shots = new Map();
    for (const crate of crates) shots.set(crate.color, (shots.get(crate.color) ?? 0) + RULES.shotsPerCannon);
    const segments = new Map();
    for (const color of dragonColors.flat()) segments.set(color, (segments.get(color) ?? 0) + 1);
    assert.deepEqual(segments, shots);
  }
});

test('crate count and colours follow the level settings', () => {
  for (let level = 1; level <= 10; level++) {
    const settings = levelSettings(level);
    const { crates } = createLevel(level, createRandom(99));
    assert.ok(crates.length > 0 && crates.length <= settings.crateCount);
    assert.ok(crates.every((crate) => crate.color < settings.colorCount));
  }
});
