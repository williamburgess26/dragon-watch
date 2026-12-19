// Level generation: the crate pile and the colours of each dragon's segments.

import { CRATE_SHOTS, GRID, levelSettings } from './config.js';
import { DIRECTIONS, createGrid, isPathClear } from './board.js';
import { randomInt, shuffle } from './util.js';

/**
 * Builds a level: the crate pile plus the colours of each dragon's segments.
 *
 * Crates are placed one at a time, either on an empty cell or on top of a stack,
 * and only where their arrow path is clear of the crates already placed. Removing
 * them in reverse order puts the board back exactly as it was when each crate
 * went down, so every crate can leave in turn and every level can be cleared.
 */
export function createLevel(level, random = Math.random, dragonCount = 2) {
  const settings = levelSettings(level);
  const grid = createGrid();
  const crates = placeCrates(grid, settings.crateCount, settings, random);
  assignColors(crates, settings.colorCount, random);
  assignShots(crates, level, random);
  return { settings, grid, crates, dragonColors: dealSegments(crates, random, dragonCount) };
}

/**
 * Places up to `count` crates (colour 0) on the grid so they can always be cleared.
 * Also used by the shuffle booster to rebuild the remaining crates.
 */
export function placeCrates(grid, count, settings, random) {
  const crates = [];
  while (crates.length < count) {
    const wantsStack = random() < settings.stackShare;
    const crate =
      placeOneCrate(grid, { onStack: wantsStack, settings, random }) ??
      placeOneCrate(grid, { onStack: !wantsStack, settings, random });
    if (!crate) break;
    crates.push(crate);
  }
  return crates;
}

function placeOneCrate(grid, { onStack, settings, random }) {
  for (const { col, row } of candidateCells(grid, onStack, settings.layerCount, random)) {
    const layer = grid[row][col].length;
    const openDirections = Object.keys(DIRECTIONS).filter((direction) =>
      isPathClear(grid, col, row, direction, layer),
    );
    if (openDirections.length === 0) continue;
    const crate = { col, row, layer, direction: pickDirection(openDirections, settings, random), color: 0, shots: 0 };
    grid[row][col].push(crate);
    return crate;
  }
  return null;
}

/** Empty cells, or stacks with room for another layer, in random order. */
function candidateCells(grid, onStack, layerCount, random) {
  const cells = [];
  for (let row = 0; row < GRID.rows; row++) {
    for (let col = 0; col < GRID.cols; col++) {
      const height = grid[row][col].length;
      if (onStack ? height > 0 && height < layerCount : height === 0) cells.push({ col, row });
    }
  }
  return shuffle(cells, random);
}

function pickDirection(openDirections, settings, random) {
  const diagonal = openDirections.filter((direction) => DIRECTIONS[direction].isDiagonal);
  const straight = openDirections.filter((direction) => !DIRECTIONS[direction].isDiagonal);
  const useDiagonal = diagonal.length > 0 && (straight.length === 0 || random() < settings.diagonalShare);
  const choices = useDiagonal ? diagonal : straight;
  return choices[randomInt(choices.length, random)];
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

/** Each crate adds one run of segments in its colour, one per shot, so total shots always equal total segments. */
function dealSegments(crates, random, dragonCount) {
  const dragons = Array.from({ length: dragonCount }, () => []);
  shuffle([...crates], random).forEach((crate, i) => {
    for (let s = 0; s < crate.shots; s++) dragons[i % dragonCount].push(crate.color);
  });
  return dragons;
}
