// The level map: a winding trail of level stops with best stars; locked stops ahead.

import { STARS } from '../game/config.js';
import { mapLevels } from '../game/meta.js';
import { createStarRow } from '../ui.js';
import { element } from './dom.js';

export function buildMap(meta, onPick) {
  const stops = mapLevels(meta).map(({ level, stars, isUnlocked }) => {
    const isCurrent = level === meta.furthestLevel;
    const className = ['map-stop', isCurrent && 'current', !isUnlocked && 'locked'].filter(Boolean).join(' ');
    const label = isUnlocked ? `Level ${level}, ${stars} of ${STARS.max} stars` : `Level ${level}, locked`;
    const stop = element('button', {
      className: 'map-button',
      text: isUnlocked ? String(level) : '',
      attributes: { type: 'button', 'aria-label': label },
    });
    stop.disabled = !isUnlocked;
    stop.addEventListener('click', () => onPick(level));
    const children = [stop];
    if (isUnlocked && !isCurrent) children.push(createStarRow(stars, STARS.max));
    if (isCurrent) children.push(element('span', { className: 'map-tag', text: 'Play' }));
    return element('li', { className }, children);
  });
  return element('ol', { className: 'map' }, stops);
}
