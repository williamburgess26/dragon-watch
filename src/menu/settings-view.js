// Settings: on/off switches for sound effects, music, vibration and colour symbols, and starting over.

import { toggleSetting } from '../game/meta.js';
import { canVibrate } from '../sound/haptics.js';
import { button, element } from './dom.js';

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
    element('p', { className: 'note', text: 'Your progress is saved on this device.' }),
    button('Start over', { className: 'danger', onClick: () => confirmStartOver(context) }),
  ]);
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
