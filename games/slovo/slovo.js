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
  const SCREENS = ["story", "hero", "blade", "map", "battle"];
  const canSpeak = typeof window.speechSynthesis !== "undefined" && typeof window.SpeechSynthesisUtterance !== "undefined";
  const URL_DB = "https://saraapp-7afca-default-rtdb.asia-southeast1.firebasedatabase.app";
  const LEADER_ROOT = "slovoRooms/RANK/players";
  const DUEL_ROOT = "slovoDuelRooms";
  const DUEL_LOBBY = DUEL_ROOT + "/LOBB/rooms";
  const DUEL_LOBBY_TTL = 20 * 60 * 1000;
  const DUEL_QUICK_WAIT = 8000;
  const DUEL_SAVE_KEY = "saraapp-slovo-duel-room";
  const DUEL_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const HAND_HINT_DEFAULT = '<kbd>◀</kbd> <kbd>▶</kbd> choose card <span>·</span> <kbd>Space</kbd> flip &amp; cast';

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
  let online = null;
  let duelAnimating = false;
  let duelHostDeck = null;
  let duelMenuMsg = "";
  let duelMenuBad = false;
  let duelWorking = false;
  let duelView = "menu"; // menu | private | searching | bot-offer | bot-lobby
  let duelBotOfferMsg = "";
  let botVoteId = "";
  let duelSearch = null;
  let duelQuickGen = 0;
  let duelSkipRooms = {};
  let duelLobbyEntries = {};
  let duelLobbyLoading = false;
  let duelLobbyErr = "";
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
      romanize: false,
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
    s.romanize = !!raw.romanize;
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
  // Special "All levels" choice for Duels (online vote + bot duels): every word in one mixed deck.
  const ALL_LEVEL_ID = "all";
  const ALL_DUEL_LEVEL = {
    id: ALL_LEVEL_ID, kind: "all", n: 0, act: 0,
    ru: "Все уровни", en: "All levels", title: "All levels",
    tagline: "Every word from all 32 word levels in one mixed deck — 192 words, 5 cards per hand.",
    hand: 5, hp: 14,
    monster: { type: "dragon", name: "Lexicon Dragon", palette: { a: "#ffd166", b: "#ff5ce1", glow: "#fff0b8", eye: "#170a33" } }
  };
  function isDuelLevelId(id) { return id === ALL_LEVEL_ID || (!!id && !!D.levelById(id)); }
  function duelLevelById(id) { return id === ALL_LEVEL_ID ? ALL_DUEL_LEVEL : (id ? D.levelById(id) : null); }
  function levelIndex(id) {
    const i = LEVEL_INDEX[id];
    return i == null ? -1 : i;
  }
  function isCleared(id) { return !!state.cleared[id]; }
  // Boss-gated progression:
  // - Level 1 and Boss 5 are open from a fresh start.
  // - Clearing a regular level also opens the next regular level in line
  //   (Level 1 -> Level 2 -> Level 3 -> Level 4, Level 6 -> Level 7 -> ...).
  // - Bosses unlock in order (Boss 5 -> Boss 10 -> ... -> Boss 40).
  // - Beating a boss unlocks every regular level below it, the regular level
  //   immediately after it, and the next boss.
  //   Boss 5 -> levels 2-4 + level 6 + Boss 10; Boss 10 -> levels 6-9 + level 11 + Boss 15;
  //   ... Boss 30 -> level 31 + Boss 35; Boss 35 -> levels 31-34 + level 36 + Boss 40.
  const BOSS_LEVELS = SORTED_LEVELS.filter(lv => lv.kind === "boss");
  const BOSS_INDEX = {};
  BOSS_LEVELS.forEach((lv, i) => { BOSS_INDEX[lv.id] = i; });
  function prevRegularLevel(level) {
    if (!level || level.kind !== "level" || level.n <= 1) return null;
    return SORTED_LEVELS.find(lv => lv.kind === "level" && lv.n === level.n - 1) || null;
  }
  function gateBossFor(level) {
    if (!level) return null;
    if (level.kind === "boss") {
      const bi = BOSS_INDEX[level.id];
      return bi > 0 ? BOSS_LEVELS[bi - 1] : null;
    }
    if (level.n <= 1) return null;
    const prevBoss = BOSS_LEVELS.find(b => b.n === level.n - 1);
    if (prevBoss) return prevBoss;
    return BOSS_LEVELS.find(b => b.n > level.n) || null;
  }
  function isUnlocked(level) {
    if (!level) return false;
    if (level.kind === "boss") {
      const bi = BOSS_INDEX[level.id];
      return bi == null || bi <= 0 || isCleared(BOSS_LEVELS[bi - 1].id);
    }
    if (level.n <= 1) return true;
    const prevLv = prevRegularLevel(level);
    if (prevLv && isCleared(prevLv.id)) return true;
    const prevBoss = BOSS_LEVELS.find(b => b.n === level.n - 1);
    if (prevBoss && isCleared(prevBoss.id)) return true;
    const higherBoss = BOSS_LEVELS.find(b => b.n > level.n);
    return !!higherBoss && isCleared(higherBoss.id);
  }
  function nextLevel(level) {
    const idx = levelIndex(level.id);
    for (let i = idx + 1; i < SORTED_LEVELS.length; i++) {
      if (isUnlocked(SORTED_LEVELS[i])) return SORTED_LEVELS[i];
    }
    return null;
  }
  function actById(id) { return D.ACTS.find(a => a.id === id) || D.ACTS[0]; }
  function wordsForLevel(level) {
    return (level.words || []).map(id => D.WORD_BY_ID[id]).filter(Boolean);
  }
  function poolForLevel(level) {
    if (!level) return [];
    if (level.kind === "all") return D.WORDS.slice();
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
    silent_breaker: () => !!state.cleared.b4,
    sky_breaker: () => !!state.cleared.b5,
    first_word: () => !!state.cleared.b6,
    star_archivist: () => !!state.cleared.b7,
    last_word: () => !!state.cleared.b8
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
    $("btn-map").hidden = name !== "battle";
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
  let pendingPlayAfterStory = false;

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
    const playAfter = pendingPlayAfterStory;
    pendingPlayAfterStory = false;
    if (state.hero) {
      enterMap();
      if (playAfter) playNextLevel();
    } else {
      heroFlowMode = "new";
      heroChoice = null;
      renderHeroSelect();
      showScreen("hero");
    }
  }

  function playNextLevel() {
    if (!state.hero) {
      heroFlowMode = "new";
      heroChoice = null;
      renderHeroSelect();
      showScreen("hero");
      return;
    }
    if (!state.seenIntro) {
      pendingPlayAfterStory = true;
      storyReplay = true;
      renderStory(0);
      showScreen("story");
      return;
    }
    const id = nextLevelId() || (SORTED_LEVELS[SORTED_LEVELS.length - 1] || {}).id;
    const lv = id ? D.levelById(id) : null;
    if (lv) openBrief(lv);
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
  const ROMAN = { 1: "I", 2: "II", 3: "III", 4: "IV", 5: "V", 6: "VI", 7: "VII", 8: "VIII" };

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
    let lastCleared = -1;
    SORTED_LEVELS.forEach((lv, i) => { if (isCleared(lv.id)) lastCleared = i; });
    for (let i = lastCleared + 1; i < SORTED_LEVELS.length; i++) {
      const lv = SORTED_LEVELS[i];
      if (isUnlocked(lv) && !isCleared(lv.id)) return lv.id;
    }
    for (const lv of SORTED_LEVELS) {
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
            <span class="node-top"><span class="node-num">${num}</span><span class="node-act-ru">${esc(lv.ru)}${lv.tr && state.romanize ? ` · <span class="node-roman">${esc(lv.tr)}</span>` : ""} · ${esc(lv.en)}</span></span>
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
    duelAnimating = false;
    resetDuelChrome();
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
      const gate = gateBossFor(level);
      const prev = prevRegularLevel(level);
      if (prev && gate) toast(`Locked — clear Level ${prev.n} or defeat ${gate.title} first.`);
      else if (prev) toast(`Locked — clear Level ${prev.n} first.`);
      else toast(gate ? `Locked — defeat ${gate.title} first.` : "Locked for now.");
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
    const chips = preview.map(wordChipHTML).join("")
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

  function levelForWordLevel(lvl) {
    return D.LEVELS.find(l => l.kind === "level" && l.n === lvl) || null;
  }

  function ruForWordLevel(lvl) {
    const lv = levelForWordLevel(lvl);
    return lv ? lv.ru : "Words";
  }

  function studyList() {
    if (study.filter === "all") return STUDY_ORDER;
    const lvl = Number(study.filter);
    return STUDY_ORDER.filter(w => w.lvl === lvl);
  }

  function romanFor(w) {
    const t = String((w && w.tr) || "").trim();
    return t ? t.charAt(0).toUpperCase() + t.slice(1) : "";
  }

  function romanHTML(w) {
    if (!state.romanize) return "";
    const r = romanFor(w);
    return r ? `<span class="card-roman">${esc(r)}</span>` : "";
  }

  function wordChipHTML(w) {
    const roman = state.romanize ? `<em class="word-roman">${esc(romanFor(w))}</em> ` : "";
    return `<span class="word-chip">${esc(w.ru)} ${roman}<small>${esc(w.en)}</small></span>`;
  }

  function cardInnerHTML(w, opts) {
    const o = opts || {};
    const mastered = !!state.correctWords[w.id];
    return `<div class="fcard-inner">
      <div class="fcard-face front">
        ${mastered && !o.hideMastered ? '<span class="card-mastered">Mastered</span>' : ""}
        <span class="card-rune" aria-hidden="true">✦</span>
        <span class="card-word">${esc(w.ru)}</span>
        ${romanHTML(w)}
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
    study.filter = "all";
    study.index = 0;
    study.flipped = false;
    openOverlay("overlay-study");
    renderStudy();
    SFX.play("click");
  }

  function renderStudyChips() {
    let html = `<button type="button" class="chip${study.filter === "all" ? " is-active" : ""}" data-filter="all">All · ${STUDY_ORDER.length}</button>`;
    STUDY_LEVELS.forEach(lvl => {
      const lv = levelForWordLevel(lvl);
      const title = lv ? lv.title : ruForWordLevel(lvl);
      const tip = lv ? `${lv.ru} · ${lv.en}` : "";
      html += `<button type="button" class="chip${String(study.filter) === String(lvl) ? " is-active" : ""}" data-filter="${lvl}" title="${esc(tip)}">Lv ${lvl} · ${esc(title)} <span aria-hidden="true">(${STUDY_COUNTS[lvl]})</span></button>`;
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
    const wLv = levelForWordLevel(w.lvl);
    $("study-level-tag").textContent = wLv ? `Lv ${w.lvl} · ${wLv.title} · ${wLv.ru}` : `Lv ${w.lvl}`;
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
    pronounceWord(w);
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

  function pronounceWord(w) {
    if (!canSpeak || !w) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(w.ru);
      u.lang = "ru-RU";
      u.rate = 0.82;
      window.speechSynthesis.speak(u);
    } catch (e) { /* speech unavailable */ }
  }

  function speakWord(w) {
    pronounceWord(w);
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
  // Online Word Duel (turn-based, host-authoritative Firebase room)
  // slovoDuelRooms/<CODE> — rules-compatible *Rooms collection.
  // ===================================================================
  function cleanDuelCode(v) {
    return String(v == null ? "" : v).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4);
  }
  function validDuelCode(code) { return /^[A-Z0-9]{4}$/.test(code) && code !== "LOBB"; }
  function duelAgeLabel(ts) {
    if (!ts) return "just now";
    const secs = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (secs < 10) return "just now";
    if (secs < 60) return secs + "s ago";
    return Math.floor(secs / 60) + "m ago";
  }
  function validDuelLobbyEntries(raw) {
    const now = Date.now();
    return Object.keys(raw || {})
      .filter(code => validDuelCode(code))
      .map(code => {
        const e = raw[code] || {};
        return {
          code,
          hostName: cleanName(e.hostName) || "Host",
          hero: ART.HEROES.some(h => h.id === e.hero) ? e.hero : ART.HEROES[0].id,
          levelId: isDuelLevelId(e.levelId) ? e.levelId : sortedLevels()[0].id,
          quick: !!e.quick,
          createdAt: Number(e.createdAt) || 0,
          updatedAt: Number(e.updatedAt || e.createdAt) || 0
        };
      })
      .filter(e => e.updatedAt && now - e.updatedAt < DUEL_LOBBY_TTL)
      .sort((a, b) => (a.createdAt - b.createdAt) || a.code.localeCompare(b.code));
  }
  function removeDuelLobbyEntry(db, code) {
    if (!db || !validDuelCode(code)) return Promise.resolve();
    try {
      return db.ref(DUEL_LOBBY + "/" + code).remove().catch(() => {});
    } catch (e) { return Promise.resolve(); }
  }
  function syncDuelLobbyEntry(force) {
    const o = online;
    if (!o || o.role !== "host" || !o.public || !o.lobbyRef) return;
    const room = o.room || {};
    const host = room.host || {};
    const waiting = !room.game && !(room.guest && room.guest.here);
    let sig = "", entry = null;
    if (waiting) {
      const hostName = cleanName(host.name) || state.name || "Host";
      const hero = ART.HEROES.some(h => h.id === host.hero) ? host.hero : (state.hero || ART.HEROES[0].id);
      const levelId = isDuelLevelId(room.levelId) ? room.levelId : "l1";
      if (!o.lobbyCreatedAt) o.lobbyCreatedAt = Number(room.created) || Date.now();
      entry = { hostName, hero, levelId, quick: !!o.quick, createdAt: o.lobbyCreatedAt, updatedAt: Date.now() };
      sig = [hostName, hero, levelId].join("|");
    }
    if (!force && sig === o.lobbySig) return;
    o.lobbySig = sig;
    if (!entry) {
      try { o.lobbyRef.remove().catch(() => {}); } catch (e) { /* ignore */ }
      return;
    }
    try {
      o.lobbyRef.set(entry).catch(() => { o.lobbySig = ""; });
    } catch (e) { o.lobbySig = ""; }
  }
  function savedDuelRoom() {
    try {
      const v = JSON.parse(sessionStorage.getItem(DUEL_SAVE_KEY) || "null");
      if (v && validDuelCode(v.code) && (v.role === "host" || v.role === "guest")) return v;
    } catch (e) { /* ignore */ }
    return null;
  }
  function saveDuelRoom(v) {
    try {
      if (v) sessionStorage.setItem(DUEL_SAVE_KEY, JSON.stringify(v));
      else sessionStorage.removeItem(DUEL_SAVE_KEY);
    } catch (e) { /* ignore */ }
  }
  function clearDuelSaved() { saveDuelRoom(null); }
  function makeDuelCode() {
    let out = "";
    for (let i = 0; i < 4; i++) out += DUEL_CODE_CHARS[Math.floor(Math.random() * DUEL_CODE_CHARS.length)];
    return out;
  }
  function duelMonsterMaxHp(level) {
    return level.kind === "boss" ? Math.min(level.bossHp, 14) : normalQuestions(level);
  }
  function duelRoom() { return (online && online.room) || {}; }
  function duelName(role) {
    const rec = duelRoom()[role];
    return cleanName(rec && rec.name) || (role === "host" ? "Host" : "Guest");
  }
  function duelHeroFor(role) {
    const rec = duelRoom()[role];
    return ART.heroById(rec && rec.hero ? rec.hero : (state.hero || ART.HEROES[0].id));
  }
  function duelCards(game) {
    const h = game && game.hand;
    if (Array.isArray(h)) return h;
    return h && typeof h === "object" ? Object.keys(h).sort((a, b) => Number(a) - Number(b)).map(k => h[k]) : [];
  }
  function duelHandView(game) {
    return duelCards(game).map(c => ({
      word: D.WORD_BY_ID[c && c.id],
      state: c && c.state === "correct" ? "correct" : c && c.state === "wrong" ? "wrong" : "idle"
    })).filter(c => c.word);
  }
  function duelActiveName(role) { return duelName(role); }

  function drawDuelQuestion(level, round) {
    const pool = poolForLevel(level);
    if (!pool.length) return null;
    if (!duelHostDeck || duelHostDeck.round !== round) duelHostDeck = { round, deck: [], lastId: null };
    const byId = {};
    pool.forEach(w => { byId[w.id] = w; });
    if (!duelHostDeck.deck.length) {
      duelHostDeck.deck = shuffled(pool.map(w => w.id));
      const d = duelHostDeck.deck;
      if (d.length > 1 && d[d.length - 1] === duelHostDeck.lastId) {
        const j = Math.floor(Math.random() * (d.length - 1));
        const t = d[d.length - 1]; d[d.length - 1] = d[j]; d[j] = t;
      }
    }
    const d = duelHostDeck.deck;
    if (d.length > 1 && d[d.length - 1] === duelHostDeck.lastId) {
      const j = Math.floor(Math.random() * (d.length - 1));
      const t = d[d.length - 1]; d[d.length - 1] = d[j]; d[j] = t;
    }
    let targetId = d.pop();
    if (!byId[targetId]) targetId = pool[0].id;
    duelHostDeck.lastId = targetId;
    const want = Math.min(Math.max(1, level.hand || 4), pool.length);
    const distractors = shuffled(pool.filter(w => w.id !== targetId)).slice(0, Math.max(0, want - 1)).map(w => w.id);
    const hand = shuffled([targetId].concat(distractors)).map(id => ({ id, state: "idle" }));
    return { demand: targetId, hand };
  }

  function resetDuelChrome() {
    const sb = $("screen-battle");
    if (sb) sb.classList.remove("is-duel");
    const board = $("duel-board");
    if (board) { board.hidden = true; board.innerHTML = ""; }
    const hint = $("hand-hint");
    if (hint) hint.innerHTML = HAND_HINT_DEFAULT;
    const hand = $("hand");
    if (hand) hand.classList.remove("is-waiting");
    const rival = $("rival-side");
    if (rival) { rival.hidden = true; rival.classList.remove("is-turn"); }
    const hs = document.querySelector(".hero-side");
    if (hs) hs.classList.remove("is-turn");
  }

  // Fixed duel layout: I stay in my foreground spot, my rival stays slightly
  // higher and smaller beside/behind me (further away). Neither ever swaps.
  function renderDuelActor(activeRole) {
    if (!online) return;
    const myRole = online.role === "guest" ? "guest" : "host";
    const rivalRole = myRole === "host" ? "guest" : "host";
    const actorRole = activeRole === "host" || activeRole === "guest" ? activeRole : "";
    const myHero = duelHeroFor(myRole);
    const rivalHero = duelHeroFor(rivalRole);
    if (battle) battle.hero = actorRole ? duelHeroFor(actorRole) : myHero;
    const hf = $("hero-fighter");
    if (hf) {
      hf.className = "hero-fighter";
      hf.innerHTML = ART.heroSVG(myHero.id, { sword: 0, armor: 0 });
    }
    const hn = $("battle-hero-name"), hr = $("battle-hero-role");
    if (hn) hn.textContent = duelName(myRole);
    if (hr) hr.textContent = (myRole === "host" ? "Host" : "Guest") + " · you";
    const rs = $("rival-side"), rf = $("rival-fighter");
    if (rs) {
      rs.hidden = false;
      rs.classList.toggle("is-turn", !!actorRole && actorRole === rivalRole);
    }
    if (rf) {
      rf.className = "rival-fighter";
      rf.innerHTML = ART.heroSVG(rivalHero.id, { sword: 0, armor: 0 });
    }
    const rn = $("rival-name"), rr = $("rival-role");
    if (rn) rn.textContent = duelName(rivalRole);
    if (rr) rr.textContent = (rivalRole === "host" ? "Host" : "Guest") + " · rival";
    const hs = document.querySelector(".hero-side");
    if (hs) hs.classList.toggle("is-turn", !!actorRole && actorRole === myRole);
  }

  function renderDuelBoard(game, room) {
    const board = $("duel-board");
    if (!board || !online) return;
    if (!game) { board.innerHTML = ""; return; }
    const r = room || online.room || {};
    const hostCard = duelBoardCard("host", game, r);
    const guestCard = duelBoardCard("guest", game, r);
    board.innerHTML = hostCard + '<span class="duel-vs" aria-hidden="true">VS</span>' + guestCard;
    const hint = $("hand-hint");
    if (hint) {
      if (game.status !== "playing") hint.textContent = "Duel complete";
      else if (online.role === "guest" && r.host && r.host.here === false) hint.textContent = "Host disconnected — waiting for host…";
      else if (game.turn === online.role) hint.innerHTML = HAND_HINT_DEFAULT;
      else hint.textContent = `${duelActiveName(game.turn)}'s turn — watch the duel`;
    }
  }

  function duelBoardCard(role, game, room) {
    const rec = room[role] || {};
    const name = cleanName(rec.name) || (role === "host" ? "Host" : "Guest");
    const me = role === online.role;
    const active = game.status === "playing" && game.turn === role;
    const hp = clamp(Math.floor(Number(game.hearts && game.hearts[role]) || 0), 0, D.BASE_HP);
    const hits = Math.max(0, Math.floor(Number(game.hits && game.hits[role]) || 0));
    let hearts = "";
    for (let i = 0; i < D.BASE_HP; i++) hearts += `<i class="duel-heart${i < hp ? "" : " is-lost"}">${ART.icon("heart")}</i>`;
    return `<div class="duel-player ${role}${active ? " is-turn" : ""}${me ? " is-me" : ""}">
      <div class="dp-head"><span class="dp-role">${role === "host" ? "P1 · Host" : "P2 · Guest"}${me ? " · you" : ""}</span><span class="dp-hits">⚔ ${hits}</span></div>
      <b class="dp-name">${esc(name)}</b>
      <span class="dp-hearts" aria-label="${hp} of ${D.BASE_HP} hearts">${hearts}</span>
    </div>`;
  }

  function syncDuelFull(game) {
    const b = battle;
    if (!b || !b.online || !online || !game) return;
    const level = duelLevelById(game.levelId) || b.level;
    b.level = level;
    b.game = game;
    b.seq = game.seq;
    b.round = game.round;
    b.hand = duelHandView(game);
    b.demandWord = D.WORD_BY_ID[game.demand] || null;
    b.monsterHp = Math.max(0, Math.floor(Number(game.monsterHp) || 0));
    b.monsterMaxHp = Math.max(1, Math.floor(Number(game.monsterMaxHp) || 1));
    b.hearts = clamp(Math.floor(Number(game.hearts && game.hearts[game.turn]) || 0), 0, D.BASE_HP);
    b.over = game.status === "over";
    b.ended = b.over;
    b.locked = b.over;
    b.pending = false;
    const myTurn = game.status === "playing" && game.turn === online.role;
    let sel = -1;
    if (myTurn) {
      for (let i = 0; i < b.hand.length; i++) if (b.hand[i].state === "idle") { sel = i; break; }
    }
    b.selected = sel;
    const dt = $("demand-text");
    if (dt) dt.textContent = b.demandWord ? b.demandWord.en : "…";
    renderDuelActor(game.status === "over" ? "" : game.turn);
    renderMonsterHp();
    if (b.monsterHp > 0) syncArenaMood(b);
    renderDuelBoard(game);
    renderHand();
    const hand = $("hand");
    if (hand) hand.classList.toggle("is-waiting", !myTurn && game.status === "playing");
    updateHandButtons();
  }

  function startDuelView(game, opts) {
    if (!online || !online.room || !game) return;
    const o = opts || {};
    const level = duelLevelById(game.levelId) || sortedLevels()[0];
    const bossLike = level.kind === "boss" || level.kind === "all";
    const myTurn = game.status === "playing" && game.turn === online.role;
    const b = {
      online: true, seq: game.seq, round: game.round, level, game,
      pool: poolForLevel(level), handSize: level.hand || 4, monster: level.monster,
      hero: duelHeroFor(game.turn), fixedDamage: true,
      hearts: clamp(Math.floor(Number(game.hearts && game.hearts[game.turn]) || 0), 0, D.BASE_HP),
      maxHearts: D.BASE_HP,
      monsterHp: game.monsterHp, monsterMaxHp: game.monsterMaxHp,
      combo: 0, maxCombo: 0, correctCount: 0, wrongCount: 0,
      selected: -1, hand: duelHandView(game), demandWord: D.WORD_BY_ID[game.demand] || null,
      locked: true, over: game.status === "over", ended: game.status === "over", missed: [],
      pending: false
    };
    battleToken++;
    battle = b;
    duelAnimating = false;
    if (online.botTimer) { clearTimeout(online.botTimer); online.botTimer = null; }
    online.pendingSeq = null;
    closeOverlays();
    const sb = $("screen-battle");
    if (sb) sb.classList.add("is-duel");
    const board = $("duel-board");
    if (board) board.hidden = false;
    const heroFighter = $("hero-fighter"), monsterFighter = $("monster-fighter"), arena = $("arena");
    $("hud-act").textContent = online.bot ? "DUEL · BOT" : `DUEL · ${online.code}`;
    $("hud-level-title").textContent = level.title;
    if (heroFighter) heroFighter.className = "hero-fighter";
    if (monsterFighter) {
      monsterFighter.className = "monster-fighter";
      monsterFighter.innerHTML = ART.monsterSVG(level.monster.type, level.monster.palette, { boss: bossLike, label: level.monster.name });
    }
    $("monster-name").textContent = level.monster.name;
    const hpBar = $("monster-hp");
    if (hpBar) hpBar.classList.toggle("is-boss", bossLike);
    $("slash-layer").innerHTML = "";
    $("fx-layer").innerHTML = "";
    if (arena) arena.classList.remove("is-danger", "is-shaking", "is-victory", "is-enraged");
    b.enragedShown = false;
    $("demand-bubble").classList.remove("is-pop");
    $("demand-text").textContent = b.demandWord ? b.demandWord.en : "…";
    renderDuelActor(game.status === "over" ? "" : game.turn);
    renderMonsterHp();
    renderDuelBoard(game);
    const intro = $("battle-intro");
    const skipIntro = o.intro === false || (game.status === "over" && o.intro !== true);
    if (intro) {
      if (skipIntro) {
        intro.hidden = true;
        intro.classList.remove("is-leaving");
      } else {
        $("battle-intro-tag").textContent = online.bot ? "Word Duel · vs Byte Bot" : `Word Duel · Room ${online.code}`;
        $("battle-intro-title").textContent = `${duelName("host")} vs ${duelName("guest")}`;
        $("battle-intro-sub").textContent = `${level.title} · ${game.monsterMaxHp} monster HP · ${D.BASE_HP} hearts each. Correct flip deals 1 damage; wrong flip costs a heart. Turns alternate.`;
        intro.hidden = false;
        intro.classList.remove("is-leaving");
        void intro.offsetWidth;
      }
    }
    syncDuelFull(game);
    b.locked = true;
    showScreen("battle");
    if (game.status === "over") {
      duelAnimating = false;
      b.locked = true;
      updateHandButtons();
      setTimeout(() => {
        if (battle === b && online && online.room && online.room.game && online.room.game.status === "over") showDuelResultOverlay();
      }, 180);
      return;
    }
    if (skipIntro) {
      duelAnimating = false;
      b.locked = false;
      syncDuelFull(game);
      SFX.play("go");
      flushDuelMove();
      scheduleBotTurn();
      return;
    }
    duelAnimating = true;
    SFX.play("intro");
    setTimeout(() => {
      if (battle !== b) return;
      if (intro) intro.classList.add("is-leaving");
      SFX.play("go");
      setTimeout(() => {
        if (battle !== b) return;
        if (intro) { intro.hidden = true; intro.classList.remove("is-leaving"); }
        duelAnimating = false;
        b.locked = false;
        const latest = online && online.room && online.room.game;
        if (latest && latest.round === game.round && latest.seq !== game.seq) {
          online.game = latest;
          syncDuelFull(latest);
        } else {
          syncDuelFull(game);
        }
        updateHandButtons();
        flushDuelMove();
        scheduleBotTurn();
      }, 240);
    }, 900);
  }

  function applyDuelSnapshot(prevGame, game) {
    const b = battle;
    if (!b || !b.online || !online) return;
    if (!prevGame || game.round !== prevGame.round || game.round !== b.round) {
      startDuelView(game, { intro: false });
      return;
    }
    const intro = $("battle-intro");
    if (duelAnimating && intro && !intro.hidden) {
      // A snapshot arrived during the opening title; sync it when the intro ends.
      online.queuedGame = game;
      return;
    }
    if (!game.last || game.seq <= (b.seq || 0)) {
      duelAnimating = false;
      syncDuelFull(game);
      return;
    }
    duelAnimating = true;
    b.locked = true;
    b.pending = false;
    b.selected = -1;
    const last = game.last;
    const by = last.by === "guest" ? "guest" : "host";
    const word = D.WORD_BY_ID[last.wordId];
    const prevCards = duelCards(prevGame);
    const animHand = prevCards.map(c => ({ word: D.WORD_BY_ID[c.id], state: c.state || "idle" })).filter(c => c.word);
    let idx = -1;
    for (let i = 0; i < animHand.length; i++) if (animHand[i].word.id === last.wordId) { idx = i; break; }
    if (idx >= 0) animHand[idx].state = last.correct ? "correct" : "wrong";
    b.hand = animHand;
    b.selected = idx;
    b.demandWord = D.WORD_BY_ID[last.demandId] || b.demandWord;
    $("demand-text").textContent = b.demandWord ? b.demandWord.en : "…";
    b.monsterHp = Math.max(0, Math.floor(Number(prevGame.monsterHp) || 0));
    b.monsterMaxHp = Math.max(1, Math.floor(Number(prevGame.monsterMaxHp) || 1));
    renderDuelActor(by);
    renderDuelBoard(prevGame);
    renderHand();
    updateHandButtons();
    const heroFighter = $("hero-fighter"), monsterFighter = $("monster-fighter"), arena = $("arena");
    const myRole = online.role === "guest" ? "guest" : "host";
    const actorFighter = by === myRole ? heroFighter : $("rival-fighter");
    const color = FX_COLORS[Math.floor(Math.random() * FX_COLORS.length)];
    if (last.correct) {
      pulseClass(actorFighter, "is-slashing", 540);
      SFX.play("shoot");
      setTimeout(() => {
        if (battle !== b) return;
        spawnSlash();
      }, 50);
      setTimeout(() => {
        if (battle !== b) return;
        SFX.play("hit");
        b.monsterHp = Math.max(0, Math.floor(Number(game.monsterHp) || 0));
        renderMonsterHp();
        renderDuelBoard(game);
        syncArenaMood(b);
        pulseClass(monsterFighter, "is-hit", 480);
        pulseClass(arena, "is-shaking", 420);
        burstFX({ dmg: 1, word, color, killed: b.monsterHp <= 0, combo: 0 });
      }, 140);
    } else {
      SFX.play("nope");
      setTimeout(() => {
        if (battle !== b) return;
        pulseClass(monsterFighter, "is-attacking", 620);
      }, 150);
      setTimeout(() => {
        if (battle !== b) return;
        SFX.play("hit");
        SFX.play("danger");
        pulseClass(actorFighter, "is-hurt", 640);
        pulseClass(arena, "is-danger", 580);
        spawnHurtBurst(by !== myRole);
        renderDuelBoard(game);
      }, 300);
    }
    const finishDelay = last.correct ? 720 : 820;
    setTimeout(() => {
      if (battle !== b || !online) return;
      duelAnimating = false;
      syncDuelFull(game);
      if (game.status === "over") {
        b.locked = true;
        b.over = true;
        b.ended = true;
        updateHandButtons();
        if (last.correct) {
          const mf = $("monster-fighter"), ar = $("arena");
          if (mf) { mf.classList.remove("is-hit", "is-attacking"); mf.classList.add("is-dead"); }
          pulseClass(ar, "is-victory", 760);
          SFX.play("boom");
          addFx('<div class="death-ring" style="--x:73%;--y:47%;--color:#ffd166"></div>', 820);
          addFx('<div class="death-ring" style="--x:73%;--y:47%;--color:#5ff0ff"></div>', 820);
          spawnSparks({ count: 36, x: 73, y: 48, spread: 165, colors: ["#ffd166", "#ff5ce1", "#5ff0ff", "#ffffff"] });
        } else {
          const hf = last.by === myRole ? $("hero-fighter") : $("rival-fighter");
          if (hf) { hf.classList.remove("is-hurt", "is-slashing"); void hf.offsetWidth; hf.classList.add("is-defeated"); }
          SFX.play("lose");
        }
        setTimeout(() => {
          if (battle !== b || !online) return;
          const live = online.room && online.room.game;
          if (live && live.round === game.round && live.status === "over") showDuelResultOverlay();
        }, last.correct ? 750 : 620);
      } else {
        b.locked = false;
        syncDuelFull(game);
        updateHandButtons();
        flushDuelMove();
        scheduleBotTurn();
      }
    }, finishDelay);
  }

  function flushDuelMove() {
    const o = online;
    if (!o || o.role !== "host" || !o.queuedMove || duelAnimating) return;
    const q = o.queuedMove;
    const g = o.game;
    if (!g || !q || g.seq !== q.seq || g.turn !== "guest" || g.status !== "playing") {
      if (g && typeof g.seq === "number" && q && typeof q.seq === "number" && g.seq > q.seq) o.queuedMove = null;
      return;
    }
    o.queuedMove = null;
    hostDuelFlip(q.id);
  }

  function showDuelResultOverlay() {
    if (!online) return;
    if (online.botTimer) { clearTimeout(online.botTimer); online.botTimer = null; }
    const g = online.room && online.room.game;
    if (!g || g.status !== "over") return;
    const first = !online.showResult;
    online.showResult = true;
    openOverlay("overlay-duel");
    renderDuelOverlay();
    if (first) SFX.play(g.winner === online.role ? "win" : "lose");
  }

  function exitOnlineBattleToLobby() {
    const wasBattle = !!(battle && battle.online);
    duelAnimating = false;
    duelHostDeck = null;
    if (online) online.queuedMove = null;
    if (wasBattle) { battleToken++; battle = null; }
    resetDuelChrome();
    if (wasBattle) enterMap();
    if (online) {
      online.showResult = false;
      online.leftNotice = false;
      openOverlay("overlay-duel");
      renderDuelOverlay();
    }
  }

  function hostDuelFlip(cardId) {
    if (!online || online.role !== "host" || !online.game || duelAnimating) return false;
    const g = online.game;
    if (g.status !== "playing") return false;
    const actor = g.turn === "guest" ? "guest" : "host";
    const other = actor === "host" ? "guest" : "host";
    const cards = duelCards(g);
    const idx = cards.findIndex(c => c && c.id === cardId && c.state === "idle");
    if (idx < 0) return false;
    const level = duelLevelById(g.levelId) || sortedLevels()[0];
    const correct = cardId === g.demand;
    const hand = cards.map(c => ({ id: c.id, state: c.state === "correct" ? "correct" : c.state === "wrong" ? "wrong" : "idle" }));
    hand[idx].state = correct ? "correct" : "wrong";
    const hearts = { host: Math.max(0, Math.floor(Number(g.hearts && g.hearts.host) || 0)), guest: Math.max(0, Math.floor(Number(g.hearts && g.hearts.guest) || 0)) };
    const hits = { host: Math.max(0, Math.floor(Number(g.hits && g.hits.host) || 0)), guest: Math.max(0, Math.floor(Number(g.hits && g.hits.guest) || 0)) };
    const prevSeq = Math.max(0, Math.floor(Number(g.seq) || 0));
    const next = {
      round: g.round, levelId: g.levelId, seq: prevSeq + 1,
      status: "playing", turn: other,
      hearts, hits,
      monsterHp: Math.max(0, Math.floor(Number(g.monsterHp) || 0)),
      monsterMaxHp: Math.max(1, Math.floor(Number(g.monsterMaxHp) || 1)),
      demand: g.demand, hand,
      last: { seq: prevSeq + 1, by: actor, correct: correct, wordId: cardId, demandId: g.demand },
      updated: Date.now()
    };
    if (correct) {
      hits[actor] += 1;
      next.monsterHp = Math.max(0, next.monsterHp - 1);
      if (next.monsterHp <= 0) {
        next.status = "over";
        next.winner = hits[actor] > hits[other] ? actor : hits[other] > hits[actor] ? other : actor;
        next.turn = other;
      } else {
        const q = drawDuelQuestion(level, g.round);
        if (q) { next.demand = q.demand; next.hand = q.hand; }
      }
    } else {
      hearts[actor] = Math.max(0, hearts[actor] - 1);
      if (hearts[actor] <= 0) {
        next.status = "over";
        next.winner = other;
      } else if (!hand.some(c => c.state === "idle")) {
        const q = drawDuelQuestion(level, g.round);
        if (q) { next.demand = q.demand; next.hand = q.hand; }
      }
    }
    const mine = actor === "host";
    online.ref.child("game").set(next).catch(() => {
      if (mine && battle && battle.online && online && online.role === "host") {
        const cur = online.room && online.room.game;
        if (!cur || cur.seq === g.seq) {
          battle.locked = false;
          battle.pending = false;
          updateHandButtons();
        }
      }
      toast("Move not sent — check your connection.");
    });
    return true;
  }

  function duelSubmitFlip(wordId) {
    const b = battle;
    if (!b || !b.online || !online) return;
    const g = online.room && online.room.game;
    if (!g || g.status !== "playing" || g.turn !== online.role) { SFX.play("nope"); return; }
    if (online.role === "host") {
      b.locked = true;
      b.pending = true;
      updateHandButtons();
      if (!hostDuelFlip(wordId)) {
        b.locked = false;
        b.pending = false;
        updateHandButtons();
      }
    } else {
      b.pending = true;
      online.pendingSeq = g.seq;
      updateHandButtons();
      online.ref.child("moves/" + g.seq).set(wordId).catch(() => {
        if (battle === b) { b.pending = false; updateHandButtons(); }
        toast("Move not sent — check your connection.");
      });
      setTimeout(() => {
        if (battle === b && b.pending && online && online.room && online.room.game && online.room.game.seq === g.seq) {
          b.pending = false;
          updateHandButtons();
        }
      }, 2400);
    }
  }

  function applyDuelRoom(room) {
    const o = online;
    if (!o) return;
    const prevRoom = o.room || {};
    o.room = room || {};
    const g = (room && room.game) || null;
    const prevG = o.game;
    const first = o.firstRoom;
    o.firstRoom = false;
    if (o.quick && o.role === "host" && !o.bot) {
      syncDuelLobbyEntry();
      const quickGuestHere = !!(o.room.guest && o.room.guest.here);
      if (quickGuestHere || g) {
        clearQuickTimeout();
        stopQuickWatcher();
      } else if (!g) {
        if (!duelSearch) duelSearch = { ref: null, handler: null, timeout: null, switching: false };
        if (!duelSearch.timeout) armQuickTimeout(DUEL_QUICK_WAIT, "No random player is online right now.");
        if (!duelSearch.ref) watchQuickLobby();
      }
      if (quickGuestHere) maybeQuickStart(o);
    }
    if (g && o.quick) endQuickSearch();
    if (o.role === "host") {
      const guestHere = !!(room.guest && room.guest.here);
      if (battle && battle.online && guestHere && o.leftNotice) {
        o.leftNotice = false;
        o.showResult = false;
        o.leftName = "";
        if (!$("overlay-duel").hidden) closeOverlays();
        if (!duelAnimating && g && battle) syncDuelFull(g);
      }
      if (battle && battle.online && !guestHere && !o.leftNotice && !first && !o.showResult && !(g && g.status === "over")) {
        o.leftName = cleanName((prevRoom.guest && prevRoom.guest.name) || o.leftName || "");
        o.leftNotice = true;
        o.showResult = true;
        const openLeft = () => {
          if (online !== o || !o.leftNotice) return;
          if (duelAnimating) { setTimeout(openLeft, 120); return; }
          openOverlay("overlay-duel");
          renderDuelOverlay();
        };
        openLeft();
        return;
      }
    }
    if (g) {
      if (!prevG || g.round !== prevG.round) {
        o.game = g;
        o.pendingSeq = null;
        o.queuedMove = null;
        o.leftNotice = false;
        o.showResult = false;
        const fresh = !(first && prevRoom && prevRoom.game);
        startDuelView(g, { intro: g.status !== "over" && fresh });
      } else if (g.seq !== prevG.seq) {
        o.game = g;
        o.pendingSeq = null;
        if (battle && battle.online) applyDuelSnapshot(prevG, g);
        else startDuelView(g, { intro: false });
      } else {
        o.game = g;
        if (battle && battle.online && !duelAnimating) renderDuelBoard(g);
      }
      flushDuelMove();
      if (!$("overlay-duel").hidden && online) renderDuelOverlay();
    } else {
      o.game = null;
      o.pendingSeq = null;
      o.showResult = false;
      o.leftNotice = false;
      if (battle && battle.online) exitOnlineBattleToLobby();
      else if (!$("overlay-duel").hidden) renderDuelOverlay();
    }
  }

  function teardownDuel(removeRemote, showMenu) {
    const o = online;
    if (!o) return;
    duelQuickGen++;
    endQuickSearch();
    if (o.botTimer) { clearTimeout(o.botTimer); o.botTimer = null; }
    if (o.quickStartTimer) { clearTimeout(o.quickStartTimer); o.quickStartTimer = null; }
    o.queuedMove = null;
    online = null;
    clearDuelSaved();
    duelAnimating = false;
    duelHostDeck = null;
    o.offs.forEach(fn => { try { fn(); } catch (e) { /* ignore */ } });
    if (removeRemote && o.ref) {
      try {
        if (o.role === "host") o.ref.remove();
        else {
          o.ref.child("guest").remove();
          o.ref.child("votes/guest").remove();
        }
      } catch (e) { /* ignore */ }
    }
    const wasBattle = !!(battle && battle.online);
    if (wasBattle) { battleToken++; battle = null; }
    resetDuelChrome();
    if (wasBattle) enterMap();
    else closeOverlays();
    if (showMenu) {
      duelView = "menu";
      duelMenuMsg = "";
      duelMenuBad = false;
      openOverlay("overlay-duel");
      renderDuelOverlay();
    }
  }

  function leaveDuelRoom(showMenu) {
    if (!online) { if (showMenu) openDuelMenu(); return; }
    SFX.play("click");
    teardownDuel(true, showMenu !== false);
  }

  function handleDuelRoomGone(o) {
    if (online !== o) return;
    teardownDuel(false, false);
    toast("The host closed the room.");
    SFX.play("nope");
  }

  function duelVoteFor(role, room) {
    const id = room && room.votes && room.votes[role];
    return id && isDuelLevelId(id) ? id : "";
  }
  function duelVotesInfo(room) {
    const r = room || {};
    const host = duelVoteFor("host", r);
    const guest = duelVoteFor("guest", r);
    const fallbackId = isDuelLevelId(r.levelId) ? r.levelId : sortedLevels()[0].id;
    if (host && guest && host === guest) return { host, guest, agreed: true, split: false, levelId: host, fallbackId };
    if (host && guest) return { host, guest, agreed: false, split: true, levelId: "", fallbackId };
    if (host) return { host, guest: "", agreed: false, split: false, levelId: host, fallbackId };
    if (guest) return { host: "", guest, agreed: false, split: false, levelId: guest, fallbackId };
    return { host: "", guest: "", agreed: false, split: false, levelId: fallbackId, fallbackId };
  }
  function duelChosenLevelId(room) {
    const info = duelVotesInfo(room);
    if (info.host && info.guest) {
      if (info.host === info.guest) return info.host;
      return Math.random() < 0.5 ? info.host : info.guest;
    }
    return info.host || info.guest || info.fallbackId;
  }
  function duelVoteLevel(levelId) {
    if (!online || !online.ref) return;
    const lv = duelLevelById(levelId);
    if (!lv) return;
    if (online.room && online.room.game) return;
    const role = online.role === "guest" ? "guest" : "host";
    SFX.play("click");
    const patch = { updated: Date.now() };
    patch["votes/" + role] = lv.id;
    try {
      online.ref.update(patch).catch(() => toast("Could not send your vote — check your connection."));
    } catch (e) {
      toast("Could not send your vote — check your connection.");
    }
  }

  function startDuelRound(preferredLevelId) {
    if (!online || online.role !== "host") return;
    const room = online.room || {};
    const guestHere = !!(room.guest && room.guest.here);
    if (!guestHere) { toast("Waiting for an opponent to join."); return; }
    const chosenId = preferredLevelId && isDuelLevelId(preferredLevelId)
      ? preferredLevelId
      : duelChosenLevelId(room);
    const level = duelLevelById(chosenId) || sortedLevels()[0];
    const round = Math.max(Math.floor(Number(room.round) || 0), Math.floor(Number(room.game && room.game.round) || 0)) + 1;
    duelHostDeck = { round, deck: [], lastId: null };
    const q = drawDuelQuestion(level, round);
    if (!q) { toast("This level has no words."); return; }
    const hp = duelMonsterMaxHp(level);
    const game = {
      round, levelId: level.id, seq: 0, status: "playing", turn: round % 2 === 1 ? "host" : "guest",
      hearts: { host: D.BASE_HP, guest: D.BASE_HP },
      hits: { host: 0, guest: 0 },
      monsterHp: hp, monsterMaxHp: hp,
      demand: q.demand, hand: q.hand, last: null, updated: Date.now()
    };
    online.showResult = false;
    online.leftNotice = false;
    SFX.play("go");
    online.ref.update({ round, levelId: level.id, game, updated: Date.now() }).catch(() => toast("Could not start the duel — check your connection."));
  }

  function duelBackToLobby() {
    if (!online || online.role !== "host") return;
    SFX.play("click");
    try { online.ref.child("moves").remove(); } catch (e) { /* ignore */ }
    online.ref.update({ game: null, updated: Date.now() }).catch(() => toast("Could not return to the lobby — check your connection."));
  }

  function copyDuelCode() {
    if (!online) return;
    const code = online.code;
    SFX.play("click");
    const fallback = () => {
      try {
        const ta = document.createElement("textarea");
        ta.value = code; ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        document.execCommand("copy");
        ta.remove();
      } catch (e) { /* ignore */ }
      toast("Room code: " + code);
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(() => toast("Room code copied: " + code)).catch(fallback);
      } else fallback();
    } catch (e) { fallback(); }
  }

  // ---------- room entry ----------
  function readDuelName() {
    const input = $("duel-name-input");
    const val = cleanName(input ? input.value : state.name);
    if (!val) {
      duelMenuMsg = "Enter a name first (1–16 characters).";
      duelMenuBad = true;
      renderDuelOverlay();
      if (input) { try { input.focus(); } catch (e) { /* ignore */ } }
      return "";
    }
    if (state.name !== val) {
      state.name = val;
      saveState();
      const pn = $("player-name");
      if (pn) pn.value = val;
      const ln = $("leader-name-input");
      if (ln) ln.value = val;
      renderHeroPanel();
    }
    return val;
  }

  function openDuelMenu() {
    if (duelWorking) return;
    duelView = "menu";
    duelMenuMsg = "";
    duelMenuBad = false;
    duelSkipRooms = {};
    renderDuelOverlay();
    openOverlay("overlay-duel");
    SFX.play("click");
  }

  async function createDuelRoom() {
    if (duelWorking || online) return;
    if (!readDuelName()) return;
    duelWorking = true;
    duelMenuMsg = "Creating room…";
    duelMenuBad = false;
    renderDuelOverlay();
    try {
      const db = await fbDb();
      const key = ensurePlayerKey();
      const hero = state.hero || ART.HEROES[0].id;
      let code = "", room = null;
      for (let i = 0; i < 8; i++) {
        code = makeDuelCode();
        const candidate = {
          created: Date.now(), updated: Date.now(), round: 0,
          levelId: nextLevelId() || "l1",
          host: { key, name: state.name, hero, here: true }
        };
        const res = await db.ref(DUEL_ROOT + "/" + code).transaction(cur => cur === null ? candidate : undefined);
        if (res && res.committed) { room = candidate; break; }
      }
      if (!room) throw new Error("No free room code — please try again.");
      duelWorking = false;
      await attachDuelRoom(code, "host", room);
    } catch (e) {
      duelWorking = false;
      if (!online) {
        duelMenuMsg = "Couldn't create a room. Check your internet and try again.";
        duelMenuBad = true;
        renderDuelOverlay();
      }
    }
  }

  async function joinDuelRoom(inputCode) {
    if (duelWorking || online) return;
    const code = cleanDuelCode(inputCode);
    if (!validDuelCode(code)) {
      duelMenuMsg = "Room codes are 4 letters or numbers.";
      duelMenuBad = true;
      renderDuelOverlay();
      return;
    }
    if (!readDuelName()) return;
    duelWorking = true;
    duelMenuMsg = "Joining room " + code + "…";
    duelMenuBad = false;
    renderDuelOverlay();
    try {
      const db = await fbDb();
      const ref = db.ref(DUEL_ROOT + "/" + code);
      const key = ensurePlayerKey();
      const snap = await ref.once("value");
      const room = snap.val();
      let err = "";
      if (!room || !room.host) err = "Room " + code + " was not found.";
      else if (room.game) err = "That duel is already in progress.";
      else if (!room.host.here) err = "The host is not online right now.";
      if (err) { duelWorking = false; duelMenuMsg = err; duelMenuBad = true; renderDuelOverlay(); return; }
      const guest = { key, name: state.name, hero: state.hero || ART.HEROES[0].id, here: true };
      const tx = await ref.child("guest").transaction(cur => {
        if (cur && cur.here && cur.key && cur.key !== key) return undefined;
        return guest;
      });
      if (!tx || !tx.committed) {
        duelWorking = false;
        duelMenuMsg = "That room is already full.";
        duelMenuBad = true;
        renderDuelOverlay();
        return;
      }
      try { await ref.child("votes/guest").remove(); } catch (e) { /* ignore */ }
      duelWorking = false;
      await attachDuelRoom(code, "guest", room);
    } catch (e) {
      duelWorking = false;
      if (!online) {
        duelMenuMsg = "Couldn't join the room. Check your internet and try again.";
        duelMenuBad = true;
        renderDuelOverlay();
      }
    }
  }

  async function rejoinDuelRoom(saved) {
    if (duelWorking || online) return;
    const s = saved && validDuelCode(saved.code) ? saved : savedDuelRoom();
    if (!s) { renderDuelOverlay(); return; }
    duelWorking = true;
    duelMenuMsg = "Rejoining room " + s.code + "…";
    duelMenuBad = false;
    renderDuelOverlay();
    try {
      const db = await fbDb();
      const ref = db.ref(DUEL_ROOT + "/" + s.code);
      const snap = await ref.once("value");
      const room = snap.val();
      const key = ensurePlayerKey();
      let err = "";
      if (!room) err = "That room no longer exists.";
      else if (s.role === "host") {
        if (!room.host || room.host.key !== key) err = "This browser can't reopen that host room.";
      } else {
        if (!room.guest) err = "That guest seat is no longer in the room.";
        else if (room.guest.key && room.guest.key !== key) err = "That guest seat belongs to someone else.";
      }
      if (err) {
        clearDuelSaved();
        duelWorking = false;
        duelMenuMsg = err; duelMenuBad = true; renderDuelOverlay();
        return;
      }
      duelWorking = false;
      await attachDuelRoom(s.code, s.role, room);
    } catch (e) {
      duelWorking = false;
      duelMenuMsg = "Couldn't rejoin the room. Check your internet and try again.";
      duelMenuBad = true;
      renderDuelOverlay();
    }
  }

  async function attachDuelRoom(code, role, room, opts) {
    const options = opts || {};
    const o = {
      code, role, ref: null, db: null, offs: [], room: room || null,
      game: null, connected: true, everConnected: false, pendingSeq: null, queuedMove: null,
      firstRoom: true, showResult: false, leftNotice: false, leftName: "",
      quick: !!options.quick, bot: false, public: !!options.public,
      lobbyRef: null, lobbySig: "", lobbyCreatedAt: 0, lobbyHeartbeat: null,
      quickStartTimer: null, botTimer: null
    };
    online = o;
    saveDuelRoom({ code, role });
    try {
      const db = await fbDb();
      o.db = db;
      o.ref = db.ref(DUEL_ROOT + "/" + code);
    } catch (e) {
      if (online === o) online = null;
      clearDuelSaved();
      throw e;
    }
    if (online !== o) return;
    if (o.public && role === "host") {
      try {
        o.lobbyRef = o.db.ref(DUEL_LOBBY + "/" + code);
        o.lobbyRef.onDisconnect().remove();
        syncDuelLobbyEntry(true);
        o.lobbyHeartbeat = setInterval(() => syncDuelLobbyEntry(true), 5 * 60 * 1000);
        o.offs.push(() => { try { clearInterval(o.lobbyHeartbeat); } catch (e) { /* ignore */ } });
        o.offs.push(() => { try { o.lobbyRef.onDisconnect().cancel(); } catch (e) { /* ignore */ } });
        o.offs.push(() => { removeDuelLobbyEntry(o.db, code); });
      } catch (e) { /* ignore */ }
    }
    if (!$("overlay-duel").hidden) renderDuelOverlay();
    const meRef = o.ref.child(role + "/here");
    const connRef = o.db.ref(".info/connected");
    const onConn = s => {
      if (online !== o) return;
      const on = s.val() === true;
      o.connected = on;
      if (on) {
        o.everConnected = true;
        try { meRef.onDisconnect().set(false); meRef.set(true); } catch (e) { /* ignore */ }
      } else if (o.everConnected) {
        toast("Connection lost — reconnecting…");
      }
    };
    connRef.on("value", onConn);
    o.offs.push(() => connRef.off("value", onConn));
    o.offs.push(() => { try { meRef.onDisconnect().cancel(); } catch (e) { /* ignore */ } });

    const onRoom = snap => {
      if (online !== o) return;
      const val = snap.val();
      if (!val) { handleDuelRoomGone(o); return; }
      applyDuelRoom(val);
    };
    const onRoomErr = () => {
      if (online !== o) return;
      o.connected = false;
      if (o.everConnected) toast("Can't reach the duel room — check your connection.");
    };
    o.ref.on("value", onRoom, onRoomErr);
    o.offs.push(() => o.ref.off("value", onRoom));

    if (role === "host") {
      const movesRef = o.ref.child("moves");
      const onMove = snap => {
        if (online !== o) return;
        const seq = Number(snap.key);
        const cardId = String(snap.val() || "");
        try { snap.ref.remove(); } catch (e) { /* ignore */ }
        const cur = o.game;
        if (cur && typeof cur.seq === "number" && cur.seq > seq) return;
        o.queuedMove = { seq, id: cardId };
        flushDuelMove();
      };
      movesRef.on("child_added", onMove);
      o.offs.push(() => movesRef.off("child_added", onMove));
    }
  }

  // ---------- Quick Play matchmaking + bot fallback ----------
  function clearQuickTimeout() {
    if (duelSearch && duelSearch.timeout) {
      clearTimeout(duelSearch.timeout);
      duelSearch.timeout = null;
    }
  }
  function stopQuickWatcher() {
    if (!duelSearch || !duelSearch.ref || !duelSearch.handler) return;
    try { duelSearch.ref.off("value", duelSearch.handler); } catch (e) { /* ignore */ }
    duelSearch.ref = null;
    duelSearch.handler = null;
  }
  function endQuickSearch() {
    clearQuickTimeout();
    stopQuickWatcher();
    duelSearch = null;
  }
  function maybeQuickStart(o) {
    if (!o || !o.quick || o.bot || o.role !== "host") return;
    const room = o.room || {};
    if (room.game || !(room.guest && room.guest.here)) return;
    if (o.quickStartTimer) return;
    o.quickStartTimer = setTimeout(() => {
      o.quickStartTimer = null;
      if (online !== o || o.bot || o.role !== "host" || !o.quick) return;
      const cur = o.room || {};
      if (cur.game || !(cur.guest && cur.guest.here)) return;
      startDuelRound();
    }, 650);
  }
  function armQuickTimeout(ms, message, forGuest) {
    if (!duelSearch) duelSearch = { ref: null, handler: null, timeout: null, switching: false };
    clearQuickTimeout();
    duelSearch.timeout = setTimeout(() => {
      if (duelSearch) duelSearch.timeout = null;
      if (!online || !online.quick || online.bot) return;
      if (forGuest) {
        if (online.role !== "guest") return;
      } else if (online.role !== "host") return;
      const room = online.room || {};
      if (room.game) return;
      if (!forGuest && room.guest && room.guest.here) return;
      offerQuickBot(message || "No random player is online right now.");
    }, ms);
  }
  function watchQuickLobby() {
    if (!online || !online.db || online.role !== "host" || !online.quick) return;
    stopQuickWatcher();
    if (!duelSearch) duelSearch = { ref: null, handler: null, timeout: null, switching: false };
    const ref = online.db.ref(DUEL_LOBBY);
    const handler = snap => {
      if (!online || !online.quick || online.role !== "host" || online.bot) return;
      if (duelSearch && duelSearch.switching) return;
      const room = online.room || {};
      if (room.game || (room.guest && room.guest.here)) return;
      const entries = validDuelLobbyEntries(snap.val()).filter(e => e.quick && e.code !== online.code);
      if (!entries.length) return;
      const ownCreated = Number(online.lobbyCreatedAt || room.created || 0);
      const ownCode = online.code;
      const earlier = entries.find(e => e.createdAt < ownCreated || (e.createdAt === ownCreated && e.code < ownCode));
      if (earlier) switchToQuickRoom(earlier.code);
    };
    ref.on("value", handler);
    duelSearch.ref = ref;
    duelSearch.handler = handler;
  }
  async function quickTryJoin(db, code) {
    if (!db || !validDuelCode(code) || online) return false;
    const key = ensurePlayerKey();
    try {
      const ref = db.ref(DUEL_ROOT + "/" + code);
      const snap = await ref.once("value");
      const room = snap.val();
      if (!room || !room.host || !room.quick) return false;
      if (!room.host.here || room.game) return false;
      if (room.host.key === key) return false;
      if (room.guest && room.guest.here && room.guest.key !== key) return false;
      const guest = { key, name: state.name, hero: state.hero || ART.HEROES[0].id, here: true };
      const tx = await ref.child("guest").transaction(cur => {
        if (cur && cur.here && cur.key && cur.key !== key) return undefined;
        return guest;
      });
      if (!tx || !tx.committed) return false;
      try { await ref.child("votes/guest").remove(); } catch (e) { /* ignore */ }
      const joinedRoom = Object.assign({}, room, { guest });
      await attachDuelRoom(code, "guest", joinedRoom, { quick: true });
      return true;
    } catch (e) {
      return false;
    }
  }
  async function createQuickHostRoom(db) {
    const key = ensurePlayerKey();
    const hero = state.hero || ART.HEROES[0].id;
    const levelId = nextLevelId() || "l1";
    for (let i = 0; i < 8; i++) {
      const code = makeDuelCode();
      const candidate = {
        created: Date.now(), updated: Date.now(), round: 0, quick: true,
        levelId, host: { key, name: cleanName(state.name) || "Wordrunner", hero, here: true }
      };
      const res = await db.ref(DUEL_ROOT + "/" + code).transaction(cur => cur === null ? candidate : undefined);
      if (res && res.committed) return { code, room: candidate };
    }
    return null;
  }
  async function switchToQuickRoom(code) {
    if (!online || !online.quick || online.bot || !online.db) return;
    if (duelSearch && duelSearch.switching) return;
    const db = online.db;
    if (duelSearch) duelSearch.switching = true;
    stopQuickWatcher();
    clearQuickTimeout();
    duelWorking = true;
    duelView = "searching";
    teardownDuel(true, false);
    const gen = ++duelQuickGen;
    openOverlay("overlay-duel");
    renderDuelOverlay();
    const ok = await quickTryJoin(db, code);
    if (gen !== duelQuickGen) {
      if (online) teardownDuel(true, false);
      return;
    }
    duelWorking = false;
    if (ok) {
      duelView = "searching";
      renderDuelOverlay();
      return;
    }
    duelSkipRooms[code] = Date.now();
    startQuickPlay();
  }
  async function startQuickPlay() {
    if (duelWorking || online || (duelSearch && duelSearch.switching)) return;
    if (!readDuelName()) return;
    SFX.play("click");
    const gen = ++duelQuickGen;
    duelWorking = true;
    duelView = "searching";
    duelMenuMsg = "Searching for a random opponent…";
    duelMenuBad = false;
    openOverlay("overlay-duel");
    renderDuelOverlay();
    let db = null;
    try {
      db = await fbDb();
    } catch (e) {
      if (gen !== duelQuickGen) return;
      duelWorking = false;
      offerQuickBot("Quick Play needs an internet connection.");
      return;
    }
    if (gen !== duelQuickGen) return;
    try {
      const snap = await db.ref(DUEL_LOBBY).once("value");
      if (gen !== duelQuickGen) return;
      const entries = validDuelLobbyEntries(snap.val()).filter(e => e.quick && !duelSkipRooms[e.code]);
      for (const entry of entries) {
        if (gen !== duelQuickGen) return;
        const joined = await quickTryJoin(db, entry.code);
        if (gen !== duelQuickGen) {
          if (online) teardownDuel(true, false);
          return;
        }
        if (joined) {
          duelWorking = false;
          if (online && online.room && online.room.game) return;
          duelView = "searching";
          armQuickTimeout(12000, "The host didn't start the duel.", true);
          if (!$("overlay-duel").hidden) renderDuelOverlay();
          return;
        }
        duelSkipRooms[entry.code] = Date.now();
      }
      const created = await createQuickHostRoom(db);
      if (gen !== duelQuickGen) {
        if (created) db.ref(DUEL_ROOT + "/" + created.code).remove().catch(() => {});
        return;
      }
      if (!created) throw new Error("No room code");
      duelWorking = false;
      await attachDuelRoom(created.code, "host", created.room, { quick: true, public: true });
      if (gen !== duelQuickGen) {
        if (online) teardownDuel(true, false);
        return;
      }
      endQuickSearch();
      duelView = "searching";
      if (online && online.room && online.room.game) return;
      duelSearch = { ref: null, handler: null, timeout: null, switching: false };
      watchQuickLobby();
      armQuickTimeout(DUEL_QUICK_WAIT, "No random player is online right now.");
      if (!$("overlay-duel").hidden) renderDuelOverlay();
    } catch (e) {
      if (gen !== duelQuickGen) return;
      duelWorking = false;
      if (online) teardownDuel(true, false);
      offerQuickBot("No random opponent could be reached.");
    }
  }
  function offerQuickBot(message) {
    duelQuickGen++;
    endQuickSearch();
    duelWorking = false;
    if (online) teardownDuel(true, false);
    duelView = "bot-offer";
    duelBotOfferMsg = message || "No random player is available right now.";
    duelMenuMsg = "";
    duelMenuBad = false;
    openOverlay("overlay-duel");
    renderDuelOverlay();
    SFX.play("click");
  }
  function cancelQuickSearch() {
    duelQuickGen++;
    endQuickSearch();
    duelWorking = false;
    duelView = "menu";
    duelMenuMsg = "";
    duelMenuBad = false;
    if (online) {
      teardownDuel(true, true);
    } else {
      openOverlay("overlay-duel");
      renderDuelOverlay();
    }
  }
  function backToDuelMenu() {
    duelQuickGen++;
    endQuickSearch();
    duelWorking = false;
    duelView = "menu";
    duelMenuMsg = "";
    duelMenuBad = false;
    if (online) teardownDuel(true, true);
    else {
      openOverlay("overlay-duel");
      renderDuelOverlay();
    }
  }

  // ---------- Local bot duel (reuses the host-authoritative duel engine) ----------
  function openBotLobby(levelId) {
    SFX.play("click");
    endQuickSearch();
    duelWorking = false;
    if (online) teardownDuel(true, false);
    const pick = isDuelLevelId(levelId) ? levelId : (isDuelLevelId(botVoteId) ? botVoteId : (nextLevelId() || "l1"));
    botVoteId = pick;
    duelView = "bot-lobby";
    duelMenuMsg = "";
    duelMenuBad = false;
    openOverlay("overlay-duel");
    renderDuelOverlay();
  }
  function makeBotDuelRef(o) {
    const applyPatch = patch => {
      const next = Object.assign({}, o.room || {});
      if (patch && typeof patch === "object") Object.assign(next, patch);
      next.updated = Date.now();
      applyDuelRoom(next);
    };
    const child = name => ({
      set(val) {
        if (name === "game") {
          const next = Object.assign({}, o.room || {}, { game: val, updated: Date.now() });
          applyDuelRoom(next);
        }
        return Promise.resolve();
      },
      update(patch) { applyPatch(patch); return Promise.resolve(); },
      remove() { return Promise.resolve(); }
    });
    return {
      child,
      update(patch) { applyPatch(patch); return Promise.resolve(); },
      remove() { return Promise.resolve(); }
    };
  }
  function startBotDuel(levelId) {
    if (online) teardownDuel(true, false);
    duelQuickGen++;
    endQuickSearch();
    const lvId = isDuelLevelId(levelId) ? levelId : (isDuelLevelId(botVoteId) ? botVoteId : (nextLevelId() || "l1"));
    const level = duelLevelById(lvId) || sortedLevels()[0];
    if (!level) return;
    botVoteId = level.id;
    const heroId = state.hero || ART.HEROES[0].id;
    const others = ART.HEROES.filter(h => h.id !== heroId);
    const botHero = (others[Math.floor(Math.random() * others.length)] || ART.HEROES[0]).id;
    const room = {
      created: Date.now(), updated: Date.now(), round: 0, levelId: level.id, quick: true, bot: true,
      host: { key: ensurePlayerKey(), name: cleanName(state.name) || "Wordrunner", hero: heroId, here: true },
      guest: { key: "bot", name: "Byte Bot", hero: botHero, here: true }
    };
    const o = {
      code: "BOT", role: "host", ref: null, db: null, offs: [], room,
      game: null, connected: true, everConnected: true,
      pendingSeq: null, queuedMove: null, firstRoom: true,
      showResult: false, leftNotice: false, leftName: "",
      quick: true, bot: true, public: false, lobbyRef: null, lobbySig: "",
      lobbyCreatedAt: 0, lobbyHeartbeat: null, quickStartTimer: null, botTimer: null
    };
    o.ref = makeBotDuelRef(o);
    online = o;
    clearDuelSaved();
    duelView = "menu";
    duelMenuMsg = "";
    duelMenuBad = false;
    duelWorking = false;
    clearQuickTimeout();
    stopQuickWatcher();
    startDuelRound(level.id);
  }
  function scheduleBotTurn() {
    const o = online;
    if (!o || !o.bot || duelAnimating) return;
    const g = o.room && o.room.game;
    if (!g || g.status !== "playing" || g.turn !== "guest") return;
    if (o.botTimer) clearTimeout(o.botTimer);
    o.botTimer = setTimeout(() => {
      o.botTimer = null;
      if (online !== o || !o.bot || duelAnimating) return;
      const cur = o.room && o.room.game;
      if (!cur || cur.status !== "playing" || cur.turn !== "guest") return;
      const idle = duelCards(cur).filter(c => c && c.state === "idle");
      if (!idle.length) return;
      const smart = Math.random() < 0.58;
      const right = idle.find(c => c.id === cur.demand);
      let pick = null;
      if (smart && right) pick = right;
      else {
        const wrongs = idle.filter(c => c.id !== cur.demand);
        pick = wrongs.length ? wrongs[Math.floor(Math.random() * wrongs.length)] : (right || idle[0]);
      }
      if (pick) hostDuelFlip(pick.id);
    }, 900 + Math.floor(Math.random() * 500));
  }

  // ---------- overlay rendering ----------
  function duelNameRowHTML() {
    return `<div class="duel-name-row">
      <label for="duel-name-input">Your name</label>
      <input id="duel-name-input" class="name-input" maxlength="16" placeholder="Wordrunner" autocomplete="nickname" spellcheck="false" value="${esc(state.name || "")}">
    </div>`;
  }

  function captureDuelNameInput() {
    const input = $("duel-name-input");
    if (!input) return;
    const val = cleanName(input.value);
    if (!val || state.name === val) return;
    state.name = val;
    saveState();
    const pn = $("player-name");
    if (pn) pn.value = val;
    const ln = $("leader-name-input");
    if (ln) ln.value = val;
    renderHeroPanel();
  }

  function duelMenuHTML() {
    return `<p class="eyebrow">Turn-based online</p>
      <h2 id="duel-title">Word Duel</h2>
      <p class="modal-line">Take turns with a friend on two devices. Correct flips hit the monster and pass the turn; wrong flips cost a heart. Once you're connected, both players vote for a level (All levels included) and the host starts the duel.</p>
      ${duelNameRowHTML()}
      <div class="duel-menu-actions">
        <button class="btn primary duel-quick-btn" type="button" data-duel-action="quick"${duelWorking ? " disabled" : ""}>⚡ Quick Play</button>
        <button class="btn ghost duel-quick-btn" type="button" data-duel-action="private"${duelWorking ? " disabled" : ""}>🔒 Private Game</button>
      </div>
      <p class="duel-quick-hint">Quick Play finds a random opponent — or lets you try Byte Bot. Private Game creates a room code or joins a friend's room.</p>
      <p class="duel-status${duelMenuBad ? " is-bad" : ""}" role="status">${esc(duelMenuMsg || "Both players need an internet connection. No account required.")}</p>
      <div class="modal-actions">
        <button class="btn ghost" type="button" data-duel-action="close"${duelWorking ? " disabled" : ""}>Close</button>
      </div>`;
  }

  function duelPrivateHTML() {
    const saved = savedDuelRoom();
    const savedBtn = saved ? `<button class="btn ghost" type="button" data-duel-action="rejoin"${duelWorking ? " disabled" : ""}>↻ Rejoin room ${esc(saved.code)}</button>` : "";
    return `<p class="eyebrow">Private Game</p>
      <h2 id="duel-title">Play with a friend</h2>
      <p class="modal-line">Create a room and share the 4-letter code, or enter a friend's code to join their room. Both players need to be online to connect.</p>
      ${duelNameRowHTML()}
      <div class="duel-menu-actions">
        <button class="btn primary" type="button" data-duel-action="create"${duelWorking ? " disabled" : ""}>Create a room ⚔</button>
        ${savedBtn}
      </div>
      <div class="duel-join-row">
        <label for="duel-code-input">Join with a room code</label>
        <div class="duel-join-line">
          <input id="duel-code-input" class="name-input duel-code-input" maxlength="4" placeholder="CODE" autocapitalize="characters" autocomplete="off" spellcheck="false">
          <button class="btn ghost" type="button" data-duel-action="join"${duelWorking ? " disabled" : ""}>Join</button>
        </div>
      </div>
      <p class="duel-status${duelMenuBad ? " is-bad" : ""}" role="status">${esc(duelWorking ? duelMenuMsg : duelMenuMsg || "Create a room code or enter one to join.")}</p>
      <div class="modal-actions">
        <button class="btn ghost" type="button" data-duel-action="back-menu"${duelWorking ? " disabled" : ""}>← Back</button>
        <button class="btn ghost" type="button" data-duel-action="close"${duelWorking ? " disabled" : ""}>Close</button>
      </div>`;
  }

  function duelSearchingHTML() {
    const matched = !!(online && (online.role === "guest" || (online.room && online.room.guest && online.room.guest.here)));
    const waitingHost = online && online.role === "guest" && online.room && online.room.host && online.room.host.here === false;
    const title = matched ? "Opponent found!" : "Finding an opponent…";
    const line = matched
      ? "Match found — starting your duel…"
      : (waitingHost ? "Waiting for the host to come online…" : "Looking for another Wordrunner online. This usually takes a few seconds.");
    return `<p class="eyebrow">Quick Play</p>
      <h2 id="duel-title">${title}</h2>
      <div class="duel-search${matched ? " is-matched" : ""}">
        <span class="duel-search-spin" aria-hidden="true"></span>
        <p class="modal-line">${esc(line)}</p>
      </div>
      <p class="duel-status" role="status">${matched ? "Get ready!" : "Searching public rooms…"}</p>
      <div class="modal-actions">
        <button class="btn ghost" type="button" data-duel-action="cancel-search">Cancel search</button>
      </div>`;
  }

  function duelBotOfferHTML() {
    return `<p class="eyebrow">Quick Play</p>
      <h2 id="duel-title">No player found</h2>
      <p class="modal-line">${esc(duelBotOfferMsg || "No random player is available right now.")} Do you want to play with a bot?</p>
      <div class="duel-bot-card">
        <span class="duel-bot-ico" aria-hidden="true">🤖</span>
        <div><b>Byte Bot</b><small>A friendly duel bot: right flips hit, wrong flips cost a heart. On the next screen you vote for the level — including All levels.</small></div>
      </div>
      <div class="modal-actions">
        <button class="btn primary" type="button" data-duel-action="play-bot">🤖 Play with bot</button>
        <button class="btn ghost" type="button" data-duel-action="back-menu">No, back</button>
      </div>`;
  }

  function botLobbyHTML() {
    const lv = duelLevelById(botVoteId) || sortedLevels()[0];
    const hero = ART.heroById(state.hero || ART.HEROES[0].id);
    const myName = cleanName(state.name) || "You";
    const voteDetail = lv.kind === "all"
      ? `all ${poolForLevel(lv).length} words mixed together`
      : (lv.kind === "boss" ? `boss · ${lv.ru}` : `level ${lv.n} · ${lv.ru}`);
    return `<p class="eyebrow">Quick Play · Bot duel</p>
      <h2 id="duel-title">Vote for the level</h2>
      <p class="modal-line">No human opponent answered, so Byte Bot stepped in. Pick any level — including All levels — then start the duel.</p>
      <div class="duel-seats">
        <div class="duel-seat is-here is-me">
          <div class="duel-seat-art">${ART.heroSVG(hero.id, { sword: 0, armor: 0 })}</div>
          <div class="duel-seat-info"><small>P1 · You</small><b>${esc(myName)}</b><span>Connected</span></div>
        </div>
        <div class="duel-seat is-here">
          <div class="duel-seat-art" aria-hidden="true">🤖</div>
          <div class="duel-seat-info"><small>P2 · Bot</small><b>Byte Bot</b><span>Ready to duel</span></div>
        </div>
      </div>
      <div class="duel-level-box">
        <label class="duel-pick-label" for="duel-level-select">Vote for the level</label>
        <select id="duel-level-select" class="duel-select">${duelLevelOptionsHTML(lv.id)}</select>
        <p class="duel-vote-line">Your vote: ${esc(lv.title.replace(/^Boss · /, ""))} — ${esc(voteDetail)}.</p>
        ${duelLevelPreviewHTML(lv)}
        <p class="duel-rules">Turns alternate. Correct flip: +1 hit, 1 monster damage. Wrong flip: lose 1 heart and the turn passes. Monster defeated or opponent out of hearts ends the duel; more hits wins (final hit breaks a tie).</p>
      </div>
      <div class="modal-actions">
        <button class="btn primary" type="button" data-duel-action="start-bot">Start duel vs Byte Bot ⚔</button>
        <button class="btn ghost" type="button" data-duel-action="bot-back">Back</button>
      </div>`;
  }

  function duelSeatHTML(role, room) {
    const rec = room && room[role];
    const here = !!(rec && rec.here);
    const hero = rec && rec.hero ? ART.heroById(rec.hero) : null;
    const name = rec ? (cleanName(rec.name) || (role === "host" ? "Host" : "Guest")) : (role === "host" ? "Host" : "Waiting…");
    const label = role === "host" ? "P1 · Host" : "P2 · Guest";
    const stateText = here ? "Connected" : rec ? "Disconnected" : "Waiting to join";
    return `<div class="duel-seat${here ? " is-here" : " is-empty"}${online && role === online.role ? " is-me" : ""}">
      <div class="duel-seat-art">${hero ? ART.heroSVG(hero.id, { sword: 0, armor: 0 }) : "?"}</div>
      <div class="duel-seat-info">
        <small>${label}${online && role === online.role ? " · you" : ""}</small>
        <b>${esc(name)}</b>
        <span>${stateText}</span>
      </div>
    </div>`;
  }

  function duelLevelOptionsHTML(selectId) {
    const allOpt = `<option value="${ALL_LEVEL_ID}"${selectId === ALL_LEVEL_ID ? " selected" : ""}>✦ All levels · Все уровни — every word (${D.WORDS.length})</option>`;
    const opts = sortedLevels().map(lv =>
      `<option value="${lv.id}"${lv.id === selectId ? " selected" : ""}>${lv.kind === "boss" ? "Boss " : "Level "}${lv.n} · ${esc(lv.title.replace(/^Boss · /, ""))} — ${esc(lv.ru)}</option>`
    ).join("");
    return allOpt + opts;
  }

  function duelLevelPreviewHTML(level) {
    const hp = duelMonsterMaxHp(level);
    const pool = poolForLevel(level);
    const isAll = level.kind === "all";
    const isBoss = level.kind === "boss" || isAll;
    const tag = isAll ? "Mixed deck" : (level.kind === "boss" ? "Boss" : "Level " + level.n);
    return `<div class="duel-preview">
      <div class="duel-preview-art${isBoss ? " is-boss" : ""}">${ART.monsterSVG(level.monster.type, level.monster.palette, { boss: isBoss, label: level.monster.name })}</div>
      <div class="duel-preview-info">
        <small>${tag} · ${esc(level.ru)}</small>
        <b>${esc(level.title)}</b>
        <div class="duel-preview-meta">
          <span>👹 ${hp} monster HP</span>
          <span>🃏 ${level.hand || 4} cards</span>
          <span>🗂 ${pool.length} words</span>
          <span>❤ ${D.BASE_HP} hearts each</span>
        </div>
        <p>${esc(level.tagline || "")}</p>
      </div>
    </div>`;
  }

  function duelLevelTitle(levelId) {
    const lv = duelLevelById(levelId);
    return lv ? lv.title.replace(/^Boss · /, "") : "";
  }

  function duelVoteCardHTML(role, room, info) {
    const voteId = info[role];
    const lv = voteId ? duelLevelById(voteId) : null;
    const me = online && role === online.role;
    const here = !!(room[role] && room[role].here);
    const label = lv
      ? esc(lv.title.replace(/^Boss · /, ""))
      : (here ? "No vote yet" : "Waiting to join");
    const sub = lv
      ? esc((lv.kind === "boss" ? "Boss" : lv.kind === "all" ? poolForLevel(lv).length + " words" : "Lv " + lv.n) + " · " + lv.ru)
      : (here ? "Pick a level below" : "Not connected");
    return `<div class="duel-vote-card${lv ? " has-vote" : ""}${me ? " is-me" : ""}${here ? " is-here" : " is-empty"}">
      <small>${role === "host" ? "P1 · Host" : "P2 · Guest"}${me ? " · you" : ""}</small>
      <b>${label}</b>
      <span>${sub}</span>
    </div>`;
  }

  function duelLobbyHTML() {
    const room = duelRoom();
    const isHost = online.role === "host";
    const guestHere = !!(room.guest && room.guest.here);
    const hostHere = !!(room.host && room.host.here);
    const info = duelVotesInfo(room);
    const myVote = info[online.role === "guest" ? "guest" : "host"];
    const selectId = myVote || info.host || info.guest || info.fallbackId;
    const picker = `<label class="duel-pick-label" for="duel-level-select">${myVote ? "Change your level vote" : "Vote for the level"}</label>
      <select id="duel-level-select" class="duel-select">${duelLevelOptionsHTML(selectId)}</select>`;
    const hostTitle = info.host ? duelLevelTitle(info.host) : "";
    const guestTitle = info.guest ? duelLevelTitle(info.guest) : "";
    let voteLine;
    if (info.agreed) voteLine = `Both players voted ${hostTitle} — ready to start!`;
    else if (info.split) voteLine = `Votes split: Host → ${hostTitle}, Guest → ${guestTitle}. The host's start picks one of the two at random.`;
    else if (info.host) voteLine = guestHere
      ? `Host voted ${hostTitle}. Guest can vote too — or the host can start.`
      : `Host voted ${hostTitle}. Waiting for an opponent to join…`;
    else if (info.guest) voteLine = hostHere
      ? `Guest voted ${guestTitle}. Host can vote too — or start with this level.`
      : `Guest voted ${guestTitle}. Waiting for the host to return…`;
    else voteLine = guestHere
      ? "Both players are connected — vote for a level!"
      : "Share the room code with a friend. You can already vote for a level while you wait.";
    let preview;
    if (info.split) {
      const hostLevel = duelLevelById(info.host) || sortedLevels()[0];
      const guestLevel = duelLevelById(info.guest) || sortedLevels()[0];
      preview = `<div class="duel-vote-previews">
        <div class="duel-vote-preview"><span class="duel-vote-tag host">Host vote</span>${duelLevelPreviewHTML(hostLevel)}</div>
        <div class="duel-vote-preview"><span class="duel-vote-tag guest">Guest vote</span>${duelLevelPreviewHTML(guestLevel)}</div>
      </div>`;
    } else {
      const level = duelLevelById(info.levelId) || sortedLevels()[0];
      preview = duelLevelPreviewHTML(level);
    }
    const startLabel = info.split ? "Start duel (random vote) ⚔" : "Start duel ⚔";
    const foot = isHost
      ? `<button class="btn primary" type="button" data-duel-action="start"${guestHere ? "" : " disabled"}>${guestHere ? startLabel : "Waiting for opponent…"}</button>
         <button class="btn ghost" type="button" data-duel-action="leave">Leave room</button>`
      : `<button class="btn ghost" type="button" data-duel-action="leave">Leave room</button>`;
    const status = isHost
      ? (guestHere ? "Opponent connected. Vote for the level, then start when you're both ready." : "Share the room code with a friend. Waiting for them to join…")
      : (hostHere ? "Connected. Vote for the level and wait for the host to start." : "Host disconnected — waiting for the host to return…");
    return `<p class="eyebrow">${isHost ? "You are the host" : "You joined as guest"}</p>
      <h2 id="duel-title">Duel room</h2>
      <div class="duel-code-row">
        <span class="duel-code" id="duel-room-code">${esc(online.code)}</span>
        <button class="btn ghost" type="button" data-duel-action="copy">Copy code</button>
      </div>
      <p class="modal-line duel-share">${status}</p>
      <div class="duel-seats">${duelSeatHTML("host", room)}${duelSeatHTML("guest", room)}</div>
      <div class="duel-votes">
        ${duelVoteCardHTML("host", room, info)}
        ${duelVoteCardHTML("guest", room, info)}
      </div>
      <div class="duel-level-box">
        ${picker}
        <p class="duel-vote-line">${esc(voteLine)}</p>
        ${preview}
        <p class="duel-rules">Turns alternate. Correct flip: +1 hit, 1 monster damage. Wrong flip: lose 1 heart and the turn passes. Monster defeated or opponent out of hearts ends the duel; more hits wins (final hit breaks a tie).</p>
      </div>
      <div class="modal-actions">${foot}</div>`;
  }

  function duelResultHTML() {
    const room = duelRoom();
    const g = room.game || {};
    const level = duelLevelById(g.levelId) || sortedLevels()[0];
    if (online.leftNotice) {
      const who = online.leftName || "Your opponent";
      return `<p class="eyebrow">Duel room ${esc(online.code)}</p>
        <h2 id="duel-title">Opponent left</h2>
        <p class="modal-line">${esc(who)} left the room before the duel finished.</p>
        <div class="modal-actions">
          ${online.role === "host" ? '<button class="btn primary" type="button" data-duel-action="to-lobby">Back to room</button>' : ""}
          <button class="btn ghost" type="button" data-duel-action="leave">Leave room</button>
        </div>`;
    }
    const winner = g.winner === "host" || g.winner === "guest" ? g.winner : null;
    const winName = winner ? duelName(winner) : "Nobody";
    const mine = winner && winner === online.role;
    const row = role => {
      const rec = room[role] || {};
      const name = cleanName(rec.name) || (role === "host" ? "Host" : "Guest");
      const hits = Math.max(0, Math.floor(Number(g.hits && g.hits[role]) || 0));
      const hp = Math.max(0, Math.floor(Number(g.hearts && g.hearts[role]) || 0));
      return `<div class="duel-result-row${winner === role ? " is-winner" : ""}${role === online.role ? " is-me" : ""}">
        <span class="duel-result-role">${role === "host" ? "P1 · Host" : "P2 · Guest"}${role === online.role ? " · you" : ""}</span>
        <b>${esc(name)}</b>
        <span class="duel-result-score"><i>⚔ ${hits} hits</i><i>❤ ${hp}/${D.BASE_HP}</i></span>
      </div>`;
    };
    const actions = online.bot
      ? `<button class="btn primary" type="button" data-duel-action="rematch">Rematch ⚔</button>
         <button class="btn ghost" type="button" data-duel-action="change-level">Change level</button>
         <button class="btn ghost" type="button" data-duel-action="leave">Back to Duels</button>`
      : online.role === "host"
      ? `<button class="btn primary" type="button" data-duel-action="rematch">Rematch ⚔</button>
         ${online.quick ? "" : '<button class="btn ghost" type="button" data-duel-action="to-lobby">Change level</button>'}
         <button class="btn ghost" type="button" data-duel-action="leave">Leave room</button>`
      : `<span class="duel-wait">Waiting for the host to start a rematch${online.quick ? "" : " or pick a new level"}…</span>
         <button class="btn ghost" type="button" data-duel-action="leave">Leave room</button>`;
    const kicker = online.bot ? `${esc(level.title)} · Bot duel` : `${esc(level.title)} · Room ${esc(online.code)}`;
    return `<p class="eyebrow">${kicker}</p>
      <h2 id="duel-title">${mine ? "You win! 🏆" : `${esc(winName)} wins!`}</h2>
      <p class="modal-line">${mine ? "Clean flips and steady nerves — the monster falls in your favour." : "Good duel! Pick a rematch or a new level to even the score."}</p>
      <div class="duel-result-grid">${row("host")}${row("guest")}</div>
      <div class="modal-actions">${actions}</div>`;
  }

  function renderDuelOverlay() {
    const box = $("duel-content");
    if (!box) return;
    if (!online) {
      if (duelView === "bot-offer") box.innerHTML = duelBotOfferHTML();
      else if (duelView === "bot-lobby") box.innerHTML = botLobbyHTML();
      else if (duelView === "searching") box.innerHTML = duelSearchingHTML();
      else if (duelView === "private") box.innerHTML = duelPrivateHTML();
      else box.innerHTML = duelMenuHTML();
      return;
    }
    const room = online.room || {};
    const g = room.game;
    if (g && g.status === "over" && online.showResult) {
      box.innerHTML = duelResultHTML();
      return;
    }
    if (online.quick && duelView === "searching" && !g) {
      box.innerHTML = duelSearchingHTML();
      return;
    }
    box.innerHTML = duelLobbyHTML();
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
    if (document.querySelector(".overlay:not([hidden])")) return false;
    if (battle.online) {
      if (duelAnimating || battle.pending) return false;
      if (!online || !online.room || online.connected === false) return false;
      if (online.role === "guest" && online.room.host && online.room.host.here === false) return false;
      const g = online.room.game;
      return !!(g && g.status === "playing" && g.turn === online.role);
    }
    return true;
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

  function ensureSoundReady() {
    // The SFX AudioContext unlocks on first user interaction (pointerdown/keydown).
    // This function ensures it's running before level sounds play.
    // If already unlocked, this is a no-op.
    try { if (SFX && SFX.isMuted() !== true) SFX.play("click"); } catch (e) { /* ignore */ }
  }

  function startBattle(level, opts) {
    if (!level || !state.hero) return;
    // Ensure sound system is unlocked/ready before level starts
    ensureSoundReady();
    const o = opts || {};
    closeOverlays();
    resetDuelChrome();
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
    pronounceWord(c.word);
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
    if (b.online) { duelSubmitFlip(c.word.id); return; }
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

  function spawnHurtBurst(forRival) {
    const xRange = forRival ? [24, 42] : [10, 26];
    const yRange = forRival ? [26, 52] : [40, 74];
    spawnSparks({ count: 10, xRange, yRange, spread: 70, colors: ["#ff5a72", "#ffb3c0", "#ffffff"] });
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
      $("death-words").innerHTML = `<h4>Words to remember</h4><div class="word-chips">${show.map(wordChipHTML).join("")}</div>`;
      openOverlay("overlay-death");
    }, 700);
  }

  function requestLeaveBattle() {
    if (!battle) { enterMap(); return; }
    if (battle.online) {
      if (duelAnimating) {
        toast("Hold on — finish the current strike first!");
        return;
      }
      const code = online ? online.code : "";
      const leaveText = online && online.bot
        ? "Leave the duel against Byte Bot?"
        : `You will leave room ${code} and the duel ends for this device.`;
      openConfirm("Leave this duel?", leaveText, "Leave duel", () => {
        if (!online) return;
        SFX.play("click");
        teardownDuel(true, false);
      });
      return;
    }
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
    if (overlayVisible("overlay-duel")) {
      if (isEsc) {
        e.preventDefault();
        if (duelView === "bot-offer" || duelView === "bot-lobby" || duelView === "private") backToDuelMenu();
        else if (duelView === "searching" && !duelAnimating) cancelQuickSearch();
        else if (!online && !duelWorking) { SFX.play("click"); closeOverlays(); }
        else if (online && online.role === "host" && online.room && online.room.game && online.room.game.status === "over") {
          if (online.bot || online.quick) leaveDuelRoom(true);
          else duelBackToLobby();
        }
      }
      return;
    }
    if (overlayVisible("overlay-study")) {
      if (isLeft) { e.preventDefault(); if (!e.repeat) studyGo(-1); }
      else if (isRight) { e.preventDefault(); if (!e.repeat) studyGo(1); }
      else if (isSpace) { e.preventDefault(); if (!e.repeat) toggleStudyFlip(); }
      else if (isEsc) { e.preventDefault(); SFX.play("click"); closeOverlays(); }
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

  function syncRomanizeToggle() {
    const on = !!state.romanize;
    const tog = $("toggle-romanize");
    if (tog) tog.checked = on;
    const btn = $("btn-romanize");
    if (btn) {
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      btn.title = on ? "Romanized words: on" : "Romanized words: off";
    }
  }

  function setRomanize(on) {
    state.romanize = !!on;
    saveState();
    syncRomanizeToggle();
    if (currentScreen === "map") renderMap();
    if (overlayVisible("overlay-study")) renderStudy();
    if (battle && battle.online) {
      if (!duelAnimating) {
        renderDuelBoard(online && online.room && online.room.game);
        renderHand();
      }
    } else if (battle && currentScreen === "battle" && !battle.ended) {
      renderHand();
    }
  }

  function openSettings() {
    const zone = $("danger-zone");
    if (zone) zone.open = false;
    syncRomanizeToggle();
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
    const keepName = state.name, keepKey = state.playerKey, keepRomanize = state.romanize;
    if (online) teardownDuel(true, false);
    state = defaultState();
    state.name = keepName;
    state.playerKey = keepKey;
    state.romanize = keepRomanize;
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
    pendingPlayAfterStory = false;
    heroPanelSig = "";
    closeOverlays();
    renderHeroSelect();
    showScreen("hero");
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

    $("btn-brand").addEventListener("click", async () => {
      SFX.play("click");
      try {
        if (navigator.onLine) {
          if (window.caches) {
            const keys = await caches.keys();
            await Promise.all(keys.map(k => caches.delete(k)));
          }
          if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
            const regs = await navigator.serviceWorker.getRegistrations();
            await Promise.all(regs.map(r => r.unregister()));
          }
        }
      } catch (e) { /* ignore */ }
      window.location.reload();
    });
    const btnPlay = $("btn-dungeonplay");
    if (btnPlay) btnPlay.addEventListener("click", () => {
      SFX.play("click");
      playNextLevel();
    });
    $("btn-map").addEventListener("click", () => {
      if (currentScreen === "battle") requestLeaveBattle();
    });
    $("btn-how").addEventListener("click", () => { SFX.play("click"); openOverlay("overlay-how"); });
    $("btn-how-close").addEventListener("click", () => { SFX.play("click"); closeOverlays(); });

    $("btn-study").addEventListener("click", openStudy);
    const btnDuel = $("btn-online");
    if (btnDuel) btnDuel.addEventListener("click", () => {
      SFX.play("click");
      if (!online) openDuelMenu();
      else { openOverlay("overlay-duel"); renderDuelOverlay(); }
    });
    const duelContent = $("duel-content");
    if (duelContent) {
      duelContent.addEventListener("click", e => {
        const btn = e.target.closest("[data-duel-action]");
        if (!btn || btn.disabled) return;
        const action = btn.dataset.duelAction;
        if (action === "quick") { SFX.play("click"); startQuickPlay(); }
        else if (action === "private") { SFX.play("click"); captureDuelNameInput(); duelView = "private"; duelMenuMsg = ""; duelMenuBad = false; renderDuelOverlay(); }
        else if (action === "cancel-search") { SFX.play("click"); cancelQuickSearch(); }
        else if (action === "play-bot") openBotLobby();
        else if (action === "start-bot") { SFX.play("go"); startBotDuel(botVoteId); }
        else if (action === "bot-back") { SFX.play("click"); backToDuelMenu(); }
        else if (action === "change-level") openBotLobby(online && online.room && online.room.game ? online.room.game.levelId : botVoteId);
        else if (action === "back-menu") { SFX.play("click"); captureDuelNameInput(); backToDuelMenu(); }
        else if (action === "create") { SFX.play("click"); createDuelRoom(); }
        else if (action === "join") {
          SFX.play("click");
          joinDuelRoom($("duel-code-input") ? $("duel-code-input").value : "");
        } else if (action === "rejoin") { SFX.play("click"); rejoinDuelRoom(); }
        else if (action === "close") { SFX.play("click"); closeOverlays(); }
        else if (action === "copy") copyDuelCode();
        else if (action === "start") { SFX.play("click"); startDuelRound(); }
        else if (action === "leave") leaveDuelRoom(true);
        else if (action === "rematch") startDuelRound(online && online.room && online.room.game ? online.room.game.levelId : null);
        else if (action === "to-lobby") duelBackToLobby();
      });
      duelContent.addEventListener("change", e => {
        if (!e.target || e.target.id !== "duel-level-select") return;
        if (!online && duelView === "bot-lobby") {
          const v = e.target.value;
          if (isDuelLevelId(v)) {
            botVoteId = v;
            SFX.play("click");
            renderDuelOverlay();
          }
          return;
        }
        duelVoteLevel(e.target.value);
      });
      duelContent.addEventListener("keydown", e => {
        if (e.key !== "Enter" || !e.target) return;
        if (e.target.id === "duel-code-input") {
          e.preventDefault();
          SFX.play("click");
          joinDuelRoom(e.target.value);
        } else if (e.target.id === "duel-name-input") {
          e.preventDefault();
          if (duelView === "private" && !duelWorking) { SFX.play("click"); createDuelRoom(); }
        }
      });
    }
    $("btn-ach").addEventListener("click", () => { SFX.play("click"); renderAchList(); openOverlay("overlay-ach"); });
    $("btn-ach-close").addEventListener("click", () => { SFX.play("click"); closeOverlays(); });
    const btnPlayers = $("btn-players") || $("btn-leaders");
    if (btnPlayers) btnPlayers.addEventListener("click", () => openLeaderboard(false));
    $("btn-leaders-refresh").addEventListener("click", () => { SFX.play("click"); loadLeaderboard(false); });
    $("btn-leaders-close").addEventListener("click", () => { SFX.play("click"); closeOverlays(); });
    $("btn-save-name").addEventListener("click", saveLeaderName);
    const leaderName = $("leader-name-input");
    if (leaderName) leaderName.addEventListener("keydown", e => {
      if (e.key === "Enter") { e.preventDefault(); saveLeaderName(); }
    });
    $("btn-open-settings").addEventListener("click", () => { SFX.play("click"); openSettings(); });
    $("toggle-romanize").addEventListener("change", e => {
      SFX.play("click");
      setRomanize(e.target.checked);
    });
    const btnRomanize = $("btn-romanize");
    if (btnRomanize) btnRomanize.addEventListener("click", () => {
      SFX.play("click");
      setRomanize(!state.romanize);
    });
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
    $("study-chips").addEventListener("wheel", e => {
      const el = e.currentTarget;
      const max = el.scrollWidth - el.clientWidth;
      if (max <= 0 || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const next = clamp(el.scrollLeft + e.deltaY, 0, max);
      if (next !== el.scrollLeft) { e.preventDefault(); el.scrollLeft = next; }
    }, { passive: false });
    $("study-prev").addEventListener("click", () => studyGo(-1));
    $("study-next").addEventListener("click", () => studyGo(1));
    $("study-flip").addEventListener("click", toggleStudyFlip);
    $("study-close").addEventListener("click", () => { SFX.play("click"); closeOverlays(); });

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

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && online && online.db) {
      try { online.db.goOnline(); } catch (e) { /* ignore */ }
    }
  });

  function init() {
    if (!D || !ART) return;
    const versionEl = $("how-version");
    if (versionEl) versionEl.textContent = `Слово v${D.APP_VERSION} · Last updated ${D.APP_UPDATED}`;
    initSoundButton();
    initDisplayControls();
    syncRomanizeToggle();
    initAmbient();
    bindEvents();
    renderAchCount();
    checkAchievements();
    pendingPlayAfterStory = false;
    if (!state.hero) {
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
