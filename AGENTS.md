# SaraApp — agent notes

Static HTML/CSS/JS site on GitHub Pages (branch `main` only). No build step or npm packages.

## Live site
- https://c24-s60348.github.io/SaraApp/
- Every task ends with commits pushed to `main`; local commits do not update the live site.

## Before changing a project
- Read its hint file first: `games/slovo/SLOVO.md` + `games/slovo/AGENTS.md`, `games/lari/LARI.md`, `games/lari3d/LARI3D.md`, `games/chess/CHESS.md`.
- Keep current architecture/state/open checklist in the hint file; append step history to its `docs/PROGRESS.md` (Slovo, Lari, Lari 3D have one).
- Full shared rules live in `GUIDE.md`. Keep the repo light: never delete `reference/` itself or a reference file before reading it; remove temporary reference files after use; no file over 10 MB without asking.
- No Xvfb, no leftover background processes or log files; redirect test logs to `/dev/null`.

## Version bump (runtime/app changes, not docs-only)
- Bump `APP_VERSION` + `APP_UPDATED` where the app defines them (`games/slovo/data.js`; timestamp format from `date "+%d %b %Y, -I:%M%p"`).
- Increment `CACHE = "saraapp-shell-vNN"` in `sw.js`; add any new runtime files to `sw.js` `CORE`.
- Update `GUIDE.md` feature notes, the app card in `data/todos.js`, and in-app Help copy for user-visible changes.

## Checks (tiered — keep token use low)
- Docs-only changes: no browser test; just check the diff/links.
- JS/logic changes: `node --check` changed JS files; run one short targeted headless Firefox test if behavior changed.
- UI/layout changes: headless Firefox (`/Applications/Firefox.app/Contents/MacOS/firefox`) at desktop + phone width, short PASS/FAIL output; screenshots only when visual review is really needed.
- Skip full/online tests unless that flow changed. Redirect logs to `/dev/null`, keep throwaway scripts in the temp dir, stop servers/Firefox when done.

## Commit, push, verify
- Run `git fetch` first (remote may have concurrent commits; never overwrite them), commit, then `git push origin main`.
- Author: `C24-S60348 <71675063+C24-S60348@users.noreply.github.com>`.
- Committer: `OpenCode (co-contributor) <opencode@users.noreply.local>`.
- Trailer: `Co-authored-by: OpenCode (co-contributor) <opencode@users.noreply.local>`.
- After push, poll `https://c24-s60348.github.io/SaraApp/...` (~20–120 s for Pages) until the new strings are live, then give the user the live link.

## File map
- `index.html` — full list of apps; rendered from `data/todos.js` (order/images via Firebase).
- `main.html` — curated home tiles; edited with `main-settings.html` / `js/main-settings.js`.
- `data/todos.js` — app cards + done/todo checklists.
- `sw.js` — service worker shell cache (`CACHE` + `CORE`).
- `js/` — shared scripts (`sfx.js`, app list/settings, planner); `css/`, `icons/`, `vendor/`.
- `apps/` — smaller apps (ENPA, Elements, Kad Kahwin); `bingo/`, `ikhtiar/`.
- `games/` — `slovo/` (Слово), `lari/`, `lari3d/`, `chess/`, `pets/`, `tanam/`, `zuma/`, `battleship/`, `puzzlecar/`.
- `GUIDE.md` — concise feature reference + repo rules; `games/*/*.md` — per-project plans; `reference/` — reference/temp assets.

## Context hygiene
- Start a fresh session per task after shipping; don't carry a huge history.
- Read targeted ranges (`grep -n`, `read` offset/limit); delegate noisy test/log runs to a subagent; avoid loading screenshots unless visual review is needed.
- Keep root `AGENTS.md` short (loaded every session); nested `AGENTS.md` files only load when working in that area.
- Write `.md` notes in short, plain English. Keep hint files compact; leave progress logs as history.
