// The princess: a bell-shaped gown with puffed sleeves, long auburn hair, a tiara and a
// face that shows how she feels. Moods: worried (playing), scared (just hit, or one heart
// left), happy (won) and sad (lost). Also her speech bubble. `u` is her size unit.

import { circle, ellipse, polygon, roundRect, text } from './shapes.js';

const PALETTE = {
  shadow: '#0000002e',
  ink: '#2b1f3a',
  skin: '#f6d0b1',
  blush: '#ff8fa3',
  hair: '#8a3b2a',
  hairShine: '#b3573f',
  trim: '#ffd45c',
  tiara: '#ffc23d',
  gem: '#4fd0e0',
  tear: '#7fd3ff',
  eyeWhite: '#ffffff',
  bubble: '#ffffff',
};

const GOWN = { main: '#e86a9a', dark: '#c24d7c', light: '#f7a3c3' };

const BLINK_EVERY = 3.6; // seconds between blinks
const BLINK_TIME = 0.13;

/**
 * (x, y) is her waist; her feet are at y + u, the tiara's top at about y - 1.25u.
 * `gown` swaps the gown's colours ({ main, dark, light }), for her beach outfit.
 */
export function drawPrincess(ctx, x, y, u, { mood = 'worried', clock = 0, gown = GOWN } = {}) {
  const line = Math.max(1, u * 0.07);
  ellipse(ctx, x, y + u * 0.98, u * 0.95, u * 0.2, { fill: PALETTE.shadow });
  roundRect(ctx, x - u * 0.5, y - u * 0.85, u, u * 1.0, u * 0.4, { fill: PALETTE.hair, stroke: PALETTE.ink, lineWidth: line });
  drawGown(ctx, x, y, u, line, gown);
  drawArms(ctx, x, y, u, mood, line);
  circle(ctx, x, y - u * 0.55, u * 0.42, { fill: PALETTE.skin, stroke: PALETTE.ink, lineWidth: line });
  drawFringe(ctx, x, y, u, line);
  drawFace(ctx, x, y - u * 0.5, u, mood, isBlinking(clock, mood));
  drawTiara(ctx, x, y - u * 0.98, u, line);
}

function drawGown(ctx, x, y, u, line, gown) {
  const hem = y + u * 0.95;
  const points = [[x - u * 0.24, y - u * 0.2], [x + u * 0.24, y - u * 0.2], [x + u * 0.55, y + u * 0.35], [x + u * 0.9, hem], [x - u * 0.9, hem], [x - u * 0.55, y + u * 0.35]];
  polygon(ctx, points, { fill: gown.main, stroke: PALETTE.ink, lineWidth: line });
  polygon(ctx, [[x + u * 0.1, y + u * 0.05], [x + u * 0.3, y + u * 0.05], [x + u * 0.62, hem - line], [x + u * 0.22, hem - line]], { fill: gown.dark });
  polygon(ctx, [[x - u * 0.3, y + u * 0.1], [x - u * 0.16, y + u * 0.1], [x - u * 0.38, hem - line], [x - u * 0.62, hem - line]], { fill: gown.light });
  // A scalloped hem and a gold sash at the waist.
  for (let i = -3; i <= 3; i++) circle(ctx, x + i * u * 0.25, hem, u * 0.13, { fill: gown.dark, stroke: PALETTE.ink, lineWidth: line * 0.8 });
  roundRect(ctx, x - u * 0.3, y - u * 0.02, u * 0.6, u * 0.12, u * 0.05, { fill: PALETTE.trim, stroke: PALETTE.ink, lineWidth: line * 0.8 });
  for (const side of [-1, 1]) circle(ctx, x + side * u * 0.3, y - u * 0.17, u * 0.17, { fill: gown.light, stroke: PALETTE.ink, lineWidth: line });
}

/** Hands clasped when worried, flung up beside her when scared, hanging low when sad, raised when happy. */
function drawArms(ctx, x, y, u, mood, line) {
  const hands = {
    worried: [[-0.1, 0.12], [0.1, 0.12]],
    scared: [[-0.62, -0.42], [0.62, -0.42]],
    sad: [[-0.12, 0.2], [0.12, 0.2]],
    happy: [[-0.78, -0.95], [0.78, -0.95]],
  }[mood];
  ctx.lineCap = 'round';
  // Each arm: a dark outline stroke, then the skin over it.
  for (const [color, width] of [[PALETTE.ink, u * 0.15 + line * 2], [PALETTE.skin, u * 0.15]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (const [handX, handY] of hands) {
      const side = Math.sign(handX) || 1;
      ctx.moveTo(x + side * u * 0.34, y - u * 0.14);
      ctx.lineTo(x + handX * u, y + handY * u);
    }
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
  for (const [handX, handY] of hands) circle(ctx, x + handX * u, y + handY * u, u * 0.11, { fill: PALETTE.skin, stroke: PALETTE.ink, lineWidth: line * 0.7 });
}

function drawFringe(ctx, x, y, u, line) {
  const top = y - u * 0.55;
  ctx.fillStyle = PALETTE.hair;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = line;
  ctx.beginPath();
  ctx.arc(x, top, u * 0.44, Math.PI * 1.02, Math.PI * 1.98);
  ctx.quadraticCurveTo(x + u * 0.2, top - u * 0.12, x + u * 0.05, top - u * 0.18);
  ctx.quadraticCurveTo(x - u * 0.2, top - u * 0.05, x - u * 0.44, top + u * 0.05);
  ctx.fill();
  ctx.stroke();
  roundRect(ctx, x - u * 0.22, top - u * 0.36, u * 0.2, u * 0.06, u * 0.03, { fill: PALETTE.hairShine });
}

function drawFace(ctx, x, y, u, mood, isBlinking) {
  const eyeX = u * 0.15;
  const eyeY = y - u * 0.02;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = Math.max(1, u * 0.06);
  ctx.lineCap = 'round';
  if (mood === 'happy' || mood === 'sad' || isBlinking) {
    const lift = mood === 'happy' ? -1 : 1; // happy: arched ^ ^, sad or blinking: closed curves
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(x + side * eyeX, eyeY + lift * u * 0.03, u * 0.07, lift < 0 ? Math.PI : 0, lift < 0 ? 0 : Math.PI);
      ctx.stroke();
    }
  } else {
    const eyeSize = mood === 'scared' ? 0.09 : 0.065;
    for (const side of [-1, 1]) {
      if (mood === 'scared') circle(ctx, x + side * eyeX, eyeY, u * 0.11, { fill: PALETTE.eyeWhite });
      ellipse(ctx, x + side * eyeX, eyeY, u * eyeSize, u * eyeSize * 1.25, { fill: PALETTE.ink });
      circle(ctx, x + side * eyeX + u * 0.025, eyeY - u * 0.03, u * 0.022, { fill: PALETTE.eyeWhite });
    }
  }
  drawBrowsAndMouth(ctx, x, y, u, mood);
  for (const side of [-1, 1]) ellipse(ctx, x + side * u * 0.26, y + u * 0.1, u * 0.08, u * 0.045, { fill: PALETTE.blush });
  if (mood === 'sad') {
    for (const side of [-1, 1]) ellipse(ctx, x + side * u * 0.17, y + u * 0.12, u * 0.035, u * 0.07, { fill: PALETTE.tear });
  }
  ctx.lineCap = 'butt';
}

function drawBrowsAndMouth(ctx, x, y, u, mood) {
  const isWorried = mood === 'worried' || mood === 'scared' || mood === 'sad';
  ctx.beginPath();
  for (const side of [-1, 1]) {
    // Worried brows rise towards the middle.
    ctx.moveTo(x + side * u * 0.08, y - u * (isWorried ? 0.2 : 0.16));
    ctx.lineTo(x + side * u * 0.24, y - u * (isWorried ? 0.13 : 0.17));
  }
  ctx.stroke();
  const mouthY = y + u * 0.17;
  if (mood === 'happy') {
    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath();
    ctx.arc(x, mouthY - u * 0.03, u * 0.1, 0, Math.PI);
    ctx.fill();
  } else if (mood === 'sad') {
    ctx.beginPath();
    ctx.arc(x, mouthY + u * 0.06, u * 0.07, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else {
    ellipse(ctx, x, mouthY, u * (mood === 'scared' ? 0.06 : 0.045), u * (mood === 'scared' ? 0.08 : 0.05), { fill: PALETTE.ink });
  }
}

function drawTiara(ctx, x, y, u, line) {
  const points = [[x - u * 0.26, y + u * 0.08], [x - u * 0.22, y - u * 0.1], [x - u * 0.1, y], [x, y - u * 0.2], [x + u * 0.1, y], [x + u * 0.22, y - u * 0.1], [x + u * 0.26, y + u * 0.08]];
  polygon(ctx, points, { fill: PALETTE.tiara, stroke: PALETTE.ink, lineWidth: line * 0.8 });
  circle(ctx, x, y - u * 0.02, u * 0.055, { fill: PALETTE.gem });
}

function isBlinking(clock, mood) {
  return (mood === 'worried' || mood === 'scared') && clock % BLINK_EVERY < BLINK_TIME;
}

/** A rounded bubble with a tail pointing at her head, on whichever side has room. */
export function drawSpeechBubble(ctx, headX, headY, u, message, { width }) {
  const size = Math.max(11, u * 0.36);
  ctx.font = `800 ${size}px Fredoka, system-ui, sans-serif`;
  const bubbleWidth = ctx.measureText(message).width + size * 1.1;
  const bubbleHeight = size * 1.7;
  const isOnRight = headX - u * 0.6 - bubbleWidth < 4 && headX + u * 0.6 + bubbleWidth < width - 4;
  const left = isOnRight ? headX + u * 0.6 : Math.max(4, headX - u * 0.6 - bubbleWidth);
  const top = headY - bubbleHeight * 0.9;
  const tipX = isOnRight ? left : left + bubbleWidth;
  polygon(ctx, [[tipX, top + bubbleHeight * 0.45], [tipX, top + bubbleHeight * 0.9], [tipX + (isOnRight ? -u * 0.3 : u * 0.3), top + bubbleHeight * 1.05]], { fill: PALETTE.bubble, stroke: PALETTE.ink, lineWidth: 2 });
  roundRect(ctx, left, top, bubbleWidth, bubbleHeight, bubbleHeight / 2, { fill: PALETTE.bubble, stroke: PALETTE.ink, lineWidth: 2 });
  polygon(ctx, [[tipX + (isOnRight ? 1.5 : -1.5), top + bubbleHeight * 0.5], [tipX + (isOnRight ? 1.5 : -1.5), top + bubbleHeight * 0.85], [tipX + (isOnRight ? -u * 0.25 : u * 0.25), top + bubbleHeight * 0.98]], { fill: PALETTE.bubble });
  text(ctx, message, left + bubbleWidth / 2, top + bubbleHeight / 2 + 1, { size, color: PALETTE.ink, weight: 800 });
}
