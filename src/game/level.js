// Level generation: the crate pile (see pile.js) and the colours of each dragon's segments.

import { BOARDS, CRATE_SHOTS, levelSettings } from './config.js';
import { clearingWaves, pushFromTunnels } from './board.js';
import { hideCrates } from './mystery.js';
import { boardKind, buildPile } from './pile.js';
import { randomInt, shuffle } from './util.js';

/**
 * Builds a level: the board kind and its pile, plus the colours of each dragon's segments.
 * Shots always add up to segments, so every level can be won.
 */
export function createLevel(level, random = Math.random, dragonCount = 2) {
  const settings = pileSettings(levelSettings(level), level);
  const { grid, tunnels, crates } = buildPile(settings, random);
  assignColors(crates, settings.colorCount, random);
  assignShots(crates, level, random);
  const order = freeingOrder(grid, tunnels, random);
  pushFromTunnels(grid, tunnels);
  hideCrates(grid, tunnels, level);
  return { settings, grid, tunnels, crates, dragonColors: dealSegments(order, dragonCount) };
}

/** The level's settings with its board kind: two layers on stacked boards, one otherwise. */
function pileSettings(settings, level) {
  const board = boardKind(level, settings.kind);
  const hasStacks = board === 'stacked' || board === 'mixed';
  return { ...settings, board, layerCount: hasStacks ? 2 : 1, stackShare: hasStacks ? settings.stackShare : 0 };
}

/** Spreads colours evenly across crates, in random order. */
function assignColors(crates, colorCount, random) {
  const colors = shuffle(
    crates.map((_, i) => i % colorCount),
    random,
  );
  crates.forEach((crate, i) => {
    crate.color = colors[i];
  });
}

/** How many shots each crate's cannon gets: all the same on early levels, then a mix. */
function assignShots(crates, level, random) {
  const choices = level >= CRATE_SHOTS.bigFrom ? CRATE_SHOTS.bigMix : CRATE_SHOTS.mix;
  for (const crate of crates) {
    crate.shots = level >= CRATE_SHOTS.mixFrom ? choices[randomInt(choices.length, random)] : CRATE_SHOTS.plain;
  }
}

/**
 * The crates roughly in the order they come free: by clearing wave, give or take
 * BOARDS.orderSpread waves, so the dragon's front colours are mostly in reach early.
 */
function freeingOrder(grid, tunnels, random) {
  const { waves } = clearingWaves(grid, tunnels);
  const keyed = waves.flatMap((wave, index) => wave.map((crate) => ({ crate, key: index + random() * BOARDS.orderSpread })));
  return keyed.sort((a, b) => a.key - b.key).map(({ crate }) => crate);
}

/** Each crate, in order, adds one run of segments in its colour, one per shot, so total shots always equal total segments. */
function dealSegments(crates, dragonCount) {
  const dragons = Array.from({ length: dragonCount }, () => []);
  crates.forEach((crate, i) => {
    for (let s = 0; s < crate.shots; s++) dragons[i % dragonCount].push(crate.color);
  });
  return dragons;
}
