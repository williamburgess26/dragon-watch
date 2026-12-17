// The crate board: each cell holds a stack of crates (bottom first), plus the
// rules for which crates are uncovered and which can slide off the board.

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

/**
 * True when a crate on this layer can slide from the cell to the board edge.
 * It slides at its own height, so it passes over stacks lower than its layer
 * and is stopped by any stack that reaches its layer.
 */
export function isPathClear(grid, col, row, direction, layer = 0) {
  const { dx, dy } = DIRECTIONS[direction];
  for (let c = col + dx, r = row + dy; isInside(c, r); c += dx, r += dy) {
    if (grid[r][c].length > layer) return false;
  }
  return true;
}

/** The top crate of the first stack in this crate's way, or null when its path is clear. */
export function findBlockingCrate(grid, crate) {
  const { dx, dy } = DIRECTIONS[crate.direction];
  for (let c = crate.col + dx, r = crate.row + dy; isInside(c, r); c += dx, r += dy) {
    if (grid[r][c].length > crate.layer) return topCrate(grid, c, r);
  }
  return null;
}

export function canLeave(grid, crate) {
  return isUncovered(grid, crate) && isPathClear(grid, crate.col, crate.row, crate.direction, crate.layer);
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

/**
 * True when every crate can eventually leave. Removing a crate only lowers a stack
 * and uncovers the one below, so it never blocks another: removing any crate that
 * can leave, until none can, is enough to decide it.
 */
export function isClearable(grid) {
  const copy = grid.map((stacks) => stacks.map((stack) => [...stack]));
  let removedOne = true;
  while (removedOne) {
    removedOne = false;
    for (const crate of allCrates(copy)) {
      if (canLeave(copy, crate)) {
        removeTopCrate(copy, crate);
        removedOne = true;
      }
    }
  }
  return allCrates(copy).length === 0;
}
