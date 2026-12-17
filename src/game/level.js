import { GRID, RULES, levelSettings } from './config.js';
import { DIRECTIONS, createGrid, isPathClear } from './board.js';
import { randomInt, shuffle } from './util.js';

/**
 * Builds a level: the crate board plus the colours of each dragon's segments.
 *
 * Crates are placed one at a time, each only where its arrow path is clear of the
 * crates already placed. Removing them in reverse order therefore always works,
 * so every level can be cleared.
 */
export function createLevel(level, random = Math.random) {
  const settings = levelSettings(level);
  const grid = createGrid();
  const crates = placeCrates(grid, settings.crateCount, random);
  assignColors(crates, settings.colorCount, random);
  return { settings, grid, crates, dragonColors: dealSegments(crates, random) };
}

function placeCrates(grid, count, random) {
  const cells = [];
  for (let row = 0; row < GRID.rows; row++) {
    for (let col = 0; col < GRID.cols; col++) cells.push({ col, row });
  }
  shuffle(cells, random);

  const crates = [];
  for (const { col, row } of cells) {
    if (crates.length >= count) break;
    const openDirections = Object.keys(DIRECTIONS).filter((dir) => isPathClear(grid, col, row, dir));
    if (openDirections.length === 0) continue;
    const direction = openDirections[randomInt(openDirections.length, random)];
    const crate = { col, row, direction, color: 0 };
    grid[row][col] = crate;
    crates.push(crate);
  }
  return crates;
}

/** Spreads colours evenly across crates, in random order. */
function assignColors(crates, colorCount, random) {
  const colors = shuffle(crates.map((_, i) => i % colorCount), random);
  crates.forEach((crate, i) => {
    crate.color = colors[i];
  });
}

/** Each crate adds one run of segments in its colour, so total shots always equal total segments. */
function dealSegments(crates, random) {
  const dragons = [[], []];
  shuffle([...crates], random).forEach((crate, i) => {
    for (let s = 0; s < RULES.shotsPerCannon; s++) dragons[i % 2].push(crate.color);
  });
  return dragons;
}
