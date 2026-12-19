// The level map: a trail that climbs upward from level 1 at the bottom, in chapters with
// their own scenery and a star chest at the top of each. Boss levels carry a badge, a level
// just opened by a win plays an unlock animation, and a big Play button stays in view.

import { CHAPTERS, STARS, levelKind } from '../game/config.js';
import { chapterOf, chapterStars, chestState } from '../game/chests.js';
import { mapLevels } from '../game/meta.js';
import { createStarRow } from '../ui.js';
import { button, element } from './dom.js';

export const CHAPTER_THEMES = [
  { name: 'Sunny Plaza', className: 'theme-plaza' },
  { name: 'Whispering Woods', className: 'theme-woods' },
  { name: 'Crystal Caves', className: 'theme-caves' },
  { name: 'Ember Peaks', className: 'theme-peaks' },
  { name: 'Cloud Castle', className: 'theme-clouds' },
];
const SWAY = [0, 70, 0, -70]; // pixels left or right, by level, so the trail winds

/** justUnlocked: a level a win has just opened, to animate, or null. */
export function buildMap({ meta, justUnlocked, onPick, onOpenChest }) {
  const byChapter = new Map();
  for (const stop of mapLevels(meta)) {
    const chapter = chapterOf(stop.level);
    byChapter.set(chapter, [...(byChapter.get(chapter) ?? []), stop]);
  }
  // The top of the screen is the furthest chapter, so the trail climbs as you play.
  const chapters = [...byChapter].reverse().map(([chapter, stops]) =>
    buildChapter({ meta, chapter, stops, justUnlocked, onPick, onOpenChest }),
  );
  const play = button(`Play level ${meta.furthestLevel}`, {
    className: 'go play-big',
    onClick: () => onPick(meta.furthestLevel),
  });
  return element('div', { className: 'map-screen' }, [element('div', { className: 'map' }, chapters), play]);
}

function buildChapter({ meta, chapter, stops, justUnlocked, onPick, onOpenChest }) {
  const theme = CHAPTER_THEMES[(chapter - 1) % CHAPTER_THEMES.length];
  const trail = [...stops].reverse().map((stop) => buildStop(meta, stop, justUnlocked, onPick));
  return element('section', { className: `chapter ${theme.className}` }, [
    buildChest(meta, chapter, onOpenChest),
    element('ol', { className: 'map-trail' }, trail),
    element('h3', { className: 'chapter-name', text: `Chapter ${chapter}: ${theme.name}` }),
  ]);
}

function buildStop(meta, { level, stars, isUnlocked }, justUnlocked, onPick) {
  const isCurrent = level === meta.furthestLevel;
  const isBoss = levelKind(level) === 'boss';
  const states = [isCurrent && 'current', !isUnlocked && 'locked', isBoss && 'boss', level === justUnlocked && 'unlocking'];
  const name = isBoss ? `Boss level ${level}` : `Level ${level}`;
  const label = isUnlocked ? `${name}, ${stars} of ${STARS.max} stars` : `${name}, locked`;
  const stop = element('button', {
    className: 'map-button',
    text: isUnlocked ? String(level) : '',
    attributes: { type: 'button', 'aria-label': label },
  });
  stop.disabled = !isUnlocked;
  stop.addEventListener('click', () => onPick(level));
  const children = [stop];
  if (isBoss) children.push(element('span', { className: 'map-boss', text: 'Boss' }));
  if (isUnlocked && !isCurrent) children.push(createStarRow(stars, STARS.max));
  const item = element('li', { className: ['map-stop', ...states].filter(Boolean).join(' ') }, children);
  item.style.setProperty('--sway', `${SWAY[level % SWAY.length]}px`);
  return item;
}

/** The chapter's star chest: how full it is, tappable once it's ready to open. */
function buildChest(meta, chapter, onOpenChest) {
  const state = chestState(meta, chapter);
  const stars = Math.min(chapterStars(meta, chapter), CHAPTERS.chestStars);
  const progress = { opened: 'Opened', ready: 'Tap to open!', filling: `${stars} / ${CHAPTERS.chestStars} stars` }[state];
  const chest = element(
    'button',
    { className: `chest ${state}`, attributes: { type: 'button', 'aria-label': `Star chest, ${progress}` } },
    [element('span', { className: 'chest-lid' }), element('span', { className: 'chest-box' })],
  );
  chest.disabled = state !== 'ready';
  chest.addEventListener('click', () => onOpenChest(chapter));
  return element('div', { className: 'chest-stop' }, [chest, element('span', { className: 'chest-progress', text: progress })]);
}
