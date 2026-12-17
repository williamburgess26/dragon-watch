// The daily prize wheel: one free spin a day. The extra spin for watching an ad is a stub.

import { COLORS, META } from '../game/config.js';
import { canSpin, spinWheel } from '../game/rewards.js';
import { button, describeReward, element } from './dom.js';

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
const WHEEL_RADIUS = 96; // in the wheel's own SVG units
const LABEL_RADIUS = 62;
const SPIN_TURNS = 5; // whole turns before landing, so it feels like a spin
const SPIN_MS = 3600; // matches the transition in menu.css
const SHORT_NAMES = { extraSlot: '+1 Slot', shuffle: 'Shuffle', freeze: 'Freeze', clearColor: 'Clear' };

export function buildSpinPanel({ meta, today, ui, refresh }) {
  const wheel = element('div', { className: 'wheel' }, [buildWheelFace()]);
  const isAvailable = canSpin(meta, today);
  const spinButton = button(isAvailable ? 'Spin!' : 'Next free spin tomorrow', {
    className: 'go',
    isDisabled: !isAvailable,
    onClick: () => {
      spinButton.disabled = true;
      const index = spinWheel(meta, today, Math.random);
      turnWheelTo(wheel, index);
      const prize = META.spinPrizes[index];
      setTimeout(
        () =>
          ui.showDialog({
            title: 'You won!',
            message: describeReward(prize),
            buttons: [{ label: 'Great', style: 'go', onClick: refresh }],
          }),
        prefersReducedMotion() ? 0 : SPIN_MS,
      );
    },
  });
  const adButton = button('Watch an ad for another spin', {
    onClick: () => ui.showToast('Ads are not set up yet'),
  });
  return element('section', { className: 'panel' }, [
    element('h2', { text: 'Daily spin' }),
    element('p', { text: 'One free spin every day. Land on coins or a booster.' }),
    element('div', { className: 'wheel-frame' }, [element('div', { className: 'wheel-pointer' }), wheel]),
    spinButton,
    adButton,
  ]);
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Spins so the middle of the winning wedge stops under the pointer at the top. */
function turnWheelTo(wheel, index) {
  const wedge = 360 / META.spinPrizes.length;
  const landing = 360 - (index * wedge + wedge / 2);
  wheel.style.transform = `rotate(${SPIN_TURNS * 360 + landing}deg)`;
}

function buildWheelFace() {
  const svg = document.createElementNS(SVG_NAMESPACE, 'svg');
  svg.setAttribute('viewBox', '-100 -100 200 200');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `Prize wheel: ${META.spinPrizes.map(describeReward).join(', ')}`);
  META.spinPrizes.forEach((prize, i) => svg.append(buildWedge(prize, i)));
  svg.append(svgElement('circle', { r: 16, class: 'wheel-hub' }));
  return svg;
}

function buildWedge(prize, index) {
  const wedge = 360 / META.spinPrizes.length;
  const start = index * wedge;
  const group = svgElement('g', {});
  const [x1, y1] = pointOnCircle(start, WHEEL_RADIUS);
  const [x2, y2] = pointOnCircle(start + wedge, WHEEL_RADIUS);
  const path = `M0 0 L${x1} ${y1} A${WHEEL_RADIUS} ${WHEEL_RADIUS} 0 0 1 ${x2} ${y2} Z`;
  group.append(svgElement('path', { d: path, fill: COLORS[index % COLORS.length].fill, class: 'wedge' }));
  const [labelX, labelY] = pointOnCircle(start + wedge / 2, LABEL_RADIUS);
  const label = svgElement('text', {
    x: labelX,
    y: labelY,
    class: 'wedge-label',
    transform: `rotate(${start + wedge / 2} ${labelX} ${labelY})`,
  });
  label.textContent = prize.coins ? String(prize.coins) : SHORT_NAMES[prize.booster];
  group.append(label);
  return group;
}

/** Angle in degrees clockwise from the top. */
function pointOnCircle(angle, radius) {
  const radians = ((angle - 90) * Math.PI) / 180;
  return [Math.cos(radians) * radius, Math.sin(radians) * radius];
}

function svgElement(tag, attributes) {
  const node = document.createElementNS(SVG_NAMESPACE, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  return node;
}
