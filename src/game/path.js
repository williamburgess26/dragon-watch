/** Precomputes distances along a polyline so positions can be looked up by distance. */
export function buildPath(points) {
  const lengths = [0];
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    lengths.push(lengths[i - 1] + Math.hypot(x1 - x0, y1 - y0));
  }
  return { points, lengths, total: lengths[lengths.length - 1] };
}

/**
 * Position and heading at a distance along the path.
 * Negative distances extend straight back from the start (off-screen),
 * which is where the rest of a long dragon waits.
 */
export function pointAlongPath(path, distance) {
  const { points, lengths } = path;

  if (distance <= 0) {
    const [x0, y0] = points[0];
    const [x1, y1] = points[1];
    const length = Math.hypot(x1 - x0, y1 - y0);
    const ux = (x1 - x0) / length;
    const uy = (y1 - y0) / length;
    return { x: x0 + ux * distance, y: y0 + uy * distance, angle: Math.atan2(uy, ux) };
  }

  for (let i = 1; i < points.length; i++) {
    const isLastLeg = i === points.length - 1;
    if (distance <= lengths[i] || isLastLeg) {
      const [x0, y0] = points[i - 1];
      const [x1, y1] = points[i];
      const t = Math.min(1, (distance - lengths[i - 1]) / (lengths[i] - lengths[i - 1]));
      return { x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, angle: Math.atan2(y1 - y0, x1 - x0) };
    }
  }
}
