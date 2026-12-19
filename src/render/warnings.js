// Looking ahead: the colours each dragon still has off-screen, shown by the side it comes
// in from, and a red pulse round the plaza while a dragon is close to the girl.

import { FIELD, HINTS } from '../game/config.js';
import { dangerAmount, upcomingColors } from '../game/dragon.js';
import { drawScale } from './dragon-art.js';
import { roundRect } from './shapes.js';

const PALETTE = { strip: '#2b2f55b3', danger: '#ff2d4a' };

const STRIP_TOP = 86; // pixels: below the pause button and the coin counter
const STRIP_EDGE = 8; // gap from the side of the screen
const DOT_RADIUS = 7;
const DOT_GAP = 4;
const SCALE_RADIUS = 6.2; // a mini dragon scale, point up, for each colour
const SCALE_DROP = 1.2; // pixels down, so the pointed scale looks centred
const DANGER_PULSE_SPEED = 9; // radians per second
const DANGER_EDGE = 26; // pixels the red glow reaches in from each side

/** One strip per dragon still to arrive: left dragon on the left, right dragon on the right. */
export function drawUpcoming(ctx, layout, dragons, showSymbols) {
  dragons.forEach((dragon) => {
    const colors = upcomingColors(dragon, HINTS.upcomingCount);
    if (colors.length === 0) return;
    const step = DOT_RADIUS * 2 + DOT_GAP;
    const width = colors.length * step + DOT_GAP;
    const isLeft = dragon.path.points[0][0] < FIELD.width / 2; // by the side it comes in from
    const left = isLeft ? STRIP_EDGE : layout.width - STRIP_EDGE - width;
    roundRect(ctx, left, STRIP_TOP, width, step + DOT_GAP, DOT_RADIUS + DOT_GAP, { fill: PALETTE.strip });

    // The next colour in sits nearest the screen edge the dragon enters from.
    colors.forEach((color, i) => {
      const slot = isLeft ? i : colors.length - 1 - i;
      const x = left + DOT_GAP + DOT_RADIUS + slot * step;
      const y = STRIP_TOP + DOT_GAP + DOT_RADIUS;
      drawScale(ctx, x, y + SCALE_DROP, SCALE_RADIUS, -Math.PI / 2, color, { showSymbol: showSymbols });
    });
  });
}

/** A red glow pulsing in from the plaza's sides, stronger the closer a dragon gets. */
export function drawDangerGlow(ctx, layout, dragons, clock) {
  const danger = Math.max(0, ...dragons.map(dangerAmount));
  if (danger <= 0) return;
  const pulse = 0.6 + 0.4 * Math.sin(clock * DANGER_PULSE_SPEED);
  const height = layout.fieldHeight;
  ctx.globalAlpha = danger * pulse * 0.7;
  for (const [from, to] of [
    [0, DANGER_EDGE],
    [layout.width, layout.width - DANGER_EDGE],
  ]) {
    const gradient = ctx.createLinearGradient(from, 0, to, 0);
    gradient.addColorStop(0, PALETTE.danger);
    gradient.addColorStop(1, `${PALETTE.danger}00`);
    ctx.fillStyle = gradient;
    ctx.fillRect(Math.min(from, to), 0, DANGER_EDGE, height);
  }
  ctx.globalAlpha = 1;
}
