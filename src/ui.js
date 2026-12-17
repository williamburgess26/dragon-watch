// HTML overlays on top of the canvas: dialogs (pause, win, lose, level intro) and toasts.

const TOAST_TIME_MS = 1100;

export function createUi({ overlay, card, toast }) {
  let toastTimer = null;

  /** buttons: [{ label, style: 'go' | 'retry' | 'plain', onClick }] */
  function showDialog({ title, message, buttons }) {
    const heading = document.createElement('h2');
    heading.textContent = title;
    const body = document.createElement('p');
    body.textContent = message;
    const buttonElements = buttons.map(({ label, style = 'plain', onClick }) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = style;
      button.textContent = label;
      button.addEventListener('click', () => {
        hideDialog();
        onClick();
      });
      return button;
    });
    card.replaceChildren(heading, body, ...buttonElements);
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
