# Lari Lari 3D — progress log

> Moved from the hint file to keep the hint file short. History only; append new steps here.

### 2027-01-01 — Step 1: Plan
- Read `games/lari/LARI.md`, `GUIDE.md`, existing 2D Lari source and Firebase rules.
- Chosen architecture: standalone `games/lari3d/` with custom WebGL2 engine (no dependencies), reuse `../lari/questions.js`, `js/sfx.js`, existing Firebase rules (`lari3dRooms`).
- Wrote this plan; next: implement `engine.js`, `world.js`, `game.js`, HTML/CSS, then browser-test.

### 2027-01-01 — Step 2: Engine, world, game implementation
- Built `engine.js`: math (vec/mat4), GL helpers, HDR `createTarget` (RGBA16F when `EXT_color_buffer_float`, RGBA8 fallback), `InstancedBatch`, `PostFX` (per-slot reflection target, bloom prefilter/down/up chain, composite shader with depth-reprojected motion blur, ACES tone map, split-tone color grade, vignette, grain, optional 180° flip for portrait P2).
- Built `world.js`: procedural sky/clouds/sun shader, planar-reflection water shader with ripples/Fresnel/fog, wood texture canvas, 20-unit streamed chunk builder (deck, rails, islands, palms, rocks, arches, lanterns, reeds), 10 obstacle types, bunny/fox part rigs with run/jump/stumble/celebrate, particles, blob shadows, instanced batches, per-view behind-camera culling, chunk destroy/release.
- Built `game.js`: boot/fallback, FX presets + toggles + URL hooks + debug hook, FX panel/stats, render loop with adaptive quality, menu demo, cameras per view, local/online/menu modes, Firebase room create/claim/quick match/lobby/auto-switch/leave cleanup/countdown/opponent sync/winner claim, HUD/results/speech/keyboard/SFX.
- Built `index.html`, `lari3d.css` (menu, lobby, flipped local lane, online strip/self, FX panel, dialogs, results, phone breakpoints).

### 2027-01-01 — Step 3: Browser testing & bug fixes
- Bugs found and fixed:
  1. Instanced fragment shader used non-existent `vColor.a` → added `vAlpha` varying.
  2. `drawView` did not pass `quality` to `world.renderView` (`q is undefined`) → pass `FX.q`; `world.renderView` forwards `w`/`h` to `post.renderView`.
  3. Camera re-centred on own lane, then moved to over-the-shoulder offset (`eye.x = -r.x * 0.42`, target `r.x * 0.8`) so the obstacle ahead is not hidden behind the runner; celebration orbit pulled back slightly.
  4. Lighting tuned: dimmer sky/haze/clouds, deeper fog colour/density, higher bloom thresholds, exposure 1.02 (see §5).
  5. Portrait flipped mode: P2 card overlapped by the top bar → narrow padding adjusted (`padding-top: 12px; padding-bottom: 66px`, ≤760px `60px`, short screens `10px / 58px`); added ≤600px compact quiz/HUD rules.
  6. Portrait P2 motion blur: screen-space velocity flipped with `uFlip` so blur direction matches the rotated view.
  7. FX panel on phones capped to `min(262px, 100vw - 16px)` with vertical scroll; stats font tightened.
  8. Acceptable difference vs 2D: wrong answers keep progress/obstacle but advance `qi` (same as 2D), verified by test.
- Local Firefox automated test: 30 PASS — boot/WebGL2/RGBA16F, stats, presets/toggles/reflection free+realloc, `?fx=off`, local countdown/live, obstacle spawn, wrong-answer bump+stumble+retry, finish 10–7, result overlay/trophy/rows, streaming `created 13 / deleted 4 / active 9`, celebrate orbit, Race Again, leave confirm, portrait 700×1000 flipped, 500×820 phone layout, lobby screen, zero page errors. Screenshots reviewed.
- Online Firefox test (two same-origin iframe clients, balanced quality, isolated via test harness `_online_test_.html` which was removed afterwards): 66 PASS — lobby open/join + 3D race card, synced countdown, seats 0/1, shared seed/code, lane0 bunny / lane1 fox on both, opponent strip + self view, obstacle seed formula, opponent advance/trip/retry sync, tie banner, winner transaction delivered to both, winner name/celebrates on both, Play Again opens fresh room, cancel cleanup, Quick Game host/guest, simultaneous Quick Game auto-match, opponent disconnect dialog + cleanup, host cancel back to lobby, `lari3dRooms` and lobby left empty, zero page errors. Screenshots reviewed (online start, result, lobby).

### 2027-01-01 — Step 4: Repo wiring & docs
- Removed temporary online test harness `games/lari3d/_online_test_.html`.
- `sw.js`: added `games/lari3d/{index.html,lari3d.css,engine.js,world.js,game.js}` to CORE, bumped cache `saraapp-shell-v17` → `saraapp-shell-v18` (ENPA `?v=16` entries untouched).
- `data/todos.js`: added **Lari Lari 3D** home card (features done, remaining: test on two real devices, music/voice-over, optional Canva art).
- Added `✦ 3D` link pill in 2D `games/lari/index.html` top bar (2D game otherwise untouched); 3D fallback card links back to 2D.
- Updated `GUIDE.md` (Lari Lari 3D section) and `games/lari/LARI.md` (link to 3D edition); rewrote sections of this file.
- Next: commit as C24-S60348 with OpenCode co-contributor, push `main`, verify live URLs (3D + 2D) and service worker cache version.

### Next steps (optional polish)
- Test online on two real phones on the live GitHub Pages URL.
- Optional: background music / recorded question voice-over.
- Optional: replace procedural characters/obstacles with custom Canva art (keep the procedural environment).
- Optional: adaptive-resolution scaling instead of only preset downgrade; extra obstacle types; more question packs (shared with 2D).
