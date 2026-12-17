// Wires the game, renderer, UI, sound and saving together and runs the frame loop.

import { useBooster } from './game/boosters.js';
import { createGame, tapCrate, tapSlot, update } from './game/game.js';
import { freshStart, settleWin, toggleSetting } from './game/meta.js';
import { showLevelComplete, showLevelIntro, showLevelLost, showPause } from './level-dialogs.js';
import { createMenu } from './menu/menu.js';
import { applyEvent, createEffects, updateEffects } from './render/effects.js';
import { hitTest } from './render/layout.js';
import { createRenderer } from './render/renderer.js';
import { createSound } from './sound/sound.js';
import { createSaver, loadMeta } from './storage.js';
import { createUi } from './ui.js';

const MAX_FRAME_SECONDS = 0.05; // avoids a huge jump after the tab was in the background

const canvas = document.getElementById('game-canvas');
const renderer = createRenderer(canvas);
const ui = createUi({
  overlay: document.getElementById('overlay'),
  card: document.getElementById('dialog'),
  toast: document.getElementById('toast'),
});
const feedback = createSound(() => session.meta.settings);
const save = createSaver();
const menu = createMenu({
  root: document.getElementById('menu'),
  ui,
  feedback,
  getMeta: () => session.meta,
  onPlay: (level) => startLevel(level),
  onStartOver: () => {
    session.meta = freshStart(session.meta);
    saveProgress();
  },
});

const session = {
  meta: loadMeta(), // progress between levels, saved on this device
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
  saveProgress();
  const { level } = session.game;
  showLevelComplete(ui, session.game, {
    onNext: () => startLevel(level + 1),
    onReplay: restart,
    onMap: showMap,
  });
}

/** Saves only when progress changed, so it is safe to call often. */
function saveProgress() {
  save(session.meta);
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

function boot(hotData) {
  if (hotData.meta) session.meta = hotData.meta;
  renderer.resize();
  menu.show({ offerSignIn: true });
  requestAnimationFrame(frame);
}

new ResizeObserver(() => renderer.resize()).observe(canvas);
canvas.addEventListener('pointerdown', handleTap);
// Every button on the menus and dialogs clicks. Buttons are also where progress changes
// outside a level (spin, rewards, shop, settings), so it's saved after each one.
document.querySelector('.game').addEventListener('click', (event) => {
  if (!event.target.closest('button')) return;
  feedback.play('tap');
  saveProgress();
});
// Last chance to save when the app is closed or switched away from.
window.addEventListener('pagehide', saveProgress);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) saveProgress();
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
