// Where everything sits on screen, and what a tap at (x, y) hits.
// 1 world unit = the canvas width in pixels.

import { FIELD, GRID, SLOTS } from '../game/config.js';

const BOARD_PADDING = 12;

export function computeLayout(width, height) {
  const scale = width;
  const fieldHeight = FIELD.height * scale;
  const slotBarHeight = SLOTS.barHeight * scale;
  const boardTop = fieldHeight + slotBarHeight;
  const boardHeight = Math.max(0, height - boardTop);
  const cell = Math.max(
    0,
    Math.min((width - 2 * BOARD_PADDING) / GRID.cols, (boardHeight - 2 * BOARD_PADDING) / GRID.rows),
  );

  return {
    width,
    height,
    scale,
    fieldHeight,
    slotBar: {
      top: fieldHeight,
      height: slotBarHeight,
      centerY: SLOTS.centerY * scale,
      radius: Math.min(width / SLOTS.kinds.length / 2 - 6, slotBarHeight * 0.32),
    },
    board: {
      top: boardTop,
      height: boardHeight,
      cell,
      x: (width - cell * GRID.cols) / 2,
      y: boardTop + (boardHeight - cell * GRID.rows) / 2,
    },
    pauseButton: { x: 30, y: 30, radius: 20 },
    speedButton: { x: width - 84, y: 12, width: 70, height: 34 },
  };
}

export function toScreen(layout, point) {
  return { x: point.x * layout.scale, y: point.y * layout.scale };
}

export function slotCenter(layout, index) {
  return { x: (layout.width * (index + 0.5)) / SLOTS.kinds.length, y: layout.slotBar.centerY };
}

export function cellRect(layout, col, row) {
  const { x, y, cell } = layout.board;
  return { x: x + col * cell, y: y + row * cell, size: cell };
}

/** Returns { type: 'pause' | 'speed' | 'slot' | 'crate', ... } or null. */
export function hitTest(layout, x, y) {
  const pause = layout.pauseButton;
  if (Math.hypot(x - pause.x, y - pause.y) <= pause.radius + 8) return { type: 'pause' };

  const speed = layout.speedButton;
  if (x >= speed.x && x <= speed.x + speed.width && y >= speed.y && y <= speed.y + speed.height) {
    return { type: 'speed' };
  }

  const bar = layout.slotBar;
  if (y >= bar.top && y < bar.top + bar.height) {
    return { type: 'slot', index: Math.floor(x / (layout.width / SLOTS.kinds.length)) };
  }

  const { x: boardX, y: boardY, cell } = layout.board;
  const col = Math.floor((x - boardX) / cell);
  const row = Math.floor((y - boardY) / cell);
  if (col >= 0 && col < GRID.cols && row >= 0 && row < GRID.rows) return { type: 'crate', col, row };

  return null;
}
