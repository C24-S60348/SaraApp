# Lari Lari — early-reader racing game

Project hint file. Read before editing. Step history is in `docs/PROGRESS.md`.

## Goal

- Two players race fast and cheerful.
- Each obstacle asks a very simple question with 2-3 big buttons. One answer is right.
- Right answer: jump over the obstacle and move ahead. Wrong answer: stumble and try the next question.
- First runner to 10 correct answers wins.
- Audience: early readers / young children. Short questions (2-5 words), everyday pictures, one-word labels. Big tap targets, high contrast, minimal clutter.
- Speaker button reads the question aloud with browser `speechSynthesis` (no audio files). Playable with keyboard on desktop too.

## Modes

- **Quick Game** — online auto-match, no codes. Looks in public lobby for an open race and joins the oldest; else opens a room and waits. If an older open room appears while waiting, switch to join it.
  - Online layout: opponent on top, you on bottom.
- **Search Lobby** — live list of open races (host name, waiting time) with Join on each card. Also Open a Room to host. No codes.
- **2 Players, 1 Screen** — local split screen. Same question deck for both.
  - Wide screens: side by side.
  - Narrow portrait phones: two rows; P2 on top, rotated 180° (face-to-face, like Tanam Tanam).
  - Keyboard: P1 `1 2 3`, P2 `7 8 9`.

## Rules

- Finish line = 10 correct answers.
- Each lane has its own question index. Every attempt (right or wrong) moves that lane to the next question in the same seeded deck.
- Right: jump ahead, progress +1, obstacle cleared. Wrong: stumble/wobble, correct option glows briefly, no progress, next question after a short pause.
- **Wrong-answer dismemberment**: each wrong answer removes a body part in a seeded random order (`leg-b`, `leg-a`, `arm-b`, `arm-a`, one each). Feedback names the lost part ("Oops! Right leg gone") and the matching SVG part is hidden.
  - On the 5th wrong answer the runner loses their ears and is out of parts → automatic loss. Result shows "Out of parts"; the other player wins.
  - Order is seeded per race (`seed` + seat) so both online clients hide the same parts. 5th miss syncs `wrong = 5` and awards the win to the other runner without needing 10 correct.
  - Limbs reset on Race Again or a new race.
- Questions have 2-3 options. Option order and question order come from a seeded PRNG (`seed` from Firebase or local). Both online players get the same deck.
- Local: first lane to 10 wins; answers lock once a winner is decided.
- Online: first `winner` transaction wins; both devices show the same result.

## Questions and art

- `questions.js` exports `window.LARI_QUESTIONS`: 32 early-reader questions with marked correct answer (`ok: true`).
- Topics: animals, fruits/food, colours, shapes, letters, counting, opposites, everyday objects. Answers are one word or one number.
- Option art: emoji or simple HTML text (letters/numbers).
- `art.js`: inline SVG blue bunny "Mimo" and coral fox "Kiko" runners, 10 obstacles (log, puddle, hurdle, cone, rock, banana peel, mud, branch, tyre, crate), menu hero scene, mini runners for matchmaking.
- No image or audio files.

## Online protocol

- Firebase Realtime Database (existing SaraApp project): `https://saraapp-7afca-default-rtdb.asia-southeast1.firebasedatabase.app`.
- Paths:
  - `lariRooms/<CODE>` — race room. Code = 4 chars `A-Z0-9`; `LOBB` is reserved.
  - `lariRooms/LOBB/rooms/<CODE>` — public lobby entry `{ hostName, createdAt }`.
- Existing `firebase.rules.json` accepts any top-level `*Rooms` path with 4-char alphanumeric children. `LOBB` passes. **No rule change needed.**
- Room shape:
  ```js
  lariRooms/ABCD = {
    created, seed, status: "waiting" | "matched" | "racing",
    startAt, winner: null | 0 | 1,
    p1: { name, here, progress, wrong, finished },
    p2: { name, here, progress, wrong, finished }
  }
  ```
- Match flow: host creates room + lobby entry → guest claims with a transaction (removes lobby entry) → host sets `status: "racing"` and `startAt = serverNow() + 3000` → both show synced 3-2-1-GO using `.info/serverTimeOffset` → progress streams live → first to 10 claims `winner` by transaction. `onDisconnect` marks `here` false and removes lobby entries.
- Do **not** use `ServerValue.TIMESTAMP + n`; it becomes a string. Use `serverNow() + delay`.
- **Transaction gotcha**: a transaction on a path with no active/cached listener may start with `cur === null` and abort. `claimRoom()` primes with a temporary `value` listener before running the transaction. Keep this.
- Only progress, wrong count, finished flag and winner are sent. No chat or personal data. Names are friendly generated names saved locally (e.g. "Swift Fox").
- Cleanup: host leaving removes room + lobby entry. Guest leaving removes itself; if host is already gone (`p1.here === false`), guest removes the whole room.
- Lobby entries older than 20 minutes are ignored/hidden.
- Quick Game host listens to lobby and auto-joins an older open room if one appears while waiting.

## UI / UX

- Theme: warm sky, green hills, sunny yellow/coral/teal, rounded cream cards, chunky 3D-style buttons.
- Menu: animated hero scene with both runners, big "Lari Lari" logo, tagline, three buttons: Quick Game, Search Lobby, 2 Players 1 Screen. Help overlay + Sound toggle.
- Lane:
  - Header: avatar, name (You/Opponent/Player 1/Player 2), rank badge (1st/2nd), `x/10`.
  - Animated progress bar and mini track with runner, dust, finish flag. Runner bobs, jumps on right, wobbles on wrong.
  - Quiz card: obstacle chip + "Obstacle N of 10", speaker button, short question, 2-3 big option buttons with art + label, keyboard hint in local desktop.
  - Feedback sticker ("Great! +1" / "Oops!"), obstacle pop/clear animation.
- Online: top opponent lane compact (track + progress + status); bottom lane has quiz.
- Local: both lanes full; on ≤820px portrait stack vertically and flip P2's lane 180° with `order: -1`.
- Overlays: matchmaking (animated runners + Cancel), countdown (3-2-1-GO), result (trophy, 1st/2nd rows, progress, Play Again, Menu), generic dialog (How to Play, exit confirm, opponent left, Firebase errors).
- Sound: shared `js/sfx.js` synth; toggle in top bar.
- Accessibility: `aria-live` for status/result, focus styles, big buttons, `prefers-reduced-motion`, speaker `aria-label`.

## Files

- `games/lari/index.html` — markup and overlays.
- `games/lari/lari.css` — theme, layouts, animations, flipped local layout.
- `games/lari/questions.js` — 32 early-reader questions.
- `games/lari/art.js` — inline SVG runners, obstacles, menu hero, matchmaking runners.
- `games/lari/lari.js` — state, render, local mode, online Firebase, matchmaking, lobby, dismemberment.
- `games/lari/LARI.md` — this hint file.
- `games/lari/docs/PROGRESS.md` — step history.
- Shared: `js/sfx.js`; repo links: `data/todos.js` cards, `sw.js` CORE, `GUIDE.md`, sibling 3D edition `games/lari3d/` (`LARI3D.md`).

## Assets / todo

- [x] Inline SVG runners (blue bunny Mimo, coral fox Kiko), 10 obstacles, menu hero, flag, clouds, trees.
- [x] Emoji/text option art; shared `js/sfx.js` sounds; speech synthesis.
- [x] Wrong-answer dismemberment (local + online).
- [ ] Optional: custom Canva illustrations for runners/obstacles/menu.
- [ ] Optional: recorded question voice-over, background music.
- [ ] Optional: more question packs (Bahasa Melayu, colours, shapes, phonics) and admin editor.
- [ ] Optional: character picker, editable player names, confetti polish, more obstacle types.
- [ ] Optional: automatic cleanup for rooms abandoned by both players at once.

## Test checklist

- [x] Local 2-player: countdown, right/wrong feedback, progress bars, ranks, first to 10 wins, Play Again, keyboard `123`/`789`.
- [x] Local narrow portrait: P2 lane flipped/top, fits, no horizontal overflow.
- [x] Online matchmaking in Firefox with two isolated same-origin clients: Search Lobby live list, Open a Room, Join claim, synced countdown, opponent top.
- [x] Online live race: progress sync, opponent jump/trip, banners/ranks, same winner both sides, Play Again → Quick Game, cancel cleanup.
- [x] Quick Game: waiting host joined; simultaneous clicks auto-match; leave mid-race shows "Opponent left" and cleans rooms + lobby.
- [x] Wrong-answer dismemberment local: 5 wrongs remove limbs in random order with labels/hidden SVG; 5th removes ears and auto-loses; Race Again resets; P2 parts independent.
- [x] Wrong-answer dismemberment online: loser's 5th wrong syncs to opponent, both show elimination result, real progress kept (e.g. 2/10), cleanup works; normal flow re-tested.
- [x] `node --check`; no page errors; SW precache has Lari files; `data/todos.js` card present.
- [ ] Optional follow-up: test on two physical phones on live GitHub Pages.
- [x] GitHub Pages push to `main`.
