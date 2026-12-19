// The grid under the crates: a soft tile in every cell, so the rows, columns and
// diagonals a crate slides along are easy to follow. After a blocked tap, the cells
// the crate would have crossed glow red, with a line up to where it is stopped.

import { GRID } from '../game/config.js';
import { DIRECTIONS } from '../game/board.js';
import { cellRect } from './layout.js';
import { roundRect } from './shapes.js';

const PALETTE = {
  tile: '#dcd3ee',
  tileEdge: '#cfc4e6',
  path: '#ff3d5a',
  line: '#ff3d5a',
};

// As a share of a cell.
const TILE_INSET = 0.06;
const TILE_ROUNDING = 0.16;
const PATH_OPACITY = 0.32;
const LINE_WIDTH = 0.07;
const STOP_BAR = 0.34; // the bar across the line where the crate is stopped

export function drawTiles(ctx, layout) {
  for (let row = 0; row < GRID.rows; row++) {
    for (let col = 0; col < GRID.cols; col++) {
      const { x, y, size } = cellRect(layout, col, row);
      const inset = size * TILE_INSET;
      roundRect(ctx, x + inset, y + inset, size - 2 * inset, size - 2 * inset, size * TILE_ROUNDING, {
        fill: PALETTE.tile,
        stroke: PALETTE.tileEdge,
        lineWidth: 1,
      });
    }
  }
}

/** Red tiles under the cells a blocked crate would cross. blockedPath: { crate, path, amount }. */
export function drawBlockedTiles(ctx, layout, blockedPath) {
  if (!blockedPath) return;
  ctx.globalAlpha = PATH_OPACITY * blockedPath.amount;
  for (const { col, row } of blockedPath.path) {
    const { x, y, size } = cellRect(layout, col, row);
    const inset = size * TILE_INSET;
    roundRect(ctx, x + inset, y + inset, size - 2 * inset, size - 2 * inset, size * TILE_ROUNDING, { fill: PALETTE.path });
  }
  ctx.globalAlpha = 1;
}

/** A line from the blocked crate's edge to where it would be stopped, with a bar across the end. */
export function drawBlockedLine(ctx, layout, blockedPath) {
  if (!blockedPath) return;
  const { crate, path, amount } = blockedPath;
  const { dx, dy } = DIRECTIONS[crate.direction];
  const center = (col, row) => {
    const { x, y, size } = cellRect(layout, col, row);
    return { x: x + size / 2, y: y + size / 2, size };
  };
  const start = center(crate.col, crate.row);
  const last = path.length > 0 ? center(path[path.length - 1].col, path[path.length - 1].row) : start;
  const half = start.size / 2;
  const from = { x: start.x + dx * half * 0.7, y: start.y + dy * half * 0.7 };
  const to = { x: last.x + dx * half, y: last.y + dy * half };

  ctx.globalAlpha = amount;
  ctx.strokeStyle = PALETTE.line;
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(2, start.size * LINE_WIDTH);
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  // A bar across the line's end, square to the way the crate was heading.
  const length = Math.hypot(dx, dy);
  const across = { x: (-dy / length) * start.size * STOP_BAR, y: (dx / length) * start.size * STOP_BAR };
  ctx.moveTo(to.x - across.x, to.y - across.y);
  ctx.lineTo(to.x + across.x, to.y + across.y);
  ctx.stroke();
  ctx.globalAlpha = 1;
}
