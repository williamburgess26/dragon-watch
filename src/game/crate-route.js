// The trip a tapped crate takes to its cannon slot: straight out along its arrow to the
// lane round the pile, always clockwise round the lane to the point below its slot, then
// up into the slot. Measured in cells, with (0, 0) at the pile's top-left corner.

import { DIRECTIONS } from './board.js';
import { GRID, ROUTE, SLOTS } from './config.js';
import { buildPath } from './path.js';

const SAME_POINT = 1e-6; // closer than this counts as the same spot

/** The lane's edges, round the pile. */
export function laneBounds() {
  return {
    left: -ROUTE.laneGap,
    right: GRID.cols + ROUTE.laneGap,
    top: -ROUTE.topLaneGap,
    bottom: GRID.rows + ROUTE.laneGap,
  };
}

/** The lane's corners, clockwise from the top left. */
export function laneCorners() {
  const { left, right, top, bottom } = laneBounds();
  return [
    [left, top],
    [right, top],
    [right, bottom],
    [left, bottom],
  ];
}

/** Where the top lane passes under a slot: the slot's share of the pile's width. */
export function slotLanePoint(slotIndex) {
  return [(GRID.cols * (slotIndex + 0.5)) / SLOTS.kinds.length, laneBounds().top];
}

/** The route as a path: { points, lengths, total }. The last point is inside the slot. */
export function crateRoute(crate, slotIndex) {
  const start = [crate.col + 0.5, crate.row + 0.5];
  const exit = laneExit(start, DIRECTIONS[crate.direction]);
  const target = slotLanePoint(slotIndex);
  const slot = [target[0], target[1] - ROUTE.rise];
  return buildPath(withoutRepeats([start, exit, ...cornersBetween(exit, target), target, slot]));
}

/** Seconds the trip takes: a short start, then the route speed, but never longer than the longest trip time. */
export function routeTime(route) {
  return Math.min(ROUTE.maxTime, ROUTE.minTime + route.total / ROUTE.speed);
}

/** Where a crate sliding from `start` along its arrow first meets the lane. */
function laneExit([x, y], { dx, dy }) {
  const { left, right, top, bottom } = laneBounds();
  const steps = [];
  if (dx) steps.push(((dx > 0 ? right : left) - x) / dx);
  if (dy) steps.push(((dy > 0 ? bottom : top) - y) / dy);
  const step = Math.min(...steps);
  return [x + dx * step, y + dy * step];
}

/** How far a lane point is clockwise from the top-left corner. */
function lanePosition([x, y]) {
  const { left, right, top, bottom } = laneBounds();
  const width = right - left;
  const height = bottom - top;
  if (Math.abs(y - top) < SAME_POINT) return x - left;
  if (Math.abs(x - right) < SAME_POINT) return width + (y - top);
  if (Math.abs(y - bottom) < SAME_POINT) return width + height + (right - x);
  return 2 * width + height + (bottom - y);
}

/** The lane corners passed going clockwise from one lane point to another. */
function cornersBetween(from, to) {
  const corners = laneCorners();
  const loop = lanePosition(corners[3]) + (corners[3][1] - corners[0][1]);
  const ahead = (point) => (((lanePosition(point) - lanePosition(from)) % loop) + loop) % loop;
  const travel = ahead(to);
  return corners
    .filter((corner) => ahead(corner) > SAME_POINT && ahead(corner) < travel - SAME_POINT)
    .sort((a, b) => ahead(a) - ahead(b));
}

function withoutRepeats(points) {
  const isRepeat = (point, i) => i > 0 && Math.hypot(point[0] - points[i - 1][0], point[1] - points[i - 1][1]) < SAME_POINT;
  return points.filter((point, i) => !isRepeat(point, i));
}
