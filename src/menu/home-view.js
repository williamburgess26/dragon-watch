// The home screen: just the level the player is up to, like a single page of the story.
// It shows the chapter, the princess, the level number (with a Boss badge), the stars
// collected, a big Play button, and a small "Past levels" button that opens the map
// for replays and star chests.

import { levelKind } from '../game/config.js';
import { chapterOf, hasReadyChest, totalStars } from '../game/chests.js';
import { drawPrincess } from '../render/princess-art.js';
import { button, element } from './dom.js';
import { CHAPTER_THEMES } from './map-view.js';

const PORTRAIT_SIZE = 150; // CSS pixels
const MAX_PIXEL_RATIO = 2;

/** justUnlocked: the level a win has just opened, to celebrate, or null. */
export function buildHome({ meta, justUnlocked, play, openPastLevels }) {
  const level = meta.furthestLevel;
  const chapter = chapterOf(level);
  const theme = CHAPTER_THEMES[(chapter - 1) % CHAPTER_THEMES.length];
  const isBoss = levelKind(level) === 'boss';
  const badgeClass = ['home-level', isBoss && 'boss', level === justUnlocked && 'unlocking'].filter(Boolean).join(' ');
  const levelBadge = element('div', { className: badgeClass }, [
    element('span', { className: 'home-level-label', text: isBoss ? 'Boss level' : 'Level' }),
    element('span', { className: 'home-level-number', text: String(level) }),
  ]);
  const pastLevels = button('Past levels', { className: 'past-levels', onClick: openPastLevels });
  if (hasReadyChest(meta)) pastLevels.append(element('span', { className: 'news-dot', attributes: { 'aria-label': 'a star chest is ready' } }));

  return element('div', { className: `home ${theme.className}` }, [
    element('p', { className: 'home-chapter', text: `Chapter ${chapter}: ${theme.name}` }),
    princessPortrait(isBoss),
    levelBadge,
    element('p', { className: 'home-stars', text: `★ ${totalStars(meta)} stars collected` }),
    button('Play', { className: 'go play-big home-play', onClick: () => play(level) }),
    pastLevels,
  ]);
}

/** She looks worried before a boss, and happy otherwise. */
function princessPortrait(isBoss) {
  const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
  const canvas = element('canvas', { className: 'home-princess', attributes: { 'aria-hidden': 'true' } });
  canvas.width = PORTRAIT_SIZE * ratio;
  canvas.height = PORTRAIT_SIZE * ratio;
  const ctx = canvas.getContext('2d');
  ctx.scale(ratio, ratio);
  drawPrincess(ctx, PORTRAIT_SIZE / 2, PORTRAIT_SIZE * 0.6, PORTRAIT_SIZE * 0.3, { mood: isBoss ? 'worried' : 'happy' });
  return canvas;
}
