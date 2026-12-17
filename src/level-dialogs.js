// The dialogs around a level: intro, pause, level complete and level lost.
// Each takes the UI, the game (read only) and what each button should do.

import { RULES, STARS } from './game/config.js';
import { progress } from './game/game.js';

export function showLevelIntro(ui, game, { onPlay, onMap }) {
  ui.showDialog({
    title: `Level ${game.level}`,
    message: 'Free crates whose colours the dragons are showing. Wrong colours clog your slots.',
    buttons: [
      { label: 'Play', style: 'go', onClick: onPlay },
      { label: 'Back to map', onClick: onMap },
    ],
  });
}

export function showPause(ui, game, { isSoundOn, onContinue, onRestart, onToggleSound, onMap }) {
  ui.showDialog({
    title: 'Paused',
    message: `Level ${game.level}`,
    buttons: [
      { label: 'Continue', style: 'go', onClick: onContinue },
      { label: 'Restart', onClick: onRestart },
      { label: isSoundOn ? 'Sound: on' : 'Sound: off', onClick: onToggleSound },
      { label: 'Back to map', onClick: onMap },
    ],
  });
}

export function showLevelComplete(ui, game, { onNext, onReplay, onMap }) {
  const { level, stars, hearts, coinsEarned } = game;
  ui.showDialog({
    title: `Level ${level} complete!`,
    stars: { earned: stars, max: STARS.max },
    message:
      stars === STARS.max
        ? 'Perfect rescue: not a scratch on her.'
        : 'She is safe. Replay without losing a heart for all three stars.',
    details: [`+${coinsEarned} coins`, describeHeartsLost(RULES.startingHearts - hearts)],
    buttons: [
      { label: 'Next level', style: 'go', onClick: onNext },
      { label: 'Replay', onClick: onReplay },
      { label: 'Back to map', onClick: onMap },
    ],
  });
}

export function showLevelLost(ui, game, { onRetry, onMap }) {
  const cleared = Math.floor(progress(game) * 100);
  ui.showDialog({
    title: 'She needs help',
    message: 'The dragons got through. Free the colours the dragons are showing first.',
    details: [`You cleared ${cleared}% of the dragons`, 'Same board, so you can plan ahead'],
    buttons: [
      { label: 'Try again', style: 'retry', onClick: onRetry },
      { label: 'Back to map', onClick: onMap },
    ],
  });
}

function describeHeartsLost(count) {
  if (count === 0) return 'No hearts lost';
  return `${count} ${count === 1 ? 'heart' : 'hearts'} lost`;
}
