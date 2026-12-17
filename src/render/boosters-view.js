// Booster buttons in the plaza corners: icon, price tag, and a timer ring while freeze runs.
// Reads game state only.

import { isBoosterAvailable } from '../game/boosters.js';
import { BOOSTERS } from '../game/config.js';
import { arrow, circle, roundRect, text } from './shapes.js';

const PALETTE = {
  button: '#fff8ec',
  edge: '#3b4a8f',
  ink: '#3b4a8f',
  price: '#3b4a8f',
  coin: '#ffc23d',
  ice: '#4aa8e0',
  crate: '#ff6b5b',
  crateShade: '#c9443a',
  owned: '#4fb84a',
};

const UNAVAILABLE_ALPHA = 0.45;
const TIMER_RING_WIDTH = 4;

const ICONS = { extraSlot: drawPlusOneIcon, shuffle: drawShuffleIcon, freeze: drawFreezeIcon, clearColor: drawClearIcon };

export function drawBoosters(ctx, layout, game) {
  for (const button of layout.boosters) {
    const { kind, x, y, radius } = button;
    const owned = game.boosterStock[kind];
    const isUsable = (owned > 0 || game.coins >= BOOSTERS[kind].cost) && isBoosterAvailable(game, kind);
    ctx.globalAlpha = isUsable ? 1 : UNAVAILABLE_ALPHA;
    drawBoosterIcon(ctx, kind, x, y, radius);
    if (owned > 0) drawOwnedCount(ctx, x, y + radius * 0.85, radius, owned);
    else drawPrice(ctx, x, y + radius * 0.85, radius, BOOSTERS[kind].cost);
    ctx.globalAlpha = 1;
    if (kind === 'freeze' && game.freezeTimer > 0) drawTimerRing(ctx, button, game.freezeTimer / BOOSTERS.freeze.duration);
  }
}

/** The round button face with its icon. Also used for booster pictures in the menu screens. */
export function drawBoosterIcon(ctx, kind, x, y, radius) {
  circle(ctx, x, y, radius, { fill: PALETTE.button, stroke: PALETTE.edge, lineWidth: Math.max(2, radius * 0.1) });
  ICONS[kind](ctx, x, y, radius);
}

/** Owned boosters show how many are left instead of a price: using one costs no coins. */
function drawOwnedCount(ctx, x, y, radius, count) {
  const width = radius * 1.1;
  const height = radius * 0.55;
  roundRect(ctx, x - width / 2, y - height / 2, width, height, height / 2, { fill: PALETTE.owned });
  text(ctx, `×${count}`, x, y + 1, { size: height * 0.62, color: '#fff' });
}

function drawPrice(ctx, x, y, radius, cost) {
  const width = radius * 1.5;
  const height = radius * 0.55;
  roundRect(ctx, x - width / 2, y - height / 2, width, height, height / 2, { fill: PALETTE.price });
  circle(ctx, x - width * 0.27, y, height * 0.28, { fill: PALETTE.coin });
  text(ctx, String(cost), x + width * 0.1, y + 1, { size: height * 0.62, color: '#fff' });
}

function drawTimerRing(ctx, { x, y, radius }, share) {
  ctx.beginPath();
  ctx.arc(x, y, radius + TIMER_RING_WIDTH, -Math.PI / 2, -Math.PI / 2 + share * Math.PI * 2);
  ctx.strokeStyle = PALETTE.ice;
  ctx.lineWidth = TIMER_RING_WIDTH;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.lineCap = 'butt';
}

function drawPlusOneIcon(ctx, x, y, radius) {
  text(ctx, '+1', x, y - radius * 0.08, { size: radius * 0.8, color: PALETTE.ink });
}

function drawShuffleIcon(ctx, x, y, radius) {
  arrow(ctx, x, y - radius * 0.25, 0, radius * 1.2, PALETTE.ink);
  arrow(ctx, x, y + radius * 0.2, Math.PI, radius * 1.2, PALETTE.ink);
}

function drawFreezeIcon(ctx, x, y, radius) {
  const arm = radius * 0.55;
  ctx.strokeStyle = PALETTE.ice;
  ctx.lineWidth = radius * 0.13;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI) / 3 + Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(x - Math.cos(angle) * arm, y - radius * 0.05 - Math.sin(angle) * arm);
    ctx.lineTo(x + Math.cos(angle) * arm, y - radius * 0.05 + Math.sin(angle) * arm);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
}

function drawClearIcon(ctx, x, y, radius) {
  const size = radius * 0.9;
  const top = y - size / 2 - radius * 0.08;
  roundRect(ctx, x - size / 2, top + size * 0.12, size, size, size * 0.2, { fill: PALETTE.crateShade });
  roundRect(ctx, x - size / 2, top, size, size * 0.88, size * 0.2, { fill: PALETTE.crate });
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = radius * 0.13;
  ctx.lineCap = 'round';
  const reach = size * 0.24;
  const middle = top + size * 0.44;
  ctx.beginPath();
  ctx.moveTo(x - reach, middle - reach);
  ctx.lineTo(x + reach, middle + reach);
  ctx.moveTo(x + reach, middle - reach);
  ctx.lineTo(x - reach, middle + reach);
  ctx.stroke();
  ctx.lineCap = 'butt';
}
