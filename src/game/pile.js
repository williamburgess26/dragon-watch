// Building the crate pile. Each level's board is one kind (BOARDS in config.js): flat,
// stacked (two high), tunnels, or mixed (both), picked from the level number.
//
// Crates are placed one at a time, either on an empty cell or on top of a stack, and only
// where their arrow path is clear of the crates already placed. Removing them in reverse
// order puts the board back exactly as it was when each crate went down, so every crate
// can leave in turn. Tunnels push crates out later, so a board with tunnels is checked
// with isClearable and built again until it passes.

import { BOARDS, GRID, levelSeed } from './config.js';
import { DIRECTIONS, createGrid, isClearable, isInside, isPathClear, mouthCell } from './board.js';
import { createRandom, randomInt, shuffle } from './util.js';

/** 'flat' | 'stacked' | 'tunnels' | 'mixed', the same every time for a level. */
export function boardKind(level, kind = null) {
  if (level < BOARDS.stacksFrom) return 'flat';
  const roll = createRandom(levelSeed(level) + 2)();
  const hasTunnels = level >= BOARDS.tunnelsFrom;
  if (hasTunnels && kind === 'boss') return 'mixed';
  if (roll < BOARDS.stackedChance) return 'stacked';
  if (hasTunnels && roll < BOARDS.stackedChance + BOARDS.tunnelChance) return 'tunnels';
  return 'flat';
}

/**
 * The board for a level: { grid, tunnels, crates }. `crates` lists every crate, those still
 * in tunnels included, so colours and shots can be dealt to all of them. The first crates
 * come out of the tunnels once they have their colours (pushFromTunnels).
 */
export function buildPile(settings, random) {
  const hasTunnels = settings.board === 'tunnels' || settings.board === 'mixed';
  for (let attempt = 0; hasTunnels && attempt < BOARDS.attempts; attempt++) {
    const grid = createGrid();
    const tunnels = placeTunnels(grid, settings, random);
    const tunnelCrates = tunnels.flatMap((tunnel) => tunnel.crates);
    const boardCrates = placeCrates(grid, settings.crateCount - tunnelCrates.length, settings, random, tunnels);
    if (!isClearable(grid, tunnels)) continue;
    return { grid, tunnels, crates: [...boardCrates, ...tunnelCrates] };
  }
  const grid = createGrid();
  return { grid, tunnels: [], crates: placeCrates(grid, settings.crateCount, settings, random) };
}

/**
 * Places up to `count` crates (colour 0) on the grid so they can always be cleared,
 * never in a tunnel's cell. Also used by the shuffle booster to rebuild the pile.
 */
export function placeCrates(grid, count, settings, random, tunnels = []) {
  const crates = [];
  while (crates.length < count) {
    const wantsStack = random() < settings.stackShare;
    const options = { settings, random, tunnels };
    const crate = placeOneCrate(grid, { ...options, onStack: wantsStack }) ?? placeOneCrate(grid, { ...options, onStack: !wantsStack });
    if (!crate) break;
    crates.push(crate);
  }
  return crates;
}

function placeOneCrate(grid, { onStack, settings, random, tunnels }) {
  for (const { col, row } of candidateCells(grid, onStack, settings.layerCount, random, tunnels)) {
    const openDirections = Object.keys(DIRECTIONS).filter((direction) => isPathClear(grid, col, row, direction, tunnels));
    if (openDirections.length === 0) continue;
    const layer = grid[row][col].length;
    const crate = { col, row, layer, direction: pickDirection(openDirections, settings, random), color: 0, shots: 0 };
    grid[row][col].push(crate);
    return crate;
  }
  return null;
}

/** Empty cells, or stacks with room for another layer, in random order. Tunnel cells never. */
function candidateCells(grid, onStack, layerCount, random, tunnels) {
  const cells = [];
  for (let row = 0; row < GRID.rows; row++) {
    for (let col = 0; col < GRID.cols; col++) {
      const height = grid[row][col].length;
      const isTunnel = tunnels.some((tunnel) => tunnel.col === col && tunnel.row === row);
      if (!isTunnel && (onStack ? height > 0 && height < layerCount : height === 0)) cells.push({ col, row });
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

/** One or two tunnels, each in its own cell with its mouth opening onto a free cell. */
function placeTunnels(grid, settings, random) {
  const [fewest, most] = BOARDS.tunnelCounts;
  const count = fewest + randomInt(most - fewest + 1, random);
  const taken = new Set();
  const tunnels = [];
  const straight = Object.keys(DIRECTIONS).filter((direction) => !DIRECTIONS[direction].isDiagonal);
  for (const { col, row } of shuffle(allCells(), random)) {
    if (tunnels.length >= count) break;
    const direction = shuffle(straight, random).find((side) => {
      const mouth = mouthCell({ col, row, direction: side });
      return isInside(mouth.col, mouth.row) && !taken.has(`${mouth.col},${mouth.row}`);
    });
    if (!direction || taken.has(`${col},${row}`)) continue;
    const mouth = mouthCell({ col, row, direction });
    [`${col},${row}`, `${mouth.col},${mouth.row}`].forEach((key) => taken.add(key));
    tunnels.push({ col, row, direction, crates: tunnelCrates(direction, settings, random) });
  }
  return tunnels;
}

function allCells() {
  return Array.from({ length: GRID.rows * GRID.cols }, (_, i) => ({ col: i % GRID.cols, row: Math.floor(i / GRID.cols) }));
}

/** The crates waiting in a tunnel. None points back into the tunnel. */
function tunnelCrates(mouth, settings, random) {
  const [fewest, most] = BOARDS.tunnelSizes;
  const size = fewest + randomInt(most - fewest + 1, random);
  const back = DIRECTIONS[mouth];
  const away = Object.keys(DIRECTIONS).filter((direction) => {
    const { dx, dy } = DIRECTIONS[direction];
    return dx * back.dx + dy * back.dy >= 0; // forward, sideways or forward-diagonal
  });
  return Array.from({ length: size }, () => ({ direction: pickDirection(away, settings, random), color: 0, shots: 0 }));
}
