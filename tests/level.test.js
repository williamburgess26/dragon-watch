import test from 'node:test';
import assert from 'node:assert/strict';
import { DIRECTIONS, allCrates, canLeave, removeTopCrate } from '../src/game/board.js';
import { RULES, levelSettings } from '../src/game/config.js';
import { createLevel } from '../src/game/level.js';
import { createRandom } from '../src/game/util.js';

/**
 * Keeps removing any crate that can leave. Removing a crate only lowers a stack and
 * uncovers the crate below, so it never blocks another and greedy is enough.
 */
function canClearBoard(grid) {
  let removedOne = true;
  while (removedOne) {
    removedOne = false;
    for (const crate of allCrates(grid)) {
      if (canLeave(grid, crate)) {
        removeTopCrate(grid, crate);
        removedOne = true;
      }
    }
  }
  return allCrates(grid).length === 0;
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

test('stacks stay within the level layer count and never float', () => {
  for (let level = 1; level <= 20; level++) {
    const { grid, settings } = createLevel(level, createRandom(level));
    for (const stack of grid.flat()) {
      assert.ok(stack.length <= settings.layerCount, `level ${level}`);
      stack.forEach((crate, layer) => assert.equal(crate.layer, layer));
    }
  }
});

test('levels build a pile with diagonal arrows', () => {
  for (let level = 1; level <= 10; level++) {
    const crates = allCrates(createLevel(level, createRandom(level)).grid);
    assert.ok(
      crates.some((crate) => crate.layer > 0),
      `level ${level} has stacked crates`,
    );
    assert.ok(
      crates.some((crate) => DIRECTIONS[crate.direction].isDiagonal),
      `level ${level} has diagonal arrows`,
    );
  }
});
