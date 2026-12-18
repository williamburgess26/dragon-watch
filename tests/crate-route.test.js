import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DIRECTIONS, allCrates, canLeave } from '../src/game/board.js';
import { GRID, ROUTE } from '../src/game/config.js';
import { crateRoute, laneBounds, laneCorners, routeTime, slotLanePoint } from '../src/game/crate-route.js';
import { createGame, tapCrate, update } from '../src/game/game.js';

const crate = (col, row, direction) => ({ col, row, layer: 0, color: 0, direction });

function isOnLane([x, y]) {
  const { left, right, top, bottom } = laneBounds();
  const near = (a, b) => Math.abs(a - b) < 1e-6;
  const isAcross = x >= left - 1e-6 && x <= right + 1e-6;
  const isDown = y >= top - 1e-6 && y <= bottom + 1e-6;
  return ((near(y, top) || near(y, bottom)) && isAcross) || ((near(x, left) || near(x, right)) && isDown);
}

test('a route starts at the crate and slides along its arrow until it leaves the pile', () => {
  for (const direction of Object.keys(DIRECTIONS)) {
    const route = crateRoute(crate(3, 4, direction), 0);
    const [[x0, y0], [x1, y1]] = route.points;
    assert.deepEqual([x0, y0], [3.5, 4.5]);
    const { dx, dy } = DIRECTIONS[direction];
    assert.ok(Math.abs((x1 - x0) * dy - (y1 - y0) * dx) < 1e-9, `${direction} leaves along its arrow`);
    assert.ok(isOnLane([x1, y1]), `${direction} stops on the lane`);
  }
});

test('after leaving the pile a crate stays on the lane until it is under its slot, then rises into it', () => {
  const route = crateRoute(crate(2, 6, 'down-left'), 3);
  const lanePart = route.points.slice(1, -1);
  assert.ok(lanePart.every(isOnLane));
  assert.deepEqual(route.points.at(-2), slotLanePoint(3));
  const [slotX, slotY] = route.points.at(-1);
  assert.equal(slotX, slotLanePoint(3)[0]);
  assert.ok(Math.abs(slotLanePoint(3)[1] - slotY - ROUTE.rise) < 1e-9);
});

test('crates always go round the lane clockwise', () => {
  const [topLeft, topRight, bottomRight, bottomLeft] = laneCorners();
  // Leaving to the left goes up the left side; leaving to the right goes down, along the bottom and up the left.
  assert.deepEqual(crateRoute(crate(0, 4, 'left'), 3).points.slice(2, 3), [topLeft]);
  assert.deepEqual(crateRoute(crate(6, 4, 'right'), 3).points.slice(2, 5), [bottomRight, bottomLeft, topLeft]);
  // Going up just right of its slot means the whole way round.
  const allTheWay = crateRoute(crate(GRID.cols - 1, 4, 'up'), 0).points.slice(2, 6);
  assert.deepEqual(allTheWay, [topRight, bottomRight, bottomLeft, topLeft]);
});

test('a crate going up just left of its slot goes straight along the top', () => {
  const route = crateRoute(crate(0, 4, 'up'), 3);
  assert.equal(route.points.length, 4); // start, top lane, under the slot, in the slot
});

test('far trips take longer, within the shortest and longest trip times', () => {
  const near = routeTime(crateRoute(crate(3, 0, 'up'), 3));
  const middling = routeTime(crateRoute(crate(0, 4, 'left'), 3));
  const far = routeTime(crateRoute(crate(6, 8, 'right'), 0));
  assert.ok(near >= ROUTE.minTime && far <= ROUTE.maxTime);
  assert.ok(near < middling && middling <= far);
});

test('a cannon is ready the moment its crate lands, not before', () => {
  const game = createGame(1, 0);
  const crate = allCrates(game.grid).find((candidate) => canLeave(game.grid, candidate));
  tapCrate(game, crate.col, crate.row);
  const [flying] = game.flyingCrates;
  const cannon = game.slots[flying.slotIndex].cannon;
  assert.equal(cannon.arrivalTimer, flying.time);
  assert.equal(flying.time, routeTime(crateRoute(crate, flying.slotIndex)));
  const frame = 1 / 60;
  while (game.flyingCrates.length > 0) {
    assert.ok(cannon.arrivalTimer > 0, 'not ready while its crate is still on the way');
    update(game, frame);
  }
  assert.ok(cannon.arrivalTimer <= frame);
});
