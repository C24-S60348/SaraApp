# Слово (Slovo) — Russian flashcard dungeon · project plan & progress log

> Project hint file. Read this before changing Slovo, follow the checklist, and update the Progress log after each step.
>
> A flashcard adventure for learning Russian (a Chinese pack is planned next). All art and music-free sound are code-generated; no binary assets.

## 1. Goal
Make learning Russian words feel like a tiny dungeon adventure:
- **Simple flashcard controls everywhere:** `←` / `→` change card, `Space` flips. No "I know this / I didn't know this" buttons. Touch buttons and click/tap the card also work.
- **Sorted by level:** cards and dungeon levels are ordered easiest → hardest (level 1 → 24 word levels with 6 bosses in between, 6 acts, 30 nodes total); every level has its own title shown on the map, briefing, battle HUD and Study filters/meta.
- **Adventure flow:** choose hero → sword awakening → dungeon map → Dungeon/Play (first time: story intro) → fight monsters → next level → final boss. Dying on level 1 is fine — falling teaches the words, then you retry right away.
- **Battles like a word-dungeon:** the monster demands an English meaning; your hand is a small hand of Russian flashcards. Select the matching card and flip it to cast. Right = slash animation + damage; wrong = the card stays flipped showing its meaning, the monster hits you and you lose a heart.
- **Boss levels** draw from **all words learned up to that point** (pool of previous levels).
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
| 4 | **Dungeon map** (`#screen-map`) | Hero panel (hero art with current sword/armor, gear pips, stats), Study cards button, Achievements button + count, Players button. **Acts I–VI** with 30 nodes ordered by level number (l1–l24 + b1–b6). Locked nodes show a lock; the next node glows. Clicking an unlocked node opens the briefing. |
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
- **Progression:** levels unlock sequentially in `n` order. Stars persist at the best result (`cleared[levelId] = { stars, bestCombo }`). Flawless clear (3 stars) with no bonus claimed yet and gear not both maxed shows the bonus offer. Bonus win sets `bonusClaimed[levelId] = "sword" | "armor"`, increments the lower gear stat (max 3 each, random tiebreak; "legendary" if both maxed), and shows the reward overlay. Levels are replayable from the map.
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
- `games/slovo/slovo.js` — state, achievements, ambient canvas, rendering, battle engine, FX, events, keyboard.
- `games/slovo/SLOVO.md` — this file.
- **Storage:** `localStorage["saraapp-slovo-v1"]` = `{ version, hero, sword, armor, cleared, bonusClaimed, correctWords, achievements, stats: { fightsWon, deaths, maxCombo, totalCorrect, totalWrong, totalWords }, seenIntro }`. Reset lives in Help → Settings → Danger zone, requires typing `I agree to delete` and a final confirmation, then clears it and replays the intro. No Firebase usage yet (single-player, offline-friendly PWA), but player name stored in `state.name` and progress can be synced to Firebase at `slovoRooms/RANK/players/<playerKey>` (4-char uppercase `RANK` child, rules-compatible: `*Rooms` collection). Record contains name, highest cleared level, cleared count, stars, words learned, hero, sword, armor, updated.
- **Version:** `data.js` holds `APP_VERSION` and `APP_UPDATED`; the Help (`?`) modal shows `Слово v1.0.0 · Last updated 2 Jan 2027, 11:02AM` at the bottom. Bump both values when shipping changes.
- **Repo wiring:** `data/todos.js` app card `slovo`; `sw.js` CORE includes the Slovo files + manifest (cache `saraapp-shell-v29`); `GUIDE.md` has a Slovo section; card sits right after Lari Lari 3D.
- **Keyboard:** `←`/`→` move/change, `Space` flip/cast (ignores key repeat), `Esc` back/close/leave (with confirm in battle), `→` advances story. Overlays capture keys first.

## 7. Firebase?
- Not needed for v1: the app is a single-player learning game; progress lives in `localStorage` and works offline via the service worker.
- Player name is stored locally in `state.name` (max 16 chars, cleaned) + persistent random `state.playerKey`. If cloud sync is wanted, Firebase record stored at `slovoRooms/RANK/players/<playerKey>` (rules-compatible: `*Rooms` collection + 4-char `RANK` child). Record contains name, highest cleared level, cleared count, stars, words learned, hero, sword, armor, updated. Players leaderboard modal shows sorted rankings and lets user change name.
- If sharing is wanted later, add optional cloud save under a rules-safe path (e.g. a `slovoProfiles/<code>` or `*Rooms` path) — do not put private data in the repo.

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
- [x] Map: 30 nodes in level order across Acts I–VI (bosses at n 5, 10, 15, 20, 25, 30), locked nodes show toast, only next node unlocked; acts and boss tags; mobile layout no horizontal overflow; pager has 6 act dots.
- [x] Study: sorted by level (`Привет` first), filter chips (All 144, titled levels `Lv 1 · Echo Gate` … `Lv 29 · Chrono Crown`), meta shows level number/title/topic, `←`/`→`, `Space`/click flip, next card auto-unflips, mastered markers; now an overlay opened from the map toolbar with Close/Esc back to the map.
- [x] Battle (l1): intro card, 3-card hand, hearts 5, monster HP 6 at weapon Lv 0; correct selection via click + Space, Flip & Cast button, slash FX screenshot, victory 2 stars with 1 wrong (heart lost), `first_strike` unlocked, no bonus offer with 2 stars.
- [x] Wrong flip: card stays flipped/dimmed and unclickable, heart breaks, combo resets, feedback revealed.
- [x] Death run (l2): hearts hit 0, hero defeated, encouraging first-death copy, stats, missed words list, `fallen` unlocked; Retry resets fight; Esc/Map leave confirmation (cancel stays, confirm returns to map, level not marked cleared).
- [x] Flawless replay of l1: 3 stars, `untouched`, bonus box offered; Bonus fight: Treasure Specter, 2 HP, 4 cards, fixed x1 damage; win → reward (sword or armor +1, `bonusClaimed`, `armed` unlocked, hero art updates).
- [x] Next level → map + briefing for next level (both from victory and reward).
- [x] Achievements overlay: 15 items, unlocked states match saved state, count chip `n/15`; how-to overlay; change hero flow keeps progress.
- [x] Mobile layouts: 500×759 map stacked/no overflow, battle arena/hand/controls inside viewport, study card fits.
- [x] `sw.js` precache includes Slovo files + manifest + cache `v29`; `data/todos.js` card added; docs updated.
- [x] Phone viewport lock: all screens fit `100dvh` with no page scroll; compact story/hero/blade layouts; safe-area padding.
- [x] Fullscreen toggle + PWA install button (`manifest.webmanifest`, root `sw.js` registration, iOS Add to Home Screen hint).
- [x] Browser-tested 2D Lari limb-loss (local + online) — see `games/lari/LARI.md`.
- [ ] Optional follow-up: play through all 30 levels including all 6 bosses and reach 144/144 mastered words (loop/boss pool verified by code, not by a full playthrough test).
- [x] Duel level voting + All levels (headless Firefox): bot Quick Play offer -> Play with bot opens the vote picker (31 options, All levels first, preview updates, All levels battle with Lexicon Dragon 14 HP / 5 cards / 144-word pool, Rematch keeps All, Change level returns to picker remembering it); online two-client run (two Firefox profiles) covered create/join, host All vote, guest Kin Crypt split vote with side-by-side previews, split start random tie-break, 10-flip duel to result, Change level back to lobby, both vote All, 5-card All-level deal + wrong/correct flips syncing HP, hits, hearts and fresh full-pack hands, leave cleanup.
- [ ] Online Word Duel real-device check: disconnect/rejoin + rematch on a real phone worth a pass (headless two-client run above already covers create/join, All vote, split tie-break, alternating flips, heart loss, result actions and leave).
- [x] Study popup check (headless Firefox at 1280×900, 500×759, 390×640 and 760×430): opens over the map, fits with no clipping/scroll, chips scroll horizontally (wheel too), flip/next/prev, Space/Arrow keys, Close/Esc return to map with map page preserved; a real-phone touch check is still worth doing.
- [ ] GitHub Pages push to `main` + live URL check.

## 10. Progress log
### 2027-01-02 — Step 1: Plan & reference
- Read `reference/note.txt` (deleted after implementation) and the Puzzle Puzzle menu reference screenshot (pill-button/rounded UI cue).
- Chose `games/slovo/` standalone app, reusing `../../js/sfx.js`, no external libraries/assets, localStorage-only progress.
- Designed flow (story → hero → blade → map → battle/study), balance (hearts/damage/boss HP/bonus), 15 achievements, 96-word Russian pack across 16 levels + 4 bosses, 4 acts, story, ambient canvas and random slash FX.

### 2027-01-02 — Step 2: Data, art, HTML, CSS
- Wrote `data.js` (96 words, 20 levels incl. pools for bosses, story, achievements, config) and validated with `node`.
- Wrote `art.js`: 3 procedural heroes (sword/armor-aware), 11 monster types with palettes/boss variant, icon set.
- Wrote `index.html` (story, hero, blade, map, battle, study, overlays, ambient canvas) and `slovo.css` (neon glass UI, ambient layout, map nodes, hand cards, slash/FX keyframes, overlays, toasts, responsive 920/760/520 px and short-height rules).

### 2027-01-02 — Step 3: Game logic
- `slovo.js`: saved-state loader/saver + migration-safe defaults; level sorting/progression helpers; `ACH_RULES` + toasts; overlay/screen helpers; ambient canvas (twinkling stars, wind, shooting stars ~7.5–13 s, butterflies/birds ~5–10 s, reduced-motion static mode); story, hero select, blade intro, map + hero panel, study/codex + speech; battle engine (demand builder, hand draw from pool, selection, flip, correct/wrong resolution, hearts/monster HP, random slash variants, sparks/shock/dmg/slash-word/death ring, hurt burst); victory/death/reward/bonus logic; keyboard + pointer/touch event wiring; boot routing.
- Fixed during testing: `poolForLevel` mapped word ids → word objects; qualified `SFX` global; removed duplicate helper. Added `.level-node.is-locked` CSS (locked nodes stay clickable buttons for the toast).
- Added `data.js`-validated `node --check` pass.

### 2027-01-02 — Step 4: Browser test & polish
- Headless Firefox Marionette test (1280×900 + mobile width): all flows in §9 passed, zero page errors, screenshots reviewed (story, hero, blade, map, briefing, battle ready/slash/wrong, victory, bonus, reward, death, achievements, study, mobile map/battle/study).
- Tweaked visuals after screenshots (see CSS/log).

### 2027-01-02 — Step 5: Repo wiring & docs
- Added this hint file, `data/todos.js` app card, `sw.js` CORE entries + cache `v22`, `GUIDE.md` Slovo section and 2D Lari note; deleted temporary reference files after use; updated `games/lari/LARI.md`.
- Next: commit (C24-S60348 + OpenCode co-contributor), push `main`, verify live URLs.

### 2027-01-02 — Step 6: Sharper UI pass
- Replaced bubbly pill/panel radii with crisp rectangular corners (cards/modals 4–10px, buttons/chips 8px); brightened base theme; fixed mobile map full-width stretch, gear-row wrapping, study fit on desktop, and hand padding for selected card.

### 2027-01-02 — Step 7: Phone no-scroll + fullscreen/install
- Locked page scrolling on phones (`100dvh` body/screens, `overflow: hidden`, safe-area padding), compacted story/hero/blade to fit one screen, kept map/study/battle clipped to viewport.
- Added fullscreen toggle and install button; added `games/slovo/manifest.webmanifest`, registered root `sw.js`, bumped cache to `saraapp-shell-v23`, and updated the app card/doc notes.

### 2027-01-02 — Step 8: HP scaling + hero weapon classes
- Normal monster HP now scales with weapon damage (`level.hp × damage`) so every level still asks all 6 words (6–13 questions) even after sword upgrades; brief shows both HP and question count.
- Heroes now have different weapons/roles: Kai sword, Mira mage staff (rune-bolt + rune ring FX), Rook archer longbow (arrow shot FX); upgraded weapon visuals and wording use "weapon" instead of always "sword".
- Updated GUIDE.md, SLOVO.md, `data/todos.js` card notes and UI copy; removed the Slovo top-bar Home button; bumped `sw.js` cache to `saraapp-shell-v24`.

### 2027-01-02 — Step 9: Performance pass
- Removed backdrop-filter blurs; phone/reduced-motion now disables continuous decorative animations and heavy SVG drop-shadow filters while keeping battle slash/hit FX.
- Ambient canvas runs at ~20 fps with fewer stars on low-power/coarse-pointer devices, skips drawing while battle or any modal is open, and uses DPR 1 in lite mode; spark particle counts cut ~45%.
- Precomputed level sorting/index/act/study-chip groups; removed repeated scans during map/study renders.
- Shortened battle intro and correct/wrong resolution delays (~20-25% snappier turns).
- Service worker (`saraapp-shell-v25`) now serves cached navigation/static files instantly with background refresh, so the PWA opens without waiting on the network.

### 2027-01-02 — Step 10: Flat UI + battle feedback
- Replaced decorative gradients on body, panels, hero cards, map nodes, arena, cards, buttons and modals with flat colors; buttons/chips now use only a small inset top highlight for reflection. Only grid lines and masks keep gradients.
- Added low-HP monster enrage cue (red arena border/nameplate + ENRAGED! pop) and streak callouts every 3 combo (`COMBO ×N`) without changing damage/HP balance.
- Bumped service-worker cache to `saraapp-shell-v26`; updated GUIDE.md and the app card notes.

### 2027-01-02 — Step 11: Version footer
- Added `APP_VERSION` / `APP_UPDATED` constants in `data.js` and a subtle version/last-updated line at the bottom of the `?` Help modal.
- Bumped service-worker cache to `saraapp-shell-v27`.

### 2027-01-02 — Step 12: Version date format
- Changed the Help footer timestamp format to `2 Jan 2027, 11:02AM`; bumped service-worker cache to `saraapp-shell-v28`.

### 2027-01-02 — Step 13: Hidden reset, cleaner map, transparent cards
- Removed **Reset** and **Story** buttons from the map toolbar. Reset now lives in Help → ⚙ Settings → Danger zone, requires typing `I agree to delete` and then a final confirmation; Story intro remains on first launch.
- Slovo title acts as refresh / return-to-map with click feedback.
- Made glass panels, hero/map cards, level nodes and flip cards semi-transparent so the starry sky shows through instead of flat blank fills.
- Bumped service-worker cache to `saraapp-shell-v29`.

### 2027-01-02 — Step 14: Online Word Duel + romanized words setting
### 2027-01-02 — Step 15: Hero role expansion (6 heroes) + Quick Play & Lobby multiplayer
- Added turn-based online **Word Duel** (`⚔ Duels` on the map toolbar; Firebase `slovoDuelRooms/<CODE>`, rules-compatible 4-char `*Rooms`): create/join room, share/copy code, presence + `sessionStorage` rejoin, host picks any of the 20 levels (boss HP capped at 14 for duel length), both players get 5 hearts. On each turn the active player flips a card: correct flip = 1 damage and turn passes; wrong flip = lose a heart and turn passes. Monster defeated or hearts at 0 ends the duel; more hits wins, final hit breaks a tie. Host is authoritative; guest sends move requests removed after processing; rematch/change level/leave; disconnected opponent notice and host disconnect wait hint.
- Reused `#screen-battle` with a duel scoreboard strip (both players' name, hearts, hits, active-turn highlight); local progress/words/achievements are not modified by duels.
- Added Settings toggle **Romanized words** (persisted `state.romanize`, preserved by Reset): shows capitalized transliteration (`слово` → “Slovo”) on card fronts (Study/battle) and in briefing/death word chips.
- Help modal mentions Duels; bumped `APP_VERSION` to `1.1.0`, `APP_UPDATED` to `2 Jan 2027, 11:27AM`, service-worker cache to `saraapp-shell-v30`; updated `GUIDE.md` and `data/todos.js`.

### 2027-01-02 — Step 16: Fix blank launch, wire Players / Dungeon-Play, tutorial at Play
- Fixed blank-screen launch: `bindEvents` crashed on missing `#btn-leaders` (renamed to `#btn-players`), aborting all later bindings (including Settings). Players button now opens the leaderboard, and Settings/reset buttons bind again.
- Wired the **Dungeon/Play** map button to open the briefing for the next level (or the last level for replay).
- Story intro is no longer shown on launch; it opens once from the first **Dungeon/Play** press (reset returns to hero select). Launch goes straight to the map (or hero select on a fresh/reset state).
- Bumped `APP_VERSION` to `1.1.2`, `APP_UPDATED` to `2 Jan 2027, 5:10AM`, service-worker cache to `saraapp-shell-v31`.

### 2027-01-02 — Step 17: Remove card footer label
- Removed the `Russian · Level N` footer from all flip/answer cards (front face) and made the Study meta tag show only the level number.
- Bumped `APP_VERSION` to `1.1.3`, `APP_UPDATED` to `2 Jan 2027, 5:23AM`, service-worker cache to `saraapp-shell-v32`.

### 2027-01-02 — Step 18: Top-bar Roman toggle
- Added a rightmost top-bar **Aa Roman** pill button (`#btn-romanize`) that toggles the persisted `state.romanize` setting and lights up when active (synced with the Settings checkbox).
- Bumped `APP_VERSION` to `1.1.4`, `APP_UPDATED` to `2 Jan 2027, 5:24AM`, service-worker cache to `saraapp-shell-v33`.

### 2027-01-02 — Step 19: Study header visible on phones + card click pronunciation
- Kept the Study header (eyebrow, title, description) visible on phones and prevented the header/chips/meta/actions from flex-shrinking, so the Study page header no longer disappears.
- Tapping a Study card or a battle hand card now pronounces the Russian word via `speechSynthesis` (`ru-RU`), in addition to the existing "Hear it" button.
- Bumped `APP_VERSION` to `1.1.5`, `APP_UPDATED` to `2 Jan 2027, 5:27AM`, service-worker cache to `saraapp-shell-v34`.

### 2027-01-02 — Step 20: Center Study header
- Made `.study-head` a full-width centered flex column (`margin: 0 auto`, centered eyebrow / title / description) so the Study header is centered on all screen sizes.
- Bumped `APP_VERSION` to `1.1.6`, `APP_UPDATED` to `2 Jan 2027, 5:30AM`, service-worker cache to `saraapp-shell-v35`.

### 2027-01-02 — Step 21: Brand refresh + colorful logo
- Clicking the Слово brand/title now hard-refreshes the page: it clears caches and unregisters the service worker when online, then reloads so GitHub Pages updates are picked up immediately.
- Made the circular brand mark a multi-color neon gradient (pink → gold → cyan → violet) and gave the «СЛОВО» wordmark a matching gradient.
- Bumped `APP_VERSION` to `1.1.7`, `APP_UPDATED` to `2 Jan 2027, 5:33AM`, service-worker cache to `saraapp-shell-v36`.

### 2027-01-02 — Step 22: Study header matches map + Quick Play with bot fallback
- Reused the map header (`Wordrunner's Path` `.map-head` markup/styles) for Study, so `Word Codex` has the same eyebrow/title/description header treatment on desktop and compact phone layout.
- Added **⚡ Quick Play** to the Duels menu: searches the public `LOBB` index for a random waiting player, joins if available, otherwise opens a public quick room and waits 8s while watching for another quick room (older room wins simultaneous matches). If nobody is found, shows **"No player found — Do you want to play with a bot?"** with **Play with bot** / **No, back**.
- Added a local **Byte Bot** duel: reuses the host-authoritative turn-based duel engine (same level, hearts, monster HP, flips and result UI), with a ~58% accurate bot that takes its turns after a short delay; supports rematch and leaving. Quick rooms auto-start after the guest joins.
- Updated GUIDE.md (Study header + Quick Play/bot flow), bumped `APP_VERSION` to `1.2.0`, `APP_UPDATED` to `2 Jan 2027, 5:44AM`, service-worker cache to `saraapp-shell-v37`.

### 2027-01-02 — Step 23: 2 new acts (more levels), level titles, "Slovo = Word"
- Extended the Russian pack from 96 → **144 words** (8 new 6-word levels) and from 4 → **6 acts / 30 nodes**: Act V · Aurora Heights (`l17` Technology · Circuit Bazaar, `l18` Daily routine · Clockwork Lane, `l19` Nature · Mosslight Grove, `l20` Jobs · Guild of Makers, boss `b5` Sky Warden, 28 HP) and Act VI · Lexicon Core (`l21` Tastes · Flavour Foundry, `l22` Transport · Magnetic Rails, `l23` Communication · Signal Spire, `l24` Time · Chrono Crown, final boss `b6` The First Word, 30 HP, pool all 24 word levels). Extended HP sequence to 14–17 and map HUD Roman numerals to V/VI.
- Level titles are now shown more clearly: Study filter chips use each level's title (`Lv 21 · Circuit Bazaar`, tooltip shows topic + English), Study meta line shows `Lv · Title · Topic`, alongside existing map/briefing/battle titles. Every new level has its own title and story line.
- Explained the app name: «Слово» (Slovo) = "word" in Russian — added to Story Chapter 1, Study header eyebrow, Help modal, the `Слово` word card note, Act VI/boss copy and final clear line. Added 2 achievements (`sky_breaker`, `first_word`, total 17) and updated Living Lexicon to 144 words.
- Bumped `APP_VERSION` to `1.3.0`, `APP_UPDATED` to `2 Jan 2027, 5:57AM`, service-worker cache to `saraapp-shell-v39`; updated GUIDE.md and `data/todos.js`.

### 2027-01-02 — Step 24: Duel fixed side-by-side rival + level voting
- Duel arena now renders **both heroes at once** in fixed positions: your own hero stays in the foreground on the left (slightly narrowed in duel mode, same spot every match, whether you are host or guest), and the opponent's hero stands just to the right/behind you (about 25% from the left desktop / 23.5% phone), higher (bottom 14% desktop, 18% phone) and smaller (~60% height) so they read as further away. Neither swaps sides or replaces the other when turns change; only the active turn's nameplate/fighter glows. Attack/slash, hurt and defeat animations target the acting hero; opponent hurt sparks appear near the rival.
- Lobby level selection changed from host-only to **level voting** for both connected players: each player's selection is stored in `slovoDuelRooms/<CODE>/votes/{host,guest}`. Both see vote cards for Host and Guest plus a live vote line; when votes match that level is previewed and used, when split both voted levels are previewed side by side and the host's Start picks one of the two at random (button reads "Start duel (random vote) ⚔"). One vote alone is used when the host starts. A newly joining guest clears any stale guest vote. Rematch replays the same level; "Change level" returns to the vote lobby. Menu/help/docs copy updated.
- Bumped `APP_VERSION` to `1.4.0`, `APP_UPDATED` to `2 Jan 2027, 6:04AM`, service-worker cache to `saraapp-shell-v40`; updated GUIDE.md and `data/todos.js`.

### 2027-01-02 — Step 25: Study opens as a popup like Duels
- Moved Study / Word Codex out of the main screen flow into a dialog overlay (`#overlay-study`, `.study-modal`) opened by the map toolbar's `📖 Study` button — the same modal pattern as `⚔ Duels`. Removed the full-screen `#screen-study` section and the `Map` top-bar return path for Study; the popup has a Close button and `Esc` returns to the map without changing the current map page.
- Kept all Study features inside the compact popup: titled level filter chips (single-row horizontal scroll with wheel support), flip card, level meta/count, "Hear it", card-tap pronunciation, and `←`/`→`/`Space` keyboard controls handled while the overlay is visible. Added safe-area padding, compact phone/short-height sizing and a face-visibility fallback for the 3D card flip so the front word no longer ghosts through the back face in software-rendered Firefox.
- Verified in headless Firefox (desktop, phone, small phone and short landscape): overlay fits without clipping, no page scroll, chips/flip/keyboard/Close/Esc work, map screen stays underneath. Bumped `APP_VERSION` to `1.4.1`, `APP_UPDATED` to `2 Jan 2027, 2:25PM`, service-worker cache to `saraapp-shell-v41`; updated GUIDE.md, `data/todos.js` and this doc.

### 2027-01-02 — Step 26: Duel level voting for Byte Bot + All levels
- Added a special **All levels** duel choice (`ALL_LEVEL_ID = "all"`, `ALL_DUEL_LEVEL`): `poolForLevel` returns all 144 words (`D.WORDS`), 5-card hands, 14 monster HP, mixed-deck preview with Lexicon Dragon boss-style art. `duelLevelById` / `isDuelLevelId` accept `"all"` alongside normal `D.levelById` entries; `D.levelById` semantics stay untouched for map/progress/state logic. All duel paths (vote validation, vote cards, option list, previews, word echoes, split previews, chosen level, round start, sync, flip/question draw, battle HUD/intro, result kicker, public lobby fallback) now resolve levels through `duelLevelById`.
- Online duel lobby's level `<select>` now lists All levels first (144 words) alongside the 30 regular/boss levels; host and guest vote validation/tie-break preserves existing agree/split/single-vote behaviour.
- Bot duels now vote for the level too: Quick Play -> bot offer -> **Play with bot** opens a bot vote lobby (same level picker + preview + rules, defaulting to the next uncleared level or the last bot vote), and **Start duel vs Byte Bot** starts the chosen level instead of auto-starting `nextLevelId()`. Bot result screen adds **Change level** (returns to the picker remembering the level); Rematch replays the chosen level. Menu/offer/help copy updated.
- Tested with `node --check` and headless Firefox: bot run (pick All levels + level 2, 31 options, battle preview/HUD/intro/5-card full-pack hand, HP 14->13, forced loss, result kicker, Rematch keeps All, Change level remembers All, switch to level 2 Cipher Vault, Escape leave); online two-client run (two Firefox profiles, two origins): create/join room, host votes All, guest sees All preview/vote cards, guest votes Kin Crypt -> split side-by-side previews + random-vote start label, split start tie-break into All, full duel to result, Change level preserved split votes, guest switches to All -> agreed line/start label, 5-card All-level deal, guest wrong flip -> 4/5 hearts/same demand, host correct flip -> 13/14 HP/1 hit/fresh full-pack hand/demand, host leaves and both return to map with no page errors.
- Bumped `APP_VERSION` to `1.5.0`, `APP_UPDATED` to `2 Jan 2027, 2:53PM`, service-worker cache to `saraapp-shell-v42`; updated `GUIDE.md`, `data/todos.js`, Help copy and this doc.
