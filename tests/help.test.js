import test from 'node:test';
import assert from 'node:assert/strict';
import { createGrid, describeBlock, findBlockingCrate } from '../src/game/board.js';
import { createCannon } from '../src/game/combat.js';
import { HINTS, RULES } from '../src/game/config.js';
import { createSegment, dangerAmount, isOnScreen, segmentPosition, upcomingColors } from '../src/game/dragon.js';
import { createGame, tapCrate, update } from '../src/game/game.js';
import { findHintCrate } from '../src/game/hints.js';
import { createRandom } from '../src/game/util.js';

const FRAME = 1 / 60;

function stackCrate(grid, col, row, direction, color = 0, shots = 3) {
  const crate = { col, row, layer: grid[row][col].length, direction, color, shots };
  grid[row][col].push(crate);
  return crate;
}

/** A still game (dragons frozen) with this grid, and one dragon showing these colours. */
function stillGame(grid, colors) {
  const game = createGame(1, RULES.startingCoins, { random: createRandom(1) });
  game.grid = grid;
  game.freezeTimer = Infinity;
  const [dragon, ...others] = game.dragons;
  for (const other of others) other.segments = [];
  dragon.segments = colors.map(createSegment);
  dragon.head = dragon.path.total * 0.7; // well inside the plaza, short of the girl
  return game;
}

function visibleCount(dragon) {
  return dragon.segments.filter((_, i) => isOnScreen(segmentPosition(dragon, i))).length;
}

test('a blocked crate names the first crate in its way', () => {
  const grid = createGrid();
  const crate = stackCrate(grid, 1, 4, 'right');
  const blocker = stackCrate(grid, 4, 4, 'up');
  stackCrate(grid, 6, 4, 'up');
  assert.equal(findBlockingCrate(grid, crate), blocker);
});

test('a clear path has no blocker, and a squeeze names a side crate', () => {
  const grid = createGrid();
  const crate = stackCrate(grid, 1, 4, 'right');
  assert.equal(findBlockingCrate(grid, crate), null);
  const diagonal = stackCrate(grid, 3, 6, 'down-right');
  const side = stackCrate(grid, 4, 6, 'up');
  stackCrate(grid, 3, 7, 'up');
  assert.equal(findBlockingCrate(grid, diagonal), side);
  assert.equal(describeBlock(grid, diagonal).blockers.length, 2, 'both crates pinching the corner');
  assert.deepEqual(describeBlock(grid, diagonal).path, [], 'it cannot move at all');
});

test('tapping a blocked crate reports what blocks it', () => {
  const grid = createGrid();
  stackCrate(grid, 1, 4, 'right');
  const blocker = stackCrate(grid, 4, 4, 'up');
  const game = stillGame(grid, [0, 0, 0]);
  tapCrate(game, 1, 4);
  const shake = game.events.find((event) => event.type === 'shake');
  assert.deepEqual(shake.blockers, [blocker]);
  assert.deepEqual(shake.path, [{ col: 2, row: 4 }, { col: 3, row: 4 }], 'the empty cells before the blocker');
});

test('the hint picks a free crate in the colour closest to the girl', () => {
  const grid = createGrid();
  stackCrate(grid, 0, 0, 'up', 1);
  const wanted = stackCrate(grid, 6, 8, 'down', 2);
  const game = stillGame(grid, [2, 1, 1]);
  assert.equal(findHintCrate(game), wanted);
});

test('the hint skips colours a loaded cannon already covers', () => {
  const grid = createGrid();
  const other = stackCrate(grid, 0, 0, 'up', 1);
  stackCrate(grid, 6, 8, 'down', 2);
  const game = stillGame(grid, [2, 1, 1]);
  game.slots[0].cannon = createCannon(2); // three shots of colour 2 for one segment
  assert.equal(findHintCrate(game), other);
});

test('with every slot busy there is no hint', () => {
  const grid = createGrid();
  stackCrate(grid, 0, 0, 'up', 1);
  const game = stillGame(grid, [1]);
  for (const slot of game.slots) if (slot.kind === 'open') slot.cannon = createCannon(3);
  assert.equal(findHintCrate(game), null);
});

test('after the idle delay a hint appears, and any move hides it', () => {
  const grid = createGrid();
  const crate = stackCrate(grid, 0, 0, 'up', 1);
  stackCrate(grid, 6, 4, 'up', 3);
  const game = stillGame(grid, [1, 1]);
  for (let t = 0; t < HINTS.idleDelay - 0.5; t += FRAME) update(game, FRAME);
  assert.equal(game.hintCrate, null, 'not yet');
  for (let t = 0; t < 1; t += FRAME) update(game, FRAME);
  assert.equal(game.hintCrate, crate);
  tapCrate(game, 6, 4);
  assert.equal(game.hintCrate, null);
});

test("a cannon whose colour isn't on screen is marked as waiting", () => {
  const game = stillGame(createGrid(), [1, 1, 1]);
  const cannon = { ...createCannon(4), arrivalTimer: 0 };
  game.slots[0].cannon = cannon;
  update(game, FRAME);
  assert.equal(cannon.isWaiting, true);

  const matching = { ...createCannon(1), arrivalTimer: 0 };
  game.slots[1].cannon = matching;
  update(game, FRAME);
  assert.equal(matching.isWaiting, false);
});

test('upcoming colours list only the segments still off-screen, in order', () => {
  const game = stillGame(createGrid(), [0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5]);
  const dragon = game.dragons[0];
  const visible = visibleCount(dragon);
  assert.ok(visible > 0 && visible < dragon.segments.length, 'some segments still to come');
  const expected = dragon.segments.slice(visible, visible + HINTS.upcomingCount).map((s) => s.color);
  assert.deepEqual(upcomingColors(dragon, HINTS.upcomingCount), expected);
});

test('danger rises as a dragon nears the girl, and is reported once per approach', () => {
  const game = createGame(1, RULES.startingCoins);
  const [dragon] = game.dragons;
  assert.equal(dangerAmount(dragon), 0);

  dragon.head = dragon.path.total - 0.1;
  assert.ok(dangerAmount(dragon) > 0);
  update(game, FRAME);
  update(game, FRAME);
  assert.equal(game.events.filter((event) => event.type === 'danger').length, 1);
});

test('tapping a free crate with every slot busy reports the slots are full', () => {
  const grid = createGrid();
  stackCrate(grid, 0, 0, 'up', 1);
  const game = stillGame(grid, [1]);
  for (const slot of game.slots) if (slot.kind === 'open') slot.cannon = createCannon(3);
  tapCrate(game, 0, 0);
  assert.ok(game.events.some((event) => event.type === 'slots-full'));
});

test('the hint picks the crate whose shots fit the segments on show, so none are left over', () => {
  const grid = createGrid();
  stackCrate(grid, 0, 0, 'up', 2, 4);
  const fits = stackCrate(grid, 6, 0, 'up', 2, 2);
  const game = stillGame(grid, [2, 2]);
  assert.equal(findHintCrate(game), fits);
  // With more on show, the bigger crate fits.
  const busier = stillGame(grid, [2, 2, 2, 2]);
  assert.equal(findHintCrate(busier).shots, 4);
});
