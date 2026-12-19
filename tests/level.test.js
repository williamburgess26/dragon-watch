import test from 'node:test';
import assert from 'node:assert/strict';
import { DIRECTIONS, allCrates, isClearable } from '../src/game/board.js';
import { CRATE_SHOTS, levelSettings } from '../src/game/config.js';
import { createLevel } from '../src/game/level.js';
import { createRandom } from '../src/game/util.js';

test('every generated board can be cleared', () => {
  for (let level = 1; level <= 20; level++) {
    for (let seed = 1; seed <= 25; seed++) {
      const { grid } = createLevel(level, createRandom(seed));
      assert.ok(isClearable(grid), `level ${level}, seed ${seed}`);
    }
  }
});

test('each colour has exactly as many segments as shots', () => {
  for (let level = 1; level <= 30; level++) {
    const { crates, dragonColors } = createLevel(level, createRandom(level));
    const shots = new Map();
    for (const crate of crates) shots.set(crate.color, (shots.get(crate.color) ?? 0) + crate.shots);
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

test('levels build a pile with diagonal arrows, flat before stacks begin', () => {
  for (let level = 1; level <= 10; level++) {
    const crates = allCrates(createLevel(level, createRandom(level)).grid);
    assert.ok(
      crates.every((crate) => crate.layer === 0),
      `level ${level} is flat`,
    );
    assert.ok(
      crates.some((crate) => DIRECTIONS[crate.direction].isDiagonal),
      `level ${level} has diagonal arrows`,
    );
  }
});

test('crates hold 3 shots at first, then a mix of 2 to 4, then up to 5', () => {
  const shotsOn = (level) => new Set(createLevel(level, createRandom(level)).crates.map((crate) => crate.shots));
  for (let level = 1; level < CRATE_SHOTS.mixFrom; level++) assert.deepEqual(shotsOn(level), new Set([CRATE_SHOTS.plain]));
  assert.deepEqual(shotsOn(CRATE_SHOTS.mixFrom), new Set(CRATE_SHOTS.mix));
  assert.deepEqual(shotsOn(CRATE_SHOTS.bigFrom + 4), new Set(CRATE_SHOTS.bigMix));
});
