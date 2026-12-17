// The cannon bar: sockets, locked and VIP slots, cannons and their shot counts.

import { COLORS, RULES } from '../game/config.js';
import { slotCenter } from './layout.js';
import { circle, ellipse, roundRect, text } from './shapes.js';
import { drawColorSymbol } from './symbols.js';

const PALETTE = {
  bar: '#3a3f6e',
  barTop: '#4b5190',
  barBottom: '#2a2e55',
  socket: '#2a2e55',
  socketEdge: '#22254a',
  unlock: '#4fb84a',
  unlockEdge: '#2f8a2f',
  vip: '#ffc23d',
  pricePill: '#1d2045',
  coin: '#ffc23d',
  coinEdge: '#c98a0f',
  cannonBase: '#1d2045',
  jamShade: '#1d2045a0',
  jamBadge: '#ff4d6d',
  waitShade: '#2a2e5580',
  waitBubble: '#fff8ec',
  waitInk: '#3a3f6e',
  symbol: '#ffffffd9',
  symbolEdge: '#00000040',
};

const RECOIL_DISTANCE = 30; // pixels per second of recoil time

export function drawCannonBar(ctx, layout, slots, showSymbols) {
  const { top, height, radius } = layout.slotBar;
  ctx.fillStyle = PALETTE.bar;
  ctx.fillRect(0, top, layout.width, height);
  ctx.fillStyle = PALETTE.barTop;
  ctx.fillRect(0, top, layout.width, 4);
  ctx.fillStyle = PALETTE.barBottom;
  ctx.fillRect(0, top + height - 4, layout.width, 4);

  slots.forEach((slot, index) => {
    const { x, y } = slotCenter(layout, index);
    circle(ctx, x, y, radius, { fill: PALETTE.socket, stroke: PALETTE.socketEdge, lineWidth: 3 });

    if (slot.kind === 'locked') drawLockedSlot(ctx, x, y, radius);
    if (slot.kind === 'vip') drawVipSlot(ctx, x, y, radius);
    if (slot.kind === 'temporary' && !slot.cannon) drawTemporarySlot(ctx, x, y, radius);

    const cannon = slot.cannon;
    if (cannon && cannon.arrivalTimer <= 0) {
      drawCannon(ctx, x, y, radius * 0.95, cannon, showSymbols);
      if (cannon.jamTimer > 0) drawJam(ctx, x, y, radius);
      else if (cannon.isWaiting) drawWaiting(ctx, x, y, radius);
      circle(ctx, x - 12, y + radius + 7, 4, { fill: COLORS[cannon.color].fill });
      text(ctx, `×${cannon.shotsLeft}`, x + 5, y + radius + 7, { size: 12, color: '#fff' });
    }
  });
}

/** A locked socket with its price below, drawn like the booster price pills. */
function drawLockedSlot(ctx, x, y, radius) {
  circle(ctx, x, y, radius * 0.42, { fill: PALETTE.unlock, stroke: PALETTE.unlockEdge });
  text(ctx, '+', x, y - 1, { size: radius * 0.6, color: '#fff' });
  // Overlaps the socket's bottom edge, like the booster price pills, so it fits the bar.
  const pillY = y + radius + 4;
  roundRect(ctx, x - 21, pillY - 7, 42, 14, 7, { fill: PALETTE.pricePill });
  circle(ctx, x - 12, pillY, 4, { fill: PALETTE.coin, stroke: PALETTE.coinEdge });
  text(ctx, String(RULES.unlockCost), x + 5, pillY + 1, { size: 11, color: '#fff' });
}

function drawVipSlot(ctx, x, y, radius) {
  circle(ctx, x, y, radius * 0.78, { stroke: PALETTE.vip, lineWidth: 3 });
  text(ctx, 'VIP', x, y, { size: radius * 0.48, color: PALETTE.vip });
}

/** The VIP socket opened by the +1 slot booster, for this level only. */
function drawTemporarySlot(ctx, x, y, radius) {
  ctx.setLineDash([5, 5]);
  circle(ctx, x, y, radius * 0.78, { stroke: PALETTE.vip, lineWidth: 3 });
  ctx.setLineDash([]);
  text(ctx, '+1', x, y, { size: radius * 0.48, color: PALETTE.vip });
}

/** A jammed cannon: greyed out, with a badge telling the player to tap it. */
function drawJam(ctx, x, y, radius) {
  circle(ctx, x, y, radius, { fill: PALETTE.jamShade });
  const width = radius * 1.3;
  const height = radius * 0.6;
  roundRect(ctx, x - width / 2, y - height / 2, width, height, height / 2, { fill: PALETTE.jamBadge, stroke: '#fff' });
  text(ctx, 'TAP!', x, y + 1, { size: height * 0.6, color: '#fff' });
}

/** A loaded cannon with no target on screen: dimmed, with a "..." bubble. */
function drawWaiting(ctx, x, y, radius) {
  circle(ctx, x, y, radius, { fill: PALETTE.waitShade });
  const bubbleX = x + radius * 0.7;
  const bubbleY = y - radius * 0.75;
  roundRect(ctx, bubbleX - radius * 0.45, bubbleY - radius * 0.26, radius * 0.9, radius * 0.52, radius * 0.26, {
    fill: PALETTE.waitBubble,
    stroke: PALETTE.waitInk,
  });
  for (let i = -1; i <= 1; i++) circle(ctx, bubbleX + i * radius * 0.2, bubbleY, radius * 0.06, { fill: PALETTE.waitInk });
}

function drawCannon(ctx, x, y, size, cannon, showSymbol) {
  const { fill, shade } = COLORS[cannon.color];
  const kick = cannon.recoil * RECOIL_DISTANCE;
  ellipse(ctx, x, y + size * 0.55, size * 0.8, size * 0.32, { fill: PALETTE.cannonBase });
  roundRect(ctx, x - size * 0.32, y - size * 1.05 + kick, size * 0.64, size * 0.95, size * 0.2, { fill, stroke: shade });
  roundRect(ctx, x - size * 0.4, y - size * 1.12 + kick, size * 0.8, size * 0.26, size * 0.12, { fill: shade });
  circle(ctx, x, y + size * 0.05, size * 0.62, { fill, stroke: shade });
  if (showSymbol) {
    const style = { fill: PALETTE.symbol, stroke: PALETTE.symbolEdge, lineWidth: 1 };
    drawColorSymbol(ctx, cannon.color, x, y + size * 0.05, size * 0.3, style);
  } else {
    circle(ctx, x - size * 0.2, y - size * 0.12, size * 0.16, { fill: '#ffffff88' });
  }
}
