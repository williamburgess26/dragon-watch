import { DANGER, DRAGON, DRAGON_PATHS, FIELD } from './config.js';
import { buildPath, pointAlongPath } from './path.js';

const PATHS = DRAGON_PATHS.map(buildPath);

/**
 * A dragon is a head moving along a path, followed by a chain of coloured segments.
 * `head` is the head's distance along the path. Segment 0 is right behind the head.
 */
export function createDragon(index, colors) {
  return {
    path: dragonPath(index),
    head: DRAGON.startDistances[index],
    segments: colors.map((color) => ({ color, targeted: false })),
    fireTimer: 0,
    iceTimer: 0, // seconds left frozen solid by an ice storm: no moving, no being shot
    isNear: false, // inside the warning distance of the girl
    fireFrom: null,
    opacity: 1,
  };
}

/** Dragon 0 comes from the left, dragon 1 from the right. */
export function dragonPath(index) {
  return PATHS[index];
}

export function headPosition(dragon) {
  return pointAlongPath(dragon.path, dragon.head);
}

export function segmentDistance(dragon, index) {
  return dragon.head - (index + 1) * DRAGON.segmentSpacing;
}

export function segmentPosition(dragon, index) {
  return pointAlongPath(dragon.path, segmentDistance(dragon, index));
}

/** Only segments inside the plaza can be shot at. */
export function isOnScreen({ x, y }) {
  const margin = DRAGON.segmentRadius * 0.5;
  return x > margin && x < FIELD.width - margin && y > margin && y < FIELD.height - margin;
}

/** Colours of the segments still off-screen, in the order they will come in. */
export function upcomingColors(dragon, count) {
  const upcoming = [];
  for (let i = 0; i < dragon.segments.length && upcoming.length < count; i++) {
    if (!isOnScreen(segmentPosition(dragon, i))) upcoming.push(dragon.segments[i].color);
  }
  return upcoming;
}

/** 0 while the dragon is far away, rising to 1 as its head reaches the girl. */
export function dangerAmount(dragon) {
  if (isDefeated(dragon)) return 0;
  const remaining = dragon.path.total - DRAGON.reachMargin - dragon.head;
  return Math.min(1, Math.max(0, 1 - remaining / DANGER.warningDistance));
}

export function hasReachedGirl(dragon) {
  return dragon.head >= dragon.path.total - DRAGON.reachMargin;
}

export function isDefeated(dragon) {
  return dragon.segments.length === 0;
}
