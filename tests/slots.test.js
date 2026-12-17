import test from 'node:test';
import assert from 'node:assert/strict';
import { BOOSTERS, RULES, SLOTS } from '../src/game/config.js';
import { createGame, tapSlot } from '../src/game/game.js';

const LOCKED = SLOTS.kinds.indexOf('locked');
const VIP = SLOTS.kinds.indexOf('vip');

function toasts(game) {
  return game.events.filter((event) => event.type === 'toast').map((event) => event.text);
}

test('unlocking a slot costs coins and says it lasts this level', () => {
  const game = createGame(1, RULES.unlockCost);
  tapSlot(game, LOCKED);
  assert.equal(game.slots[LOCKED].kind, 'open');
  assert.equal(game.coins, 0);
  assert.ok(toasts(game).some((text) => text.includes('this level')));
});

test('an unlocked slot is locked again in the next level', () => {
  const game = createGame(1, RULES.unlockCost);
  tapSlot(game, LOCKED);
  const next = createGame(2, game.coins);
  assert.equal(next.slots[LOCKED].kind, 'locked');
});

test('a slot the player cannot afford stays locked and says why', () => {
  const game = createGame(1, RULES.unlockCost - 1);
  tapSlot(game, LOCKED);
  assert.equal(game.slots[LOCKED].kind, 'locked');
  assert.equal(game.coins, RULES.unlockCost - 1);
  assert.ok(game.events.some((event) => event.type === 'denied'));
});

test('tapping the VIP slot uses the +1 slot booster', () => {
  const game = createGame(1, BOOSTERS.extraSlot.cost);
  tapSlot(game, VIP);
  assert.equal(game.slots[VIP].kind, 'temporary');
  assert.equal(game.coins, 0);
});

test('tapping the VIP slot uses an owned +1 slot before coins', () => {
  const stock = { extraSlot: 1, shuffle: 0, freeze: 0, clearColor: 0 };
  const game = createGame(1, BOOSTERS.extraSlot.cost, { boosterStock: stock });
  tapSlot(game, VIP);
  assert.equal(game.slots[VIP].kind, 'temporary');
  assert.equal(game.boosterStock.extraSlot, 0);
  assert.equal(game.coins, BOOSTERS.extraSlot.cost);
});

test('tapping the VIP slot without coins or a booster leaves it closed', () => {
  const game = createGame(1, 0);
  tapSlot(game, VIP);
  assert.equal(game.slots[VIP].kind, 'vip');
  assert.ok(game.events.some((event) => event.type === 'denied'));
});
