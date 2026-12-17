// Visual-only effects driven by game events: particle bursts, crate shakes, the hit flash.
// Nothing here affects the rules.

import { COLORS } from '../game/config.js';

const SHAKE_TIME = 0.35;
const FLASH_TIME = 0.6;
const GRAVITY = 0.5; // world units per second squared
const HIT_COLOR = '#ff8a3d';

export function createEffects() {
  return { particles: [], shakes: new Map(), flash: 0 };
}

export function applyEvent(effects, event) {
  if (event.type === 'burst') spawnBurst(effects, event.x, event.y, COLORS[event.color].fill, 10);
  if (event.type === 'shake') effects.shakes.set(event.crate, 1);
  if (event.type === 'girl-hit') {
    effects.flash = 1;
    spawnBurst(effects, event.x, event.y, HIT_COLOR, 16);
  }
}

/** True while anything is still fading or moving, so the frame loop must keep drawing. */
export function hasActiveEffects(effects) {
  return effects.particles.length > 0 || effects.shakes.size > 0 || effects.flash > 0;
}

export function updateEffects(effects, dt) {
  for (const particle of effects.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += GRAVITY * dt;
    particle.life -= dt;
  }
  effects.particles = effects.particles.filter((particle) => particle.life > 0);

  for (const [crate, amount] of effects.shakes) {
    const next = amount - dt / SHAKE_TIME;
    if (next <= 0) effects.shakes.delete(crate);
    else effects.shakes.set(crate, next);
  }

  effects.flash = Math.max(0, effects.flash - dt / FLASH_TIME);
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
