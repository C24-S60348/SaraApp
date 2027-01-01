# Chess Coach — project notes

## Goal
An adaptive chess coach inside SaraApp: play against an AI coach with move-by-move feedback, learn openings step by step, and solve tactics/endgame puzzles. A local skill profile grows as the player trains and decides what the coach recommends next.

## Files
- `index.html` — full page structure (top bar, 4 tabs: Coach / Play / Openings / Puzzles, overlays).
- `chess.css` — dark navy/teal/gold responsive theme. Pieces are inline SVG drawn in `coach.js` (no image or font files needed).
- `engine.js` — self-contained chess rules + AI (castling, en passant, promotion, checkmate, stalemate, 50-move, insufficient material; SAN/UCI; alpha-beta search). Exports `Chess` to `window` and Node (`module.exports`) for tests.
- `data.js` — all editable content: onboarding profiles, play levels, coach feedback messages, basics, 7 openings with notes/ideas/traps, 3 puzzle packs (13 puzzles). Exports `CHESS_DATA` to `window` and Node.
- `coach.js` — all UI logic: tabs, profile, dashboard, games, opening study/practice, puzzles, promotion/result overlays, Firebase sync.

## How it adapts
- First visit shows onboarding ("What's your chess level?"). The answer sets the 4 skills: tactics, openings, endgame, play (0–100).
- Solving puzzles, finishing opening study/practice and playing games raise the matching skills.
- Dashboard shows estimated rating/level, the weakest skill, today's plan (weak-area focus + next puzzle + next opening + recommended coach), progress stats and quick tips.
- Play recommends a coach level (Pawn / Knight / Bishop / Queen) from the skill profile; player can still choose.
- Feedback after each player move uses a shallow evaluation delta: brilliant (mate) / best / good / inaccuracy / mistake / blunder.

## Add content (edit `data.js` only)
- **Openings:** add an object to `CHESS_DATA.openings`: id, name, eco, side (`white`/`black`), level, summary, `moves` (UCI array), `notes` (one per move, same length), `ideas`, `trap`. Openings list renders automatically.
- **Puzzles:** add to a pack's `puzzles`: id, name, fen, `mate` (true/false), `sol` (UCI), hint, explain. Mate puzzles accept any move that gives checkmate; others require exact `sol`. Skill gain depends on pack (`mate` → tactics, `tactics` → tactics, `endgame` → endgame).
- **Other texts:** onboarding options, playLevels, feedback, basics are all in `data.js`.

## Online sync (Firebase)
- Path: `chessCoachRooms/<4-char code>` (A–Z, 0–9), value `{ updated, data: JSON.stringify(profile) }`.
- Allowed by existing `*Rooms` rules in `firebase.rules.json`; no rule change needed. Dashboard "Save / Load" plus onboarding "Load my progress" (needed on a new device before onboarding).
- Tested in headless Firefox against the real Firebase project: save → wipe localStorage → reload → load from onboarding → skills restored.

## Testing
- Engine perft: start 20/400/8902, Kiwipete 48/2039, pos3 14/191/2812. Queen-depth move ≈ 67 ms.
- `data.js` verified: all openings legal, all puzzle solutions legal, all mate puzzles end in checkmate.
- UI flow tested with jsdom (onboarding, dashboard, puzzles incl. wrong move/hint/alternative mate, openings study/practice, play/hint/undo/flip/resign, black side, sync validation).
- Screenshots checked in headless Firefox desktop + mobile; no Xvfb.
- Test scripts were kept in `/tmp/opencode` (not in the repo).

## To-do / next steps
- Test online sync across two real separate devices (still unticked in `data/todos.js`).
- More openings (e.g. King's Indian, Queen's Gambit Declined) and more puzzle packs.
- Optional: move list click-to-review past positions; per-game history view; timed puzzles.
- If feedback feels noisy, deepen the eval search used for classification (currently shallow depth 2 / ~90 ms).
- Cache: `sw.js` cache is `saraapp-shell-v19` and includes all 5 app files (html, css, engine, data, coach) — bump it when editing.
