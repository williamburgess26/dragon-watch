// The plaza: background, the girl, the dragons and their fire.

import { COLORS, DRAGON, GIRL } from '../game/config.js';
import { headPosition, segmentPosition } from '../game/dragon.js';
import { toScreen } from './layout.js';
import { circle, ellipse, heart, polygon, roundRect, text } from './shapes.js';
import { drawColorSymbol } from './symbols.js';

const PALETTE = {
  sky: '#a6dcea',
  sand: '#f4dca6',
  sandDeep: '#eec27e',
  pebble: '#d9a45f55',
  wall: '#c98a4e',
  wallLight: '#e0a868',
  shadow: '#0002',
  skin: '#f2c6a0',
  hair: '#2b1f3a',
  dress: '#2f8f8a',
  dressHem: '#25706c',
  crown: '#ffc23d',
  ink: '#2b1f3a',
  heartFull: '#ff4d6d',
  heartEmpty: '#9a93b5',
  dragonSkin: '#3b4a8f',
  dragonSnout: '#5a6bc0',
  dragonLine: '#262f63',
  hornLight: '#ffb547',
  hornDark: '#f0952e',
  fireHot: '#ffd23f',
  fireWarm: '#ff7a2f',
  frost: '#d6f1ffb0',
  ice: '#c4ecff9c', // an ice storm: a see-through block, so the colour still shows for planning
  iceShine: '#ffffff',
};

export function drawField(ctx, layout) {
  const { width, fieldHeight: height } = layout;
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, PALETTE.sky);
  gradient.addColorStop(0.42, PALETTE.sand);
  gradient.addColorStop(1, PALETTE.sandDeep);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  // Fixed pebble pattern, so it doesn't flicker between frames.
  for (let i = 0; i < 28; i++) {
    const x = (((i * 97 + 13) % 100) / 100) * width;
    const y = height * (0.38 + ((i * 53) % 60) / 100);
    ellipse(ctx, x, y, width * 0.02, width * 0.009, { fill: PALETTE.pebble });
  }

  ctx.fillStyle = PALETTE.wall;
  ctx.fillRect(0, height - 8, width, 8);
  ctx.fillStyle = PALETTE.wallLight;
  for (let x = 0; x < width; x += 28) ctx.fillRect(x + 2, height - 8, 24, 3);
}

const SYMBOL_STYLE = { fill: '#ffffffd9', stroke: '#00000040', lineWidth: 1 };

export function drawGirl(ctx, layout, { hearts, flash, showHelp }) {
  const { x, y } = toScreen(layout, GIRL);
  const u = layout.scale * 0.05;

  ellipse(ctx, x, y + u * 0.95, u * 0.9, u * 0.22, { fill: PALETTE.shadow });
  polygon(ctx, [[x - u * 0.85, y + u * 0.95], [x + u * 0.85, y + u * 0.95], [x + u * 0.32, y - u * 0.15], [x - u * 0.32, y - u * 0.15]], { fill: PALETTE.dress });
  polygon(ctx, [[x - u * 0.85, y + u * 0.95], [x + u * 0.85, y + u * 0.95], [x + u * 0.75, y + u * 0.7], [x - u * 0.75, y + u * 0.7]], { fill: PALETTE.dressHem });
  circle(ctx, x - u * 0.42, y + u * 0.15, u * 0.14, { fill: PALETTE.skin });
  circle(ctx, x + u * 0.42, y + u * 0.15, u * 0.14, { fill: PALETTE.skin });
  circle(ctx, x, y - u * 0.52, u * 0.4, { fill: PALETTE.skin });
  drawHair(ctx, x, y, u);
  polygon(ctx, [[x - u * 0.25, y - u * 0.95], [x - u * 0.15, y - u * 1.18], [x, y - u], [x + u * 0.15, y - u * 1.18], [x + u * 0.25, y - u * 0.95]], { fill: PALETTE.crown });
  circle(ctx, x - u * 0.14, y - u * 0.48, u * 0.05, { fill: PALETTE.ink });
  circle(ctx, x + u * 0.14, y - u * 0.48, u * 0.05, { fill: PALETTE.ink });

  if (flash > 0) {
    ctx.globalAlpha = flash;
    circle(ctx, x, y, u * 1.3, { fill: '#ff6b3d66' });
    ctx.globalAlpha = 1;
  }

  for (let i = 0; i < 3; i++) {
    heart(ctx, x + (i - 1) * u * 0.95, y - u * 1.75, u * 0.4, i < hearts ? PALETTE.heartFull : PALETTE.heartEmpty);
  }

  if (showHelp) {
    roundRect(ctx, x - u * 2.6, y - u * 1.15, u * 1.5, u * 0.55, 8, { fill: '#fff' });
    text(ctx, 'HELP!', x - u * 1.85, y - u * 0.87, { size: Math.max(11, u * 0.34), color: PALETTE.ink });
  }
}

function drawHair(ctx, x, y, u) {
  ctx.beginPath();
  ctx.arc(x, y - u * 0.58, u * 0.43, Math.PI * 1.05, Math.PI * 1.95);
  ctx.lineTo(x + u * 0.45, y - u * 0.2);
  ctx.lineTo(x + u * 0.3, y - u * 0.4);
  ctx.lineTo(x - u * 0.3, y - u * 0.4);
  ctx.lineTo(x - u * 0.45, y - u * 0.2);
  ctx.closePath();
  ctx.fillStyle = PALETTE.hair;
  ctx.fill();
}

export function drawDragon(ctx, layout, dragon, { clock, isFrozen, showSymbols }) {
  if (dragon.opacity <= 0) return;
  const radius = DRAGON.segmentRadius * layout.scale;

  ctx.globalAlpha = dragon.opacity;
  // Draw from the tail forward so the head ends up on top.
  for (let i = dragon.segments.length - 1; i >= 0; i--) {
    const point = toScreen(layout, segmentPosition(dragon, i));
    if (point.x < -radius * 2 || point.x > layout.width + radius * 2 || point.y < -radius * 2) continue;
    const { fill, shade } = COLORS[dragon.segments[i].color];
    circle(ctx, point.x, point.y, radius, { fill, stroke: shade });
    if (showSymbols) drawColorSymbol(ctx, dragon.segments[i].color, point.x, point.y, radius * 0.42, SYMBOL_STYLE);
    else circle(ctx, point.x - radius * 0.3, point.y - radius * 0.35, radius * 0.28, { fill: '#ffffff88' });
    if (dragon.iceTimer > 0) drawIceBlock(ctx, point.x, point.y, radius);
    else if (isFrozen) circle(ctx, point.x, point.y, radius, { fill: PALETTE.frost, stroke: '#fff' });
  }
  const head = headPosition(dragon);
  const headPoint = toScreen(layout, head);
  drawDragonHead(ctx, headPoint.x, headPoint.y, head.angle, radius * 1.15);
  if (dragon.iceTimer > 0 || isFrozen) {
    const coating = dragon.iceTimer > 0 ? PALETTE.ice : PALETTE.frost;
    ellipse(ctx, headPoint.x, headPoint.y, radius * 1.6, radius * 1.3, { fill: coating });
  }
  ctx.globalAlpha = 1;

  if (dragon.fireTimer > 0) drawFireBreath(ctx, layout, dragon, clock, radius);
}

/** A segment sealed in ice: a pale block with a glint, so it reads as untouchable. */
function drawIceBlock(ctx, x, y, radius) {
  const size = radius * 2.1;
  roundRect(ctx, x - size / 2, y - size / 2, size, size, radius * 0.45, { fill: PALETTE.ice, stroke: PALETTE.iceShine });
  polygon(ctx, [[x - radius * 0.6, y - radius * 0.2], [x - radius * 0.2, y - radius * 0.65], [x - radius * 0.05, y - radius * 0.5], [x - radius * 0.45, y - radius * 0.05]], { fill: PALETTE.iceShine });
}

function drawDragonHead(ctx, x, y, angle, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (Math.cos(angle) < 0) ctx.scale(1, -1); // keep the eye on top when heading left

  const line = { stroke: PALETTE.dragonLine, lineWidth: 2.5 };
  polygon(ctx, [[-size * 0.5, -size * 0.8], [-size * 1.4, -size * 1.65], [-size * 0.05, -size * 0.95]], { fill: PALETTE.hornLight });
  polygon(ctx, [[-size * 0.95, -size * 0.55], [-size * 1.9, -size * 1.05], [-size * 0.5, -size * 0.85]], { fill: PALETTE.hornDark });
  ellipse(ctx, 0, 0, size * 1.35, size * 1.05, { fill: PALETTE.dragonSkin, ...line });
  ellipse(ctx, size, size * 0.25, size * 0.85, size * 0.6, { fill: PALETTE.dragonSnout, ...line });
  for (let i = 0; i < 3; i++) {
    const left = size * (0.75 + i * 0.28);
    polygon(ctx, [[left, size * 0.72], [left + size * 0.14, size * 0.98], [left + size * 0.28, size * 0.72]], { fill: '#fff' });
  }
  circle(ctx, size * 1.55, size * 0.05, size * 0.1, { fill: PALETTE.ink });
  circle(ctx, size * 0.2, -size * 0.35, size * 0.38, { fill: '#fff', stroke: PALETTE.dragonLine });
  circle(ctx, size * 0.32, -size * 0.3, size * 0.18, { fill: PALETTE.ink });
  circle(ctx, size * 0.38, -size * 0.38, size * 0.06, { fill: '#fff' });
  ctx.restore();
}

function drawFireBreath(ctx, layout, dragon, clock, radius) {
  const from = toScreen(layout, dragon.fireFrom);
  const to = toScreen(layout, GIRL);
  const puffs = 12;
  for (let i = 0; i < puffs; i++) {
    const t = i / puffs;
    const jitter = Math.sin(clock * 40 + i) * 6;
    ctx.globalAlpha = Math.min(1, dragon.fireTimer * 1.5) * (1 - t * 0.4);
    const x = from.x + (to.x - from.x) * t + jitter;
    const y = from.y + (to.y - 20 - from.y) * t - jitter;
    circle(ctx, x, y, radius * (0.4 + t * 0.9), { fill: i % 2 ? PALETTE.fireHot : PALETTE.fireWarm });
  }
  ctx.globalAlpha = 1;
}
