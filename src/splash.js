// The loading screen shown when the app opens: the beach picture, the title and a bar
// that fills over about two seconds. A tap skips it. It sits over everything else, so
// the home screen (or a saved level) is ready underneath when it fades away.

import { drawSplashScene } from './render/splash-art.js';

const SPLASH_TIME_MS = 2000;
const FADE_TIME_MS = 350;
const MAX_PIXEL_RATIO = 2;

/** Shows the splash in `root` (the #splash element). onDone runs once it has gone. */
export function showSplash(root, onDone = () => {}) {
  const canvas = root.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const start = performance.now();
  let isLeaving = false;

  function draw(time) {
    if (isLeaving) return;
    const { width, height } = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    if (canvas.width !== Math.round(width * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    drawSplashScene(ctx, width, height, (time - start) / 1000);
    requestAnimationFrame(draw);
  }

  function leave() {
    if (isLeaving) return;
    isLeaving = true;
    root.classList.add('leaving');
    setTimeout(() => {
      root.hidden = true;
      onDone();
    }, FADE_TIME_MS);
  }

  root.style.setProperty('--splash-time', `${SPLASH_TIME_MS}ms`);
  root.hidden = false;
  root.addEventListener('pointerdown', leave, { once: true });
  setTimeout(leave, SPLASH_TIME_MS);
  requestAnimationFrame(draw);
}
