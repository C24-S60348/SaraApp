# Lari Lari 3D — project plan & progress log

> Project hint file. Read this before changing Lari Lari 3D, follow the checklist, and update the Progress log after each step. Then `/compact` the chat if it is getting long.
>
> The original 2D game lives in `games/lari/` (see `games/lari/LARI.md`). This 3D edition is a separate page/app so the 2D game stays untouched.

## 1. Goal
A full 3D edition of **Lari Lari**: two players race along a tropical sunset boardwalk over a reflective lagoon. Every obstacle asks a very simple early-reader question; a right answer makes the runner leap over it, a wrong answer makes them stumble. First to 10 correct answers wins.

The 3D version uses the same game rules, question bank (`../lari/questions.js`), sound effects (`../../js/sfx.js`) and Firebase project as the 2D game, but renders a custom WebGL2 world with **no external 3D library and no binary assets**.

### Requested graphics features (all implemented in-house)
| Feature | How it is done |
| --- | --- |
| **Procedural animation** | Runners are built from parts and animated entirely in code: hierarchical rig (torso, head, ears, arms, legs, tails, scarves), run cycle, jump arc, stumble, wobble, idle breathing, win celebration. Palms/reeds/water/sky/clouds/particles are also animated procedurally. |
| **Procedural modeling** | Every mesh is generated at runtime: runners (bunnies/foxes from ellipsoids/cones), all 10 obstacle types, boardwalk, islands, palm trees, rocks, finish arch, instancing primitives, particles. No model files. |
| **Procedural textures** | Wooden boardwalk texture generated in JS (seeded planks, grain, seams, nails) on a canvas; water/sky/clouds/foam are pure GLSL procedural. No image files. |
| **Emissive materials** | HDR emissive lane dashes, lanterns, gate lights, fireflies, floating crystals, finish arch bulbs, sun disc and glowing sky horizon. They feed the bloom pass. |
| **Baked lighting** | Static environment (deck, islands, palms, rocks, arches) gets lighting baked per vertex at build time (sun + sky/ground hemisphere + AO), stored in a `bake` vertex attribute. Optional FX toggle shows the difference. |
| **Exponential fog** | Distance fog `1 - exp(-(density * distance)^2)` in the world/water/runner/obstacle shaders, matched to the warm horizon colour; toggleable in the FX panel. |
| **Planar reflection** | Water is a planar mirror at `y = 0`. Each view renders the world from a mirrored camera into a half-resolution HDR target; the water shader samples it projectively with ripple distortion, Fresnel and fog. Toggleable. |
| **GPU instancing** | `drawElementsInstanced` batches for rails/posts, supports, lane dashes, lanterns, reeds, fireflies/crystals, confetti, blob shadows and runner parts. Per-instance transform + colour/emissive + data. |
| **Bloom** | HDR bright-pass + downsample mip chain + 9-tap tent upsample, added in the composite pass. Full-res HDR scene uses `RGBA16F` when the browser supports it. |
| **Motion blur** | Camera motion blur in the composite pass: reconstruct world position from depth, reproject with the previous view-projection, blur along the screen-space velocity vector. Toggleable. |
| **Color grade** | ACES tone mapping, exposure, split-toned teal shadows / warm highlights, saturation/contrast, vignette, subtle grain. Toggleable. |
| **Ahead-only streaming / back cleanup** | The track is built on demand in 20-unit chunks only for the active window around the racers/cameras. Chunks behind the camera are deleted (GPU buffers freed) and their instances are skipped in every batch; chunks ahead are created when needed. Per-view culling also skips chunks/instances behind that view's camera. Stats in the FX panel show active chunks and how many were released. |

## 2. Modes & entry flows (same as 2D)
- **Quick Game** — online auto-match, no codes. Searches the public lobby (`lari3dRooms/LOBB/rooms`), joins the oldest open room, or opens a room and waits. While waiting as host, switches to an older open room if one appears.
- **Search Lobby** — live list of open 3D races; Join, Open a Room, Refresh, Back.
- **2 Players, 1 Screen** — local two-player split view. Wide: side-by-side. Narrow portrait (≤820px): stacked, P2 on top facing P1 with camera and UI rotated 180° (flipped).
- **Online layout** — opponent on top strip (3D chase view + live status), your full 3D chase view below, quiz card at the bottom. Live progress bars, 1st/2nd ranks and banner.
- **Goal:** 10 correct answers. First to 10 wins. Wrong answers stumble with no progress, reveal the right option, then move to the next question. Questions/options are shuffled per seed; online clients share the seed.
- Keyboard: local P1 `1 2 3`, P2 `7 8 9`; online `1 2 3`. Speaker button reads the question via `speechSynthesis`. Sound toggle uses `js/sfx.js`.

### Online protocol
- Firebase Realtime Database, existing SaraApp project: `https://saraapp-7afca-default-rtdb.asia-southeast1.firebasedatabase.app`.
- Paths: `lari3dRooms/<CODE>` (room) and `lari3dRooms/LOBB/rooms/<CODE>` (public lobby entry). Existing rules accept any `*Rooms` top-level with 4-char alphanumeric children, so `lari3dRooms` + `LOBB` need no rule change.
- Room shape:
  ```js
  lari3dRooms/ABCD = {
    created, seed, status: "waiting" | "matched" | "racing",
    startAt, winner: null | 0 | 1,
    p1: { name, here, progress, wrong, finished },
    p2: { name, here, progress, wrong, finished }
  }
  ```
- Flow copied/adapted from proven 2D logic: host creates room + lobby entry; guest claims via transaction (after priming the transaction cache with a temporary `value` listener); host writes `status: "racing"` and `startAt: serverNow() + 3000`; both show a server-offset-corrected 3-2-1-GO; progress/wrong/finished stream live; first to 10 claims `winner` by transaction; `onDisconnect` marks `here: false` and removes lobby entries; host leaving removes room; guest leaving removes the room if the host is gone.
- No chat or personal data; friendly random player names saved locally (`localStorage`).

## 3. Rendering pipeline
Per view (up to two views at once: local P1/P2 or online self/opponent):
1. **Reflection pass** → half-res HDR target, mirrored camera across `y=0`, clip below water.
2. **Main HDR pass**: procedural sky → reflective water → streamed chunks (textured deck + lit islands/palms) → instanced props → obstacles → runner parts → blob shadows → particles/confetti.
3. **Bloom chain** (if enabled): bright prefilter at ½ res → downsample levels → tent upsample chain.
4. **Composite** directly to the canvas viewport: camera motion blur (depth reprojection, previous VP) → bloom add → exposure → ACES tone map → color grade → flip 180° for portrait P2.

Post FX runs per view with reusable `ViewSlot`s (`slot 0`, `slot 1`). HDR uses `RGBA16F` when `EXT_color_buffer_float` is available; otherwise falls back to `RGBA8`.

### World layout
- Coordinates: X right, Y up, Z forward. Water `y=0`, deck top `y=0.72`, deck width 7.4.
- Lanes: bunny (blue, self/P1) at `x=-1.18`, fox (coral, opponent/P2) at `x=+1.18`.
- `STEP = 10`, `GOAL = 10`, obstacle for the current question sits 5 units ahead of the runner, finish line/arch at `z = 100`, start arch at `z ≈ -2`.
- Streaming chunk size = 20 units. Active window around the racers: `floor((minFocus - 16) / 20)` to `floor((maxFocus + 118) / 20)` — about 6 chunks ahead, nothing far behind. Chunks outside the window are destroyed (VBO/VAO/textures released) and counted in the FX stats (`created` / `deleted` / `active`). Ahead chunks are generated lazily by deterministic RNG seeded by the chunk key, so the track looks the same if a chunk is rebuilt.
- Instanced batches are rebuilt from the chunks visible to the current camera; chunks fully behind that camera are skipped. Obstacles for answered questions are hidden/replaced immediately.

## 4. Files
- `games/lari3d/index.html` — page markup and overlays.
- `games/lari3d/lari3d.css` — menu, lobby, split/online race UI, flipped portrait lane, FX panel, modals.
- `games/lari3d/engine.js` — math, WebGL helpers, instanced batches, PostFX (HDR targets, bloom, planar reflection hook, motion blur, color grade).
- `games/lari3d/world.js` — procedural textures/geometry, characters + rigs, obstacles, chunk streaming, instancing, sky/water shaders, draw orchestration.
- `games/lari3d/game.js` — game state, cameras/views, local + online logic, UI wiring, FX settings, adaptive quality, render loop.
- `games/lari3d/LARI3D.md` — this file.
- Shared: `games/lari/questions.js` (question bank), `js/sfx.js` (sounds), Firebase compat scripts (CDN, same as other games).
- Repo wiring: `data/todos.js` home card, `sw.js` precache entries + cache bump, `GUIDE.md` notes, optional "3D" link from 2D game.

## 5. FX controls and quality
- Top bar **FX** button opens a panel with toggles: Bloom, Motion blur, Planar reflection, Exponential fog, Color grade, Baked lighting; quality preset (High / Balanced / Performance); live stats (FPS, draw calls, triangles, instances, active/released chunks, render size, view mode).
- Quality presets adjust pixel ratio cap, max render pixels, reflection scale, bloom levels/strength/threshold/knee, exposure, and motion-blur strength. High: reflection 0.5 + 5 bloom mips; Balanced: 0.36 + 4 mips; Performance: reflection off, 3 bloom mips, motion blur off. Auto performance guard drops a level if FPS stays low unless a preset/toggle was chosen manually (`?noadapt=1` disables). URL hooks: `?quality=high|balanced|perf`, `?fx=off|on|list`, `?noadapt=1`, `?dpr=N`, `?debug=1` (exposes `window.__lari3dDebug` = `{world, game, net, fx, perf, post}`).
- Reduced motion preference lowers motion-blur strength and menu camera motion.
- Lighting tune (later polish): deeper horizon/fog colours (`FOG_COLOR = [0.84, 0.47, 0.31]`, fog density `0.0027`), dimmer cloud/haze tints, and higher bloom thresholds (`0.95/0.97/0.99`) so only emissives and the sun glow bloom instead of washing out the whole sky. Exposure `1.02`.

## 6. Test checklist
- [x] Page loads with no console/page errors; WebGL2 info/stats visible in FX panel. (Headless Firefox: RGBA16F HDR, 8 chunks, 33 draws, 179.6k tris, 2178 instances, 10 post passes on High.)
- [x] Menu 3D scene: sky, sun, clouds, water planar reflection, streamed chunks active/released, demo runners animated, all FX toggles work. (Preset switching, reflection toggle free/reallocate, `?fx=off` all off — verified in local test.)
- [x] Local 2 players: countdown, right/wrong feedback, jump/stumble animations, obstacle pop/clear, progress/ranks, keyboard `123`/`789`, first to 10 wins, result modal, Race Again, Menu confirm. (Automated test: 30 PASS, 0 page errors.)
- [x] Local portrait narrow: P2 top/flipped camera + UI, no overflow. (700×1000 and 500×820 checked: P2 card at top, no topbar overlap, compact ≤600px rules; screenshots reviewed.)
- [x] Online two-client (Firefox iframes, separate Firebase clients): lobby open/join, synced countdown, opponent top/self bottom, live progress/ranks, winner on both, Play Again, Quick Game, simultaneous Quick Game, cancel/disconnect cleanup, rooms empty afterwards. (66 PASS, zero page errors, `lari3dRooms` + lobby cleaned back to empty.)
- [x] Screenshots reviewed for visual quality (desktop menu, local race, portrait, phone, FX panel, online start/result/lobby).
- [x] `node --check` all JS; sw.js CORE entries exist; home card added; GUIDE/LARI/LARI3D updated. (`saraapp-shell-v18`, ENPA `?v=16` untouched.)
- [ ] Commit as C24-S60348 with OpenCode co-contributor trailer; push to `main`; verify live URL. (In progress at time of writing.)

## 7. Progress log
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
