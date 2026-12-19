// The crate board: each cell holds a stack of crates (bottom first), plus the rules for
// which crates are uncovered and which can slide off the board. Tunnels sit in cells of
// their own: { col, row, direction, crates }, where `direction` is the side their mouth
// opens to and `crates` waits to come out, next first. A tunnel blocks like a wall while
// it holds crates, pushes the next one out whenever its mouth cell is empty, and is gone
// once it is empty.

import { GRID } from './config.js';

export const DIRECTIONS = {
  up: { dx: 0, dy: -1, isDiagonal: false },
  down: { dx: 0, dy: 1, isDiagonal: false },
  left: { dx: -1, dy: 0, isDiagonal: false },
  right: { dx: 1, dy: 0, isDiagonal: false },
  'up-left': { dx: -1, dy: -1, isDiagonal: true },
  'up-right': { dx: 1, dy: -1, isDiagonal: true },
  'down-left': { dx: -1, dy: 1, isDiagonal: true },
  'down-right': { dx: 1, dy: 1, isDiagonal: true },
};

export function createGrid() {
  return Array.from({ length: GRID.rows }, () => Array.from({ length: GRID.cols }, () => []));
}

export function isInside(col, row) {
  return col >= 0 && col < GRID.cols && row >= 0 && row < GRID.rows;
}

export function topCrate(grid, col, row) {
  return grid[row]?.[col]?.at(-1) ?? null;
}

export function allCrates(grid) {
  return grid.flat(2);
}

export function isUncovered(grid, crate) {
  return topCrate(grid, crate.col, crate.row) === crate;
}

/** True when a cell holds a crate or a wall (a tunnel still holding crates). */
function isFilled(grid, col, row, walls) {
  if (!isInside(col, row)) return false;
  return grid[row][col].length > 0 || walls.some((wall) => wall.col === col && wall.row === row);
}

/**
 * The first thing in the way of a crate sliding from the cell to the board edge, or null
 * when the way is clear: { col, row } of a filled cell. Any crate blocks, however high it
 * sits, and a diagonal crate can't squeeze between two filled cells whose corners touch.
 */
function findBlockingCell(grid, col, row, direction, walls) {
  const { dx, dy, isDiagonal } = DIRECTIONS[direction];
  for (let c = col, r = row; isInside(c + dx, r + dy); c += dx, r += dy) {
    if (isDiagonal && isFilled(grid, c + dx, r, walls) && isFilled(grid, c, r + dy, walls)) return { col: c + dx, row: r };
    if (isFilled(grid, c + dx, r + dy, walls)) return { col: c + dx, row: r + dy };
  }
  return null;
}

/** True when a crate in this cell can slide to the board edge. `walls` are cells that always block. */
export function isPathClear(grid, col, row, direction, walls = []) {
  return findBlockingCell(grid, col, row, direction, walls) === null;
}

/** What is first in this crate's way: the top crate of a stack, or a wall (a tunnel); null when the way is clear. */
export function findBlockingCrate(grid, crate, walls = []) {
  const cell = findBlockingCell(grid, crate.col, crate.row, crate.direction, walls);
  if (!cell) return null;
  return topCrate(grid, cell.col, cell.row) ?? walls.find((wall) => wall.col === cell.col && wall.row === cell.row);
}

export function canLeave(grid, crate, walls = []) {
  return isUncovered(grid, crate) && isPathClear(grid, crate.col, crate.row, crate.direction, walls);
}

export function removeTopCrate(grid, crate) {
  grid[crate.row][crate.col].pop();
}

/** Takes every crate matching `shouldRemove` out of its stack; crates above drop down. Returns how many. */
export function removeCratesWhere(grid, shouldRemove) {
  let removed = 0;
  for (const stacks of grid) {
    stacks.forEach((stack, col) => {
      const kept = stack.filter((crate) => !shouldRemove(crate));
      removed += stack.length - kept.length;
      kept.forEach((crate, layer) => {
        crate.layer = layer;
      });
      stacks[col] = kept;
    });
  }
  return removed;
}

/** The cell in front of a tunnel's mouth, where its crates come out. */
export function mouthCell(tunnel) {
  const { dx, dy } = DIRECTIONS[tunnel.direction];
  return { col: tunnel.col + dx, row: tunnel.row + dy };
}

/** Pushes the next crate out of each tunnel whose mouth cell is empty. Returns [{ tunnel, crate }]. */
export function pushFromTunnels(grid, tunnels) {
  const pushed = [];
  for (const tunnel of tunnels) {
    const { col, row } = mouthCell(tunnel);
    if (tunnel.crates.length === 0 || grid[row][col].length > 0) continue;
    const crate = Object.assign(tunnel.crates.shift(), { col, row, layer: 0 });
    grid[row][col].push(crate);
    pushed.push({ tunnel, crate });
  }
  return pushed;
}

/** Tunnels that still hold crates: an emptied tunnel is gone and frees its cell. */
export function withoutEmptyTunnels(tunnels) {
  return tunnels.filter((tunnel) => tunnel.crates.length > 0);
}

/**
 * Clears a copy of the board in waves: each wave is every crate free to leave at that
 * moment. A tunnel pushes its next crate out as soon as its mouth crate goes, so nothing
 * slips past a mouth, and filled cells only ever empty. So a crate free now stays free,
 * and if this clears the board, any order the player picks can too.
 * Returns { waves, isCleared }.
 */
export function clearingWaves(grid, tunnels = []) {
  const copy = grid.map((stacks) => stacks.map((stack) => [...stack]));
  let queues = tunnels.map((tunnel) => ({ ...tunnel, crates: [...tunnel.crates] }));
  const waves = [];
  for (;;) {
    pushFromTunnels(copy, queues);
    queues = withoutEmptyTunnels(queues);
    const wave = allCrates(copy).filter((crate) => canLeave(copy, crate, queues));
    if (wave.length === 0) break;
    wave.forEach((crate) => removeTopCrate(copy, crate));
    waves.push(wave);
  }
  return { waves, isCleared: allCrates(copy).length === 0 && queues.length === 0 };
}

export function isClearable(grid, tunnels = []) {
  return clearingWaves(grid, tunnels).isCleared;
}
