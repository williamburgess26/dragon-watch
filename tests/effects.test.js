import test from 'node:test';
import assert from 'node:assert/strict';
import { applyEvent, createEffects, hasActiveEffects, updateEffects } from '../src/render/effects.js';

test('with nothing happening there is nothing to animate', () => {
  assert.equal(hasActiveEffects(createEffects()), false);
});

test('a burst, a shake or a hit flash keeps the frame loop drawing until it fades', () => {
  for (const event of [
    { type: 'burst', x: 0.5, y: 0.5, color: 0 },
    { type: 'shake', crate: {} },
    { type: 'girl-hit', x: 0.5, y: 0.5 },
  ]) {
    const effects = createEffects();
    applyEvent(effects, event);
    assert.equal(hasActiveEffects(effects), true, event.type);
    for (let i = 0; i < 120; i++) updateEffects(effects, 1 / 60);
    assert.equal(hasActiveEffects(effects), false, `${event.type} fades within 2 seconds`);
  }
});

test('tapping a blocked crate outlines what blocks it, then the outline fades', () => {
  const blocker = {};
  const effects = createEffects();
  applyEvent(effects, { type: 'shake', crate: {}, blocker });
  assert.equal(effects.blockers.get(blocker), 1);
  for (let i = 0; i < 120; i++) updateEffects(effects, 1 / 60);
  assert.equal(effects.blockers.size, 0);
});
