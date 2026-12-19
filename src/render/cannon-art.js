// One cannon, seen from behind: a wooden carriage on two spoked wheels, and an iron-banded
// barrel in the cannon's colour that turns to aim at its target, kicks back when it fires
// and shows a muzzle flash. Under it, one cannonball per shot: full while still loaded.

import { COLORS, RULES } from '../game/config.js';
import { circle, ellipse, polygon, roundRect } from './shapes.js';
import { drawColorSymbol } from './symbols.js';

const PALETTE = {
  ink: '#2b2145',
  shadow: '#00000040',
  wood: '#a8693a',
  woodDark: '#6e4224',
  hub: '#ffc23d',
  band: '#3b3552',
  shine: '#ffffff8c',
  barrelShade: '#00000026',
  bore: '#1a1426',
  flashOuter: '#ffb02e',
  flashInner: '#fff6c2',
  spent: '#1d2045',
  symbol: '#ffffffd9',
  symbolEdge: '#00000040',
};

// All as a share of the cannon's size, measured from the barrel's pivot.
const BARREL_FRONT = 1.05; // muzzle tip, ahead of the pivot
const BARREL_BACK = 0.3; // breech, behind the pivot
const BREECH_WIDTH = 0.74;
const MUZZLE_WIDTH = 0.54;
const RECOIL_KICK = 0.35; // how far the barrel slides back on a shot
const MAX_TURN = 1.2; // radians either side of straight up
const WHEEL_RADIUS = 0.3;
const SPOKES = 6;
const BALL_SPACING = 7; // pixels between the cannonballs under a cannon
const BALL_RADIUS = 2.6;

export const STRAIGHT_UP = -Math.PI / 2;

/** `angle` is where the barrel points, in screen radians; straight up is STRAIGHT_UP. */
export function drawCannon(ctx, x, y, size, cannon, { angle = STRAIGHT_UP, showSymbol }) {
  const pivotY = y + size * 0.1;
  ellipse(ctx, x, y + size * 0.66, size * 0.92, size * 0.2, { fill: PALETTE.shadow });
  drawCarriage(ctx, x, y, size);
  const turn = Math.max(-MAX_TURN, Math.min(MAX_TURN, angle - STRAIGHT_UP));
  const flash = cannon.recoil / RULES.recoilTime;
  ctx.save();
  ctx.translate(x, pivotY);
  ctx.rotate(turn);
  ctx.translate(0, flash * RECOIL_KICK * size);
  if (flash > 0) drawMuzzleFlash(ctx, size, flash);
  drawBarrel(ctx, size, cannon.color, showSymbol);
  ctx.restore();
  for (const side of [-1, 1]) drawWheel(ctx, x + side * size * 0.62, y + size * 0.36, size * WHEEL_RADIUS);
}

function drawCarriage(ctx, x, y, size) {
  const points = [
    [x - size * 0.42, y - size * 0.05],
    [x + size * 0.42, y - size * 0.05],
    [x + size * 0.6, y + size * 0.55],
    [x - size * 0.6, y + size * 0.55],
  ];
  polygon(ctx, points, { fill: PALETTE.wood, stroke: PALETTE.ink, lineWidth: Math.max(1.5, size * 0.07) });
  roundRect(ctx, x - size * 0.5, y + size * 0.3, size, size * 0.1, size * 0.05, { fill: PALETTE.woodDark });
}

function drawWheel(ctx, x, y, radius) {
  circle(ctx, x, y, radius, { fill: PALETTE.wood, stroke: PALETTE.ink, lineWidth: Math.max(1.5, radius * 0.24) });
  ctx.strokeStyle = PALETTE.woodDark;
  ctx.lineWidth = Math.max(1, radius * 0.14);
  ctx.beginPath();
  for (let i = 0; i < SPOKES / 2; i++) {
    const spoke = (i * Math.PI * 2) / SPOKES;
    ctx.moveTo(x - Math.cos(spoke) * radius * 0.8, y - Math.sin(spoke) * radius * 0.8);
    ctx.lineTo(x + Math.cos(spoke) * radius * 0.8, y + Math.sin(spoke) * radius * 0.8);
  }
  ctx.stroke();
  circle(ctx, x, y, radius * 0.3, { fill: PALETTE.hub, stroke: PALETTE.ink, lineWidth: 1 });
}

/** Drawn pointing up (towards -y) from the pivot at (0, 0). */
function drawBarrel(ctx, size, color, showSymbol) {
  const { fill, shade } = COLORS[color];
  const front = -size * BARREL_FRONT;
  const back = size * BARREL_BACK;
  const breech = (size * BREECH_WIDTH) / 2;
  const muzzle = (size * MUZZLE_WIDTH) / 2;
  const outline = Math.max(1.5, size * 0.07);
  circle(ctx, 0, back + size * 0.06, size * 0.13, { fill: shade, stroke: PALETTE.ink, lineWidth: outline });
  polygon(ctx, [[-muzzle, front], [muzzle, front], [breech, back], [-breech, back]], { fill, stroke: PALETTE.ink, lineWidth: outline });
  // Iron bands at the muzzle, the middle and the breech.
  roundRect(ctx, -muzzle * 1.25, front - size * 0.04, muzzle * 2.5, size * 0.17, size * 0.06, { fill: PALETTE.band, stroke: PALETTE.ink, lineWidth: 1 });
  roundRect(ctx, -breech * 0.92, -size * 0.52, breech * 1.84, size * 0.1, size * 0.04, { fill: PALETTE.band });
  roundRect(ctx, -breech * 1.05, back - size * 0.12, breech * 2.1, size * 0.12, size * 0.05, { fill: shade, stroke: PALETTE.ink, lineWidth: 1 });
  // Shading down the right side, a shine down the left, and the dark bore at the tip.
  polygon(ctx, [[muzzle * 0.45, front + size * 0.13], [muzzle * 0.9, front + size * 0.13], [breech * 0.88, back - size * 0.12], [breech * 0.45, back - size * 0.12]], { fill: PALETTE.barrelShade });
  roundRect(ctx, -breech * 0.62, -size * 0.4, size * 0.08, size * 0.6, size * 0.04, { fill: PALETTE.shine });
  ellipse(ctx, 0, front, muzzle * 0.72, size * 0.06, { fill: PALETTE.bore });
  if (showSymbol) {
    drawColorSymbol(ctx, color, 0, -size * 0.12, size * 0.2, { fill: PALETTE.symbol, stroke: PALETTE.symbolEdge, lineWidth: 1 });
  }
}

/** A star of fire at the muzzle, biggest the moment the cannon fires. */
function drawMuzzleFlash(ctx, size, strength) {
  const tip = -size * (BARREL_FRONT + 0.12);
  const star = (radius, inner) =>
    Array.from({ length: 16 }, (_, i) => {
      const angle = (i * Math.PI) / 8;
      const reach = i % 2 === 0 ? radius : radius * inner;
      return [Math.sin(angle) * reach, tip - Math.cos(angle) * reach * 1.3];
    });
  ctx.globalAlpha = Math.min(1, strength * 1.4);
  polygon(ctx, star(size * 0.62 * strength + size * 0.15, 0.45), { fill: PALETTE.flashOuter });
  polygon(ctx, star(size * 0.34 * strength + size * 0.08, 0.5), { fill: PALETTE.flashInner });
  ctx.globalAlpha = 1;
}

/** A row of cannonballs: one per shot the crate held, full while still to fire. */
export function drawCannonballs(ctx, x, y, cannon) {
  const total = Math.max(cannon.shots ?? cannon.shotsLeft, cannon.shotsLeft);
  const { fill } = COLORS[cannon.color];
  const start = x - ((total - 1) * BALL_SPACING) / 2;
  for (let i = 0; i < total; i++) {
    const isLoaded = i < cannon.shotsLeft;
    const style = isLoaded ? { fill, stroke: PALETTE.ink, lineWidth: 1 } : { fill: PALETTE.spent, stroke: '#ffffff40', lineWidth: 1 };
    circle(ctx, start + i * BALL_SPACING, y, BALL_RADIUS, style);
  }
}
