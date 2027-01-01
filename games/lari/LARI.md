# Lari Lari — project plan & progress log

> Project hint file. Read this before changing Lari Lari, follow the checklist, and update the Progress log after each step. Then `/compact` the chat if it is getting long.

## 1. Goal
Two players run a fast, cheerful race. When an obstacle appears, the runner answers a very simple question by tapping a big picture/word button (2 or 3 buttons, one right answer). Correct = jump over the obstacle and move ahead; wrong = stumble and try the next obstacle. First runner to the finish line (10 correct answers) wins.

The game should feel alive and polished: bouncy runners, little dust puffs, obstacle pop-ins, clear progress bars, live 1st/2nd place badges, confetti on winning, and big easy-to-tap buttons.

**Audience:** someone just learning to read (young children / early readers).
- Questions are short (2–5 words) and use everyday pictures + one-word labels.
- A speaker button reads the question aloud (browser speech synthesis, no audio files).
- Big tap targets, high contrast, rounded shapes, minimal clutter.
- Also playable with a keyboard on desktop.

## 2. Modes & entry flows (all without typing room codes)
| Mode | How it works | Layout |
| --- | --- | --- |
| **Quick Game** | Online auto-match. Looks in the public lobby for an open race and joins the oldest one; if none, opens a room and waits. While waiting, if an older open room appears, it switches to join it (prevents two waiting rooms). | Opponent on **top**, you on **bottom**. |
| **Search Lobby** | Shows a live list of open races (host name, waiting time) with a **Join** button on each. Also has **Open a Room** so you can host and let others find you in the lobby. No codes to type or share. | Lobby screen / join list. |
| **2 Players, 1 Screen** | Local multiplayer on one device. Same question deck for both players. P1 keyboard `1 2 3`, P2 keyboard `7 8 9`. | Side-by-side on wide screens. On a narrow upright phone: two rows, P2's lane on top and rotated 180° (flipped), like Tanam Tanam face-to-face. |

### Online protocol
- Firebase Realtime Database (existing SaraApp project):
  - `lariRooms/<CODE>` — race room. `<CODE>` is 4 chars `A-Z0-9`; `LOBB` is reserved.
  - `lariRooms/LOBB/rooms/<CODE>` — public lobby entry `{ hostName, createdAt }` used by Quick Game and Search Lobby.
- Existing `firebase.rules.json` already allows any top-level `*Rooms` path with 4-char children. `LOBB` and all room codes pass, so **no rule change is needed**.
- Room shape:
  ```js
  lariRooms/ABCD = {
    created, seed, status: "waiting" | "matched" | "racing",
    startAt, winner: null | 0 | 1,
    p1: { name, here, progress, wrong, finished },
    p2: { name, here, progress, wrong, finished }
  }
  ```
- Match flow: host creates room (`status: waiting`) + lobby entry → guest claims room in a transaction (`status: matched`, removes lobby entry) → host writes `status: racing` and `startAt = serverNow() + 3000` (offset-corrected client estimate; `ServerValue.TIMESTAMP + n` is **not** valid Firebase syntax) → both clients show a synchronized 3-2-1-GO using `.info/serverTimeOffset` → progress updates stream live → first player to 10 claims `winner` with a transaction. Disconnects use `onDisconnect` on `here` and the lobby entry.
- Only progress, wrong count, finished flag and winner are sent. No chat, no personal data. Names are friendly generated names saved locally (e.g. "Swift Fox").
- **Transaction gotcha:** a Firebase transaction on a location with no active/cached listener starts with `cur === null` and aborts if the update function returns `undefined`. `claimRoom()` attaches a temporary `value` listener until real data arrives before running the claim transaction. Keep that priming if you edit it.

## 3. Game rules
- Finish line = **10 correct answers**.
- Each lane has its own question index; every answer attempt (right or wrong) moves that player to the next question in the same deterministic deck (seed).
- Right answer: runner jumps ahead, progress +1, obstacle cleared. Wrong answer: runner wobbles/stumbles, correct option glows briefly, no progress; next question comes after a short feedback pause.
- **Wrong-answer dismemberment:** every wrong answer randomly knocks off one body part (`leg-b`, `leg-a`, `arm-b`, `arm-a` — each one once), shown as a label in the feedback ("Oops! Right leg gone") and by hiding that SVG part. On the **5th wrong answer** the runner loses their **ears** and is out of parts → automatic loss (results show "Out of parts" and the winner is the other player). The random order is seeded per race (`seed` + seat) so both online clients remove the same parts; the 5th miss syncs `wrong = 5` and the winner transaction awards the race to the other runner without needing 10 correct answers. Limbs reset on Race Again / a new race.
- Questions have 2–3 options. Options are shuffled deterministically per seed so both online players get the same fair deck.
- Local: first lane to reach 10 wins (answers lock as soon as a winner is decided).
- Online: first `winner` transaction commits wins; both devices show the same result.

## 4. Questions & obstacles
- `questions.js` holds `window.LARI_QUESTIONS`: 32 simple early-reader questions with marked correct answer (`ok: true`). Each option has a one-word label and a picture/art (emoji or simple HTML for letters/numbers).
- Topics: animals, fruits/food, colours, shapes, letters, counting, opposites, everyday objects. All answers are one word or one number.
- Option order and question order are shuffled with a seeded PRNG (`seed` from Firebase or generated locally). Both online players build the exact same deck.
- Obstacles: fallen log, puddle, hurdle, traffic cone, big rock, banana peel, mud pit, branch, tyre, crate (inline SVG drawings in `art.js`, no image files).
- `art.js` also draws the blue bunny (Mimo) and coral fox (Kiko) runner SVGs, the menu hero scene, and mini runners for the matchmaking modal.

## 5. UI/UX plan
- Playful tropical race theme: warm sky, green hills, sunny yellow/coral/teal, rounded cream cards, chunky 3D-style buttons.
- **Menu:** animated hero scene with the two runners + big logo "Lari Lari", tagline, three big entry buttons: **Quick Game**, **Search Lobby**, **2 Players, 1 Screen**. Small "How to Play" help overlay + Sound toggle.
- **Lane (shared component):**
  - Header: runner avatar, name (You / Opponent / Player 1 / Player 2), big rank badge (`1st` / `2nd`), `x/10`.
  - Explicit rounded progress bar with animated fill.
  - Scenic mini race track with runner, dust, finish flag; runner bobs while running, jumps on correct, wobbles on wrong.
  - Quiz card: obstacle chip with SVG + "Obstacle N of 10", speaker button, short question, 2–3 big option buttons with large art + label, keyboard hint in local desktop.
  - Feedback sticker ("Great! +1" / "Oops!"), obstacle pop/clear animation.
- **Online:** opponent lane on top is compact (track + progress + status); your lane below has the quiz. Both show live ranks/progress. Names appear in small text.
- **Local:** both lanes full; on narrow portrait screens (≤820px, including phones) stack vertically and flip P2's lane 180° with `order:-1` so P2 sits at the top facing P1.
- **Overlays:**
  - Match overlay: searching / waiting for a runner with animated runners + Cancel.
  - Countdown overlay: 3 · 2 · 1 · GO!
  - Result overlay: trophy for winner, 1st/2nd rows, progress, **Play Again** and **Menu** (online Play Again → fresh Quick Game).
  - Generic dialog for How to Play, exit confirm, opponent left, Firebase errors.
- **Sound:** existing `js/sfx.js` synth (`click`, `combo`, `nope`, `go`, `win`, `lose`, `whoosh`, `spark`, etc.). Sound toggle in top bar.
- **Accessibility:** `aria-live` for status/result, focus styles, big buttons, `prefers-reduced-motion` query, speaker button uses `speechSynthesis` with `aria-label`.

## 6. Files
- `games/lari/index.html` — page structure and overlays.
- `games/lari/lari.css` — theme, menu, lobby, lanes, buttons, animations, responsive/flipped local layout.
- `games/lari/questions.js` — early-reader question bank.
- `games/lari/art.js` — inline SVG runners, obstacles, menu hero and match modal runners.
- `games/lari/lari.js` — game state, rendering, local mode, online Firebase logic, matchmaking, lobby.
- Repo links: `data/todos.js` (home cards "Lari Lari" and "Lari Lari 3D", plus Slovo), `sw.js` (precache entries + cache version, now `saraapp-shell-v20`), `GUIDE.md` (project hint workflow + Lari notes), `games/lari/LARI.md` (this file), `games/lari3d/LARI3D.md` (3D edition plan & log).

## 7. Firebase plan
- Reuse `ONLINE_URL = https://saraapp-7afca-default-rtdb.asia-southeast1.firebasedatabase.app`, Firebase compat 10.12.2 scripts.
- `lariRooms/<4-char code>` with `p1` (host) and `p2` (guest); `lariRooms/LOBB/rooms/<code>` public open-room index.
- Host lobby entry removed on match, cancel, start, or `onDisconnect`; stale entries older than 20 minutes are ignored/hidden.
- Quick Game host listens to lobby and auto-joins an older open room if one appears while waiting; claims use transactions so only one guest can take a room.
- Cleanup: host leaving removes room + lobby entry; guest leaving removes itself, or removes the whole room if the host is already gone (host tab closed → `p1.here === false`).
- No rules change needed; `firebase.rules.json` pattern `$child.matches(/^[A-Z0-9]{4}$/)` accepts `LOBB` and all room codes.

## 8. Assets & todo list
- [x] Inline SVG runner characters (blue bunny "Mimo" and coral fox "Kiko").
- [x] Inline SVG obstacles (log, puddle, hurdle, cone, rock, banana peel, mud, branch, tyre, crate).
- [x] Menu hero / trophy / finish flag / clouds / trees drawn in code (SVG/CSS).
- [x] Emoji + text option art for early-reader questions (no image files).
- [x] Sound effects from shared `js/sfx.js` (no new audio files).
- [x] Speaker/read-aloud via browser speech synthesis.
- [ ] Optional: custom Canva illustrations for runners, obstacles, menu hero (replace code drawings later).
- [ ] Optional: recorded voice-over for questions (more reliable than browser speech synthesis).
- [ ] Optional: background music loop.
- [ ] Optional: more question packs (Bahasa Melayu, colours, shapes, phonics) and admin editor.
- [ ] Optional: character picker & editable player names; confetti canvas polish; more obstacle types.

## 9. Test checklist
- [x] Local 2-player: countdown, answer right/wrong feedback, progress bars, rank updates, first to 10 wins, Play Again, keyboard `123` / `789`.
- [x] Local portrait narrow screen: P2 lane flipped/top, layout fits, no horizontal overflow.
- [x] Online matchmaking (tested in Firefox with two isolated same-origin browser clients): Search Lobby live list, Open a Room, Join claim, synchronized countdown, opponent top / self bottom.
- [x] Online live race: progress sync, opponent jump/trip feedback, banners/ranks, winner on both screens, Play Again → fresh Quick Game, cancel cleanup.
- [x] Quick Game: waiting host gets joined; simultaneous Quick Game clicks auto-match; leaving mid-race shows "Opponent left" and cleans up rooms + lobby.
- [x] No page errors; JS syntax checks (`node --check`) pass.
- [x] Dismemberment (local): 5 wrong answers remove the 4 limbs one by one in a random order (label + hidden SVG part), 5th removes ears → auto-loss after a beat, result "Out of parts"; Race Again resets everything; P2 limbs independent.
- [x] Dismemberment (online, two isolated clients): loser's 5th wrong syncs to the opponent (same limbs hidden via seeded order), both screens show the elimination result ("Out of parts", winner stays at their real progress e.g. 2/10, no fake 10/10), winner/loser status texts correct, rooms/lobby cleaned up; normal online race flow re-tested and passing.
- [x] PWA `sw.js` precache includes Slovo files and cache version bumped to `v20` (2D Lari changed files already precached).
- [x] `data/todos.js` card added with Lari Lari description and asset todo items.
- [ ] Optional follow-up: test on two physical phones on the live GitHub Pages URL.
- [x] GitHub Pages push to `main`.

## 10. Progress log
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
