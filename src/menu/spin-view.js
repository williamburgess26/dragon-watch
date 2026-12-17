// The daily prize wheel: one free spin a day. The extra spin for watching an ad is a stub.

import { COLORS, META } from '../game/config.js';
import { canSpin, spinWheel } from '../game/rewards.js';
import { startCountdown } from './countdown.js';
import { button, describeReward, element, rewardPicture, svgElement } from './dom.js';

const WHEEL_RADIUS = 96; // in the wheel's own SVG units
const LABEL_RADIUS = 62;
const SPIN_TURNS = 5; // whole turns before landing, so it feels like a spin
const SPIN_MS = 3600; // matches the transition in menu.css
const REWARD_PICTURE_SIZE = 56;
const SHORT_NAMES = { extraSlot: '+1 Slot', shuffle: 'Shuffle', freeze: 'Freeze', clearColor: 'Clear' };

export function buildSpinPanel({ meta, today, ui, feedback, refresh }) {
  const wheel = element('div', { className: 'wheel' }, [buildWheelFace()]);
  const isAvailable = canSpin(meta, today);
  const spinButton = button('Spin!', {
    className: 'go',
    isDisabled: !isAvailable,
    onClick: () => {
      spinButton.disabled = true;
      const index = spinWheel(meta, today, Math.random);
      turnWheelTo(wheel, index);
      const isAnimated = !prefersReducedMotion();
      if (isAnimated) feedback.play('spin');
      const prize = META.spinPrizes[index];
      setTimeout(() => {
        feedback.play('reward');
        ui.showDialog({
          title: 'You won!',
          message: describeReward(prize),
          pictures: [rewardPicture(prize, REWARD_PICTURE_SIZE)],
          buttons: [{ label: 'Great', style: 'go', onClick: refresh }],
        });
      }, isAnimated ? SPIN_MS : 0);
    },
  });
  if (!isAvailable) startCountdown(spinButton, (left) => `Next free spin in ${left}`, refresh);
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
  const svg = svgElement('svg', {
    viewBox: '-100 -100 200 200',
    role: 'img',
    'aria-label': `Prize wheel: ${META.spinPrizes.map(describeReward).join(', ')}`,
  });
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
