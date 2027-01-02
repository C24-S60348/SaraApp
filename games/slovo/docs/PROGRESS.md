# Слово (Slovo) — progress log

> Step-by-step history split out of `../SLOVO.md` (Steps 1–26). Append new steps here; keep current architecture, state and open checklist in `../SLOVO.md`.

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

### 2027-01-02 — Step 27: Boss-gated levels (skip straight to bosses in order)
- Implemented the request in `reference/notes.txt` (with correction/examples): a fresh save has **Level 1 (`l1`)** and **Boss 5 (`b1`)** unlocked, so players who already know the words can skip straight to the bosses. Regular levels are locked too; beating a boss unlocks every regular level below it, the regular level immediately after it, and the next boss: `b1` opens Levels 2-4 (`l2–l4`), Level 6 (`l5`) and Boss 10 (`b2`); `b2` opens Levels 6-9 (`l5–l8`), Level 11 (`l9`) and Boss 15 (`b3`); and so on up to Boss 30 (`b6`) opening Levels 26-29 (`l21–l24`).
- `gateBossFor()`/`isUnlocked()` implement the rule: bosses gate on the previous boss, regular levels unlock via the boss right before them (`b.n === level.n - 1`, e.g. Level 6 after Boss 5) or the next higher-numbered boss (`b.n > level.n`, e.g. Levels 2-4 after Boss 5, Levels 7-9 after Boss 10); Level 1 is always available. Locked-node toast names the gate boss. `nextLevel()` skips still-locked nodes for victory/reward "Next level"; `nextLevelId()` starts after the furthest cleared level so map highlight/Play/duels continue from the boss chain.
- Updated map header copy, Help step 5 ("Beat the boss to open the levels around it"), `GUIDE.md`, `data/todos.js`, `SLOVO.md`, and marked `reference/notes.txt` done.
- Bumped `APP_VERSION` to `1.6.0`, `APP_UPDATED` to `2 Jan 2027, 3:08PM`, service-worker cache to `saraapp-shell-v44` (also covers the separate Main Page ENPA fallback removal in v43).

### 2027-01-02 — Step 28: Two new acts (Acts VII–VIII, 48 new words, 2 bosses)
- Added **Act VII · Astral Archive** (`l25` Space, `l26` Music, `l27` Kitchen, `l28` Shopping, `b7` Boss 35 · The Star Archivist) and **Act VIII · The Last Page** (`l29` Fairy tales, `l30` Celebration, `l31` Sport, `l32` Character, `b8` Boss 40 · The Last Word). 48 new Russian words (6 per level) bring the pack to **192 words, 32 word levels, 8 bosses, 40 nodes**. Boss pools cover all earlier word levels (168 words for `b7`, 192 for `b8`); boss HP is 32 and 36; normal level HP continues 18–21.
- Boss-gating works unchanged up to Boss 40: `b6` → Level 31 + Boss 35; `b7` → Levels 31-34 + Level 36 + Boss 40; `b8` → Levels 36-39.
- Added `star_archivist` and `last_word` achievements (19 total); `collector_all` now reads 192 words. Updated `ROMAN` (VII/VIII), All-levels duel tagline (32 word levels / 192 words), map/Help/Story/Study copy, `GUIDE.md`, `data/todos.js`, `SLOVO.md`, `AGENTS.md`.
- Simplified the Duel overlay menu to two choices: **Quick Play** and **Private Game**. Private Game opens a panel with name, **Create a room**, **Join with a room code**, and saved-room rejoin. Back/Esc returns from Private Game to the duel menu.
- Bumped `APP_VERSION` to `1.7.0`, `APP_UPDATED` to `2 Jan 2027, 3:29PM`, service-worker cache to `saraapp-shell-v45`.
- Checked data integrity (unique word ids, 6 words per level, boss pools resolve, sorted `n` 1–40) and ran headless Firefox smoke test for 40 nodes / 192 words / Act VII–VIII gates.

### 2027-01-02 — Step 29: Sequential unlocks alongside boss gates
- Fixed progression so clearing a regular level also opens the next regular level in line (`Level 1 → 2 → 3 → 4`, `Level 6 → 7 → 8 → 9`, …) via `prevRegularLevel()`. Previously only a cleared boss opened the next level, so after clearing Levels 1-2 a player still saw Level 3 locked until Boss 5 was beaten.
- `isUnlocked()` now accepts a regular level when its previous regular level (`n - 1`), the boss right before it, or the next higher boss is cleared. Locked toast now names both choices when both apply (e.g. "clear Level 2 or defeat Boss · Glitch Dragon first").
- Updated map sub, Help step 5, `GUIDE.md`, `data/todos.js`, `SLOVO.md`; bumped `APP_VERSION` to `1.7.1`, `APP_UPDATED` to `2 Jan 2027, 8:00PM`, service-worker cache to `saraapp-shell-v46`.

### 2027-01-02 — Step 30: Romanized level titles on the map
- Added `tr` romanization to all 40 level definitions in `data.js`. With the Aa Roman toggle on, map nodes show `LV 1 Привет · privet · Greetings` (Russian · romanized · English), and boss nodes show the same three-part line. Toggling re-renders the map immediately; `.node-roman` is italic.
- Updated Settings copy, `GUIDE.md`, `data/todos.js`, `SLOVO.md`; bumped `APP_VERSION` to `1.7.2`, `APP_UPDATED` to `2 Jan 2027, 8:10PM`, service-worker cache to `saraapp-shell-v47`.
