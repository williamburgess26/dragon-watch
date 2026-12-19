// Cannons choosing targets, firing, and shots hitting dragon segments.

import { CRATE_SHOTS, RULES, SLOTS } from './config.js';
import { isOnScreen, removeSegment, segmentDistance, segmentPosition } from './dragon.js';
import { emit } from './events.js';
import { lerp } from './util.js';

export function slotPosition(index) {
  return { x: (index + 0.5) / SLOTS.kinds.length, y: SLOTS.centerY };
}

/** A cannon with `shots` shots, whose crate is still on its way: it is ready after `arrivalTime` seconds. */
export function createCannon(color, arrivalTime = 0, shots = CRATE_SHOTS.plain) {
  return {
    color,
    shots,
    shotsLeft: shots,
    arrivalTimer: arrivalTime,
    cooldown: 0,
    recoil: 0,
    emptyTimer: 0,
    jamTimer: 0, // seconds left jammed (random event); tapping the slot clears it
    isWaiting: false, // loaded, but its colour isn't on screen to shoot at
  };
}

export function updateCannons(game, dt) {
  game.slots.forEach((slot, index) => {
    const cannon = slot.cannon;
    if (!cannon) return;
    if (cannon.arrivalTimer > 0) {
      cannon.arrivalTimer -= dt;
      if (cannon.arrivalTimer <= 0) emit(game, 'cannon-ready', { ...slotPosition(index), slotIndex: index, color: cannon.color });
      return;
    }

    cannon.recoil = Math.max(0, cannon.recoil - dt);
    if (cannon.jamTimer > 0) {
      cannon.jamTimer = Math.max(0, cannon.jamTimer - dt);
      return;
    }
    cannon.cooldown -= dt;
    if (cannon.shotsLeft > 0 && cannon.cooldown <= 0) cannon.isWaiting = !fire(game, cannon, index);

    const hasShotInFlight = game.shots.some((shot) => shot.cannon === cannon);
    if (cannon.shotsLeft === 0 && !hasShotInFlight) {
      cannon.emptyTimer += dt;
      if (cannon.emptyTimer >= RULES.emptyCannonDelay) {
        slot.cannon = null;
        emit(game, 'burst', { ...slotPosition(index), color: cannon.color });
      }
    }
  });
}

/** Returns false when there's nothing to shoot: the colour isn't on screen, so the cannon waits. */
function fire(game, cannon, slotIndex) {
  const target = findTarget(game, cannon.color);
  if (!target) return false;

  target.segment.targeted = true;
  cannon.shotsLeft -= 1;
  cannon.cooldown = RULES.fireInterval;
  cannon.recoil = RULES.recoilTime;
  const aimAt = segmentPosition(target.dragon, target.dragon.segments.indexOf(target.segment));
  emit(game, 'shot', { slotIndex, ...slotPosition(slotIndex), aimX: aimAt.x, aimY: aimAt.y });

  const from = slotPosition(slotIndex);
  game.shots.push({
    cannon,
    color: cannon.color,
    dragon: target.dragon,
    segment: target.segment,
    from,
    x: from.x,
    y: from.y,
    progress: 0,
  });
  return true;
}

/** The on-screen, not-yet-targeted segment of this colour that is closest to the girl. */
function findTarget(game, color) {
  let best = null;
  for (const dragon of game.dragons) {
    if (dragon.iceTimer > 0) continue; // iced segments can't be hit until the dragon thaws
    // Lower index = further along the path, so the first match is this dragon's best.
    const index = dragon.segments.findIndex((s) => s.color === color && !s.targeted);
    if (index < 0 || !isOnScreen(segmentPosition(dragon, index))) continue;
    const distance = segmentDistance(dragon, index);
    if (!best || distance > best.distance) best = { dragon, segment: dragon.segments[index], distance };
  }
  return best;
}

export function updateShots(game, dt) {
  for (const shot of game.shots) {
    shot.progress += dt / RULES.shotTravelTime;
    const index = shot.dragon.segments.indexOf(shot.segment);
    if (index < 0) {
      shot.done = true;
      continue;
    }
    const target = segmentPosition(shot.dragon, index);
    const t = Math.min(1, shot.progress);
    shot.x = lerp(shot.from.x, target.x, t);
    shot.y = lerp(shot.from.y, target.y, t);
    if (shot.progress >= 1) {
      destroySegment(game, shot.dragon, index, target);
      shot.done = true;
    }
  }
  game.shots = game.shots.filter((shot) => !shot.done);
}

function destroySegment(game, dragon, index, position) {
  const segment = removeSegment(dragon, index); // the head end is pulled back to close the gap
  game.destroyedSegments += 1;
  game.coins += RULES.coinsPerSegment;
  game.coinsEarned += RULES.coinsPerSegment;
  emit(game, 'burst', { x: position.x, y: position.y, color: segment.color });
  emit(game, 'segment-hit', { x: position.x, y: position.y, color: segment.color });
}
