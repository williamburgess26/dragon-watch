// Each level's plaza: where the girl stands, sand or grass underfoot, whether the
// dragons' track shows, and the path each dragon follows. Everything is picked from
// the level's number, so a level looks the same every time it's played.

import { FIELD, GIRL_SPOTS, PLAZA, levelKind, levelSeed } from './config.js';
import { buildPath, pointAlongPath, smoothPoints } from './path.js';
import { createRandom, shuffle } from './util.js';

/**
 * Waypoints for a dragon coming in from the left (mirrored for the right). The first is
 * off-screen. The last stretch, up to the girl, is added for wherever she stands.
 */
export const PATH_SHAPES = {
  cornerSweep: [[-0.12, 0.09], [0.26, 0.064], [0.1, 0.23], [0.36, 0.3]],
  zigzag: [[-0.1, 0.08], [0.82, 0.1], [0.18, 0.2], [0.8, 0.3]],
  bigLoop: [[-0.1, 0.12], [0.3, 0.08], [0.85, 0.15], [0.88, 0.38], [0.6, 0.46]],
  sideEntry: [[-0.1, 0.36], [0.16, 0.3], [0.3, 0.14], [0.55, 0.16], [0.62, 0.28]],
  spiral: [[-0.1, 0.08], [0.5, 0.075], [0.78, 0.18], [0.76, 0.4], [0.5, 0.53], [0.27, 0.42], [0.24, 0.22], [0.4, 0.17]],
  topDive: [[0.25, -0.08], [0.22, 0.14], [0.55, 0.12], [0.62, 0.24], [0.35, 0.26]],
};

// What makes a path fair, in field units.
const EDGE = 0.04; // once in, a dragon stays this far inside the plaza
const TOP_EDGE = 0.05;
const BOTTOM_EDGE = 0.6;
const WELL_IN = 0.06; // a dragon counts as in once it is this far inside
const BOOSTER_ZONE = { below: 0.47, left: 0.3, right: 0.7 }; // the booster buttons' corners
const GIRL_ROOM = 0.14; // how close the path may pass the girl before its final approach
const FINAL_APPROACH = 0.16; // path length at the end allowed near her
const CHECK_STEP = 0.01;

/** The plaza for a level: { girl: { x, y }, ground, showTrack, paths: [[x, y], ...] per dragon }. */
export function createPlaza(level) {
  const random = createRandom(levelSeed(level) + 1);
  if (level === 1) return firstPlaza();
  const spot = shuffle(Object.keys(GIRL_SPOTS), random)[0];
  const [x, y] = GIRL_SPOTS[spot];
  const sides = dragonCount(level, random) === 2 ? ['left', 'right'] : [random() < 0.5 ? 'left' : 'right'];
  return {
    girl: { x, y },
    ground: random() < PLAZA.grassChance ? 'grass' : 'sand',
    showTrack: random() < PLAZA.trackChance,
    paths: sides.map((side) => pickPath(GIRL_SPOTS[spot], side, random)),
  };
}

/** The guided first level keeps the plaza players first met: sand, the girl at the bottom, one dragon. */
function firstPlaza() {
  const [x, y] = GIRL_SPOTS.bottom;
  return { girl: { x, y }, ground: 'sand', showTrack: true, paths: [pathToGirl('cornerSweep', GIRL_SPOTS.bottom, 'left')] };
}

/** One dragon until PLAZA.twoDragonsFrom, which always has two; then bosses two, breathers one, others either. */
export function dragonCount(level, random) {
  if (level < PLAZA.twoDragonsFrom) return 1;
  if (level === PLAZA.twoDragonsFrom || levelKind(level) === 'boss') return 2;
  if (levelKind(level) === 'breather') return 1;
  return random() < PLAZA.twoDragonChance ? 2 : 1;
}

function pickPath(girl, side, random) {
  for (const shape of shuffle(Object.keys(PATH_SHAPES), random)) {
    const points = pathToGirl(shape, girl, side);
    if (isFairPath(points, girl)) return points;
  }
  throw new Error('No fair path for this girl spot'); // never happens: a test checks every spot and side has one
}

/** A shape's smoothed points from off-screen to just short of the girl, entering from `side`. */
export function pathToGirl(shape, [girlX, girlY], side) {
  const waypoints = side === 'left' ? PATH_SHAPES[shape] : PATH_SHAPES[shape].map(([x, y]) => [FIELD.width - x, y]);
  const [lastX, lastY] = waypoints.at(-1);
  const length = Math.hypot(lastX - girlX, lastY - girlY);
  const stop = PLAZA.stopDistance / length;
  return smoothPoints([...waypoints, [girlX + (lastX - girlX) * stop, girlY + (lastY - girlY) * stop]]);
}

/**
 * True when a path starts off-screen, is long enough to show plenty of the dragon at once
 * (so cannons find their colours), stays inside the plaza, clear of the booster buttons,
 * and away from the girl until its final approach.
 */
export function isFairPath(points, [girlX, girlY]) {
  const path = buildPath(points);
  const [startX, startY] = points[0];
  if (isInside(startX, startY, 0) || path.total < PLAZA.minPathLength) return false;
  let hasEntered = false;
  for (let distance = CHECK_STEP; distance <= path.total; distance += CHECK_STEP) {
    const { x, y } = pointAlongPath(path, distance);
    if (!hasEntered) {
      hasEntered = isInside(x, y, WELL_IN);
      continue;
    }
    const isInBoosterZone = y > BOOSTER_ZONE.below && (x < BOOSTER_ZONE.left || x > BOOSTER_ZONE.right);
    const isNearGirl = Math.hypot(x - girlX, y - girlY) < GIRL_ROOM && distance < path.total - FINAL_APPROACH;
    const isOutside = x < EDGE || x > FIELD.width - EDGE || y < TOP_EDGE || y > BOTTOM_EDGE;
    if (isInBoosterZone || isNearGirl || isOutside) return false;
  }
  return hasEntered;
}

function isInside(x, y, margin) {
  return x >= margin && x <= FIELD.width - margin && y >= margin && y <= BOTTOM_EDGE;
}
