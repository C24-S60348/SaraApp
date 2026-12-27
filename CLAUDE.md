# CLAUDE.md

## Project
SaraApp is a static HTML/CSS/JS website hosted on GitHub Pages (branch `ccr-66309fba-ukb5pu`, folder `/`).
Live site: https://c24-s60348.github.io/SaraApp/

- Keep changes simple (plain HTML/CSS/JS, no build step).
- Game/app data that should show on the home page lives in `data/todos.js`.
- Shared online rooms use Firebase (see `firebase.rules.json` / `GUIDE.md`).

## Reference folders / large assets
- Any `reference/` folder (or reference assets) larger than **10 MB** must NOT be kept in the repo.
- If a reference folder is over 10 MB, ask the user to remove it, and remove it after the implementation is successful.
- Prefer keeping only the assets actually used by the app, and keep the repo lightweight.
