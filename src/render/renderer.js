// Draws one frame. Reads game state and effects; never changes them.

import { COLORS, DRAGON } from '../game/config.js';
import { progress } from '../game/game.js';
import { drawBoard, drawFlyingCrates } from './board-view.js';
import { drawBoosters } from './boosters-view.js';
import { drawHud } from './hud.js';
import { drawFlyingCoins, drawParticles, drawRings } from './juice.js';
import { computeLayout, toScreen } from './layout.js';
import { drawCannonBar } from './panel.js';
import { drawField } from './ground.js';
import { drawDragon, drawGirl } from './scene.js';
import { circle } from './shapes.js';
import { drawDangerGlow, drawUpcoming } from './warnings.js';

const MAX_PIXEL_RATIO = 2;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let layout = null;

  function resize() {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    layout = computeLayout(width, height);
  }

  function draw(game, { effects, clock, speed, showSymbols }) {
    if (!layout) return;
    ctx.clearRect(0, 0, layout.width, layout.height);

    // Keep dragons that are partly off the field from spilling over the cannon bar.
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, layout.width, layout.fieldHeight);
    ctx.clip();
    const { girl } = game.plaza;
    drawField(ctx, layout, game.plaza);
    drawGirl(ctx, layout, { girl, hearts: game.hearts, flash: effects.flash, showHelp: game.status === 'playing' });
    for (const dragon of game.dragons) {
      drawDragon(ctx, layout, dragon, { girl, clock, isFrozen: game.freezeTimer > 0, showSymbols });
    }
    drawDangerGlow(ctx, layout, game.dragons, clock);
    ctx.restore();

    drawBoosters(ctx, layout, game);
    drawCannonBar(ctx, layout, game.slots, showSymbols);
    const { shakes, blockers } = effects;
    drawBoard(ctx, layout, game.grid, { shakes, blockers, hintCrate: game.hintCrate, clock, showSymbols });
    drawShots(game.shots);
    drawFlyingCrates(ctx, layout, game.flyingCrates, showSymbols);
    drawParticles(ctx, layout, effects.particles);
    drawRings(ctx, layout, effects.rings);
    const { coinPulse } = effects;
    drawHud(ctx, layout, { level: game.level, progress: progress(game), coins: game.coins, speed, coinPulse });
    drawUpcoming(ctx, layout, game.dragons, showSymbols);
    drawFlyingCoins(ctx, layout, effects.coins);
  }

  function drawShots(shots) {
    const radius = DRAGON.segmentRadius * layout.scale * 0.45;
    for (const shot of shots) {
      const { x, y } = toScreen(layout, shot);
      circle(ctx, x, y, radius, { fill: COLORS[shot.color].fill, stroke: '#fff' });
    }
  }

  return { resize, draw, getLayout: () => layout };
}
