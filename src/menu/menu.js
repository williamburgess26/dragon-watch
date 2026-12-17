// The home screen around the levels: a top bar with coins and tabs, and the map,
// daily spin, sign-in rewards, shop and settings screens.

import { canSpin, signInRewardDue } from '../game/rewards.js';
import { button, coinPicture, element, svgElement } from './dom.js';
import { buildMap } from './map-view.js';
import { buildRewardsPanel } from './rewards-view.js';
import { buildSettingsPanel } from './settings-view.js';
import { buildShopPanel } from './shop-view.js';
import { buildSpinPanel } from './spin-view.js';

const COIN_SIZE = 18;
const GEAR_TEETH = 8;

const SCREENS = {
  map: { label: 'Map', build: ({ meta, play }) => buildMap(meta, play) },
  spin: { label: 'Spin', build: buildSpinPanel, hasNews: ({ meta, today }) => canSpin(meta, today) },
  rewards: { label: 'Rewards', build: buildRewardsPanel, hasNews: ({ meta, today }) => signInRewardDue(meta, today) !== null },
  shop: { label: 'Shop', build: buildShopPanel },
  settings: { label: 'Settings', build: buildSettingsPanel, hasIcon: true },
};

/** getMeta and getToday are read on every render; onPlay(level) starts a level. */
export function createMenu({ root, ui, feedback, getMeta, getToday, onPlay }) {
  let screen = 'map';

  function render() {
    const context = { meta: getMeta(), today: getToday(), ui, feedback, refresh: render, play };
    const body = element('div', { className: 'menu-body' }, [SCREENS[screen].build(context)]);
    root.replaceChildren(buildTopBar(context), body);
    root.querySelector('.map-stop.current')?.scrollIntoView({ block: 'center' });
  }

  function buildTopBar(context) {
    const tabs = Object.entries(SCREENS).map(([name, { label, hasNews, hasIcon }]) => {
      const className = ['tab', name === screen && 'active', hasIcon && 'icon-tab'].filter(Boolean).join(' ');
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

function gearIcon() {
  const gear = svgElement('svg', { viewBox: '-12 -12 24 24', class: 'gear', 'aria-hidden': 'true' });
  for (let i = 0; i < GEAR_TEETH; i++) {
    const angle = (360 / GEAR_TEETH) * i;
    gear.append(svgElement('rect', { x: -2.3, y: -11, width: 4.6, height: 6, rx: 1, transform: `rotate(${angle})` }));
  }
  gear.append(svgElement('circle', { r: 7.5 }), svgElement('circle', { r: 3, class: 'gear-hole' }));
  return gear;
}
