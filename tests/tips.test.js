import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/game/game.js';
import { createMeta, markTipSeen, settleWin } from '../src/game/meta.js';
import { SAVE_VERSION, restoreMeta } from '../src/game/save-data.js';
import { TIPS, TUTORIAL_TIP, eventTip, levelTip } from '../src/game/tips.js';

test('level 1 has no "New!" tip: it has the guided tutorial instead', () => {
  assert.equal(levelTip(1, []), null);
});

test('each level intro shows at most one new tip, in order, and each only once', () => {
  const meta = createMeta();
  const shown = [];
  for (let level = 1; level <= 10; level++) {
    const tip = levelTip(level, meta.seenTips);
    if (!tip) continue;
    shown.push(tip.id);
    markTipSeen(meta, tip.id);
  }
  assert.deepEqual(shown, ['arrows', 'boosters']);
});

test('a player who is already further along still sees the tips, one per level', () => {
  assert.equal(levelTip(12, []).id, 'arrows');
  assert.equal(levelTip(13, ['arrows']).id, 'boosters');
});

test('the stacked and tunnel tips wait for a level with that kind of board', () => {
  const seen = ['arrows', 'boosters', 'two-dragons'];
  assert.equal(levelTip(12, seen), null, 'level 12 is flat');
  assert.equal(levelTip(13, seen).id, 'stacked');
  assert.equal(levelTip(28, [...seen, 'stacked', 'mystery']), null, 'no tunnels on level 28');
  assert.equal(levelTip(29, [...seen, 'stacked', 'mystery']).id, 'tunnels');
});

test('event tips come once, the first time their event happens', () => {
  assert.equal(eventTip('jam', []).id, 'jam');
  assert.equal(eventTip('jam', ['jam']), null);
  assert.equal(eventTip('ice-storm', []), null, 'ice storms are gone');
  assert.equal(eventTip('shot', []), null, 'ordinary events have no tip');
});

test('every tip has an id, a title, some text, and a level or an event', () => {
  const ids = TIPS.map((tip) => tip.id);
  assert.equal(new Set(ids).size, ids.length, 'ids are unique');
  for (const tip of TIPS) {
    assert.ok(tip.title && tip.text, tip.id);
    assert.ok(Boolean(tip.fromLevel) !== Boolean(tip.event), `${tip.id}: a level or an event, not both`);
  }
});

test('seen tips are saved, and unknown ones are dropped on loading', () => {
  const saved = { version: SAVE_VERSION, meta: { seenTips: [TUTORIAL_TIP, 'tunnels', 'tunnels', 'made-up', 7] } };
  assert.deepEqual(restoreMeta(saved).seenTips, [TUTORIAL_TIP, 'tunnels']);
});

test('a player who already got past level 1 skips the guided level', () => {
  const saved = { version: SAVE_VERSION, meta: { furthestLevel: 5 } };
  assert.deepEqual(restoreMeta(saved).seenTips, [TUTORIAL_TIP]);
  assert.deepEqual(restoreMeta({ version: SAVE_VERSION, meta: { furthestLevel: 1 } }).seenTips, []);
});

test('winning a level ends the guided level 1', () => {
  const meta = createMeta();
  const game = createGame(1, meta.coins);
  game.status = 'won';
  settleWin(meta, game);
  assert.ok(meta.seenTips.includes(TUTORIAL_TIP));
});
