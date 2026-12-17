// The level map: a winding trail of level stops with best stars; locked stops ahead.
// Boss levels carry a badge, so the player can see one coming.

import { STARS, levelKind } from '../game/config.js';
import { mapLevels } from '../game/meta.js';
import { createStarRow } from '../ui.js';
import { element } from './dom.js';

export function buildMap(meta, onPick) {
  const stops = mapLevels(meta).map(({ level, stars, isUnlocked }) => {
    const isCurrent = level === meta.furthestLevel;
    const isBoss = levelKind(level) === 'boss';
    const className = ['map-stop', isCurrent && 'current', !isUnlocked && 'locked', isBoss && 'boss'].filter(Boolean).join(' ');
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
    if (isCurrent) children.push(element('span', { className: 'map-tag', text: 'Play' }));
    return element('li', { className }, children);
  });
  return element('ol', { className: 'map' }, stops);
}
