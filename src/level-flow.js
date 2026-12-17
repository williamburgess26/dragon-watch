// A level from start to finish: intro, play, pause, restart, win, loss and back to the map.
// A level starts from the saved coins and boosters, and only a win writes back (settleWin),
// so a loss, a restart or leaving for the map costs nothing.

import { HINTS } from './game/config.js';
import { createGame } from './game/game.js';
import { markTipSeen, settleWin, toggleSetting } from './game/meta.js';
import { TUTORIAL_TIP, eventTip, levelTip } from './game/tips.js';
import { showLevelComplete, showLevelIntro, showLevelLost, showPause, showTip } from './level-dialogs.js';
import { createEffects } from './render/effects.js';

/** session is main.js's shared state; loop.wake() restarts drawing; showMenu() opens the map. */
export function createLevelFlow({ session, ui, feedback, loop, showMenu, saveProgress }) {
  function startLevel(level, { showIntro = true } = {}) {
    const { meta } = session;
    const isTutorial = isTutorialLevel(level);
    const hintDelay = isTutorial ? HINTS.tutorialDelay : HINTS.idleDelay;
    session.game = createGame(level, meta.coins, { boosterStock: meta.boosterStock, hintDelay });
    session.effects = createEffects();
    session.paused = true;
    loop.wake(); // draws the new board, even behind the intro dialog
    if (!showIntro) return resume();
    const tip = levelTip(level, meta.seenTips);
    showLevelIntro(ui, session.game, {
      tip,
      isTutorial,
      onPlay: () => {
        if (tip) seeTip(tip.id);
        resume();
      },
      onMap: showMap,
    });
  }

  /** Level 1 guides the player until they have won it once. */
  function isTutorialLevel(level) {
    return level === 1 && !session.meta.seenTips.includes(TUTORIAL_TIP);
  }

  function seeTip(id) {
    markTipSeen(session.meta, id);
    saveProgress();
  }

  /** The first ice storm, jammed cannon or full cannon bar pauses for a short tip. */
  function noteEvent(type) {
    const tip = eventTip(type, session.meta.seenTips);
    if (!tip || session.paused || session.game.status !== 'playing') return;
    seeTip(tip.id);
    session.paused = true;
    showTip(ui, tip, resume);
  }

  function resume() {
    session.paused = false;
    loop.wake();
  }

  function restart() {
    startLevel(session.game.level, { showIntro: false });
  }

  function pause() {
    session.paused = true;
    showPause(ui, session.game, {
      isSoundOn: session.meta.settings.isSoundOn,
      onContinue: resume,
      onRestart: restart,
      onToggleSound: toggleSound,
      onMap: showMap,
    });
  }

  function toggleSound() {
    toggleSetting(session.meta, 'isSoundOn');
    feedback.play('toggle');
    pause(); // shows the dialog again with the new label
  }

  function showMap() {
    session.paused = true;
    showMenu();
  }

  function handleWin() {
    settleWin(session.meta, session.game);
    saveProgress();
    const { level } = session.game;
    showLevelComplete(ui, session.game, {
      onNext: () => startLevel(level + 1),
      onReplay: restart,
      onMap: showMap,
    });
  }

  function handleLoss() {
    showLevelLost(ui, session.game, { onRetry: restart, onMap: showMap });
  }

  return { startLevel, pause, noteEvent, handleWin, handleLoss };
}
