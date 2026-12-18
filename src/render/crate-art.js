// One crate, drawn as a chunky toy block: a dark outline round the whole block, a darker
// side face below the top, and bevelled edges (light top and left, dark bottom and right)
// so each crate reads as a solid box. The arrow has a dark shadow so it stands out.

import { COLORS } from '../game/config.js';
import { DIRECTIONS } from '../game/board.js';
import { arrow, roundRect } from './shapes.js';
import { drawColorSymbol } from './symbols.js';

const PALETTE = {
  ink: '#2b2145',
  lightEdge: '#ffffff80',
  darkEdge: '#00000030',
  gloss: '#ffffffb3',
  covered: '#1a17308c',
};

// All as a share of the crate's size.
const MARGIN = 0.05; // gap between neighbouring crates
const DEPTH = 0.14; // the side face below the top
const CORNER = 0.16;
const BEVEL = 0.08;
const OUTLINE = 0.045;
const ARROW_LENGTH = 0.6;
const ARROW_SHADOW = 0.035;
const SYMBOL_SIZE = 0.3;
const SYMBOL_OPACITY = 0.75;
const MIN_OUTLINE = 1.5; // pixels, so tiny crates keep an edge

/** The block's outline: where it sits inside its cell. */
function blockShape(x, y, size) {
  const left = x + size * MARGIN;
  const top = y + size * MARGIN;
  const width = size * (1 - 2 * MARGIN);
  return { left, top, width, faceHeight: width - size * DEPTH };
}

export function drawCrate(ctx, x, y, size, color, direction, showSymbol = false) {
  const { fill, shade } = COLORS[color];
  const { left, top, width, faceHeight } = blockShape(x, y, size);
  const outline = Math.max(MIN_OUTLINE, size * OUTLINE);
  const radius = size * CORNER;
  const bevel = size * BEVEL;

  // The whole block in the side colour, outlined; then the top face over it.
  roundRect(ctx, left, top, width, width, radius, { fill: shade, stroke: PALETTE.ink, lineWidth: outline });
  roundRect(ctx, left, top, width, faceHeight, radius, { fill });
  // Bevels: lighten the whole face, darken all but the top and left strips, then the flat middle.
  roundRect(ctx, left, top, width, faceHeight, radius, { fill: PALETTE.lightEdge });
  roundRect(ctx, left + bevel, top + bevel, width - bevel, faceHeight - bevel, radius * 0.8, { fill });
  roundRect(ctx, left + bevel, top + bevel, width - bevel, faceHeight - bevel, radius * 0.8, { fill: PALETTE.darkEdge });
  roundRect(ctx, left + bevel, top + bevel, width - 2 * bevel, faceHeight - 2 * bevel, radius * 0.6, { fill });
  // A line where the top face meets the side, and a glint in the top-left corner.
  roundRect(ctx, left, top, width, faceHeight, radius, { stroke: PALETTE.ink, lineWidth: outline * 0.6 });
  roundRect(ctx, left + bevel * 1.4, top + bevel * 1.4, width * 0.22, bevel * 0.7, bevel * 0.35, { fill: PALETTE.gloss });

  const centerX = left + width / 2;
  const centerY = top + faceHeight / 2;
  // The symbol is a large darker emblem under the arrow, so no arrow direction hides it.
  if (showSymbol) {
    ctx.globalAlpha = SYMBOL_OPACITY;
    drawColorSymbol(ctx, color, centerX, centerY, size * SYMBOL_SIZE, { fill: shade });
    ctx.globalAlpha = 1;
  }
  if (direction) {
    const angle = arrowAngle(direction);
    arrow(ctx, centerX, centerY + size * ARROW_SHADOW, angle, size * ARROW_LENGTH, PALETTE.ink);
    arrow(ctx, centerX, centerY, angle, size * ARROW_LENGTH);
  }
}

/** The dark wash over a crate that is covered by the one above it. */
export function shadeCoveredCrate(ctx, x, y, size) {
  const { left, top, width } = blockShape(x, y, size);
  roundRect(ctx, left, top, width, width, size * CORNER, { fill: PALETTE.covered });
}

function arrowAngle(direction) {
  const { dx, dy } = DIRECTIONS[direction];
  return Math.atan2(dy, dx);
}
