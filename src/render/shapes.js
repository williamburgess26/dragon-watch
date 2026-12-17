// Canvas drawing primitives. Style is { fill, stroke, lineWidth }.

export const FONT = 'Fredoka, system-ui, sans-serif';

function paint(ctx, { fill, stroke, lineWidth = 2 } = {}) {
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

export function circle(ctx, x, y, radius, style) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  paint(ctx, style);
}

export function ellipse(ctx, x, y, radiusX, radiusY, style) {
  ctx.beginPath();
  ctx.ellipse(x, y, radiusX, radiusY, 0, 0, Math.PI * 2);
  paint(ctx, style);
}

export function roundRect(ctx, x, y, width, height, radius, style) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  paint(ctx, style);
}

/** points: [[x, y], ...] */
export function polygon(ctx, points, style) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  paint(ctx, style);
}

export function arrow(ctx, x, y, angle, length, color = '#fff') {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.fillRect(-length * 0.38, -length * 0.09, length * 0.5, length * 0.18);
  polygon(ctx, [[length * 0.1, -length * 0.27], [length * 0.42, 0], [length * 0.1, length * 0.27]], { fill: color });
  ctx.restore();
}

export function heart(ctx, x, y, size, color) {
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.9);
  ctx.bezierCurveTo(x - size * 1.6, y - size * 0.1, x - size * 0.6, y - size * 1.3, x, y - size * 0.4);
  ctx.bezierCurveTo(x + size * 0.6, y - size * 1.3, x + size * 1.6, y - size * 0.1, x, y + size * 0.9);
  paint(ctx, { fill: color, stroke: '#fff', lineWidth: 1.5 });
}

export function text(ctx, value, x, y, { size, color, weight = 700, align = 'center' }) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}
