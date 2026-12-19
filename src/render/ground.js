// The plaza's ground: sky over sand or grass, a low wall along the bottom, and on some
// levels a faint worn track showing where each dragon will go.

import { DRAGON } from '../game/config.js';
import { toScreen } from './layout.js';
import { ellipse } from './shapes.js';

const GROUNDS = {
  sand: { top: '#f4dca6', bottom: '#eec27e', speck: '#d9a45f55', track: '#c98e4c40', trackMiddle: '#fff3d633' },
  grass: { top: '#9bd77a', bottom: '#6fbf5a', speck: '#4f9e4166', track: '#b0874f4d', trackMiddle: '#e8cf9a33' },
};
const PALETTE = { sky: '#a6dcea', wall: '#c98a4e', wallLight: '#e0a868', flower: '#fff6a8' };

const SKY_SHARE = 0.42; // where the sky has faded into the ground
const SPECKS = 28;
const TRACK_WIDTH = 2.2; // the track's width, as a share of a scale's radius

/** plaza: { ground, showTrack, paths } */
export function drawField(ctx, layout, plaza) {
  const { width, fieldHeight: height } = layout;
  const ground = GROUNDS[plaza.ground] ?? GROUNDS.sand;
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, PALETTE.sky);
  gradient.addColorStop(SKY_SHARE, ground.top);
  gradient.addColorStop(1, ground.bottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  // A fixed pattern (pebbles on sand, tufts and flowers on grass), so it doesn't flicker between frames.
  for (let i = 0; i < SPECKS; i++) {
    const x = (((i * 97 + 13) % 100) / 100) * width;
    const y = height * (0.38 + ((i * 53) % 60) / 100);
    if (plaza.ground === 'grass') drawTuft(ctx, x, y, width, ground.speck, i % 4 === 0);
    else ellipse(ctx, x, y, width * 0.02, width * 0.009, { fill: ground.speck });
  }
  if (plaza.showTrack) for (const points of plaza.paths) drawTrack(ctx, layout, points, ground);

  ctx.fillStyle = PALETTE.wall;
  ctx.fillRect(0, height - 8, width, 8);
  ctx.fillStyle = PALETTE.wallLight;
  for (let x = 0; x < width; x += 28) ctx.fillRect(x + 2, height - 8, 24, 3);
}

/** A little clump of grass blades, sometimes with a flower. */
function drawTuft(ctx, x, y, width, color, hasFlower) {
  const blade = width * 0.012;
  ctx.beginPath();
  for (const lean of [-1, 0, 1]) {
    ctx.moveTo(x + lean * blade * 0.5, y);
    ctx.lineTo(x + lean * blade, y - blade * (lean === 0 ? 1.6 : 1.1));
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, width * 0.004);
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.lineCap = 'butt';
  if (hasFlower) ellipse(ctx, x + blade * 1.6, y - blade * 0.4, blade * 0.35, blade * 0.35, { fill: PALETTE.flower });
}

/** A soft worn band along a path, as wide as a dragon, with a lighter middle. */
function drawTrack(ctx, layout, points, ground) {
  const width = DRAGON.segmentRadius * layout.scale * TRACK_WIDTH;
  ctx.beginPath();
  points.forEach((point, i) => {
    const { x, y } = toScreen(layout, { x: point[0], y: point[1] });
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = ground.track;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.strokeStyle = ground.trackMiddle;
  ctx.lineWidth = width * 0.35;
  ctx.stroke();
  ctx.lineJoin = 'miter';
  ctx.lineCap = 'butt';
}
