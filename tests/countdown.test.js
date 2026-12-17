import test from 'node:test';
import assert from 'node:assert/strict';
import { formatTimeLeft, msUntilTomorrow } from '../src/menu/countdown.js';

test('time until midnight is counted from local time', () => {
  const evening = new Date(2026, 11, 17, 18, 30, 0);
  assert.equal(msUntilTomorrow(evening), 5.5 * 60 * 60 * 1000);
  const lastMinute = new Date(2026, 11, 31, 23, 59, 0);
  assert.equal(msUntilTomorrow(lastMinute), 60 * 1000, 'works across the year end');
});

test('time left reads as hours and minutes, rounded up', () => {
  assert.equal(formatTimeLeft(5.5 * 60 * 60 * 1000), '5h 30m');
  assert.equal(formatTimeLeft(12 * 60 * 1000), '12m');
  assert.equal(formatTimeLeft(1000), '1m', 'never 0m while time is left');
  assert.equal(formatTimeLeft(60 * 60 * 1000), '1h 0m');
});
