// Pause button, speed toggle, coins, level number and progress bar.

import { circle, polygon, roundRect, text } from './shapes.js';

const PALETTE = { button: '#fff8ec', buttonInk: '#3b4a8f', ink: '#2b1f3a', track: '#ffffffaa', fill: '#4fb84a', coin: '#ffc23d', coinEdge: '#c98a0f', pill: '#2b2f55cc' };

const COIN_PILL = { right: 84, top: 52, width: 70, height: 26 }; // pixels from the top-right corner
const COIN_PULSE_GROWTH = 0.18; // the pill swells this much as a flying coin lands

/** Where the coin picture sits in the counter, for coins flying up to it. */
export function coinIconCenter(layout) {
  return { x: layout.width - COIN_PILL.right + 14, y: COIN_PILL.top + COIN_PILL.height / 2 };
}

export function drawHud(ctx, layout, { level, progress, coins, speed, coinPulse = 0 }) {
  drawPauseButton(ctx, layout.pauseButton);
  drawSpeedButton(ctx, layout.speedButton, speed);
  drawCoins(ctx, layout, coins, coinPulse);
  drawProgress(ctx, layout, level, progress);
}

function drawPauseButton(ctx, { x, y, radius }) {
  circle(ctx, x, y, radius, { fill: PALETTE.button, stroke: PALETTE.buttonInk, lineWidth: 3 });
  ctx.fillStyle = PALETTE.buttonInk;
  ctx.fillRect(x - 7, y - 9, 5, 18);
  ctx.fillRect(x + 2, y - 9, 5, 18);
}

function drawSpeedButton(ctx, { x, y, width, height }, speed) {
  const mid = y + height / 2;
  roundRect(ctx, x, y, width, height, height / 2, { fill: PALETTE.button, stroke: PALETTE.buttonInk, lineWidth: 3 });
  polygon(ctx, [[x + 12, mid - 8], [x + 22, mid], [x + 12, mid + 8]], { fill: PALETTE.buttonInk });
  polygon(ctx, [[x + 22, mid - 8], [x + 32, mid], [x + 22, mid + 8]], { fill: PALETTE.buttonInk });
  text(ctx, `x${speed}`, x + 50, mid + 1, { size: 16, color: PALETTE.buttonInk });
}

function drawCoins(ctx, layout, coins, pulse) {
  const { width, height, top } = COIN_PILL;
  const x = layout.width - COIN_PILL.right;
  const middle = { x: x + width / 2, y: top + height / 2 };
  ctx.save();
  ctx.translate(middle.x, middle.y);
  ctx.scale(1 + pulse * COIN_PULSE_GROWTH, 1 + pulse * COIN_PULSE_GROWTH);
  ctx.translate(-middle.x, -middle.y);
  roundRect(ctx, x, top, width, height, height / 2, { fill: PALETTE.pill });
  const icon = coinIconCenter(layout);
  circle(ctx, icon.x, icon.y, 8, { fill: PALETTE.coin, stroke: PALETTE.coinEdge });
  text(ctx, String(coins), x + 42, icon.y + 1, { size: 14, color: '#fff' });
  ctx.restore();
}

function drawProgress(ctx, layout, level, progress) {
  const center = layout.width / 2;
  const barWidth = layout.width * 0.34;
  text(ctx, `Level ${level}`, center, 20, { size: 15, color: PALETTE.ink });
  roundRect(ctx, center - barWidth / 2, 34, barWidth, 12, 6, { fill: PALETTE.track });
  if (progress > 0) roundRect(ctx, center - barWidth / 2, 34, Math.max(12, barWidth * progress), 12, 6, { fill: PALETTE.fill });
  text(ctx, `${Math.round(progress * 100)}%`, center, 58, { size: 12, color: PALETTE.ink });
}
