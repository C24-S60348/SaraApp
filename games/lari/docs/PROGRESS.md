# Lari Lari — progress log

> Moved from the hint file to keep the hint file short. History only; append new steps here.

### 2026-01-01 — Step 1: Plan & repo setup
- Explored existing Tanam Kuiz (local split/flipped + Firebase room patterns), `js/sfx.js`, `data/todos.js`, `sw.js`, `firebase.rules.json`.
- Chose architecture: 3 entry flows (Quick Game, Search Lobby, local 2-player), shared lane renderer, deterministic seeded deck, `lariRooms` + `lariRooms/LOBB/rooms`.
- Wrote this plan and updated `GUIDE.md` with project `.md` hint-file workflow.
- Built `index.html`, `lari.css`, `questions.js` (32 questions), `art.js`, `lari.js`.

### 2026-01-01 — Step 2: Implement game logic and fix test findings
- Wrote full local + online game logic in `lari.js`, including lobby, Quick Game auto-switch, match overlay, synced countdown, progress pushes, winner transaction, result modal, exit confirm and help dialog.
- Bugs caught & fixed during Firefox browser tests:
  1. `game` state variable was never declared (`ReferenceError` on startup, masked by implicit global in local mode) → added `let game = null;`.
  2. Firebase `claimRoom` transaction saw local `cur === null` and aborted → prime with a temporary `value` listener before transaction.
  3. `startAt: ServerValue.TIMESTAMP + START_DELAY` stringified to `"[object Object]3000"` → use `serverNow() + START_DELAY`.
  4. Guest leaving after an abruptly disconnected host left orphan rooms → guest now removes whole room when `p1.here === false` (or host missing).
  5. Rank bump class was wiped by `className` reset → reordered; added missing `.scene-track` element; removed minor CSS typo selectors.
- Local browser test: menu/help, countdown, wrong answer + retry, keyboard P2, tie/ahead banners, ranks, 10/10 win, result modal, Race Again, Menu confirm, portrait flip — all pass, zero page errors.
- Online browser test (two isolated Firebase clients in iframes): Search Lobby → Open a Room → live card → Join; synced 3-2-1-GO; opponent lane top with opponent status; right/wrong live sync; winner transaction and result on both screens; Play Again; Quick Game; simultaneous Quick Game; opponent-left mid-race; cancel cleanup. All pass and `lariRooms`/lobby cleaned back to empty, zero page errors.

### 2026-01-01 — Step 3: Repo wiring & docs
- Added Lari Lari home card in `data/todos.js` with done items and remaining asset/feature todos.
- Added `games/lari/{index.html,lari.css,questions.js,art.js,lari.js}` to `sw.js` CORE and bumped cache to `saraapp-shell-v17`; kept versioned ENPA entries untouched.
- Updated `GUIDE.md` Lari Lari section to include `art.js`.
- Updated this `LARI.md` with final architecture, bug notes, tests and asset todo list. Ready to push to `main`.

### Next steps (optional polish)
- Replace code-drawn art with Canva illustrations if desired (update asset checklist in `data/todos.js` + this file).
- Record question voice-over and/or add background music.
- Add more question packs or a question editor (needs password/admin like Tanam Kuiz if shared).
- Optional: automatic old-room cleanup for rooms abandoned by both players at once.

### 2027-01-01 — Step 4: 3D edition added alongside (2D unchanged)
- Added a `✦ 3D` link pill in the 2D top bar pointing to `../lari3d/index.html`; everything else in `games/lari/` and the 2D `lariRooms` flow is untouched.
- The 3D edition lives in `games/lari3d/` (own hint file `LARI3D.md`, own Firebase path `lari3dRooms`, own `saraapp-shell` cache entries bumped to `v18`). It reuses `questions.js`, `art.js` names and `js/sfx.js`.
- Added a separate "Lari Lari 3D" card in `data/todos.js`; 2D card unchanged. `GUIDE.md` now documents the 3D edition.

### 2027-01-02 — Step 5: Wrong-answer dismemberment (2D)
- `lari.js`: added `LIMB_PARTS` / `LIMB_LABELS` / `MAX_WRONGS` (5), seeded `limbOrder(seed, seat)` (mulberry32 over seed + seat, so online clients agree), `lostParts(lane)`, `partLabelAt(lane, n)`, `syncRunnerLimbs(i)` and `eliminated` on lanes.
- `lari.css`: `.runner.lost-leg-b/.lost-leg-a/.lost-arm-b/.lost-arm-a/.lost-ears` hide the matching SVG parts; `.runner.piece-less` dims the remaining blob.
- Local: feedback shows "Oops! Right leg gone" etc. (5th = "Ears gone!"), 5th wrong ends the race for the other lane and opens the result after ~980ms with "Out of parts" and elimination subtitle.
- Online: `handleOnlineAnswer` records the 5th wrong, locks options, pushes `wrong: 5`, then claims the win for the opponent seat via `claimOnlineWin(oppSeat)`; `syncOpponentFromRoom` shows "Opponent lost their ears!"; `deliverOnlineResult(winnerSeat, room)` detects elimination from room `wrong` counts or local lane state, does not fake the winner's progress, marks the loser `eliminated`, updates the loser's opponent panel with "Opponent won — you lost your ears!" and uses elimination copy in the result modal. Updated how-to text.
- Tests (headless Firefox): local `test_lari_limbs.py` passed (random order/determinism per race, labels, hidden parts, 5th auto-loss, result text, Race Again reset, P2 order); existing `test_lari_ff.py` passed; online `test_lari_online_elim.py` passed both directions (loser = host / loser = guest with mixed progress 2/10) and the existing full `test_lari_online.py` passed; temporary `games/lari/_online_test_.html` harness removed.
- `data/todos.js` 2D Lari card gained a done item; `GUIDE.md` mentions the dismemberment; Slovo added (cache `v20`).
