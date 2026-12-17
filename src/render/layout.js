// Where everything sits on screen, and what a tap at (x, y) hits.
// 1 world unit = the canvas width in pixels.

import { BOOSTERS, FIELD, GRID, SLOTS } from '../game/config.js';

const BOARD_PADDING = 12;
const LAYER_LIFT = 0.3; // share of a cell each crate layer is drawn above the one below

// Booster buttons sit in the plaza's bottom corners, two each side of the girl.
const BOOSTER_X = [0.09, 0.22, 0.78, 0.91]; // centres, as a share of the width
const BOOSTER_RADIUS = 0.05; // share of the width
const BOOSTER_RAISE = 0.075; // how far above the plaza's bottom edge, as a share of the width
const BOOSTER_TAP_MARGIN = 6; // extra pixels around each button that still count as a tap

export function computeLayout(width, height) {
  const scale = width;
  const fieldHeight = FIELD.height * scale;
  const slotBarHeight = SLOTS.barHeight * scale;
  const boardTop = fieldHeight + slotBarHeight;
  const boardHeight = Math.max(0, height - boardTop);
  // Leave headroom above the top row for raised layers.
  const pileRows = GRID.rows + (GRID.maxLayers - 1) * LAYER_LIFT;
  const cell = Math.max(
    0,
    Math.min((width - 2 * BOARD_PADDING) / GRID.cols, (boardHeight - 2 * BOARD_PADDING) / pileRows),
  );
  const headroom = (GRID.maxLayers - 1) * LAYER_LIFT * cell;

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
      lift: LAYER_LIFT * cell,
      x: (width - cell * GRID.cols) / 2,
      y: boardTop + (boardHeight - cell * pileRows) / 2 + headroom,
    },
    boosters: Object.keys(BOOSTERS).map((kind, i) => ({
      kind,
      x: BOOSTER_X[i] * width,
      y: fieldHeight - BOOSTER_RAISE * width,
      radius: BOOSTER_RADIUS * width,
    })),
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

/** Where a crate on this layer is drawn: each layer sits a little higher than the one below. */
export function cellRect(layout, col, row, layer = 0) {
  const { x, y, cell, lift } = layout.board;
  return { x: x + col * cell, y: y + row * cell - layer * lift, size: cell };
}

/** Returns { type: 'pause' | 'speed' | 'booster' | 'slot' | 'crate', ... } or null. Reads the grid, never changes it. */
export function hitTest(layout, x, y, grid) {
  const pause = layout.pauseButton;
  if (Math.hypot(x - pause.x, y - pause.y) <= pause.radius + 8) return { type: 'pause' };

  const speed = layout.speedButton;
  if (x >= speed.x && x <= speed.x + speed.width && y >= speed.y && y <= speed.y + speed.height) {
    return { type: 'speed' };
  }

  const booster = layout.boosters.find(
    (button) => Math.hypot(x - button.x, y - button.y) <= button.radius + BOOSTER_TAP_MARGIN,
  );
  if (booster) return { type: 'booster', kind: booster.kind };

  const bar = layout.slotBar;
  if (y >= bar.top && y < bar.top + bar.height) {
    return { type: 'slot', index: Math.floor(x / (layout.width / SLOTS.kinds.length)) };
  }

  return hitCrate(layout, x, y, grid);
}

/** Checks the highest layer first, so a tap lands on the raised crate the player sees. */
function hitCrate(layout, x, y, grid) {
  const { x: boardX, y: boardY, cell, lift } = layout.board;
  const col = Math.floor((x - boardX) / cell);
  for (let layer = GRID.maxLayers - 1; layer >= 0; layer--) {
    const row = Math.floor((y + layer * lift - boardY) / cell);
    const isTopCrateHere = col >= 0 && col < GRID.cols && grid[row]?.[col]?.length === layer + 1;
    if (isTopCrateHere) return { type: 'crate', col, row };
  }
  return null;
}
