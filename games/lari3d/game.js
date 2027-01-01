// Lari Lari 3D — game.js
// Game state, cameras/views, FX settings, local split-screen race and the
// online Firebase flow. Renderer details live in engine.js + world.js.
(function () {
  "use strict";
  const L = window.LARI3D;
  const E = L.Engine;
  const { clamp } = E;
  const $ = id => document.getElementById(id);
  const GOAL = 10;
  const STEP = L.World ? L.World.STEP : 10;
  const DECK_Y = L.World ? L.World.DECK_Y : 0.72;
  const NARROW_BP = 820;

  const ONLINE_URL = "https://saraapp-7afca-default-rtdb.asia-southeast1.firebasedatabase.app";
  const ROOT = "lari3dRooms";
  const LOBBY_PATH = ROOT + "/LOBB/rooms";
  const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const RESERVED_CODES = new Set(["LOBB"]);
  const START_DELAY = 3000;
  const NAME_KEY = "lari3d-player-name";

  // =====================================================================
  // Small utilities
  // =====================================================================
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtInt = n => {
    n = Number(n) || 0;
    if (n >= 1e6) return (n / 1e6).toFixed(2) + "M";
    if (n >= 1e4) return (n / 1e3).toFixed(1) + "k";
    return String(Math.round(n));
  };

  // =====================================================================
  // FX settings + quality presets
  // =====================================================================
  const QUALITY_PRESETS = {
    high: {
      label: "High", dprCap: 2, maxPixels: 4.2e6, reflectionScale: 0.5,
      bloomLevels: 5, bloomStrength: 0.55, bloomThreshold: 0.95, bloomKnee: 0.34,
      motionScale: 1.0, vignette: 1.0, exposure: 1.02,
      toggles: { bloom: true, motion: true, reflection: true, fog: true, grade: true, baked: true }
    },
    balanced: {
      label: "Balanced", dprCap: 1.5, maxPixels: 2.6e6, reflectionScale: 0.36,
      bloomLevels: 4, bloomStrength: 0.52, bloomThreshold: 0.97, bloomKnee: 0.34,
      motionScale: 0.72, vignette: 1.0, exposure: 1.02,
      toggles: { bloom: true, motion: true, reflection: true, fog: true, grade: true, baked: true }
    },
    perf: {
      label: "Performance", dprCap: 1, maxPixels: 1.4e6, reflectionScale: 0.28,
      bloomLevels: 3, bloomStrength: 0.46, bloomThreshold: 0.99, bloomKnee: 0.32,
      motionScale: 0.55, vignette: 0.8, exposure: 1.02,
      toggles: { bloom: true, motion: false, reflection: false, fog: true, grade: true, baked: true }
    }
  };
  const FX_TOGGLE_KEYS = ["bloom", "motion", "reflection", "fog", "grade", "baked"];
  const FX = {
    preset: "high", auto: true,
    toggles: Object.assign({}, QUALITY_PRESETS.high.toggles),
    q: null
  };
  let forcedDpr = 0;
  const reducedMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  function applyFx() {
    const p = QUALITY_PRESETS[FX.preset], t = FX.toggles;
    FX.q = {
      preset: FX.preset,
      dprCap: p.dprCap, maxPixels: p.maxPixels, reflectionScale: p.reflectionScale,
      bloomLevels: p.bloomLevels, bloomStrength: p.bloomStrength, bloomThreshold: p.bloomThreshold, bloomKnee: p.bloomKnee,
      motionScale: p.motionScale, vignette: p.vignette, exposure: p.exposure,
      bloom: !!t.bloom, motionBlur: !!t.motion, reflection: !!t.reflection,
      fog: !!t.fog, colorGrade: !!t.grade, baked: !!t.baked
    };
  }
  function parseUrlSettings() {
    const params = new URLSearchParams(location.search);
    const q = (params.get("quality") || "").toLowerCase();
    if (QUALITY_PRESETS[q]) { FX.preset = q; FX.auto = false; }
    Object.assign(FX.toggles, QUALITY_PRESETS[FX.preset].toggles);
    const fx = params.get("fx");
    if (fx !== null) {
      FX.auto = false;
      const alias = {
        bloom: "bloom", motion: "motion", motionblur: "motion", blur: "motion",
        reflection: "reflection", reflections: "reflection", planar: "reflection",
        fog: "fog", grade: "grade", colorgrade: "grade", color: "grade",
        baked: "baked", bakedlight: "baked"
      };
      const list = fx.toLowerCase().split(",").map(s => s.trim()).filter(Boolean);
      if (list.includes("off")) { FX_TOGGLE_KEYS.forEach(k => { FX.toggles[k] = false; }); }
      else if (list.includes("on") || list.includes("all")) { FX_TOGGLE_KEYS.forEach(k => { FX.toggles[k] = true; }); }
      else {
        FX_TOGGLE_KEYS.forEach(k => { FX.toggles[k] = false; });
        list.forEach(name => { const k = alias[name]; if (k) FX.toggles[k] = true; });
      }
    }
    if (params.get("noadapt") === "1") FX.auto = false;
    const d = parseFloat(params.get("dpr"));
    if (isFinite(d) && d > 0) forcedDpr = Math.min(3, d);
    applyFx();
  }

  // =====================================================================
  // WebGL boot + render loop state
  // =====================================================================
  let canvas = null, gl = null, post = null, world = null, ready = false;
  let clock = 0, lastNow = 0, lastCssW = 0, lastCssH = 0;
  const viewStates = [{ prevVP: null }, { prevVP: null }];
  function resetViewHistory() { viewStates[0].prevVP = null; viewStates[1].prevVP = null; }
  let sceneKey = "";
  let nextMenuJump = 0.6;
  let gameSerial = 0;

  const perf = { fps: 60, acc: 0, frames: 0, adaptAcc: 0, slowChecks: 0, panelAcc: 0 };
  let game = null;
  let currentScreen = "menu";

  function resizeIfNeeded() {
    const cssW = Math.max(1, window.innerWidth), cssH = Math.max(1, window.innerHeight);
    const q = FX.q;
    let pr;
    if (forcedDpr > 0) pr = forcedDpr;
    else {
      pr = Math.min(window.devicePixelRatio || 1, q.dprCap);
      const px = cssW * cssH * pr * pr;
      if (px > q.maxPixels) pr *= Math.sqrt(q.maxPixels / px);
    }
    const w = Math.max(2, Math.round(cssW * pr)), h = Math.max(2, Math.round(cssH * pr));
    if (w === canvas.width && h === canvas.height && cssW === lastCssW && cssH === lastCssH) return false;
    canvas.width = w; canvas.height = h; lastCssW = cssW; lastCssH = cssH;
    resetViewHistory();
    applyLocalLayout(cssW);
    return true;
  }
  let localLayoutNarrow = null;
  function applyLocalLayout(cssW) {
    const raceUi = $("race-ui");
    if (!raceUi || !raceUi.classList.contains("mode-local")) { localLayoutNarrow = null; return; }
    const narrow = cssW <= NARROW_BP;
    if (localLayoutNarrow === narrow) return;
    localLayoutNarrow = narrow;
    raceUi.classList.toggle("layout-narrow", narrow);
    raceUi.classList.toggle("layout-wide", !narrow);
    resetViewHistory();
  }
  function rectToViewport(rect) {
    const sx = canvas.width / Math.max(1, window.innerWidth);
    const sy = canvas.height / Math.max(1, window.innerHeight);
    const x = Math.round(rect.left * sx);
    const w = Math.round(rect.width * sx);
    const y = canvas.height - Math.round(rect.bottom * sy);
    const h = Math.round(rect.height * sy);
    return [x, Math.max(0, y), Math.max(2, Math.min(w, canvas.width - x)), Math.max(2, Math.min(h, canvas.height - Math.max(0, y)))];
  }
  function raceMode() { return currentScreen === "game" && game ? game.mode : null; }

  // ---------------- cameras ----------------
  function menuDolly(amount) { return reducedMotion ? amount * 0.35 : amount; }
  function makeMenuView(vp) {
    const aspect = vp[2] / Math.max(1, vp[3]);
    const t = clock;
    const m = menuDolly(1);
    let eye, target, fov;
    if (aspect < 0.82) {
      eye = [1.35 + Math.sin(t * 0.13) * 0.5 * m, DECK_Y + 2.0 + Math.sin(t * 0.21) * 0.12 * m, -4.9 + Math.cos(t * 0.11) * 0.35 * m];
      target = [-0.25, DECK_Y + 1.85, 5.2];
      fov = 0.92;
    } else {
      eye = [3.05 + Math.sin(t * 0.12) * 0.75 * m, DECK_Y + 1.95 + Math.sin(t * 0.19) * 0.16 * m, -5.7 + Math.sin(t * 0.16 + 1) * 0.5 * m];
      target = [-0.55 + Math.sin(t * 0.1) * 0.2 * m, DECK_Y + 1.38, 5.8];
      fov = 0.8;
    }
    const cam = E.makeCamera(eye, target, [0, 1, 0], fov, aspect, 0.12, 360);
    return { cam, viewport: vp, flip: false, motionScale: 0 };
  }
  function chaseFov(aspect) {
    const k = clamp((1.25 - aspect) / 0.75, 0, 1);
    return 0.84 + 0.3 * k;
  }
  function makeRaceView(worldLane, vp, flip, kind) {
    const r = world.racers[worldLane];
    const aspect = vp[2] / Math.max(1, vp[3]);
    const t = clock;
    let eye, target, fov;
    if (kind === "opp") {
      // Opponent strip: over-the-shoulder camera on the fox, looking down its lane.
      eye = [-r.x * 0.42 + Math.sin(t * 1.3) * 0.03, DECK_Y + 2.62, r.z - 6.0];
      target = [r.x * 0.85, DECK_Y + 1.02, r.z + 8.4];
      fov = 0.72;
    } else if (r.celebrate >= 0) {
      const a = Math.min(r.celebrate, 3.2) * 0.3;
      eye = [r.x + Math.sin(a) * 4.4, DECK_Y + 2.55 + Math.sin(a) * 0.25, r.z - Math.cos(a) * 5.6];
      target = [r.x, DECK_Y + 1.3, r.z + 0.4];
      fov = chaseFov(aspect) * (1 - 0.06 * Math.min(1, a));
    } else {
      const sway = Math.sin(t * 1.9) * 0.045 * (reducedMotion ? 0.4 : 1);
      const bob = Math.sin(t * 2.7 + 0.6) * 0.03 * (reducedMotion ? 0.4 : 1);
      // Over-the-shoulder from the inside of the track: the runner sits off to one side so the
      // obstacle directly ahead in the same lane stays visible instead of hiding behind them.
      eye = [-r.x * 0.42 + sway, DECK_Y + 2.7 + bob, r.z - 6.3];
      target = [r.x * 0.8, DECK_Y + 1.02, r.z + 8.6];
      fov = chaseFov(aspect);
    }
    const cam = E.makeCamera(eye, target, [0, 1, 0], fov, aspect, 0.12, 360);
    const ms = FX.q.motionScale * (reducedMotion ? 0.45 : 1);
    return { cam, viewport: vp, flip: !!flip, motionScale: ms };
  }
  function drawView(slot, view) {
    const vs = viewStates[slot];
    world.renderView(post, slot, {
      cam: view.cam, prevVP: vs.prevVP, viewport: view.viewport, w: view.viewport[2], h: view.viewport[3],
      flip: view.flip, motionScale: view.motionScale, quality: FX.q
    });
    vs.prevVP = view.cam.vp;
  }
  function renderScene() {
    const mode = raceMode();
    if (mode === "local") {
      for (let i = 0; i < 2; i++) {
        const el = $("lane-ui-" + i);
        if (!el) continue;
        const vp = rectToViewport(el.getBoundingClientRect());
        if (vp[2] < 2 || vp[3] < 2) continue;
        const narrow = localLayoutNarrow === true;
        drawView(i, makeRaceView(i, vp, narrow && i === 1, "self"));
      }
    } else if (mode === "online") {
      const oppEl = $("online-opp"), selfEl = $("online-self");
      if (oppEl && selfEl) {
        const vpOpp = rectToViewport(oppEl.getBoundingClientRect());
        const vpSelf = rectToViewport(selfEl.getBoundingClientRect());
        if (vpOpp[2] >= 2 && vpOpp[3] >= 2) drawView(1, makeRaceView(1, vpOpp, false, "opp"));
        if (vpSelf[2] >= 2 && vpSelf[3] >= 2) drawView(0, makeRaceView(0, vpSelf, false, "self"));
      }
    } else {
      drawView(0, makeMenuView([0, 0, canvas.width, canvas.height]));
    }
  }

  // ---------------- scene mode switches ----------------
  function placeMenuRacers() {
    world.setProgress(0, 0.07, { snap: true });
    world.setProgress(1, 0.21, { snap: true });
  }
  function updateSceneMode() {
    const mode = raceMode();
    const key = mode ? mode + ":" + (game ? game.id : 0) : "ambient";
    if (key === sceneKey) return;
    sceneKey = key;
    resetViewHistory();
    if (!mode) {
      world.resetRace(0);
      placeMenuRacers();
      nextMenuJump = clock + 0.5;
    }
  }
  function currentFocus() {
    if (!world) return [0];
    if (!raceMode()) return [0, world.racers[0].z, world.racers[1].z];
    return [world.racers[0].z, world.racers[1].z];
  }

  // ---------------- frame loop ----------------
  function frame(now) {
    requestAnimationFrame(frame);
    if (!ready) return;
    let dt = (now - lastNow) / 1000;
    lastNow = now;
    if (!isFinite(dt) || dt <= 0) dt = 0.016;
    if (dt > 0.06) dt = 0.06;
    clock += dt;

    resizeIfNeeded();
    updateSceneMode();

    const mode = raceMode();
    world.runActive = mode ? !!game.playing : true;
    if (!mode && clock > nextMenuJump) {
      const lane = Math.random() < 0.5 ? 0 : 1;
      world.triggerJump(lane);
      if (Math.random() < 0.55) world.burstSparkles(lane, 6, lane === 0 ? [0.5, 1.2, 2.2] : [2.2, 1.3, 0.4]);
      nextMenuJump = clock + 1.35 + Math.random() * 1.9;
    }
    world.update(dt, clock);
    world.stream(currentFocus());

    world.beginFrame();
    post.beginFrame();
    renderScene();
    world.stats.postDraws = post.postDraws;

    // FPS + adaptive quality
    if (document.visibilityState !== "hidden") {
      perf.acc += dt; perf.frames++;
      if (perf.acc >= 0.5) {
        perf.fps = perf.frames / perf.acc;
        perf.acc = 0; perf.frames = 0;
      }
      if (FX.auto && clock > 4.5) {
        perf.adaptAcc += dt;
        if (perf.adaptAcc >= 1.6) {
          perf.adaptAcc = 0;
          if (perf.fps < 34) perf.slowChecks++; else perf.slowChecks = 0;
          if (perf.slowChecks >= 2) {
            perf.slowChecks = 0;
            if (FX.preset === "high") autoDowngrade("balanced");
            else if (FX.preset === "balanced") autoDowngrade("perf");
          }
        }
      }
    }
    if (!$("fx-panel").hidden) {
      perf.panelAcc += dt;
      if (perf.panelAcc >= 0.3) { perf.panelAcc = 0; updateStatsUI(); }
    }
  }

  // ---------------- FX panel ----------------
  function syncFxPanel() {
    const map = {
      bloom: "fx-bloom", motion: "fx-motion", reflection: "fx-reflection",
      fog: "fx-fog", grade: "fx-grade", baked: "fx-baked"
    };
    FX_TOGGLE_KEYS.forEach(k => {
      const el = $(map[k]);
      if (el) el.checked = !!FX.toggles[k];
    });
    document.querySelectorAll(".fx-qbtns button").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.quality === FX.preset);
    });
  }
  function setQualityPreset(key, manual) {
    if (!QUALITY_PRESETS[key]) return;
    FX.preset = key;
    Object.assign(FX.toggles, QUALITY_PRESETS[key].toggles);
    if (manual) FX.auto = false;
    applyFx();
    syncFxPanel();
    perf.slowChecks = 0;
  }
  function autoDowngrade(key) {
    FX.preset = key;
    Object.assign(FX.toggles, QUALITY_PRESETS[key].toggles);
    applyFx();
    syncFxPanel();
    toast("Auto-tuned graphics to " + QUALITY_PRESETS[key].label + " for smoother play");
  }
  function toggleFxPanel(force) {
    const panel = $("fx-panel"), btn = $("btn-fx");
    const show = force !== undefined ? force : panel.hidden;
    panel.hidden = !show;
    btn.setAttribute("aria-expanded", show ? "true" : "false");
    if (show) { syncFxPanel(); updateStatsUI(); }
  }
  function updateStatsUI() {
    const el = $("fx-stats");
    if (!el || !world || !post) return;
    const s = world.stats;
    const rows = [
      ["FPS", perf.fps.toFixed(0) + " (" + FX.preset + (FX.auto ? " auto" : "") + ")"],
      ["HDR buffer", post.hdr ? "RGBA16F" : "RGBA8"],
      ["Active chunks", s.activeChunks],
      ["Chunks built / freed", s.chunksCreated + " / " + s.chunksDeleted],
      ["Chunks drawn (max)", s.drawnChunksMax],
      ["Culled behind view", s.culledChunks],
      ["Draw calls", s.drawCalls],
      ["Triangles", fmtInt(s.tris)],
      ["Instances", fmtInt(s.instances)],
      ["Post passes", s.postDraws],
      ["Render size", canvas.width + "×" + canvas.height],
      ["View mode", raceMode() ? raceMode() : "ambient"]
    ];
    el.innerHTML = rows.map(r => `<span>${r[0]}</span><b>${esc(String(r[1]))}</b>`).join("");
  }
  function bindFxPanel() {
    $("btn-fx").addEventListener("click", () => { SFX.play("click"); toggleFxPanel(); });
    $("fx-close").addEventListener("click", () => { SFX.play("click"); toggleFxPanel(false); });
    const map = {
      "fx-bloom": "bloom", "fx-motion": "motion", "fx-reflection": "reflection",
      "fx-fog": "fog", "fx-grade": "grade", "fx-baked": "baked"
    };
    Object.keys(map).forEach(id => {
      const el = $(id);
      if (!el) return;
      el.addEventListener("change", () => {
        FX.toggles[map[id]] = el.checked;
        FX.auto = false;
        applyFx();
        perf.slowChecks = 0;
      });
    });
    document.querySelectorAll(".fx-qbtns button").forEach(btn => {
      btn.addEventListener("click", () => {
        SFX.play("click");
        setQualityPreset(btn.dataset.quality, true);
      });
    });
    syncFxPanel();
  }

  // =====================================================================
  // Content helpers (questions, obstacles, names)
  // =====================================================================
  function hashSeed(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
    return h >>> 0;
  }
  function shuffle(arr, rnd) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
  function buildDeck(seed) {
    const bank = (window.LARI_QUESTIONS || []).map(q => ({
      q: q.q, say: q.say || q.q,
      opts: q.opts.map(o => ({ label: o.label, art: o.art, ok: !!o.ok }))
    }));
    const rnd = E.mulberry32(hashSeed("lari3d:" + seed));
    return shuffle(bank, rnd).map(q => {
      q.opts = shuffle(q.opts, rnd);
      return q;
    });
  }
  function questionFor(lane) {
    if (!game || !game.deck.length) return { q: "", say: "", opts: [] };
    return game.deck[lane.qi % game.deck.length];
  }
  function obstacleIndexFor(lane) {
    const raw = lane.progress + lane.seat * 5 + (game.seed || 0) % 10;
    return ((raw % 10) + 10) % 10;
  }
  function obstacleFor(lane) {
    const idx = obstacleIndexFor(lane);
    const art = window.LARI_ART && LARI_ART.obstacleAt ? LARI_ART.obstacleAt(idx) : null;
    return { idx, name: art ? art.name : L.World.OBSTACLE_NAMES[idx], svg: art ? art.svg : "" };
  }

  let cachedName = null;
  function getPlayerName() {
    if (cachedName) return cachedName;
    try {
      const saved = localStorage.getItem(NAME_KEY);
      if (saved) { cachedName = saved; return cachedName; }
    } catch (e) { /* storage blocked */ }
    const ADJ = ["Swift", "Sunny", "Brave", "Happy", "Speedy", "Lucky", "Bouncy", "Sneaky", "Merry", "Bright"];
    const ANIMAL = ["Fox", "Bunny", "Tiger", "Panda", "Koala", "Otter", "Falcon", "Cheetah", "Dolphin", "Gecko"];
    cachedName = ADJ[Math.floor(Math.random() * ADJ.length)] + " " + ANIMAL[Math.floor(Math.random() * ANIMAL.length)];
    try { localStorage.setItem(NAME_KEY, cachedName); } catch (e) { /* ignore */ }
    return cachedName;
  }

  // =====================================================================
  // Speech, toast, dialogs, screens
  // =====================================================================
  function speak(text) {
    if (!("speechSynthesis" in window)) { toast("Read aloud is not available in this browser."); return; }
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text));
      u.lang = "en-US"; u.rate = 0.82; u.pitch = 1.12;
      speechSynthesis.speak(u);
    } catch (e) { /* ignore */ }
  }
  let toastTimer = null;
  function toast(msg, ms = 2600) {
    const t = $("toast");
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, ms);
  }
  function showDialog(title, html, buttons, dismissible = true) {
    $("dialog-title").textContent = title;
    $("dialog-body").innerHTML = html;
    const wrap = $("dialog-actions");
    wrap.replaceChildren(...buttons.map(({ label, fn, cls }) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "btn " + (cls || "ghost"); b.textContent = label;
      b.addEventListener("click", () => { SFX.play("click"); fn(); });
      return b;
    }));
    $("overlay-dialog").dataset.dismissible = dismissible ? "1" : "0";
    $("overlay-dialog").hidden = false;
  }
  function closeDialog() { $("overlay-dialog").hidden = true; }
  function showHowTo() {
    showDialog("How to Play", `
      <div class="how-grid">
        <div class="how-step"><span class="how-ico">👀</span><div><b>1. See the obstacle</b><span class="how-txt">Every runner has an obstacle ahead with a short question in their lane.</span></div></div>
        <div class="how-step"><span class="how-ico">👆</span><div><b>2. Tap the right answer</b><span class="how-txt">Pick the picture or word. Right answers leap ahead, wrong ones tumble. Tap 🔊 to hear the question.</span></div></div>
        <div class="how-step"><span class="how-ico">🏁</span><div><b>3. Run to win</b><span class="how-txt">Each right answer is +1. First to 10 crosses the sunset finish arch!</span></div></div>
      </div>
      <p class="how-note">2 Players, 1 Screen: Player 1 uses keys 1 2 3 · Player 2 uses keys 7 8 9. On a portrait screen the board splits top/bottom with Player 2 flipped to face you.</p>
      <p class="how-note">FX button: tweak bloom, motion blur, planar reflection, fog, color grade and baked lighting, or switch quality presets. Track chunks are built ahead and freed behind you.</p>
    `, [{ label: "Got it!", cls: "primary", fn: closeDialog }]);
  }

  const SCREENS = ["menu", "lobby", "game"];
  function showScreen(name) {
    currentScreen = name;
    SCREENS.forEach(s => { $("screen-" + s).hidden = s !== name; });
    $("btn-menu").hidden = name === "menu";
  }
  function hideMatchOverlay() { const m = $("overlay-match"); if (m) m.hidden = true; }
  function hideCountdown() {
    const box = $("countdown");
    if (box) box.hidden = true;
    clearTimeout(countdownTimer);
  }
  function closeResult() {
    $("overlay-result").hidden = true;
    $("result-burst").replaceChildren();
    try { if ("speechSynthesis" in window) speechSynthesis.cancel(); } catch (e) { /* ignore */ }
  }
  function releaseResultState() {
    try { if ("speechSynthesis" in window) speechSynthesis.cancel(); } catch (e) { /* ignore */ }
  }
  function showMenu() {
    cleanupLobbyScreen();
    closeDialog();
    closeResult();
    hideMatchOverlay();
    hideCountdown();
    if (net) leaveOnline();
    if (game) game = null;
    showScreen("menu");
    $("btn-menu").hidden = true;
    const sb = $("self-banner");
    if (sb) sb.textContent = "Get ready…";
    updateSceneMode();
  }

  // =====================================================================
  // Lane + quiz UI
  // =====================================================================
  function makeLane({ seat, label, sub, color, kind, interactive, progress = 0, wrong = 0 }) {
    return { seat, label, sub, color, kind, interactive, progress, wrong, qi: 0, busy: false, finished: false };
  }
  function quizMount(laneIdx) {
    if (!game) return null;
    if (game.mode === "online") return $("online-quiz");
    return $("quiz-" + laneIdx);
  }
  function feedbackEl(laneIdx) {
    if (!game) return null;
    return game.mode === "online" ? $("feedback-online") : $("feedback-" + laneIdx);
  }
  function localLaneHTML(lane, i) {
    const keys = i === 0 ? "1 2 3" : "7 8 9";
    return `
      <div class="lane-ui" id="lane-ui-${i}">
        <div class="lane-top">
          <div class="lane-head">
            <span class="avatar ${lane.kind}" aria-hidden="true">${lane.kind === "bunny" ? "🐰" : "🦊"}</span>
            <span class="lane-name"><b>${esc(lane.label)}</b><small>${esc(lane.sub)}</small></span>
            <span class="rank" id="rank-${i}" data-rank="">1st</span>
            <span class="frac" id="frac-${i}">0/${GOAL}</span>
          </div>
          <div class="pbar ${lane.color}" id="pbar-${i}" role="progressbar" aria-label="${esc(lane.label)} progress" aria-valuemin="0" aria-valuemax="${GOAL}" aria-valuenow="0"><div class="pfill" id="pfill-${i}"></div></div>
        </div>
        <div class="feedback" id="feedback-${i}" role="status"></div>
        <div class="quiz-card" id="quiz-${i}"></div>
      </div>`;
  }
  function renderArena() {
    if (!game) return;
    const raceUi = $("race-ui");
    if (game.mode === "local") {
      raceUi.className = "race-ui mode-local";
      $("local-grid").innerHTML = localLaneHTML(game.lanes[0], 0) + localLaneHTML(game.lanes[1], 1);
      $("local-grid").hidden = false;
      $("online-opp").hidden = true;
      $("online-self").hidden = true;
      localLayoutNarrow = null;
      applyLocalLayout(window.innerWidth);
      renderQuestion(0);
      renderQuestion(1);
    } else {
      raceUi.className = "race-ui mode-online";
      $("local-grid").hidden = true;
      $("local-grid").replaceChildren();
      $("online-opp").hidden = false;
      $("online-self").hidden = false;
      const selfLane = game.lanes[0], oppLane = game.lanes[1];
      $("self-name").textContent = selfLane.sub || "You";
      $("opp-name").textContent = oppLane.sub || "Opponent";
      $("feedback-online").className = "feedback";
      renderQuestion(0);
    }
    updateHud();
  }
  function renderQuestion(laneIdx) {
    if (!game) return;
    const lane = game.lanes[laneIdx];
    if (!lane || !lane.interactive) return;
    const mount = quizMount(laneIdx);
    if (!mount) return;
    const q = questionFor(lane);
    const obs = obstacleFor(lane);
    const locked = !game.playing || lane.busy || !!game.over || (game.mode === "online" && game.winner !== null);
    const keys = game.mode === "local" && laneIdx === 1 ? ["7", "8", "9"] : ["1", "2", "3"];
    mount.innerHTML = `
      <div class="obs-row">
        <span class="obs-ico" aria-hidden="true">${obs.svg}</span>
        <span class="obs-txt"><small>Obstacle ${Math.min(GOAL, lane.progress + 1)} of ${GOAL}</small><b>${esc(obs.name)}!</b></span>
        <span class="obs-tag">Jump it!</span>
      </div>
      <div class="q-line">
        <p class="question">${esc(q.q)}</p>
        <button class="speak-btn" type="button" aria-label="Read the question aloud" title="Read aloud">🔊</button>
      </div>
      <div class="opts n${Math.min(3, q.opts.length)}">
        ${q.opts.map((o, k) => `
          <button class="opt" type="button" data-k="${k}" aria-label="${esc(o.label)}" ${locked ? "disabled" : ""}>
            <span class="opt-art">${o.art}</span>
            <span class="opt-label">${esc(o.label)}</span>
            <kbd>${keys[k] || k + 1}</kbd>
          </button>`).join("")}
      </div>`;
    mount.querySelectorAll(".opt").forEach(btn => {
      btn.addEventListener("click", () => {
        const k = +btn.dataset.k;
        if (!game) return;
        if (game.mode === "local") handleLocalAnswer(laneIdx, k);
        else if (game.mode === "online") handleOnlineAnswer(k);
      });
    });
    const sp = mount.querySelector(".speak-btn");
    if (sp) sp.addEventListener("click", () => speakQuestion(laneIdx));
    const ico = mount.querySelector(".obs-ico");
    if (ico) {
      ico.classList.add("pop");
      setTimeout(() => { try { ico.classList.remove("pop"); } catch (e) { /* ignore */ } }, 430);
    }
  }
  function speakQuestion(laneIdx) {
    if (!game) return;
    const lane = game.lanes[laneIdx];
    if (!lane) return;
    const q = questionFor(lane);
    SFX.play("click");
    speak(q.say || q.q);
  }
  function setRankEl(el, rank) {
    if (!el) return;
    const next = rank.t + "|" + rank.c;
    const prev = el.dataset.rank || "";
    el.dataset.rank = next;
    el.textContent = rank.t;
    el.className = "rank " + rank.c;
    if (prev && prev !== next) { void el.offsetWidth; el.classList.add("bump"); }
  }
  function computeRanks(a, b) {
    if (a.progress === b.progress) return [{ t: "1st", c: "tied" }, { t: "1st", c: "tied" }];
    if (a.progress > b.progress) return [{ t: "1st", c: "" }, { t: "2nd", c: "second" }];
    return [{ t: "2nd", c: "second" }, { t: "1st", c: "" }];
  }
  function paintLaneProgress(ids, lane, rank) {
    const frac = $(ids.frac), fill = $(ids.fill), bar = $(ids.bar), rankEl = $(ids.rank);
    if (frac) frac.textContent = Math.min(GOAL, lane.progress) + "/" + GOAL;
    if (fill) fill.style.width = clamp(lane.progress / GOAL, 0, 1) * 100 + "%";
    if (bar) bar.setAttribute("aria-valuenow", Math.min(GOAL, lane.progress));
    setRankEl(rankEl, rank);
  }
  function updateHud() {
    if (!game) return;
    const a = game.lanes[0], b = game.lanes[1];
    const ranks = computeRanks(a, b);
    if (game.mode === "local") {
      [0, 1].forEach(i => {
        const lane = game.lanes[i];
        paintLaneProgress({ frac: "frac-" + i, fill: "pfill-" + i, bar: "pbar-" + i, rank: "rank-" + i }, lane, ranks[i]);
      });
      return;
    }
    // online: lane 0 = self (blue bunny), lane 1 = opponent (coral fox)
    paintLaneProgress({ frac: "self-frac", fill: "self-pfill", bar: "self-pbar", rank: "self-rank" }, a, ranks[0]);
    paintLaneProgress({ frac: "opp-frac", fill: "opp-pfill", bar: "opp-pbar", rank: "opp-rank" }, b, ranks[1]);
    if ($("self-name")) $("self-name").textContent = a.sub || "You";
    if ($("opp-name")) $("opp-name").textContent = b.sub || "Opponent";
    const banner = $("self-banner");
    if (banner) {
      if (game.over) banner.textContent = game.winnerLane === 0 ? "You won! 🏆" : "Opponent won!";
      else if (!game.playing) banner.textContent = "Get ready…";
      else if (a.progress === b.progress) banner.textContent = "Neck and neck — go go go!";
      else if (a.progress > b.progress) banner.textContent = "You are 1st — keep going!";
      else banner.textContent = "You are 2nd — catch up!";
    }
  }
  function lockAllOptions() {
    if (!game) return;
    const mounts = game.mode === "online" ? [$("online-quiz")] : [$("quiz-0"), $("quiz-1")];
    mounts.forEach(m => { if (m) m.querySelectorAll(".opt").forEach(b => { b.disabled = true; }); });
  }
  function enableAllOptions() {
    if (!game || !game.playing) return;
    const list = game.mode === "online" ? [0] : [0, 1];
    list.forEach(i => {
      const lane = game.lanes[i];
      if (!lane || !lane.interactive || lane.busy || lane.finished) return;
      const mount = quizMount(i);
      if (mount) mount.querySelectorAll(".opt").forEach(b => { b.disabled = false; });
    });
  }
  function showAnswerFeedback(laneIdx, k, ok) {
    if (!game) return;
    const lane = game.lanes[laneIdx];
    const mount = quizMount(laneIdx);
    if (mount) {
      const buttons = Array.from(mount.querySelectorAll(".opt"));
      const chosen = buttons.find(b => +b.dataset.k === k);
      const q = questionFor(lane);
      const rightK = q.opts.findIndex(o => o.ok);
      const right = buttons.find(b => +b.dataset.k === rightK);
      buttons.forEach(b => { b.disabled = true; });
      buttons.forEach(b => { if (b !== chosen && b !== right) b.classList.add("dim"); });
      if (ok) { if (chosen) chosen.classList.add("right"); }
      else {
        if (chosen) chosen.classList.add("wrong");
        if (right) right.classList.add("reveal");
      }
      mount.classList.remove("flash-ok", "flash-bad");
      void mount.offsetWidth;
      mount.classList.add(ok ? "flash-ok" : "flash-bad");
    }
    const fb = feedbackEl(laneIdx);
    if (fb) {
      fb.textContent = ok ? "✓ Great! +1" : "✗ Oops!";
      fb.className = "feedback" + (ok ? "" : " bad");
      void fb.offsetWidth;
      fb.classList.add("show");
    }
    const ico = mount ? mount.querySelector(".obs-ico") : null;
    if (ico) {
      ico.classList.remove("pop", "cleared", "shake");
      void ico.offsetWidth;
      ico.classList.add(ok ? "cleared" : "shake");
    }
    SFX.play(ok ? "combo" : "nope");
  }

  // ---------------- obstacles in the 3D world ----------------
  function obstacleWorldLane(laneIdx) {
    if (!game) return laneIdx;
    if (game.mode === "local") return laneIdx;
    return game.lanes[laneIdx] && game.lanes[laneIdx].interactive ? 0 : 1;
  }
  function syncObstacle(laneIdx) {
    if (!game || !world) return;
    const lane = game.lanes[laneIdx];
    if (!lane) return;
    const wl = obstacleWorldLane(laneIdx);
    const idx = obstacleIndexFor(lane);
    const z = lane.progress * STEP + 5;
    const cur = world.obstacles[wl];
    if (!cur || cur.type !== idx || Math.abs(cur.z - z) > 0.02) world.setObstacle(wl, idx, z);
  }

  // ---------------- countdown ----------------
  let countdownTimer = null;
  function showCountdown(text, extraClass = "") {
    const box = $("countdown"), span = $("count-text");
    span.textContent = text;
    span.className = extraClass || "";
    box.hidden = false;
    span.style.animation = "none";
    void span.offsetWidth;
    span.style.animation = "";
  }

  // =====================================================================
  // Local 2-player mode
  // =====================================================================
  let localCountdownToken = 0;
  function startLocalGame() {
    cleanupLobbyScreen();
    leaveOnline(false);
    closeDialog(); closeResult(); hideMatchOverlay(); hideCountdown();
    const token = ++localCountdownToken;
    const seed = Math.floor(Math.random() * 2147483646) + 1;
    game = {
      mode: "local", id: ++gameSerial, seed, deck: buildDeck(seed),
      lanes: [
        makeLane({ seat: 0, label: "Player 1", sub: "Keys 1 2 3", color: "blue", kind: "bunny", interactive: true }),
        makeLane({ seat: 1, label: "Player 2", sub: "Keys 7 8 9", color: "coral", kind: "fox", interactive: true })
      ],
      playing: false, over: false, winner: null, winnerLane: -1, countdownToken: token
    };
    world.resetRace(seed);
    world.setProgress(0, 0, { snap: true });
    world.setProgress(1, 0, { snap: true });
    syncObstacle(0); syncObstacle(1);
    showScreen("game");
    resetViewHistory();
    updateSceneMode();
    renderArena();
    runLocalCountdown(token);
  }
  async function runLocalCountdown(token) {
    const steps = [["3", ""], ["2", ""], ["1", ""], ["GO!", "go"]];
    for (let s = 0; s < steps.length; s++) {
      if (!game || game.mode !== "local" || game.countdownToken !== token) return;
      showCountdown(steps[s][0], steps[s][1]);
      SFX.play(steps[s][0] === "GO!" ? "go" : "click");
      await sleep(steps[s][0] === "GO!" ? 620 : 700);
    }
    if (!game || game.mode !== "local" || game.countdownToken !== token) return;
    hideCountdown();
    game.playing = true;
    world.runActive = true;
    enableAllOptions();
    updateHud();
  }
  function handleLocalAnswer(i, k) {
    if (!game || game.mode !== "local" || !game.playing || game.over || game.winner !== null) return;
    const lane = game.lanes[i];
    if (!lane || !lane.interactive || lane.busy || lane.finished) return;
    const q = questionFor(lane);
    const opt = q.opts[k];
    if (!opt) return;
    const ok = !!opt.ok;
    const myGame = game;
    lane.busy = true;

    if (ok) {
      lane.progress++;
      world.clearObstacle(i, true);
      world.setProgress(i, lane.progress, { jump: true });
      world.burstSparkles(i, 16, i === 0 ? [0.55, 1.35, 2.4] : [2.4, 1.45, 0.4]);
      if (lane.progress >= GOAL) {
        lane.progress = GOAL;
        lane.finished = true; lane.busy = false;
        game.winner = i; game.winnerLane = i; game.playing = false; game.over = true;
        world.runActive = false;
        world.celebrate(i);
        world.burstConfetti(i, 100);
        showAnswerFeedback(i, k, true);
        lockAllOptions();
        updateHud();
        setTimeout(() => {
          if (game === myGame && game.mode === "local" && game.winnerLane === i) showResult(i);
        }, 1050);
        return;
      }
    } else {
      lane.wrong++;
      world.clearObstacle(i, false);
      world.triggerStumble(i);
      world.burstSplash(i, 8);
    }

    showAnswerFeedback(i, k, ok);
    updateHud();
    const delay = ok ? 620 : 900;
    setTimeout(() => {
      if (game !== myGame || game.mode !== "local" || myGame.winner !== null) return;
      lane.qi++;
      lane.busy = false;
      renderQuestion(i);
      syncObstacle(i);
      updateHud();
    }, delay);
  }

  // =====================================================================
  // Result overlay
  // =====================================================================
  function launchConfetti(count = 28) {
    const burst = $("result-burst");
    burst.replaceChildren();
    const colors = ["#ff6b4a", "#ffc93c", "#2f8bfd", "#25b586", "#7c5cff", "#ff8fb1"];
    for (let i = 0; i < count; i++) {
      const bit = document.createElement("i");
      const angle = Math.random() * Math.PI * 2;
      const dist = 80 + Math.random() * 260;
      bit.style.background = colors[i % colors.length];
      bit.style.left = (40 + Math.random() * 20) + "%";
      bit.style.top = (28 + Math.random() * 12) + "%";
      bit.style.setProperty("--dx", Math.cos(angle) * dist + "px");
      bit.style.setProperty("--dy", (Math.sin(angle) * dist + 130) + "px");
      bit.style.setProperty("--rot", Math.round(Math.random() * 360 - 180) + "deg");
      bit.style.animationDelay = (Math.random() * 0.25) + "s";
      bit.style.width = (6 + Math.random() * 5) + "px";
      bit.style.height = (11 + Math.random() * 8) + "px";
      burst.append(bit);
    }
  }
  function resultRowHTML(lane, isWinner) {
    const pct = clamp(lane.progress / GOAL, 0, 1) * 100;
    return `
      <div class="res-row ${lane.kind === "fox" ? "fox" : "bunny"} ${isWinner ? "winner" : ""}">
        <span class="avatar ${lane.kind}" aria-hidden="true">${lane.kind === "bunny" ? "🐰" : "🦊"}</span>
        <div class="res-main">
          <div class="res-name">${esc(lane.label)}${lane.sub ? ` <small>${esc(lane.sub)}</small>` : ""}</div>
          <div class="res-bar"><i style="width:${pct}%"></i></div>
        </div>
        <div class="res-score">${Math.min(GOAL, lane.progress)}/${GOAL}<span class="res-rank">${isWinner ? "1st place" : "2nd place"}</span></div>
      </div>`;
  }
  function showResult(winnerLane) {
    if (!game) return;
    const isLocal = game.mode === "local";
    // standardised lanes: local 0=P1 1=P2; online 0=self 1=opponent
    const iWon = isLocal ? true : winnerLane === 0;
    const winnerLaneData = game.lanes[winnerLane];
    $("result-title").textContent = isLocal
      ? `${winnerLaneData.label} wins!`
      : (iWon ? "You win!" : "Opponent wins!");
    $("result-sub").textContent = isLocal
      ? "First to the finish line — great running!"
      : (iWon ? "You crossed the finish line first!" : "So close! Try another race?");
    const trophy = $("result-trophy");
    trophy.textContent = iWon ? "🏆" : "🥈";
    trophy.classList.toggle("sad", !iWon);
    const order = [winnerLane, 1 - winnerLane];
    $("result-rows").innerHTML = order.map((idx, pos) => resultRowHTML(game.lanes[idx], pos === 0)).join("");

    const actions = $("result-actions");
    actions.replaceChildren();
    const addBtn = (label, cls, fn) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "btn " + cls; b.textContent = label;
      b.addEventListener("click", () => { SFX.play("click"); fn(); });
      actions.append(b);
    };
    if (isLocal) {
      addBtn("Race Again", "primary", () => { closeResult(); startLocalGame(); });
      addBtn("Menu", "ghost", () => { closeResult(); game = null; updateSceneMode(); showMenu(); });
    } else {
      addBtn("Play Again", "primary", () => { closeResult(); leaveOnline(); quickMatch("menu"); });
      addBtn("Menu", "ghost", () => { closeResult(); leaveOnline(); showMenu(); });
    }
    if (iWon) launchConfetti(30); else $("result-burst").replaceChildren();
    $("overlay-result").hidden = false;
    SFX.play(iWon ? "win" : "lose");
  }

  // =====================================================================
  // Menu wiring, dialogs, keyboard
  // =====================================================================
  function openExitConfirm() {
    if (currentScreen === "lobby") { showMenu(); return; }
    if (!game || game.over) { leaveCurrentAndShowMenu(); return; }
    showDialog("Leave the race?", "<p>Your progress in this race will be lost.</p>", [
      { label: "Keep Racing", cls: "primary", fn: closeDialog },
      { label: "Leave", cls: "ghost", fn: () => { closeDialog(); leaveCurrentAndShowMenu(); } }
    ]);
  }
  function leaveCurrentAndShowMenu() {
    hideCountdown();
    hideMatchOverlay();
    closeResult();
    if (game && game.mode === "online") leaveOnline();
    if (matchOp) { matchOp.cancelled = true; matchOp = null; }
    game = null;
    releaseResultState();
    showMenu();
  }
  function bindUi() {
    $("btn-how").addEventListener("click", () => { SFX.play("click"); showHowTo(); });
    $("overlay-dialog").addEventListener("click", e => {
      if (e.target === $("overlay-dialog") && $("overlay-dialog").dataset.dismissible !== "0") closeDialog();
    });
    $("btn-menu").addEventListener("click", () => { SFX.play("click"); openExitConfirm(); });
    $("btn-local").addEventListener("click", () => { SFX.play("whoosh"); startLocalGame(); });
    $("btn-quick").addEventListener("click", () => { SFX.play("whoosh"); quickMatch("menu"); });
    $("btn-lobby").addEventListener("click", () => { SFX.play("click"); openLobby(); });
    $("btn-lobby-back").addEventListener("click", () => { SFX.play("click"); showMenu(); });
    $("btn-open-room").addEventListener("click", () => { SFX.play("click"); quickMatch("lobby", true); });
    $("btn-empty-open").addEventListener("click", () => { SFX.play("click"); quickMatch("lobby", true); });
    $("btn-empty-quick").addEventListener("click", () => { SFX.play("click"); quickMatch("lobby"); });
    $("btn-lobby-refresh").addEventListener("click", () => { SFX.play("click"); refreshLobbyOnce(); });
    $("match-cancel").addEventListener("click", () => { SFX.play("click"); cancelMatchmaking(); });
    bindFxPanel();
    SFX.bindButton($("btn-sound"));

    window.addEventListener("keydown", e => {
      if (e.repeat || !game || !game.playing || game.over) return;
      if (!$("overlay-dialog").hidden || !$("overlay-result").hidden || !$("overlay-match").hidden) return;
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (game.mode === "local") {
        const p1 = "123".indexOf(e.key), p2 = "789".indexOf(e.key);
        if (p1 >= 0) { e.preventDefault(); handleLocalAnswer(0, p1); }
        else if (p2 >= 0) { e.preventDefault(); handleLocalAnswer(1, p2); }
      } else if (game.mode === "online") {
        const k = "123".indexOf(e.key);
        if (k >= 0) { e.preventDefault(); handleOnlineAnswer(k); }
      }
    });
    document.addEventListener("visibilitychange", () => { lastNow = performance.now(); });
  }

  // =====================================================================
  // Online multiplayer (Firebase Realtime Database)
  // Rooms: lari3dRooms/<4-char CODE>. Public open-room index: lari3dRooms/LOBB/rooms/<CODE>.
  // =====================================================================
  let db = null;
  let serverOffset = 0;
  let net = null;
  let matchOp = null;
  let searchSerial = 0;
  let lobbyLiveOff = null;
  let lobbyEntries = {};
  let oppFlashTimer = null;

  function dbInit() {
    if (db) return db;
    if (typeof firebase === "undefined") {
      throw new Error("Online play could not load. Check your internet and reload the page.");
    }
    try {
      if (!firebase.apps || !firebase.apps.length) {
        firebase.initializeApp({ databaseURL: ONLINE_URL });
      }
      db = firebase.database();
      db.ref(".info/serverTimeOffset").on("value", s => { serverOffset = s.val() || 0; });
    } catch (e) {
      throw new Error("Could not connect to online play. Please try again.");
    }
    return db;
  }
  function serverNow() { return Date.now() + serverOffset; }
  function makeCode() {
    let c = "";
    for (let i = 0; i < 4; i++) c += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    return c;
  }

  function showMatchOverlay(title, text) {
    $("match-title").textContent = title;
    $("match-text").textContent = text;
    $("match-spinner").hidden = false;
    $("match-cancel").hidden = false;
    $("overlay-match").hidden = false;
  }

  function validLobbyEntries(raw) {
    const now = serverNow();
    return Object.entries(raw || {})
      .filter(([code, e]) => e && /^[A-Z0-9]{4}$/.test(code) && !RESERVED_CODES.has(code))
      .map(([code, e]) => ({ code, hostName: e.hostName || "Runner", createdAt: Number(e.createdAt) || 0 }))
      .filter(e => !e.createdAt || now - e.createdAt < 20 * 60 * 1000)
      .sort((a, b) => (a.createdAt - b.createdAt) || a.code.localeCompare(b.code));
  }
  function ageLabel(ts) {
    if (!ts) return "just now";
    const s = Math.max(0, Math.floor((serverNow() - ts) / 1000));
    if (s < 10) return "just now";
    if (s < 60) return s + "s ago";
    return Math.floor(s / 60) + "m ago";
  }

  // ---------------- Search Lobby screen ----------------
  function cleanupLobbyScreen() {
    if (lobbyLiveOff) {
      try { lobbyLiveOff(); } catch (e) { /* ignore */ }
      lobbyLiveOff = null;
    }
  }
  function showLobbyError(msg) {
    const list = $("lobby-list");
    list.replaceChildren();
    const div = document.createElement("div");
    div.className = "lobby-error";
    div.textContent = msg;
    list.append(div);
    $("lobby-empty").hidden = true;
    $("lobby-status").textContent = "Connection problem";
  }
  function openLobby() {
    if (matchOp) { matchOp.cancelled = true; matchOp = null; }
    leaveOnline();
    if (game && game.mode === "online") game = null;
    cleanupLobbyScreen();
    closeDialog(); closeResult(); hideMatchOverlay(); hideCountdown();
    showScreen("lobby");
    $("lobby-list").replaceChildren();
    $("lobby-empty").hidden = true;
    $("lobby-status").textContent = "Looking for races…";
    try {
      dbInit();
    } catch (e) {
      showLobbyError(e.message || "Online play is unavailable right now.");
      return;
    }
    const ref = db.ref(LOBBY_PATH);
    const handler = snap => {
      lobbyEntries = snap.val() || {};
      renderLobby();
    };
    ref.on("value", handler, () => {
      showLobbyError("Could not read the lobby. Check your internet and try Refresh.");
    });
    lobbyLiveOff = () => ref.off("value", handler);
  }
  function renderLobby() {
    if (currentScreen !== "lobby") return;
    if (!$("overlay-match").hidden) return;
    const list = $("lobby-list");
    const entries = validLobbyEntries(lobbyEntries);
    list.replaceChildren();
    if (!entries.length) {
      $("lobby-empty").hidden = false;
      $("lobby-status").textContent = "No open races right now — open a room or try Quick Game!";
      return;
    }
    $("lobby-empty").hidden = true;
    $("lobby-status").textContent = entries.length + " open race" + (entries.length === 1 ? "" : "s") + " · updates live";
    entries.forEach(entry => {
      const card = document.createElement("article");
      card.className = "room-card";
      const av = document.createElement("span");
      av.className = "room-avatar";
      av.setAttribute("aria-hidden", "true");
      av.textContent = (entry.code.charCodeAt(0) % 2) ? "🐰" : "🦊";
      const info = document.createElement("div");
      info.className = "room-info";
      const name = document.createElement("b");
      name.textContent = entry.hostName;
      const meta = document.createElement("small");
      meta.textContent = "3D race · waiting for a runner · " + ageLabel(entry.createdAt);
      info.append(name, meta);
      const btn = document.createElement("button");
      btn.type = "button"; btn.className = "btn blue small"; btn.textContent = "Join";
      btn.addEventListener("click", () => { SFX.play("whoosh"); joinFromLobby(entry.code); });
      card.append(av, info, btn);
      list.append(card);
    });
  }
  async function refreshLobbyOnce() {
    try {
      dbInit();
      const snap = await db.ref(LOBBY_PATH).once("value");
      lobbyEntries = snap.val() || {};
      renderLobby();
      toast("Lobby refreshed");
    } catch (e) {
      toast("Could not refresh the lobby. Check your internet.");
    }
  }

  // ---------------- room create / claim ----------------
  async function createPublicRoom() {
    dbInit();
    for (let attempt = 0; attempt < 12; attempt++) {
      let code = makeCode();
      while (RESERVED_CODES.has(code)) code = makeCode();
      const ref = db.ref(ROOT + "/" + code);
      const seed = Math.floor(Math.random() * 2147483646) + 1;
      const res = await ref.transaction(cur => {
        if (cur !== null) return undefined;
        return {
          created: firebase.database.ServerValue.TIMESTAMP,
          seed,
          status: "waiting",
          winner: null,
          p1: { name: getPlayerName(), here: true, progress: 0, wrong: 0, finished: 0 }
        };
      });
      if (res.committed) {
        const lobbyRef = db.ref(LOBBY_PATH + "/" + code);
        await lobbyRef.set({ hostName: getPlayerName(), createdAt: firebase.database.ServerValue.TIMESTAMP });
        try { lobbyRef.onDisconnect().remove(); } catch (e) { /* ignore */ }
        return { code, ref, lobbyRef, seed };
      }
    }
    throw new Error("Could not open a room right now. Please try again.");
  }
  async function claimRoom(code) {
    dbInit();
    const ref = db.ref(ROOT + "/" + code);
    // Prime the transaction cache with a temporary value listener (see 2D LARI.md).
    let off = null;
    let sawValue = false;
    await new Promise(resolve => {
      let done = false;
      const finish = () => { if (done) return; done = true; resolve(); };
      const timer = setTimeout(finish, 3000);
      off = ref.on("value", snap => {
        if (!snap.exists() && !sawValue) {
          sawValue = true;
          return;
        }
        clearTimeout(timer);
        finish();
      }, () => { clearTimeout(timer); finish(); });
    });
    let res;
    try {
      res = await ref.transaction(cur => {
        if (!cur || cur.status !== "waiting" || !cur.p1 || cur.p1.here === false) return undefined;
        const hasLiveGuest = cur.p2 && cur.p2.here !== false;
        if (hasLiveGuest) return undefined;
        return Object.assign({}, cur, {
          status: "matched",
          winner: null,
          p2: { name: getPlayerName(), here: true, progress: 0, wrong: 0, finished: 0 }
        });
      });
    } finally {
      try { if (off) off(); } catch (e) { /* ignore */ }
    }
    if (!res.committed) return false;
    db.ref(LOBBY_PATH + "/" + code).remove().catch(() => {});
    return true;
  }
  function releaseClaim(code) {
    if (!db) return;
    try {
      db.ref(ROOT + "/" + code + "/p2").remove().catch(() => {});
      db.ref(LOBBY_PATH + "/" + code).remove().catch(() => {});
    } catch (e) { /* ignore */ }
  }

  // ---------------- Quick Game / lobby room creation ----------------
  async function quickMatch(origin = "menu", hostOnly = false) {
    cleanupLobbyScreen();
    if (matchOp) { matchOp.cancelled = true; matchOp = null; }
    leaveOnline();
    if (game && game.mode === "online") game = null;
    closeDialog(); closeResult(); hideCountdown(); hideMatchOverlay();
    const op = { token: ++searchSerial, origin, cancelled: false, role: "searching" };
    matchOp = op;
    if (hostOnly) showMatchOverlay("Opening a room…", "Putting your 3D race in the lobby so others can find you.");
    else showMatchOverlay("Looking for a runner…", "Searching the lobby for someone ready to race.");
    try {
      dbInit();
      if (!hostOnly) {
        const snap = await db.ref(LOBBY_PATH).once("value");
        if (op.cancelled || matchOp !== op) return;
        const entries = validLobbyEntries(snap.val());
        for (const entry of entries) {
          if (op.cancelled || matchOp !== op) return;
          const joined = await claimRoom(entry.code);
          if (op.cancelled || matchOp !== op) {
            if (joined) releaseClaim(entry.code);
            return;
          }
          if (joined) {
            matchOp = null;
            enterOnlineRoom({ code: entry.code, seat: 1, autoSwitch: false, origin });
            return;
          }
        }
      }
      if (op.cancelled || matchOp !== op) return;
      const created = await createPublicRoom();
      if (op.cancelled || matchOp !== op) {
        try {
          db.ref(LOBBY_PATH + "/" + created.code).remove();
          created.lobbyRef.onDisconnect().cancel();
          db.ref(ROOT + "/" + created.code).remove();
        } catch (e) { /* ignore */ }
        return;
      }
      op.role = "hosting";
      matchOp = null;
      enterOnlineRoom({ code: created.code, seat: 0, autoSwitch: !hostOnly, origin });
    } catch (e) {
      if (op.cancelled || matchOp !== op) return;
      matchOp = null;
      hideMatchOverlay();
      const msg = (e && e.message) ? e.message : "Could not connect. Check your internet and try again.";
      showDialog("Can't go online", `<p>${esc(msg)}</p>`, [{
        label: "OK", cls: "primary", fn: () => {
          closeDialog();
          if (origin === "lobby") openLobby(); else showMenu();
        }
      }], false);
    }
  }
  async function joinFromLobby(code) {
    if (matchOp) { matchOp.cancelled = true; matchOp = null; }
    leaveOnline();
    cleanupLobbyScreen();
    closeDialog(); closeResult(); hideCountdown();
    const op = { token: ++searchSerial, origin: "lobby", cancelled: false, role: "searching" };
    matchOp = op;
    showMatchOverlay("Joining race…", "Getting your lane ready.");
    try {
      dbInit();
      const joined = await claimRoom(code);
      if (op.cancelled || matchOp !== op) {
        if (joined) releaseClaim(code);
        return;
      }
      if (!joined) {
        matchOp = null;
        hideMatchOverlay();
        toast("That race is no longer open. Try another one!");
        openLobby();
        return;
      }
      matchOp = null;
      enterOnlineRoom({ code, seat: 1, autoSwitch: false, origin: "lobby" });
    } catch (e) {
      if (op.cancelled || matchOp !== op) return;
      matchOp = null;
      hideMatchOverlay();
      showDialog("Could not join", `<p>${esc(e && e.message ? e.message : "Please check your internet and try again.")}</p>`, [{
        label: "Back to Lobby", cls: "primary", fn: () => { closeDialog(); openLobby(); }
      }], false);
    }
  }

  // ---------------- online room session ----------------
  function enterOnlineRoom({ code, seat, autoSwitch = false, origin = "menu" }) {
    const d = dbInit();
    const ref = d.ref(ROOT + "/" + code);
    const myKey = "p" + (seat + 1);
    const oppKey = seat === 0 ? "p2" : "p1";
    const lobbyRef = d.ref(LOBBY_PATH + "/" + code);
    if (net) leaveOnline(false);
    matchOp = null;
    net = {
      code, seat, role: seat === 0 ? "host" : "guest", ref, lobbyRef, autoSwitch, origin,
      myRef: ref.child(myKey), oppKey, offs: [],
      room: null, gameStarted: false, startRequested: false, resetPending: false,
      switching: false, winnerShown: false, resultShown: false, disconnectedShown: false, leaving: false
    };
    closeResult();
    $("overlay-dialog").hidden = true;
    if (seat === 0) showMatchOverlay("Waiting for a runner…", "Your room is open in the lobby. The race starts as soon as someone joins!");
    else showMatchOverlay("Joining race…", "Your friend's race is starting…");

    const connectedRef = d.ref(".info/connected");
    const connHandler = s => {
      if (!net || net.ref !== ref) return;
      if (s.val() === true) {
        try {
          net.myRef.child("here").onDisconnect().set(false);
          net.myRef.child("here").set(true);
        } catch (e) { /* ignore */ }
      }
    };
    connectedRef.on("value", connHandler);
    net.offs.push(() => connectedRef.off("value", connHandler));
    if (seat === 0) {
      try { lobbyRef.onDisconnect().remove(); } catch (e) { /* ignore */ }
    }

    const roomHandler = snap => {
      if (!net || net.ref !== ref) return;
      handleRoomUpdate(snap.val());
    };
    ref.on("value", roomHandler);
    net.offs.push(() => ref.off("value", roomHandler));

    if (seat === 0 && autoSwitch) {
      const lobbyListRef = d.ref(LOBBY_PATH);
      const listHandler = snap => {
        if (!net || net.role !== "host" || !net.autoSwitch || net.gameStarted || net.switching) return;
        maybeAutoSwitch(snap.val(), ref);
      };
      lobbyListRef.on("value", listHandler);
      net.offs.push(() => lobbyListRef.off("value", listHandler));
    }
  }
  async function maybeAutoSwitch(raw, myRef) {
    if (!net || net.ref !== myRef || net.role !== "host" || net.gameStarted || net.switching) return;
    const entries = validLobbyEntries(raw);
    const ownIdx = entries.findIndex(e => e.code === net.code);
    if (ownIdx <= 0) return;
    const candidates = entries.slice(0, ownIdx);
    if (!candidates.length) return;
    const myNet = net;
    myNet.switching = true;
    for (const cand of candidates) {
      if (!net || net !== myNet || myNet.gameStarted || myNet.switching === "cancel" || myNet.leaving) { myNet.switching = false; return; }
      let ok = false;
      try { ok = await claimRoom(cand.code); } catch (e) { ok = false; }
      if (!net || net !== myNet || myNet.gameStarted || myNet.leaving) {
        if (ok) releaseClaim(cand.code);
        return;
      }
      if (ok) {
        const origin = myNet.origin;
        leaveOnline(false);
        enterOnlineRoom({ code: cand.code, seat: 1, autoSwitch: false, origin });
        return;
      }
    }
    if (net === myNet) myNet.switching = false;
  }
  function resetHostRoomToWaiting() {
    if (!net || net.role !== "host" || net.gameStarted) return;
    const myNet = net;
    myNet.resetPending = true;
    myNet.ref.update({ status: "waiting", p2: null, startAt: null, winner: null }).then(() => {
      if (net !== myNet) return;
      myNet.resetPending = false;
      myNet.startRequested = false;
      if (!db || myNet.gameStarted || myNet.leaving) return;
      const lobbyRef = db.ref(LOBBY_PATH + "/" + myNet.code);
      lobbyRef.set({ hostName: getPlayerName(), createdAt: firebase.database.ServerValue.TIMESTAMP }).catch(() => {});
      try { lobbyRef.onDisconnect().remove(); } catch (e) { /* ignore */ }
      if (!$("overlay-match").hidden) {
        $("match-title").textContent = "Waiting for a runner…";
        $("match-text").textContent = "Your room is open in the lobby. The race starts as soon as someone joins!";
      }
    }).catch(() => { if (net === myNet) myNet.resetPending = false; });
  }
  function guestHostGoneDialog(msg) {
    if (!net || net.disconnectedShown) return;
    net.disconnectedShown = true;
    hideMatchOverlay(); hideCountdown();
    const origin = net.origin || "menu";
    showDialog("Race closed", `<p>${esc(msg)}</p>`, [{
      label: origin === "lobby" ? "Back to Lobby" : "Menu", cls: "primary",
      fn: () => { closeDialog(); leaveOnline(); if (origin === "lobby") openLobby(); else showMenu(); }
    }], false);
  }
  function handleOpponentLeft(msg) {
    if (!net || net.disconnectedShown) return;
    net.disconnectedShown = true;
    net.resultShown = true;
    if (game) {
      game.playing = false;
      game.over = true;
      world.runActive = false;
      lockAllOptions();
      hideCountdown();
      updateHud();
    }
    showDialog("Opponent left", `<p>${esc(msg)}</p>`, [
      { label: "Quick Game", cls: "primary", fn: () => { closeDialog(); leaveOnline(); quickMatch("menu"); } },
      { label: "Menu", cls: "ghost", fn: () => { closeDialog(); leaveOnline(); showMenu(); } }
    ], false);
  }
  function handleRoomUpdate(room) {
    if (!net || net.leaving) return;

    if (room === null || room === undefined) {
      if (net.resultShown || net.disconnectedShown) return;
      if (net.gameStarted) {
        handleOpponentLeft("The race was closed.");
      } else {
        const origin = net.origin || "menu";
        net.disconnectedShown = true;
        hideMatchOverlay(); hideCountdown();
        showDialog("Race closed", "<p>This race is no longer available.</p>", [{
          label: origin === "lobby" ? "Back to Lobby" : "Menu", cls: "primary",
          fn: () => { closeDialog(); leaveOnline(); if (origin === "lobby") openLobby(); else showMenu(); }
        }], false);
      }
      return;
    }

    net.room = room;
    const myKey = "p" + (net.seat + 1);
    const opp = room[net.oppKey];

    if (net.seat === 0 && !net.gameStarted) {
      const guestReady = !!(room.p2 && room.p2.here !== false);
      if (room.status === "matched" && guestReady && !net.startRequested) {
        net.startRequested = true;
        net.ref.update({
          status: "racing",
          startAt: serverNow() + START_DELAY,
          winner: null
        }).catch(() => { if (net) net.startRequested = false; });
        if (db) db.ref(LOBBY_PATH + "/" + net.code).remove().catch(() => {});
      } else if (room.status === "matched" && !guestReady && !net.startRequested && !net.resetPending) {
        resetHostRoomToWaiting();
      } else if (room.status === "racing" && room.startAt && !guestReady && !net.resetPending) {
        net.startRequested = false;
        resetHostRoomToWaiting();
        return;
      }
    }

    if (room.status === "racing" && room.startAt && !net.gameStarted) {
      const oppPresent = net.seat === 0
        ? !!(room.p2 && room.p2.here !== false)
        : !!(room.p1 && room.p1.here !== false);
      if (!oppPresent) {
        if (net.seat === 0) {
          net.startRequested = false;
          if (!net.resetPending) resetHostRoomToWaiting();
        } else {
          guestHostGoneDialog("The host left before the race started.");
        }
        return;
      }
      net.gameStarted = true;
      net.startAt = room.startAt;
      if (db) db.ref(LOBBY_PATH + "/" + net.code).remove().catch(() => {});
      startOnlineGame(room);
      return;
    }

    if (net.gameStarted) {
      if (net.resultShown || net.disconnectedShown) return;
      if (room.winner !== null && room.winner !== undefined) {
        deliverOnlineResult(room.winner);
        return;
      }
      if (game && game.mode === "online" && !game.over) {
        if (!opp || opp.here === false) {
          handleOpponentLeft("Your opponent left the race.");
          return;
        }
        syncOpponentFromRoom(opp);
      }
      return;
    }

    if (net.seat === 1 && !net.gameStarted) {
      if (!room.p1 || room.p1.here === false) {
        guestHostGoneDialog("The host left before the race started.");
        return;
      }
      if (room.status === "matched" && !$("overlay-match").hidden) {
        $("match-title").textContent = "Race is starting…";
        $("match-text").textContent = "Your friend is getting the track ready.";
      }
    }
  }

  function startOnlineGame(room) {
    if (!net) return;
    hideMatchOverlay();
    closeResult(); closeDialog(); hideCountdown();
    const mySeat = net.seat;
    const oppSeat = 1 - mySeat;
    const meData = room["p" + (mySeat + 1)] || {};
    const oppData = room["p" + (oppSeat + 1)] || {};
    const myName = meData.name || getPlayerName();
    const oppName = oppData.name || "Opponent";
    game = {
      mode: "online", id: ++gameSerial, seed: room.seed, deck: buildDeck(room.seed),
      lanes: [
        makeLane({
          seat: mySeat, label: "You", sub: myName, color: "blue", kind: "bunny", interactive: true,
          progress: clamp(Number(meData.progress) || 0, 0, GOAL),
          wrong: Math.max(0, Number(meData.wrong) || 0)
        }),
        makeLane({
          seat: oppSeat, label: "Opponent", sub: oppName, color: "coral", kind: "fox", interactive: false,
          progress: clamp(Number(oppData.progress) || 0, 0, GOAL),
          wrong: Math.max(0, Number(oppData.wrong) || 0)
        })
      ],
      playing: false, over: false, winner: null, winnerLane: -1, startAt: room.startAt
    };
    net.winnerShown = false;
    net.resultShown = false;
    net.disconnectedShown = false;
    // 3D world lanes are standardised: world lane 0 = self bunny, world lane 1 = opponent fox
    world.resetRace(room.seed);
    world.setProgress(0, game.lanes[0].progress, { snap: true });
    world.setProgress(1, game.lanes[1].progress, { snap: true });
    syncObstacle(0); syncObstacle(1);
    showScreen("game");
    resetViewHistory();
    updateSceneMode();
    renderArena();
    updateOppStatus("Opponent is getting ready…");
    startSyncedCountdown(room.startAt, game);
  }
  function startSyncedCountdown(startAt, myGame) {
    if (!game || game !== myGame) return;
    let lastLabel = "";
    const tick = () => {
      if (game !== myGame || myGame.mode !== "online" || !net || myGame.over) return;
      if (myGame.playing) return;
      const remaining = startAt - serverNow();
      if (remaining <= 0) {
        myGame.playing = true;
        world.runActive = true;
        updateOppStatus("Opponent is running…");
        enableAllOptions();
        updateHud();
        if (!myGame.over) {
          showCountdown("GO!", "go");
          SFX.play("go");
          setTimeout(() => { if (game === myGame) hideCountdown(); }, 620);
        }
        return;
      }
      const label = remaining > 2000 ? "3" : remaining > 1000 ? "2" : "1";
      if (label !== lastLabel) {
        lastLabel = label;
        showCountdown(label);
        SFX.play("click");
      }
      setTimeout(tick, 40);
    };
    tick();
  }
  function updateOppStatus(text, withDots) {
    const el = $("opp-status");
    if (el) el.textContent = text;
  }
  function animateOpponent(ok) {
    if (!game) return;
    const card = document.querySelector(".opp-card");
    if (card) {
      card.classList.remove("flash-ok", "flash-bad");
      void card.offsetWidth;
      card.classList.add(ok ? "flash-ok" : "flash-bad");
      clearTimeout(oppFlashTimer);
      oppFlashTimer = setTimeout(() => { try { card.classList.remove("flash-ok", "flash-bad"); } catch (e) { /* ignore */ } }, 620);
    }
    if (ok) updateOppStatus("Opponent jumped ahead!");
    else updateOppStatus("Opponent tripped!", false);
    SFX.play(ok ? "spark" : "click");
  }
  function scheduleOppObstacle(progress) {
    const myGame = game;
    setTimeout(() => {
      if (game !== myGame || !game || game.mode !== "online") return;
      if (game.over || game.lanes[1].progress !== progress) return;
      syncObstacle(1);
    }, 580);
  }
  function syncOpponentFromRoom(opp) {
    if (!game || game.mode !== "online" || !game.lanes || !game.lanes[1] || !opp) return;
    const lane = game.lanes[1];
    const newProgress = clamp(Number(opp.progress) || 0, 0, GOAL);
    const newWrong = Math.max(0, Number(opp.wrong) || 0);
    let changed = false;
    if (newProgress > lane.progress) {
      lane.progress = newProgress;
      world.clearObstacle(1, true);
      world.setProgress(1, newProgress, { jump: true });
      world.burstSparkles(1, 10, [2.4, 1.4, 0.4]);
      animateOpponent(true);
      scheduleOppObstacle(newProgress);
      changed = true;
    } else if (newProgress !== lane.progress) {
      lane.progress = newProgress;
      world.setProgress(1, newProgress, { snap: true });
      changed = true;
    }
    if (newWrong > lane.wrong) {
      lane.wrong = newWrong;
      world.clearObstacle(1, false);
      world.triggerStumble(1);
      world.burstSplash(1, 6);
      animateOpponent(false);
      changed = true;
    }
    if (opp.finished && lane.progress < GOAL) {
      lane.progress = GOAL;
      world.setProgress(1, GOAL, { jump: true });
      changed = true;
    }
    if (changed) updateHud();
  }
  function deliverOnlineResult(winnerSeat) {
    if (!net || net.resultShown || !game || game.mode !== "online") return;
    net.resultShown = true;
    net.winnerShown = true;
    const idx = game.lanes.findIndex(l => l.seat === winnerSeat);
    game.playing = false;
    game.over = true;
    game.winner = winnerSeat;
    game.winnerLane = idx >= 0 ? idx : 0;
    world.runActive = false;
    if (idx >= 0) {
      game.lanes[idx].progress = GOAL;
      game.lanes[idx].finished = true;
      world.clearObstacle(idx, true);
      world.setProgress(idx, GOAL, { jump: true });
      world.celebrate(idx);
      world.burstConfetti(idx, 100);
    }
    lockAllOptions();
    hideCountdown();
    updateHud();
    if (idx === 1) updateOppStatus("Opponent finished!", false);
    else updateOppStatus("Race finished!", false);
    const myNet = net, myGame = game;
    setTimeout(() => {
      if (game === myGame && game.mode === "online" && net === myNet && myNet.resultShown) showResult(game.winnerLane);
    }, 950);
  }
  function pushOnlineProgress() {
    if (!net || !game || game.mode !== "online") return Promise.resolve();
    const lane = game.lanes[0];
    if (!lane) return Promise.resolve();
    return net.ref.child("p" + (net.seat + 1)).update({
      progress: Math.min(GOAL, lane.progress),
      wrong: lane.wrong,
      finished: lane.finished ? 1 : 0
    }).catch(err => {
      console.warn("Lari3D progress update failed:", err);
      toast("Connection problem — progress may not reach your friend.");
    });
  }
  async function claimOnlineWin() {
    if (!net || !game || game.mode !== "online") return;
    const myNet = net;
    const mySeat = myNet.seat;
    try {
      await myNet.ref.child("winner").transaction(cur => (cur === null || cur === undefined) ? mySeat : undefined);
      if (net !== myNet) return;
      const snap = await myNet.ref.child("winner").once("value");
      const w = snap.val();
      if (net !== myNet) return;
      if (w !== null && w !== undefined) deliverOnlineResult(w);
      else toast("Could not finish the race. Check your internet.");
    } catch (e) {
      console.warn("claimOnlineWin failed:", e);
      if (net === myNet) toast("Connection lost — could not record the winner. Check your internet.");
    }
  }
  function handleOnlineAnswer(k) {
    if (!game || game.mode !== "online" || !game.playing || game.over || !net) return;
    const lane = game.lanes[0];
    if (!lane || !lane.interactive || lane.busy || lane.finished) return;
    const q = questionFor(lane);
    const opt = q.opts[k];
    if (!opt) return;
    const ok = !!opt.ok;
    const myGame = game;
    lane.busy = true;
    if (ok) {
      lane.progress++;
      world.clearObstacle(0, true);
      world.setProgress(0, lane.progress, { jump: true });
      world.burstSparkles(0, 16, [0.55, 1.35, 2.4]);
    } else {
      lane.wrong++;
      world.clearObstacle(0, false);
      world.triggerStumble(0);
      world.burstSplash(0, 8);
    }
    const reachedGoal = ok && lane.progress >= GOAL;

    if (reachedGoal) {
      lane.progress = GOAL;
      lane.finished = true;
      lane.busy = false;
      game.playing = false;
      game.over = true;
      world.runActive = false;
      world.celebrate(0);
      world.burstConfetti(0, 100);
      showAnswerFeedback(0, k, true);
      lockAllOptions();
      updateHud();
      pushOnlineProgress().then(() => claimOnlineWin());
      return;
    }

    showAnswerFeedback(0, k, ok);
    updateHud();
    pushOnlineProgress();
    const delay = ok ? 620 : 900;
    setTimeout(() => {
      if (game !== myGame || game.mode !== "online" || !net) return;
      if (game.over || game.winner !== null || net.resultShown || net.disconnectedShown) return;
      lane.qi++;
      lane.busy = false;
      renderQuestion(0);
      syncObstacle(0);
      updateHud();
    }, delay);
  }
  function leaveOnline(clearScreenOverlays = true) {
    const n = net;
    if (n) {
      net = null;
      n.leaving = true;
      try { n.offs.forEach(fn => { try { fn(); } catch (e) { /* ignore */ } }); } catch (e) { /* ignore */ }
      try { if (n.myRef) n.myRef.child("here").onDisconnect().cancel(); } catch (e) { /* ignore */ }
      try {
        if (n.role === "host") {
          if (n.lobbyRef) n.lobbyRef.onDisconnect().cancel();
          if (db) {
            db.ref(LOBBY_PATH + "/" + n.code).remove().catch(() => {});
            n.ref.remove().catch(() => {});
          }
        } else if (db) {
          const hostGone = !n.room || !n.room.p1 || n.room.p1.here === false;
          if (hostGone) n.ref.remove().catch(() => {});
          else n.ref.child("p2").remove().catch(() => {});
          db.ref(LOBBY_PATH + "/" + n.code).remove().catch(() => {});
        }
      } catch (e) { /* ignore */ }
    }
    if (clearScreenOverlays) {
      if (game && game.mode === "online") game = null;
      hideMatchOverlay();
      hideCountdown();
    }
  }
  function cancelMatchmaking() {
    const op = matchOp;
    if (op) { op.cancelled = true; matchOp = null; }
    const origin = op ? op.origin : (net ? net.origin : "menu");
    leaveOnline(false);
    if (game && game.mode === "online") game = null;
    hideMatchOverlay();
    hideCountdown();
    closeResult();
    closeDialog();
    if (origin === "lobby") openLobby(); else showMenu();
  }

  // =====================================================================
  // Boot
  // =====================================================================
  function boot() {
    parseUrlSettings();
    canvas = $("gl");
    try {
      gl = canvas.getContext("webgl2", {
        antialias: false, alpha: false, depth: false, stencil: false,
        powerPreference: "high-performance", preserveDrawingBuffer: false
      });
      if (!gl) throw new Error("WebGL2 is not available on this device.");
      post = new E.PostFX(gl);
      world = new L.World(gl, post);
      ready = true;
      if (new URLSearchParams(location.search).get("debug") === "1") {
        window.__lari3dDebug = {
          get world() { return world; }, get game() { return game; }, get net() { return net; },
          get fx() { return FX; }, get perf() { return perf; }, get post() { return post; }
        };
      }
    } catch (err) {
      ready = false;
      console.error("Lari Lari 3D failed to start:", err);
      $("webgl-fallback").hidden = false;
      const card = document.querySelector(".fallback-card");
      if (card && err && err.message) {
        const p = document.createElement("p");
        p.style.fontSize = "12px"; p.style.opacity = "0.75"; p.style.wordBreak = "break-word";
        p.textContent = "Details: " + err.message;
        card.append(p);
      }
      return;
    }
    bindUi();
    canvas.addEventListener("webglcontextlost", e => {
      e.preventDefault();
      ready = false;
      toast("Graphics context was lost — reload the page to continue.", 8000);
    });
    canvas.addEventListener("webglcontextrestored", () => { location.reload(); });
    showScreen("menu");
    showMenu();
    lastNow = performance.now();
    clock = 0;
    requestAnimationFrame(frame);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
