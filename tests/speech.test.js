import test from 'node:test';
import assert from 'node:assert/strict';
import { levelKind } from '../src/game/config.js';
import { hitCry, introLine, lossLine, startCry, winCry, winLine } from '../src/game/speech.js';

test('every level has an intro line, a start cry and win and loss lines', () => {
  for (let level = 1; level <= 60; level++) {
    for (const line of [introLine(level), startCry(level), winCry(level), winLine(level, true), winLine(level, false), lossLine(level)]) {
      assert.equal(typeof line, 'string', `level ${level}`);
      assert.ok(line.length > 0 && line.length <= 60, `level ${level}: ${line}`);
    }
  }
});

test('the same level always opens with the same line, and lines vary from level to level', () => {
  assert.equal(introLine(7), introLine(7));
  const lines = new Set(Array.from({ length: 20 }, (_, i) => introLine(i + 1)));
  assert.ok(lines.size >= 6);
});

test('boss levels get a boss line and a perfect win gets its own praise', () => {
  const boss = Array.from({ length: 60 }, (_, i) => i + 1).find((level) => levelKind(level) === 'boss');
  const normal = Array.from({ length: 60 }, (_, i) => i + 1).filter((level) => levelKind(level) === 'normal');
  assert.ok(!normal.some((level) => introLine(level) === introLine(boss)));
  assert.notEqual(winLine(5, true), winLine(5, false));
});

test('a hit with no hearts left is her losing cry, short enough for the bubble', () => {
  for (const hearts of [0, 1, 2]) assert.ok(hitCry(hearts, 9).length <= 26);
  assert.notEqual(hitCry(0, 9), hitCry(2, 9));
});
