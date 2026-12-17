// Page-wide moments main.js reacts to: any button pressed, and the app being hidden
// (switched away from, locked or closed).

export function watchPage({ root, onButton, onHide }) {
  root.addEventListener('click', (event) => {
    if (event.target.closest('button')) onButton();
  });
  window.addEventListener('pagehide', onHide);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) onHide();
  });
}
