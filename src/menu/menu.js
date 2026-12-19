// The screens around the levels: a top bar with coins and tabs, the home screen (just the
// current level), the past-levels map, daily spin, sign-in rewards, shop and settings.

import { hasReadyChest, openChest } from '../game/chests.js';
import { canSpin, signInRewardDue } from '../game/rewards.js';
import { button, coinPicture, describeReward, element, rewardPicture, svgElement } from './dom.js';
import { buildHome } from './home-view.js';
import { buildMap } from './map-view.js';
import { buildRewardsPanel } from './rewards-view.js';
import { buildSettingsPanel } from './settings-view.js';
import { buildShopPanel } from './shop-view.js';
import { buildSpinPanel } from './spin-view.js';

const COIN_SIZE = 18;
const GEAR_TEETH = 8;
const REWARD_PICTURE_SIZE = 56;

const SCREENS = {
  home: {
    label: 'Play',
    build: (context) => buildHome({ ...context, openPastLevels: () => context.open('map') }),
    hasNews: ({ meta }) => hasReadyChest(meta),
  },
  // Past levels: not a tab, opened from the home screen, with a way back.
  map: { label: 'Past levels', isHidden: true, build: buildPastLevels },
  spin: { label: 'Spin', build: buildSpinPanel, hasNews: ({ meta, today }) => canSpin(meta, today) },
  rewards: { label: 'Rewards', build: buildRewardsPanel, hasNews: ({ meta, today }) => signInRewardDue(meta, today) !== null },
  shop: { label: 'Shop', build: buildShopPanel },
  settings: { label: 'Settings', build: buildSettingsPanel, hasIcon: true },
};

/**
 * getMeta() is read on every render, so it always shows the latest progress.
 * onPlay(level) starts a level; onStartOver() replaces progress with a fresh start.
 */
export function createMenu({ root, ui, feedback, getMeta, onPlay, onStartOver }) {
  let screen = 'home';
  let shownFurthest = null; // the furthest level when the map was last shown, to spot a new unlock

  /** isNewScreen slides the panel in; a refresh of the same screen (a switch, a claim) doesn't. */
  function render({ isNewScreen = false } = {}) {
    const refresh = () => render();
    const meta = getMeta();
    const justUnlocked = screen === 'home' || screen === 'map' ? noteUnlock(meta) : null;
    const context = { meta, today: getToday(), ui, feedback, refresh, play, open, startOver, justUnlocked, onOpenChest };
    const className = isNewScreen ? 'menu-body entering' : 'menu-body';
    const body = element('div', { className }, [SCREENS[screen].build(context)]);
    root.replaceChildren(buildTopBar(context), body);
    root.querySelector('.map-stop.current')?.scrollIntoView({ block: 'center' });
  }

  function buildTopBar(context) {
    const shownTab = screen === 'map' ? 'home' : screen;
    const tabs = Object.entries(SCREENS)
      .filter(([, { isHidden }]) => !isHidden)
      .map(([name, { label, hasNews, hasIcon }]) => {
        const className = ['tab', name === shownTab && 'active', hasIcon && 'icon-tab'].filter(Boolean).join(' ');
        const tab = button(hasIcon ? '' : label, { className, onClick: () => open(name) });
        if (hasIcon) {
          tab.setAttribute('aria-label', label);
          tab.append(gearIcon());
        }
        if (hasNews?.(context)) tab.append(element('span', { className: 'news-dot', attributes: { 'aria-label': 'new' } }));
        return tab;
      });
    const coins = element('span', { className: 'coin-pill' }, [coinPicture(COIN_SIZE), String(context.meta.coins)]);
    return element('header', { className: 'menu-bar' }, [coins, element('nav', { className: 'tabs' }, tabs)]);
  }

  /** The level a win opened since home or the map was last shown, once, or null. */
  function noteUnlock(meta) {
    const isNew = shownFurthest !== null && meta.furthestLevel > shownFurthest;
    shownFurthest = meta.furthestLevel;
    if (isNew) feedback.play('unlock');
    return isNew ? meta.furthestLevel : null;
  }

  function onOpenChest(chapter) {
    const rewards = openChest(getMeta(), chapter);
    if (!rewards) return;
    feedback.play('reward');
    ui.showDialog({
      title: 'Star chest!',
      message: rewards.map(describeReward).join(' and '),
      pictures: rewards.map((reward) => rewardPicture(reward, REWARD_PICTURE_SIZE)),
      buttons: [{ label: 'Great', style: 'go', onClick: () => render() }],
    });
  }

  function open(name) {
    screen = name;
    render({ isNewScreen: true });
  }

  /** Shows the home screen. On opening the app, an unclaimed sign-in reward comes first. */
  function show({ offerSignIn = false } = {}) {
    const isRewardDue = signInRewardDue(getMeta(), getToday()) !== null;
    screen = offerSignIn && isRewardDue ? 'rewards' : 'home';
    root.hidden = false;
    render({ isNewScreen: true });
  }

  function startOver() {
    onStartOver();
    shownFurthest = null;
    open('home');
  }

  function play(level) {
    root.hidden = true;
    onPlay(level);
  }

  return { show, isOpen: () => !root.hidden };
}

/** The map of every level so far, for replays and star chests, with a button back home. */
function buildPastLevels(context) {
  const back = button('‹ Back', { className: 'back-home', onClick: () => context.open('home') });
  return element('div', { className: 'past-levels-screen' }, [back, buildMap({ ...context, onPick: context.play })]);
}

/** Today's local date as 'YYYY-MM-DD', for the daily spin and sign-in rewards. */
function getToday() {
  const now = new Date();
  const twoDigits = (value) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${twoDigits(now.getMonth() + 1)}-${twoDigits(now.getDate())}`;
}

function gearIcon() {
  const gear = svgElement('svg', { viewBox: '-12 -12 24 24', class: 'gear', 'aria-hidden': 'true' });
  for (let i = 0; i < GEAR_TEETH; i++) {
    const angle = (360 / GEAR_TEETH) * i;
    gear.append(svgElement('rect', { x: -2.3, y: -11, width: 4.6, height: 6, rx: 1, transform: `rotate(${angle})` }));
  }
  gear.append(svgElement('circle', { r: 7.5 }), svgElement('circle', { r: 3, class: 'gear-hole' }));
  return gear;
}
