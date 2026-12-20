# Dragon Watch

A portrait colour-match puzzle game: tap arrow crates to free them, and they become cannons that shoot matching segments of two dragons heading for the girl.

- **Play:** `npm start`, then open the address it prints. Any static server works; opening the file directly doesn't, because the game uses ES modules.
- **Test:** `npm test` (Node 20+, nothing to install).
- **Rules, structure and code standards:** see `BRIEF.md`.
- **Crates:** a crate leaves only if nothing is in its way. Tap a blocked one and its path lights up red to whatever stops it. A freed crate slides out to the edge of the pile, runs clockwise round the rail to its cannon slot, and the cannon fires once it lands. Early levels are flat; from level 11 some have stacks two high, and from level 21 some have tunnels that push out more crates as their mouth clears. From level 15 some levels have black mystery crates marked "?", which show their colour and shots once their way out is clear.
- **Cannons and the princess:** cannons aim, kick back and smoke; crates hold 2–5 shots that always add up to the dragons; the princess has four moods and says a line at the start and end of each level.
- **Plazas:** every level has its own plaza: the girl in one of four spots, sand or grass, sometimes a faint track showing the dragons' route, and one dragon on levels 1–10, two on bosses and some later levels.
- **Dragons:** every hit knocks the dragon back a space, so keep the cannons firing to hold them off.
- **Difficulty:** levels get harder, then level off. Every 10th level is a boss and every 5th a calmer breather. Losing keeps half the coins you earned, and you can carry on once for 90 coins.
- **Home:** a short loading screen (tap to skip), then a home screen with just the level you are up to and a big Play button.
- **Past levels:** a small button opens the map, where the levels climb upward in chapters of 10, each ending on a boss. Replay levels for stars; 20 stars in a chapter open its star chest.
- **Music:** an original tune, made in code like the sound effects, so it needs no download and works offline. Switch it off in Settings or the pause menu.
- **Help for new players:** How to play in Settings, a guided first level, a "New!" tip the first time each mechanic appears, a glowing hint when you're stuck, and colour symbols (switch them off in Settings).
- **Progress** (levels, stars, coins, boosters, streaks, tips seen, settings) is saved on the device, and so is a level you leave partway through: reopening offers to carry on. The Home Screen app keeps its own save, separate from the same site open in a Safari tab, and removing the app from the Home Screen deletes it. **Start over** in Settings clears it.
- **Not yet:** ads and real-money purchases are placeholders that never charge. Vibration only works on phones whose browser allows it (not iPhone or iPad).

## Put it on an iPad Home Screen

The game is a small website. Once it's online, Safari can add it to the Home Screen. It then opens full-screen with its own icon and plays without Wi-Fi.

### 1. Put it online with GitHub Pages (free, one time)

1. Sign up at [github.com](https://github.com), or sign in if you already have an account.
2. Click **+** (top right) > **New repository**. Name it `dragon-watch`, choose **Public**, and click **Create repository**.
3. On the new page, click **uploading an existing file**. Drag in **everything inside** the `dragon-watch` project folder: the files and the `src`, `icons`, `fonts`, `tests` and `tools` folders. Don't drag the folder itself. Click **Commit changes**.
4. Open **Settings** > **Pages**. Under **Branch**, pick `main` and `/ (root)`, then click **Save**.
5. Wait a minute or two and refresh. The page shows the address, for example `https://your-name.github.io/dragon-watch/`.

### 2. Add it to the iPad

1. Open that address in **Safari** on the iPad. Other browsers can't add apps to the Home Screen on iPadOS.
2. Let the page load fully once while online. This is when it saves itself for offline play.
3. Tap **Share** (the square with an arrow) > **Add to Home Screen** > **Add**.
4. Open **Dragon Watch** from the Home Screen. It runs full-screen, and works with Wi-Fi off.

### Publishing an update

1. Open `service-worker.js` and raise the number in `CACHE_VERSION`, for example `dragon-watch-v1` to `dragon-watch-v2`. Without this, installed copies keep the old version.
2. Run `npm test`. It fails if a game file or stylesheet is missing from the offline list (`APP_FILES` in `service-worker.js`), so add any new file there.
3. Upload the changed files to the GitHub repository (**Add file** > **Upload files**, then **Commit changes**). Pages republishes within a few minutes.
4. On the iPad, open the app while online. When the new version has downloaded, the home screen shows **New version ready. Tap to update.** Tap it. (Closing and reopening the app also works.)

### Icons and font

- The icons in `icons/` are drawn in code. After changing the drawing, regenerate them with `node tools/make-icons.js`.
- Fredoka is self-hosted in `fonts/` under the SIL Open Font License (`fonts/OFL.txt`), so it works offline.
