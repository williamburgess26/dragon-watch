// The loading screen picture: a sunny beach with a palm tree, and the dragon
// standing tall beside the princess, both dressed for a holiday in flower leis. The
// dragon bobs gently and the princess waves. `w` and `h` are the canvas size in pixels.

import { drawScale, drawTailTip } from './dragon-art.js';
import { drawDragonHead } from './dragon-head.js';
import { drawPrincess } from './princess-art.js';
import { circle, ellipse } from './shapes.js';

const PALETTE = {
  skyTop: '#4fb6e8',
  skyBottom: '#bdeaf5',
  sun: '#ffe27a',
  sunGlow: '#fff3b066',
  sea: '#2fb3c9',
  seaLight: '#7fdbe4',
  sand: '#f6d891',
  sandDark: '#e8bf6e',
  trunk: '#a8693a',
  trunkDark: '#7b4a26',
  leaf: '#3fae4f',
  leafDark: '#2a8a3c',
  ink: '#2b2145',
  flowers: ['#ff6b8b', '#ffd23f', '#ff9a3d', '#c77dff'],
  flowerMiddle: '#fff3b0',
  shadow: '#0000002e',
};

const BEACH_GOWN = { main: '#35bfc8', dark: '#23949c', light: '#8fe3e7' };
const DRAGON_COLORS = [3, 3, 1, 1, 5, 5, 2, 2, 4, 4, 0, 0, 3, 1]; // tail to neck
const BOB_SPEED = 2.2;

export function drawSplashScene(ctx, w, h, clock = 0) {
  const ground = h * 0.66;
  drawBeach(ctx, w, h, ground);
  drawPalm(ctx, w * 0.12, ground + h * 0.02, h * 0.42);
  const u = w * 0.13;
  const princessX = w * 0.3;
  drawPrincess(ctx, princessX, ground - u * 0.2, u, { mood: 'happy', clock, gown: BEACH_GOWN });
  drawLei(ctx, princessX, ground - u * 0.36, u * 0.5, u * 0.16);
  drawFlower(ctx, princessX + u * 0.4, ground - u * 1.05, u * 0.17, 0);
  drawStandingDragon(ctx, w * 0.68, ground + u * 0.75, w * 0.05, Math.sin(clock * BOB_SPEED) * w * 0.006);
}

function drawBeach(ctx, w, h, ground) {
  const sky = ctx.createLinearGradient(0, 0, 0, ground);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  circle(ctx, w * 0.8, h * 0.13, w * 0.16, { fill: PALETTE.sunGlow });
  circle(ctx, w * 0.8, h * 0.13, w * 0.1, { fill: PALETTE.sun });
  ctx.fillStyle = PALETTE.sea;
  ctx.fillRect(0, h * 0.46, w, ground - h * 0.46);
  for (let i = 0; i < 6; i++) ellipse(ctx, w * (0.1 + i * 0.17), h * (0.49 + (i % 2) * 0.04), w * 0.06, h * 0.004, { fill: PALETTE.seaLight });
  ctx.fillStyle = PALETTE.sand;
  ctx.beginPath();
  ctx.moveTo(0, ground - h * 0.03);
  ctx.quadraticCurveTo(w * 0.5, ground - h * 0.08, w, ground - h * 0.02);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.fill();
  for (let i = 0; i < 14; i++) ellipse(ctx, w * ((i * 0.37) % 1), ground + h * (0.04 + ((i * 0.13) % 0.3)), w * 0.012, h * 0.004, { fill: PALETTE.sandDark });
}

function drawPalm(ctx, x, y, height) {
  const top = { x: x + height * 0.12, y: y - height };
  ctx.lineCap = 'round';
  for (const [color, width] of [[PALETTE.ink, height * 0.075], [PALETTE.trunk, height * 0.05]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + height * 0.18, y - height * 0.5, top.x, top.y);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
  for (const angle of [-2.9, -2.2, -1.2, -0.35, 0.3]) {
    const tipX = top.x + Math.cos(angle) * height * 0.38;
    const tipY = top.y + Math.sin(angle) * height * 0.2 + height * 0.1;
    const middleX = (top.x + tipX) / 2;
    const middleY = Math.min(top.y, tipY) - height * 0.07;
    ctx.fillStyle = angle < -1 ? PALETTE.leafDark : PALETTE.leaf;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.quadraticCurveTo(middleX, middleY - height * 0.05, tipX, tipY);
    ctx.quadraticCurveTo(middleX, middleY + height * 0.06, top.x, top.y);
    ctx.fill();
    ctx.stroke();
  }
  for (const side of [-1, 1]) circle(ctx, top.x + side * height * 0.025, top.y + height * 0.03, height * 0.03, { fill: PALETTE.trunkDark, stroke: PALETTE.ink, lineWidth: 1.5 });
}

/** The dragon's body as a chain of scales curling up from its tail to its raised head. */
function drawStandingDragon(ctx, x, y, radius, bob) {
  const point = (t) => {
    // A cubic curve: tail out to the right on the sand, a loop, then the neck rising up.
    const p = [[x + radius * 3.2, y], [x - radius * 5, y + radius * 0.6], [x + radius * 3.5, y - radius * 6.5], [x - radius * 0.6, y - radius * 9 + bob]];
    const s = 1 - t;
    return [0, 1].map((k) => s * s * s * p[0][k] + 3 * s * s * t * p[1][k] + 3 * s * t * t * p[2][k] + t * t * t * p[3][k]);
  };
  ellipse(ctx, x, y + radius * 0.6, radius * 4.2, radius * 0.7, { fill: PALETTE.shadow });
  const count = DRAGON_COLORS.length;
  const points = Array.from({ length: count + 1 }, (_, i) => point(i / count));
  const angleAt = (i) => Math.atan2(points[i + 1][1] - points[i][1], points[i + 1][0] - points[i][0]);
  drawTailTip(ctx, points[0][0], points[0][1], radius, angleAt(0));
  for (let i = 0; i < count; i++) drawScale(ctx, points[i][0], points[i][1], radius, angleAt(i), DRAGON_COLORS[i]);
  const [neckX, neckY] = points[count];
  drawLei(ctx, neckX + radius * 0.2, neckY + radius * 0.4, radius * 1.3, radius * 0.42);
  drawDragonHead(ctx, neckX - radius * 0.3, neckY - radius * 0.5, -2.75, radius * 1.45);
}

/** A ring of flowers hanging round a neck: a half-ellipse below (x, y). */
function drawLei(ctx, x, y, width, flowerSize) {
  const count = 7;
  for (let i = 0; i < count; i++) {
    const angle = Math.PI * (i / (count - 1));
    drawFlower(ctx, x + Math.cos(angle) * width, y + Math.sin(angle) * width * 0.55, flowerSize, i);
  }
}

function drawFlower(ctx, x, y, size, index) {
  const color = PALETTE.flowers[index % PALETTE.flowers.length];
  for (let i = 0; i < 5; i++) {
    const angle = (i * Math.PI * 2) / 5;
    circle(ctx, x + Math.cos(angle) * size * 0.55, y + Math.sin(angle) * size * 0.55, size * 0.5, { fill: color, stroke: PALETTE.ink, lineWidth: Math.max(1, size * 0.12) });
  }
  circle(ctx, x, y, size * 0.35, { fill: PALETTE.flowerMiddle });
}

