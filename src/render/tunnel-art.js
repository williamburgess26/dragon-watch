// A tunnel: a dark toy block the same size as a crate, with an opening on the side its
// crates come out of. The next crate's colour shows inside the opening, and a badge
// says how many crates are left inside.

import { COLORS } from '../game/config.js';
import { DIRECTIONS } from '../game/board.js';
import { circle, roundRect, text } from './shapes.js';
import { drawColorSymbol } from './symbols.js';

const PALETTE = {
  ink: '#2b2145',
  body: '#7a6fa0',
  side: '#4d4370',
  lightEdge: '#ffffff40',
  inside: '#1a1530',
  rivet: '#b9b0d8',
  badge: '#fff',
};

// All as a share of the cell's size, matching crate-art.js where they meet.
const MARGIN = 0.05;
const DEPTH = 0.14;
const CORNER = 0.16;
const BEVEL = 0.07;
const OUTLINE = 0.045;
const MOUTH_WIDTH = 0.62;
const MOUTH_DEPTH = 0.36; // how far the opening reaches in from the edge
const PEEK_DEPTH = 0.2; // the part of the next crate seen in the opening
const SYMBOL_SIZE = 0.11;
const BADGE_SIZE = 0.17;
const RIVET_SIZE = 0.035;

/** `tunnel` is { direction, crates }: its first crate is the next to come out. */
export function drawTunnel(ctx, x, y, size, { direction, crates }, { showSymbol = false } = {}) {
  const left = x + size * MARGIN;
  const top = y + size * MARGIN;
  const width = size * (1 - 2 * MARGIN);
  const faceHeight = width - size * DEPTH;
  const outline = Math.max(1.5, size * OUTLINE);

  roundRect(ctx, left, top, width, width, size * CORNER, { fill: PALETTE.side, stroke: PALETTE.ink, lineWidth: outline });
  roundRect(ctx, left, top, width, faceHeight, size * CORNER, { fill: PALETTE.lightEdge });
  const bevel = size * BEVEL;
  roundRect(ctx, left + bevel, top + bevel, width - 2 * bevel, faceHeight - 2 * bevel, size * CORNER * 0.7, { fill: PALETTE.body });
  roundRect(ctx, left, top, width, faceHeight, size * CORNER, { stroke: PALETTE.ink, lineWidth: outline * 0.6 });

  const centerX = left + width / 2;
  const centerY = top + faceHeight / 2;
  drawRivets(ctx, centerX, centerY, width, faceHeight, size);
  drawMouth(ctx, centerX, centerY, faceHeight / 2, size, { direction, next: crates[0], showSymbol, outline });
  drawCountBadge(ctx, centerX, centerY, faceHeight / 2, size, { direction, count: crates.length });
}

/** Four small studs near the corners, so a tunnel never reads as a crate. */
function drawRivets(ctx, centerX, centerY, width, faceHeight, size) {
  const reachX = width / 2 - size * 0.13;
  const reachY = faceHeight / 2 - size * 0.12;
  for (const [signX, signY] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    circle(ctx, centerX + signX * reachX, centerY + signY * reachY, size * RIVET_SIZE, { fill: PALETTE.rivet, stroke: PALETTE.ink, lineWidth: 1 });
  }
}

/** The opening on the mouth side, drawn as if the mouth were at the top and then turned to face its way. */
function drawMouth(ctx, centerX, centerY, reach, size, { direction, next, showSymbol, outline }) {
  const { dx, dy } = DIRECTIONS[direction];
  const mouthWidth = size * MOUTH_WIDTH;
  const mouthDepth = size * MOUTH_DEPTH;
  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(Math.atan2(dy, dx) + Math.PI / 2);
  const edge = -reach - size * 0.02;
  roundRect(ctx, -mouthWidth / 2, edge, mouthWidth, mouthDepth, size * 0.08, { fill: PALETTE.inside, stroke: PALETTE.ink, lineWidth: outline * 0.8 });
  if (next) {
    const { fill, shade } = COLORS[next.color];
    const inset = size * 0.05;
    roundRect(ctx, -mouthWidth / 2 + inset, edge + inset * 0.6, mouthWidth - 2 * inset, size * PEEK_DEPTH, size * 0.05, { fill, stroke: shade, lineWidth: 1.5 });
    if (showSymbol) drawColorSymbol(ctx, next.color, 0, edge + inset * 0.6 + size * PEEK_DEPTH / 2, size * SYMBOL_SIZE, { fill: shade });
  }
  ctx.restore();
}

/** How many crates are left, on the half of the face away from the mouth. */
function drawCountBadge(ctx, centerX, centerY, reach, size, { direction, count }) {
  const { dx, dy } = DIRECTIONS[direction];
  const radius = Math.max(7, size * BADGE_SIZE);
  const x = centerX - dx * reach * 0.42;
  const y = centerY - dy * reach * 0.42;
  circle(ctx, x, y, radius, { fill: PALETTE.badge, stroke: PALETTE.ink, lineWidth: Math.max(1.5, radius * 0.2) });
  text(ctx, String(count), x, y + radius * 0.05, { size: radius * 1.35, color: PALETTE.ink });
}
