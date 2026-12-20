# Dragon Watch: brief for Claude Code

Build a mobile-first, portrait puzzle game in the same genre as "Girl Rescue: Dragon Out!" (colour-match cannons + arrow-crate "bus sort" board). Match the **mechanics**. Do **not** copy its art, colours, characters, UI layout details, names or sounds. Everything visual stays original.

This folder is the starting point. The first draft is already rebuilt as a clean, tested project. **Read the code standards below before changing anything, and follow them on every change.**

## Code standards (non-negotiable)

1. **Rules and drawing stay separate.**
   - `src/game/` holds the rules only. It never touches the DOM, canvas, `window` or timers. It must run in Node so it can be tested.
   - `src/render/` only draws. It reads game state and never changes it.
   - `src/ui.js` handles the HTML dialogs and toasts, `src/level-dialogs.js` the dialogs around a level, and `src/menu/` the home screens (HTML).
   - `src/sound/` plays sounds and vibrations. It only listens: game code never calls it.
   - `src/main.js` wires everything together.
2. **The game talks to the UI through events.** Game functions push `{ type, ... }` objects onto `game.events`, for example `burst`, `shake`, `toast`, `girl-hit`, `shot`, `segment-hit`, `won` and `lost`. `main.js` passes each one to the effects and to the sound feedback, then clears the list. No callbacks from game code into the UI.
3. **Every gameplay number lives in `src/game/config.js`.** Speeds, counts, costs and timings all go there. Visual-only sizes and colours go in a named constant at the top of the render file that uses them. No unexplained numbers in code.
4. **Small, single-purpose pieces.**
   - Files stay under about 200 lines and functions under about 40.
   - If a file grows past that, split it by responsibility.
5. **Readable names.**
   - Use full words (`segmentPosition`, not `sp`). Single letters are allowed only for `x`, `y`, `i` and `t`.
   - Functions are named for what they do (`tapCrate`, `findTarget`), and booleans read as questions (`isOnScreen`, `canLeave`).
6. **Plain data for state.**
   - Game state is plain objects and arrays, with no classes or inheritance.
   - State only changes inside `src/game/` functions.
7. **Tests come with every rule.**
   - Each new rule or bug fix gets a test in `tests/`.
   - Run `npm test` (Node 20+, no install needed) before and after every change. All tests must pass.
   - Use `createRandom(seed)` for repeatable levels.
8. **No dependencies and no build step.**
   - Use plain ES modules that browsers load directly.
   - Ask before adding any library.
9. **Comments explain why, not what.** Each file opens with one or two lines saying what it's responsible for.
10. **Keep it tidy.**
    - Leave no dead code, commented-out experiments or `console.log`.
    - Code is formatted consistently, Prettier style: 2-space indent, single quotes, semicolons.
11. **Keep docs in step.** When a rule or the structure changes, update this brief and `README.md` in the same change.
    - Every file the game loads must be listed in `APP_FILES` in `service-worker.js` (`npm test` checks this).
    - Every release that players should get bumps `CACHE_VERSION` in `service-worker.js` and `APP_VERSION` in `src/version.js` together (a test checks they match).
12. **Work in small steps.** Make one feature at a time, keep the game playable after each step, and say what changed.

## Project structure

```
index.html          page shell: just the game (canvas, splash, menu, dialog, toast) and Home Screen tags
style.css           page styles, toast, update banner, full-screen Home Screen layout and its iPad side scenery
dialog.css          dialog styles: card, buttons, stars, tips, reward pictures
menu.css            home screen styles: top bar and screen frame
map.css             home and level map styles: current level, chapters, stops, star chests, Play button
menu-panels.css     home screen styles: spin wheel, rewards, shop, settings
manifest.webmanifest  Home Screen app name, colours and icons
service-worker.js   offline cache (APP_FILES, CACHE_VERSION)
icons/              Home Screen icons (generated, don't edit by hand)
fonts/              self-hosted Fredoka woff2 and its licence
tools/make-icons.js draws the icon and writes icons/*.png (pure Node)
src/main.js         wiring: session, input, game events, when to save
src/level-flow.js   a level from start to finish: intro, tips, pause, restart, win, loss, back home
src/loop.js         frame loop that runs only while something moves, then stops itself
src/page-events.js  any button pressed, and the app being hidden
src/updates.js      registers the service worker; spots a new version for the update banner
src/storage.js      loads and saves progress, and a level left mid-play, in local storage (browser only)
src/version.js      APP_VERSION: shown in Settings, and a saved level only resumes in the same version
src/splash.js       the loading screen on app start: about 2 seconds, a tap skips it
src/ui.js           dialogs, queued toasts and the update banner (HTML)
src/level-dialogs.js  intro (with the guided level 1 and "New!" tips), tip, pause, complete and lost dialogs, each with the princess's line
src/menu/           home screens (HTML), shown between levels
  menu.js           top bar with coins and tabs; opens a screen, starts a level
  home-view.js      home: only the current level, with the princess, stars, Play and a Past levels button
  map-view.js       Past levels: the upward level map in chapters, star chests, unlock animation, big Play button
  spin-view.js      daily prize wheel (SVG); the ad spin is a stub
  rewards-view.js   7-day sign-in calendar
  countdown.js      time left until tomorrow's spin and reward
  shop-view.js      booster bundles for coins, with how many you own; real-money items are stubs
  settings-view.js  sound, music, vibration and colour symbol switches; How to play; version; start over
  dom.js            element helpers, booster and coin pictures, reward wording
src/game/           rules, no DOM
  config.js         all gameplay numbers, colours, paths, level settings
  util.js           seeded random, shuffle, lerp, easing
  board.js          crate stacks, tunnels, 8 arrow directions, "can this crate leave?", what blocks it, clearing waves
  pile.js           the board kind for each level (flat, stacked, tunnels, mixed) and placing crates and tunnels
  mystery.js        which levels have mystery crates, hiding them, and showing them once they come free
  crate-route.js    a freed crate's trip: out along its arrow, clockwise round the lane, up into its slot
  level.js          builds a level: the pile, colours, shots and the dragons' segments
  path.js           distance-along-a-path maths, smooth curves through waypoints
  plaza.js          each level's plaza: girl spot, sand or grass, track shown or not, one or two dragon paths
  dragon.js         dragon and segment positions, the gaps hits leave closing, colours still to come, how close to the girl
  combat.js         cannons, targeting, shots, hits
  boosters.js       extra slot, shuffle, freeze, clear a colour
  random-events.js  jammed cannons during a level
  events.js         emit(): how game code reports what happened
  hints.js          the idle hint: which crate is a good move right now
  tips.js           "New!" tips: which to show on a level intro or the first time an event happens
  speech.js         what the princess says: intro, start cry, hit cries, win and loss lines
  meta.js           progress between levels: coins, boosters, stars, map, shop, settings
  rewards.js        daily spin and sign-in streak (dates passed in as YYYY-MM-DD)
  chests.js         chapters of 10 levels and their star chests
  outcome.js        after a level ends: continue for +1 heart, coins a loss keeps
  save-data.js      progress to save data and back; fills in or repairs anything broken
  snapshot.js       a level in progress to save data and back, for resuming after the app closes
  game.js           game state, player actions, update loop
src/sound/          sounds and vibrations, driven by game events
  sounds.js         sound recipes: lists of synthesised notes, no sound files
  synth.js          plays recipes and music notes with the Web Audio API; starts on the first tap
  music-score.js    the original background tune, written as note names
  music.js          loops the tune, scheduled ahead on the audio clock
  haptics.js        vibration patterns; only where the browser allows it
  feedback.js       which event plays which sound, settings, no rapid repeats
  sound.js          sets up the synth, feedback and music for the page
src/render/         drawing only
  layout.js         screen layout and tap hit-testing
  shapes.js         canvas primitives
  ground.js         sky over sand or grass, the wall, the faint dragon track
  splash-art.js     the loading screen picture: a beach, a palm, the dragon standing and the princess, both in flower leis
  scene.js          girl with hearts and speech bubble, dragons, fire
  princess-art.js   the princess in four moods (worried, scared, happy, sad) and her speech bubble
  dragon-art.js     body scales in the match colours, and the tail tip
  dragon-head.js    the dragon head: horns, frill, brow, slit-pupil eye, fangs; squints while pulled back
  symbols.js        a shape for each colour (colour-blind help)
  warnings.js       upcoming colours for each dragon, red glow when one is close
  panel.js          cannon bar and sockets
  cannon-art.js     one cannon: carriage, wheels, aiming barrel, recoil, muzzle flash, cannonballs left
  board-view.js     crate board, the lane's rail, crates travelling to their slots
  board-grid.js     the tile in each cell, and the red path after a blocked tap
  crate-art.js      one crate as a toy block: outline, side face, bevels, arrow, shots badge
  tunnel-art.js     a tunnel: dark block, opening on its mouth side with the next crate's colour, count badge
  boosters-view.js  booster buttons, prices, freeze timer ring
  hud.js            pause, speed, coins, level, progress
  effects.js        particles, rings, flying coins, shakes, blocker outline, crates sliding out of tunnels, hit flash, cannon aim, muzzle smoke, the princess's cries (visual only)
  juice.js          draws particles, rings and coins flying up to the counter
  renderer.js       draws a full frame
tests/              node:test tests for the rules and the offline file list
  playtest-bot.js   a simple hint-following player, used by difficulty.test.js
```

**Running it:**
- Run `npm start` (or any static server) and open the page. ES modules don't load from `file://`.
- Run the tests with `npm test`.

## Screen layout (portrait, top to bottom)

1. **Plaza:** the girl stands with 3 hearts above her. Four booster buttons sit in the bottom corners. Each level has its own plaza (`createPlaza`, picked from the level number, so replays match): the girl at one of four spots (`GIRL_SPOTS`: bottom, middle, left, right), sand or grass, a faint worn track along the dragons' paths on about half the levels, and the dragons' paths. Levels 1–10 have one dragon; level 11 and every boss have two, breathers one, and other levels either. Two dragons come in from opposite sides. A path is one of six shapes (`PATH_SHAPES`: corner sweep, zigzag, big loop, side entry, spiral, top dive), mirrored for the right, smoothed into curves, and ends just short of the girl. Only fair paths are used (`isFairPath`): they start off-screen, are at least `PLAZA.minPathLength` long so plenty of the dragon shows at once, stay inside the plaza and clear of the booster buttons, and keep away from the girl until the final approach. On a short path the head starts far enough back (`DRAGON.minHeadStart`). Level 1 keeps the first plaza: sand, girl at the bottom, one dragon on the corner sweep. Each dragon's coming-next strip sits on the side it enters from. The HUD has pause, speed x1/x2, coins, level number and a progress bar.
2. **Cannon bar:** 7 sockets. Sockets 1–4 are open, 5–6 are locked (100 coins each, for that level only) and 7 is VIP: tapping it uses the +1 slot booster.
3. **Crate pile:** a 7 × 9 grid where each cell holds a stack of up to 2 coloured crates, or a tunnel. Each crate has one arrow, straight or diagonal. Each crate is a chunky toy block with a dark outline, a darker side face and bevelled edges. Higher layers are drawn raised; covered crates are shaded and show no arrow. A faint rail runs round the pile: the lane crates travel along.

## Core rules (already built)

- **Tap a crate:** a tap always picks the top crate of a stack. It leaves only if its arrow line to the board edge is clear. Otherwise it shakes.
- **Blocking (decided):** any crate in the line blocks, however high either crate sits; nothing flies over. A diagonal crate also can't squeeze between two filled cells whose corners touch (`traceSlide`). Tunnels block like walls. Every cell has a soft tile, so rows and diagonals are easy to follow. A blocked tap shows why (decided): the empty cells the crate would cross glow red, a red line runs to where it is stopped with a bar across the end, and whatever stops it gets a red outline (both crates of a corner squeeze). It all fades in under a second.
- **Stacks:** at most 2 high. Only the top crate can be tapped; the one under it is shaded but its colour shows (no hidden crates, decided).
- **Tunnels:** a tunnel sits in its own cell with a mouth on one straight side and holds 3–6 crates. Whenever the cell at its mouth is empty, its next crate slides out there at once (`pushFromTunnels`, also straight after a tap so nothing slips past). It shows the next crate's colour in its opening and how many are left, and is gone when empty. Its crates never point back into it.
- **Board kinds by level (decided, `BOARDS` in `config.js`, `boardKind` in `pile.js`):** levels 1–10 are flat (one layer). From level 11 about a third are stacked; from level 21 about a third have 1–2 tunnels; the rest stay flat, the most common kind. Bosses from level 30 mix stacks and tunnels. Stacking and diagonal arrows grow a little each level (`PILE`). New tips explain stacks and tunnels on the first level that has them.
- **Mystery crates (decided, `MYSTERY` in `config.js`, `mystery.js`):** from level 15, about half the levels hide about 30% of the crates that aren't free at the start. A mystery crate is black with a "?" on its face and on its shots badge, so its colour and shots are unknown. It shows them the moment its way out is clear (uncovered and nothing in its path), with a ring and a soft chime, so a crate is never tapped blind. Crates in tunnels are never hidden. The hint never points at a hidden crate, shuffle keeps crates hidden, and saves keep them. Hiding uses its own random numbers, so a level's layout and colours are the same with or without it.
- **Difficulty curve (`DIFFICULTY` in `config.js`):** dragon speed and crate count rise each level, then level off (speed by about level 14, crates by level 8), so late levels stay fair.
  - Every 10th level is a **boss**: faster dragons and 6 more crates, with a Boss badge on the map and a warning on the intro.
  - The 5th of each ten is a **breather**: slower dragons and 9 fewer crates.
  - `tests/difficulty.test.js` plays levels 1–30 with a simple bot (`tests/playtest-bot.js`) that taps the hinted crate every 0.7 s and never spends coins. It must win them all. A slower bot (1 s per move) loses a late level (1 of 30), which is the intended challenge. Because hits pull the dragons back, these two bots set the speeds: about 4.4 times the old speeds early, rising to 5.5 times (raised 10% when one-dragon levels and new paths came in).
- **When a crate leaves:** it takes the first free open socket and becomes a cannon with the crate's shots once it arrives. It slides along its arrow (diagonals too) until it meets the lane round the pile, always goes clockwise round the lane to the point under its socket, then rises into it (`crateRoute`). A trip takes `ROUTE.minTime` plus its length over `ROUTE.speed`, at most `ROUTE.maxTime` (0.3 to 0.9 s), and the cannon starts firing when the crate lands. Crates on the lane pass over each other.
- **Two dragons:** each moves at `PLAZA.twoDragonSpeed` (80%) of the level's speed, since each gets only half the hits to push it back.
- **Shots per crate (`CRATE_SHOTS`):** every crate holds 3 shots on levels 1–5, then 2–4, then 2–5 from level 16. Each crate adds one segment per shot to a dragon, so the shots always add up to the dragons exactly. A badge on each top crate shows its number, and the cannon shows a row of cannonballs, full while loaded. Shuffle and clear-a-colour keep each crate's shots. The hint picks the crate of the needed colour whose shots best fit the segments on show, so fewer shots are left waiting.
- **The princess talks:** the intro, complete and lost dialogs show her portrait (worried, happy, sad) with a line (`src/game/speech.js`, picked from the level number). In play her bubble cries out when play starts and each time she is hit (more urgent on her last heart), and says "Help!" otherwise. She cheers once the dragons are gone and is sad when the level is lost. She looks scared just after a hit and on her last heart.
- **No free socket:** the "Need more cannon slots" toast shows and the crate shakes.
- **Blocked crate:** it shakes, and the first crate in its way gets a red outline for a moment.
- **Cannons:** a cannon on a wooden carriage turns to aim at each target, kicks back, flashes and puffs smoke and sparks from the muzzle.
- **Dragons:** each dragon is a head plus a chain of coloured segments, drawn as overlapping dragon scales with a spade tail tip. Only segments that are on screen can be targeted.
- **Firing:** cannons fire automatically at the on-screen segment of their colour that is closest to the girl. The target is reserved when fired at.
- **Hits:** a hit removes the segment and the player gets +1 coin. The segments behind it stay where they are, and the head end (the head and every segment in front of the gap) slides back one space to close the gap, at `DRAGON.pullBackSpeed` (`removeSegment`, `closeGaps`). Each segment keeps the gap still closing in front of it as `gapAhead`. Hits stack, removing the last segment pulls nothing, and the head squints while it is pulled back. Clear a colour pulls back the same way for each segment it removes. So the dragons are a conveyor: the player has to keep up with the segments coming in.
- **Empty cannons:** a cannon with 0 shots leaves its socket.
- **Clogging:** a cannon whose colour isn't on screen waits and blocks its socket. This is the core tension. A waiting cannon is dimmed with a "..." bubble.
- **Danger warning:** once a dragon's head is within `DANGER.warningDistance` of the girl, the plaza's sides pulse red (stronger as it gets closer) and a warning sound plays once per approach.
- **Dragon reaches the girl:** she loses 1 heart and that dragon is knocked back.
- **Lose:** 0 hearts. The lost screen shows how much of the dragons was cleared and how many coins are kept, and **Try again** replays the same board.
  - **Coins kept:** a lost attempt keeps half the coins it earned (`RULES.lossCoinShare`, decided), added when the player leaves the lost screen (`settleLoss`).
  - **Continue:** once per attempt, `RULES.continueCost` coins give 1 heart back and push the dragons away (`continueLevel`). The button only shows when it's affordable.
- **Win:** every segment is destroyed. The player gets +50 coins. The level-complete screen shows stars, coins earned this level and hearts lost, with **Next level**, **Replay** and **Home**.
- **Stars:** one per heart left on a win (3 hearts = 3 stars), from `STARS` in `config.js`.
- **Boosters:** an owned booster (from the shop, spin or sign-in) is used first, shown as a green ×count badge. Otherwise it is bought with coins (`BOOSTERS` in `config.js`). Either is taken only when it does something. Buttons dim when unaffordable or unavailable.
  - **+1 slot (80):** the VIP socket works as a cannon slot for the rest of the level. Once per level. Tapping the VIP socket does the same as this button.
  - **Shuffle (40):** rebuilds the remaining crates with the level builder, so the board stays clearable and keeps the same colours.
  - **Freeze (60):** dragons stand still for 6 seconds while cannons keep firing.
  - **Clear a colour (120):** picks the colour of the untargeted segment closest to the girl that still has crates, removes all its crates and the segments they would have shot (closest first), so shots still equal segments. If dropping crates blocks the board, it is rebuilt.
- **Random events (from level 2):** the first can come 12 s into a level, then one every 28–44 s (`RANDOM_EVENTS` in `config.js`). They never change shots or segments, so levels stay winnable. Ice storms that froze a dragon were removed (decided): jams are the only random event, so the core loop stays clear.
  - **Jammed cannon:** a loaded cannon stops firing for 6 s. Tapping its slot fixes it at once.
- **Help while playing:**
  - Coming next: a strip by each dragon's side of the screen shows the colours of its next `HINTS.upcomingCount` segments still off-screen.
  - Idle hint: after `HINTS.idleDelay` seconds without a move, a crate glows. It's one that can leave now, into a free socket, in the colour closest to the girl that loaded cannons don't already cover (`findHintCrate`). Any tap hides it. No hint when there's no such crate.
  - Guided level 1: until the first win, level 1's intro lists the three steps and the hint comes after `HINTS.tutorialDelay` seconds.
  - "New!" tips (`src/game/tips.js`): blocking on level 2, boosters on level 4, two dragons on level 11, stacks on the first stacked level, mystery crates on the first level that has them and tunnels on the first tunnel level, one per intro. The first full cannon bar or jammed cannon pauses for a short tip. Each tip shows once, and seen tips are saved (`seenTips`). Saves from before tips skip the guided level if past level 1.
  - Colour symbols (on by default, Settings switch): each colour also has a shape, drawn on crates, cannons, dragon segments and the coming-next strip.
- **Fixed boards:** each level number always builds the same board (`levelSeed` in `config.js`), so retries and replays are the same puzzle.
- **Progress between levels (meta):** coins, owned boosters, best stars and the furthest level live in `meta` (`src/game/meta.js`). A level starts from a copy of them. A win writes back (`settleWin`), and a loss adds only its kept coins (`settleLoss`). So a loss, a restart or going back to the map costs nothing, and coins and boosters spent in a lost attempt come back.
- **Loading screen:** on opening the app, a beach picture shows the dragon standing tall beside the princess, both in holiday flower leis (her gown beach teal), with the title and a bar that fills over about 2 seconds (`SPLASH_TIME_MS`). A tap skips it. The home screen is ready underneath.
- **Home screen:** shows only the level the player is up to: the chapter, the princess (worried before a boss), the level number with a Boss badge, the stars collected and a big **Play** button (decided, like a single page of the story). A small **Past levels** button opens the map for replays and star chests, with a **‹ Back** button; it and the Play tab get a dot when a star chest is ready. Level dialogs say **Home** instead of Back to map.
- **Level map (Past levels):** the trail climbs upward from level 1 at the bottom. Every level up to the furthest one can be played or replayed, and at least the next `META.mapPreviewLevels` levels show locked, filled out to the end of their chapter. Each stop shows its best stars. A level a win has just opened pops in with a chime. A big Play button for the furthest level stays in view.
- **Chapters and star chests** (`src/game/chests.js`, `CHAPTERS` in `config.js`): every 10 levels are a chapter with its own name and scenery, ending on the boss. Each chapter has a star chest that fills with the best stars from its levels. At 20 of its 30 stars it opens once, for 150 coins and a booster that changes from chapter to chapter. Opened chests are saved (`openedChests`).
- **Countdowns:** once today's spin or sign-in reward is used, the screen counts down to local midnight, when both reset.
- **Daily spin:** one free spin per calendar day for a prize from `META.spinPrizes` (coins or a booster). "Watch an ad" is a stub that only shows a toast.
- **Sign-in rewards:** claim once a day from `META.signInRewards`. Claiming on the next day moves along the 7 days, and after day 7 it starts again. Missing a day starts again at day 1. On opening the app, the rewards screen comes first if today's reward is unclaimed.
- **Shop:** booster bundles for coins (`META.shop`). Real-money items (`isPurchase`) are stubs: they show "Purchases are not set up yet. Nothing was charged." and give nothing.
- **Sound, music and vibration:** all start on. Switches are on the Settings screen (gear tab), and Sound and Music are also in the pause menu. Each game event in `EVENT_SOUNDS` (`src/sound/feedback.js`) plays a sound, and the big moments also vibrate. The same sound never repeats within 0.05 s, so rapid fire doesn't stack. Hits less than 0.6 s apart are a combo: each climbs a scale, up to an octave. Sounds are synthesised, so they work offline with nothing to cache. Vibration only works where the browser allows it (mostly Android). iPhone and iPad don't, so the switch is greyed out there with a note.
- **Saving:** `meta` (progress and settings) is saved in local storage under `dragon-watch-save` as `{ version, meta }`. It is saved after a win, after any menu or dialog button, and when the app is hidden or closed, but only when something changed. A running level that has been played is saved with it as `level: { appVersion, game }` (`src/game/snapshot.js`): shots in flight go back to their cannons, and crates flying up land in their slots. On opening, "Carry on level N?" offers it again. Back to map drops it, which costs nothing, like leaving a level. A level saved by another version is dropped, so an update never loads a level in an old shape. Loading never fails: a missing, damaged or unknown-version save, or a bad field, falls back to the fresh value for just that part (`restoreMeta`). If the save format changes, raise `SAVE_VERSION` and convert old saves rather than dropping them.
- **Start over:** in Settings, after a confirm dialog. It clears all progress but keeps the settings (`freshStart`).
- **Every level can be cleared:** crates are placed one at a time, on an empty cell or on top of a stack, only where their path is clear of earlier crates and tunnels, so removing them in reverse order works. Boards with tunnels are also checked by clearing a copy in waves (`clearingWaves`) and rebuilt until they pass. Filled cells only ever empty (a tunnel refills its mouth at once), so a crate free now stays free and no order of taps can get stuck. Each crate's shots add segments of its colour, so shots always equal segments.
- **Segment order:** the dragons' colours follow the order crates come free (by clearing wave, give or take `BOARDS.orderSpread` waves), so the front colours are mostly in reach. The shuffle booster rebuilds round the tunnels and, if a packed board won't fit a new layout, swaps colours among the crates in place instead.

## Look (original)

- Rounded cartoon shapes drawn in code, with no image assets and the Fredoka font.
- Colours:
  - sky over a sand or grass plaza
  - slate-blue dragon heads with gold horns, and bodies of scales in the match colours
  - princess in a rose-pink gown with auburn hair and a gold tiara
  - cannons with coloured barrels on wooden carriages
  - slate cannon bar and lilac board
  - crates in coral, teal, sun yellow, violet, leaf green and sky blue
- Colour symbols, in the same order: circle, triangle, square, diamond, plus and star. On crates they're a darker emblem under the arrow.

## Next steps (in order, one at a time)

0. **iPad Home Screen app (done).** Live at https://williamburgess26.github.io/dragon-watch/ and confirmed offline on a phone. Install and update steps are in `README.md`. William wants to install the game on his iPad from Safari ("Share > Add to Home Screen") so it opens full-screen like an app and works offline.
   - **Hosting:** host the project on a free static host (GitHub Pages is the default choice) and give William the public URL. Walk him through each step, since he doesn't code. Tests and docs may be served too; they're harmless.
   - **Manifest:** add `manifest.webmanifest` with:
     - name "Dragon Watch" and short_name "Dragon Watch"
     - `display: "standalone"` and `orientation: "portrait"`
     - theme and background colour `#2b2f55`
     - start_url `./`
   - **Icons:** add `icons/icon-180.png` (apple-touch-icon), `icon-192.png` and `icon-512.png`. Draw an original icon in the game's style, for example a dragon head on the indigo background. Generate the PNGs with a small script kept in `tools/`.
   - **Tags in `index.html`:**
     - `<link rel="manifest">` and `<link rel="apple-touch-icon">`
     - `apple-mobile-web-app-capable` and `apple-mobile-web-app-title`
     - `theme-color`
     - add `viewport-fit=cover` to the viewport, with `env(safe-area-inset-*)` padding so nothing sits under the iPad's status bar or home indicator
   - **Offline:** add `service-worker.js` that caches every file the game needs (page, CSS, all `src/` modules, icons) on install and serves them cache-first. Version the cache name, for example `dragon-watch-v1`, and delete old caches on activate, so a new release replaces the old one. Register it from `src/main.js` only when `'serviceWorker' in navigator`.
   - **Font offline:** the Google Font won't be available offline. Either self-host Fredoka (woff2 in `fonts/`, licensed under the SIL Open Font License) or accept the system-font fallback. Self-hosting is preferred.
   - **Full-screen layout:** the page is only the game (decided): no title or "How it plays" text, in a browser tab or as a Home Screen app. The game fills the screen at 9:16 with beach scenery round it on wider or taller screens. How to play lives in Settings.
   - **Docs:** add the install steps to `README.md`, covering how to publish an update and the cache-version bump.
   - **Done when:**
     - William can add it to his iPad Home Screen.
     - It opens full-screen with the icon.
     - It plays with Wi-Fi off.
     - `npm test` still passes.

1. **Stacked 3D pile (done):** layered crates, where lower layers are tappable only once uncovered, plus diagonal arrows. Solvability is tested in `tests/level.test.js`, and the layer rules in `tests/board.test.js`.
2. **Win/lose polish (done):** star rating, level-complete screen and retry flow.
3. **Boosters (done):** +1 temporary slot, shuffle board, freeze dragons and remove one colour.
4. **Random events (done):** frozen dragon, jammed cannon.
5. **Meta layer (done):** level map, daily spin, sign-in rewards and a shop. Ads and purchases are stubs.
6. **Sound effects and haptics (done):** on/off switches in settings, and sound in the pause menu.
7. **Save progress (done):** stored locally on the device, with Start over in Settings.

## Polish (after the steps)

The plan, in batches. The decisions William made are noted where they apply.

1. **Rough edges (done):**
   - The frame loop stops while nothing moves: on the menus, and on a paused or finished level.
   - Switching away from the app pauses a running level.
   - A "New version ready. Tap to update." banner replaces relaunching twice. It only shows on the home screens.
   - Locked slots say they last this level only and show a price pill. Unlocks stay per level (decided). Tapping VIP uses the +1 slot booster.
   - Toasts queue instead of replacing each other, and repeats are skipped.
   - Crate layers are raised less, and the top crate of a stack has a white rim, so it's clear what you tap.
   - Clearer coin counter, and a new page tagline.
2. **Teaching and clarity (done):** guided level 1, "New!" cards for each mechanic, an idle hint, blocker highlight, upcoming-colour preview, waiting-cannon look, danger warnings, bigger hearts, colour-blind symbols (on by default, decided), booster explanations.
3. **Difficulty and economy (done):** a capped difficulty curve with breather and boss levels, a playtest bot for levels 1–30, continue for +1 heart, and a lost level keeps half the coins it earned (decided).
4. **Feel and juice (done):** a ring where a crate launches and where its cannon lands (with a soft thud), a white ring and a coin flying to the counter on every hit (the counter swells as coins land), combo pitch, the win screen counting up its coins, the dialogs popping in, the home screen fading in and its screens sliding in, and an original music loop (F major, 8 bars, 100 bpm) with its own switch. Music stops while the app is hidden.
5. **Map and meta (done):** upward map with themed chapters, unlock animation, a big Play button, star chests, reward animations and countdown, owned counts in the shop, iPad side scenery (towers, dunes and clouds either side of the game in the Home Screen app).
6. **Housekeeping (done):** How to play (six numbered steps) and the version in Settings, and carrying on a level after the app was closed partway through.
7. **Crates (done):** crates are toy blocks with strong outlines and bevels (William chose these over wooden crates), and the white rim on raised crates is gone because the outline does its job. A freed crate goes out to the edge, then clockwise round a lane with a faint rail to its slot (always clockwise, decided). Far trips take longer, from 0.3 to 0.9 s (decided); the board is about 9% smaller to fit the lane, and the playtest bot still wins levels 1–30 with as many hearts left as before.
8. **Dragons (done):** a new head (long skull, heavy brow, swept-back horns, spiky frill, slit-pupil eye, fangs, whisker), segments drawn as dragon scales (also in the coming-next strip), and a hit pulls the head end back one space (decided: a full space, Clear a colour pulls back too, one slate-blue head colour for both dragons). Dragon speeds were retuned with the playtest bots to keep the same challenge.
9. **Plazas (done):** every level has its own plaza: four spots for the girl, sand or grass, a faint track on some levels, six path shapes, and one dragon on levels 1–10, then a mix with two on bosses (decided). From the original game's clip: dragons follow a set route there, but no track is drawn.
10. **Cannons and the princess (done):** real cannons that aim, recoil and smoke; crates with 2–5 shots that still add up to the dragons; a new princess with four moods, and her lines at the start and end of a level and when hit.
11. **Loading and home screens (done):** a 2-second loading screen you can tap to skip, with our own dragon and princess dressed for the beach; a home screen with only the current level; the map moved behind a small Past levels button (decided).
12. **No ice storms (done):** removed for good (decided); jams stay as the one random event, now every 28–44 s, and two dragons each move at 80% speed so two-dragon levels stay fair without the freezes that used to slow them.
13. **Crate rework (done):** any crate in the way blocks (no flying over, no corner squeezes), flat boards to start, stacks of 2 from level 11 and tunnels from level 21 on about a third of levels each, segment colours dealt in the order crates come free. Tested in `tests/board.test.js` and `tests/tunnels.test.js`.
14. **Clearer blocking (done):** grid tiles in place of corner dots, and a red path and outline after a blocked tap (`board-grid.js`, `describeBlock`). Tested in `tests/help.test.js` and `tests/effects.test.js`.
15. **Mystery crates (done):** black "?" crates from level 15 that show their colour and shots once their way out is clear. Tested in `tests/mystery.test.js`.

## Acceptance checks

- `npm test` passes.
- Every generated level can be cleared.
- Tapping a blocked crate never removes it.
- A covered crate can never leave.
- A full cannon bar always shows "Need more cannon slots".
- Shots never exceed segments, and progress reaches exactly 100% on a win.
- Only a win, or the coins a loss keeps, changes saved progress, and stubbed purchases never grant anything.
- The playtest bot wins every level from 1 to 30.
- Progress survives closing the app, and a damaged save still opens the game.
- Nothing redraws while the game is on the menu or paused.
