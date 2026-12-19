// Drawing the short-lived effects: particles, expanding rings, and coins flying from a
// hit up to the coin counter. Effects hold world or board positions; this turns them
// into pixels each frame, so they stay in place through a resize.

import { easeInOut, lerp } from '../game/util.js';
import { coinIconCenter } from './hud.js';
import { cellRect, toScreen } from './layout.js';
import { circle } from './shapes.js';

const PALETTE = { coin: '#ffc23d', coinEdge: '#c98a0f' };

const RING_RADIUS = 0.035; // world units, before the ring grows
const RING_GROWTH = 1.2; // how much wider the ring gets as it fades
const COIN_RADIUS = 6; // pixels
const COIN_ARC = 60; // pixels the coin rises above a straight line

/** Grey puffs that swell and fade as they drift up from a cannon's muzzle. */
export function drawSmoke(ctx, layout, puffs) {
  for (const puff of puffs) {
    const { x, y } = toScreen(layout, puff);
    ctx.globalAlpha = Math.max(0, puff.life) * 0.7;
    circle(ctx, x, y, puff.size * layout.scale * (2 - puff.life), { fill: puff.color });
  }
  ctx.globalAlpha = 1;
}

export function drawParticles(ctx, layout, particles) {
  for (const particle of particles) {
    const { x, y } = toScreen(layout, particle);
    ctx.globalAlpha = Math.min(1, particle.life * 1.6);
    circle(ctx, x, y, particle.size * layout.scale, { fill: particle.color });
  }
  ctx.globalAlpha = 1;
}

/** Rings grow and fade: round a launched crate's old spot, a landing cannon, a hit. */
export function drawRings(ctx, layout, rings) {
  for (const ring of rings) {
    const grown = 1 - ring.life;
    const { x, y, radius } = ring.crate ? crateCircle(layout, ring.crate) : worldCircle(layout, ring);
    ctx.globalAlpha = ring.life;
    circle(ctx, x, y, radius * (1 + grown * RING_GROWTH), { stroke: ring.color, lineWidth: 3 + ring.life * 3 });
  }
  ctx.globalAlpha = 1;
}

function crateCircle(layout, crate) {
  const rect = cellRect(layout, crate.col, crate.row, crate.layer);
  return { x: rect.x + rect.size / 2, y: rect.y + rect.size / 2, radius: rect.size * 0.45 };
}

function worldCircle(layout, ring) {
  const { x, y } = toScreen(layout, ring);
  return { x, y, radius: RING_RADIUS * layout.scale };
}

export function drawFlyingCoins(ctx, layout, coins) {
  const target = coinIconCenter(layout);
  for (const coin of coins) {
    const start = toScreen(layout, coin);
    const t = easeInOut(Math.min(1, coin.progress));
    const x = lerp(start.x, target.x, t);
    const y = lerp(start.y, target.y, t) - Math.sin(t * Math.PI) * COIN_ARC;
    circle(ctx, x, y, COIN_RADIUS, { fill: PALETTE.coin, stroke: PALETTE.coinEdge });
  }
}
