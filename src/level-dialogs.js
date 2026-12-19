// The dialogs around a level: intro, "New!" tips, pause, resume, level complete and level lost.
// Each takes the UI, the game (read only) and what each button should do.

import { RULES, STARS, levelKind } from './game/config.js';
import { progress } from './game/game.js';
import { coinsKeptOnLoss } from './game/outcome.js';
import { introLine, lossLine, winLine } from './game/speech.js';

/** tip: an unseen "New!" tip for this level; isTutorial: the guided first level. */
export function showLevelIntro(ui, game, { tip, isTutorial, onPlay, onMap }) {
  ui.showDialog({
    title: levelKind(game.level) === 'boss' ? `Boss level ${game.level}` : `Level ${game.level}`,
    speech: { mood: 'worried', text: introLine(game.level) },
    message: isTutorial ? 'Keep the dragons away from her:' : LEVEL_KIND_MESSAGES[levelKind(game.level)],
    details: isTutorial ? TUTORIAL_STEPS : [],
    tip,
    buttons: [
      { label: 'Play', style: 'go', onClick: onPlay },
      { label: 'Back to map', onClick: onMap },
    ],
  });
}

const LEVEL_KIND_MESSAGES = {
  normal: 'Free crates whose colours the dragons are showing. Wrong colours clog your slots.',
  boss: 'Boss level! Faster dragons and more crates. Boosters can help here.',
  breather: 'A calmer one: slower dragons and fewer crates.',
};

const TUTORIAL_STEPS = [
  '1. Tap a crate matching a dragon.',
  '2. It flies up as a cannon.',
  '3. Cannons fire at their colour.',
  'A glowing crate is a good move.',
];

/** A "New!" tip that pops up the first time something happens mid-level. */
export function showTip(ui, tip, onClose) {
  ui.showDialog({
    title: 'Quick tip',
    tip,
    buttons: [{ label: 'Got it', style: 'go', onClick: onClose }],
  });
}

export function showPause(ui, game, { settings, onContinue, onRestart, onToggleSound, onToggleMusic, onMap }) {
  ui.showDialog({
    title: 'Paused',
    message: `Level ${game.level}`,
    buttons: [
      { label: 'Continue', style: 'go', onClick: onContinue },
      { label: 'Restart', onClick: onRestart },
      { label: settings.isSoundOn ? 'Sound: on' : 'Sound: off', onClick: onToggleSound },
      { label: settings.isMusicOn ? 'Music: on' : 'Music: off', onClick: onToggleMusic },
      { label: 'Back to map', onClick: onMap },
    ],
  });
}

/** After the app was closed mid-level. Leaving costs nothing, like going back to the map. */
export function showResume(ui, game, { onContinue, onMap }) {
  ui.showDialog({
    title: `Carry on level ${game.level}?`,
    message: 'You left this level partway through.',
    details: [`${Math.round(progress(game) * 100)}% done`, describeHeartsLost(RULES.startingHearts - game.hearts)],
    buttons: [
      { label: 'Carry on', style: 'go', onClick: onContinue },
      { label: 'Back to map', onClick: onMap },
    ],
  });
}

export function showLevelComplete(ui, game, { onNext, onReplay, onMap }) {
  const { level, stars, hearts, coinsEarned } = game;
  ui.showDialog({
    title: `Level ${level} complete!`,
    stars: { earned: stars, max: STARS.max },
    speech: { mood: 'happy', text: winLine(level, stars === STARS.max) },
    message:
      stars === STARS.max
        ? 'Perfect rescue: not a scratch on her.'
        : 'She is safe. Replay without losing a heart for all three stars.',
    details: [{ countTo: coinsEarned, before: '+', after: ' coins' }, describeHeartsLost(RULES.startingHearts - hearts)],
    buttons: [
      { label: 'Next level', style: 'go', onClick: onNext },
      { label: 'Replay', onClick: onReplay },
      { label: 'Back to map', onClick: onMap },
    ],
  });
}

/** onContinue is null when the player can't continue (already did, or too few coins). */
export function showLevelLost(ui, game, { onContinue, onRetry, onMap }) {
  const cleared = Math.floor(progress(game) * 100);
  const kept = coinsKeptOnLoss(game);
  const continueButton = { label: `+1 heart for ${RULES.continueCost} coins`, style: 'go', onClick: onContinue };
  ui.showDialog({
    title: 'She needs help',
    speech: { mood: 'sad', text: lossLine(game.level) },
    message: 'The dragons got through. Free the colours the dragons are showing first.',
    details: [
      `You cleared ${cleared}% of the dragons`,
      kept > 0 ? `You keep ${kept} of the ${game.coinsEarned} coins you earned` : 'Same board, so you can plan ahead',
    ],
    buttons: [
      ...(onContinue ? [continueButton] : []),
      { label: 'Try again', style: 'retry', onClick: onRetry },
      { label: 'Back to map', onClick: onMap },
    ],
  });
}

function describeHeartsLost(count) {
  if (count === 0) return 'No hearts lost';
  return `${count} ${count === 1 ? 'heart' : 'hearts'} lost`;
}
