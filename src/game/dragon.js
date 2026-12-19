import { DANGER, DRAGON, DRAGON_PATHS, FIELD } from './config.js';
import { buildPath, pointAlongPath } from './path.js';

const PATHS = DRAGON_PATHS.map(buildPath);

/**
 * A dragon is a head moving along a path, followed by a chain of coloured segments.
 * `head` is the head's distance along the path. Segment 0 is right behind the head.
 * Each segment sits one spacing behind the one ahead, plus `gapAhead`: room left by
 * a destroyed segment that is still closing.
 */
export function createDragon(index, colors) {
  return {
    path: dragonPath(index),
    head: DRAGON.startDistances[index],
    segments: colors.map(createSegment),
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

export function createSegment(color) {
  return { color, targeted: false, gapAhead: 0 };
}

export function segmentDistance(dragon, index) {
  let distance = dragon.head;
  for (let i = 0; i <= index; i++) distance -= DRAGON.segmentSpacing + dragon.segments[i].gapAhead;
  return distance;
}

/** Every segment's distance along the path, head end first, worked out in one pass. */
export function segmentDistances(dragon) {
  let distance = dragon.head;
  return dragon.segments.map((segment) => (distance -= DRAGON.segmentSpacing + segment.gapAhead));
}

/**
 * Takes a segment out. The segments behind it stay where they are, so it leaves a gap,
 * which closes by pulling the head and every segment in front of the gap back (see closeGaps).
 */
export function removeSegment(dragon, index) {
  const [segment] = dragon.segments.splice(index, 1);
  const behind = dragon.segments[index];
  if (behind) behind.gapAhead += DRAGON.segmentSpacing + segment.gapAhead;
  return segment;
}

/** Closes gaps at DRAGON.pullBackSpeed: the head end moves back while the segments behind each gap stay put. */
export function closeGaps(dragon, dt) {
  const step = DRAGON.pullBackSpeed * dt;
  for (const segment of dragon.segments) {
    const closing = Math.min(segment.gapAhead, step);
    segment.gapAhead -= closing;
    dragon.head -= closing;
  }
}

/** True while a hit is still pulling the dragon back. */
export function isPullingBack(dragon) {
  return dragon.segments.some((segment) => segment.gapAhead > 0);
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
