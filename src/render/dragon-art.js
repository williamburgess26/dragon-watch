// The dragon's body: scales in the match colours and the tail tip (the head is in
// dragon-head.js). Each part is drawn facing +x, towards the head, and rotated to the body's heading.

import { COLORS } from '../game/config.js';
import { polygon } from './shapes.js';
import { drawColorSymbol } from './symbols.js';

export const DRAGON_PALETTE = {
  skin: '#3b4a8f',
  skinLight: '#5a6bc0',
  jaw: '#2d3a78',
  ink: '#1d1838',
  horn: '#ffc23d',
  hornShade: '#e08a1f',
  eye: '#ffe066',
  fang: '#ffffff',
  ridge: '#ffffff40',
  shine: '#ffffffa6',
  mouth: '#7a1f3d',
};

const OUTLINE = 0.09; // share of the scale radius
const SYMBOL_STYLE = { fill: '#ffffffd9', stroke: '#00000040', lineWidth: 1 };

/** The scale's outline: round at the front, tucked under the scale ahead, and pointed at the back. */
function scalePath(ctx, radius) {
  ctx.beginPath();
  ctx.moveTo(-radius * 1.35, 0);
  ctx.quadraticCurveTo(-radius * 0.85, -radius * 0.95, radius * 0.05, -radius);
  ctx.arc(radius * 0.05, 0, radius, -Math.PI / 2, Math.PI / 2);
  ctx.quadraticCurveTo(-radius * 0.85, radius * 0.95, -radius * 1.35, 0);
  ctx.closePath();
}

/** One body scale. `coating` paints over it (frost), `showSymbol` adds the colour's shape. */
export function drawScale(ctx, x, y, radius, angle, color, { showSymbol = false, coating = null } = {}) {
  const { fill, shade } = COLORS[color];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  scalePath(ctx, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = Math.max(1.2, radius * OUTLINE * 2);
  ctx.strokeStyle = DRAGON_PALETTE.ink;
  ctx.stroke();
  // An inner rim in the darker shade, a light ridge down the middle and a glint on the back edge.
  ctx.save();
  ctx.translate(-radius * 0.12, 0);
  ctx.scale(0.72, 0.72);
  scalePath(ctx, radius);
  ctx.restore();
  ctx.lineWidth = radius * 0.16;
  ctx.strokeStyle = `${shade}b3`;
  ctx.stroke();
  polygon(ctx, [[-radius * 1.05, 0], [-radius * 0.1, -radius * 0.13], [radius * 0.75, 0], [-radius * 0.1, radius * 0.13]], {
    fill: DRAGON_PALETTE.ridge,
  });
  ctx.beginPath();
  ctx.moveTo(-radius * 0.95, -radius * 0.32);
  ctx.quadraticCurveTo(-radius * 0.6, -radius * 0.68, -radius * 0.1, -radius * 0.72);
  ctx.lineWidth = radius * 0.13;
  ctx.lineCap = 'round';
  ctx.strokeStyle = DRAGON_PALETTE.shine;
  ctx.stroke();
  ctx.lineCap = 'butt';
  if (coating) {
    scalePath(ctx, radius);
    ctx.fillStyle = coating;
    ctx.fill();
  }
  ctx.restore();
  if (showSymbol) drawColorSymbol(ctx, color, x, y, radius * 0.4, SYMBOL_STYLE);
}

/** A spade-shaped tip behind the last scale. */
export function drawTailTip(ctx, x, y, radius, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const style = { fill: DRAGON_PALETTE.skin, stroke: DRAGON_PALETTE.ink, lineWidth: Math.max(1.2, radius * 0.15) };
  const spade = [[-0.6, -0.3], [-2.1, -0.75], [-1.7, 0], [-2.1, 0.75], [-0.6, 0.3]];
  polygon(ctx, spade.map(([x, y]) => [x * radius, y * radius]), style);
  ctx.restore();
}
