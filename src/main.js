// Wires the game, renderer, UI, sound and saving together.

import { useBooster } from './game/boosters.js';
import { tapCrate, tapSlot, update } from './game/game.js';
import { freshStart } from './game/meta.js';
import { createLevelFlow } from './level-flow.js';
import { createLoop } from './loop.js';
import { createMenu } from './menu/menu.js';
import { watchPage } from './page-events.js';
import { applyEvent, createEffects, hasActiveEffects, updateEffects } from './render/effects.js';
import { hitTest } from './render/layout.js';
import { createRenderer } from './render/renderer.js';
import { createSound } from './sound/sound.js';
import { createSaver, loadLevel, loadMeta } from './storage.js';
import { showSplash } from './splash.js';
import { createUi } from './ui.js';
import { registerServiceWorker } from './updates.js';

const canvas = document.getElementById('game-canvas');
const renderer = createRenderer(canvas);
const ui = createUi({
  overlay: document.getElementById('overlay'),
  card: document.getElementById('dialog'),
  toast: document.getElementById('toast'),
  banner: document.getElementById('banner'),
});

const session = {
  meta: loadMeta(), // progress between levels, saved on this device
  game: null,
  effects: createEffects(),
  paused: true,
  speed: 1,
  clock: 0,
};

const feedback = createSound(() => session.meta.settings);
const save = createSaver();
const loop = createLoop({ step, isAnimating });
const menu = createMenu({
  root: document.getElementById('menu'),
  ui,
  feedback,
  getMeta: () => session.meta,
  onPlay: (level) => flow.startLevel(level),
  onStartOver: () => {
    session.meta = freshStart(session.meta);
    saveProgress();
  },
});
const flow = createLevelFlow({ session, ui, feedback, loop, showMenu: () => menu.show(), saveProgress });

/** Saves only when progress changed, so it is safe to call often. A running level is kept too. */
function saveProgress() {
  const isLevelOnScreen = !menu.isOpen() && session.game?.status === 'playing';
  save(session.meta, isLevelOnScreen ? session.game : null);
}

/** A level is on screen and running: no menu, no dialog, not paused. */
function isPlaying() {
  const isOnScreen = !menu.isOpen() && !ui.isDialogOpen();
  return isOnScreen && !session.paused && session.game?.status === 'playing';
}

/* ---------- input ---------- */

function handleTap(event) {
  const layout = renderer.getLayout();
  const game = session.game;
  if (!layout || !isPlaying()) return;

  const bounds = canvas.getBoundingClientRect();
  const hit = hitTest(layout, event.clientX - bounds.left, event.clientY - bounds.top, game.grid);
  if (!hit) return;

  if (hit.type === 'pause') flow.pause();
  else if (hit.type === 'speed') session.speed = session.speed === 1 ? 2 : 1;
  else if (hit.type === 'booster') useBooster(game, hit.kind);
  else if (hit.type === 'slot') tapSlot(game, hit.index);
  else if (hit.type === 'crate') tapCrate(game, hit.col, hit.row);
}

function handleKey(event) {
  if (event.key === 'Escape' && isPlaying()) flow.pause();
}

/* ---------- frame loop ---------- */

function handleGameEvents() {
  const game = session.game;
  for (const event of game.events) {
    applyEvent(session.effects, event);
    feedback.handleEvent(event);
    if (event.type === 'toast') ui.showToast(event.text);
    flow.noteEvent(event.type);
    if (event.type === 'won') flow.handleWin();
    if (event.type === 'lost') flow.handleLoss();
  }
  game.events.length = 0;
}

/** Keep drawing while the level runs or an effect is still fading. */
function isAnimating() {
  const { game } = session;
  if (!game || menu.isOpen()) return false;
  const isRunning = !session.paused && game.status === 'playing';
  return isRunning || hasActiveEffects(session.effects);
}

function step(dt) {
  session.clock += dt;
  if (!session.game || menu.isOpen()) return;
  if (!session.paused) update(session.game, dt * session.speed);
  updateEffects(session.effects, dt);
  handleGameEvents();
  const { effects, clock, speed, meta } = session;
  renderer.draw(session.game, { effects, clock, speed, showSymbols: meta.settings.showSymbols });
}

/* ---------- start ---------- */

function boot(hotData) {
  if (hotData.meta) session.meta = hotData.meta;
  else showSplash(document.getElementById('splash')); // only on a real app start, not a hot reload
  renderer.resize();
  const showHome = () => menu.show({ offerSignIn: true });
  const savedLevel = loadLevel();
  if (savedLevel) flow.offerResume(savedLevel, showHome);
  else showHome();
}

new ResizeObserver(() => {
  renderer.resize(); // clears the canvas, so draw again
  loop.wake();
}).observe(canvas);
canvas.addEventListener('pointerdown', handleTap);
window.addEventListener('keydown', handleKey);
watchPage({
  root: document.querySelector('.game'),
  // Every button clicks. Buttons are also where progress changes outside a level
  // (spin, rewards, shop, settings), so it's saved after each one.
  onButton: () => {
    feedback.play('tap');
    saveProgress();
  },
  // Last chance to save; and a running level pauses, so dragons don't attack on the way back.
  onHide: () => {
    saveProgress();
    if (isPlaying()) flow.pause();
  },
});

registerServiceWorker({
  onUpdateReady: () =>
    ui.showBanner('New version ready. Tap to update.', () => {
      saveProgress();
      location.reload();
    }),
});

// Keeps progress when the page reloads after an update (claude.ai artifact hosting).
const hot = window.claude?.hot;
hot?.snapshot(() => ({ meta: session.meta }));
if (hot?.ready) hot.ready(boot);
else boot(hot?.data ?? {});
