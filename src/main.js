// Wires the game, renderer and UI together and runs the frame loop.

import { useBooster } from './game/boosters.js';
import { createGame, tapCrate, tapSlot, update } from './game/game.js';
import { createMeta, settleWin, toggleSetting } from './game/meta.js';
import { showLevelComplete, showLevelIntro, showLevelLost, showPause } from './level-dialogs.js';
import { createMenu } from './menu/menu.js';
import { applyEvent, createEffects, updateEffects } from './render/effects.js';
import { hitTest } from './render/layout.js';
import { createRenderer } from './render/renderer.js';
import { createFeedback } from './sound/feedback.js';
import { vibrate } from './sound/haptics.js';
import { createSynth } from './sound/synth.js';
import { createUi } from './ui.js';

const MAX_FRAME_SECONDS = 0.05; // avoids a huge jump after the tab was in the background

const canvas = document.getElementById('game-canvas');
const renderer = createRenderer(canvas);
const ui = createUi({
  overlay: document.getElementById('overlay'),
  card: document.getElementById('dialog'),
  toast: document.getElementById('toast'),
});
const synth = createSynth();
const feedback = createFeedback({
  getSettings: () => session.meta.settings,
  playNotes: synth.play,
  vibrate,
  now: () => performance.now() / 1000,
});
const menu = createMenu({
  root: document.getElementById('menu'),
  ui,
  feedback,
  getMeta: () => session.meta,
  getToday: today,
  onPlay: (level) => startLevel(level),
});

const session = {
  meta: createMeta(), // progress between levels; replaced by saved progress at boot
  game: null,
  effects: createEffects(),
  paused: true,
  speed: 1,
  clock: 0,
  lastTime: 0,
};

/* ---------- level flow ---------- */

// A level starts from the saved coins and boosters, and only a win writes back (settleWin),
// so a loss, a restart or leaving for the map costs nothing.
function startLevel(level, { showIntro = true } = {}) {
  const { meta } = session;
  session.game = createGame(level, meta.coins, { boosterStock: meta.boosterStock });
  session.effects = createEffects();
  session.paused = true;
  if (showIntro) showLevelIntro(ui, session.game, { onPlay: resume, onMap: showMap });
  else resume();
}

function resume() {
  session.paused = false;
}

function restart() {
  startLevel(session.game.level, { showIntro: false });
}

function pause() {
  session.paused = true;
  showPause(ui, session.game, {
    isSoundOn: session.meta.settings.isSoundOn,
    onContinue: resume,
    onRestart: restart,
    onToggleSound: () => {
      toggleSetting(session.meta, 'isSoundOn');
      feedback.play('toggle');
      pause();
    },
    onMap: showMap,
  });
}

function showMap() {
  session.paused = true;
  menu.show();
}

function handleWin() {
  settleWin(session.meta, session.game);
  const { level } = session.game;
  showLevelComplete(ui, session.game, {
    onNext: () => startLevel(level + 1),
    onReplay: restart,
    onMap: showMap,
  });
}

/** Today's local date as 'YYYY-MM-DD', for the daily spin and sign-in rewards. */
function today() {
  const now = new Date();
  const twoDigits = (value) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${twoDigits(now.getMonth() + 1)}-${twoDigits(now.getDate())}`;
}

/* ---------- input ---------- */

function handleTap(event) {
  const layout = renderer.getLayout();
  const game = session.game;
  if (!layout || !game || menu.isOpen() || ui.isDialogOpen() || game.status !== 'playing') return;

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
  const isPlaying = !menu.isOpen() && !ui.isDialogOpen() && session.game?.status === 'playing';
  if (event.key === 'Escape' && isPlaying) pause();
}

/* ---------- frame loop ---------- */

function handleGameEvents() {
  const game = session.game;
  for (const event of game.events) {
    applyEvent(session.effects, event);
    feedback.handleEvent(event);
    if (event.type === 'toast') ui.showToast(event.text);
    if (event.type === 'won') handleWin();
    if (event.type === 'lost') showLevelLost(ui, game, { onRetry: restart, onMap: showMap });
  }
  game.events.length = 0;
}

function frame(time) {
  const dt = session.lastTime ? Math.min(MAX_FRAME_SECONDS, (time - session.lastTime) / 1000) : 0;
  session.lastTime = time;
  session.clock += dt;

  if (session.game) {
    if (!session.paused) update(session.game, dt * session.speed);
    updateEffects(session.effects, dt);
    handleGameEvents();
    renderer.draw(session.game, { effects: session.effects, clock: session.clock, speed: session.speed });
  }

  requestAnimationFrame(frame);
}

/* ---------- start ---------- */

function boot(saved) {
  if (saved.meta) session.meta = saved.meta;
  renderer.resize();
  menu.show({ offerSignIn: true });
  requestAnimationFrame(frame);
}

new ResizeObserver(() => renderer.resize()).observe(canvas);
canvas.addEventListener('pointerdown', handleTap);
// Audio may only start from a tap, so every tap tries until it's running.
for (const type of ['pointerup', 'touchend', 'keydown']) window.addEventListener(type, synth.unlock);
// Every button on the menus and dialogs clicks.
document.querySelector('.game').addEventListener('click', (event) => {
  if (event.target.closest('button')) feedback.play('tap');
});
window.addEventListener('keydown', handleKey);

// Lets the installed Home Screen app run offline. Where registration isn't allowed
// (claude.ai artifact hosting, file://) the game still runs online, so failures are ignored.
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./service-worker.js').catch(() => {});
}

// Keeps progress when the page reloads after an update (claude.ai artifact hosting).
const hot = window.claude?.hot;
hot?.snapshot(() => ({ meta: session.meta }));
if (hot?.ready) hot.ready(boot);
else boot(hot?.data ?? {});
