import { GRID } from './config.js';

export const DIRECTIONS = {
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
};

export function createGrid() {
  return Array.from({ length: GRID.rows }, () => Array(GRID.cols).fill(null));
}

export function isInside(col, row) {
  return col >= 0 && col < GRID.cols && row >= 0 && row < GRID.rows;
}

/** True when nothing sits between this cell and the board edge in the given direction. */
export function isPathClear(grid, col, row, direction) {
  const { dx, dy } = DIRECTIONS[direction];
  for (let c = col + dx, r = row + dy; isInside(c, r); c += dx, r += dy) {
    if (grid[r][c]) return false;
  }
  return true;
}

export function canLeave(grid, crate) {
  return isPathClear(grid, crate.col, crate.row, crate.direction);
}
