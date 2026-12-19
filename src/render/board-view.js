// The crate pile, its tunnels, and crates flying up to their slots, with the hint glow
// and the outline on whatever blocks a tapped crate.

import { GRID } from '../game/config.js';
import { laneCorners } from '../game/crate-route.js';
import { buildPath, pointAlongPath } from '../game/path.js';
import { lerp } from '../game/util.js';
import { LANE_CRATE_SCALE, boardPoint, cellRect, slotCenter } from './layout.js';
import { drawCrate, shadeCoveredCrate } from './crate-art.js';
import { drawTunnel } from './tunnel-art.js';
import { circle, roundRect } from './shapes.js';

const PALETTE = {
  board: '#ebe5f6',
  dot: '#d3cae8',
  hint: '#fff36b',
  blocker: '#ff3d5a',
  rail: '#a99bd259',
};

const SHAKE_PIXELS = 4;
const RAIL_WIDTH = 0.08; // share of a cell
const RAIL_ROUNDING = 0.25; // corner radius, as a share of a cell
const HINT_PULSE_SPEED = 5; // radians per second

/** look: { tunnels, shakes, blockers, slides, hintCrate, clock, showSymbols } */
export function drawBoard(ctx, layout, grid, look) {
  const { top, height, cell, x: boardX, y: boardY } = layout.board;
  ctx.fillStyle = PALETTE.board;
  ctx.fillRect(0, top, layout.width, height);

  for (let row = 0; row <= GRID.rows; row++) {
    for (let col = 0; col <= GRID.cols; col++) {
      circle(ctx, boardX + col * cell, boardY + row * cell, 1.6, { fill: PALETTE.dot });
    }
  }
  drawRail(ctx, layout);
  for (const tunnel of look.tunnels ?? []) {
    const rect = cellRect(layout, tunnel.col, tunnel.row);
    drawTunnel(ctx, rect.x, rect.y, rect.size, tunnel, { showSymbol: look.showSymbols });
  }

  // Top rows first, so each crate's lower lip is overlapped by the row below,
  // and each stack bottom-up, so the raised crates sit on top.
  for (const stacks of grid) {
    for (const stack of stacks) {
      for (const crate of stack) {
        const isTop = crate.layer === stack.length - 1;
        drawStackedCrate(ctx, layout, crate, isTop, look);
      }
    }
  }
  if (look.hintCrate) drawHint(ctx, layout, look.hintCrate, look.clock);
  for (const [crate, amount] of look.blockers) outlineCrate(ctx, layout, crate, PALETTE.blocker, 4, amount);
}

function drawStackedCrate(ctx, layout, crate, isTop, { shakes, slides, clock, showSymbols }) {
  const rect = cellRect(layout, crate.col, crate.row, crate.layer);
  const shake = shakes.get(crate) ?? 0;
  const slide = slideOffset(slides?.get(crate), crate, rect.size);
  const x = rect.x + slide.x + (shake > 0 ? Math.sin(clock * 70) * SHAKE_PIXELS * shake : 0);
  const y = rect.y + slide.y;
  // Covered crates only peek out below the crate above them, so they get no arrow and a shadow.
  drawCrate(ctx, x, y, rect.size, crate, { direction: isTop ? crate.direction : null, showSymbol: showSymbols, showShots: isTop });
  if (!isTop) shadeCoveredCrate(ctx, x, y, rect.size);
}

/** How far back towards its tunnel a crate still is as it slides out, eased so it settles gently. */
function slideOffset(slide, crate, size) {
  if (!slide) return { x: 0, y: 0 };
  const left = slide.amount * slide.amount;
  return { x: (slide.from.col - crate.col) * size * left, y: (slide.from.row - crate.row) * size * left };
}

/** A pulsing glow round the suggested crate. */
function drawHint(ctx, layout, crate, clock) {
  const pulse = 0.5 + 0.5 * Math.sin(clock * HINT_PULSE_SPEED);
  outlineCrate(ctx, layout, crate, PALETTE.hint, 3 + pulse * 3, 0.55 + pulse * 0.45);
}

function outlineCrate(ctx, layout, crate, color, lineWidth, opacity) {
  const rect = cellRect(layout, crate.col, crate.row, crate.layer);
  const margin = rect.size * 0.02;
  const inner = rect.size - 2 * margin;
  ctx.globalAlpha = opacity;
  roundRect(ctx, rect.x + margin, rect.y + margin, inner, inner, rect.size * 0.18, { stroke: color, lineWidth });
  ctx.globalAlpha = 1;
}


/** Crates on their way to a slot: out along the arrow, round the lane, up into the slot. */
export function drawFlyingCrates(ctx, layout, flyingCrates, showSymbols) {
  for (const { crate, slotIndex, points, progress } of flyingCrates) {
    const path = buildPath(screenRoute(layout, crate, slotIndex, points));
    const distance = path.total * progress;
    const { x, y } = pointAlongPath(path, distance);
    // Shrinks while it slides out, so it fits the lane.
    const scale = lerp(1, LANE_CRATE_SCALE, Math.min(1, distance / path.lengths[1]));
    const size = layout.board.cell * scale;
    drawCrate(ctx, x - size / 2, y - size / 2, size, crate, { direction: crate.direction, showSymbol: showSymbols, showShots: true });
  }
}

/** The route's points on screen: it starts at the crate as drawn (raised layers included) and ends in the slot. */
function screenRoute(layout, crate, slotIndex, points) {
  const screen = points.map((point) => boardPoint(layout, point));
  const rect = cellRect(layout, crate.col, crate.row, crate.layer);
  const slot = slotCenter(layout, slotIndex);
  screen[0] = { x: rect.x + rect.size / 2, y: rect.y + rect.size / 2 };
  screen[screen.length - 2].x = slot.x; // the lane point under the slot sits right below it
  screen[screen.length - 1] = slot;
  return screen.map(({ x, y }) => [x, y]);
}

/** A faint rail along the lane round the pile, so crates are seen to follow a track. */
function drawRail(ctx, layout) {
  const corners = laneCorners().map((corner) => boardPoint(layout, corner));
  const [topLeft, , bottomRight] = corners;
  const { cell } = layout.board;
  roundRect(ctx, topLeft.x, topLeft.y, bottomRight.x - topLeft.x, bottomRight.y - topLeft.y, cell * RAIL_ROUNDING, {
    stroke: PALETTE.rail,
    lineWidth: Math.max(2, cell * RAIL_WIDTH),
  });
}
