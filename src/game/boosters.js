// Boosters: extra slot, shuffle, freeze and clear a colour. An owned booster is used
// first; otherwise it costs coins. Nothing is spent unless it actually does something.

import { BOOSTERS, COLORS } from './config.js';
import { allCrates, createGrid, isClearable, removeCratesWhere, withoutEmptyTunnels } from './board.js';
import { isOnScreen, removeSegment, segmentDistance, segmentPosition } from './dragon.js';
import { emit } from './events.js';
import { noteActivity } from './hints.js';
import { placeCrates } from './pile.js';
import { shuffle } from './util.js';

const EFFECTS = { extraSlot: addExtraSlot, shuffle: shuffleBoard, freeze: freezeDragons, clearColor };

export const BOOSTER_NAMES = { extraSlot: '+1 slot', shuffle: 'Shuffle', freeze: 'Freeze', clearColor: 'Clear a colour' };

export const BOOSTER_KINDS = Object.keys(BOOSTERS);

/** True when the booster would do something right now (ignoring its cost). */
export function isBoosterAvailable(game, kind) {
  if (kind === 'extraSlot') return game.slots.some((slot) => slot.kind === 'vip');
  if (kind === 'shuffle') return allCrates(game.grid).length > 1;
  if (kind === 'clearColor') return findColorToClear(game) !== null;
  return true;
}

/** Returns true when the booster was used and paid for. `random` is used by shuffle. */
export function useBooster(game, kind, random = Math.random) {
  if (game.status !== 'playing') return false;
  noteActivity(game);
  const { cost } = BOOSTERS[kind];
  const isOwned = game.boosterStock[kind] > 0;
  if (!isOwned && game.coins < cost) {
    emit(game, 'denied');
    emit(game, 'toast', { text: `${BOOSTER_NAMES[kind]} needs ${cost} coins` });
    return false;
  }
  const result = EFFECTS[kind](game, random);
  emit(game, 'toast', { text: result.message });
  if (!result.isDone) return false;
  if (isOwned) game.boosterStock[kind] -= 1;
  else game.coins -= cost;
  emit(game, 'booster', { kind });
  return true;
}

function addExtraSlot(game) {
  const vipSlot = game.slots.find((slot) => slot.kind === 'vip');
  if (!vipSlot) return { isDone: false, message: 'Extra slot already open' };
  vipSlot.kind = 'temporary';
  return { isDone: true, message: 'Extra slot for this level' };
}

function shuffleBoard(game, random) {
  const contents = crateContents(game.grid);
  if (contents.length < 2) return { isDone: false, message: 'Nothing to shuffle' };
  // A packed board may not fit in a new layout: then the crates stay put and swap colours and shots.
  if (!rebuildBoard(game, contents, random)) swapContents(allCrates(game.grid), random);
  return { isDone: true, message: 'Crates shuffled' };
}

/** Deals the crates' colours and shots out again among the same crates. */
function swapContents(crates, random) {
  const contents = shuffle(crates.map(({ color, shots, isHidden }) => ({ color, shots, isHidden })), random);
  crates.forEach((crate, i) => Object.assign(crate, contents[i]));
}

/** Each crate's colour and shots, so a rebuilt board keeps what it holds. */
function crateContents(grid) {
  return allCrates(grid).map(({ color, shots, isHidden }) => ({ color, shots, isHidden }));
}

/** Places crates with these contents on a fresh grid, round the tunnels, built the same always-clearable way as a level. */
function rebuildBoard(game, contents, random) {
  for (let attempt = 0; attempt < BOOSTERS.shuffle.attempts; attempt++) {
    const grid = createGrid();
    const crates = placeCrates(grid, contents.length, game.pileSettings, random, game.tunnels);
    if (crates.length < contents.length || !isClearable(grid, game.tunnels)) continue;
    shuffle([...contents], random).forEach((content, i) => {
      Object.assign(crates[i], content);
    });
    game.grid = grid;
    return true;
  }
  return false;
}

/** Crates on the board and still waiting in tunnels. */
function everyCrate(game) {
  return [...allCrates(game.grid), ...game.tunnels.flatMap((tunnel) => tunnel.crates)];
}

function freezeDragons(game) {
  game.freezeTimer = BOOSTERS.freeze.duration;
  return { isDone: true, message: 'Dragons frozen' };
}

/**
 * Removes every crate of the most urgent colour on the board, plus the segments those
 * crates would have shot (closest to the girl first), so shots still equal segments.
 */
function clearColor(game, random) {
  const color = findColorToClear(game);
  if (color === null) return { isDone: false, message: 'No colour to clear' };

  const isColor = (crate) => crate.color === color;
  const removedShots = everyCrate(game).reduce((sum, crate) => sum + (isColor(crate) ? crate.shots : 0), 0);
  removeCratesWhere(game.grid, isColor);
  for (const tunnel of game.tunnels) tunnel.crates = tunnel.crates.filter((crate) => !isColor(crate));
  game.tunnels = withoutEmptyTunnels(game.tunnels);
  removeSegments(game, color, removedShots);
  // Crates above the removed ones drop down a layer, which can block a path.
  if (!isClearable(game.grid, game.tunnels)) rebuildBoard(game, crateContents(game.grid), random);

  const label = COLORS[color].label;
  return { isDone: true, message: `${label[0].toUpperCase()}${label.slice(1)} crates cleared` };
}

/** The colour of the untargeted segment closest to the girl that still has crates on the board. */
function findColorToClear(game) {
  const boardColors = new Set(everyCrate(game).map((crate) => crate.color));
  let best = null;
  for (const dragon of game.dragons) {
    const index = dragon.segments.findIndex((segment) => !segment.targeted && boardColors.has(segment.color));
    if (index < 0) continue;
    const distance = segmentDistance(dragon, index);
    if (!best || distance > best.distance) best = { color: dragon.segments[index].color, distance };
  }
  return best ? best.color : null;
}

function removeSegments(game, color, count) {
  const matches = game.dragons
    .flatMap((dragon) => dragon.segments.map((segment, index) => ({ dragon, segment, index })))
    .filter(({ segment }) => segment.color === color && !segment.targeted)
    .sort((a, b) => segmentDistance(b.dragon, b.index) - segmentDistance(a.dragon, a.index))
    .slice(0, count);

  for (const { dragon, index } of matches) {
    const position = segmentPosition(dragon, index);
    if (isOnScreen(position)) emit(game, 'burst', { ...position, color });
  }
  for (const { dragon, segment } of matches) removeSegment(dragon, dragon.segments.indexOf(segment));
  game.destroyedSegments += matches.length;
}
