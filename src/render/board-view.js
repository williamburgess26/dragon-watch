// The crate board and crates flying up to their slots.

import { COLORS, GRID } from '../game/config.js';
import { DIRECTIONS } from '../game/board.js';
import { easeInOut, lerp } from '../game/util.js';
import { cellRect, slotCenter } from './layout.js';
import { arrow, circle, roundRect } from './shapes.js';

const PALETTE = { board: '#ebe5f6', dot: '#d3cae8', shine: '#ffffff40' };

const ARROW_ANGLES = { up: -Math.PI / 2, down: Math.PI / 2, left: Math.PI, right: 0 };

const SHAKE_PIXELS = 4;
const SLIDE_PART = 0.3; // share of the flight spent sliding out before flying up
const FLIGHT_ARC = 40; // pixels the crate rises above a straight line

export function drawBoard(ctx, layout, grid, shakes, clock) {
  const { top, height, cell, x: boardX, y: boardY } = layout.board;
  ctx.fillStyle = PALETTE.board;
  ctx.fillRect(0, top, layout.width, height);

  for (let row = 0; row <= GRID.rows; row++) {
    for (let col = 0; col <= GRID.cols; col++) {
      circle(ctx, boardX + col * cell, boardY + row * cell, 1.6, { fill: PALETTE.dot });
    }
  }

  // Top rows first, so each crate's lower lip is overlapped by the row below.
  grid.forEach((cells, row) =>
    cells.forEach((crate, col) => {
      if (!crate) return;
      const rect = cellRect(layout, col, row);
      const shake = shakes.get(crate) ?? 0;
      const offset = shake > 0 ? Math.sin(clock * 70) * SHAKE_PIXELS * shake : 0;
      drawCrate(ctx, rect.x + offset, rect.y, rect.size, crate.color, crate.direction);
    }),
  );
}

export function drawCrate(ctx, x, y, size, color, direction) {
  const { fill, shade } = COLORS[color];
  const lip = size * 0.14;
  const margin = size * 0.06;
  const inner = size - 2 * margin;
  roundRect(ctx, x + margin, y + margin + lip, inner, inner - lip, size * 0.16, { fill: shade });
  roundRect(ctx, x + margin, y + margin, inner, inner - lip, size * 0.16, { fill });
  roundRect(ctx, x + margin + size * 0.08, y + margin + size * 0.06, inner - size * 0.16, size * 0.08, 4, { fill: PALETTE.shine });
  arrow(ctx, x + size / 2, y + (size - lip) / 2, ARROW_ANGLES[direction], size * 0.62);
}

export function drawFlyingCrates(ctx, layout, flyingCrates) {
  for (const { crate, slotIndex, progress } of flyingCrates) {
    const rect = cellRect(layout, crate.col, crate.row);
    const start = { x: rect.x + rect.size / 2, y: rect.y + rect.size / 2 };
    const { dx, dy } = DIRECTIONS[crate.direction];
    const slideEnd = { x: start.x + dx * rect.size * 0.9, y: start.y + dy * rect.size * 0.9 };
    const slot = slotCenter(layout, slotIndex);

    let x, y, scale;
    if (progress < SLIDE_PART) {
      const t = progress / SLIDE_PART;
      x = lerp(start.x, slideEnd.x, t);
      y = lerp(start.y, slideEnd.y, t);
      scale = 1;
    } else {
      const t = easeInOut((progress - SLIDE_PART) / (1 - SLIDE_PART));
      x = lerp(slideEnd.x, slot.x, t);
      y = lerp(slideEnd.y, slot.y, t) - Math.sin(t * Math.PI) * FLIGHT_ARC;
      scale = 1 - t * 0.35;
    }
    const size = rect.size * scale;
    drawCrate(ctx, x - size / 2, y - size / 2, size, crate.color, crate.direction);
  }
}
