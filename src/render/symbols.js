// A shape for each colour, so colours can be told apart without seeing colour
// (colour-blind players, bright sunlight). Drawn on crates, cannons and dragon segments.

import { circle, polygon, roundRect } from './shapes.js';

// By colour index: red, teal, yellow, purple, green, blue.
const SHAPES = [drawRound, drawTriangle, drawSquare, drawDiamond, drawPlus, drawStar];

// Corners of a plus sign, going round clockwise from the top-left of the top arm.
const PLUS_OUTLINE = [
  [-1, -3],
  [1, -3],
  [1, -1],
  [3, -1],
  [3, 1],
  [1, 1],
  [1, 3],
  [-1, 3],
  [-1, 1],
  [-3, 1],
  [-3, -1],
  [-1, -1],
];

/** radius is the shape's outer radius in pixels. */
export function drawColorSymbol(ctx, color, x, y, radius, style) {
  SHAPES[color % SHAPES.length](ctx, x, y, radius, style);
}

function drawRound(ctx, x, y, radius, style) {
  circle(ctx, x, y, radius * 0.8, style);
}

function drawTriangle(ctx, x, y, radius, style) {
  const points = [0, 1, 2].map((i) => pointAt(x, y + radius * 0.15, radius * 1.05, -90 + i * 120));
  polygon(ctx, points, style);
}

function drawSquare(ctx, x, y, radius, style) {
  const half = radius * 0.72;
  roundRect(ctx, x - half, y - half, half * 2, half * 2, half * 0.2, style);
}

function drawDiamond(ctx, x, y, radius, style) {
  polygon(ctx, [[x, y - radius], [x + radius * 0.8, y], [x, y + radius], [x - radius * 0.8, y]], style);
}

function drawPlus(ctx, x, y, radius, style) {
  const unit = radius / 3; // the plus is 6 units across, its arms 2 units wide
  polygon(ctx, PLUS_OUTLINE.map(([dx, dy]) => [x + dx * unit, y + dy * unit]), style);
}

function drawStar(ctx, x, y, radius, style) {
  const points = Array.from({ length: 10 }, (_, i) => pointAt(x, y, i % 2 ? radius * 0.45 : radius * 1.05, -90 + i * 36));
  polygon(ctx, points, style);
}

/** Angle in degrees, clockwise from the right. */
function pointAt(x, y, distance, angle) {
  const radians = (angle * Math.PI) / 180;
  return [x + Math.cos(radians) * distance, y + Math.sin(radians) * distance];
}
