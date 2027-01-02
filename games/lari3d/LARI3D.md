# Lari Lari 3D — 3D racing edition

Project hint file. Read before editing. Step history is in `docs/PROGRESS.md`.
The 2D game lives in `games/lari/` (see `LARI.md`). This 3D edition is a separate page, so the 2D game stays untouched.

## Goal

- Full 3D edition of Lari Lari: two players race on a tropical sunset boardwalk over a reflective lagoon.
- Same rules, question bank (`../lari/questions.js`), sounds (`../../js/sfx.js`) and Firebase project as 2D.
- Custom WebGL2 engine. No external 3D library and no binary assets.

## Graphics features (all in-house)

- **Procedural animation**: runners built from parts with hierarchical rig (torso, head, ears, arms, legs, tails, scarves). Run cycle, jump arc, stumble, wobble, idle breathing, win celebration. Palms, reeds, water, sky, clouds and particles also animate in code.
- **Procedural modeling**: all meshes generated at runtime: runners (ellipsoids/cones), 10 obstacle types, boardwalk, islands, palms, rocks, finish arch, instancing primitives, particles. No model files.
- **Procedural textures**: wood boardwalk canvas texture (seeded planks, grain, seams, nails). Water, sky, clouds and foam are GLSL procedural. No image files.
- **Emissive materials**: HDR lane dashes, lanterns, gate lights, fireflies, floating crystals, finish arch bulbs, sun disc, glowing horizon. Feed the bloom pass.
- **Baked lighting**: static world gets sun + sky/ground hemisphere + AO baked per vertex into a `bake` attribute. Optional FX toggle shows the difference.
- **Exponential fog**: `1 - exp(-(density * distance)^2)` in world/water/runner/obstacle shaders, matched to warm horizon colour. Toggleable.
- **Planar reflection**: water is a mirror at `y = 0`. Each view renders the world from a mirrored camera into a half-res HDR target; water samples it with ripple distortion, Fresnel and fog. Toggleable.
- **GPU instancing**: `drawElementsInstanced` batches for rails/posts, supports, lane dashes, lanterns, reeds, fireflies/crystals, confetti, blob shadows and runner parts. Per-instance transform + colour/emissive + data.
- **Bloom**: HDR bright-pass + downsample mip chain + 9-tap tent upsample, added in composite. Uses `RGBA16F` when supported.
- **Motion blur**: camera motion blur in composite. Reconstruct world position from depth, reproject with previous view-projection, blur along screen velocity. Toggleable.
- **Color grade**: ACES tone mapping, exposure, split-tone teal shadows / warm highlights, saturation/contrast, vignette, subtle grain. Toggleable.
- **Ahead-only streaming / back cleanup**: track built on demand in 20-unit chunks around racers/cameras. Chunks behind camera are deleted (GPU buffers freed) and skipped in batches. Chunks ahead are generated lazily. Per-view culling also skips chunks/instances behind that view's camera. FX stats show active/released chunks.

## Modes and rules (same as 2D)

- **Quick Game** — online auto-match, no codes. Searches public lobby (`lari3dRooms/LOBB/rooms`), joins oldest open room, or opens a room and waits. Host switches to an older open room if one appears.
- **Search Lobby** — live list of open 3D races: Join, Open a Room, Refresh, Back.
- **2 Players, 1 Screen** — local split view. Wide: side by side. Narrow portrait (≤820px): stacked, P2 on top facing P1, camera and UI rotated 180°.
- **Online layout** — opponent on top strip (3D chase view + live status), your full 3D chase view below, quiz card at bottom. Live progress bars, ranks and banners.
- Finish line = 10 correct answers. Wrong answer = stumble, no progress, reveal right option, then next question. Questions/options shuffled per seed; online clients share the seed.
- Keyboard: local P1 `1 2 3`, P2 `7 8 9`; online `1 2 3`. Speaker button reads question via `speechSynthesis`. Sound uses `js/sfx.js`.
- Wrong answers in this 3D edition just stumble (no dismemberment; that is a 2D feature).

## Online protocol

- Firebase project: `https://saraapp-7afca-default-rtdb.asia-southeast1.firebasedatabase.app`.
- Paths: `lari3dRooms/<CODE>` (room) and `lari3dRooms/LOBB/rooms/<CODE>` (public lobby entry).
- Existing `*Rooms` rules accept 4-char alphanumeric children; `LOBB` is allowed. No rule change needed.
- Room shape:
  ```js
  lari3dRooms/ABCD = {
    created, seed, status: "waiting" | "matched" | "racing",
    startAt, winner: null | 0 | 1,
    p1: { name, here, progress, wrong, finished },
    p2: { name, here, progress, wrong, finished }
  }
  ```
- Flow adapted from 2D: host creates room + lobby entry; guest claims by transaction after priming with a temporary `value` listener; host sets `status: "racing"` and `startAt: serverNow() + 3000`; both show server-offset-corrected 3-2-1-GO; progress/wrong/finished stream live; first to 10 claims `winner` by transaction; `onDisconnect` marks `here: false` and removes lobby entries; host leaving removes room; guest leaving removes room if host is gone.
- No chat or personal data. Friendly random player names saved locally.

## Rendering pipeline

Per view (up to two at once: local P1/P2 or online self/opponent):
1. Reflection pass → half-res HDR target, mirrored camera across `y = 0`, clip below water.
2. Main HDR pass: procedural sky → reflective water → streamed chunks (textured deck + lit islands/palms) → instanced props → obstacles → runner parts → blob shadows → particles/confetti.
3. Bloom chain (if on): bright prefilter at ½ res → downsample → tent upsample.
4. Composite to canvas viewport: motion blur (depth reprojection, previous VP) → bloom add → exposure → ACES tone map → color grade → flip 180° for portrait P2.

Post FX runs per view with reusable `ViewSlot`s (`slot 0`, `slot 1`). HDR uses `RGBA16F` when `EXT_color_buffer_float` exists; else falls back to `RGBA8`.

## World layout

- Coordinates: X right, Y up, Z forward. Water `y = 0`, deck top `y = 0.72`, deck width `7.4`.
- Lanes: bunny (blue, self/P1) at `x = -1.18`; fox (coral, opponent/P2) at `x = +1.18`.
- `STEP = 10`, `GOAL = 10`. Obstacle for current question sits 5 units ahead of runner. Finish line/arch at `z = 100`; start arch near `z = -2`.
- Streaming chunk size = 20 units. Active window around racers: `floor((minFocus - 16) / 20)` to `floor((maxFocus + 118) / 20)` — about 6 chunks ahead, nothing far behind.
- Chunks outside window are destroyed (VBO/VAO/textures released) and counted in FX stats (`created` / `deleted` / `active`). Ahead chunks use deterministic RNG seeded by chunk key, so rebuilt chunks look the same.
- Instanced batches rebuild from chunks visible to current camera; chunks fully behind camera are skipped. Answered obstacles are hidden/replaced immediately.

## Files

- `games/lari3d/index.html` — markup and overlays.
- `games/lari3d/lari3d.css` — menu, lobby, split/online race UI, flipped portrait lane, FX panel, modals.
- `games/lari3d/engine.js` — math, WebGL helpers, instanced batches, PostFX (HDR targets, bloom, reflection hook, motion blur, color grade).
- `games/lari3d/world.js` — procedural textures/geometry, characters + rigs, obstacles, chunk streaming, instancing, sky/water shaders, draw orchestration.
- `games/lari3d/game.js` — game state, cameras/views, local + online logic, UI wiring, FX settings, adaptive quality, render loop.
- `games/lari3d/LARI3D.md` — this hint file.
- `games/lari3d/docs/PROGRESS.md` — step history.
- Shared: `games/lari/questions.js`, `js/sfx.js`, Firebase compat scripts (CDN).
- Repo wiring: `data/todos.js` card, `sw.js` CORE + cache bump, `GUIDE.md` notes, `✦ 3D` link on the 2D page.

## FX controls and quality

- Top bar **FX** button opens a panel with toggles: Bloom, Motion blur, Planar reflection, Exponential fog, Color grade, Baked lighting.
  - Quality preset: High / Balanced / Performance.
  - Live stats: FPS, draw calls, triangles, instances, active/released chunks, render size, view mode.
- Presets: High = reflection 0.5 + 5 bloom mips; Balanced = 0.36 + 4 mips; Performance = reflection off, 3 bloom mips, motion blur off.
- Auto guard drops one quality level if FPS stays low unless user chose manually (`?noadapt=1` disables).
- URL hooks: `?quality=high|balanced|perf`, `?fx=off|on|list`, `?noadapt=1`, `?dpr=N`, `?debug=1` (exposes `window.__lari3dDebug = { world, game, net, fx, perf, post }`).
- Reduced motion lowers motion-blur strength and menu camera motion.
- Lighting tune: `FOG_COLOR = [0.84, 0.47, 0.31]`, fog density `0.0027`, bloom thresholds `0.95/0.97/0.99`, exposure `1.02`.

## Test checklist

- [x] Page loads with no console/page errors; WebGL2 info/stats visible in FX panel. Headless Firefox: RGBA16F HDR, 8 chunks, 33 draws, 179.6k tris, 2178 instances, 10 post passes on High.
- [x] Menu 3D scene: sky, sun, clouds, water reflection, streamed chunks active/released, demo runners animated, all FX toggles work. Preset switching, reflection toggle free/reallocate, `?fx=off` verified.
- [x] Local 2 players: countdown, right/wrong feedback, jump/stumble, obstacle pop/clear, progress/ranks, keyboard `123`/`789`, first to 10 wins, result, Race Again, Menu confirm. 30 PASS, 0 page errors.
- [x] Local portrait narrow: P2 top/flipped camera + UI, no overflow. 700×1000 and 500×820 checked.
- [x] Online two-client (Firefox iframes, separate Firebase clients): lobby open/join, synced countdown, opponent top/self bottom, live progress/ranks, winner both sides, Play Again, Quick Game, simultaneous Quick Game, cancel/disconnect cleanup, rooms empty after. 66 PASS, zero page errors.
- [x] Screenshots checked for visual quality (desktop menu, local race, portrait, phone, FX panel, online start/result/lobby).
- [x] `node --check` all JS; SW CORE entries exist; home card added; GUIDE/LARI/LARI3D updated.
- [x] Pushed to `main` and live URL verified (earlier step).
- [ ] Optional: test online on two real phones on live GitHub Pages.
- [ ] Optional: background music / recorded voice-over.
- [ ] Optional: custom Canva characters/obstacles (keep procedural world).
- [ ] Optional: adaptive-resolution scaling, more obstacle types, more question packs shared with 2D.
