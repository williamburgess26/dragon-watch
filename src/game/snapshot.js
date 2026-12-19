// A level in progress as plain save data, so closing the app mid-level can be resumed.
// Only what matters to the rules is kept: shots still in flight are handed back to their
// cannons, crates still flying up land in their slots, and the hint is dropped.

import { GRID, SLOTS } from './config.js';
import { buildPath } from './path.js';

/** Plain data for JSON, or null when the level isn't running or nothing has been played yet. */
export function snapshotGame(game) {
  const hasBegun = game.destroyedSegments > 0 || game.slots.some((slot) => slot.cannon);
  if (game.status !== 'playing' || !hasBegun) return null;
  const { shots, flyingCrates, events, hintCrate, dragons, ...rest } = game;
  const data = JSON.parse(JSON.stringify({ ...rest, dragons: dragons.map(({ path, ...dragon }) => dragon) }));
  // Each shot in flight already took a shot from its cannon and claimed a segment: undo both.
  for (const shot of shots) {
    const slotIndex = game.slots.findIndex((slot) => slot.cannon === shot.cannon);
    if (slotIndex >= 0) data.slots[slotIndex].cannon.shotsLeft += 1;
  }
  for (const dragon of data.dragons) for (const segment of dragon.segments) segment.targeted = false;
  for (const slot of data.slots) if (slot.cannon) slot.cannon.arrivalTimer = Math.min(0, slot.cannon.arrivalTimer);
  data.idleTimer = 0;
  return data;
}

/** A running game from snapshot data, or null if the data isn't a usable level. */
export function restoreGame(data) {
  if (!isUsableSnapshot(data)) return null;
  return {
    ...data,
    dragons: data.dragons.map((dragon, index) => ({ ...dragon, path: buildPath(data.plaza.paths[index]) })),
    tunnels: data.tunnels ?? [], // saves from before tunnels have none
    shots: [],
    flyingCrates: [],
    events: [],
    hintCrate: null,
  };
}

function isUsableSnapshot(data) {
  return (
    data?.status === 'playing' &&
    Number.isInteger(data.level) &&
    data.level >= 1 &&
    data.hearts > 0 &&
    Array.isArray(data.dragons) &&
    Array.isArray(data.plaza?.paths) &&
    data.dragons.length === data.plaza.paths.length &&
    data.plaza.paths.every((points) => Array.isArray(points) && points.length >= 2) &&
    Number.isFinite(data.plaza.girl?.x) &&
    Number.isFinite(data.plaza.girl?.y) &&
    data.dragons.every((dragon) => Array.isArray(dragon?.segments) && Number.isFinite(dragon.head)) &&
    Array.isArray(data.slots) &&
    data.slots.length === SLOTS.kinds.length &&
    Array.isArray(data.grid) &&
    data.grid.length === GRID.rows &&
    data.grid.flat(2).every((crate) => Number.isInteger(crate?.shots) && crate.shots >= 1) &&
    (data.tunnels === undefined || (Array.isArray(data.tunnels) && data.tunnels.every((tunnel) => Array.isArray(tunnel?.crates))))
  );
}
