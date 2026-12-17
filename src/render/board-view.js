// The crate pile and crates flying up to their slots.

import { COLORS, GRID } from '../game/config.js';
import { DIRECTIONS } from '../game/board.js';
import { easeInOut, lerp } from '../game/util.js';
import { cellRect, slotCenter } from './layout.js';
import { arrow, circle, roundRect } from './shapes.js';

const PALETTE = { board: '#ebe5f6', dot: '#d3cae8', shine: '#ffffff40', covered: '#1a17308c', raisedEdge: '#ffffffd9' };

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

  // Top rows first, so each crate's lower lip is overlapped by the row below,
  // and each stack bottom-up, so the raised crates sit on top.
  for (const stacks of grid) {
    for (const stack of stacks) {
      for (const crate of stack) {
        const isTop = crate.layer === stack.length - 1;
        drawStackedCrate(ctx, layout, crate, isTop, { shakes, clock });
      }
    }
  }
}

function drawStackedCrate(ctx, layout, crate, isTop, { shakes, clock }) {
  const rect = cellRect(layout, crate.col, crate.row, crate.layer);
  const shake = shakes.get(crate) ?? 0;
  const offset = shake > 0 ? Math.sin(clock * 70) * SHAKE_PIXELS * shake : 0;
  // Covered crates only peek out below the crate above them, so they get no arrow and a shadow.
  drawCrate(ctx, rect.x + offset, rect.y, rect.size, crate.color, isTop ? crate.direction : null);
  // A white rim on the top crate of a stack separates it from crates it overlaps.
  if (isTop && crate.layer > 0) {
    const margin = rect.size * 0.06;
    const inner = rect.size - 2 * margin;
    roundRect(ctx, rect.x + offset + margin, rect.y + margin, inner, inner, rect.size * 0.16, {
      stroke: PALETTE.raisedEdge,
      lineWidth: 2,
    });
  }
  if (!isTop) {
    const margin = rect.size * 0.06;
    const inner = rect.size - 2 * margin;
    roundRect(ctx, rect.x + offset + margin, rect.y + margin, inner, inner, rect.size * 0.16, { fill: PALETTE.covered });
  }
}

export function drawCrate(ctx, x, y, size, color, direction) {
  const { fill, shade } = COLORS[color];
  const lip = size * 0.14;
  const margin = size * 0.06;
  const inner = size - 2 * margin;
  roundRect(ctx, x + margin, y + margin + lip, inner, inner - lip, size * 0.16, { fill: shade });
  roundRect(ctx, x + margin, y + margin, inner, inner - lip, size * 0.16, { fill });
  roundRect(ctx, x + margin + size * 0.08, y + margin + size * 0.06, inner - size * 0.16, size * 0.08, 4, { fill: PALETTE.shine });
  if (direction) arrow(ctx, x + size / 2, y + (size - lip) / 2, arrowAngle(direction), size * 0.62);
}

function arrowAngle(direction) {
  const { dx, dy } = DIRECTIONS[direction];
  return Math.atan2(dy, dx);
}

export function drawFlyingCrates(ctx, layout, flyingCrates) {
  for (const { crate, slotIndex, progress } of flyingCrates) {
    const rect = cellRect(layout, crate.col, crate.row, crate.layer);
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
