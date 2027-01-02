// СЛОВО (Slovo) — Russian flashcard dungeon adventure.
// Flow: story -> choose hero -> weapon awakening -> dungeon map -> flip-to-cast battles.
// Controls everywhere: Left/Right change card, Space flips. No "I know / I don't know" buttons.
// Language packs: data.js is the Russian pack; a Chinese pack can replace/duplicate it later.
(function () {
  "use strict";

  const D = window.SLOVO_DATA;
  const ART = window.SLOVO_ART;
  const $ = id => document.getElementById(id);
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const STORE_KEY = "saraapp-slovo-v1";
  const SCREENS = ["story", "hero", "blade", "map", "battle", "study"];
  const canSpeak = typeof window.speechSynthesis !== "undefined" && typeof window.SpeechSynthesisUtterance !== "undefined";
  const URL_DB = "https://saraapp-7afca-default-rtdb.asia-southeast1.firebasedatabase.app";
  const LEADER_ROOT = "slovoRooms/RANK/players";

  let currentScreen = "map";
  let storyIndex = 0;
  let heroChoice = null;
  let briefLevelId = null;
  let battle = null;
  let battleToken = 0;
  let victoryContext = null;
  let rewardContext = null;
  let retryPlan = null;
  let confirmAction = null;
  let toastTimer = null;
  let study = { filter: "all", index: 0, flipped: false };
  let mapPage = 0;
  let fbLoading = null;
  let leaderReq = 0;
  let overlayOpen = false;
  const LOW_POWER = (() => {
    try {
      if (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) return true;
      if (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) return true;
      if (navigator.deviceMemory && navigator.deviceMemory <= 4) return true;
    } catch (e) { /* ignore */ }
    return false;
  })();

  // ===================================================================
  // Saved progress
  // ===================================================================
  function cleanName(v) {
    return String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, 16);
  }
  function newPlayerKey() {
    return "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
  }
  function ensurePlayerKey() {
    if (!state.playerKey) { state.playerKey = newPlayerKey(); saveState(); }
    return state.playerKey;
  }

  function defaultState() {
    return {
      version: 1,
      name: "",
      playerKey: "",
      hero: null,
      sword: 0,
      armor: 0,
      cleared: {},        // levelId -> { stars, bestCombo }
      bonusClaimed: {},   // levelId -> "sword" | "armor" | "none"
      correctWords: {},   // wordId -> true
      achievements: {},   // achId -> timestamp
      stats: { fightsWon: 0, deaths: 0, maxCombo: 0, totalCorrect: 0, totalWrong: 0 },
      seenIntro: false
    };
  }

  function loadState() {
    const s = defaultState();
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(STORE_KEY) || "null"); } catch (e) { raw = null; }
    if (!raw || typeof raw !== "object") return s;
    if (typeof raw.name === "string") s.name = cleanName(raw.name);
    if (typeof raw.playerKey === "string" && /^[a-z0-9]{6,32}$/.test(raw.playerKey)) s.playerKey = raw.playerKey;
    if (typeof raw.hero === "string" && ART.HEROES.some(h => h.id === raw.hero)) s.hero = raw.hero;
    s.sword = clamp(Math.floor(Number(raw.sword) || 0), 0, D.MAX_SWORD);
    s.armor = clamp(Math.floor(Number(raw.armor) || 0), 0, D.MAX_ARMOR);
    s.seenIntro = !!raw.seenIntro;
    if (raw.cleared && typeof raw.cleared === "object") {
      Object.keys(raw.cleared).forEach(id => {
        if (!D.levelById(id)) return;
        const rec = raw.cleared[id] || {};
        s.cleared[id] = {
          stars: clamp(Math.floor(Number(rec.stars) || 1), 1, 3),
          bestCombo: Math.max(0, Math.floor(Number(rec.bestCombo) || 0))
        };
      });
    }
    if (raw.bonusClaimed && typeof raw.bonusClaimed === "object") {
      Object.keys(raw.bonusClaimed).forEach(id => {
        if (D.levelById(id)) s.bonusClaimed[id] = String(raw.bonusClaimed[id] || "sword");
      });
    }
    if (raw.correctWords && typeof raw.correctWords === "object") {
      Object.keys(raw.correctWords).forEach(id => { if (D.WORD_BY_ID[id]) s.correctWords[id] = true; });
    }
    if (raw.achievements && typeof raw.achievements === "object") {
      Object.keys(raw.achievements).forEach(id => {
        if (D.ACHIEVEMENTS.some(a => a.id === id)) s.achievements[id] = Number(raw.achievements[id]) || Date.now();
      });
    }
    if (raw.stats && typeof raw.stats === "object") {
      Object.keys(s.stats).forEach(k => { s.stats[k] = Math.max(0, Math.floor(Number(raw.stats[k]) || 0)); });
    }
    return s;
  }

  let state = loadState();
  function saveState() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* private mode: keep playing */ }
  }

  // ===================================================================
  // Levels & progression helpers (always sorted by level number)
  // ===================================================================
  const SORTED_LEVELS = D.LEVELS.slice().sort((a, b) => a.n - b.n);
  const LEVEL_INDEX = {};
  const LEVELS_BY_ACT = {};
  SORTED_LEVELS.forEach((lv, i) => {
    LEVEL_INDEX[lv.id] = i;
    (LEVELS_BY_ACT[lv.act] = LEVELS_BY_ACT[lv.act] || []).push(lv);
  });
  function sortedLevels() { return SORTED_LEVELS; }
  function levelIndex(id) {
    const i = LEVEL_INDEX[id];
    return i == null ? -1 : i;
  }
  function isCleared(id) { return !!state.cleared[id]; }
  function isUnlocked(level) {
    const idx = levelIndex(level.id);
    if (idx <= 0) return true;
    return isCleared(SORTED_LEVELS[idx - 1].id);
  }
  function nextLevel(level) { return SORTED_LEVELS[levelIndex(level.id) + 1] || null; }
  function actById(id) { return D.ACTS.find(a => a.id === id) || D.ACTS[0]; }
  function wordsForLevel(level) {
    return (level.words || []).map(id => D.WORD_BY_ID[id]).filter(Boolean);
  }
  function poolForLevel(level) {
    if (level.kind === "boss") {
      const out = [];
      const seen = {};
      (level.pool || []).forEach(id => {
        const lv = D.levelById(id);
        if (!lv) return;
        wordsForLevel(lv).forEach(w => {
          if (!seen[w.id]) { seen[w.id] = true; out.push(w); }
        });
      });
      return out;
    }
    return wordsForLevel(level);
  }
  function normalQuestions(level) { return Math.max(1, level.hp || 3); }
  // Normal monster HP scales with weapon damage so every level still asks every word:
  // level.hp = number of correct flips (6..13), and max HP = questions * damage.
  function monsterHpFor(level) {
    return level.kind === "boss" ? level.bossHp : normalQuestions(level) * swordDamage();
  }
  function maxHp() { return D.BASE_HP + state.armor; }
  function swordDamage() { return 1 + state.sword; }
  function clearedCount() { return Object.keys(state.cleared).filter(id => D.levelById(id)).length; }
  function totalStars() { return Object.values(state.cleared).reduce((sum, rec) => sum + (Number(rec.stars) || 0), 0); }
  function correctWordCount() { return Object.keys(state.correctWords).length; }
  function unlockedAchCount() { return D.ACHIEVEMENTS.filter(a => state.achievements[a.id]).length; }
  function shuffled(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  // Boss fights are a finite question plan tied to boss HP: about 80% unique words
  // from the boss pool (unmastered words first) and about 20% controlled repeats.
  // e.g. 10 HP = 8 unique + 2 repeats; 24 HP = 20 unique + 4 repeats.
  function bossRepeatCount(hp) {
    return Math.max(0, Math.min(Math.max(0, hp - 1), Math.floor(hp / 5)));
  }
  function buildBossPlan(pool, total) {
    if (!pool.length || total <= 0) return [];
    const repeatsN = Math.min(bossRepeatCount(total), Math.max(0, total - 1));
    const uniqueN = Math.min(pool.length, total - repeatsN);
    const unmastered = shuffled(pool.filter(w => !state.correctWords[w.id]));
    const mastered = shuffled(pool.filter(w => state.correctWords[w.id]));
    const unique = unmastered.concat(mastered).slice(0, uniqueN);
    const plan = unique.slice();
    const repeatPool = unique.filter(w => !state.correctWords[w.id]);
    const repeatSource = repeatPool.length ? repeatPool : unique;
    const repeatWords = [];
    while (repeatWords.length < total - plan.length) {
      const order = shuffled(repeatSource);
      const pick = order.find(w => !repeatWords.length || w.id !== repeatWords[repeatWords.length - 1].id) || order[0];
      repeatWords.push(pick);
    }
    repeatWords.forEach(w => {
      let placed = false;
      for (let t = 0; t < 40 && !placed; t++) {
        const at = 1 + Math.floor(Math.random() * plan.length);
        const prev = plan[at - 1], next = plan[at];
        if (prev && prev.id === w.id) continue;
        if (next && next.id === w.id) continue;
        plan.splice(at, 0, w);
        placed = true;
      }
      if (!placed) plan.push(w);
    });
    return plan;
  }

  // ===================================================================
  // Achievements (all derived from saved progress)
  // ===================================================================
  const ACH_RULES = {
    first_strike: () => state.stats.fightsWon >= 1,
    chain_5: () => state.stats.maxCombo >= 5,
    chain_10: () => state.stats.maxCombo >= 10,
    untouched: () => Object.values(state.cleared).some(rec => rec.stars === 3),
    fallen: () => state.stats.deaths >= 1,
    boss_slayer: () => !!state.cleared.b1,
    collector_10: () => correctWordCount() >= 10,
    collector_25: () => correctWordCount() >= 25,
    collector_all: () => correctWordCount() >= D.WORDS.length,
    armed: () => Object.keys(state.bonusClaimed).length >= 1,
    blade_3: () => state.sword >= D.MAX_SWORD,
    aegis_3: () => state.armor >= D.MAX_ARMOR,
    star_gazer: () => Object.values(state.cleared).filter(rec => rec.stars === 3).length >= 5,
    void_breaker: () => !!state.cleared.b3,
    silent_breaker: () => !!state.cleared.b4
  };

  function checkAchievements() {
    let changed = false;
    D.ACHIEVEMENTS.forEach(a => {
      if (state.achievements[a.id]) return;
      const rule = ACH_RULES[a.id];
      if (rule && rule()) {
        state.achievements[a.id] = Date.now();
        changed = true;
        pushAchievementToast(a);
      }
    });
    if (changed) {
      saveState();
      renderAchCount();
      if (currentScreen === "map") renderHeroPanel();
      if (!$("overlay-ach").hidden) renderAchList();
    }
    return changed;
  }

  function pushAchievementToast(a) {
    const stack = $("ach-toasts");
    if (!stack) return;
    const el = document.createElement("div");
    el.className = "ach-toast";
    el.innerHTML = `<span class="t-ico" aria-hidden="true">${esc(a.icon)}</span>
      <div><small>Achievement unlocked</small><b>${esc(a.name)}</b><p>${esc(a.desc)}</p></div>`;
    stack.append(el);
    SFX.play("spark");
    setTimeout(() => { if (el.parentNode) el.remove(); }, 4500);
  }

  function renderAchCount() {
    const el = $("ach-count");
    if (el) el.textContent = `${unlockedAchCount()}/${D.ACHIEVEMENTS.length}`;
  }

  function toast(msg) {
    const t = $("toast");
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 2300);
  }

  // ===================================================================
  // Screen + overlay helpers
  // ===================================================================
  function blurActive() {
    try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e) { /* ignore */ }
  }
  function showScreen(name) {
    currentScreen = name;
    SCREENS.forEach(s => {
      const el = $("screen-" + s);
      if (el) el.hidden = s !== name;
    });
    $("btn-map").hidden = !(name === "battle" || name === "study");
    document.body.dataset.screen = name;
    try { window.scrollTo(0, 0); } catch (e) { /* ignore */ }
    blurActive();
  }
  function closeOverlays() {
    document.querySelectorAll(".overlay").forEach(o => { o.hidden = true; });
    overlayOpen = false;
    blurActive();
  }
  function openOverlay(id) {
    closeOverlays();
    $(id).hidden = false;
    overlayOpen = true;
  }
  function openConfirm(title, text, yesLabel, fn) {
    $("confirm-title").textContent = title;
    $("confirm-text").textContent = text;
    $("btn-confirm-yes").textContent = yesLabel;
    confirmAction = fn;
    openOverlay("overlay-confirm");
  }

  // ===================================================================
  // Ambient sky canvas: twinkling stars, wind streaks, shooting stars every ~10s,
  // butterflies & birds passing every 5-10s. All drawn in code.
  // ===================================================================
  function initAmbient() {
    const cv = $("ambient");
    if (!cv) return;
    const ctx = cv.getContext && cv.getContext("2d");
    if (!ctx) return;
    let W = 0, H = 0, dpr = 1;
    let stars = [], winds = [], critters = [], shoot = null;
    let nextShootAt = 0, nextCritterAt = 0, lastT = 0, started = false, blanked = false;
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lite = LOW_POWER || reduce;

    function initStars() {
      const count = Math.round(clamp((W * H) / (lite ? 22000 : 14000), lite ? 22 : 32, lite ? 52 : 120));
      stars = [];
      for (let i = 0; i < count; i++) {
        stars.push({
          x: Math.random() * W,
          y: Math.random() * H * 0.96,
          r: 0.5 + Math.random() * 1.6,
          base: 0.25 + Math.random() * 0.62,
          sp: 0.4 + Math.random() * 1.7,
          ph: Math.random() * Math.PI * 2,
          tint: Math.random() < 0.72 ? "#ffffff" : (Math.random() < 0.5 ? "#a6ecff" : "#ffd6fb"),
          cross: Math.random() < 0.08
        });
      }
    }
    function resize() {
      W = Math.max(1, window.innerWidth);
      H = Math.max(1, window.innerHeight);
      dpr = lite ? 1 : Math.min(window.devicePixelRatio || 1, W < 760 ? 1 : 1.5);
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initStars();
      if (reduce) drawStatic();
    }
    function addWind() {
      winds.push({
        x: -160,
        y: 30 + Math.random() * Math.max(80, H - 60),
        len: 90 + Math.random() * 190,
        speed: 26 + Math.random() * 48,
        amp: 7 + Math.random() * 18,
        ph: Math.random() * 6.28,
        life: 0,
        maxLife: 5 + Math.random() * 5,
        alpha: 0.035 + Math.random() * 0.065
      });
    }
    function spawnShootingStar() {
      const dir = Math.random() < 0.55 ? 1 : -1;
      const angle = (10 + Math.random() * 17) * Math.PI / 180;
      const speed = 560 + Math.random() * 320;
      const startY = 8 + Math.random() * Math.max(50, H * 0.32);
      const startX = dir > 0 ? (-50 + Math.random() * W * 0.34) : (W + 50 - Math.random() * W * 0.34);
      shoot = {
        x: startX, y: startY,
        vx: dir * Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        color: ["#ffffff", "#9ff3ff", "#ffe6a8", "#ffb8f4"][Math.floor(Math.random() * 4)]
      };
    }
    function spawnCritter() {
      const fromLeft = Math.random() < 0.5;
      const kind = Math.random() < 0.58 ? "butterfly" : "bird";
      const palette = ["#5ff0ff", "#ff8fe6", "#ffd166", "#a8ff9e", "#c4b5ff"];
      const y = 36 + Math.random() * Math.max(80, H * 0.58);
      const speed = (kind === "bird" ? 78 : 50) + Math.random() * 52;
      critters.push({
        kind,
        x: fromLeft ? -60 : W + 60,
        y,
        dir: fromLeft ? 1 : -1,
        speed, baseY: y,
        ph: Math.random() * 6.28,
        size: kind === "bird" ? 8 + Math.random() * 5 : 7 + Math.random() * 5,
        color: palette[Math.floor(Math.random() * palette.length)],
        flap: Math.random() * 6.28
      });
    }
    function drawCritter(c, y) {
      ctx.save();
      ctx.translate(c.x, y);
      ctx.scale(c.dir, 1);
      if (c.kind === "bird") {
        const f = Math.sin(c.flap);
        ctx.globalAlpha = 0.7;
        ctx.strokeStyle = c.color;
        ctx.lineWidth = Math.max(1.6, c.size * 0.24);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-c.size * 1.7, f * c.size * 0.55);
        ctx.quadraticCurveTo(-c.size * 0.7, -f * c.size * 0.75, 0, 0);
        ctx.quadraticCurveTo(c.size * 0.8, -f * c.size * 0.8, c.size * 1.9, f * c.size * 0.4);
        ctx.stroke();
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(0, 0, c.size * 0.22, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const flap = 0.3 + 0.7 * Math.abs(Math.sin(c.flap));
        const s = c.size;
        ctx.globalAlpha = 0.68;
        ctx.fillStyle = c.color;
        ctx.beginPath(); ctx.ellipse(-s * 0.62 * flap, -s * 0.34, s * 0.72 * flap, s * 0.56, -0.45, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(s * 0.62 * flap, -s * 0.34, s * 0.72 * flap, s * 0.56, 0.45, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.48;
        ctx.beginPath(); ctx.ellipse(-s * 0.46 * flap, s * 0.36, s * 0.5 * flap, s * 0.38, 0.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(s * 0.46 * flap, s * 0.36, s * 0.5 * flap, s * 0.38, -0.5, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.88;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.ellipse(0, 0, s * 0.16, s * 0.5, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
    function drawStars(t) {
      for (const s of stars) {
        const a = s.base * (0.62 + 0.38 * Math.sin(t * s.sp + s.ph));
        ctx.globalAlpha = Math.max(0.04, a);
        ctx.fillStyle = s.tint;
        if (s.cross) {
          const r = s.r * 3.4;
          ctx.fillRect(s.x - r, s.y - 0.5, r * 2, 1);
          ctx.fillRect(s.x - 0.5, s.y - r, 1, r * 2);
        } else {
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }
    function drawStatic() {
      ctx.clearRect(0, 0, W, H);
      drawStars(0);
    }
    function frame(now) {
      requestAnimationFrame(frame);
      // Keep phones cool: skip the sky while the arena covers it, a modal is open or the tab is hidden.
      const paused = document.hidden || currentScreen === "battle" || overlayOpen;
      if (paused) {
        lastT = 0;
        if (currentScreen === "battle" && !blanked) { ctx.clearRect(0, 0, W, H); blanked = true; }
        return;
      }
      blanked = false;
      if (!lastT) lastT = now;
      const elapsed = (now - lastT) / 1000;
      if (elapsed < (lite ? 0.05 : 0.032)) return; // ~20 fps low-power / ~30 fps desktop cap
      const dt = Math.min(0.06, elapsed);
      lastT = now;
      if (!started) {
        started = true;
        nextShootAt = now + 3200;
        nextCritterAt = now + 1900;
        addWind(); addWind();
      }
      const t = now / 1000;
      ctx.clearRect(0, 0, W, H);
      drawStars(t);

      // soft wind streaks
      if (Math.random() < dt * (lite ? 0.12 : 0.2) && winds.length < (lite ? 1 : 3)) addWind();
      for (let i = winds.length - 1; i >= 0; i--) {
        const w = winds[i];
        w.life += dt;
        w.x += w.speed * dt;
        if (w.life > w.maxLife || w.x - w.len > W) { winds.splice(i, 1); continue; }
        const fade = Math.min(1, w.life / 1.2) * Math.min(1, (w.maxLife - w.life) / 1.5);
        ctx.globalAlpha = w.alpha * Math.max(0, fade);
        ctx.strokeStyle = "#cfeeff";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let k = 0; k <= 20; k++) {
          const px = w.x - (k / 20) * w.len;
          const py = w.y + Math.sin(k * 0.45 + w.ph + t * 1.4) * w.amp * (k / 20);
          if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // shooting star (random ~7.5-13s, first after ~3.2s)
      if (!shoot && now > nextShootAt) {
        spawnShootingStar();
        nextShootAt = now + 7500 + Math.random() * 5500;
      }
      if (shoot) {
        const st = shoot;
        st.life += dt;
        st.x += st.vx * dt;
        st.y += st.vy * dt;
        const a = Math.min(1, st.life / 0.15) * Math.max(0, 1 - (st.life - 0.55) / 0.7);
        ctx.save();
        ctx.globalAlpha = Math.max(0, a);
        const tailX = st.x - st.vx * 0.17;
        const tailY = st.y - st.vy * 0.17;
        const g = ctx.createLinearGradient(st.x, st.y, tailX, tailY);
        g.addColorStop(0, st.color);
        g.addColorStop(1, "rgba(95,240,255,0)");
        ctx.strokeStyle = g;
        ctx.lineWidth = 2.6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(st.x, st.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(st.x, st.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        if (st.life > 1.3 || st.x < -140 || st.x > W + 140 || st.y > H + 140) shoot = null;
      }

      // butterflies / birds passing every 5-10s
      if (now > nextCritterAt) {
        spawnCritter();
        if (Math.random() < 0.28) spawnCritter();
        nextCritterAt = now + 5000 + Math.random() * 5000;
      }
      for (let i = critters.length - 1; i >= 0; i--) {
        const c = critters[i];
        c.x += c.dir * c.speed * dt;
        c.flap += dt * (c.kind === "bird" ? 9 : 7);
        if (c.x < -100 || c.x > W + 100) { critters.splice(i, 1); continue; }
        const y = c.baseY + Math.sin(c.x * 0.012 + c.ph) * 18;
        drawCritter(c, y);
      }
      ctx.globalAlpha = 1;
    }

    window.addEventListener("resize", resize);
    resize();
    if (reduce) drawStatic();
    else requestAnimationFrame(frame);
  }

  // ===================================================================
  // Story intro, hero select, sword awakening
  // ===================================================================
  let heroFlowMode = "new";
  let storyReplay = false;

  function renderStory(i) {
    storyIndex = clamp(i, 0, D.STORY.length - 1);
    const ch = D.STORY[storyIndex];
    $("story-glyph").textContent = ch.glyph || "✦";
    $("story-tag").textContent = ch.tag || "";
    $("story-title").textContent = ch.title || "";
    $("story-text").textContent = ch.text || "";
    const nameInput = $("player-name");
    if (nameInput) {
      nameInput.value = state.name || "";
      nameInput.classList.remove("is-invalid");
    }
    const hint = $("name-hint");
    if (hint) hint.textContent = state.name ? "This name is shown on the Players leaderboard." : "Your name and level appear on the Players leaderboard.";
    $("story-dots").innerHTML = D.STORY.map((_, k) => `<i${k === storyIndex ? ' class="on"' : ""}></i>`).join("");
    const last = storyIndex === D.STORY.length - 1;
    $("story-next").textContent = last ? (state.hero ? "Return to map →" : "Choose your hero →") : "Continue →";
    $("story-skip").textContent = state.hero ? "Back to map" : "Skip intro";
  }

  function requireName() {
    const input = $("player-name");
    const val = cleanName(input ? input.value : state.name);
    if (!val) {
      if (input) {
        input.classList.remove("is-invalid");
        void input.offsetWidth;
        input.classList.add("is-invalid");
        try { input.focus(); } catch (e) { /* ignore */ }
      }
      SFX.play("nope");
      toast("Type your name before you begin.");
      return false;
    }
    const changed = state.name !== val;
    state.name = val;
    ensurePlayerKey();
    if (input) input.value = val;
    saveState();
    if (changed) publishScore();
    return true;
  }

  function advanceStory() {
    if (!requireName()) return;
    if (storyIndex < D.STORY.length - 1) {
      storyIndex++;
      SFX.play("click");
      renderStory(storyIndex);
    } else {
      finishStory();
    }
  }

  function finishStory() {
    if (!requireName()) return;
    SFX.play("click");
    state.seenIntro = true;
    saveState();
    if (state.hero) {
      enterMap();
    } else {
      heroFlowMode = "new";
      heroChoice = null;
      renderHeroSelect();
      showScreen("hero");
    }
  }

  function renderHeroSelect() {
    const grid = $("hero-grid");
    grid.innerHTML = ART.HEROES.map(h => {
      const selected = heroChoice === h.id;
      const isCurrent = state.hero === h.id;
      return `<button type="button" class="hero-choice${selected ? " is-selected" : ""}" data-hero="${h.id}" aria-pressed="${selected}">
        <div class="hero-art">${ART.heroSVG(h.id, { sword: isCurrent ? state.sword : 0, armor: isCurrent ? state.armor : 0 })}</div>
        <div class="hero-info">
          <span class="hero-role">${esc(h.role)}</span>
          <h3>${esc(h.name)}</h3>
          <span class="hero-blade">${h.icon || "⚔"} ${esc(h.blade)}</span>
          <span class="hero-quote">“${esc(h.quote)}”</span>
          <span class="hero-desc">${esc(h.desc)}</span>
        </div>
      </button>`;
    }).join("");
    paintHeroSelection();
  }

  function paintHeroSelection() {
    document.querySelectorAll("#hero-grid .hero-choice").forEach(card => {
      const selected = card.dataset.hero === heroChoice;
      card.classList.toggle("is-selected", selected);
      card.setAttribute("aria-pressed", selected ? "true" : "false");
    });
    const btn = $("btn-hero-confirm");
    if (!btn) return;
    btn.disabled = !heroChoice;
    const chosen = heroChoice ? ART.heroById(heroChoice) : null;
    btn.textContent = heroFlowMode === "change" ? "Confirm hero ✓" : `Awaken my ${chosen ? chosen.weaponWord : "weapon"} ${chosen ? (chosen.icon || "⚔") : "⚔"}`;
  }

  function confirmHero() {
    if (!heroChoice) return;
    state.hero = heroChoice;
    saveState();
    if (heroFlowMode === "change") {
      SFX.play("spark");
      const h = ART.heroById(heroChoice);
      enterMap();
      toast(`${h.name} the ${h.role} answers the call.`);
    } else {
      SFX.play("power");
      renderBladeIntro();
      showScreen("blade");
    }
  }

  function renderBladeIntro() {
    const h = ART.heroById(state.hero);
    $("blade-hero").innerHTML = ART.heroSVG(h.id, { sword: state.sword, armor: state.armor });
    $("blade-eyebrow").textContent = "Weapon Awakening";
    $("blade-title").textContent = `${h.name}'s ${h.weaponWord} awakens.`;
    $("blade-text").textContent = `${h.name} lifts the ${h.blade} for the first time — and runes along it catch fire with light. “${h.quote}” Ahead waits the Glitch Dungeon, where every monster guards a word waiting to be won.`;
    $("btn-blade-go").textContent = "Enter the Glitch Dungeon →";
  }

  // ===================================================================
  // Dungeon map
  // ===================================================================
  const ROMAN = { 1: "I", 2: "II", 3: "III", 4: "IV" };

  function pipsHTML(level, armor) {
    let out = "";
    for (let i = 0; i < 3; i++) out += `<i class="pip${i < level ? " on" : ""}${armor ? " armor" : ""}"></i>`;
    return out;
  }

  let heroPanelSig = "";
  function renderHeroPanel() {
    const panel = $("hero-panel");
    if (!panel || !state.hero) return;
    const sig = [state.hero, state.name, state.sword, state.armor, clearedCount(), totalStars(), correctWordCount(), state.stats.maxCombo, D.LEVELS.length, D.WORDS.length].join("|");
    if (sig === heroPanelSig && panel.firstElementChild) return;
    heroPanelSig = sig;
    const h = ART.heroById(state.hero);
    const totalStarsMax = D.LEVELS.length * 3;
    panel.innerHTML = `
      <div class="hp-art">${ART.heroSVG(h.id, { sword: state.sword, armor: state.armor })}</div>
      <div class="hp-name">${esc(h.name)}</div>
      <div class="hp-role">${esc(h.role)}</div>
      <div class="hp-player">Player · <b>${esc(state.name || "Wordrunner")}</b></div>
      <div class="hp-blade">${esc(h.blade)} · Lv ${state.sword}/${D.MAX_SWORD}</div>
      <div class="gear-list">
        <div class="gear-row"><span>${h.icon || "⚔"} Weapon <small>${swordDamage()} dmg / hit</small></span><span class="pips" aria-label="Weapon level ${state.sword} of ${D.MAX_SWORD}">${pipsHTML(state.sword, false)}</span></div>
        <div class="gear-row"><span>🛡 Armor <small>${maxHp()} hearts / fight</small></span><span class="pips" aria-label="Armor level ${state.armor} of ${D.MAX_ARMOR}">${pipsHTML(state.armor, true)}</span></div>
      </div>
      <div class="hp-stats">
        <div class="hp-stat"><b>${clearedCount()}/${D.LEVELS.length}</b><small>Levels</small></div>
        <div class="hp-stat"><b>${totalStars()}/${totalStarsMax}</b><small>Stars</small></div>
        <div class="hp-stat"><b>${correctWordCount()}/${D.WORDS.length}</b><small>Words</small></div>
        <div class="hp-stat"><b>${state.stats.maxCombo}</b><small>Best combo</small></div>
      </div>
      <div class="hp-actions">
        <button class="btn ghost" id="btn-change-hero" type="button">Change hero</button>
        <button class="btn ghost" id="btn-change-name" type="button">✎ Name</button>
      </div>`;
    const change = $("btn-change-hero");
    if (change) change.addEventListener("click", () => {
      SFX.play("click");
      heroFlowMode = "change";
      heroChoice = state.hero;
      renderHeroSelect();
      showScreen("hero");
    });
    const changeName = $("btn-change-name");
    if (changeName) changeName.addEventListener("click", () => { SFX.play("click"); openLeaderboard(true); });
  }

  function nextLevelId() {
    for (const lv of sortedLevels()) {
      if (isUnlocked(lv) && !isCleared(lv.id)) return lv.id;
    }
    return null;
  }

  function setMapPage(i) {
    const next = clamp(Math.floor(Number(i) || 0), 0, D.ACTS.length - 1);
    if (next === mapPage) return;
    mapPage = next;
    renderMap();
    SFX.play("swap");
  }

  function renderMapPager() {
    const dots = $("pager-dots");
    if (dots) {
      dots.innerHTML = D.ACTS.map((act, i) =>
        `<button type="button" class="pager-dot${i === mapPage ? " is-active" : ""}" data-page="${i}" aria-label="Page ${i + 1}: ${esc(act.name)}" aria-current="${i === mapPage ? "page" : "false"}"></button>`
      ).join("");
    }
    const prev = $("btn-page-prev"), next = $("btn-page-next");
    if (prev) prev.disabled = mapPage <= 0;
    if (next) next.disabled = mapPage >= D.ACTS.length - 1;
  }

  function renderMap() {
    if (!state.hero) return;
    renderAchCount();
    renderHeroPanel();
    mapPage = clamp(mapPage, 0, D.ACTS.length - 1);
    const nextId = nextLevelId();
    const act = D.ACTS[mapPage] || D.ACTS[0];
    const items = LEVELS_BY_ACT[act.id] || [];
    let html = "";
    if (items.length) {
      html += `<div class="act-block">
        <div class="act-head"><h2>${esc(act.name)}</h2><p>${esc(act.sub)}</p></div>
        <div class="act-path">`;
      items.forEach(lv => {
        const locked = !isUnlocked(lv);
        const cleared = isCleared(lv.id);
        const rec = state.cleared[lv.id];
        const cls = ["level-node", lv.kind === "boss" ? "boss" : "", cleared ? "cleared" : "", lv.id === nextId ? "is-next" : "", locked ? "is-locked" : ""].filter(Boolean).join(" ");
        const num = lv.kind === "boss" ? `BOSS ${lv.n}` : `LV ${lv.n}`;
        const stars = cleared ? `<span class="node-stars" aria-label="${rec.stars} of 3 stars">${[0, 1, 2].map(k => `<span class="star-ico${k < rec.stars ? " on" : ""}">${ART.icon("star")}</span>`).join("")}</span>` : "";
        const right = locked ? `<span class="node-lock" aria-hidden="true">${ART.icon("lock")}</span>` : `<span class="node-go" aria-hidden="true">${cleared ? "↻" : "▶"}</span>`;
        const label = `${num} ${lv.title}${locked ? " (locked)" : cleared ? " (cleared)" : ""}`;
        html += `<button type="button" class="${cls}" data-level="${lv.id}"${locked ? ' aria-disabled="true"' : ""} aria-label="${esc(label)}">
          <span class="node-art">${ART.monsterSVG(lv.monster.type, lv.monster.palette, { boss: lv.kind === "boss", label: lv.monster.name })}</span>
          <span class="node-info">
            <span class="node-top"><span class="node-num">${num}</span><span class="node-act-ru">${esc(lv.ru)} · ${esc(lv.en)}</span></span>
            <span class="node-title">${esc(lv.title)}</span>
            ${stars}
          </span>
          ${right}
        </button>`;
      });
      html += `</div></div>`;
    }
    $("map-acts").innerHTML = html;
    renderMapPager();
  }

  function enterMap() {
    battleToken++;
    battle = null;
    briefLevelId = null;
    retryPlan = null;
    storyReplay = false;
    closeOverlays();
    if (!state.hero) {
      heroFlowMode = "new";
      heroChoice = null;
      renderHeroSelect();
      showScreen("hero");
      return;
    }
    const focusId = nextLevelId() || (SORTED_LEVELS[SORTED_LEVELS.length - 1] || {}).id;
    const focusLv = focusId ? D.levelById(focusId) : null;
    if (focusLv) {
      const p = D.ACTS.findIndex(a => a.id === focusLv.act);
      if (p >= 0) mapPage = p;
    }
    showScreen("map");
    renderMap();
  }

  function openBrief(level) {
    if (!level) return;
    if (!isUnlocked(level)) {
      const idx = levelIndex(level.id);
      const prev = sortedLevels()[idx - 1];
      toast(prev ? `Locked — clear ${prev.title} first.` : "Locked for now.");
      SFX.play("nope");
      return;
    }
    briefLevelId = level.id;
    const pool = poolForLevel(level);
    const hp = monsterHpFor(level);
    const act = actById(level.act);
    const handN = level.hand || 4;
    const isBoss = level.kind === "boss";
    const questions = isBoss ? hp : normalQuestions(level);
    const repeatN = isBoss ? bossRepeatCount(hp) : 0;
    const PREVIEW_MAX = 12;
    let preview = pool;
    if (isBoss && pool.length > PREVIEW_MAX) {
      const step = pool.length / PREVIEW_MAX;
      preview = [];
      for (let i = 0; i < PREVIEW_MAX; i++) preview.push(pool[Math.floor(i * step)]);
    }
    const chips = preview.map(w => `<span class="word-chip">${esc(w.ru)} <small>${esc(w.en)}</small></span>`).join("")
      + (isBoss && pool.length > PREVIEW_MAX ? `<span class="word-chip word-more">+${pool.length - PREVIEW_MAX} more · see Study</span>` : "");
    $("brief-body").innerHTML = `
      <div class="brief-head">
        <div class="brief-art${isBoss ? " is-boss" : ""}">${ART.monsterSVG(level.monster.type, level.monster.palette, { boss: isBoss, label: level.monster.name })}</div>
        <div class="brief-info">
          <p class="eyebrow">${esc(act.name)}${isBoss ? " · Boss" : " · Level " + level.n}</p>
          <h2 id="brief-title">${esc(level.title)}</h2>
          <div class="brief-sub">${esc(level.ru)} · ${esc(level.en)}</div>
          <div class="brief-meta">
            <span class="meta-chip">❤ ${maxHp()} hearts</span>
            <span class="meta-chip">${isBoss ? `👹 ${hp} questions` : `👹 ${hp} HP · ${questions} questions`}</span>
            <span class="meta-chip">⚔ ${isBoss ? "1 dmg / flip" : `${swordDamage()} dmg / flip`}</span>
            <span class="meta-chip">🃏 ${handN} cards</span>
            <span class="meta-chip">⭐ 3 stars if flawless</span>
            ${isBoss ? `<span class="meta-chip boss">👑 ${hp - repeatN} unique + ${repeatN} repeat${repeatN === 1 ? "" : "s"}</span>` : ""}
            ${isBoss ? `<span class="meta-chip boss">🗂 Boss pool · ${pool.length} words</span>` : ""}
          </div>
        </div>
      </div>
      <p class="brief-tagline">${esc(level.tagline)}</p>
      <div class="brief-words">
        <h4>${isBoss ? `Boss pool sample · ${preview.length} of ${pool.length} words` : `Words in this fight · ${pool.length}`}</h4>
        <div class="word-chips">${chips}</div>
      </div>`;
    $("brief-fight").textContent = isCleared(level.id) ? "Replay battle ⚔" : "Enter battle ⚔";
    SFX.play("click");
    openOverlay("overlay-brief");
  }

  // ===================================================================
  // Achievements list
  // ===================================================================
  function renderAchList() {
    const unlocked = unlockedAchCount();
    $("ach-summary").textContent = `${unlocked} / ${D.ACHIEVEMENTS.length}`;
    $("ach-grid").innerHTML = D.ACHIEVEMENTS.map(a => {
      const u = !!state.achievements[a.id];
      return `<div class="ach-item${u ? " is-unlocked" : ""}">
        <div class="ach-ico" aria-hidden="true">${esc(a.icon)}</div>
        <div class="ach-txt"><b>${esc(a.name)}</b><small>${esc(a.desc)}${u ? " · Unlocked ✓" : ""}</small></div>
      </div>`;
    }).join("");
  }

  // ===================================================================
  // Study / Word Codex — plain flashcards sorted by level
  // ===================================================================
  const STUDY_ORDER = D.WORDS.map((w, i) => ({ w, i }))
    .sort((a, b) => (a.w.lvl - b.w.lvl) || (a.i - b.i))
    .map(x => x.w);
  const STUDY_LEVELS = [];
  const STUDY_COUNTS = {};
  STUDY_ORDER.forEach(w => {
    if (!STUDY_COUNTS[w.lvl]) { STUDY_COUNTS[w.lvl] = 0; STUDY_LEVELS.push(w.lvl); }
    STUDY_COUNTS[w.lvl]++;
  });

  function ruForWordLevel(lvl) {
    const lv = D.LEVELS.find(l => l.kind === "level" && l.n === lvl);
    return lv ? lv.ru : "Words";
  }

  function studyList() {
    if (study.filter === "all") return STUDY_ORDER;
    const lvl = Number(study.filter);
    return STUDY_ORDER.filter(w => w.lvl === lvl);
  }

  function cardInnerHTML(w, opts) {
    const o = opts || {};
    const mastered = !!state.correctWords[w.id];
    return `<div class="fcard-inner">
      <div class="fcard-face front">
        ${mastered && !o.hideMastered ? '<span class="card-mastered">Mastered</span>' : ""}
        <span class="card-rune" aria-hidden="true">✦</span>
        <span class="card-word">${esc(w.ru)}</span>
        <span class="card-foot">Russian · Level ${w.lvl}</span>
      </div>
      <div class="fcard-face back">
        <span class="card-stamp" aria-hidden="true"></span>
        ${o.hideEmoji ? "" : `<span class="card-emoji" aria-hidden="true">${esc(w.emoji || "")}</span>`}
        <span class="card-tr">${esc(w.tr)}</span>
        <span class="card-en">${esc(w.en)}</span>
        <span class="card-ex">${esc(w.ex)}</span>
        <span class="card-exen">${esc(w.exEn)}</span>
        <span class="card-note">${esc(w.note)}</span>
      </div>
    </div>`;
  }

  function openStudy() {
    battleToken++;
    battle = null;
    closeOverlays();
    study.filter = "all";
    study.index = 0;
    study.flipped = false;
    renderStudy();
    showScreen("study");
    SFX.play("click");
  }

  function renderStudyChips() {
    let html = `<button type="button" class="chip${study.filter === "all" ? " is-active" : ""}" data-filter="all">All · ${STUDY_ORDER.length}</button>`;
    STUDY_LEVELS.forEach(lvl => {
      html += `<button type="button" class="chip${String(study.filter) === String(lvl) ? " is-active" : ""}" data-filter="${lvl}">Lv ${lvl} · ${esc(ruForWordLevel(lvl))} <span aria-hidden="true">(${STUDY_COUNTS[lvl]})</span></button>`;
    });
    $("study-chips").innerHTML = html;
  }

  function renderStudyCard() {
    const list = studyList();
    if (!list.length) return;
    study.index = clamp(study.index, 0, list.length - 1);
    const w = list[study.index];
    const flip = !!study.flipped;
    $("study-card-wrap").innerHTML = `<button type="button" class="fcard big-card${flip ? " is-flipped" : ""}" id="study-card" aria-label="${flip ? esc(w.ru + " — " + w.en) : esc("Flashcard " + w.ru + ". Press Space to flip.")}">${cardInnerHTML(w, {})}</button>`;
    const card = $("study-card");
    if (card) card.addEventListener("click", toggleStudyFlip);
    $("study-count").textContent = `${study.index + 1} / ${list.length}`;
    $("study-level-tag").textContent = `Level ${w.lvl} · ${ruForWordLevel(w.lvl)}`;
    const speak = $("study-speak");
    if (speak) {
      speak.hidden = !canSpeak;
      speak.onclick = () => speakWord(w);
    }
  }

  function renderStudy() {
    renderStudyChips();
    renderStudyCard();
  }

  function toggleStudyFlip() {
    const list = studyList();
    const w = list[study.index];
    if (!w) return;
    study.flipped = !study.flipped;
    const card = $("study-card");
    if (card) {
      card.classList.toggle("is-flipped", study.flipped);
      card.setAttribute("aria-label", study.flipped ? `${w.ru} — ${w.en}` : `Flashcard ${w.ru}. Press Space to flip.`);
    }
    SFX.play(study.flipped ? "spark" : "swap");
  }

  function studyGo(delta) {
    const list = studyList();
    if (!list.length) return;
    study.index = (study.index + delta + list.length) % list.length;
    study.flipped = false;
    renderStudyCard();
    SFX.play("swap");
  }

  function setStudyFilter(filter) {
    if (String(study.filter) === String(filter)) return;
    study.filter = filter;
    study.index = 0;
    study.flipped = false;
    renderStudy();
    SFX.play("click");
  }

  function speakWord(w) {
    if (!canSpeak || !w) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(w.ru);
      u.lang = "ru-RU";
      u.rate = 0.82;
      window.speechSynthesis.speak(u);
    } catch (e) { /* speech unavailable */ }
    SFX.play("click");
  }

  // ===================================================================
  // Player name + Firebase leaderboard (slovoRooms/RANK/players)
  // ===================================================================
  function loadFirebase() {
    if (window.firebase && window.firebase.database) return Promise.resolve(window.firebase);
    if (fbLoading) return fbLoading;
    const addScript = src => new Promise((resolve, reject) => {
      const el = document.createElement("script");
      el.src = src;
      el.async = true;
      el.onload = () => resolve();
      el.onerror = () => { el.remove(); reject(new Error("offline")); };
      document.head.append(el);
    });
    fbLoading = addScript("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js")
      .then(() => addScript("https://www.gstatic.com/firebasejs/10.12.2/firebase-database-compat.js"))
      .then(() => {
        const fb = window.firebase;
        if (!fb) throw new Error("offline");
        if (!fb.apps || !fb.apps.length) fb.initializeApp({ databaseURL: URL_DB });
        return fb;
      })
      .catch(err => { fbLoading = null; throw err; });
    return fbLoading;
  }

  async function fbDb() {
    const fb = await loadFirebase();
    return fb.database();
  }

  function scoreEntry() {
    let highest = 0;
    sortedLevels().forEach(lv => { if (isCleared(lv.id)) highest = Math.max(highest, lv.n); });
    return {
      name: state.name,
      level: highest,
      cleared: clearedCount(),
      total: D.LEVELS.length,
      stars: totalStars(),
      words: correctWordCount(),
      totalWords: D.WORDS.length,
      hero: state.hero || "",
      sword: state.sword,
      armor: state.armor,
      updated: Date.now()
    };
  }

  async function publishScore() {
    if (!state.name) return false;
    const key = ensurePlayerKey();
    try {
      const db = await fbDb();
      await db.ref(LEADER_ROOT + "/" + key).set(scoreEntry());
      return true;
    } catch (e) { return false; }
  }

  function setLeaderStatus(msg, bad) {
    const el = $("leaders-status");
    if (!el) return;
    el.textContent = msg || "";
    el.classList.toggle("is-bad", !!bad);
  }

  function leaderRowHTML(entry, rank, isSelf) {
    const name = cleanName(entry.name) || "Wordrunner";
    const lv = Math.max(0, Math.floor(Number(entry.level) || 0));
    const stars = Math.max(0, Math.floor(Number(entry.stars) || 0));
    const words = Math.max(0, Math.floor(Number(entry.words) || 0));
    const cleared = Math.max(0, Math.floor(Number(entry.cleared) || 0));
    return `<div class="leader-row${isSelf ? " is-self" : ""}">
      <span class="leader-rank rank-${rank <= 3 ? rank : "n"}">${rank}</span>
      <span class="leader-who"><b>${esc(name)}${isSelf ? ' <em>you</em>' : ""}</b><small>${words}/${D.WORDS.length} words · ${cleared}/${D.LEVELS.length} cleared</small></span>
      <span class="leader-score"><b>Lv ${lv}</b><small>${stars} stars</small></span>
    </div>`;
  }

  async function loadLeaderboard(silent) {
    const list = $("leaders-list");
    const req = ++leaderReq;
    if (!silent) {
      if (list) list.innerHTML = '<p class="leaders-empty">Loading players…</p>';
      setLeaderStatus("");
    }
    try {
      const db = await fbDb();
      if (state.name) await db.ref(LEADER_ROOT + "/" + ensurePlayerKey()).set(scoreEntry());
      const snap = await db.ref(LEADER_ROOT).once("value");
      if (req !== leaderReq) return;
      const val = snap.val() || {};
      const rows = Object.keys(val).map(k => Object.assign({ key: k }, val[k])).filter(e => e && cleanName(e.name));
      rows.sort((a, b) =>
        (Number(b.cleared) || 0) - (Number(a.cleared) || 0)
        || (Number(b.level) || 0) - (Number(a.level) || 0)
        || (Number(b.stars) || 0) - (Number(a.stars) || 0)
        || (Number(b.words) || 0) - (Number(a.words) || 0)
        || (Number(a.updated) || 0) - (Number(b.updated) || 0)
        || String(a.name).localeCompare(String(b.name)));
      if (list) {
        if (!rows.length) list.innerHTML = '<p class="leaders-empty">No players yet — you are the first!</p>';
        else list.innerHTML = rows.slice(0, 50).map((e, i) => leaderRowHTML(e, i + 1, e.key === state.playerKey)).join("");
      }
      setLeaderStatus("Live · " + rows.length + (rows.length === 1 ? " player" : " players"), false);
    } catch (e) {
      if (req !== leaderReq) return;
      if (list) list.innerHTML = '<p class="leaders-empty">Leaderboard needs internet. Your progress is still saved on this device.</p>';
      setLeaderStatus("Offline — try again when connected.", true);
    }
  }

  function openLeaderboard(focusName) {
    openOverlay("overlay-leaders");
    const input = $("leader-name-input");
    if (input) input.value = state.name || "";
    setLeaderStatus("");
    loadLeaderboard(false);
    if (focusName && input) setTimeout(() => { try { input.focus(); input.select(); } catch (e) { /* ignore */ } }, 40);
    SFX.play("click");
  }

  function saveLeaderName() {
    const input = $("leader-name-input");
    const val = cleanName(input ? input.value : "");
    if (!val) {
      SFX.play("nope");
      setLeaderStatus("Enter a name first (1–16 characters).", true);
      if (input) input.focus();
      return;
    }
    state.name = val;
    ensurePlayerKey();
    saveState();
    if (input) input.value = val;
    const nameInput = $("player-name");
    if (nameInput) nameInput.value = val;
    renderHeroPanel();
    SFX.play("spark");
    setLeaderStatus("Saving " + val + "…", false);
    loadLeaderboard(true).then(() => {
      if (state.name === val) setLeaderStatus("Saved " + val + " to the leaderboard.", false);
    });
  }

  // ===================================================================
  // Battle: read the monster's demand, flip the matching Russian card
  // ===================================================================
  const SLASH_VARIANTS = [
    { id: "upper", paths: ["M 608 108 C 702 176 812 288 936 446"] },
    { id: "rising", paths: ["M 632 462 C 710 398 808 262 928 116"] },
    { id: "side", paths: ["M 596 292 C 708 236 812 244 948 306"] },
    { id: "back", paths: ["M 940 178 C 838 154 742 232 612 412"] },
    { id: "cross", paths: ["M 618 126 C 722 204 812 314 926 444", "M 926 142 C 822 224 722 330 620 452"] }
  ];
  const FX_COLORS = ["#5ff0ff", "#ffd166", "#ff5ce1", "#5cffc8", "#a78bff"];

  function canAct() {
    if (!battle || battle.locked || battle.over || battle.ended) return false;
    if (currentScreen !== "battle") return false;
    return !document.querySelector(".overlay:not([hidden])");
  }

  function pulseClass(el, cls, ms) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    setTimeout(() => { if (el) el.classList.remove(cls); }, ms);
  }

  function renderHearts(breakIdx) {
    const b = battle;
    if (!b) return;
    let html = "";
    for (let i = 0; i < b.maxHearts; i++) {
      const lost = i >= b.hearts;
      const brk = typeof breakIdx === "number" && lost && i === breakIdx;
      html += `<span class="heart${lost ? " is-lost" : ""}${brk ? " is-breaking" : ""}">${ART.icon("heart")}</span>`;
    }
    $("hud-hearts").innerHTML = html;
  }

  function renderMonsterHp() {
    const b = battle;
    if (!b) return;
    const pct = b.monsterMaxHp ? (b.monsterHp / b.monsterMaxHp) * 100 : 0;
    $("monster-hp-fill").style.width = pct + "%";
    $("monster-hp-text").textContent = `${b.monsterHp} / ${b.monsterMaxHp}`;
    const bar = $("monster-hp");
    bar.setAttribute("aria-valuemax", String(b.monsterMaxHp));
    bar.setAttribute("aria-valuenow", String(b.monsterHp));
  }

  function paintChips(bump) {
    const b = battle;
    if (!b) return;
    $("hud-dmg").textContent = `x${b.fixedDamage ? 1 : swordDamage()}`;
    const dmgChip = $("hud-dmg").parentElement;
    if (dmgChip) dmgChip.title = b.fixedDamage ? "Fixed 1 damage per correct flip (boss / bonus fight)" : "Weapon damage per correct flip";
    $("hud-armor").textContent = String(state.armor);
    const combo = $("hud-combo");
    combo.textContent = `COMBO ${b.combo}`;
    combo.classList.toggle("is-hot", b.combo >= 3);
    if (bump) pulseClass(combo, "bump", 340);
  }

  function updateHandButtons() {
    const b = battle;
    const flip = $("btn-flip"), prev = $("btn-prev"), next = $("btn-next");
    if (!flip || !prev || !next) return;
    const c = b && b.hand[b.selected];
    const can = canAct() && !!c && c.state === "idle";
    flip.disabled = !can;
    prev.disabled = !canAct();
    next.disabled = !canAct();
  }

  function cardClassFor(c, i, selected) {
    const cls = ["fcard", "hand-card"];
    if (i === selected && c.state === "idle") cls.push("is-selected");
    if (c.state === "correct") cls.push("is-flipped", "is-correct");
    if (c.state === "wrong") cls.push("is-flipped", "is-wrong");
    return cls.join(" ");
  }

  function renderHand() {
    const b = battle;
    if (!b) return;
    const hand = $("hand");
    hand.innerHTML = b.hand.map((c, i) =>
      `<button type="button" class="${cardClassFor(c, i, b.selected)}" data-idx="${i}" aria-label="Card ${i + 1} of ${b.hand.length}" aria-pressed="${i === b.selected}">${cardInnerHTML(c.word, { hideEmoji: true })}</button>`
    ).join("");
    updateHandButtons();
  }

  function paintHand() {
    const b = battle;
    if (!b) return;
    const cards = $("hand").children;
    for (let i = 0; i < cards.length; i++) {
      const el = cards[i], c = b.hand[i];
      if (!c) continue;
      const selected = i === b.selected && c.state === "idle";
      el.className = cardClassFor(c, i, b.selected);
      el.setAttribute("aria-pressed", selected ? "true" : "false");
    }
    updateHandButtons();
  }

  function buildNextDemand() {
    const b = battle;
    if (!b) return;
    let target = null;
    if (b.plan && b.plan.length) {
      target = b.plan.shift();
    } else {
      if (!b.deck.length) {
        b.deck = shuffled(b.pool);
        if (b.deck.length > 1 && b.deck[b.deck.length - 1].id === b.lastWordId) {
          const j = Math.floor(Math.random() * (b.deck.length - 1));
          const tmp = b.deck[b.deck.length - 1];
          b.deck[b.deck.length - 1] = b.deck[j];
          b.deck[j] = tmp;
        }
      }
      target = b.deck.pop();
    }
    if (!target) return;
    b.lastWordId = target.id;
    b.demandWord = target;
    const handN = Math.min(b.handSize, b.pool.length);
    const distractors = shuffled(b.pool.filter(w => w.id !== target.id)).slice(0, Math.max(0, handN - 1));
    b.hand = shuffled([target].concat(distractors)).map(w => ({ word: w, state: "idle" }));
    b.selected = 0;
    $("demand-text").textContent = target.en;
    const bubble = $("demand-bubble");
    bubble.classList.remove("is-pop");
    void bubble.offsetWidth;
    bubble.classList.add("is-pop");
    renderHand();
  }

  function startBattle(level, opts) {
    if (!level || !state.hero) return;
    const o = opts || {};
    closeOverlays();
    const isBonus = !!o.isBonus;
    const parent = isBonus ? (o.parent || level) : null;
    const baseLevel = isBonus ? parent : level;
    const pool = poolForLevel(baseLevel);
    const handSize = isBonus ? D.BONUS_HAND : (level.hand || 4);
    const monster = isBonus ? D.BONUS_MONSTER : level.monster;
    const maxMonsterHp = isBonus ? D.BONUS_HP : monsterHpFor(level);
    const maxHearts = maxHp();
    const hero = ART.heroById(state.hero);
    const fixedDamage = isBonus || baseLevel.kind === "boss";
    const isBoss = !isBonus && baseLevel.kind === "boss";
    const bossPlan = isBoss ? buildBossPlan(pool, maxMonsterHp) : null;
    battle = {
      token: ++battleToken,
      level: baseLevel, isBonus, parent, pool, handSize, monster, hero, fixedDamage,
      plan: bossPlan, planTotal: bossPlan ? bossPlan.length : 0,
      hearts: maxHearts, maxHearts,
      monsterHp: maxMonsterHp, monsterMaxHp: maxMonsterHp,
      combo: 0, maxCombo: 0, correctCount: 0, wrongCount: 0,
      selected: 0, hand: [], demandWord: null, deck: [], lastWordId: null,
      locked: true, over: false, ended: false, missed: []
    };
    const b = battle;
    const heroFighter = $("hero-fighter"), monsterFighter = $("monster-fighter"), arena = $("arena");
    $("hud-act").textContent = isBonus ? "BONUS" : `ACT ${ROMAN[baseLevel.act] || baseLevel.act}`;
    $("hud-level-title").textContent = isBonus ? `Bonus · ${baseLevel.title}` : baseLevel.title;
    $("battle-hero-name").textContent = hero.name;
    $("battle-hero-role").textContent = hero.role;
    heroFighter.className = "hero-fighter";
    heroFighter.innerHTML = ART.heroSVG(hero.id, { sword: state.sword, armor: state.armor });
    monsterFighter.className = "monster-fighter";
    monsterFighter.innerHTML = ART.monsterSVG(monster.type, monster.palette, { boss: !isBonus && baseLevel.kind === "boss", label: monster.name });
    $("monster-name").textContent = monster.name;
    $("monster-hp").classList.toggle("is-boss", !isBonus && baseLevel.kind === "boss");
    $("demand-text").textContent = "…";
    $("demand-bubble").classList.remove("is-pop");
    $("slash-layer").innerHTML = "";
    $("fx-layer").innerHTML = "";
    arena.classList.remove("is-danger", "is-shaking", "is-victory", "is-enraged");
    b.enragedShown = false;
    renderHearts();
    renderMonsterHp();
    paintChips(false);

    const intro = $("battle-intro");
    $("battle-intro-tag").textContent = isBonus ? "Bonus Encounter" : baseLevel.kind === "boss" ? `Boss Fight · Act ${ROMAN[baseLevel.act] || baseLevel.act}` : `Level ${baseLevel.n} · ${baseLevel.ru}`;
    $("battle-intro-title").textContent = monster.name;
    $("battle-intro-sub").textContent = isBonus
      ? "A Treasure Specter guards a forge-spark. Two clean hits claim it — weapon upgrades do not apply in bonus fights."
      : (isBoss
        ? `Boss armor takes 1 damage per right flip — ${maxMonsterHp} HP means ${maxMonsterHp} questions: ${maxMonsterHp - bossRepeatCount(maxMonsterHp)} unique words plus ${bossRepeatCount(maxMonsterHp)} repeat${bossRepeatCount(maxMonsterHp) === 1 ? "" : "s"} from the ${pool.length}-word pool.`
        : baseLevel.tagline);
    intro.hidden = false;
    intro.classList.remove("is-leaving");
    void intro.offsetWidth;
    showScreen("battle");
    buildNextDemand();
    SFX.play(isBonus || baseLevel.kind === "boss" ? "spark" : "intro");
    setTimeout(() => {
      if (battle !== b) return;
      intro.classList.add("is-leaving");
      SFX.play("go");
      setTimeout(() => {
        if (battle !== b) return;
        intro.hidden = true;
        intro.classList.remove("is-leaving");
        b.locked = false;
        paintHand();
      }, 260);
    }, 900);
  }

  function moveSelection(dir) {
    const b = battle;
    if (!canAct()) return;
    const n = b.hand.length;
    for (let k = 1; k <= n; k++) {
      const idx = (b.selected + dir * k + n * 2) % n;
      if (b.hand[idx].state === "idle") {
        if (idx !== b.selected) {
          b.selected = idx;
          paintHand();
          SFX.play("swap");
        }
        return;
      }
    }
  }

  function onHandClick(idx) {
    const b = battle;
    if (!b || !b.hand[idx] || !canAct()) return;
    const c = b.hand[idx];
    const el = $("hand").children[idx];
    if (c.state !== "idle") {
      pulseClass(el, "is-shake", 360);
      SFX.play("nope");
      return;
    }
    if (idx === b.selected) {
      flipSelected();
    } else {
      b.selected = idx;
      paintHand();
      SFX.play("swap");
    }
  }

  function flipSelected() {
    const b = battle;
    if (!canAct()) return;
    const c = b.hand[b.selected];
    if (!c || c.state !== "idle") {
      const el = $("hand").children[b.selected];
      pulseClass(el, "is-shake", 360);
      SFX.play("nope");
      return;
    }
    if (c.word.id === b.demandWord.id) resolveCorrect(b.selected);
    else resolveWrong(b.selected);
  }

  function syncArenaMood(b) {
    const arena = $("arena");
    if (!arena || !b) return;
    const low = b.monsterHp > 0 && b.monsterHp <= Math.ceil(b.monsterMaxHp * 0.25);
    const was = arena.classList.contains("is-enraged");
    arena.classList.toggle("is-enraged", low);
    if (low && !was && !b.enragedShown) {
      b.enragedShown = true;
      addFx(`<div class="combo-pop enraged" style="--x:74%;--y:20%">ENRAGED!</div>`, 950);
    }
  }

  function resolveCorrect(idx) {
    const b = battle;
    if (!b) return;
    const c = b.hand[idx];
    if (!c || c.state !== "idle") return;
    const word = c.word;
    b.locked = true;
    c.state = "correct";
    b.combo++;
    b.correctCount++;
    b.maxCombo = Math.max(b.maxCombo, b.combo);
    state.correctWords[word.id] = true;
    state.stats.totalCorrect++;
    state.stats.maxCombo = Math.max(state.stats.maxCombo || 0, b.maxCombo);
    saveState();
    paintHand();
    paintChips(true);
    const heroFighter = $("hero-fighter"), monsterFighter = $("monster-fighter"), arena = $("arena");
    pulseClass(heroFighter, "is-slashing", 540);
    SFX.play("shoot");
    const color = FX_COLORS[Math.floor(Math.random() * FX_COLORS.length)];
    setTimeout(() => {
      if (battle !== b) return;
      spawnSlash();
    }, 50);
    setTimeout(() => {
      if (battle !== b) return;
      SFX.play("hit");
      if (b.combo >= 3) SFX.play("combo", Math.min(b.combo, 10));
      const dmg = b.fixedDamage ? 1 : swordDamage();
      b.monsterHp = Math.max(0, b.monsterHp - dmg);
      renderMonsterHp();
      syncArenaMood(b);
      pulseClass(monsterFighter, "is-hit", 480);
      pulseClass(arena, "is-shaking", 420);
      burstFX({ dmg, word, color, killed: b.monsterHp <= 0, combo: b.combo });
      checkAchievements();
    }, 140);
    setTimeout(() => {
      if (battle !== b) return;
      if (b.monsterHp <= 0) {
        startMonsterDeath(b);
        return;
      }
      b.locked = false;
      buildNextDemand();
      paintHand();
    }, 660);
  }

  function resolveWrong(idx) {
    const b = battle;
    if (!b) return;
    const c = b.hand[idx];
    if (!c || c.state !== "idle") return;
    const word = c.word;
    b.locked = true;
    c.state = "wrong";
    b.combo = 0;
    b.wrongCount++;
    state.stats.totalWrong++;
    if (!b.missed.some(w => w.id === word.id)) b.missed.push(word);
    saveState();
    SFX.play("nope");
    paintHand();
    paintChips(true);
    const heroFighter = $("hero-fighter"), monsterFighter = $("monster-fighter"), arena = $("arena");
    setTimeout(() => {
      if (battle !== b) return;
      pulseClass(monsterFighter, "is-attacking", 620);
    }, 150);
    setTimeout(() => {
      if (battle !== b) return;
      b.hearts = Math.max(0, b.hearts - 1);
      renderHearts(b.hearts);
      SFX.play("hit");
      SFX.play("danger");
      pulseClass(heroFighter, "is-hurt", 640);
      pulseClass(arena, "is-danger", 580);
      spawnHurtBurst();
    }, 300);
    setTimeout(() => {
      if (battle !== b) return;
      if (b.hearts <= 0) {
        startHeroDeath(b);
        return;
      }
      const n = b.hand.length;
      for (let k = 1; k <= n; k++) {
        const j = (idx + k) % n;
        if (b.hand[j].state === "idle") { b.selected = j; break; }
      }
      b.locked = false;
      paintHand();
    }, 760);
  }

  function spawnSlash() {
    const b = battle;
    const layer = $("slash-layer");
    if (!b || !layer) return;
    const weapon = (b.hero && b.hero.weapon) || "sword";
    const color = FX_COLORS[Math.floor(Math.random() * FX_COLORS.length)];
    const secondary = FX_COLORS[Math.floor(Math.random() * FX_COLORS.length)];

    if (weapon === "staff") {
      // Mage: arcane bolt + spinning rune circle around the monster.
      layer.innerHTML = `<svg viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">
        <path class="slash-stroke slash-glow" d="M245 405 Q470 175 725 330" pathLength="1000" stroke="${color}" vector-effect="non-scaling-stroke"/>
        <path class="slash-stroke slash-mid" d="M245 405 Q470 175 725 330" pathLength="1000" stroke="${color}" vector-effect="non-scaling-stroke"/>
        <path class="slash-stroke slash-core" d="M245 405 Q470 175 725 330" pathLength="1000" stroke="#ffffff" vector-effect="non-scaling-stroke"/>
        <g class="spell-ring">
          <circle cx="725" cy="330" r="66" fill="none" stroke="${color}" stroke-width="5" stroke-dasharray="18 14"/>
          <circle cx="725" cy="330" r="104" fill="none" stroke="${secondary}" stroke-width="3" stroke-dasharray="6 16"/>
          <path d="M725 276 l13 33 35 4 -26 23 8 35 -30 -18 -30 18 8 -35 -26 -23 35 -4 z" fill="none" stroke="#ffffff" stroke-width="3"/>
        </g>
        <circle class="slash-dot" cx="725" cy="330" r="20" fill="${color}" opacity=".8"/>
      </svg>`;
      setTimeout(() => {
        if (battle === b && layer) layer.innerHTML = "";
      }, 800);
      return;
    }

    if (weapon === "bow") {
      // Archer: a glowing arrow streaks from bow to monster with a trailing line.
      const ang = Math.atan2(330 - 420, 725 - 245) * 180 / Math.PI;
      layer.innerHTML = `<svg viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">
        <path class="slash-stroke slash-glow" d="M250 420 L715 333" pathLength="1000" stroke="${color}" vector-effect="non-scaling-stroke"/>
        <path class="slash-stroke slash-mid" d="M250 420 L715 333" pathLength="1000" stroke="${color}" vector-effect="non-scaling-stroke"/>
        <g>
          <animateTransform attributeName="transform" type="translate" values="245 420; 725 330" dur="0.28s" fill="freeze"/>
          <g transform="rotate(${ang.toFixed(1)})">
            <path d="M-10 0 L58 0" stroke="${color}" stroke-width="10" stroke-linecap="round"/>
            <path d="M68 0 l-20 -12 v24 z" fill="#ffffff"/>
            <path d="M-10 0 l18 -9 M-10 0 l18 9" stroke="${secondary}" stroke-width="5" stroke-linecap="round"/>
            <path d="M60 0 L82 0" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity=".8"/>
          </g>
        </g>
        <circle class="slash-dot" cx="725" cy="330" r="15" fill="${color}" opacity=".8"/>
      </svg>`;
      setTimeout(() => {
        if (battle === b && layer) layer.innerHTML = "";
      }, 800);
      return;
    }

    const variant = SLASH_VARIANTS[Math.floor(Math.random() * SLASH_VARIANTS.length)];
    let paths = "";
    variant.paths.forEach((d, i) => {
      const c = i === 0 ? color : secondary;
      const delay = i === 0 ? "" : ' style="animation-delay:.06s"';
      paths += `<path class="slash-stroke slash-glow" d="${d}" pathLength="1000" stroke="${c}" vector-effect="non-scaling-stroke"${delay}/>`;
      paths += `<path class="slash-stroke slash-mid" d="${d}" pathLength="1000" stroke="${c}" vector-effect="non-scaling-stroke"${delay}/>`;
      paths += `<path class="slash-stroke slash-core" d="${d}" pathLength="1000" stroke="#ffffff" vector-effect="non-scaling-stroke"${delay}/>`;
    });
    const cx = 70 + Math.random() * 14, cy = 34 + Math.random() * 20;
    layer.innerHTML = `<svg viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">${paths}<circle class="slash-dot" cx="${(cx * 10).toFixed(0)}" cy="${(cy * 6).toFixed(0)}" r="16" fill="#ffffff" opacity=".9"/></svg>`;
    setTimeout(() => {
      if (battle === b && layer) layer.innerHTML = "";
    }, 780);
  }

  function addFx(html, ms) {
    const layer = $("fx-layer");
    if (!layer) return;
    layer.insertAdjacentHTML("beforeend", html);
    const el = layer.lastElementChild;
    if (ms) setTimeout(() => { if (el && el.parentNode) el.remove(); }, ms);
  }

  function spawnSparks(o) {
    const colors = o.colors || ["#ffffff", "#5ff0ff"];
    const count = Math.max(4, Math.round(o.count * (LOW_POWER ? 0.55 : 1)));
    for (let i = 0; i < count; i++) {
      const px = o.xRange ? o.xRange[0] + Math.random() * (o.xRange[1] - o.xRange[0]) : o.x + (Math.random() - 0.5) * 10;
      const py = o.yRange ? o.yRange[0] + Math.random() * (o.yRange[1] - o.yRange[0]) : o.y + (Math.random() - 0.5) * 10;
      const ang = Math.random() * Math.PI * 2;
      const dist = (o.spread || 90) * (0.35 + Math.random() * 0.85);
      const dx = Math.cos(ang) * dist;
      const dy = Math.sin(ang) * dist - 20;
      const size = 4 + Math.random() * 7;
      const color = colors[Math.floor(Math.random() * colors.length)];
      const dur = 0.45 + Math.random() * 0.45;
      addFx(`<span class="fx-spark" style="--x:${px.toFixed(1)}%;--y:${py.toFixed(1)}%;--dx:${dx.toFixed(0)}px;--dy:${dy.toFixed(0)}px;--size:${size.toFixed(1)}px;--color:${color};--dur:${dur.toFixed(2)}s;--rot:${(Math.random() * 360).toFixed(0)}deg"></span>`, 1050);
    }
  }

  function burstFX(o) {
    const x = 67 + Math.random() * 9;
    const y = 36 + Math.random() * 12;
    addFx(`<div class="dmg-pop" style="--x:${x.toFixed(1)}%;--y:${(y - 8).toFixed(1)}%;--color:${o.color}">-${o.dmg}</div>`, 1000);
    if (o.word) addFx(`<div class="slash-word" style="--x:${(x - 7).toFixed(1)}%;--y:${(y - 21).toFixed(1)}%;--color:${o.color}">${esc(o.word.ru.toUpperCase())}!</div>`, 950);
    addFx(`<div class="fx-shock" style="--x:${x.toFixed(1)}%;--y:${(y + 5).toFixed(1)}%;--color:${o.color}"></div>`, 650);
    if (o.combo >= 3 && o.combo % 3 === 0) addFx(`<div class="combo-pop" style="--x:74%;--y:29%">COMBO ×${o.combo}</div>`, 900);
    spawnSparks({ count: o.killed ? 28 : 16, x, y, spread: o.killed ? 145 : 105, colors: [o.color, "#ffffff", "#ffd166"] });
  }

  function spawnHurtBurst() {
    spawnSparks({ count: 10, xRange: [10, 26], yRange: [40, 74], spread: 70, colors: ["#ff5a72", "#ffb3c0", "#ffffff"] });
  }

  function startMonsterDeath(b) {
    b.ended = true;
    b.over = true;
    b.locked = true;
    const mf = $("monster-fighter"), arena = $("arena");
    mf.classList.remove("is-hit", "is-attacking");
    mf.classList.add("is-dead");
    pulseClass(arena, "is-victory", 760);
    SFX.play("boom");
    addFx(`<div class="death-ring" style="--x:73%;--y:47%;--color:#ffd166"></div>`, 820);
    addFx(`<div class="death-ring" style="--x:73%;--y:47%;--color:#5ff0ff"></div>`, 820);
    spawnSparks({ count: 36, x: 73, y: 48, spread: 165, colors: ["#ffd166", "#ff5ce1", "#5ff0ff", "#ffffff"] });
    updateHandButtons();
    setTimeout(() => { if (battle === b) finishBattleVictory(b); }, 850);
  }

  function nextUnlockText(parent) {
    const n = nextLevel(parent);
    return n ? ` Next stop: ${n.title}.` : "";
  }

  function finishBattleVictory(b) {
    if (battle !== b) return;
    if (b.isBonus) {
      finishBonusVictory(b);
      return;
    }
    const level = b.level;
    const lost = b.maxHearts - b.hearts;
    const stars = lost === 0 ? 3 : lost <= 2 ? 2 : 1;
    const prev = state.cleared[level.id];
    state.cleared[level.id] = {
      stars: Math.max(prev ? prev.stars : 0, stars),
      bestCombo: Math.max(prev ? prev.bestCombo : 0, b.maxCombo)
    };
    state.stats.fightsWon++;
    saveState();
    publishScore();
    const canBonus = stars === 3 && !state.bonusClaimed[level.id] && (state.sword < D.MAX_SWORD || state.armor < D.MAX_ARMOR);
    const maxedGear = state.sword >= D.MAX_SWORD && state.armor >= D.MAX_ARMOR;
    const next = nextLevel(level);
    const nextId = next ? next.id : null;
    victoryContext = { levelId: level.id, nextId, stars, canBonus };
    checkAchievements();
    $("victory-kicker").textContent = level.kind === "boss" ? "Boss Vanquished" : "Level Clear";
    $("victory-title").textContent = level.kind === "boss" ? `${level.title.replace(/^Boss · /, "")} defeated!` : `${level.title} cleared!`;
    let line = level.clearLine || "The path ahead opens.";
    if (stars === 3 && maxedGear) line += " Your weapon and armor are already legendary — the dungeon has nothing left to forge.";
    else if (stars === 3 && state.bonusClaimed[level.id]) line += " The Treasure Specter's reward for this level has already been claimed.";
    $("victory-line").textContent = line;
    $("victory-stars").innerHTML = [0, 1, 2].map(i =>
      `<span class="big-star${i < stars ? " on" : ""}" style="animation-delay:${(0.12 + i * 0.16).toFixed(2)}s">${ART.icon("star")}</span>`
    ).join("");
    $("victory-stats").innerHTML = [
      [`${stars}/3`, "Stars"],
      [String(b.maxCombo), "Best combo"],
      [String(b.correctCount), "Correct flips"],
      [`${b.hearts}/${b.maxHearts}`, "Hearts left"]
    ].map(([v, l]) => `<div class="stat"><b>${esc(v)}</b><small>${esc(l)}</small></div>`).join("");
    $("victory-bonus-box").hidden = !canBonus;
    $("btn-victory-next").hidden = !nextId;
    $("btn-victory-next").textContent = "Next level →";
    SFX.play("win");
    openOverlay("overlay-victory");
  }

  function pickUpgradeKind() {
    const canSword = state.sword < D.MAX_SWORD;
    const canArmor = state.armor < D.MAX_ARMOR;
    if (!canSword && !canArmor) return "legendary";
    if (!canSword) return "armor";
    if (!canArmor) return "sword";
    if (state.sword < state.armor) return "sword";
    if (state.armor < state.sword) return "armor";
    return Math.random() < 0.5 ? "sword" : "armor";
  }

  function finishBonusVictory(b) {
    const parent = b.parent || b.level;
    const kind = pickUpgradeKind();
    let title, text, iconHTML;
    if (kind === "sword") {
      state.sword = Math.min(D.MAX_SWORD, state.sword + 1);
      iconHTML = ART.icon(b.hero.weapon === "staff" ? "star" : "sword");
      const ww = b.hero.weaponWord;
      const WW = ww.charAt(0).toUpperCase() + ww.slice(1);
      title = state.sword >= D.MAX_SWORD ? `Legendary ${ww} forged!` : `${WW} upgraded to Lv ${state.sword}!`;
      text = `${b.hero.name}'s ${ww} burns brighter. Every correct flip now deals ${1 + state.sword} damage.`;
    } else if (kind === "armor") {
      state.armor = Math.min(D.MAX_ARMOR, state.armor + 1);
      iconHTML = ART.icon("shield");
      title = state.armor >= D.MAX_ARMOR ? "Legendary armor forged!" : `Armor upgraded to Lv ${state.armor}!`;
      text = `Runes knit around ${b.hero.name}'s shoulders. You now start every fight with ${maxHp()} hearts.`;
    } else {
      iconHTML = ART.icon("star");
      title = "Already legendary!";
      text = "Your weapon and armor are both at maximum level — the Treasure Specter bows to you and dissolves into sparks.";
    }
    state.bonusClaimed[parent.id] = kind;
    state.stats.fightsWon++;
    saveState();
    publishScore();
    const next = nextLevel(parent);
    const nextId = next ? next.id : null;
    rewardContext = { parentId: parent.id, kind, nextId };
    checkAchievements();
    $("reward-kicker").textContent = "Bonus Cleared · Forge Reward";
    $("reward-icon").innerHTML = iconHTML;
    $("reward-hero").innerHTML = ART.heroSVG(b.hero.id, { sword: state.sword, armor: state.armor });
    $("reward-title").textContent = title;
    $("reward-text").textContent = `${text} The Treasure Specter dissolves into golden sparks.`;
    $("btn-reward-next").hidden = !nextId;
    $("btn-reward-next").textContent = "Next level →";
    SFX.play("win");
    openOverlay("overlay-reward");
  }

  function startHeroDeath(b) {
    b.ended = true;
    b.over = true;
    b.locked = true;
    state.stats.deaths = (state.stats.deaths || 0) + 1;
    saveState();
    const hf = $("hero-fighter");
    hf.classList.remove("is-hurt", "is-slashing");
    void hf.offsetWidth;
    hf.classList.add("is-defeated");
    SFX.play("lose");
    retryPlan = b.isBonus ? { isBonus: true, level: b.level, parent: b.parent } : { isBonus: false, level: b.level };
    checkAchievements();
    updateHandButtons();
    setTimeout(() => {
      if (battle !== b) return;
      $("death-kicker").textContent = b.isBonus ? "Bonus Defeat" : "Defeated";
      $("death-title").textContent = b.isBonus
        ? "The Treasure Specter slips away..."
        : (state.stats.deaths <= 1 ? "You fell — and that's okay." : "You fell — rise again.");
      $("death-text").textContent = b.isBonus
        ? "The Specter escapes with its forge-spark — this time. Try the bonus fight again, or return to the map. The level stays cleared."
        : "Every Wordrunner falls in the Glitch Dungeon; it is how the words stick. Nothing you learned is lost, and you can retry this fight right away.";
      $("death-stats").innerHTML = [
        [String(b.correctCount), "Correct flips"],
        [String(b.maxCombo), "Best combo"],
        [`${b.monsterHp}/${b.monsterMaxHp}`, "Monster HP left"],
        [`${correctWordCount()}/${D.WORDS.length}`, "Words mastered"]
      ].map(([v, l]) => `<div class="stat"><b>${esc(v)}</b><small>${esc(l)}</small></div>`).join("");
      const unique = [];
      b.missed.forEach(w => { if (!unique.some(u => u.id === w.id)) unique.push(w); });
      if (b.demandWord && !unique.some(u => u.id === b.demandWord.id)) unique.push(b.demandWord);
      const show = unique.slice(0, 10);
      $("death-words").innerHTML = `<h4>Words to remember</h4><div class="word-chips">${show.map(w =>
        `<span class="word-chip">${esc(w.ru)} <small>${esc(w.en)}</small></span>`
      ).join("")}</div>`;
      openOverlay("overlay-death");
    }, 700);
  }

  function requestLeaveBattle() {
    if (!battle) { enterMap(); return; }
    if (battle.locked && !battle.over && !battle.ended) {
      toast("Hold on — finish the current strike first!");
      return;
    }
    openConfirm("Leave this battle?", "Any progress in this fight will be lost. Words you already answered correctly stay mastered.", "Leave battle", () => {
      enterMap();
      SFX.play("click");
    });
  }

  // ===================================================================
  // Event wiring
  // ===================================================================
  function overlayVisible(id) {
    const el = $(id);
    return !!el && !el.hidden;
  }

  function onKeyDown(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const key = e.key;
    const isSpace = key === " " || key === "Spacebar" || e.code === "Space";
    const isLeft = key === "ArrowLeft";
    const isRight = key === "ArrowRight";
    const isEsc = key === "Escape";

    if (overlayVisible("overlay-confirm")) {
      if (isEsc) { e.preventDefault(); $("btn-confirm-no").click(); }
      return;
    }
    if (overlayVisible("overlay-reset")) {
      if (isEsc) { e.preventDefault(); cancelResetFlow(); }
      return;
    }
    if (overlayVisible("overlay-settings")) {
      if (isEsc) { e.preventDefault(); $("btn-settings-close").click(); }
      return;
    }
    if (overlayVisible("overlay-how")) {
      if (isEsc) { e.preventDefault(); $("btn-how-close").click(); }
      return;
    }
    if (overlayVisible("overlay-ach")) {
      if (isEsc) { e.preventDefault(); $("btn-ach-close").click(); }
      return;
    }
    if (overlayVisible("overlay-leaders")) {
      if (isEsc) { e.preventDefault(); $("btn-leaders-close").click(); }
      return;
    }
    if (overlayVisible("overlay-brief")) {
      if (isEsc) { e.preventDefault(); $("brief-back").click(); }
      return;
    }
    if (overlayVisible("overlay-victory") || overlayVisible("overlay-reward") || overlayVisible("overlay-death")) {
      if (isEsc) { e.preventDefault(); enterMap(); }
      return;
    }
    if (currentScreen === "battle") {
      if (!battle) return;
      if (isLeft) { e.preventDefault(); moveSelection(-1); }
      else if (isRight) { e.preventDefault(); moveSelection(1); }
      else if (isSpace) { e.preventDefault(); if (!e.repeat) flipSelected(); }
      else if (isEsc) { e.preventDefault(); requestLeaveBattle(); }
      return;
    }
    if (currentScreen === "study") {
      if (isLeft) { e.preventDefault(); if (!e.repeat) studyGo(-1); }
      else if (isRight) { e.preventDefault(); if (!e.repeat) studyGo(1); }
      else if (isSpace) { e.preventDefault(); if (!e.repeat) toggleStudyFlip(); }
      else if (isEsc) { e.preventDefault(); enterMap(); }
      return;
    }
    if (currentScreen === "map") {
      if (isLeft) { e.preventDefault(); setMapPage(mapPage - 1); }
      else if (isRight) { e.preventDefault(); setMapPage(mapPage + 1); }
      return;
    }
    if (currentScreen === "story" && isRight && !e.repeat && e.target && e.target.tagName !== "INPUT") {
      e.preventDefault();
      advanceStory();
    }
  }

  const RESET_PHRASE = "I agree to delete";

  function openSettings() {
    const zone = $("danger-zone");
    if (zone) zone.open = false;
    openOverlay("overlay-settings");
  }

  function syncResetPhrase() {
    const input = $("reset-phrase");
    const next = $("btn-reset-next");
    const status = $("reset-error");
    if (!input || !next) return;
    const raw = input.value.trim();
    const ok = raw === RESET_PHRASE;
    next.disabled = !ok;
    if (status) {
      status.classList.toggle("is-ok", ok);
      status.textContent = !raw ? "" : ok ? "Phrase matched. Continue to the final confirmation." : "Phrase does not match yet.";
    }
  }

  function openResetFlow() {
    SFX.play("click");
    const input = $("reset-phrase");
    if (input) input.value = "";
    syncResetPhrase();
    openOverlay("overlay-reset");
    if (input) {
      try { input.focus(); } catch (e) { /* ignore */ }
    }
  }

  function cancelResetFlow() {
    SFX.play("click");
    openSettings();
  }

  function resetAllProgress() {
    const keepName = state.name, keepKey = state.playerKey;
    state = defaultState();
    state.name = keepName;
    state.playerKey = keepKey;
    saveState();
    publishScore();
    battleToken++;
    battle = null;
    victoryContext = null;
    rewardContext = null;
    retryPlan = null;
    heroFlowMode = "new";
    heroChoice = null;
    storyReplay = false;
    heroPanelSig = "";
    closeOverlays();
    renderStory(0);
    showScreen("story");
    SFX.play("rewind");
  }

  function bindEvents() {
    $("story-next").addEventListener("click", advanceStory);
    $("story-skip").addEventListener("click", finishStory);
    const playerName = $("player-name");
    if (playerName) {
      playerName.addEventListener("input", () => {
        playerName.classList.remove("is-invalid");
        const hint = $("name-hint");
        if (hint && cleanName(playerName.value)) hint.textContent = "Your name and level appear on the Players leaderboard.";
      });
      playerName.addEventListener("keydown", e => {
        if (e.key === "Enter") { e.preventDefault(); advanceStory(); }
      });
    }

    $("hero-grid").addEventListener("click", e => {
      const btn = e.target.closest(".hero-choice");
      if (!btn) return;
      heroChoice = btn.dataset.hero;
      SFX.play("click");
      paintHeroSelection();
    });
    $("btn-hero-confirm").addEventListener("click", confirmHero);
    $("btn-blade-go").addEventListener("click", () => {
      SFX.play("go");
      enterMap();
      if (clearedCount() === 0) toast("Pick a glowing node to begin your first fight.");
    });

    $("btn-brand").addEventListener("click", () => {
      SFX.play("click");
      if (currentScreen === "battle" && battle) { requestLeaveBattle(); return; }
      if (state.hero) { enterMap(); return; }
      if (!state.seenIntro) { storyReplay = false; renderStory(0); showScreen("story"); }
      else { heroFlowMode = "new"; heroChoice = null; renderHeroSelect(); showScreen("hero"); }
    });
    $("btn-map").addEventListener("click", () => {
      if (currentScreen === "battle") { requestLeaveBattle(); return; }
      if (currentScreen === "study") { SFX.play("click"); enterMap(); }
    });
    $("btn-how").addEventListener("click", () => { SFX.play("click"); openOverlay("overlay-how"); });
    $("btn-how-close").addEventListener("click", () => { SFX.play("click"); closeOverlays(); });

    $("btn-study").addEventListener("click", openStudy);
    $("btn-ach").addEventListener("click", () => { SFX.play("click"); renderAchList(); openOverlay("overlay-ach"); });
    $("btn-ach-close").addEventListener("click", () => { SFX.play("click"); closeOverlays(); });
    $("btn-leaders").addEventListener("click", () => openLeaderboard(false));
    $("btn-leaders-refresh").addEventListener("click", () => { SFX.play("click"); loadLeaderboard(false); });
    $("btn-leaders-close").addEventListener("click", () => { SFX.play("click"); closeOverlays(); });
    $("btn-save-name").addEventListener("click", saveLeaderName);
    const leaderName = $("leader-name-input");
    if (leaderName) leaderName.addEventListener("keydown", e => {
      if (e.key === "Enter") { e.preventDefault(); saveLeaderName(); }
    });
    $("btn-open-settings").addEventListener("click", () => { SFX.play("click"); openSettings(); });
    $("btn-settings-close").addEventListener("click", () => { SFX.play("click"); closeOverlays(); });
    $("btn-reset").addEventListener("click", openResetFlow);
    $("btn-reset-cancel").addEventListener("click", cancelResetFlow);
    $("reset-phrase").addEventListener("input", syncResetPhrase);
    $("reset-phrase").addEventListener("keydown", e => {
      if (e.key === "Enter") {
        e.preventDefault();
        if (!$("btn-reset-next").disabled) $("btn-reset-next").click();
      }
    });
    $("btn-reset-next").addEventListener("click", () => {
      if ($("reset-phrase").value.trim() !== RESET_PHRASE) return;
      SFX.play("click");
      openConfirm("Final confirmation", "Last chance: this permanently deletes all progress on this device.", "Yes, delete everything", resetAllProgress);
    });

    $("btn-confirm-yes").addEventListener("click", () => {
      const fn = confirmAction;
      confirmAction = null;
      $("overlay-confirm").hidden = true;
      overlayOpen = false;
      if (fn) fn();
    });
    $("btn-confirm-no").addEventListener("click", () => {
      confirmAction = null;
      closeOverlays();
      SFX.play("click");
    });

    $("map-acts").addEventListener("click", e => {
      const btn = e.target.closest(".level-node");
      if (!btn) return;
      const lv = D.levelById(btn.dataset.level);
      if (lv) openBrief(lv);
    });
    $("btn-page-prev").addEventListener("click", () => setMapPage(mapPage - 1));
    $("btn-page-next").addEventListener("click", () => setMapPage(mapPage + 1));
    $("pager-dots").addEventListener("click", e => {
      const dot = e.target.closest(".pager-dot");
      if (!dot) return;
      setMapPage(Number(dot.dataset.page));
    });

    $("brief-back").addEventListener("click", () => { SFX.play("click"); briefLevelId = null; closeOverlays(); });
    $("brief-fight").addEventListener("click", () => {
      const lv = D.levelById(briefLevelId);
      if (!lv) return;
      briefLevelId = null;
      SFX.play("go");
      startBattle(lv);
    });

    $("btn-victory-map").addEventListener("click", () => { SFX.play("click"); enterMap(); });
    $("btn-victory-next").addEventListener("click", () => {
      const ctx = victoryContext;
      SFX.play("click");
      enterMap();
      if (ctx && ctx.nextId) {
        const next = D.levelById(ctx.nextId);
        if (next) openBrief(next);
      }
    });
    $("btn-bonus").addEventListener("click", () => {
      if (!victoryContext) return;
      const lv = D.levelById(victoryContext.levelId);
      if (!lv) return;
      SFX.play("go");
      startBattle(lv, { isBonus: true, parent: lv });
    });

    $("btn-reward-map").addEventListener("click", () => { SFX.play("click"); enterMap(); });
    $("btn-reward-next").addEventListener("click", () => {
      const ctx = rewardContext;
      SFX.play("click");
      enterMap();
      if (ctx && ctx.nextId) {
        const next = D.levelById(ctx.nextId);
        if (next) openBrief(next);
      }
    });

    $("btn-death-retry").addEventListener("click", () => {
      const plan = retryPlan;
      if (!plan) return;
      SFX.play("go");
      if (plan.isBonus) startBattle(plan.parent || plan.level, { isBonus: true, parent: plan.parent || plan.level });
      else startBattle(plan.level);
    });
    $("btn-death-map").addEventListener("click", () => { SFX.play("click"); enterMap(); });

    $("hand").addEventListener("click", e => {
      const el = e.target.closest(".hand-card");
      if (!el) return;
      onHandClick(Number(el.dataset.idx));
    });
    $("btn-prev").addEventListener("click", () => moveSelection(-1));
    $("btn-next").addEventListener("click", () => moveSelection(1));
    $("btn-flip").addEventListener("click", flipSelected);

    $("study-chips").addEventListener("click", e => {
      const chip = e.target.closest(".chip");
      if (!chip) return;
      setStudyFilter(chip.dataset.filter);
    });
    $("study-prev").addEventListener("click", () => studyGo(-1));
    $("study-next").addEventListener("click", () => studyGo(1));
    $("study-flip").addEventListener("click", toggleStudyFlip);
    $("study-map").addEventListener("click", () => { SFX.play("click"); enterMap(); });

    document.addEventListener("keydown", onKeyDown);
  }

  // ===================================================================
  // Boot
  // ===================================================================
  function initSoundButton() {
    const btn = $("btn-sound");
    if (!btn || typeof SFX === "undefined" || !SFX) return;
    const sync = () => {
      const muted = SFX.isMuted();
      btn.textContent = muted ? "🔇" : "🔊";
      btn.setAttribute("aria-label", muted ? "Unmute sound" : "Mute sound");
      btn.title = muted ? "Sound: off" : "Sound: on";
    };
    sync();
    btn.addEventListener("click", () => { SFX.toggle(); sync(); SFX.play("click"); });
  }

  function initDisplayControls() {
    const fsBtn = $("btn-fullscreen");
    const installBtn = $("btn-install");
    const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
    const syncFs = () => {
      if (!fsBtn) return;
      const on = !!fsEl();
      fsBtn.setAttribute("aria-pressed", on ? "true" : "false");
      fsBtn.setAttribute("aria-label", on ? "Exit fullscreen" : "Enter fullscreen");
      fsBtn.title = on ? "Exit fullscreen" : "Fullscreen";
      const label = fsBtn.querySelector(".pill-label");
      if (label) label.textContent = on ? " Exit" : " Fullscreen";
    };
    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const isStandalone = () => {
      try {
        return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
      } catch (e) { return false; }
    };
    let deferredPrompt = null;
    const showInstall = () => { if (installBtn) installBtn.hidden = isStandalone() || (!deferredPrompt && !isIOS); };
    const installHint = () => toast("Tap Share → Add to Home Screen to install Слово");

    if (fsBtn) {
      fsBtn.addEventListener("click", async () => {
        SFX.play("click");
        if (fsEl()) {
          const exit = document.exitFullscreen || document.webkitExitFullscreen;
          if (exit) { try { await exit.call(document); } catch (e) { /* ignore */ } }
          return;
        }
        const root = document.documentElement;
        const req = root.requestFullscreen || root.webkitRequestFullscreen;
        if (!req) { toast("Fullscreen isn't supported here — use Install / Add to Home Screen"); return; }
        try { await req.call(root); } catch (e) { toast("Fullscreen isn't supported here — use Install / Add to Home Screen"); }
      });
      document.addEventListener("fullscreenchange", syncFs);
      document.addEventListener("webkitfullscreenchange", syncFs);
      syncFs();
    }
    window.addEventListener("beforeinstallprompt", e => {
      e.preventDefault();
      deferredPrompt = e;
      showInstall();
    });
    window.addEventListener("appinstalled", () => {
      deferredPrompt = null;
      showInstall();
    });
    if (installBtn) {
      installBtn.addEventListener("click", async () => {
        SFX.play("click");
        if (deferredPrompt) {
          const prompt = deferredPrompt;
          deferredPrompt = null;
          showInstall();
          try {
            await prompt.prompt();
            if (prompt.userChoice) await prompt.userChoice;
          } catch (e) { /* ignore */ }
          return;
        }
        if (isIOS) installHint();
      });
      showInstall();
    }
  }

  function init() {
    if (!D || !ART) return;
    const versionEl = $("how-version");
    if (versionEl) versionEl.textContent = `Слово v${D.APP_VERSION} · Last updated ${D.APP_UPDATED}`;
    initSoundButton();
    initDisplayControls();
    initAmbient();
    bindEvents();
    renderAchCount();
    checkAchievements();
    if (!state.seenIntro || !state.name) {
      storyReplay = !!state.hero;
      renderStory(0);
      showScreen("story");
    } else if (!state.hero) {
      heroFlowMode = "new";
      heroChoice = null;
      renderHeroSelect();
      showScreen("hero");
    } else {
      enterMap();
    }
  }

  init();
})();
