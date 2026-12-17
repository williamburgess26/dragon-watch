// Wires the game, renderer and UI together and runs the frame loop.

import { RULES, STARS } from './game/config.js';
import { useBooster } from './game/boosters.js';
import { createGame, progress, retryCoins, tapCrate, tapSlot, update } from './game/game.js';
import { applyEvent, createEffects, updateEffects } from './render/effects.js';
import { hitTest } from './render/layout.js';
import { createRenderer } from './render/renderer.js';
import { createUi } from './ui.js';

const MAX_FRAME_SECONDS = 0.05; // avoids a huge jump after the tab was in the background

const canvas = document.getElementById('game-canvas');
const renderer = createRenderer(canvas);
const ui = createUi({
  overlay: document.getElementById('overlay'),
  card: document.getElementById('dialog'),
  toast: document.getElementById('toast'),
});

const session = {
  game: null,
  effects: createEffects(),
  paused: true,
  speed: 1,
  clock: 0,
  lastTime: 0,
};

/* ---------- level flow ---------- */

function startLevel(level, coins, { showIntro = true } = {}) {
  session.game = createGame(level, coins);
  session.effects = createEffects();
  if (showIntro) showLevelIntro();
  else session.paused = false;
}

function showLevelIntro() {
  session.paused = true;
  ui.showDialog({
    title: `Level ${session.game.level}`,
    message: 'Free crates whose colours the dragons are showing. Wrong colours clog your slots.',
    buttons: [{ label: 'Play', style: 'go', onClick: resume }],
  });
}

function pause() {
  session.paused = true;
  ui.showDialog({
    title: 'Paused',
    message: `Level ${session.game.level}`,
    buttons: [
      { label: 'Continue', style: 'go', onClick: resume },
      { label: 'Restart', onClick: restart },
    ],
  });
}

function resume() {
  session.paused = false;
}

/** Replays the same board. Coins from a lost or abandoned attempt aren't kept. */
function restart() {
  startLevel(session.game.level, retryCoins(session.game), { showIntro: false });
}

function showLevelComplete() {
  const { level, coins, stars, hearts, coinsEarned } = session.game;
  const isPerfect = stars === STARS.max;
  ui.showDialog({
    title: `Level ${level} complete!`,
    stars: { earned: stars, max: STARS.max },
    message: isPerfect
      ? 'Perfect rescue: not a scratch on her.'
      : 'She is safe. Replay without losing a heart for all three stars.',
    details: [`+${coinsEarned} coins`, describeHeartsLost(RULES.startingHearts - hearts)],
    buttons: [
      { label: 'Next level', style: 'go', onClick: () => startLevel(level + 1, coins) },
      { label: 'Replay', onClick: restart },
    ],
  });
}

function describeHeartsLost(count) {
  if (count === 0) return 'No hearts lost';
  return `${count} ${count === 1 ? 'heart' : 'hearts'} lost`;
}

function showLevelLost() {
  const cleared = Math.floor(progress(session.game) * 100);
  ui.showDialog({
    title: 'She needs help',
    message: 'The dragons got through. Free the colours the dragons are showing first.',
    details: [`You cleared ${cleared}% of the dragons`, 'Same board, so you can plan ahead'],
    buttons: [{ label: 'Try again', style: 'retry', onClick: restart }],
  });
}

/* ---------- input ---------- */

function handleTap(event) {
  const layout = renderer.getLayout();
  const game = session.game;
  if (!layout || !game || ui.isDialogOpen() || game.status !== 'playing') return;

  const bounds = canvas.getBoundingClientRect();
  const hit = hitTest(layout, event.clientX - bounds.left, event.clientY - bounds.top, game.grid);
  if (!hit) return;

  if (hit.type === 'pause') pause();
  else if (hit.type === 'speed') session.speed = session.speed === 1 ? 2 : 1;
  else if (hit.type === 'booster') useBooster(game, hit.kind);
  else if (hit.type === 'slot') tapSlot(game, hit.index);
  else if (hit.type === 'crate') tapCrate(game, hit.col, hit.row);
}

function handleKey(event) {
  if (event.key === 'Escape' && !ui.isDialogOpen() && session.game?.status === 'playing') pause();
}

/* ---------- frame loop ---------- */

function handleGameEvents() {
  const game = session.game;
  for (const event of game.events) {
    applyEvent(session.effects, event);
    if (event.type === 'toast') ui.showToast(event.text);
    if (event.type === 'won') showLevelComplete();
    if (event.type === 'lost') showLevelLost();
  }
  game.events.length = 0;
}

function frame(time) {
  const dt = session.lastTime ? Math.min(MAX_FRAME_SECONDS, (time - session.lastTime) / 1000) : 0;
  session.lastTime = time;
  session.clock += dt;

  if (!session.paused) update(session.game, dt * session.speed);
  updateEffects(session.effects, dt);
  handleGameEvents();
  renderer.draw(session.game, { effects: session.effects, clock: session.clock, speed: session.speed });

  requestAnimationFrame(frame);
}

/* ---------- start ---------- */

function boot(saved) {
  renderer.resize();
  startLevel(saved.level || 1, saved.coins ?? RULES.startingCoins);
  requestAnimationFrame(frame);
}

new ResizeObserver(() => renderer.resize()).observe(canvas);
canvas.addEventListener('pointerdown', handleTap);
window.addEventListener('keydown', handleKey);

// Lets the installed Home Screen app run offline. Where registration isn't allowed
// (claude.ai artifact hosting, file://) the game still runs online, so failures are ignored.
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./service-worker.js').catch(() => {});
}

// Keeps level and coins when the page reloads after an update (claude.ai artifact hosting).
const hot = window.claude?.hot;
hot?.snapshot(() => ({ level: session.game?.level ?? 1, coins: session.game?.coins ?? RULES.startingCoins }));
if (hot?.ready) hot.ready(boot);
else boot(hot?.data ?? {});
