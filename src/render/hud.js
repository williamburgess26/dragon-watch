// Pause button, speed toggle, coins, level number and progress bar.

import { circle, polygon, roundRect, text } from './shapes.js';

const PALETTE = { button: '#fff8ec', buttonInk: '#3b4a8f', ink: '#2b1f3a', track: '#ffffffaa', fill: '#4fb84a', coin: '#ffc23d', coinEdge: '#c98a0f', pill: '#2b2f55cc' };

export function drawHud(ctx, layout, { level, progress, coins, speed }) {
  drawPauseButton(ctx, layout.pauseButton);
  drawSpeedButton(ctx, layout.speedButton, speed);
  drawCoins(ctx, layout, coins);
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

function drawCoins(ctx, layout, coins) {
  const x = layout.width - 84;
  roundRect(ctx, x, 52, 70, 26, 13, { fill: PALETTE.pill });
  circle(ctx, x + 14, 65, 8, { fill: PALETTE.coin, stroke: PALETTE.coinEdge });
  text(ctx, String(coins), x + 42, 66, { size: 14, color: '#fff' });
}

function drawProgress(ctx, layout, level, progress) {
  const center = layout.width / 2;
  const barWidth = layout.width * 0.34;
  text(ctx, `Level ${level}`, center, 20, { size: 15, color: PALETTE.ink });
  roundRect(ctx, center - barWidth / 2, 34, barWidth, 12, 6, { fill: PALETTE.track });
  if (progress > 0) roundRect(ctx, center - barWidth / 2, 34, Math.max(12, barWidth * progress), 12, 6, { fill: PALETTE.fill });
  text(ctx, `${Math.round(progress * 100)}%`, center, 58, { size: 12, color: PALETTE.ink });
}
