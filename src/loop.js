// The frame loop. It only runs while something moves, so a paused level or the map
// uses no battery: it stops itself when nothing is animating, and wake() starts it again.

const MAX_FRAME_SECONDS = 0.05; // avoids a huge jump after the app was in the background

/** step(dt) runs one frame; isAnimating() says whether another frame is needed. */
export function createLoop({ step, isAnimating }) {
  let isRunning = false;
  let lastTime = 0;

  function frame(time) {
    const dt = lastTime ? Math.min(MAX_FRAME_SECONDS, (time - lastTime) / 1000) : 0;
    lastTime = time;
    step(dt);
    if (isAnimating()) requestAnimationFrame(frame);
    else isRunning = false;
  }

  function wake() {
    if (isRunning) return;
    isRunning = true;
    lastTime = 0; // the first frame after waking moves nothing, so there's no jump
    requestAnimationFrame(frame);
  }

  return { wake };
}
