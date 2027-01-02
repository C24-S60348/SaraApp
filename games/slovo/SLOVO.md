# Слово (Slovo) — Russian flashcard dungeon

Project hint file. Read with `AGENTS.md` before editing. Step history is in `docs/PROGRESS.md`; append new steps there, not here.

## Goal

- A small flashcard dungeon for learning Russian. A Chinese pack is planned for later.
- All art and sound are code-generated. No binary assets.
- Controls everywhere: `←` / `→` change card, `Space` flips/casts. Click, tap and on-screen buttons also work. No self-report buttons.
- Flow: hero select → weapon awakening → dungeon map → briefing → battle → next level. Story intro shows once on the first Dungeon/Play press.
- 192 Russian words. 32 word levels (6 words each) + 8 bosses across 8 acts = 40 nodes.
- Every level has a title. Bosses draw words from all earlier levels. «Слово» (Slovo) means "word" in Russian.
- 6 heroes: Kai (sword, Neon Ronin), Mira (staff, Violet Arcanist), Rook (longbow, Solar Ranger), Bastion (hammer, Iron Tank), Lumen (tome, Dawn Healer), Vex (daggers, Shadow Assassin).

## Progression

- **Boss-gated + sequential map.**
  - Level 1 (`l1`) and Boss 5 (`b1`) are open from a fresh start.
  - Clearing a regular level opens the next regular level in line (`Level 1 → 2 → 3 → 4`, `Level 6 → 7 → 8 → 9`, etc.) via the previous regular level (`prevRegularLevel`).
  - Bosses unlock in order: Boss 5 → Boss 10 → 15 → 20 → 25 → 30 → 35 → 40.
  - Beating a boss unlocks all regular levels below it, the regular level right after it, and the next boss.
  - Boss 5 (`b1`) → Levels 2-4 (`l2-l4`), Level 6 (`l5`) and Boss 10 (`b2`).
  - Boss 10 (`b2`) → Levels 6-9 (`l5-l8`), Level 11 (`l9`) and Boss 15 (`b3`).
  - Boss 30 (`b6`) → Level 31 (`l25`) and Boss 35 (`b7`); Boss 35 (`b7`) → Levels 31-34 (`l25-l28`), Level 36 (`l29`) and Boss 40 (`b8`); Boss 40 (`b8`) → Levels 36-39 (`l29-l32`).
- `gateBossFor(level)`, `prevRegularLevel(level)` and `isUnlocked(level)` in `slovo.js` hold these rules.
  - Bosses need the previous boss cleared.
  - A regular level unlocks if the previous regular level (`n - 1`) is cleared, or if the boss right before it (`b.n === level.n - 1`) is cleared, or if the next higher-numbered boss (`b.n > level.n`) is cleared.
  - Level 1 is always open.
- Locked nodes show a toast naming the gate boss / previous level.
- `nextLevel(level)` returns the next unlocked node after a level (skips locked nodes). Used by victory/reward "Next level".
- `nextLevelId()` returns the next unlocked uncleared node after the furthest cleared node. Used by map highlight, Dungeon/Play and duel defaults.
- Stars save at the best result: `cleared[levelId] = { stars, bestCombo }`.
- 3 stars = no hearts lost. 2 stars = 1-2 hearts lost. 1 star = 3+ hearts lost.
- A 3-star clear unlocks one Treasure Specter bonus fight per level if gear is not maxed.
  - Bonus fight: 2 HP, fixed 1 damage per hit, 4-card hand.
  - Win gives +1 sword or +1 armor, whichever is lower (random on ties). Max 3 each. Stores `bonusClaimed[levelId] = "sword" | "armor" | "none"`.
- 19 achievements (`D.ACHIEVEMENTS`). Rules are in `slovo.js` `ACH_RULES`; saved in `state.achievements`.

## Battle rules

- Hearts = `BASE_HP (5) + armor`; full heal before every fight.
- Normal level: sword damage = `1 + sword` per correct flip. Monster HP = question count × sword damage, so every level still asks all its words (6-21 questions).
- Bosses: fixed 1 damage per correct flip. HP is `bossHp` (10, 14, 18, 24, 28, 30, 32, 36). Boss words come from its `pool` (all earlier levels up to that point).
- A normal battle gives a hand of 3-5 cards from the level pool (bonus = 4, bosses use their pool).
- Right answer: card flips to its back, combo +1, monster loses HP, slash FX and damage pop play. If HP hits 0, victory.
- Wrong answer: card stays flipped, dims and turns red; cannot be picked again that round. Combo resets. Hero loses 1 heart and the monster lunges. At 0 hearts, death overlay opens with missed words.
- During battle: `←`/`→` move selection, `Space` casts, `Esc` asks to leave (unless a slash is still animating).
- Boss plans mix about 80% unique words from the pool (unmastered words first) and about 20% repeats.
- Bonus fights always deal 1 damage and use 2 HP.

## Screens and overlays

- **Story** (`#screen-story`): 3 cards. `→` or Continue advances. Skip intro button. Shown once from Dungeon/Play, not on launch.
- **Hero** (`#screen-hero`): 6 heroes. Confirm disabled until one is picked. Re-openable from map "Change hero".
- **Blade** (`#screen-blade`): weapon awakening scene, then Enter the Glitch Dungeon → map.
- **Map** (`#screen-map`): hero panel with gear pips and stats, toolbar (Study, Duels, Achievements, Players), Dungeon/Play button, 8 act pages with 40 nodes, pager dots. Next node glows. Locked node explains the gate boss. With Aa Roman on, node titles include the romanized Russian theme (`LV 1 Привет · privet · Greetings`); toggling re-renders the map.
- **Briefing** (`#overlay-brief`): title, tagline, monster, HP/damage/pool info, word preview chips (12 sample for big boss pools), Fight / Replay button.
- **Battle** (`#screen-battle`): HUD (act, title, hearts, sword, armor, combo), hero vs monster, demand bubble, monster HP bar, hand cards, Flip & Cast controls.
- **Victory** (`#overlay-victory`): title, clear line, stars, stats, bonus box, Next level →, Map.
- **Reward** (`#overlay-reward`): upgraded hero art, reward icon/text, Next level →, Map.
- **Death** (`#overlay-death`): encouraging copy (first death: "You fell — and that's okay."), stats, Words to remember chips, Retry, Map.
- **Study / Word Codex** (`#overlay-study`): popup from map toolbar. Flashcards sorted by level, titled filter chips, flip, `←`/`→`/`Space`, Close/Esc, Hear it button and tap-to-speak (`ru-RU`).
- **Duels** (`#overlay-duel`): simple menu with two choices — **Quick Play** (random match / public lobby / Byte Bot offer) and **Private Game** (create room code, join with code, rejoin saved room). Then lobby/vote screen and result.
- **Other overlays**: Achievements ("Little Victories", 19 grid), How to play, Settings (collapsible Danger zone), Confirm, toasts.
- **Top bar**: brand (hard refresh: clears caches + SW, reloads), Map (confirm in battle), Help, Fullscreen, Install (PWA hint on iOS), Sound. On Slovo screen also Aa Roman toggle.
- **Settings reset**: requires typing `I agree to delete` plus final confirm. Clears progress and replays intro; keeps `romanize`.
- **Duel rules**: turn-based; correct flip = 1 damage, wrong flip = lose a heart. More hits wins; final hit breaks tie. Duel monster HP capped at 14, 5 hearts, 5-card hands. All levels duel uses all 192 words, 14 HP, 5 cards, Lexicon Dragon.
- **Duel rooms**: `slovoDuelRooms/<CODE>`. Host is authoritative. State in `game`; guest sends card IDs to `moves/<seq>`. Rejoin via `sessionStorage["saraapp-slovo-duel-room"]`. Presence via `.info/connected` + `onDisconnect`. Both players vote for a level (`votes/host`, `votes/guest`); matching votes pick it, split vote lets host Start pick one of the two at random.
- **Quick Play**: public index `slovoDuelRooms/LOBB/rooms/<CODE>` (4-char `LOBB` child allows nested writes). Searches for a waiting room, joins it, or opens its own and waits ~8s. If none found, offers Byte Bot duel. Bot duel voting supports Any/All levels, rematch keeps level, Change level returns to picker.

## Data (`data.js`)

- Exports `window.SLOVO_DATA`: `lang`, `langLabel`, `APP_VERSION`, `APP_UPDATED`, `WORDS` (192), `WORD_BY_ID`, `ACTS` (8), `LEVELS` (40), `BONUS_MONSTER`, `BONUS_HP`, `BONUS_HAND`, `MAX_SWORD` (3), `MAX_ARMOR` (3), `BASE_HP` (5), `STORY` (3), `ACHIEVEMENTS` (19), `levelById(id)`.
- Word shape: `{ id, lvl, ru, tr, en, emoji, ex, exEn, note }`. `lvl` matches the word level `n`.
- Word level shape: `{ id, n, act, kind: "level", ru, tr, en, title, tagline, clearLine, words, hp, hand, monster }`.
- Boss shape: `{ id, n, act, kind: "boss", ru, tr, en, title, tagline, clearLine, pool, bossHp, hand, monster }`.
- Node order (by `n`): Act I `l1-l4,b1` (1-5), Act II `l5-l8,b2` (6-10), Act III `l9-l12,b3` (11-15), Act IV `l13-l16,b4` (16-20), Act V `l17-l20,b5` (21-25), Act VI `l21-l24,b6` (26-30), Act VII `l25-l28,b7` (31-35), Act VIII `l29-l32,b8` (36-40).
- Word level ids map to UI labels `LV n`: `l1` = LV 1, ..., `b1` = BOSS 5, `l5` = LV 6, `b2` = BOSS 10, ..., `b8` = BOSS 40.
- Bosses: `b1` Glitch Dragon, `b2` Echo Devourer, `b3` Void Emperor, `b4` The Silent King, `b5` Sky Warden, `b6` The First Word, `b7` The Star Archivist, `b8` The Last Word.
- **Chinese pack later**: add `data-zh.js` or swap `data.js` with same shape. Keep ids stable so saved state works. Helpers avoid hard-coded Russian content.

## State, storage, Firebase

- Single-player save: `localStorage["saraapp-slovo-v1"]`.
- State shape: `{ version, name, playerKey, hero, sword, armor, cleared, bonusClaimed, correctWords, achievements, stats: { fightsWon, deaths, maxCombo, totalCorrect, totalWrong, totalWords }, romanize, seenIntro }`. Loader rejects unknown levels/words/achievements.
- Single-player works offline. No Firebase needed for dungeon.
- Leaderboard: `slovoRooms/RANK/players/<playerKey>` (4-char `RANK` child, rules-compatible `*Rooms`). Fields include name, highest cleared, cleared count, stars, words learned, hero, sword, armor, updated. Players modal lists rankings and edits name.
- Duels: `slovoDuelRooms/<CODE>` and public lobby `slovoDuelRooms/LOBB/rooms/<CODE>`. Existing `*Rooms` rules cover these paths; no `firebase.rules.json` change needed.
- No secrets or private data in repo.

## Files and wiring

- `games/slovo/index.html` — screens, overlays, scripts (`../../js/sfx.js`, `data.js`, `art.js`, `slovo.js`).
- `games/slovo/slovo.css` — theme, map/battle/study layouts, FX keyframes, responsive rules.
- `games/slovo/data.js` — words, levels, story, achievements, version constants.
- `games/slovo/art.js` — procedural heroes, monsters, icons, SVG art.
- `games/slovo/slovo.js` — state, progression, rendering, battle, FX, duels, bot, events, keyboard.
- `games/slovo/manifest.webmanifest` — PWA manifest.
- `games/slovo/SLOVO.md` — this hint file.
- `games/slovo/AGENTS.md` — short agent rules.
- `games/slovo/docs/PROGRESS.md` — step history (Steps 1-30).
- Repo wiring: `data/todos.js` Slovo card; `sw.js` CORE includes Slovo files + manifest and tracks shell cache; `GUIDE.md` has a Slovo section.
- Page registers root `sw.js` (cache-first shell + background refresh). Version/date in Help footer from `APP_VERSION` / `APP_UPDATED`.

## Art, FX and sound

- `art.js` exports `SLOVO_ART`: `HEROES` (6), `heroById`, `heroSVG(id, { sword, armor })`, `monsterSVG(type, palette, { boss, label })` for 11 monster types, `icon(name)` for heart/sword/shield/star/lock/crown/bolt/book/trophy.
- Slash FX follow weapon type: sword slashes (5 variants), Mira arcane bolt + rune ring, Rook flying arrow. `burstFX`, hurt sparks, monster death rings, shock rings, damage pops, combo callouts every 3 combo, low-HP enrage cue.
- Ambient canvas: stars, wind streaks, shooting stars, butterflies/birds, polar glow. Pauses on hidden tab; reduced motion = static stars. Phone/low-power mode trims animations and blur.
- UI look: flat neon indigo/violet semi-transparent glass panels and cards (sky shows through), cyan/gold accents, subtle inset top highlights on buttons, no decorative gradients.
- Sounds use shared `js/sfx.js` (no audio files): click, swap, nope, whoosh, intro, go, shoot, hit, combo, spark, boom, win, lose, rewind, danger, power.
- Speech: Study Hear it and tap-to-speak use `speechSynthesis` with `ru-RU`; hidden if unsupported.

## Assets and open todo

- [x] Procedural SVG heroes (6), monsters (11 types incl. bosses + bonus), icons.
- [x] Code-drawn ambient sky and all FX/sound.
- [x] Flashcard controls, stars, bonus fights, sword/armor upgrades, 19 achievements, reset.
- [x] Study popup with titled level chips, flip, keyboard, speech.
- [x] Russian pack: 192 words, 32 word levels, 8 bosses, 8 acts, story, achievements.
- [x] Boss-gated progression (Level 1 + Boss 5 start open).
- [x] Online Duels, Quick Play, public lobby, Byte Bot, All levels, leaderboard.
- [x] PWA installable, fullscreen, no-scroll phone layout.
- [ ] Chinese (中文 / pinyin) language pack.
- [ ] Optional: more word levels/packs and pack switcher.
- [ ] Optional: background music, recorded Russian voice-over.
- [ ] Optional: custom Canva illustrations instead of procedural art.
- [ ] Optional: cloud progress sync/accounts, daily review mode.
- [ ] Optional: test on two real phones (portrait + landscape).

## Test checklist (current)

- [x] `node --check games/slovo/slovo.js games/slovo/data.js games/slovo/art.js`; no page errors in headless Firefox.
- [x] Story → hero → blade → map flow; confirm disabled until hero picked; intro persists.
- [x] Map: 40 nodes in act/level order across 8 act pages; boss tags; pager; no mobile horizontal overflow.
- [x] Boss gate fresh state: only Level 1 and Boss 5 open; locked nodes show gate toast; clearing Level 1 opens Level 2, clearing Level 2 opens Level 3, clearing Level 3 opens Level 4 (Boss 5 stays open); after Boss 5 cleared Levels 2-4, 6 and Boss 10 open; clearing Level 6/7/8 opens the next level in Act II; after Boss 10 cleared Levels 6-9, 11 and Boss 15 open; after Boss 30 cleared Level 31 and Boss 35 open; after Boss 35 cleared Levels 31-34, 36 and Boss 40 open; after Boss 40 cleared Levels 36-39 open; all bosses → all 40 open. Victory Next from Boss 5 opens Level 6. Tested in headless Firefox at 1280×900, 390×640, 500×759, 760×430.
- [x] Study popup: open/close/Esc, chips, flip, keys, speech, card tap; fits desktop + phone.
- [x] Battle l1: intro, hand, hearts, monster HP, right/wrong flip, combo, slash FX, victory stars, bonus offer.
- [x] Death flow: defeat, encouraging copy, missed words, Retry, leave confirmation.
- [x] Flawless replay + bonus fight + reward upgrade (`armed` achievement).
- [x] Achievements overlay (19), how-to overlay, change hero keeps progress.
- [x] Phone viewport lock, fullscreen, PWA install button, SW precache.
- [x] Duel level voting + All levels (bot flow tested; online two-client flow tested in earlier step).
- [x] Study header centered, card-tap speech, brand hard refresh, Study swatches/polish.
- [ ] Optional follow-up: play all 40 levels + all 8 bosses + 192/192 mastered words in one real run.
- [ ] Online Word Duel real-device check (disconnect/rejoin + rematch on a real phone).
- [ ] Chinese pack and other optional items above.
