// HTML overlays on top of the canvas: dialogs (pause, level intro, level complete,
// level lost) and toasts.

const TOAST_TIME_MS = 1100;
const STAR_POINTS = '12,1.5 15.1,8.3 22.5,9 16.9,14 18.5,21.3 12,17.6 5.5,21.3 7.1,14 1.5,9 8.9,8.3';
const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

export function createUi({ overlay, card, toast }) {
  let toastTimer = null;

  /**
   * buttons: [{ label, style: 'go' | 'retry' | 'plain', onClick }]
   * stars: optional { earned, max } for the level-complete screen
   * details: optional short lines under the message, such as coins earned
   */
  function showDialog({ title, message, buttons, stars, details = [] }) {
    const heading = createText('h2', title);
    const parts = [heading];
    if (stars) parts.push(createStarRow(stars.earned, stars.max));
    parts.push(createText('p', message));
    if (details.length) parts.push(createDetails(details));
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

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('open');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('open'), TOAST_TIME_MS);
  }

  return { showDialog, isDialogOpen, showToast };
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
  list.append(...lines.map((line) => createText('li', line)));
  return list;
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
