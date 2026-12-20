// Every tunable gameplay number lives here. Other files import from this one
// instead of hard-coding values.
//
// Game logic uses "world units": the plaza (field) is 1 unit wide. The renderer
// scales world units to pixels, so logic never deals with screen sizes.

export const GRID = { cols: 7, rows: 9, maxLayers: 2 };

// Kinds of crate board (decided): flat (one layer) to start; from stacksFrom a third are
// stacked two high; from tunnelsFrom a third have tunnels; late bosses mix both.
export const BOARDS = { stacksFrom: 11, tunnelsFrom: 21, stackedChance: 1 / 3, tunnelChance: 1 / 3, tunnelCounts: [1, 2], tunnelSizes: [3, 6], attempts: 40, orderSpread: 3 };
// orderSpread: segments come roughly in the order their crates come free, give or take this many waves (see level.js).
// Mystery crates (mystery.js): from `from`, levels have them by `chance`; then each crate not yet free is hidden by `share`.
export const MYSTERY = { from: 15, chance: 1 / 2, share: 0.3 };

// How the pile grows with the level: more stacking (on stacked boards) and more diagonals.
export const PILE = {
  startStackShare: 0.3, // share of crates placed on top of another crate, on stacked boards
  stackShareStep: 0.02, // added per level
  maxStackShare: 0.5,
  startDiagonalShare: 0.2, // chance a crate gets a diagonal arrow when one is open
  diagonalShareStep: 0.03,
  maxDiagonalShare: 0.45,
};

// `label` is the plain colour word players see in messages.
export const COLORS = [
  { name: 'coral', label: 'red', fill: '#ff6b5b', shade: '#c9443a' },
  { name: 'teal', label: 'teal', fill: '#1fbfae', shade: '#138a7e' },
  { name: 'sun', label: 'yellow', fill: '#ffc23d', shade: '#c98a0f' },
  { name: 'violet', label: 'purple', fill: '#8a6bff', shade: '#5a3fd1' },
  { name: 'leaf', label: 'green', fill: '#62c95a', shade: '#3a933a' },
  { name: 'sky', label: 'blue', fill: '#3ea2ff', shade: '#1f6fc4' },
];

export const FIELD = { width: 1, height: 0.64 };

// Each level's plaza (plaza.js): where the girl stands, sand or grass, whether the dragons' track
// shows, and their paths. One dragon until twoDragonsFrom, then a mix; bosses always bring two.
export const GIRL_SPOTS = { bottom: [0.5, 0.52], middle: [0.5, 0.34], left: [0.3, 0.42], right: [0.7, 0.42] };
// twoDragonSpeed: with two dragons each moves this much slower, as each gets only half the hits.
export const PLAZA = { twoDragonsFrom: 11, twoDragonChance: 0.5, twoDragonSpeed: 0.8, trackChance: 0.5, grassChance: 0.5, stopDistance: 0.075, minPathLength: 1.05 };

export const SLOTS = {
  kinds: ['open', 'open', 'open', 'open', 'locked', 'locked', 'vip'],
  barHeight: 0.16, // height of the cannon bar below the field
  centerY: FIELD.height + 0.07, // where cannons sit, measured from the top of the field
};

// A freed crate's trip: along its arrow to a lane round the pile, clockwise to below its slot, then up.
// Gaps and rise in cells. A trip takes minTime plus its length over speed (cells/s), at most maxTime.
export const ROUTE = { laneGap: 0.3, topLaneGap: 0.7, rise: 1.2, speed: 60, minTime: 0.3, maxTime: 0.9 };
// Shots in each crate (and so segments it adds to a dragon): 3 each at first, then a mix, then up to 5.
export const CRATE_SHOTS = { plain: 3, mixFrom: 6, mix: [2, 2, 3, 3, 4, 4], bigFrom: 16, bigMix: [2, 2, 3, 3, 4, 5] };
export const RULES = {
  fireInterval: 0.26, // seconds between shots from one cannon
  shotTravelTime: 0.22,
  recoilTime: 0.12,
  emptyCannonDelay: 0.25, // pause before an empty cannon clears its slot
  startingHearts: 3,
  startingCoins: 150,
  coinsPerSegment: 1,
  unlockCost: 100,
  winBonus: 50,
  winDelay: 0.8, // pause after the last hit before the win screen
  lossCoinShare: 0.5, // share of the coins earned in a lost attempt that the player keeps
  continueCost: 90, // coins to carry on after losing, with one heart back
  continuesPerAttempt: 1,
};

// Boosters, bought with coins during a level. Listed in the order their buttons appear.
export const BOOSTERS = {
  extraSlot: { cost: 80 }, // the VIP socket works as a cannon slot for the rest of the level
  shuffle: { cost: 40, attempts: 20 }, // new-layout tries; a packed board swaps colours in place instead
  freeze: { cost: 60, duration: 6 }, // seconds the dragons stand still
  clearColor: { cost: 120 }, // removes one colour's crates and their segments
};

// The one random event that shakes up a level: a jammed cannon stops firing until tapped
// or it clears itself. (Ice storms were removed: decided.)
export const RANDOM_EVENTS = {
  fromLevel: 2, // level 1 stays calm while the player learns
  firstDelay: 12, // seconds into the level before the first event can happen
  minGap: 28, // seconds between events (jams come about as often as when ice storms shared the turns)
  maxGap: 44,
  retryDelay: 2, // when nothing can be affected right now, try again this soon
  jamDuration: 6,
};

// Help while playing: a hint after the player has been idle, and a warning when a
// dragon gets close to the girl.
export const HINTS = {
  idleDelay: 6, // seconds without a move before a good crate is pointed out
  tutorialDelay: 1, // the guided first level points one out almost at once
  retryDelay: 1, // when there's no good move yet, look again this soon
  upcomingCount: 5, // colours shown for each dragon's segments still off-screen
};

export const DANGER = { warningDistance: 0.12 }; // path distance from the girl where the warning starts

// The layer around levels: map, daily spin, sign-in rewards and shop.
// A reward is { coins } or { booster, count }.
export const META = {
  mapPreviewLevels: 4, // locked levels shown on the map past the furthest one reached
  spinPrizes: [
    { coins: 20 },
    { booster: 'shuffle', count: 1 },
    { coins: 50 },
    { booster: 'freeze', count: 1 },
    { coins: 30 },
    { booster: 'extraSlot', count: 1 },
    { coins: 100 },
    { booster: 'clearColor', count: 1 },
  ],
  signInRewards: [
    { coins: 25 },
    { booster: 'shuffle', count: 1 },
    { coins: 50 },
    { booster: 'freeze', count: 1 },
    { coins: 75 },
    { booster: 'extraSlot', count: 1 },
    { coins: 150 },
  ],
  // Bundles cost less per booster than paying at the button. Real-money items are stubs.
  shop: [
    { id: 'shuffle-3', booster: 'shuffle', count: 3, coins: 100 },
    { id: 'freeze-3', booster: 'freeze', count: 3, coins: 150 },
    { id: 'slot-2', booster: 'extraSlot', count: 2, coins: 140 },
    { id: 'clear-2', booster: 'clearColor', count: 2, coins: 200 },
    { id: 'coin-chest', isPurchase: true, price: '$0.99', reward: { coins: 500 } },
    { id: 'no-ads', isPurchase: true, price: '$2.99' },
  ],
};

// Chapters of levels (ending on a boss) each have a star chest, opened once at chestStars
// of their 30 stars for coins and a booster that changes from chapter to chapter.
export const CHAPTERS = { size: 10, chestStars: 20, chestCoins: 150, chestBoosters: ['extraSlot', 'freeze', 'shuffle', 'clearColor'] };

// Stars for a win, by hearts left: a win with no hearts lost earns all three.
export const STARS = { max: 3, byHeartsLeft: { 3: 3, 2: 2, 1: 1 } };

// Each level number always builds the same board, so a retry replays the same puzzle.
const LEVEL_SEED_STEP = 7919; // a large prime keeps neighbouring levels' boards unrelated

export function levelSeed(level) {
  return level * LEVEL_SEED_STEP;
}

export const DRAGON = {
  segmentSpacing: 0.058,
  segmentRadius: 0.034,
  reachMargin: 0.03, // how close to the end of its path the head must get to attack
  knockback: 0.35,
  pullBackSpeed: 0.35, // how fast the head end slides back to close the gap a hit leaves
  fireDuration: 0.9,
  retreatSpeed: 0.4,
  fadeSpeed: 1.5,
  startDistances: [0.4, 0.1], // the second dragon starts further back, so it arrives later
  minHeadStart: 0.68, // on short paths the head starts back so it is still this far from the girl
};

// How hard each level is. Speed and crates rise, then level off, so later levels stay
// fair. Every 10th level is a boss (faster, more crates) and the 5th of each ten a
// breather (slower, fewer crates).
export const DIFFICULTY = {
  startSpeed: 0.058,
  speedStep: 0.0044, // added per level
  maxSpeed: 0.115,
  startCrates: 33,
  cratesStep: 3,
  maxCrates: 54,
  cycle: 10, // levels per boss
  breatherAt: 5, // the breather's place in each cycle
  boss: { speedFactor: 1.08, extraCrates: 6 },
  breather: { speedFactor: 0.85, extraCrates: -9 },
};

/** 'boss' | 'breather' | 'normal' */
export function levelKind(level) {
  const place = level % DIFFICULTY.cycle;
  if (place === 0) return 'boss';
  if (place === DIFFICULTY.breatherAt) return 'breather';
  return 'normal';
}

export function levelSettings(level) {
  const levelsDone = level - 1;
  const kind = levelKind(level);
  const { speedFactor = 1, extraCrates = 0 } = DIFFICULTY[kind] ?? {};
  const speed = Math.min(DIFFICULTY.startSpeed + levelsDone * DIFFICULTY.speedStep, DIFFICULTY.maxSpeed);
  const crates = Math.min(DIFFICULTY.startCrates + levelsDone * DIFFICULTY.cratesStep, DIFFICULTY.maxCrates);
  return {
    kind,
    crateCount: crates + extraCrates,
    colorCount: Math.min(3 + Math.ceil(level / 2), COLORS.length),
    dragonSpeed: speed * speedFactor,
    stackShare: Math.min(PILE.startStackShare + levelsDone * PILE.stackShareStep, PILE.maxStackShare),
    diagonalShare: Math.min(PILE.startDiagonalShare + levelsDone * PILE.diagonalShareStep, PILE.maxDiagonalShare),
  };
}
