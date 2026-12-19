import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GIRL_SPOTS, PLAZA, levelKind, levelSettings } from '../src/game/config.js';
import { createGame, update } from '../src/game/game.js';
import { buildPath } from '../src/game/path.js';
import { PATH_SHAPES, createPlaza, isFairPath, pathToGirl } from '../src/game/plaza.js';
import { restoreGame, snapshotGame } from '../src/game/snapshot.js';

const LEVELS = Array.from({ length: 60 }, (_, i) => i + 1);

test('levels 1 to 10 have one dragon, then a mix, with two on every boss and one on every breather', () => {
  for (const level of LEVELS) {
    const count = createPlaza(level).paths.length;
    if (level < PLAZA.twoDragonsFrom) assert.equal(count, 1, `level ${level}`);
    else if (level === PLAZA.twoDragonsFrom || levelKind(level) === 'boss') assert.equal(count, 2, `level ${level}`);
    else if (levelKind(level) === 'breather') assert.equal(count, 1, `level ${level}`);
  }
  const later = LEVELS.filter((level) => level > PLAZA.twoDragonsFrom).map((level) => createPlaza(level).paths.length);
  assert.ok(later.includes(1) && later.includes(2), 'a mix after that');
});

test('the guided first level keeps the familiar plaza', () => {
  const plaza = createPlaza(1);
  assert.equal(plaza.ground, 'sand');
  assert.deepEqual([plaza.girl.x, plaza.girl.y], GIRL_SPOTS.bottom);
  assert.equal(plaza.paths.length, 1);
});

test('every path is fair and ends just short of the girl', () => {
  for (const level of LEVELS) {
    const { girl, paths } = createPlaza(level);
    for (const points of paths) {
      assert.ok(isFairPath(points, [girl.x, girl.y]), `level ${level}`);
      const [x, y] = points.at(-1);
      assert.ok(Math.abs(Math.hypot(x - girl.x, y - girl.y) - PLAZA.stopDistance) < 1e-9);
    }
  }
});

test('every girl spot has a fair path in from each side', () => {
  for (const girl of Object.values(GIRL_SPOTS)) {
    for (const side of ['left', 'right']) {
      const shapes = Object.keys(PATH_SHAPES).filter((shape) => isFairPath(pathToGirl(shape, girl, side), girl));
      assert.ok(shapes.length >= 2, `${girl} from the ${side}: ${shapes}`);
    }
  }
});

test('two dragons come in from opposite sides', () => {
  for (const level of LEVELS) {
    const { paths } = createPlaza(level);
    if (paths.length === 2) assert.ok(paths[0][0][0] < 0.5 && paths[1][0][0] > 0.5, `level ${level}`);
  }
});

test('a level always gets the same plaza, and levels differ in spot, ground, track and path', () => {
  assert.deepEqual(createPlaza(17), createPlaza(17));
  const plazas = LEVELS.slice(1, 30).map(createPlaza);
  assert.equal(new Set(plazas.map((plaza) => `${plaza.girl.x},${plaza.girl.y}`)).size, 4, 'all four girl spots');
  assert.deepEqual(new Set(plazas.map((plaza) => plaza.ground)), new Set(['sand', 'grass']));
  assert.deepEqual(new Set(plazas.map((plaza) => plaza.showTrack)), new Set([true, false]));
  const lengths = new Set(plazas.flatMap((plaza) => plaza.paths.map((points) => buildPath(points).total.toFixed(2))));
  assert.ok(lengths.size >= 5, 'several path shapes');
});

test('a game has one dragon per plaza path, and a hit girl is where the plaza puts her', () => {
  const game = createGame(12, 0);
  assert.equal(game.dragons.length, game.plaza.paths.length);
  const [dragon] = game.dragons;
  dragon.head = dragon.path.total;
  update(game, 1 / 60);
  const hit = game.events.find((event) => event.type === 'girl-hit');
  assert.deepEqual([hit.x, hit.y], [game.plaza.girl.x, game.plaza.girl.y]);
});

test('a saved level resumes with its own plaza and paths', () => {
  const game = createGame(24, 0);
  game.destroyedSegments = 1;
  const restored = restoreGame(JSON.parse(JSON.stringify(snapshotGame(game))));
  assert.deepEqual(restored.plaza, game.plaza);
  restored.dragons.forEach((dragon, i) => assert.equal(dragon.path.total, game.dragons[i].path.total));
});

test('with two dragons each one moves slower, since each gets only half the hits', () => {
  const twoDragonLevel = Array.from({ length: 30 }, (_, i) => i + 11).find((level) => createPlaza(level).paths.length === 2);
  const game = createGame(twoDragonLevel, 0);
  assert.equal(game.dragonSpeed, levelSettings(twoDragonLevel).dragonSpeed * PLAZA.twoDragonSpeed);
  const oneDragonGame = createGame(3, 0);
  assert.equal(oneDragonGame.dragonSpeed, levelSettings(3).dragonSpeed);
});
