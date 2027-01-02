# Слово (Slovo) — Russian flashcard dungeon · project plan & current state

> Project hint file. Read this and `AGENTS.md` before changing Slovo; keep current architecture, state and open checklist here. Append step history to `docs/PROGRESS.md`, not this file.
>
> A flashcard adventure for learning Russian (a Chinese pack is planned next). All art and music-free sound are code-generated; no binary assets.

## 1. Goal
Make learning Russian words feel like a tiny dungeon adventure:
- **Simple flashcard controls everywhere:** `←` / `→` change card, `Space` flips. No "I know this / I didn't know this" buttons. Touch buttons and click/tap the card also work.
- **Sorted by level:** cards and dungeon levels are ordered easiest → hardest (level 1 → 24 word levels with 6 bosses in between, 6 acts, 30 nodes total); every level has its own title shown on the map, briefing, battle HUD and Study filters/meta.
- **Adventure flow:** choose hero → sword awakening → dungeon map → Dungeon/Play (first time: story intro) → fight monsters → next level → final boss. Dying on level 1 is fine — falling teaches the words, then you retry right away.
- **Battles like a word-dungeon:** the monster demands an English meaning; your hand is a small hand of Russian flashcards. Select the matching card and flip it to cast. Right = slash animation + damage; wrong = the card stays flipped showing its meaning, the monster hits you and you lose a heart.
- **Boss levels** draw from **all words learned up to that point** (pool of previous levels).
- **Boss-gated levels:** Level 1 and Boss 5 are open from the start (skip straight to the boss). Beating a boss unlocks all regular levels below it, the regular level right after it, and the next boss — Boss 5 opens Levels 2-4, Level 6 and Boss 10; Boss 10 opens Levels 6-9, Level 11 and Boss 15; up to Boss 30 opening Levels 26-29.
- **Bonus fights:** clearing a level flawlessly (3 stars) unlocks a Treasure Specter bonus fight; winning it forges a **sword** (+1 damage) or **armor** (+1 heart) upgrade, whichever is lower (random on ties). Each level's bonus can be claimed once.
- **Little achievements** (17) with unlock toasts, shown in a "Little Victories" overlay and counted on the map.
- **Name meaning:** «Слово» (Slovo) means "word" in Russian — stated in the story intro, Study header, Help modal, the `Слово` word card and the final boss "The First Word".
- **Duels + Byte Bot level voting:** online turn-based rooms and the Quick Play bot fallback share level voting — players can vote any level or **All levels** (all 144 words mixed, 5-card hands, 14 monster HP, Lexicon Dragon). Choosing Play with bot opens the vote picker first; bot results offer Rematch (same level), Change level (back to the picker) and Back to Duels.
- **Lively random background:** twinkling stars, wind streaks, shooting stars about every 7.5–13 s, passing butterflies/birds about every 5–10 s (first ones appear early), behind glassy neon UI. Respects `prefers-reduced-motion`.
- **Futuristic wow UI:** deep-space indigo/violet semi-transparent panels (sky shows through), flat neon cyan/gold accents, big display type, buttons with only a subtle inset top reflection, random slash variants (upper, rising, side, back, cross) with sparks, shock rings, damage pops, slash words and death bursts.
- **Language packs:** Russian (`ru`) now; a Chinese (`zh`, 中文 / pinyin) pack later. The data shape is designed to accept another pack file.

## 2. Screens & flow
| Step | Screen | What happens |
| --- | --- | --- |
| 1 | **Story** (`#screen-story`) | 3 story cards; `→`/Continue advances, Skip intro jumps ahead. Skippable; shown once on first **Dungeon/Play** press (not on launch). |
| 2 | **Choose hero** (`#screen-hero`) | 6 heroes with different roles/weapons: **Kai** (Neon Ronin, sword), **Mira** (Violet Arcanist, mage staff), **Rook** (Solar Ranger, longbow), **Bastion** (Iron Tank, hammer), **Lumen** (Dawn Healer, tome), **Vex** (Shadow Assassin, daggers). Confirm is disabled until a hero is picked. Re-openable from the map (Change hero). |
| 3 | **Weapon awakening** (`#screen-blade`) | The chosen hero raises their weapon; rings and sparks. Enter the Glitch Dungeon → map. |
| 4 | **Dungeon map** (`#screen-map`) | Hero panel (hero art with current sword/armor, gear pips, stats), Study cards button, Achievements button + count, Players button. **Acts I–VI** with 30 nodes ordered by level number (l1–l24 + b1–b6). Only Level 1 (`l1`) and Boss 5 (`b1`) start unlocked; beating a boss unlocks the regular levels below it, the level right after it, and the next boss. The next node glows. Clicking an unlocked node opens the briefing; locked nodes explain which boss to defeat. |
| 5 | **Briefing** overlay | Level title, story line, monster info, word list preview, reward hints, **Fight / Replay battle** button. |
| 6 | **Battle** (`#screen-battle`) | HUD (act, level title, hearts, sword damage, armor, combo), arena with hero + monster + demand bubble + monster HP bar, hand of cards, controls (◀ Flip & Cast ▶). |
| 7 | **Victory** overlay | Kicker/title/clear line, 1–3 stars (0 hearts lost = 3, 1–2 lost = 2, else 1), stats (stars, best combo, correct flips, hearts left), bonus box when eligible, Next level → (opens the next briefing too), Map. |
| 8 | **Bonus fight** | Treasure Specter enemy (`BONUS_MONSTER`), fixed 1 damage per hit (`hud-dmg x1`), 2 HP, hand of 4 from the parent level's pool. Loss → retry / map (level stays cleared). Win → Reward overlay. |
| 9 | **Reward** overlay | Upgraded hero art, reward icon, title/text. Next level → / Map. |
| 10 | **Death** overlay | Encouraging copy (first death: "You fell — and that's okay."), stats, "Words to remember" chips (missed words + the unanswered demand), Retry / Map. |
| — | **Study / Word Codex** (`#overlay-study`) | Popup opened from the map toolbar's `📖 Study` button (same modal pattern as `⚔ Duels`, not a full game screen): free flashcard browser sorted by level with filter chips, flip, "Hear it" and Close; `←`/`→`/Space` work while open, `Esc` closes back to the map. |
| — | Overlays | Achievements ("Little Victories", 0/17 unlocked, grid of all 17), How to play (with `⚙ Settings` link), Settings (collapsed Danger zone with reset), typed reset confirmation (`I agree to delete`) plus final confirm, Confirm dialog (leave battle), toasts (locked level, unmastered message, achievements). |

Top bar: brand (refresh / → map), **Map** (only visible outside map; leaving a battle asks for confirmation), **? Help**, **Fullscreen**, **Install** (shown when installable / iOS hint) and **Sound** (shared `js/sfx.js`).

## 3. Battle rules & balance
- Hearts per fight = `BASE_HP (5) + armorLevel`, full heal every fight. Sword damage per correct flip = `1 + swordLevel` in normal fights; bonus fights always deal 1.
- Monster HP: for regular levels `hp` in data is the number of correct flips/questions (6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15, 16, 16, 17, 17); actual battle HP = `hp × (1 + swordLevel)` so a stronger weapon never reduces how many questions/words a level asks (e.g. 6 questions with x3 damage = 18 HP). `bossHp` for bosses (10, 14, 18, 24, 28, 30) is fixed 1 damage per flip. Hand size from data (3–5); bonus hand = 4. Bosses use the previous levels' words as their pool (b1 = l1–l4, b2 = l1–l8, b3 = l1–l12, b4 = l1–l16 = 96 words, b5 = l1–l20 = 120 words, b6 = all 24 word levels = 144 words). Nodes are in `n` order: Act I `l1–l4,b1` (n 1–5), Act II `l5–l8,b2` (n 6–10), Act III `l9–l12,b3` (n 11–15), Act IV `l13–l16,b4` (n 16–20), Act V `l17–l20,b5` (n 21–25), Act VI `l21–l24,b6` (n 26–30).
- **Correct flip:** card flips to its back (example sentence), shows the word, combo +1, word marked mastered in `state.correctWords`, random slash variant plays (5 variants), damage pop, sparks, shock ring; monster HP drops. If HP reaches 0, the monster dissolves (ring + sparks + `is-dead`) and the battle ends in victory. Achievements are evaluated on each hit and on results.
- **Wrong flip:** the chosen card flips to its back and dims (red, stays revealed — the correct card stays face-down for you to find), combo resets to 0, the monster lunges, you lose 1 heart (a heart breaks), the arena flashes danger. At 0 hearts the hero falls (`is-defeated`) and the death overlay opens. The missed word is listed under "Words to remember".
- **Wrong cards cannot be flipped again** that round; once flipped they are skipped by selection (`←`/`→` cycle idle cards).
- During battle `←`/`→` move selection, `Space` flips, `Esc` asks to leave (unless the current strike is still animating). Click/tap a card to select; click/tap it again or press **Flip & Cast** to cast.
- **Progression:** boss-gated. `l1` (Level 1) and `b1` (Boss 5) are open from the start; each next boss needs the previous boss cleared (`b2` needs `b1`, … `b6` needs `b5`). For a regular level, `isUnlocked()` returns true if the boss right before it (`b.n === level.n - 1`, e.g. `b1` for Level 6) or the next higher-numbered boss (`b.n > level.n`, e.g. `b1` for Levels 2-4, `b2` for Levels 6-9) is cleared; `gateBossFor()` names the gate boss in the locked toast. `nextLevelId()` highlights the next unlocked uncleared node after the furthest cleared node; `nextLevel(level)` skips locked nodes. Stars persist at the best result (`cleared[levelId] = { stars, bestCombo }`). Flawless clear (3 stars) with no bonus claimed yet and gear not both maxed shows the bonus offer. Bonus win sets `bonusClaimed[levelId] = "sword" | "armor"`, increments the lower gear stat (max 3 each, random tiebreak; "legendary" if both maxed), and shows the reward overlay. Levels are replayable from the map.
- **Mobile / small screens:** single-column map, compact battle arena, hand cards 146px wide in a horizontally scrollable strip, controls under the hand. Portrait 390–500 px and desktop 1280 px layouts were checked with no horizontal overflow.

## 4. Data: words, levels, story, achievements
- `data.js` → `window.SLOVO_DATA`: `lang`, `langLabel`, `futureNote`, `WORDS` (144 Russian words × 24 level groups of 6), `WORD_BY_ID`, `ACTS` (6 acts), `LEVELS` (30: 24 word levels + 6 bosses), `BONUS_MONSTER`, `BONUS_HP`, `BONUS_HAND`, `MAX_SWORD` (3), `MAX_ARMOR` (3), `BASE_HP` (5), `STORY` (3 chapters), `ACHIEVEMENTS` (17), `levelById(id)`.
- Word shape: `{ id, lvl, ru, tr, en, emoji, ex, exEn, note }`; `lvl` matches the regular level's `n`.
- Level shape: regular `{ id, n, act, kind: "level", ru, en, title, tagline, clearLine, words: [wordIds], hp (question count before weapon multiplier), hand, monster: { type, name, palette } }`; boss `{ id, n, act, kind: "boss", ru, en, title, tagline, clearLine, pool: [levelIds], bossHp, hand, monster }`.
- Word levels (`n` · id · topic · title):
  1 `l1` Привет Greetings · Echo Gate; 2 `l2` Числа Numbers · Cipher Vault; 3 `l3` Еда Food · Hunger Halls; 4 `l4` Дом Home · Hall of Keys;
  6 `l5` Семья People · Kin Crypt; 7 `l6` Мир World · Starfall Bay; 8 `l7` Действия Actions · Pulse Foundry; 9 `l8` Вопросы Questions · Riddle Array;
  11 `l9` Цвета Colors · Prism Chasm; 12 `l10` Путешествие Travel · Rift Road; 13 `l11` Тело Body · Bone Cloister; 14 `l12` Одежда Clothes · Thread Wraith's Wardrobe;
  16 `l13` Животные Animals · Wild Warren; 17 `l14` Школа School & work · Ink Library; 18 `l15` Погода Weather · Storm Terrace; 19 `l16` Чувства Feelings · Hall of Hearts;
  21 `l17` Технологии Technology · Circuit Bazaar; 22 `l18` Распорядок Daily routine · Clockwork Lane; 23 `l19` Природа Nature · Mosslight Grove; 24 `l20` Профессии Jobs · Guild of Makers;
  26 `l21` Вкусы Tastes · Flavour Foundry; 27 `l22` Транспорт Transport · Magnetic Rails; 28 `l23` Общение Communication · Signal Spire; 29 `l24` Время Time · Chrono Crown.
  Bosses: `b1` Glitch Dragon (n 5), `b2` Echo Devourer (10), `b3` Void Emperor (15), `b4` The Silent King (20), `b5` Sky Warden (25), `b6` The First Word (30).
- Achievements (`data.js` ACHIEVEMENTS; derived in `slovo.js` `ACH_RULES`, persisted in `state.achievements`): first_strike, chain_5, chain_10, untouched, fallen, boss_slayer, collector_10, collector_25, collector_all (144 words), armed, blade_3, aegis_3, star_gazer (3 stars on 5 levels), void_breaker (b3), silent_breaker (b4), sky_breaker (b5), first_word (b6).
- **Chinese pack later:** add `data-zh.js` (or swap `data.js`) with the same shape: `WORDS` using e.g. `ru` → `hanzi`, `tr` → `pinyin`, `ex`/`exEn` Chinese sentences, and translated `LEVELS`/`STORY`/`ACHIEVEMENTS` text. Keep ids stable (`l1…b4`) so `state` keys still work. The data helpers already avoid hard-coding Russian content (study order uses `D.WORDS`/`lvl`, battle uses the active pack). Language note is shown on the story screen, footer and in `title`/`meta`.

## 5. Art & sound (all code-generated)
- `art.js` → `window.SLOVO_ART`: `HEROES` (6 palettes/roles/quotes/weapon types) + `heroById(id)`, `heroSVG(id, { sword, armor })` (procedural neon hero; weapons differ by hero — Kai sword, Mira mage staff with orb, Rook longbow with arrow, Bastion hammer with pauldrons, Lumen tome with glowing pages, Vex daggers with crossed blades — weapon grows/blazes with upgrade level, armor adds pauldrons/plates), `monsterSVG(type, palette, { boss, label })` for 11 monster types (slime, drone, mimic, golem, wraith, imp, jelly, stalker, dragon, serpent, emperor — used across levels/bosses and the bonus Treasure Specter), `icon(name)` for heart, sword, shield, star, lock, crown, bolt, book, trophy.
- `slovo.js` FX: `spawnSlash()` uses the hero's weapon type — sword picks a random slash variant (upper / rising / side / back / cross), Mira's staff casts an arcane bolt + rune ring, Rook's bow fires a flying arrow; `burstFX()` spawns damage pop, slash word (`WORD!`), shock ring, sparks; `startMonsterDeath()` spawns double death ring + big spark burst; `spawnHurtBurst()` red sparks on hero hit. CSS keyframes in `slovo.css` handle slash draw, sparks, dmg pop, shake, hit, lunge, defeat, victory.
- `initAmbient()` on `<canvas id="ambient">`: twinkling stars (~170), drifting wind streaks, shooting stars every ~7.5–13 s (first after ~3.2 s), butterflies and birds crossing every ~5–10 s (first after ~1.9 s), plus a polar glow. Runs on `requestAnimationFrame`, pauses when the tab is hidden; `prefers-reduced-motion` reduces it to a static starfield.
- Sound uses shared `js/sfx.js` (no audio files): click, swap, nope, whoosh, intro, go, shoot, hit, combo, spark, boom, win, lose, rewind, danger, power. Sound toggle is bound with `SFX.bindButton`.
- Speech: Study "Hear it" button uses `speechSynthesis` with `ru-RU` (falls back gracefully; hidden/disabled when unavailable).

## 6. Files, storage & wiring
- `games/slovo/index.html` — DOM for all screens/overlays + scripts (`../../js/sfx.js`, `data.js`, `art.js`, `slovo.js`).
- `games/slovo/slovo.css` — neon glass theme, map/battle/study layouts, FX keyframes, responsive breakpoints.
- `games/slovo/data.js` — Russian word pack, levels, story, achievements, config.
- `games/slovo/art.js` — procedural hero/monster/icon SVG art.
- `games/slovo/slovo.js` — state, achievements, ambient canvas, rendering, battle engine, FX, duels, bot, events, keyboard.
- `games/slovo/SLOVO.md` — this file (current plan/state/checklist).
- `games/slovo/AGENTS.md` — short Slovo agent rules.
- `games/slovo/docs/PROGRESS.md` — Step 1+ progress history.
- **Storage:** `localStorage["saraapp-slovo-v1"]` = `{ version, hero, sword, armor, cleared, bonusClaimed, correctWords, achievements, stats: { fightsWon, deaths, maxCombo, totalCorrect, totalWrong, totalWords }, seenIntro }`. Reset lives in Help → Settings → Danger zone, requires typing `I agree to delete` and a final confirmation, then clears it and replays the intro. Single-player works offline without Firebase; online leaderboard/Duels use Firebase (see §7). Player name is stored in `state.name`.
- **Version:** `data.js` holds `APP_VERSION` and `APP_UPDATED`; the Help (`?`) modal shows `Слово v<APP_VERSION> · Last updated <APP_UPDATED>` at the bottom. Bump both values when shipping runtime changes.
- **Repo wiring:** `data/todos.js` app card `slovo`; `sw.js` CORE includes the Slovo files + manifest and tracks the shell cache version in `CACHE`; `GUIDE.md` has a Slovo section; card sits right after Lari Lari 3D.
- **Keyboard:** `←`/`→` move/change, `Space` flip/cast (ignores key repeat), `Esc` back/close/leave (with confirm in battle), `→` advances story. Overlays capture keys first.

## 7. Firebase
- Optional for single-player: local progress lives in `localStorage` and works offline via the service worker; no Firebase is needed for the dungeon itself.
- Player name is stored locally in `state.name` (max 16 chars, cleaned) + persistent random `state.playerKey`. Named leaderboard record is stored at `slovoRooms/RANK/players/<playerKey>` (4-char uppercase `RANK` child, rules-compatible with `*Rooms`): name, highest cleared level, cleared count, stars, words learned, hero, sword, armor, updated. Players leaderboard modal shows sorted rankings and lets user change name.
- Online Duels: `slovoDuelRooms/<CODE>` (game state, votes, moves; host authoritative) and public Quick Play lobby `slovoDuelRooms/LOBB/rooms/<CODE>`. All paths fit the existing `*Rooms` rules (4-char child codes), so no `firebase.rules.json` change is needed. Don't put private data in the repo.

## 8. Assets & todo list
- [x] Procedural SVG heroes (6 with roles — Tank, Healer, Assassin-style), monsters (11 types incl. boss variants), icons — no image files.
- [x] Code-drawn ambient sky (stars, shooting stars, butterflies/birds, wind) on canvas.
- [x] Shared synth SFX from `js/sfx.js`; speech synthesis for Study pronunciation.
- [x] Flashcard controls: `←`/`→` + `Space`, click/tap, on-screen buttons; no self-report buttons.
- [x] Star ratings, bonus fights, sword/armor upgrades, 17 achievements, reset.
- [x] Study / Word Codex sorted by level with titled level filter chips, level-title meta line and mastered markers.
- [x] Russian pack (144 words, 24 word levels, 6 bosses, 6 acts, titled levels, story, achievements); «Слово» = Word explained in story/Study/Help.
- [ ] Chinese (中文 / pinyin) language pack (`data-zh.js` or pack switch) — planned next.
- [ ] Optional: more word levels (gaps filled, more packs: verbs, phrases) and a word-pack switcher.
- [ ] Optional: background music loop, recorded Russian pronunciation.
- [ ] Optional: replace code-drawn heroes/monsters with custom illustrations (keep the neon theme).
- [ ] Optional: cloud progress sync / accounts via Firebase; daily review mode.
- [ ] Optional: test on two real phones (portrait + landscape).

## 9. Test checklist
- [x] `node --check` on `slovo.js`, `data.js`, `art.js`; no page errors in Firefox (headless, 1280×900).
- [x] Story → hero → blade → map flow; skip intro; skip/next; confirm disabled until hero picked; `seenIntro` persists.
- [x] Map: 30 nodes in level order across Acts I–VI (bosses at n 5, 10, 15, 20, 25, 30), boss tags; mobile layout no horizontal overflow; pager has 6 act dots.
- [x] Boss-gated levels: fresh state has only `l1` (Level 1) and `b1` (Boss 5) unlocked; locked nodes show "defeat <gate boss> first" toast; clearing `b1` unlocks Levels 2-4 (`l2–l4`), Level 6 (`l5`) and Boss 10 (`b2`), while Levels 7-9 and Boss 15 stay locked; clearing `b2` unlocks Levels 6-9, Level 11 (`l9`) and Boss 15 (`b3`); Next level skips locked nodes; map highlight follows furthest clear.
- [x] Study: sorted by level (`Привет` first), filter chips (All 144, titled levels `Lv 1 · Echo Gate` … `Lv 29 · Chrono Crown`), meta shows level number/title/topic, `←`/`→`, `Space`/click flip, next card auto-unflips, mastered markers; now an overlay opened from the map toolbar with Close/Esc back to the map.
- [x] Battle (l1): intro card, 3-card hand, hearts 5, monster HP 6 at weapon Lv 0; correct selection via click + Space, Flip & Cast button, slash FX screenshot, victory 2 stars with 1 wrong (heart lost), `first_strike` unlocked, no bonus offer with 2 stars.
- [x] Wrong flip: card stays flipped/dimmed and unclickable, heart breaks, combo resets, feedback revealed.
- [x] Death run (l2): hearts hit 0, hero defeated, encouraging first-death copy, stats, missed words list, `fallen` unlocked; Retry resets fight; Esc/Map leave confirmation (cancel stays, confirm returns to map, level not marked cleared).
- [x] Flawless replay of l1: 3 stars, `untouched`, bonus box offered; Bonus fight: Treasure Specter, 2 HP, 4 cards, fixed x1 damage; win → reward (sword or armor +1, `bonusClaimed`, `armed` unlocked, hero art updates).
- [x] Next level → map + briefing for next level (both from victory and reward).
- [x] Achievements overlay: 17 items, unlocked states match saved state, count chip `n/17`; how-to overlay; change hero flow keeps progress.
- [x] Mobile layouts: 500×759 map stacked/no overflow, battle arena/hand/controls inside viewport, study card fits.
- [x] `sw.js` precache includes Slovo files + manifest; `data/todos.js` card added; docs updated.
- [x] Phone viewport lock: all screens fit `100dvh` with no page scroll; compact story/hero/blade layouts; safe-area padding.
- [x] Fullscreen toggle + PWA install button (`manifest.webmanifest`, root `sw.js` registration, iOS Add to Home Screen hint).
- [x] Browser-tested 2D Lari limb-loss (local + online) — see `games/lari/LARI.md`.
- [ ] Optional follow-up: play through all 30 levels including all 6 bosses and reach 144/144 mastered words (loop/boss pool verified by code, not by a full playthrough test).
- [x] Duel level voting + All levels (headless Firefox): bot Quick Play offer -> Play with bot opens the vote picker (31 options, All levels first, preview updates, All levels battle with Lexicon Dragon 14 HP / 5 cards / 144-word pool, Rematch keeps All, Change level returns to picker remembering it); online two-client run (two Firefox profiles) covered create/join, host All vote, guest Kin Crypt split vote with side-by-side previews, split start random tie-break, 10-flip duel to result, Change level back to lobby, both vote All, 5-card All-level deal + wrong/correct flips syncing HP, hits, hearts and fresh full-pack hands, leave cleanup.
- [ ] Online Word Duel real-device check: disconnect/rejoin + rematch on a real phone worth a pass (headless two-client run above already covers create/join, All vote, split tie-break, alternating flips, heart loss, result actions and leave).
- [x] Study popup check (headless Firefox at 1280×900, 500×759, 390×640 and 760×430): opens over the map, fits with no clipping/scroll, chips scroll horizontally (wheel too), flip/next/prev, Space/Arrow keys, Close/Esc return to map with map page preserved; a real-phone touch check is still worth doing.
- [x] GitHub Pages push to `main` + live URL check.
