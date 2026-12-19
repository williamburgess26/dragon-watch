// HTML overlays on top of the canvas: dialogs (pause, level intro, level complete,
// level lost, with the princess saying her line), toasts and the update banner.

import { drawPrincess } from './render/princess-art.js';

const TOAST_TIME_MS = 1100;
const TOAST_GAP_MS = 180; // lets one toast fade before the next appears
const COUNT_UP_DELAY_MS = 450; // lets the first star land first
const COUNT_UP_MS = 800;
const MAX_WAITING_TOASTS = 2; // older ones are dropped so messages never lag far behind
const STAR_POINTS = '12,1.5 15.1,8.3 22.5,9 16.9,14 18.5,21.3 12,17.6 5.5,21.3 7.1,14 1.5,9 8.9,8.3';
const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
const PORTRAIT_SIZE = 64; // CSS pixels

export function createUi({ overlay, card, toast, banner }) {
  const waitingToasts = [];
  let isToastShowing = false;

  /**
   * buttons: [{ label, style: 'go' | 'retry' | 'plain', onClick }]
   * stars: optional { earned, max } for the level-complete screen
   * details: optional short lines under the message. A line can be text, or
   *   { countTo, before, after } to count up from 0, such as '+' 57 ' coins'
   * tip: optional { title, text } shown in a "New!" box, for a mechanic seen for the first time
   * pictures: optional elements, such as rewards, that pop in under the title
   * steps: optional numbered lines of instructions, such as How to play
   */
  function showDialog({ title, message, buttons, stars, speech, details = [], tip, pictures = [], steps = [] }) {
    const heading = createText('h2', title);
    const parts = [heading];
    if (stars) parts.push(createStarRow(stars.earned, stars.max));
    if (pictures.length) parts.push(createPictureRow(pictures));
    if (speech) parts.push(createSpeech(speech));
    if (message) parts.push(createText('p', message));
    if (details.length) parts.push(createDetails(details));
    if (steps.length) parts.push(createSteps(steps));
    if (tip) parts.push(createTip(tip));
    const buttonElements = buttons.map((button) => createButton(button, hideDialog));
    card.replaceChildren(...parts, ...buttonElements);
    overlay.classList.add('open');
    buttonElements[0]?.focus();
  }

  function hideDialog() {
    overlay.classList.remove('open');
  }

  function isDialogOpen() {
    return overlay.classList.contains('open');
  }

  /** Toasts wait their turn instead of replacing each other. Repeats are skipped. */
  function showToast(message) {
    const isRepeat = (isToastShowing && toast.textContent === message) || waitingToasts.includes(message);
    if (isRepeat) return;
    waitingToasts.push(message);
    if (waitingToasts.length > MAX_WAITING_TOASTS) waitingToasts.shift();
    if (!isToastShowing) showNextToast();
  }

  function showNextToast() {
    const message = waitingToasts.shift();
    isToastShowing = message !== undefined;
    if (!isToastShowing) return;
    toast.textContent = message;
    toast.classList.add('open');
    setTimeout(() => {
      toast.classList.remove('open');
      setTimeout(showNextToast, TOAST_GAP_MS);
    }, TOAST_TIME_MS);
  }

  /** A button that stays until tapped, such as 'New version ready'. */
  function showBanner(message, onTap) {
    banner.textContent = message;
    banner.onclick = onTap;
    banner.hidden = false;
  }

  return { showDialog, isDialogOpen, showToast, showBanner };
}

function createText(tag, value) {
  const element = document.createElement(tag);
  element.textContent = value;
  return element;
}

function createButton({ label, style = 'plain', onClick }, hideDialog) {
  const button = createText('button', label);
  button.type = 'button';
  button.className = style;
  button.addEventListener('click', () => {
    hideDialog();
    onClick();
  });
  return button;
}

function createDetails(lines) {
  const list = document.createElement('ul');
  list.className = 'details';
  list.append(...lines.map((line) => (typeof line === 'string' ? createText('li', line) : createCounter(line))));
  return list;
}

function createSteps(lines) {
  const list = document.createElement('ol');
  list.className = 'steps';
  list.append(...lines.map((line) => createText('li', line)));
  return list;
}

/** A line whose number counts up after the stars have popped in. */
function createCounter({ countTo, before = '', after = '' }) {
  const line = createText('li', `${before}${countTo}${after}`);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || countTo <= 0) return line;
  line.textContent = `${before}0${after}`;
  const start = performance.now() + COUNT_UP_DELAY_MS;
  const tick = (time) => {
    const t = Math.min(1, Math.max(0, (time - start) / COUNT_UP_MS));
    line.textContent = `${before}${Math.round(countTo * t)}${after}`;
    if (t < 1 && line.isConnected) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return line;
}

function createPictureRow(pictures) {
  const row = document.createElement('div');
  row.className = 'reward-pictures';
  pictures.forEach((picture, index) => picture.style.setProperty('--pop-index', index));
  row.append(...pictures);
  return row;
}

/** The princess, drawn in the mood given, saying her line in a bubble beside her. */
function createSpeech({ mood, text }) {
  const row = document.createElement('div');
  row.className = 'speech';
  const portrait = document.createElement('canvas');
  portrait.width = PORTRAIT_SIZE * 2;
  portrait.height = PORTRAIT_SIZE * 2;
  portrait.setAttribute('aria-hidden', 'true');
  const ctx = portrait.getContext('2d');
  ctx.scale(2, 2);
  drawPrincess(ctx, PORTRAIT_SIZE / 2, PORTRAIT_SIZE * 0.62, PORTRAIT_SIZE * 0.34, { mood });
  const quote = createText('p', `“${text}”`);
  quote.className = 'quote';
  row.append(portrait, quote);
  return row;
}

function createTip({ title, text }) {
  const box = document.createElement('div');
  box.className = 'tip';
  const badge = createText('span', 'New!');
  badge.className = 'badge';
  box.append(badge, createText('strong', title), createText('p', text));
  return box;
}

export function createStarRow(earned, max) {
  const row = document.createElement('div');
  row.className = 'stars';
  row.setAttribute('role', 'img');
  row.setAttribute('aria-label', `${earned} of ${max} stars`);
  for (let i = 0; i < max; i++) row.append(createStar(i < earned, i));
  return row;
}

function createStar(isEarned, index) {
  const svg = document.createElementNS(SVG_NAMESPACE, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.classList.add('star');
  if (isEarned) svg.classList.add('earned');
  svg.style.setProperty('--star-index', index); // staggers the pop-in, one star after another
  const shape = document.createElementNS(SVG_NAMESPACE, 'polygon');
  shape.setAttribute('points', STAR_POINTS);
  svg.append(shape);
  return svg;
}
