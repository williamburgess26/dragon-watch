// The home screen around the levels: a top bar with coins and tabs, and the map,
// daily spin, sign-in rewards and shop screens.

import { canSpin, signInRewardDue } from '../game/rewards.js';
import { button, coinPicture, element } from './dom.js';
import { buildMap } from './map-view.js';
import { buildRewardsPanel } from './rewards-view.js';
import { buildShopPanel } from './shop-view.js';
import { buildSpinPanel } from './spin-view.js';

const COIN_SIZE = 18;

const SCREENS = {
  map: { label: 'Map', build: ({ meta, play }) => buildMap(meta, play) },
  spin: { label: 'Spin', build: buildSpinPanel, hasNews: ({ meta, today }) => canSpin(meta, today) },
  rewards: { label: 'Rewards', build: buildRewardsPanel, hasNews: ({ meta, today }) => signInRewardDue(meta, today) !== null },
  shop: { label: 'Shop', build: buildShopPanel },
};

/** getMeta and getToday are read on every render; onPlay(level) starts a level. */
export function createMenu({ root, ui, getMeta, getToday, onPlay }) {
  let screen = 'map';

  function render() {
    const context = { meta: getMeta(), today: getToday(), ui, refresh: render, play };
    const body = element('div', { className: 'menu-body' }, [SCREENS[screen].build(context)]);
    root.replaceChildren(buildTopBar(context), body);
    root.querySelector('.map-stop.current')?.scrollIntoView({ block: 'center' });
  }

  function buildTopBar(context) {
    const tabs = Object.entries(SCREENS).map(([name, { label, hasNews }]) => {
      const tab = button(label, { className: name === screen ? 'tab active' : 'tab', onClick: () => open(name) });
      if (hasNews?.(context)) tab.append(element('span', { className: 'news-dot', attributes: { 'aria-label': 'new' } }));
      return tab;
    });
    const coins = element('span', { className: 'coin-pill' }, [coinPicture(COIN_SIZE), String(context.meta.coins)]);
    return element('header', { className: 'menu-bar' }, [coins, element('nav', { className: 'tabs' }, tabs)]);
  }

  function open(name) {
    screen = name;
    render();
  }

  /** Shows the home screen. On opening the app, an unclaimed sign-in reward comes first. */
  function show({ offerSignIn = false } = {}) {
    const isRewardDue = signInRewardDue(getMeta(), getToday()) !== null;
    screen = offerSignIn && isRewardDue ? 'rewards' : 'map';
    root.hidden = false;
    render();
  }

  function play(level) {
    root.hidden = true;
    onPlay(level);
  }

  return { show, isOpen: () => !root.hidden };
}
