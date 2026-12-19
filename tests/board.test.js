import test from 'node:test';
import assert from 'node:assert/strict';
import { canLeave, createGrid, isClearable, isUncovered, removeCratesWhere } from '../src/game/board.js';
import { RULES } from '../src/game/config.js';
import { createGame, tapCrate } from '../src/game/game.js';
import { createRandom } from '../src/game/util.js';

/** Puts a crate on top of the stack at (col, row) and returns it. */
function stackCrate(grid, col, row, direction, color = 0) {
  const crate = { col, row, layer: grid[row][col].length, direction, color };
  grid[row][col].push(crate);
  return crate;
}

function gameWithGrid(grid) {
  const game = createGame(1, RULES.startingCoins, { random: createRandom(1) });
  game.grid = grid;
  return game;
}

test('a covered crate cannot leave, even with a clear path', () => {
  const grid = createGrid();
  const bottom = stackCrate(grid, 3, 4, 'up');
  stackCrate(grid, 3, 4, 'down');
  assert.equal(isUncovered(grid, bottom), false);
  assert.equal(canLeave(grid, bottom), false);
});

test('tapping a stack moves only its top crate, then uncovers the one below', () => {
  const grid = createGrid();
  const bottom = stackCrate(grid, 3, 4, 'up', 1);
  const top = stackCrate(grid, 3, 4, 'down', 2);
  const game = gameWithGrid(grid);

  assert.equal(tapCrate(game, 3, 4), 'launched');
  assert.equal(game.slots[0].cannon.color, top.color);
  assert.deepEqual(grid[4][3], [bottom]);

  assert.equal(tapCrate(game, 3, 4), 'launched');
  assert.equal(game.slots[1].cannon.color, bottom.color);
  assert.deepEqual(grid[4][3], []);
});

test('any crate in the way blocks, however high the moving crate sits', () => {
  const grid = createGrid();
  stackCrate(grid, 1, 4, 'up');
  const raised = stackCrate(grid, 1, 4, 'right');
  assert.equal(canLeave(grid, raised), true);
  stackCrate(grid, 3, 4, 'up');
  assert.equal(canLeave(grid, raised), false, 'a single crate stops a raised one');
});

test('a diagonal crate cannot squeeze between two crates whose corners touch', () => {
  const grid = createGrid();
  const diagonal = stackCrate(grid, 3, 4, 'up-right');
  stackCrate(grid, 4, 4, 'down');
  assert.equal(canLeave(grid, diagonal), true, 'one side neighbour leaves room');
  stackCrate(grid, 3, 3, 'down');
  assert.equal(canLeave(grid, diagonal), false, 'two side neighbours close the gap');
  grid[3][3].pop();
  stackCrate(grid, 5, 3, 'down');
  stackCrate(grid, 4, 2, 'down');
  assert.equal(canLeave(grid, diagonal), false, 'further along the diagonal too');
  grid[2][4].pop();
  stackCrate(grid, 5, 2, 'down');
  assert.equal(canLeave(grid, diagonal), false, 'a crate on the diagonal blocks');
});

test('tapping a blocked top crate leaves the whole stack in place', () => {
  const grid = createGrid();
  const bottom = stackCrate(grid, 3, 4, 'left');
  const top = stackCrate(grid, 3, 4, 'up');
  stackCrate(grid, 3, 2, 'down');
  stackCrate(grid, 3, 2, 'down');
  const game = gameWithGrid(grid);

  assert.equal(tapCrate(game, 3, 4), 'blocked');
  assert.deepEqual(grid[4][3], [bottom, top]);
});

test('two crates pointing at each other make a board that cannot be cleared', () => {
  const grid = createGrid();
  stackCrate(grid, 2, 4, 'right');
  stackCrate(grid, 4, 4, 'left');
  assert.equal(isClearable(grid), false);

  grid[4][4][0].direction = 'down';
  assert.equal(isClearable(grid), true, 'turning one away frees both');
});

test('removing a crate from a stack drops the crates above it a layer', () => {
  const grid = createGrid();
  stackCrate(grid, 3, 4, 'up', 0);
  stackCrate(grid, 3, 4, 'up', 1);
  const top = stackCrate(grid, 3, 4, 'up', 0);
  assert.equal(
    removeCratesWhere(grid, (crate) => crate.color === 1),
    1,
  );
  assert.equal(grid[4][3].length, 2);
  assert.equal(top.layer, 1);
  assert.equal(grid[4][3][1], top);
});
