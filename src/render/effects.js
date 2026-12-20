// Visual-only effects driven by game events: particle bursts, rings when a crate launches,
// shows its colour (mystery crates), lands or a shot hits, cannon aim, muzzle smoke and sparks, coins flying up to the counter, crate shakes, the outline on
// whatever blocks a tapped crate, crates sliding out of tunnels, and the hit flash. Nothing here affects the rules.

import { COLORS } from '../game/config.js';
import { hitCry } from '../game/speech.js';

const SHAKE_TIME = 0.35;
const FLASH_TIME = 0.6;
const BLOCKER_TIME = 0.9; // how long the outline on a blocking crate lasts
const RING_TIME = 0.35;
const COIN_FLIGHT_TIME = 0.6;
const COIN_PULSE_TIME = 0.25; // the coin counter swells as each coin lands
const GRAVITY = 0.5; // world units per second squared
const HIT_COLOR = '#ff8a3d';
const SMOKE_TIME = 0.9; // seconds a puff of muzzle smoke lasts
const SMOKE_COLORS = ['#f4f1ea', '#d9d4cc', '#bdb6ad'];
const SPARK_COLOR = '#ffb02e';
const MUZZLE_REACH = 0.055; // world units from a slot's centre to its muzzle
const AIM_SPEED = 18; // how quickly a barrel swings round to a new target
const STRAIGHT_UP = -Math.PI / 2;
const SPEECH_TIME = 2.4; // seconds a cry stays in the princess's speech bubble
const SLIDE_TIME = 0.22; // seconds a crate takes to slide out of its tunnel

export function createEffects() {
  return {
    particles: [],
    smoke: [], // { x, y, vx, vy, size, color } in world units; life 1 -> 0
    aims: new Map(), // slot index -> { angle, target } where its barrel points
    rings: [], // { x, y } in world units, or { crate } on the board; life 1 -> 0
    coins: [], // { x, y } where the coin set off; progress 0 -> 1 towards the counter
    shakes: new Map(),
    blockers: new Map(),
    blockedPath: null, // { crate, path, amount } after a blocked tap; amount 1 -> 0
    slides: new Map(), // crate -> { from, amount } while it slides out of a tunnel; amount 1 -> 0
    coinPulse: 0,
    flash: 0,
    speech: null, // { text, time } in her bubble, time counting down in seconds
  };
}

export function applyEvent(effects, event) {
  const { type } = event;
  if (type === 'burst') spawnBurst(effects, event.x, event.y, COLORS[event.color].fill, 10);
  if (type === 'shake') effects.shakes.set(event.crate, 1);
  if (type === 'shake') showBlock(effects, event);
  if (type === 'crate-launched' || type === 'crate-revealed') effects.rings.push({ crate: event.crate, color: COLORS[event.crate.color].fill, life: 1 });
  if (type === 'shot') fireCannon(effects, event);
  if (type === 'cannon-ready') effects.aims.delete(event.slotIndex);
  if (type === 'cannon-ready') effects.rings.push({ x: event.x, y: event.y, color: COLORS[event.color].fill, life: 1 });
  if (type === 'segment-hit') {
    effects.rings.push({ x: event.x, y: event.y, color: '#ffffff', life: 1 });
    effects.coins.push({ x: event.x, y: event.y, progress: 0 });
  }
  if (type === 'tunnel-push') effects.slides.set(event.crate, { from: event.from, amount: 1 });
  if (type === 'say') effects.speech = { text: event.text, time: SPEECH_TIME };
  if (type === 'girl-hit') {
    effects.speech = { text: hitCry(event.hearts, event.level), time: SPEECH_TIME };
    effects.flash = 1;
    spawnBurst(effects, event.x, event.y, HIT_COLOR, 16);
  }
}

/** True while anything is still fading or moving, so the frame loop must keep drawing. */
export function hasActiveEffects(effects) {
  const { particles, smoke, rings, coins, shakes, blockers, slides, coinPulse, flash } = effects;
  const lists = particles.length + smoke.length + rings.length + coins.length + shakes.size + blockers.size + slides.size;
  const isTurning = [...effects.aims.values()].some((aim) => Math.abs(aim.target - aim.angle) > 0.01);
  if (isTurning || effects.speech || effects.blockedPath) return true;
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
  updateSmoke(effects, dt);
  for (const aim of effects.aims.values()) aim.angle += (aim.target - aim.angle) * Math.min(1, dt * AIM_SPEED);

  for (const ring of effects.rings) ring.life -= dt / RING_TIME;
  effects.rings = effects.rings.filter((ring) => ring.life > 0);

  for (const coin of effects.coins) coin.progress += dt / COIN_FLIGHT_TIME;
  if (effects.coins.some((coin) => coin.progress >= 1)) effects.coinPulse = 1;
  effects.coins = effects.coins.filter((coin) => coin.progress < 1);

  fadeAll(effects.shakes, dt / SHAKE_TIME);
  fadeAll(effects.blockers, dt / BLOCKER_TIME);
  if (effects.blockedPath) effects.blockedPath.amount -= dt / BLOCKER_TIME;
  if (effects.blockedPath?.amount <= 0) effects.blockedPath = null;
  for (const [crate, slide] of effects.slides) {
    slide.amount -= dt / SLIDE_TIME;
    if (slide.amount <= 0) effects.slides.delete(crate);
  }
  effects.coinPulse = Math.max(0, effects.coinPulse - dt / COIN_PULSE_TIME);
  effects.flash = Math.max(0, effects.flash - dt / FLASH_TIME);
  if (effects.speech) effects.speech.time -= dt;
  if (effects.speech?.time <= 0) effects.speech = null;
}

/** After a blocked tap: outline whatever stops the crate, and show the way it would have gone. */
function showBlock(effects, { crate, path, blockers = [] }) {
  for (const blocker of blockers) effects.blockers.set(blocker, 1);
  effects.blockedPath = blockers.length > 0 ? { crate, path, amount: 1 } : null;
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

/** A shot swings the barrel to its target and puffs smoke and sparks out of the muzzle. */
function fireCannon(effects, { slotIndex, x, y, aimX, aimY }) {
  const target = Math.atan2(aimY - y, aimX - x);
  const aim = effects.aims.get(slotIndex) ?? { angle: STRAIGHT_UP, target };
  aim.angle = target; // snap on the shot itself, so the shot leaves along the barrel
  aim.target = target;
  effects.aims.set(slotIndex, aim);
  const muzzleX = x + Math.cos(target) * MUZZLE_REACH;
  const muzzleY = y + Math.sin(target) * MUZZLE_REACH;
  for (let i = 0; i < 6; i++) {
    const spread = target + (Math.random() - 0.5) * 1.4;
    const speed = 0.04 + Math.random() * 0.08;
    effects.smoke.push({
      x: muzzleX,
      y: muzzleY,
      vx: Math.cos(spread) * speed,
      vy: Math.sin(spread) * speed - 0.03,
      size: 0.008 + Math.random() * 0.007,
      color: SMOKE_COLORS[i % SMOKE_COLORS.length],
      life: 1,
    });
  }
  for (let i = 0; i < 5; i++) {
    const spread = target + (Math.random() - 0.5) * 0.9;
    const speed = 0.25 + Math.random() * 0.3;
    const life = 0.15 + Math.random() * 0.15;
    effects.particles.push({ x: muzzleX, y: muzzleY, vx: Math.cos(spread) * speed, vy: Math.sin(spread) * speed, life, size: 0.004, color: SPARK_COLOR });
  }
}

/** Smoke slows, drifts upward and fades. */
function updateSmoke(effects, dt) {
  for (const puff of effects.smoke) {
    puff.x += puff.vx * dt;
    puff.y += puff.vy * dt;
    puff.vx *= 1 - Math.min(1, dt * 3);
    puff.vy = puff.vy * (1 - Math.min(1, dt * 3)) - 0.02 * dt;
    puff.life -= dt / SMOKE_TIME;
  }
  effects.smoke = effects.smoke.filter((puff) => puff.life > 0);
}
