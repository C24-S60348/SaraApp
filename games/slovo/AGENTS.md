# Слово (Slovo) — agent notes

Read `SLOVO.md` before editing (current architecture, balance, state, open checklist). Step history lives in `docs/PROGRESS.md` — read it only when you need a past decision; append new steps there, not in `SLOVO.md`.

## Files
- `index.html` — all screens/overlays; `slovo.css` — theme/layout/FX; `data.js` — 144 words, 30 levels, story, achievements, `APP_VERSION`/`APP_UPDATED`; `art.js` — procedural SVG heroes/monsters/icons; `slovo.js` — state, rendering, battle engine, duels, bot; `manifest.webmanifest`.
- `docs/PROGRESS.md` — Step 1+ log. Keep `SLOVO.md` short.

## Rules
- All art/audio is code-generated (shared `js/sfx.js`); no binary assets.
- Progress: `localStorage["saraapp-slovo-v1"]`; keep migrations safe and `state.romanize` preserved across reset.
- Map/progress/study levels use `D.levelById`. Duel-only levels (including `ALL_LEVEL_ID = "all"` / `ALL_DUEL_LEVEL`) resolve with `isDuelLevelId` / `duelLevelById`; don't make map/progress accept `"all"`.
- Online: Firebase `slovoDuelRooms/<CODE>` (game, votes, moves), public lobby `slovoDuelRooms/LOBB/rooms/<CODE>`, named leaderboard `slovoRooms/RANK/players/<playerKey>`; host is authoritative. Existing `*Rooms` rules need no changes.
- Keyboard: `←`/`→` change, `Space` flips, `Esc` closes/leaves (confirm in battle); overlays capture keys first.

## Shipping
- Runtime change: bump `APP_VERSION` + `APP_UPDATED` in `data.js` (`date "+%d %b %Y, -I:%M%p"`), increment root `sw.js` `CACHE`, add new runtime files to `CORE`; update `GUIDE.md` Slovo section, `data/todos.js` card, Help copy in `index.html`, and append a step to `docs/PROGRESS.md`. Docs-only changes need no version/cache bump.
- Check `node --check games/slovo/slovo.js games/slovo/data.js games/slovo/art.js`; for UI changes test in headless Firefox (desktop + phone widths 390×640 / 500×759, plus short landscape when relevant) with no page errors; keep test scripts outside the repo.
- Commit, push and live-verify per root `AGENTS.md`.
