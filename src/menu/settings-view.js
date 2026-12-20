// Settings: on/off switches for sound effects, music, vibration and colour symbols,
// How to play, the version number, and starting over.

import { toggleSetting } from '../game/meta.js';
import { APP_VERSION } from '../version.js';
import { canVibrate } from '../sound/haptics.js';
import { button, element } from './dom.js';

// One short line per idea, in the order a new player meets them.
const HOW_TO_PLAY = [
  'Tap a crate to send it out the way its arrow points. It only goes if nothing is in its way.',
  'Any crate in the way blocks, and diagonal crates can\'t squeeze between corners. Only the top crate of a stack can move.',
  'Tunnels push out their next crate whenever the space at their mouth is clear.',
  'Black mystery crates show their colour and shots once their way out is clear.',
  'Each crate becomes a cannon that shoots dragon segments of its colour.',
  'Clear every segment before a dragon reaches the girl. Each one that reaches her costs a heart.',
  "Win with all 3 hearts for 3 stars. Stars fill each chapter's star chest.",
  'Stuck? Wait a moment and a good crate glows. Boosters help too.',
];

const SWITCHES = [
  { name: 'isSoundOn', label: 'Sound effects', note: 'Crates, cannons, dragons and rewards.' },
  { name: 'isMusicOn', label: 'Music', note: 'A light tune on the menus and in levels.' },
  {
    name: 'isVibrationOn',
    label: 'Vibration',
    note: 'A buzz for hits, wins and mistakes.',
    isAvailable: canVibrate,
    unavailableNote: "This device can't vibrate from a web app. iPhone and iPad don't allow it.",
  },
  { name: 'showSymbols', label: 'Colour symbols', note: 'A shape for each colour on crates, cannons and dragons.' },
];

export function buildSettingsPanel(context) {
  return element('section', { className: 'panel' }, [
    element('h2', { text: 'Settings' }),
    element('ul', { className: 'settings' }, SWITCHES.map((setting) => buildSwitchRow(setting, context))),
    button('How to play', { onClick: () => showHowToPlay(context) }),
    element('p', { className: 'note', text: 'Your progress is saved on this device.' }),
    button('Start over', { className: 'danger', onClick: () => confirmStartOver(context) }),
    element('p', { className: 'version', text: `Dragon Watch, version ${APP_VERSION}` }),
  ]);
}

function showHowToPlay({ ui }) {
  ui.showDialog({
    title: 'How to play',
    steps: HOW_TO_PLAY,
    buttons: [{ label: 'Got it', style: 'go', onClick: () => {} }],
  });
}

function confirmStartOver({ ui, startOver }) {
  ui.showDialog({
    title: 'Start over?',
    message: "This clears your levels, stars, coins, boosters and sign-in streak. It can't be undone.",
    buttons: [
      { label: 'Keep my progress', style: 'go', onClick: () => {} },
      { label: 'Start over', style: 'retry', onClick: startOver },
    ],
  });
}

function buildSwitchRow(setting, { meta, feedback, refresh }) {
  const { name, label, note, isAvailable = () => true, unavailableNote } = setting;
  const isAvailableHere = isAvailable();
  const isOn = isAvailableHere && meta.settings[name];
  const toggle = element(
    'button',
    { className: 'switch', attributes: { type: 'button', role: 'switch', 'aria-checked': String(isOn), 'aria-label': label } },
    [element('span', { className: 'switch-knob' })],
  );
  toggle.disabled = !isAvailableHere;
  toggle.addEventListener('click', () => {
    toggleSetting(meta, name);
    feedback.play('toggle'); // heard or felt only when the switch was turned on
    feedback.syncMusic();
    refresh();
  });
  const text = element('div', { className: 'setting-text' }, [
    element('span', { className: 'setting-name', text: label }),
    element('span', { className: 'setting-note', text: isAvailableHere ? note : unavailableNote }),
  ]);
  return element('li', { className: 'setting' }, [text, toggle]);
}
