import test from 'node:test';
import assert from 'node:assert/strict';
import { DIFFICULTY, levelKind, levelSettings } from '../src/game/config.js';
import { playLevel } from './playtest-bot.js';

test('a simple player that follows the hints wins every level from 1 to 30', () => {
  const lost = [];
  for (let level = 1; level <= 30; level++) {
    if (playLevel(level).status !== 'won') lost.push(level);
  }
  assert.deepEqual(lost, [], 'levels the bot lost');
});

test('difficulty levels off: speed and crates stop rising', () => {
  const late = levelSettings(41);
  const later = levelSettings(97);
  assert.equal(late.dragonSpeed, DIFFICULTY.maxSpeed);
  assert.equal(late.crateCount, DIFFICULTY.maxCrates);
  assert.deepEqual(later, late, 'two late normal levels play alike');
});

test('every 10th level is a boss and the 5th of each ten a breather', () => {
  assert.deepEqual(
    [5, 9, 10, 15, 20, 21].map(levelKind),
    ['breather', 'normal', 'boss', 'breather', 'boss', 'normal'],
  );
});

test('a boss is faster with more crates, a breather slower with fewer', () => {
  for (const boss of [10, 20, 30]) {
    const before = levelSettings(boss - 1);
    const settings = levelSettings(boss);
    assert.ok(settings.dragonSpeed > before.dragonSpeed, `level ${boss} speed`);
    assert.ok(settings.crateCount > before.crateCount, `level ${boss} crates`);
  }
  for (const breather of [5, 15, 25]) {
    const before = levelSettings(breather - 1);
    const settings = levelSettings(breather);
    assert.ok(settings.dragonSpeed < before.dragonSpeed, `level ${breather} speed`);
    assert.ok(settings.crateCount < before.crateCount, `level ${breather} crates`);
  }
});
