// A level from start to finish: intro, play, pause, restart, win, loss and back to the map.
// A level starts from the saved coins and boosters, and only a win writes back (settleWin),
// so a loss, a restart or leaving for the map costs nothing.

import { HINTS, RULES } from './game/config.js';
import { createGame } from './game/game.js';
import { markTipSeen, settleLoss, settleWin, toggleSetting } from './game/meta.js';
import { canContinue, continueLevel } from './game/outcome.js';
import { TUTORIAL_TIP, eventTip, levelTip } from './game/tips.js';
import { showLevelComplete, showLevelIntro, showLevelLost, showPause, showResume, showTip } from './level-dialogs.js';
import { startCry } from './game/speech.js';
import { applyEvent, createEffects } from './render/effects.js';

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
    if (!showIntro) return beginPlay();
    const tip = levelTip(level, meta.seenTips);
    showLevelIntro(ui, session.game, {
      tip,
      isTutorial,
      onPlay: () => {
        if (tip) seeTip(tip.id);
        beginPlay();
      },
      onMap: showMap,
    });
  }

  /** Level 1 guides the player until they have won it once. */
  /** A level saved when the app closed mid-play: carry on, or leave it for the home screen. */
  function offerResume(game, showHome) {
    session.game = game;
    session.effects = createEffects();
    session.paused = true;
    loop.wake();
    showResume(ui, game, {
      onContinue: resume,
      onMap: () => {
        showHome();
        saveProgress(); // forgets the saved level
      },
    });
  }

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

  /** Play starts with the princess crying out for help. */
  function beginPlay() {
    applyEvent(session.effects, { type: 'say', text: startCry(session.game.level) });
    resume();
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
      settings: session.meta.settings,
      onContinue: resume,
      onRestart: restart,
      onToggleSound: () => toggle('isSoundOn'),
      onToggleMusic: () => toggle('isMusicOn'),
      onMap: showMap,
    });
  }

  function toggle(name) {
    toggleSetting(session.meta, name);
    feedback.play('toggle');
    feedback.syncMusic();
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

  /** The coins a loss keeps are added when the player leaves the lost screen, not if they continue. */
  function handleLoss() {
    const { game } = session;
    const isAffordable = game.coins >= RULES.continueCost;
    showLevelLost(ui, game, {
      onContinue: canContinue(game) && isAffordable ? carryOn : null,
      onRetry: () => leaveLostLevel(restart),
      onMap: () => leaveLostLevel(showMap),
    });
  }

  function carryOn() {
    continueLevel(session.game);
    resume();
  }

  function leaveLostLevel(next) {
    settleLoss(session.meta, session.game);
    saveProgress();
    next();
  }

  return { startLevel, offerResume, pause, noteEvent, handleWin, handleLoss };
}
