// Visual-only effects driven by game events: particle bursts, rings when a crate launches,
// lands or a shot hits, coins flying up to the counter, crate shakes, the outline on
// whatever blocks a tapped crate, and the hit flash. Nothing here affects the rules.

import { COLORS } from '../game/config.js';

const SHAKE_TIME = 0.35;
const FLASH_TIME = 0.6;
const BLOCKER_TIME = 0.9; // how long the outline on a blocking crate lasts
const RING_TIME = 0.35;
const COIN_FLIGHT_TIME = 0.6;
const COIN_PULSE_TIME = 0.25; // the coin counter swells as each coin lands
const GRAVITY = 0.5; // world units per second squared
const HIT_COLOR = '#ff8a3d';

export function createEffects() {
  return {
    particles: [],
    rings: [], // { x, y } in world units, or { crate } on the board; life 1 -> 0
    coins: [], // { x, y } where the coin set off; progress 0 -> 1 towards the counter
    shakes: new Map(),
    blockers: new Map(),
    coinPulse: 0,
    flash: 0,
  };
}

export function applyEvent(effects, event) {
  const { type } = event;
  if (type === 'burst') spawnBurst(effects, event.x, event.y, COLORS[event.color].fill, 10);
  if (type === 'shake') effects.shakes.set(event.crate, 1);
  if (type === 'shake' && event.blocker) effects.blockers.set(event.blocker, 1);
  if (type === 'crate-launched') effects.rings.push({ crate: event.crate, color: COLORS[event.crate.color].fill, life: 1 });
  if (type === 'cannon-ready') effects.rings.push({ x: event.x, y: event.y, color: COLORS[event.color].fill, life: 1 });
  if (type === 'segment-hit') {
    effects.rings.push({ x: event.x, y: event.y, color: '#ffffff', life: 1 });
    effects.coins.push({ x: event.x, y: event.y, progress: 0 });
  }
  if (type === 'girl-hit') {
    effects.flash = 1;
    spawnBurst(effects, event.x, event.y, HIT_COLOR, 16);
  }
}

/** True while anything is still fading or moving, so the frame loop must keep drawing. */
export function hasActiveEffects(effects) {
  const { particles, rings, coins, shakes, blockers, coinPulse, flash } = effects;
  const lists = particles.length + rings.length + coins.length + shakes.size + blockers.size;
  return lists > 0 || coinPulse > 0 || flash > 0;
}

export function updateEffects(effects, dt) {
  for (const particle of effects.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += GRAVITY * dt;
    particle.life -= dt;
  }
  effects.particles = effects.particles.filter((particle) => particle.life > 0);

  for (const ring of effects.rings) ring.life -= dt / RING_TIME;
  effects.rings = effects.rings.filter((ring) => ring.life > 0);

  for (const coin of effects.coins) coin.progress += dt / COIN_FLIGHT_TIME;
  if (effects.coins.some((coin) => coin.progress >= 1)) effects.coinPulse = 1;
  effects.coins = effects.coins.filter((coin) => coin.progress < 1);

  fadeAll(effects.shakes, dt / SHAKE_TIME);
  fadeAll(effects.blockers, dt / BLOCKER_TIME);
  effects.coinPulse = Math.max(0, effects.coinPulse - dt / COIN_PULSE_TIME);
  effects.flash = Math.max(0, effects.flash - dt / FLASH_TIME);
}

/** Counts each amount in the map down by step, dropping it at zero. */
function fadeAll(amounts, step) {
  for (const [key, amount] of amounts) {
    if (amount - step <= 0) amounts.delete(key);
    else amounts.set(key, amount - step);
  }
}

/** Particles are in world units, like the game, so they survive a resize. */
function spawnBurst(effects, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 0.1 + Math.random() * 0.3;
    effects.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.5 + Math.random() * 0.3,
      size: 0.005 + Math.random() * 0.007,
      color,
    });
  }
}
