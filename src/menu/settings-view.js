// Settings: on/off switches for sound effects and vibration.

import { toggleSetting } from '../game/meta.js';
import { canVibrate } from '../sound/haptics.js';
import { element } from './dom.js';

const SWITCHES = [
  { name: 'isSoundOn', label: 'Sound effects', note: 'Crates, cannons, dragons and rewards.' },
  {
    name: 'isVibrationOn',
    label: 'Vibration',
    note: 'A buzz for hits, wins and mistakes.',
    isAvailable: canVibrate,
    unavailableNote: "This device can't vibrate from a web app. iPhone and iPad don't allow it.",
  },
];

export function buildSettingsPanel(context) {
  return element('section', { className: 'panel' }, [
    element('h2', { text: 'Settings' }),
    element('ul', { className: 'settings' }, SWITCHES.map((setting) => buildSwitchRow(setting, context))),
  ]);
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
    refresh();
  });
  const text = element('div', { className: 'setting-text' }, [
    element('span', { className: 'setting-name', text: label }),
    element('span', { className: 'setting-note', text: isAvailableHere ? note : unavailableNote }),
  ]);
  return element('li', { className: 'setting' }, [text, toggle]);
}
