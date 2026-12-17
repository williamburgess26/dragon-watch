// Daily rewards: one free spin of the prize wheel per day, and a 7-day sign-in streak.
// Days are 'YYYY-MM-DD' strings passed in by the caller, so the rules never read the clock.

import { META } from './config.js';
import { grantReward } from './meta.js';
import { randomInt } from './util.js';

const MILLISECONDS_PER_DAY = 86_400_000;

/** Whole days between two 'YYYY-MM-DD' dates (later minus earlier). */
export function daysBetween(earlier, later) {
  const toDayNumber = (day) => {
    const [year, month, date] = day.split('-').map(Number);
    return Date.UTC(year, month - 1, date) / MILLISECONDS_PER_DAY;
  };
  return toDayNumber(later) - toDayNumber(earlier);
}

export function canSpin(meta, today) {
  return meta.lastSpinDay !== today;
}

/** Spins the wheel: returns the winning prize index (already granted), or null if used today. */
export function spinWheel(meta, today, random) {
  if (!canSpin(meta, today)) return null;
  const index = randomInt(META.spinPrizes.length, random);
  meta.lastSpinDay = today;
  grantReward(meta, META.spinPrizes[index]);
  return index;
}

function isStreakAlive(meta, today) {
  return meta.signIn.lastDay !== null && daysBetween(meta.signIn.lastDay, today) === 1;
}

/** Which sign-in reward is due today (0-based), or null if today's is already claimed. */
export function signInRewardDue(meta, today) {
  if (meta.signIn.lastDay === today) return null;
  const streak = isStreakAlive(meta, today) ? meta.signIn.streak : 0;
  return streak % META.signInRewards.length;
}

/** Claims today's sign-in reward. Missing a day starts the streak again from day 1. */
export function claimSignIn(meta, today) {
  const index = signInRewardDue(meta, today);
  if (index === null) return null;
  const streak = isStreakAlive(meta, today) ? meta.signIn.streak : 0;
  meta.signIn = { lastDay: today, streak: streak + 1 };
  grantReward(meta, META.signInRewards[index]);
  return index;
}
