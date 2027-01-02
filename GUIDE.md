# Response Style (Token Saving)
- Apply the fix directly; skip explanations unless asked.
- After making changes, reply with one short summary line.
- Mention caveats only for breaking changes, data-loss or security risks, or anything left unfinished or untested.
- Don't re-read files just to confirm an edit, but after JS changes run `node --check` on the changed files and any relevant tests.

# Beginner guide

## What is this?
A website made of 3 kinds of files:
- `.html` = the content (text, buttons, pages)
- `css/style.css` = how it looks (colors, spacing)
- `js/app.js` = what it does (clicking, counting)

GitHub Pages hosts these files for free. Flask (Python) needs a running server, which GitHub Pages does not offer, so we use plain HTML/CSS/JS instead.

## Turn on the live link (one time, ~1 minute)
1. Open https://github.com/C24-S60348/SaraApp
2. Click **Settings** (top tab) → **Pages** (left menu).
3. Under **Build and deployment → Source**, choose **Deploy from a branch**.
4. Under **Branch**, choose `main` and folder `/ (root)`, then **Save**. (The site deploys from `main` only — push to `main` and the live site updates.)
5. Wait 1–2 minutes and refresh. A green box shows: **Your site is live at https://c24-s60348.github.io/SaraApp/**

## Change something
Just tell Claude, e.g. "make the title red" or "add a Gallery page". Claude edits the files and pushes. Refresh the link after ~1 minute (hard refresh: Ctrl+Shift+R).

## Project `.md` hint files (read this first!)
Every project in this repo keeps a `.md` hint file inside its own folder, for example **`games/lari/LARI.md`**. It records the goal, plan, Firebase paths, asset todo list, test checklist and next steps.

**For every AI / future project:**
1. **Search first.** Before changing anything, read root `AGENTS.md` and look for the project's `.md` hint file (search all `*.md` files, skipping `.git`, e.g. `find . -path ./.git -prune -o -name '*.md' -print`). Read the matching project `.md` in full before opening or editing its code.
2. **Follow it.** Treat its Goal, plan, todo list and rules as the project brief. Do not skip steps or delete its notes.
3. **Update it every step** (or every few steps). Keep current architecture, state and the open checklist in the hint file; append step history to a progress log (Slovo: `games/slovo/docs/PROGRESS.md`). Mark finished items, add decisions/bugs/files changed, and write the next move so a fresh chat can continue without guessing.
4. **Start fresh for a new big step.** The updated hint file carries the plan forward; use a new chat/session to keep context small.
5. If a project has no `.md` yet, create one in its folder (e.g. `games/lari/LARI.md`) before starting work.

The casual notes below are still useful; the project `.md` is the detailed working plan.

## Reference folder / big assets (keep the repo light)
- **NEVER delete a reference file until you have read it first**, and never delete the `reference/` folder itself. Only delete temporary files inside it after implementation is successful.
- Keep the `reference/` folder itself (do not delete the folder).
- A reference file/asset over **10 MB** must not be kept in the repo. If it is over 10 MB, ask to remove it, and remove it after the implementation is successful.
- Keep only the assets the app actually uses. Delete temporary reference files once the feature is implemented, but keep the `reference/` folder.
- When using a reference, make a quick checklist of what to look at/copy (UI idea, game rules, Firebase/room flow, assets needed) and confirm what is actually needed before keeping any files.

## Tools, servers and logs (avoid huge files)
- **Never start Xvfb** (the virtual display). If it is truly needed, ask the user first, send its logs to `/dev/null`, and stop it afterwards.
- Never leave a background process writing to a log file. Redirect logs to `/dev/null`, stop local test servers when done, and delete temporary log files.
- Watch out for giant logs (an Xvfb log once grew past 100 GB and filled the disk). Check for and remove leftover `/tmp` logs after testing.
- No file in the repo over **10 MB** without asking first; keep only the assets the app actually uses.

## Test on your computer (optional)
Double-click `index.html` and it opens in your browser.

## Home page and list of apps
- **Home page** — `main.html` (settings: `main-settings.html`, `js/main-settings.js`, data: `js/mainpage-db.js`): only the projects currently being focused on; the owner chooses what goes there. Tiles (image, title, link) are stored in Firebase at `adminMainpage/public/tiles` and edited with a password on `main-settings.html`.
- **List of apps** — `index.html` (rendered by `js/app.js` from `data/todos.js`, images/order via `js/appimages-db.js` and `apps-settings.html` / `js/apps-settings.js`): every project in the repo. The nav labels this page "Home" and its heading is "Our Apps", but it is the full list of apps, not the curated home page. Card order is shared at `appOrderRooms/MAIN/order` and card images at `adminApps/public/images`.
- Don't treat the two pages as the same: to change the list of apps, edit `data/todos.js`; to change the curated home page, edit tiles in `main-settings.html`.

## List of apps (every project)

### Main Page (curated home page)
`main.html` with `main-settings.html`, `js/main-settings.js` and `js/mainpage-db.js`. A page of tiles (image, title, link) that you edit yourself in Settings. Shared for everyone through Firebase (`adminMainpage/public/tiles`); Settings is password-protected and lets you add, edit, reorder and delete tiles and upload images. Each card has a title, status (todo / doing / done), a description and an optional `link` to a page or game; the data behind the full list is `data/todos.js`.

### Chess Coach
Files are in `games/chess/` (`index.html`, `chess.css`, `engine.js`, `data.js`, `coach.js` and the project plan/hint file **`CHESS.md`**). It adapts to the player's skills (tactics, openings, endgames, playing):
- **Coach tab** — onboarding level question, skill bars, estimated rating, today's plan, progress stats and quick tips.
- **Play** — play the AI coach (Pawn / Knight / Bishop / Queen) with a review after each move (best / good / inaccuracy / mistake / blunder), plus hint, undo, flip and promotion.
- **Openings** — 7 verified openings with notes per move, key ideas and a practice mode.
- **Puzzles** — 3 packs (Mate in 1, Tactics, Endgames), 13 verified puzzles with hints and solutions.
Content (openings, puzzles, feedback texts, levels) lives in `data.js`. Progress is saved in the browser and can be synced with a 4-letter code at `chessCoachRooms/<CODE>` (no rule change). Read `CHESS.md` before editing. Top bar links to the game from the "Chess Coach" card on the list of apps (`index.html`).

### Event Plan Maker
`planner.html` with `css/planner.css` and `js/planner.js`. Plan a committee event: timeline with auto start/end times, buffer, PIC and description; checklist (book place, food, goodies) with progress bar; emcee script generated from the timeline; deco items with PIC and notes; feedback tab with Microsoft Form link, to-do and suggested questions; info (suggestion) buttons. Saved per browser only for now.

### Tanam Tanam game
Files are in `games/tanam/`. Plant info is in `plants.js`. The plant pictures are drawings made in code (no emoji). They are placeholders and can be replaced with Canva images.
- **Kuiz Tanam (Tanam Tanam quiz):** `games/tanam/kuiz.html` (button "Kuiz 2 Pemain" on the Tanam Tanam menu), `kuiz.js`, `kuiz.css`, `kuiz-data.js`. Questions are in `games/tanam/kuiz-data.js` (one bank of 20 per plant): the first answer of each question is the right one (the game shuffles them). The admin list is `games/tanam/kuiz-admin.html`. Online rooms live under `tanamRooms` in Firebase, so the rules in `firebase.rules.json` must include it.
- **Belajar Menanam (learning path):** `games/tanam/belajar.html`, `belajar.js`, `belajar.css`, `belajar-data.js`, opened by the "Main" button on Tanam Tanam. Lessons and which questions belong to each tahap are in `games/tanam/belajar-data.js`. Stars are saved in the browser; the gear (Tetapan) has "Padam kemajuan belajar" to reset them.

### Lari Lari game
Files are in `games/lari/` (`index.html`, `lari.css`, `questions.js`, `art.js`, `lari.js`, and the project plan/hint file **`LARI.md`**). Two players race; each obstacle asks a very simple 2–3 button question for early readers. Modes:
- **Quick Game** — online auto-match (no codes).
- **Search Lobby** — live list of open races; tap Join, or Open a Room to host.
- **2 Players, 1 Screen** — local split screen (P2 flipped on upright phones, same as Tanam Tanam).
Online rooms use `lariRooms/<4-letter code>` and the public lobby uses `lariRooms/LOBB/rooms` in the existing Firebase database, so no rule change is needed. Questions are in `questions.js`; read `LARI.md` before editing and update its progress log afterward. Picture/emoji art and sounds are placeholder code assets — see the asset todo list in `LARI.md`. The top bar also has a **✦ 3D** link to the 3D edition. **Wrong-answer twist:** every wrong answer randomly knocks off a leg or hand (SVG part hidden + feedback label), and the 5th wrong answer takes the ears and loses the race — in local and online modes (elimination is synced to the other player).

### Lari Lari 3D
Files are in `games/lari3d/` (`index.html`, `lari3d.css`, `engine.js`, `world.js`, `game.js` and the project plan/hint file **`LARI3D.md`**). It is the same two-player reading race (same questions, sounds, friendly names and 3 modes: Quick Game, Search Lobby, 2 Players 1 Screen) but rendered in a custom WebGL2 engine with no 3D library and no binary assets:
- **World:** a tropical sunset boardwalk over a reflective lagoon, built entirely in code. Procedural models, textures, animation, emissive glow, baked vertex lighting, exponential fog, planar water reflection, HDR bloom, motion blur, ACES color grade and GPU instancing.
- **Streaming:** 20-unit chunks are generated only ahead of the racers; chunks the camera has passed are deleted and their GPU buffers freed. Per-view culling skips anything behind the camera.
- **FX panel:** the **✦ FX** button opens effect toggles (Bloom, Motion blur, Planar reflection, Exponential fog, Color grade, Baked lighting), quality presets (High / Balanced / Performance) and live stats. URL hooks: `?quality=high|balanced|perf`, `?fx=off`, `?noadapt=1`, `?dpr=1`, `?debug=1`.
- **Online:** `lari3dRooms/<4-letter code>` + `lari3dRooms/LOBB/rooms` in the same Firebase database (no rule change). Opponent strip on top, your 3D chase view below.
- **Fallback:** if WebGL2 is missing, a card links to the 2D game. The 2D top bar links here with **✦ 3D**.
Read `LARI3D.md` before editing and update its progress log afterward.

### Слово (Slovo) — Russian flashcard dungeon
Files are in `games/slovo/` (`index.html`, `slovo.css`, `data.js`, `art.js`, `slovo.js`, `manifest.webmanifest` and the project plan/hint file **`SLOVO.md`**). A single-player flashcard dungeon adventure (Bookworm-style) for learning Russian; a Chinese pack is planned next.
- **Controls:** `←` / `→` change card, `Space` flips (also click/tap cards and on-screen buttons). No "I know / I didn't know" buttons.
- **Flow:** choose hero (Kai sword — Neon Ronin, Mira mage staff — Violet Arcanist, Rook longbow — Solar Ranger, Bastion hammer — Iron Tank, Lumen tome — Dawn Healer, Vex daggers — Shadow Assassin) → weapon awakening → dungeon map → Dungeon/Play (first time: story intro) → battle → next level. Normal monster HP scales with weapon damage so every level still asks all 6 words. **24 word levels (greetings, numbers, food, home, people, world, actions, questions, colors, travel, body, clothes, animals, school, weather, feelings, technology, daily routine, nature, jobs, tastes, transport, communication, time) with 6 words each + 6 bosses across 6 acts. Every level has its own title (e.g. Echo Gate, Circuit Bazaar, The First Word). Bosses pull words from all earlier levels.** "Слово" (Slovo) means "word" in Russian, explained in the story, Study header and Help.
- **Boss-gated progression:** Level 1 and Boss 5 are open from a fresh start (so players who already know the words can skip straight to Boss 5). Bosses unlock in order (defeat Boss 5 to face Boss 10, then 15, 20, 25, 30), and beating a boss unlocks every regular level below it plus the level immediately after it: Boss 5 opens Levels 2-4, Level 6 and Boss 10; Boss 10 opens Levels 6-9, Level 11 and Boss 15; and so on to Boss 30 opening Levels 26-29. "Next level" skips locked nodes and the map highlights the next unlocked uncleared node after your furthest clear.
- **Battle:** the monster demands an English meaning; flip the matching Russian card from your hand to cast. Correct = random slash FX + damage; wrong = the card stays revealed, the monster hits you and you lose a heart. Dying is okay — the game encourages a retry and lists words to remember.
- **Stars & bonus fights:** 0 hearts lost = 3 stars. A flawless clear unlocks a Treasure Specter bonus fight; winning it upgrades your sword (+1 damage) or armor (+1 heart), whichever is lower. **17 small achievements unlock along the way.**
- **Study / Word Codex:** opens as a compact popup from the map toolbar's `📖 Study` button (same overlay pattern as `⚔ Duels`, not a main game screen); free flashcard browser sorted by level with titled filter chips, flip, Close/Esc, and `←`/`→`/Space` keys; the meta line shows level number, title and Russian topic; tapping any Study or battle card speaks the Russian word aloud (also a "Hear it" button in Study).
- **Look:** flat neon UI with semi-transparent panels/cards (sky shows through) and subtle inset top highlights on buttons, procedural SVG heroes/monsters, canvas sky with stars, wind, shooting stars and passing birds/butterflies. Phone/low-power mode removes backdrop blur, continuous decorative animations and heavy SVG filters; the sky canvas runs light (~20 fps, fewer stars, paused during battles/modals). All art/sound is code-generated (shared `js/sfx.js`); progress is saved in this browser only (`localStorage` key `saraapp-slovo-v1`), player name stored in `state.name` (max 16 chars) and persistent random `state.playerKey`; Firebase record stored at `slovoRooms/RANK/players/<playerKey>` (4-char `RANK` child, rules-compatible: `*Rooms` collection). Players leaderboard modal shows sorted rankings and lets user change name. On phones every screen fits the viewport with no page scrolling; the top bar has a fullscreen button and an Install button when the browser offers PWA install (or an Add to Home Screen hint on iOS). The page registers the root service worker `sw.js` (cache-first shell with background refresh for instant opens), and `games/slovo/manifest.webmanifest` makes Слово installable as its own standalone app. Version and last-updated date live in `data.js` (`APP_VERSION`, `APP_UPDATED`) and appear at the bottom of the `?` Help modal. The top bar has a persisted **Aa Roman** toggle (rightmost button) for romanized words, also available in Settings (shows e.g. “Slovo” with «слово» on card fronts and word chips) and a collapsed Danger zone where reset progress requires typing `I agree to delete` plus a final confirmation. **Online Duels / Quick Play & Lobby** (`⚔ Duels` on the map toolbar) offers two modes:

- **Duel rooms** (`slovoDuelRooms/<CODE>`): turn-based two-device mode; once both players are connected, **each votes for a level** (`votes/host`, `votes/guest`; matching votes pick that level, a split vote has the host's start choose one of the two at random; the host still presses Start). The level list includes **All levels** — a special mixed deck using all 144 words across the 24 word levels (5-card hands, 14 monster HP, Lexicon Dragon boss-style art) — for both online and bot voting. In the arena both heroes are always visible: you stay in the foreground on the left, your opponent stands fixed beside/behind you, slightly higher and smaller as if further away — the layout never swaps when turns change. Players alternate flips, correct = 1 damage, wrong = lose a heart; more hits wins. Host stores compact game state at `slovoDuelRooms/<CODE>/game`; guest sends card IDs to `moves/<seq>`; rejoin via `sessionStorage["saraapp-slovo-duel-room"]`; presence via `.info/connected` + `onDisconnect`; local progress/achievements unaffected.

- **Quick Play & Lobby** (`slovoDuelRooms/LOBB/rooms/<CODE>`): public open-room index (`LOBB` is a 4-char child allowing nested writes). **Quick Play** searches the public index for a random waiting player — joining their room if found, otherwise advertising its own and waiting (~8s) while watching for another quick room. If nobody is found it asks *"Do you want to play with a bot?"*; **Play with bot** opens a **vote-for-the-level bot lobby** (same picker, preview and All levels option, defaulting to your next uncleared level) with **Start duel vs Byte Bot**. Bot duels use the same rules, UI, rematch (keeps the chosen level) and a **Change level** button on the result screen that returns to the picker. Private-code create/join and rejoin (via saved sessionStorage) also supported. Firebase rules allow nested writes under any valid 4-char child code; index-like data can live under reserved node `LOBB`.

Both modes share the same core logic (turn-based flip, 1 damage correct, 1 heart wrong, monster HP capped at 14; All levels mixes all 144 words with 14 HP and 5-card hands). Romanized words setting (`state.romanize`) is preserved across reset and shows e.g. «слово → Slovo». No Firebase needed for offline single-player.

Read `games/slovo/AGENTS.md` and `SLOVO.md` before editing; keep current state in `SLOVO.md` and append step history to `games/slovo/docs/PROGRESS.md`.

### Pet Puzzle Battle
Files are in `games/pets/` (`index.html`, `pets.css`, `pets.js`, `pets-ai.js`, `pets-online.js`). Two players, two pets; take turns matching blocks on one screen. Open the game, press "Play online", and create or join a room with a 4-letter code. Online code: `games/pets/pets-online.js`. The database is Firebase project `saraapp`; the rules are in `firebase.rules.json`.

### Zuma Duo
Files are in `games/zuma/` (`index.html`, `zuma.css`, `zuma.js`, `zuma-online.js`). P1 uses the keyboard on the left, P2 uses the mouse on the right. Press "Play online" in the game. The player who creates the room is the host: they pick the level, play P1 (left) and their device runs the game. The friend joins with the 4-letter code and plays P2 (right). Online code: `games/zuma/zuma-online.js`.

### Elements
`apps/elements/` (`index.html`, `elements.css`, `elements.js`): a glowing card carousel with live fire / lotus / sun / wind effects.

### Online Bingo
`bingo/` (`index.html`, `bingo.css`, `bingo.js`): Online Bingo. The host makes a room (`bingoRooms/CODE`) and draws numbers; players join with the code and get their own card. Needs the Firebase rules published (see below).

### Battleship
`games/battleship/` (`index.html`, `battleship.css`, `battleship.js`, `assets.js`): two players, two phones. Hide your fleet and take turns firing. Sink every ship to win.

### Kad Kahwin Designer
`apps/kadkahwin/index.html`, `kad.css`, `kad.js` (the "Kad Kahwin Designer" card in `data/todos.js` appears on the list of apps at `index.html`; the current nav bars don't link to it directly).
- Card preview: Jawi/Rumi header, 4 couple-name fonts, "Khas Untuk" guest name, event details, Google Maps QR code; download PNG/PDF.
- **Guest (shared)** = `kadkahwinRooms/MAIN` in Firebase: anyone can change it, and everyone loads it first.
- **Save as Public** = `kadkahwinRooms/<4-letter code>` with `visibility: "public"`; it appears in the "Public list" for import.
- **Save as Secret** = same path with `visibility: "secret"`; an optional password encrypts the data client-side (PBKDF2 + AES-GCM), so no password prompt appears when importing a secret card that has no password. **Secret cards saved without a password are not encrypted — anyone with the 4-letter code can read the data.**
- **Save local (JSON)** / **Import local JSON** uses a nice filename (`kad kahwin <groom> dan <bride> - <guest>.json`). Local autosave is kept in the browser too.

### Puzzle Car
`games/puzzlecar/` (`index.html`, `puzzlecar.css`, `puzzlecar.js`, `engine.js`, `assets.js`): slide the cars out of the way and free the red car. Play alone or race a friend on the same puzzle.

### ENPA
`apps/enpa/index.html` (plus `apps/enpa/html/` and `apps/enpa/enpa-html.zip`): learn Non-Profit Organization accounts with the Chess Club example; editable HTML edition with Mix & Match games for Subscription, Trading, Income & Expenditure and Statement of Financial Position. Its card comes from `data/todos.js` like the other apps (so it can be sorted and given a card image on the Our Apps page); `main.html` no longer has a hardcoded ENPA fallback tile.

### My Ikhtiar
`ikhtiar/` (`index.html`, `app.js`, `core.js`, `data.js`, `store.js`, `labs.js`, `chart.js`, `sound.js`, `view-*.js`, own `manifest.webmanifest` and `sw.js`): standalone mobile-first personal health tracker PWA ("Ikhtiar, then tawakkal"). It has its own service worker and is not listed in `data/todos.js` or in the curated home page tiles.

## Sound
All games use `js/sfx.js`, which makes the sounds in code (no audio files). The "Sound" button in each game mutes them.

## Online multiplayer
See `online.html` (also on the website) for what is needed.

## Git commits / pushing
- `C24-S60348` is the **pusher / author**.
- **Always `git push` after committing changes.** Local commits do not update the live site — every task must end with the commits pushed to `main`.
- Commit author: `C24-S60348 <71675063+C24-S60348@users.noreply.github.com>`. The committer and the `Co-authored-by:` trailer must match the AI tool actually doing the work (not always OpenCode), using that tool's name and email.

## Firebase (use for every project)
- Every project/app in SaraApp should have Firebase integration where it makes sense (reliable shared data). Use the existing SaraApp Firebase project/config.
- Every new project implemented here should store its shared data in our Firebase database (follow the naming rules below).
- Publish `firebase.rules.json` once. New features need no rule changes if they follow the names:
  - A top-level path ending in `Rooms` (e.g. `chessRooms/ABCD`) is an open game room with a 4-letter code.
  - A top-level path starting with `admin` (e.g. `adminMainpage`) is locked: saving needs `key` = SHA-256 of the admin password, and only the `public` child can be read by everyone.
  - For shared/public content, use a clear top-level path (e.g. `kadkahwinPublic/...`) and keep secrets (like passwords/codes) handled carefully (prefer storing only a hash when protecting edits/access).
