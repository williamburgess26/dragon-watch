import test from 'node:test';
import assert from 'node:assert/strict';
import { allCrates, canLeave, createGrid, isClearable, mouthCell, pushFromTunnels } from '../src/game/board.js';
import { BOARDS, RULES, levelKind } from '../src/game/config.js';
import { createGame, tapCrate, update } from '../src/game/game.js';
import { useBooster } from '../src/game/boosters.js';
import { createLevel } from '../src/game/level.js';
import { boardKind } from '../src/game/pile.js';
import { restoreGame, snapshotGame } from '../src/game/snapshot.js';
import { createRandom } from '../src/game/util.js';

const FRAME = 1 / 60;

function tunnel(col, row, direction, count) {
  return { col, row, direction, crates: Array.from({ length: count }, (_, i) => ({ direction, color: i % 3, shots: 3 })) };
}

function levelsOfKind(kind, upTo = 80) {
  return Array.from({ length: upTo }, (_, i) => i + 1).filter((level) => boardKind(level, levelKind(level)) === kind);
}

test('boards are flat to start, stacks come in from level 11 and tunnels from level 21', () => {
  for (let level = 1; level < BOARDS.stacksFrom; level++) assert.equal(boardKind(level, levelKind(level)), 'flat');
  assert.ok(levelsOfKind('stacked').every((level) => level >= BOARDS.stacksFrom));
  assert.ok(levelsOfKind('tunnels').every((level) => level >= BOARDS.tunnelsFrom));
  for (const kind of ['flat', 'stacked', 'tunnels', 'mixed']) assert.ok(levelsOfKind(kind).length > 0, kind);
  assert.deepEqual(levelsOfKind('mixed'), [30, 40, 50, 60, 70, 80], 'late bosses mix stacks and tunnels');
});

test('a tunnel pushes its next crate out whenever its mouth is clear, then is gone', () => {
  const grid = createGrid();
  const tunnels = [tunnel(3, 8, 'up', 2)];
  const [first] = pushFromTunnels(grid, tunnels).map(({ crate }) => crate);
  assert.deepEqual([first.col, first.row, first.layer], [3, 7, 0]);
  assert.equal(pushFromTunnels(grid, tunnels).length, 0, 'waits while its mouth is full');
  grid[7][3].pop();
  pushFromTunnels(grid, tunnels);
  assert.equal(tunnels[0].crates.length, 0);
});

test('a tunnel blocks other crates like a wall while it holds crates', () => {
  const grid = createGrid();
  const crate = { col: 1, row: 8, layer: 0, direction: 'right', color: 0, shots: 3 };
  grid[8][1].push(crate);
  const walls = [tunnel(4, 8, 'up', 2)];
  assert.equal(canLeave(grid, crate, walls), false);
  assert.equal(canLeave(grid, crate, []), true, 'once the tunnel is gone the way is clear');
});

test('every level can be cleared, tunnels included, and shots still match segments', () => {
  for (let level = 1; level <= 60; level++) {
    const { grid, tunnels, crates, dragonColors } = createLevel(level, createRandom(level));
    assert.ok(isClearable(grid, tunnels), `level ${level}`);
    const onBoardOrWaiting = allCrates(grid).length + tunnels.reduce((sum, t) => sum + t.crates.length, 0);
    assert.equal(onBoardOrWaiting, crates.length, `level ${level}: every crate is on the board or in a tunnel`);
    const shots = crates.reduce((sum, crate) => sum + crate.shots, 0);
    assert.equal(dragonColors.flat().length, shots, `level ${level}`);
  }
});

test('tunnel levels have 1 or 2 tunnels holding 3 to 6 crates each, the first already out', () => {
  for (const level of levelsOfKind('tunnels', 60)) {
    const game = createGame(level, RULES.startingCoins);
    assert.ok(game.tunnels.length >= 1 && game.tunnels.length <= 2, `level ${level}`);
    for (const { col, row, crates } of game.tunnels) {
      assert.ok(crates.length >= BOARDS.tunnelSizes[0] - 1 && crates.length <= BOARDS.tunnelSizes[1] - 1, `level ${level}`);
      assert.equal(game.grid[row][col].length, 0, 'nothing sits in a tunnel cell');
    }
  }
});

test('in play, a crate leaving the mouth lets the next one out, with an event to animate', () => {
  const game = createGame(levelsOfKind('tunnels')[0], RULES.startingCoins);
  game.freezeTimer = Infinity;
  const [first] = game.tunnels;
  const waiting = first.crates.length;
  const mouth = mouthCell(first);
  game.grid[mouth.row][mouth.col].pop();
  update(game, FRAME);
  assert.equal(first.crates.length, waiting - 1);
  assert.ok(game.events.some((event) => event.type === 'tunnel-push'));
});

test('clear a colour also takes that colour out of the tunnels', () => {
  const game = createGame(levelsOfKind('tunnels')[0], 9999);
  for (const dragon of game.dragons) dragon.head = dragon.path.total * 0.6;
  useBooster(game, 'clearColor', createRandom(1));
  const colors = new Set(allCrates(game.grid).map((crate) => crate.color));
  const waiting = game.tunnels.flatMap((t) => t.crates.map((crate) => crate.color));
  const cleared = [0, 1, 2, 3, 4, 5].find((color) => !colors.has(color) && !waiting.includes(color));
  assert.notEqual(cleared, undefined);
  assert.ok(isClearable(game.grid, game.tunnels));
});

test('tapping a crate blocked by a tunnel shakes it', () => {
  const game = createGame(1, RULES.startingCoins);
  game.grid = createGrid();
  game.grid[8][0].push({ col: 0, row: 8, layer: 0, direction: 'right', color: 0, shots: 3 });
  game.tunnels = [tunnel(3, 8, 'up', 2)];
  assert.equal(tapCrate(game, 0, 8), 'blocked');
});

test('a saved level keeps its tunnels', () => {
  const game = createGame(levelsOfKind('tunnels')[0], RULES.startingCoins);
  game.destroyedSegments = 1;
  const restored = restoreGame(JSON.parse(JSON.stringify(snapshotGame(game))));
  assert.deepEqual(restored.tunnels, game.tunnels);
});

test('a player tapping any free crate, in any order, always clears the board', () => {
  for (let level = 11; level <= 60; level++) {
    const { grid, tunnels } = createLevel(level, createRandom(level));
    const random = createRandom(level * 7);
    let queues = tunnels;
    for (let moves = 0; moves < 200; moves++) {
      const free = allCrates(grid).filter((crate) => canLeave(grid, crate, queues));
      if (free.length === 0) break;
      const crate = free[Math.floor(random() * free.length)];
      grid[crate.row][crate.col].pop();
      pushFromTunnels(grid, queues);
      queues = queues.filter((tunnel) => tunnel.crates.length > 0);
    }
    assert.equal(allCrates(grid).length + queues.length, 0, `level ${level}`);
  }
});

test('the dragon front colours mostly come from crates that are free early', () => {
  const { grid, tunnels, dragonColors } = createLevel(20, createRandom(20));
  const freeColors = new Set(allCrates(grid).filter((crate) => canLeave(grid, crate, tunnels)).map((crate) => crate.color));
  assert.ok(dragonColors.every((colors) => freeColors.has(colors[0])), 'each head colour can be reached at the start');
});
