// The dragon's head: a long skull with a heavy brow, swept-back horns, a spiky frill,
// a glowing slit-pupil eye, fangs and a whisker. Drawn facing +x and rotated to its heading.

import { DRAGON_PALETTE } from './dragon-art.js';
import { circle, ellipse, polygon } from './shapes.js';

/**
 * The head, facing along `angle`, never upside down. `isFlinching` squeezes the eye
 * shut and tips the head back, while a hit is pulling the dragon back.
 */
export function drawDragonHead(ctx, x, y, angle, size, isFlinching = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (Math.cos(angle) < 0) ctx.scale(1, -1); // keep the eye on top when heading left
  if (isFlinching) ctx.rotate(-0.18);
  const line = { stroke: DRAGON_PALETTE.ink, lineWidth: Math.max(1.5, size * 0.09) };

  drawFrill(ctx, size, line);
  drawHorn(ctx, size, -0.35, DRAGON_PALETTE.hornShade, line);
  drawJaw(ctx, size, line);
  drawSkull(ctx, size, line);
  drawHorn(ctx, size, 0, DRAGON_PALETTE.horn, line);
  ellipse(ctx, size * 0.95, -size * 0.22, size * 0.45, size * 0.16, { fill: DRAGON_PALETTE.skinLight });
  ellipse(ctx, size * 1.38, -size * 0.12, size * 0.09, size * 0.06, { fill: DRAGON_PALETTE.ink });
  drawEye(ctx, size, isFlinching);
  drawWhisker(ctx, size);
  ctx.restore();
}

/** Three spikes fanning back from the cheek. */
function drawFrill(ctx, size, line) {
  for (const [tipX, tipY] of [[-1.55, -0.55], [-1.7, 0.05], [-1.45, 0.6]]) {
    polygon(ctx, [[-size * 0.55, -size * 0.35], [size * tipX, size * tipY], [-size * 0.5, size * 0.4]], {
      fill: DRAGON_PALETTE.jaw,
      ...line,
    });
  }
}

/** A horn sweeping back from the top of the skull; `drop` moves it down and back. */
function drawHorn(ctx, size, drop, fill, line) {
  const shiftX = drop * size;
  const shiftY = -drop * size * 0.4;
  ctx.beginPath();
  ctx.moveTo(shiftX + size * 0.05, shiftY - size * 0.7);
  ctx.quadraticCurveTo(shiftX - size * 0.8, shiftY - size * 1.45, shiftX - size * 1.75, shiftY - size * 1.2);
  ctx.quadraticCurveTo(shiftX - size * 0.85, shiftY - size * 1.0, shiftX - size * 0.45, shiftY - size * 0.45);
  ctx.closePath();
  paint(ctx, fill, line);
}

function drawSkull(ctx, size, line) {
  ctx.beginPath();
  ctx.moveTo(-size * 0.95, size * 0.05);
  ctx.bezierCurveTo(-size * 0.95, -size * 0.75, -size * 0.35, -size * 0.95, size * 0.25, -size * 0.82);
  ctx.quadraticCurveTo(size * 0.55, -size * 0.75, size * 0.7, -size * 0.48); // the brow
  ctx.quadraticCurveTo(size * 1.25, -size * 0.42, size * 1.55, -size * 0.25); // the snout's top
  ctx.quadraticCurveTo(size * 1.75, -size * 0.12, size * 1.62, size * 0.12); // the nose
  ctx.lineTo(size * 0.35, size * 0.28); // the upper lip
  ctx.quadraticCurveTo(-size * 0.3, size * 0.8, -size * 0.95, size * 0.05); // the cheek
  ctx.closePath();
  paint(ctx, DRAGON_PALETTE.skin, line);
  // Two fangs hanging from the upper lip.
  for (const left of [1.0, 1.3]) {
    polygon(ctx, [[size * left, size * 0.17], [size * (left + 0.07), size * 0.42], [size * (left + 0.14), size * 0.13]], {
      fill: DRAGON_PALETTE.fang,
    });
  }
}

/** The lower jaw, a little open, with the mouth showing behind it. */
function drawJaw(ctx, size, line) {
  polygon(ctx, [[size * 0.2, size * 0.2], [size * 1.5, size * 0.12], [size * 1.4, size * 0.4], [size * 0.3, size * 0.5]], {
    fill: DRAGON_PALETTE.mouth,
  });
  ctx.beginPath();
  ctx.moveTo(size * 0.05, size * 0.35);
  ctx.quadraticCurveTo(size * 0.8, size * 0.42, size * 1.42, size * 0.38);
  ctx.quadraticCurveTo(size * 1.45, size * 0.55, size * 1.2, size * 0.62);
  ctx.quadraticCurveTo(size * 0.5, size * 0.75, size * 0.05, size * 0.6);
  ctx.closePath();
  paint(ctx, DRAGON_PALETTE.jaw, line);
}

/** A glowing almond eye with a slit pupil under a heavy brow, or squeezed shut. */
function drawEye(ctx, size, isFlinching) {
  const eyeX = size * 0.3;
  const eyeY = -size * 0.38;
  if (isFlinching) {
    ctx.beginPath();
    ctx.moveTo(eyeX - size * 0.26, eyeY - size * 0.06);
    ctx.lineTo(eyeX + size * 0.05, eyeY + size * 0.06);
    ctx.lineTo(eyeX + size * 0.28, eyeY - size * 0.08);
    ctx.lineWidth = Math.max(1.5, size * 0.1);
    ctx.strokeStyle = DRAGON_PALETTE.ink;
    ctx.stroke();
  } else {
    ellipse(ctx, eyeX, eyeY, size * 0.27, size * 0.18, { fill: DRAGON_PALETTE.eye, stroke: DRAGON_PALETTE.ink, lineWidth: 1.5 });
    ellipse(ctx, eyeX + size * 0.04, eyeY, size * 0.05, size * 0.16, { fill: DRAGON_PALETTE.ink });
    circle(ctx, eyeX - size * 0.08, eyeY - size * 0.06, size * 0.045, { fill: '#fff' });
  }
  // The brow ridge slants down towards the snout, so the dragon looks fierce.
  const brow = [[-0.38, -0.3], [0.38, -0.08], [0.3, -0.22], [-0.3, -0.42]];
  polygon(ctx, brow.map(([x, y]) => [eyeX + x * size, eyeY + y * size]), { fill: DRAGON_PALETTE.ink });
}

function drawWhisker(ctx, size) {
  ctx.beginPath();
  ctx.moveTo(size * 1.3, size * 0.05);
  ctx.bezierCurveTo(size * 1.1, size * 0.7, size * 0.6, size * 0.9, size * 0.2, size * 1.05);
  ctx.lineWidth = Math.max(1, size * 0.07);
  ctx.lineCap = 'round';
  ctx.strokeStyle = DRAGON_PALETTE.horn;
  ctx.stroke();
  ctx.lineCap = 'butt';
}

function paint(ctx, fill, { stroke, lineWidth }) {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}
