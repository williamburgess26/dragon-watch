// The game's rules: state, player actions and the update loop.
// Plain data in, plain data out: no DOM, no canvas, no timers. The UI calls the
// actions and `update`, then reads `game.events` (see events.js).

import { DRAGON, HINTS, PLAZA, RULES, SLOTS, STARS, levelSeed } from './config.js';
import { canLeave, describeBlock, pushFromTunnels, removeTopCrate, topCrate, withoutEmptyTunnels } from './board.js';
import { useBooster } from './boosters.js';
import { createCannon, updateCannons, updateShots } from './combat.js';
import { crateRoute, routeTime } from './crate-route.js';
import { closeGaps, createDragon, dangerAmount, hasReachedGirl, headPosition, isDefeated } from './dragon.js';
import { emit } from './events.js';
import { noteActivity, updateHint } from './hints.js';
import { createLevel } from './level.js';
import { revealFreeCrates } from './mystery.js';
import { createPlaza } from './plaza.js';
import { emptyBoosterStock } from './meta.js';
import { firstEventDelay, unjamCannon, updateRandomEvents } from './random-events.js';
import { createRandom } from './util.js';

/**
 * Options: `random` builds the board (by default the level's fixed seed, so a level
 * always looks the same), `boosterStock` is the boosters the player owns, and
 * `hintDelay` is how long the player can stay idle before a crate is pointed out.
 */
export function createGame(levelNumber, coins, options = {}) {
  const { random = createRandom(levelSeed(levelNumber)), boosterStock = emptyBoosterStock() } = options;
  const { hintDelay = HINTS.idleDelay } = options;
  const plaza = createPlaza(levelNumber);
  const level = createLevel(levelNumber, random, plaza.paths.length);
  return {
    level: levelNumber,
    status: 'playing', // 'playing' | 'won' | 'lost'
    hearts: RULES.startingHearts,
    coins,
    boosterStock: { ...boosterStock }, // owned boosters, used before paying coins
    coinsEarned: 0, // from hits and the win bonus, shown on the level-complete screen
    stars: 0, // set on a win
    dragonSpeed: level.settings.dragonSpeed * (plaza.paths.length > 1 ? PLAZA.twoDragonSpeed : 1),
    grid: level.grid,
    tunnels: withoutEmptyTunnels(level.tunnels),
    pileSettings: level.settings, // kept so the shuffle booster can rebuild the pile the same way
    freezeTimer: 0, // seconds the dragons stay frozen (freeze booster)
    nextEventIn: firstEventDelay(levelNumber), // seconds to the next random event, or null for none
    plaza, // where the girl stands, the ground, and each dragon's path (plain data, for saving)
    dragons: level.dragonColors.map((colors, i) => createDragon(plaza.paths[i], colors, i)),
    slots: SLOTS.kinds.map((kind) => ({ kind, cannon: null })),
    flyingCrates: [],
    shots: [],
    totalSegments: level.crates.reduce((sum, crate) => sum + crate.shots, 0),
    destroyedSegments: 0,
    winTimer: 0,
    continuesUsed: 0,
    idleTimer: 0, // seconds since the player's last move
    hintDelay,
    hintCrate: null, // the crate being pointed out, if any
    events: [],
  };
}

export function progress(game) {
  return game.totalSegments ? game.destroyedSegments / game.totalSegments : 0;
}

export function starsForHeartsLeft(hearts) {
  return STARS.byHeartsLeft[hearts] ?? 0;
}

/* ---------- player actions ---------- */

/** Taps the top crate of a cell. Returns 'none' | 'blocked' | 'no-slot' | 'launched'. */
export function tapCrate(game, col, row) {
  const crate = topCrate(game.grid, col, row);
  if (!crate || game.status !== 'playing') return 'none';
  noteActivity(game);

  if (!canLeave(game.grid, crate, game.tunnels)) {
    emit(game, 'shake', { crate, ...describeBlock(game.grid, crate, game.tunnels) });
    return 'blocked';
  }

  const slotIndex = game.slots.findIndex((slot) => isOpenSlot(slot) && !slot.cannon);
  if (slotIndex < 0) {
    emit(game, 'shake', { crate });
    emit(game, 'slots-full');
    emit(game, 'toast', { text: 'Need more cannon slots' });
    return 'no-slot';
  }

  removeTopCrate(game.grid, crate);
  updateBoard(game); // the next crate fills the mouth at once, so nothing slips past it
  const route = crateRoute(crate, slotIndex);
  const time = routeTime(route);
  game.slots[slotIndex].cannon = createCannon(crate.color, time, crate.shots);
  game.flyingCrates.push({ crate, slotIndex, points: route.points, time, progress: 0 });
  emit(game, 'crate-launched', { slotIndex, crate });
  return 'launched';
}

/** Open sockets, plus the VIP socket while the extra-slot booster is active. */
export function isOpenSlot(slot) {
  return slot.kind === 'open' || slot.kind === 'temporary';
}

export function tapSlot(game, index) {
  const slot = game.slots[index];
  if (!slot) return;
  noteActivity(game);
  if (unjamCannon(game, index)) return;

  if (slot.kind === 'locked') {
    if (game.coins < RULES.unlockCost) {
      emit(game, 'denied');
      emit(game, 'toast', { text: `Unlocking a slot needs ${RULES.unlockCost} coins` });
      return;
    }
    game.coins -= RULES.unlockCost;
    slot.kind = 'open';
    emit(game, 'slot-unlocked', { slotIndex: index });
    emit(game, 'toast', { text: 'Slot unlocked for this level' });
  } else if (slot.kind === 'vip') {
    useBooster(game, 'extraSlot'); // the VIP socket is the slot the +1 slot booster opens
  }
}

/* ---------- simulation ---------- */

/** `random` drives random events; tests pass a seeded one. */
export function update(game, dt, random = Math.random) {
  if (game.status !== 'playing') return;
  updateDragons(game, dt);
  if (game.status !== 'playing') return;
  updateRandomEvents(game, dt, random);
  updateCannons(game, dt);
  updateShots(game, dt);
  updateFlyingCrates(game, dt);
  updateBoard(game);
  updateHint(game, dt);
  checkForWin(game, dt);
}

function updateDragons(game, dt) {
  const isFrozen = game.freezeTimer > 0;
  game.freezeTimer = Math.max(0, game.freezeTimer - dt);
  for (const dragon of game.dragons) {
    dragon.fireTimer = Math.max(0, dragon.fireTimer - dt);
    closeGaps(dragon, dt);
    if (isDefeated(dragon)) {
      dragon.head -= DRAGON.retreatSpeed * dt;
      dragon.opacity = Math.max(0, dragon.opacity - DRAGON.fadeSpeed * dt);
      continue;
    }
    if (isFrozen) continue;
    dragon.head += game.dragonSpeed * dt;
    if (hasReachedGirl(dragon)) attackGirl(game, dragon);
    warnWhenNear(game, dragon);
  }
}

/** Reports a dragon coming within the warning distance, once per approach. */
function warnWhenNear(game, dragon) {
  const isNear = dangerAmount(dragon) > 0;
  if (isNear && !dragon.isNear) emit(game, 'danger');
  dragon.isNear = isNear;
}

function attackGirl(game, dragon) {
  dragon.fireFrom = headPosition(dragon);
  dragon.fireTimer = DRAGON.fireDuration;
  dragon.head -= DRAGON.knockback;
  game.hearts -= 1;
  emit(game, 'girl-hit', { ...game.plaza.girl, hearts: game.hearts, level: game.level });
  if (game.hearts <= 0) {
    game.status = 'lost';
    emit(game, 'lost');
  }
}

/** Tunnels push out their next crate when their mouth is clear (an emptied one is gone), and freed mystery crates show. */
function updateBoard(game) {
  for (const { tunnel, crate } of pushFromTunnels(game.grid, game.tunnels)) {
    emit(game, 'tunnel-push', { crate, from: { col: tunnel.col, row: tunnel.row } });
  }
  game.tunnels = withoutEmptyTunnels(game.tunnels);
  revealFreeCrates(game);
}

function updateFlyingCrates(game, dt) {
  for (const flying of game.flyingCrates) flying.progress += dt / flying.time;
  game.flyingCrates = game.flyingCrates.filter((flying) => flying.progress < 1);
}

function checkForWin(game, dt) {
  if (game.destroyedSegments < game.totalSegments || game.shots.length > 0) return;
  game.winTimer += dt;
  if (game.winTimer >= RULES.winDelay) {
    game.status = 'won';
    game.coins += RULES.winBonus;
    game.coinsEarned += RULES.winBonus;
    game.stars = starsForHeartsLeft(game.hearts);
    emit(game, 'won', { stars: game.stars });
  }
}
