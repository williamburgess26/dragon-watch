// Small DOM helpers shared by the menu screens: elements, booster and coin pictures,
// and plain-words descriptions of rewards.

import { BOOSTER_NAMES } from '../game/boosters.js';
import { drawBoosterIcon } from '../render/boosters-view.js';

const MAX_PIXEL_RATIO = 2;
const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

/** element('div', { className, text, attributes }, [children]) */
export function element(tag, { className, text, attributes = {} } = {}, children = []) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  node.append(...children);
  return node;
}

export function svgElement(tag, attributes = {}) {
  const node = document.createElementNS(SVG_NAMESPACE, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  return node;
}

export function button(label, { className, onClick, isDisabled = false } = {}) {
  const node = element('button', { className, text: label, attributes: { type: 'button' } });
  node.disabled = isDisabled;
  node.addEventListener('click', onClick);
  return node;
}

/** The same round booster button the game draws, as a small canvas. */
export function boosterPicture(kind, size) {
  const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
  const canvas = element('canvas', { className: 'picture', attributes: { 'aria-hidden': 'true' } });
  canvas.width = size * ratio;
  canvas.height = size * ratio;
  canvas.style.width = `${size}px`;
  canvas.style.height = `${size}px`;
  const ctx = canvas.getContext('2d');
  ctx.scale(ratio, ratio);
  drawBoosterIcon(ctx, kind, size / 2, size / 2, size / 2 - 2);
  return canvas;
}

export function coinPicture(size) {
  const coin = element('span', { className: 'picture coin', attributes: { 'aria-hidden': 'true' } });
  coin.style.width = `${size}px`;
  coin.style.height = `${size}px`;
  return coin;
}

export function rewardPicture(reward, size) {
  return reward.booster ? boosterPicture(reward.booster, size) : coinPicture(size);
}

export function describeReward(reward) {
  if (reward.coins) return `${reward.coins} coins`;
  return reward.count === 1 ? BOOSTER_NAMES[reward.booster] : `${reward.count} × ${BOOSTER_NAMES[reward.booster]}`;
}
