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

export function canLeave(grid, crate) {
  return isUncovered(grid, crate) && isPathClear(grid, crate.col, crate.row, crate.direction, crate.layer);
}

export function removeTopCrate(grid, crate) {
  grid[crate.row][crate.col].pop();
}
