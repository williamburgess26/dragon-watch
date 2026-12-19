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

/**
 * A smooth curve through the waypoints (Catmull-Rom), as a polyline with `steps` points
 * per stretch, so whatever follows it turns gently instead of at sharp corners.
 */
export function smoothPoints(waypoints, steps = 8) {
  const points = [waypoints[0]];
  for (let i = 0; i < waypoints.length - 1; i++) {
    const before = waypoints[i - 1] ?? waypoints[i];
    const from = waypoints[i];
    const to = waypoints[i + 1];
    const after = waypoints[i + 2] ?? to;
    for (let step = 1; step <= steps; step++) {
      const t = step / steps;
      points.push([0, 1].map((axis) => catmullRom(before[axis], from[axis], to[axis], after[axis], t)));
    }
  }
  return points;
}

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (3 * p1 - p0 - 3 * p2 + p3) * t3);
}
