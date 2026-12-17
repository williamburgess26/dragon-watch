// What happens after a level ends: carrying on after a loss, and the coins a loss keeps.

import { DRAGON, RULES } from './config.js';
import { isDefeated } from './dragon.js';
import { emit } from './events.js';

export function canContinue(game) {
  return game.status === 'lost' && game.continuesUsed < RULES.continuesPerAttempt;
}

/**
 * Pays for one heart back and pushes the dragons away so the player has a moment.
 * Returns 'continued' | 'not-enough-coins' | 'no-continues-left'.
 */
export function continueLevel(game) {
  if (!canContinue(game)) return 'no-continues-left';
  if (game.coins < RULES.continueCost) return 'not-enough-coins';
  game.coins -= RULES.continueCost;
  game.continuesUsed += 1;
  game.hearts = 1;
  game.status = 'playing';
  for (const dragon of game.dragons) {
    if (!isDefeated(dragon)) dragon.head -= DRAGON.knockback;
  }
  emit(game, 'continued');
  return 'continued';
}

/** Coins a lost attempt keeps: a share of what it earned. Spending in it is still undone. */
export function coinsKeptOnLoss(game) {
  return Math.floor(game.coinsEarned * RULES.lossCoinShare);
}
