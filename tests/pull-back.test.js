import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCannon } from '../src/game/combat.js';
import { DRAGON } from '../src/game/config.js';
import { closeGaps, createDragon, isPullingBack, removeSegment, segmentDistance, segmentDistances } from '../src/game/dragon.js';
import { createGame, update } from '../src/game/game.js';
import { restoreGame, snapshotGame } from '../src/game/snapshot.js';

const FRAME = 1 / 60;
const near = (a, b) => Math.abs(a - b) < 1e-9;

function closeAll(dragon) {
  while (isPullingBack(dragon)) closeGaps(dragon, FRAME);
}

test('a removed segment pulls the head back one space, and the segments behind it stay put', () => {
  const dragon = createDragon(0, [0, 1, 2, 3]);
  dragon.head = 1;
  const behind = [segmentDistance(dragon, 2), segmentDistance(dragon, 3)];
  removeSegment(dragon, 1);
  assert.ok(isPullingBack(dragon));
  while (isPullingBack(dragon)) {
    assert.ok(near(segmentDistance(dragon, 1), behind[0]) && near(segmentDistance(dragon, 2), behind[1]));
    closeGaps(dragon, FRAME);
  }
  assert.ok(near(dragon.head, 1 - DRAGON.segmentSpacing));
  assert.deepEqual(
    segmentDistances(dragon).map((distance) => distance.toFixed(9)),
    [0, 1, 2].map((i) => segmentDistance(dragon, i).toFixed(9)),
  );
});

test('the gap closes at the pull-back speed, not all at once', () => {
  const dragon = createDragon(0, [0, 1, 2]);
  dragon.head = 1;
  removeSegment(dragon, 0);
  closeGaps(dragon, FRAME);
  assert.ok(near(dragon.head, 1 - DRAGON.pullBackSpeed * FRAME));
});

test('hits stack: two removed segments pull the head back two spaces', () => {
  const dragon = createDragon(0, [0, 1, 2, 3, 4]);
  dragon.head = 1;
  removeSegment(dragon, 0);
  closeGaps(dragon, FRAME); // the first gap is part closed when the second hit lands
  removeSegment(dragon, 1);
  closeAll(dragon);
  assert.ok(near(dragon.head, 1 - 2 * DRAGON.segmentSpacing));
});

test('removing the last segment leaves nothing to pull', () => {
  const dragon = createDragon(0, [0, 1, 2]);
  dragon.head = 1;
  removeSegment(dragon, 2);
  assert.equal(isPullingBack(dragon), false);
  assert.equal(dragon.head, 1);
});

test('a shot that hits pulls a frozen dragon back', () => {
  const game = createGame(1, 0);
  const [dragon] = game.dragons;
  dragon.head = dragon.path.total * 0.7; // well inside the plaza
  game.freezeTimer = 100; // so it doesn't move forward on its own
  game.slots[0].cannon = createCannon(dragon.segments[0].color);
  const head = dragon.head;
  const segments = dragon.segments.length;
  for (let t = 0; t < 1; t += FRAME) update(game, FRAME);
  assert.ok(dragon.segments.length < segments);
  assert.ok(dragon.head < head);
});

test('a level saved while a gap is closing carries on closing it', () => {
  const game = createGame(1, 0);
  const [dragon] = game.dragons;
  game.slots[0].cannon = createCannon(dragon.segments[0].color);
  removeSegment(dragon, 0);
  const restored = restoreGame(JSON.parse(JSON.stringify(snapshotGame(game))));
  assert.ok(isPullingBack(restored.dragons[0]));
  assert.equal(restored.dragons[0].segments[0].gapAhead, dragon.segments[0].gapAhead);
});
