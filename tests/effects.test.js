import test from 'node:test';
import assert from 'node:assert/strict';
import { applyEvent, createEffects, hasActiveEffects, updateEffects } from '../src/render/effects.js';
import { hitCry } from '../src/game/speech.js';

test('with nothing happening there is nothing to animate', () => {
  assert.equal(hasActiveEffects(createEffects()), false);
});

test('a burst, a shake or a hit flash keeps the frame loop drawing until it fades', () => {
  for (const event of [
    { type: 'burst', x: 0.5, y: 0.5, color: 0 },
    { type: 'shake', crate: {} },
    { type: 'girl-hit', x: 0.5, y: 0.5, hearts: 2, level: 4 },
    { type: 'crate-launched', slotIndex: 0, crate: { col: 1, row: 1, layer: 0, color: 2 } },
    { type: 'cannon-ready', x: 0.5, y: 0.7, color: 1 },
    { type: 'segment-hit', x: 0.5, y: 0.3, color: 0 },
    { type: 'shot', slotIndex: 2, x: 0.36, y: 0.8, aimX: 0.6, aimY: 0.3 },
  ]) {
    const effects = createEffects();
    applyEvent(effects, event);
    assert.equal(hasActiveEffects(effects), true, event.type);
    for (let i = 0; i < 180; i++) updateEffects(effects, 1 / 60);
    assert.equal(hasActiveEffects(effects), false, `${event.type} fades within 3 seconds`);
  }
});

test('tapping a blocked crate outlines what blocks it and shows its path, then both fade', () => {
  const blockers = [{}, {}];
  const path = [{ col: 2, row: 3 }];
  const effects = createEffects();
  applyEvent(effects, { type: 'shake', crate: {}, path, blockers });
  assert.equal(effects.blockers.size, 2, 'both crates of a corner squeeze');
  assert.equal(effects.blockedPath.path, path);
  for (let i = 0; i < 120; i++) updateEffects(effects, 1 / 60);
  assert.equal(effects.blockers.size, 0);
  assert.equal(effects.blockedPath, null);
});

test('a shake with nothing in the way (slots full) shows no path', () => {
  const effects = createEffects();
  applyEvent(effects, { type: 'shake', crate: {} });
  assert.equal(effects.blockedPath, null);
});

test('a hit sends a coin up to the counter, which swells when it lands', () => {
  const effects = createEffects();
  applyEvent(effects, { type: 'segment-hit', x: 0.5, y: 0.3, color: 0 });
  assert.equal(effects.coins.length, 1);
  let swelled = false;
  for (let i = 0; i < 60; i++) {
    updateEffects(effects, 1 / 60);
    swelled ||= effects.coinPulse > 0;
  }
  assert.equal(effects.coins.length, 0, 'the coin has landed');
  assert.ok(swelled, 'the counter swelled');
});

test('a shot turns its cannon to the target and puffs smoke from the muzzle, which drifts up', () => {
  const effects = createEffects();
  applyEvent(effects, { type: 'shot', slotIndex: 3, x: 0.5, y: 0.8, aimX: 0.9, aimY: 0.4 });
  assert.ok(Math.abs(effects.aims.get(3).angle - Math.atan2(-0.4, 0.4)) < 1e-9, 'points at the target');
  assert.ok(effects.smoke.length > 0);
  const startY = Math.min(...effects.smoke.map((puff) => puff.y));
  for (let i = 0; i < 30; i++) updateEffects(effects, 1 / 60);
  assert.ok(Math.min(...effects.smoke.map((puff) => puff.y)) < startY, 'smoke rises');
  applyEvent(effects, { type: 'cannon-ready', slotIndex: 3, x: 0.5, y: 0.8, color: 1 });
  assert.equal(effects.aims.has(3), false, 'a new cannon starts pointing straight up');
});

test('the princess cries out when hit, and her bubble clears after a moment', () => {
  const effects = createEffects();
  applyEvent(effects, { type: 'say', text: 'Help!' });
  assert.equal(effects.speech.text, 'Help!');
  applyEvent(effects, { type: 'girl-hit', x: 0.5, y: 0.5, hearts: 1, level: 3 });
  assert.equal(effects.speech.text, hitCry(1, 3));
  assert.notEqual(effects.speech.text, hitCry(2, 3), 'her last heart gets a more urgent cry');
  for (let i = 0; i < 180; i++) updateEffects(effects, 1 / 60);
  assert.equal(effects.speech, null);
});
