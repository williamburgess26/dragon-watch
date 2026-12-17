import test from 'node:test';
import assert from 'node:assert/strict';
import { RULES } from '../src/game/config.js';
import { createGame, update } from '../src/game/game.js';
import { createMeta, settleLoss } from '../src/game/meta.js';
import { canContinue, coinsKeptOnLoss, continueLevel } from '../src/game/outcome.js';

/** Runs a level with no moves until the dragons win. */
function lostGame(coins = RULES.startingCoins) {
  const game = createGame(1, coins);
  while (game.status === 'playing') update(game, 1 / 30);
  return game;
}

test('a lost level keeps half the coins it earned, rounded down', () => {
  const meta = createMeta();
  const game = lostGame(meta.coins);
  game.coinsEarned = 25;
  game.coins = meta.coins - 100 + 25; // spent 100 on an unlock during the attempt
  settleLoss(meta, game);
  assert.equal(coinsKeptOnLoss(game), 12);
  assert.equal(meta.coins, RULES.startingCoins + 12, 'the unlock is refunded, half the earnings kept');
});

test('continuing costs coins, gives one heart back and pushes the dragons away', () => {
  const game = lostGame();
  const heads = game.dragons.map((dragon) => dragon.head);
  assert.equal(game.hearts, 0);
  assert.equal(continueLevel(game), 'continued');
  assert.equal(game.status, 'playing');
  assert.equal(game.hearts, 1);
  assert.equal(game.coins, RULES.startingCoins - RULES.continueCost);
  game.dragons.forEach((dragon, i) => assert.ok(dragon.head < heads[i]));
  assert.ok(game.events.some((event) => event.type === 'continued'));
});

test('only one continue per attempt', () => {
  const game = lostGame(1000);
  continueLevel(game);
  while (game.status === 'playing') update(game, 1 / 30);
  assert.equal(canContinue(game), false);
  assert.equal(continueLevel(game), 'no-continues-left');
});

test('continuing without enough coins does nothing', () => {
  const game = lostGame(RULES.continueCost - 1);
  assert.equal(continueLevel(game), 'not-enough-coins');
  assert.equal(game.status, 'lost');
  assert.equal(game.coins, RULES.continueCost - 1);
});

test('a level still playing or won cannot be continued', () => {
  const game = createGame(1, 500);
  assert.equal(continueLevel(game), 'no-continues-left');
});
