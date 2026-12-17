// Short vibrations for the big moments, named like the sounds they go with.
// Only some phones let a web app vibrate (mostly Android); iPhone and iPad don't.

/** Patterns in milliseconds: buzz, pause, buzz... */
export const VIBRATIONS = {
  toggle: [15],
  launch: [12],
  blocked: [25],
  girlHit: [90, 50, 90],
  won: [40, 60, 40, 60, 140],
  lost: [250],
  booster: [30],
  denied: [20, 40, 20],
  jam: [60],
  danger: [40, 60, 40],
  ice: [40, 40, 40],
  reward: [30, 40, 60],
};

export function canVibrate() {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

export function vibrate(pattern) {
  if (canVibrate()) navigator.vibrate(pattern);
}
