// Chess Coach UI: adaptive dashboard, play vs coach, opening trainer and puzzles.
(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const C = window.Chess;
  const D = window.CHESS_DATA;
  const SFXLib = (typeof SFX !== "undefined" && SFX) ? SFX : window.SFX;
  const PIECE_NAME = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
  // Inline SVG chess pieces so they look the same on every device (no font needed).
  const BASE = '<rect x="10" y="36" width="25" height="5" rx="2.5"/>';
  const PIECE_SHAPE = {
    p: '<circle cx="22.5" cy="12" r="5.2"/><path d="M18.6 18.5 H26.4 C25.6 22 24.6 24 26 27 C29.5 29.5 31 33 31 36 H14 C14 33 15.5 29.5 19 27 C20.4 24 19.4 22 18.6 18.5 Z"/>' + BASE,
    n: '<path d="M13.5 36 C13.5 31 15.5 27 19 24.5 L14.5 23.5 C12 22.8 11.2 19.8 13 17.5 L20 9.5 C21.8 7.4 25 7.8 26.4 10.2 C28 13.5 28 17 30.5 20.5 C33.5 24.5 34 29 34 36 Z"/><circle class="eye" cx="18.2" cy="15.2" r="1.15"/>' + BASE,
    b: '<circle cx="22.5" cy="7.2" r="2.2"/><path d="M22.5 9.6 C18.8 12.6 16.2 16.4 16.2 20.2 C16.2 22.8 17.6 25 19.8 26.2 C17 28.4 15.4 32 15.4 36 H29.6 C29.6 32 28 28.4 25.2 26.2 C27.4 25 28.8 22.8 28.8 20.2 C28.8 16.4 26.2 12.6 22.5 9.6 Z"/><path class="detail" d="M22.5 14 V21 M19 17.5 H26"/>' + BASE,
    r: '<path d="M13 36 L13 20 L15.5 20 L15.5 11 H19.3 V14.5 H20.8 V11 H24.2 V14.5 H25.7 V11 H29.5 V20 L32 20 L32 36 Z"/>' + BASE,
    q: '<circle cx="10.2" cy="12" r="2.05"/><circle cx="16.5" cy="8.6" r="2.05"/><circle cx="22.5" cy="7.2" r="2.15"/><circle cx="28.5" cy="8.6" r="2.05"/><circle cx="34.8" cy="12" r="2.05"/><path d="M10.2 13 L13.5 26 L16.5 10 L19.5 25 L22.5 8.5 L25.5 25 L28.5 10 L31.5 26 L34.8 13 L32.8 36 H12.2 Z"/>' + BASE,
    k: '<path d="M20.7 3.2 H24.3 V6.5 H27.6 V10.1 H24.3 V13.2 H20.7 V10.1 H17.4 V6.5 H20.7 Z"/><path d="M14 36 C14 31 15.2 27 15.2 23.5 L12 15 L18.5 20 L22.5 13.5 L26.5 20 L33 15 L29.8 23.5 C29.8 27 31 31 31 36 Z"/>' + BASE
  };
  function pieceSvgMarkup(piece) {
    const white = piece === piece.toUpperCase();
    const shape = PIECE_SHAPE[piece.toLowerCase()];
    if (!shape) return "";
    return '<svg class="piece-svg ' + (white ? "white" : "black") + '" viewBox="0 0 45 45" aria-hidden="true" focusable="false">' + shape + "</svg>";
  }
  const STORE_KEY = "saraapp-chess-coach-v1";
  const SYNC_KEY = "saraapp-chess-coach-sync";
  const URL_DB = "https://saraapp-7afca-default-rtdb.asia-southeast1.firebasedatabase.app";
  const SKILLS = [
    { key: "tactics", label: "Tactics", icon: "⚡", color: "#f2c14e" },
    { key: "openings", label: "Openings", icon: "📖", color: "#37d6a0" },
    { key: "endgame", label: "Endgames", icon: "👑", color: "#7aa7ff" },
    { key: "play", label: "Playing", icon: "🎮", color: "#ff8fab" }
  ];
  const FB_ICON = { brilliant: "✨", best: "🎯", good: "👍", inaccuracy: "🤔", mistake: "😬", blunder: "💥" };

  const clamp = (n, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));
  const sfx = (name, arg) => { try { if (SFXLib) SFXLib.play(name, arg); } catch (e) { /* ignore */ } };

  // ---------------- Profile ----------------
  function freshProfile() {
    return {
      selfLevel: null,
      skills: { tactics: 0, openings: 0, endgame: 0, play: 0 },
      solvedPuzzles: [],
      learnedOpenings: [],
      practicedOpenings: [],
      games: { played: 0, wins: 0, draws: 0, losses: 0, history: [] },
      lastActive: null
    };
  }

  function normalizeProfile(raw) {
    const p = freshProfile();
    if (!raw || typeof raw !== "object") return p;
    p.selfLevel = typeof raw.selfLevel === "string" ? raw.selfLevel : null;
    if (raw.skills && typeof raw.skills === "object") {
      for (const s of SKILLS) p.skills[s.key] = clamp(Number(raw.skills[s.key]) || 0);
    }
    p.solvedPuzzles = Array.isArray(raw.solvedPuzzles) ? raw.solvedPuzzles.filter(x => typeof x === "string") : [];
    p.learnedOpenings = Array.isArray(raw.learnedOpenings) ? raw.learnedOpenings.filter(x => typeof x === "string") : [];
    p.practicedOpenings = Array.isArray(raw.practicedOpenings) ? raw.practicedOpenings.filter(x => typeof x === "string") : [];
    if (raw.games && typeof raw.games === "object") {
      p.games.played = Number(raw.games.played) || 0;
      p.games.wins = Number(raw.games.wins) || 0;
      p.games.draws = Number(raw.games.draws) || 0;
      p.games.losses = Number(raw.games.losses) || 0;
      p.games.history = Array.isArray(raw.games.history) ? raw.games.history.slice(-10) : [];
    }
    p.lastActive = raw.lastActive || null;
    return p;
  }

  function loadProfile() {
    try { return normalizeProfile(JSON.parse(localStorage.getItem(STORE_KEY) || "null")); }
    catch (e) { return freshProfile(); }
  }
  function saveProfile() {
    profile.lastActive = Date.now();
    try { localStorage.setItem(STORE_KEY, JSON.stringify(profile)); } catch (e) { /* ignore */ }
  }
  function bumpSkill(key, amount) {
    profile.skills[key] = clamp(profile.skills[key] + amount);
    saveProfile();
  }
  function weightedSkill() {
    const s = profile.skills;
    return s.tactics * 0.3 + s.openings * 0.2 + s.endgame * 0.2 + s.play * 0.3;
  }
  function estimatedRating() {
    return Math.round((400 + weightedSkill() * 12) / 10) * 10;
  }
  function levelBadge() {
    const r = estimatedRating();
    if (r < 800) return { name: "Beginner", icon: "🌱" };
    if (r < 1100) return { name: "Improving", icon: "📈" };
    if (r < 1400) return { name: "Club player", icon: "💪" };
    if (r < 1700) return { name: "Tournament", icon: "🏆" };
    return { name: "Expert", icon: "👑" };
  }
  function recommendedLevelKey() {
    const w = weightedSkill();
    if (w < 24) return "pawn";
    if (w < 50) return "knight";
    if (w < 74) return "bishop";
    return "queen";
  }
  function weakSkill() {
    let best = SKILLS[0];
    for (const s of SKILLS) if (profile.skills[s.key] < profile.skills[best.key]) best = s;
    return best.key;
  }
  function levelInfo(key) {
    return D.playLevels.find(l => l.id === key) || D.playLevels[1];
  }
  function allPuzzles() {
    const out = [];
    for (const pack of D.packs) for (const p of pack.puzzles) out.push({ pack, puzzle: p });
    return out;
  }
  function nextPuzzle() {
    const all = allPuzzles();
    const solved = new Set(profile.solvedPuzzles);
    return all.find(x => !solved.has(x.puzzle.id)) || all[Math.floor(Math.random() * all.length)];
  }
  function nextOpening() {
    const learned = new Set(profile.learnedOpenings);
    return D.openings.find(o => !learned.has(o.id)) || D.openings[Math.floor(Math.random() * D.openings.length)];
  }

  let profile = loadProfile();

  // ---------------- Tabs ----------------
  let currentTab = "coach";
  function showTab(name) {
    currentTab = name;
    document.querySelectorAll(".cc-tab").forEach(b => b.classList.toggle("active", b.dataset.tab === name));
    document.querySelectorAll(".cc-screen").forEach(s => s.classList.toggle("active", s.id === "screen-" + name));
    if (name === "coach") renderCoach();
    if (name === "openings" && !openingUI.opening) renderOpeningsList();
    if (name === "puzzles") renderPacks();
    if (name === "play") {
      if (play.status === "idle" || play.status === "over") showPlaySetupView();
    }
    try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch (e) { /* ignore */ }
  }

  // ---------------- Board renderer ----------------
  function renderBoard(el, state, opts) {
    const o = opts || {};
    const orientation = o.orientation === "b" ? "b" : "w";
    const selected = o.selected == null ? -1 : o.selected;
    const targets = o.targets || [];
    const last = o.lastMove || null;
    const hint = o.hint || null;
    const interactive = !!o.interactive;
    const checkSq = o.check && C.inCheck(state, state.turn) ? state.board.indexOf(state.turn === "w" ? "K" : "k") : -1;
    el.replaceChildren();
    el.classList.toggle("disabled", !interactive);
    for (let dr = 0; dr < 8; dr++) {
      for (let dc = 0; dc < 8; dc++) {
        const r = orientation === "w" ? dr : 7 - dr;
        const c = orientation === "w" ? dc : 7 - dc;
        const sq = r * 8 + c;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "cc-square " + ((r + c) % 2 === 0 ? "light" : "dark");
        if (sq === selected) btn.classList.add("sel");
        if (targets.includes(sq)) {
          btn.classList.add("target");
          if (state.board[sq]) btn.classList.add("cap");
        }
        if (last && (last.from === sq || last.to === sq)) btn.classList.add("last");
        if (hint && (hint.from === sq || hint.to === sq)) btn.classList.add("hint");
        if (sq === checkSq) btn.classList.add("check");
        const p = state.board[sq];
        btn.dataset.sq = String(sq);
        btn.setAttribute("aria-label", C.sqName(sq) + (p ? " " + PIECE_NAME[p.toLowerCase()] : ""));
        if (p) {
          const span = document.createElement("span");
          span.className = "cc-piece";
          span.innerHTML = pieceSvgMarkup(p);
          btn.append(span);
        }
        if (dr === 7) {
          const f = document.createElement("i");
          f.className = "cc-coord file";
          f.textContent = C.FILES[c];
          btn.append(f);
        }
        if (dc === 0) {
          const rk = document.createElement("i");
          rk.className = "cc-coord rank";
          rk.textContent = String(8 - r);
          btn.append(rk);
        }
        btn.addEventListener("click", () => {
          if (interactive && o.onSquare) o.onSquare(sq);
        });
        el.append(btn);
      }
    }
  }

  // ---------------- Promotion overlay ----------------
  let promoCallback = null;
  function openPromo(color, cb) {
    promoCallback = cb;
    const wrap = $("promo-choices");
    wrap.replaceChildren();
    for (const q of ["q", "r", "b", "n"]) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "promo-btn";
      b.innerHTML = pieceSvgMarkup(color === "w" ? q.toUpperCase() : q);
      b.setAttribute("aria-label", { q: "Queen", r: "Rook", b: "Bishop", n: "Knight" }[q]);
      b.addEventListener("click", () => {
        const cb2 = promoCallback;
        promoCallback = null;
        $("overlay-promo").hidden = true;
        if (cb2) cb2(q);
      });
      wrap.append(b);
    }
    $("overlay-promo").hidden = false;
  }
  function closePromo() {
    promoCallback = null;
    $("overlay-promo").hidden = true;
  }

  // ================= COACH TAB =================
  function buildOnboarding() {
    const wrap = $("onboarding-options");
    wrap.replaceChildren();
    for (const opt of D.onboarding) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "onboard-card";
      b.innerHTML = "<b></b><span></span>";
      b.querySelector("b").textContent = opt.title;
      b.querySelector("span").textContent = opt.desc;
      b.addEventListener("click", () => {
        profile = freshProfile();
        profile.selfLevel = opt.id;
        for (const s of SKILLS) profile.skills[s.key] = opt.skills[s.key] || 0;
        saveProfile();
        setup.level = recommendedLevelKey();
        setup.levelTouched = false;
        sfx("combo");
        renderCoach();
        renderPlaySetup();
      });
      wrap.append(b);
    }
  }

  function renderCoach() {
    const first = !profile.selfLevel;
    $("onboarding").hidden = !first;
    $("dashboard").hidden = first;
    if (first) return;

    const badge = levelBadge();
    const weak = weakSkill();
    const weakInfo = SKILLS.find(s => s.key === weak);
    $("coach-level-icon").textContent = badge.icon;
    $("coach-level-name").textContent = badge.name;
    $("coach-rating").textContent = "≈ " + estimatedRating();
    $("coach-greeting").textContent = weak === "play" ? "Let's play a game!" : weak === "tactics" ? "Time to sharpen your tactics!" : weak === "openings" ? "Let's learn a new opening!" : "Let's master the endgame!";
    $("coach-sub").textContent = "Your focus today: " + weakInfo.label.toLowerCase() + ". Small daily training grows your rating fast.";

    // Skill bars
    const bars = $("skill-bars");
    bars.replaceChildren();
    for (const s of SKILLS) {
      const val = Math.round(profile.skills[s.key]);
      const row = document.createElement("div");
      row.className = "skill-row";
      row.innerHTML = "<div class='skill-head'><b><span></span> <span class='lbl'></span></b><span class='skill-val'></span></div><div class='skill-track'><div class='skill-fill'></div></div>";
      row.querySelector(".skill-head b span:first-child").textContent = s.icon;
      row.querySelector(".lbl").textContent = s.label;
      row.querySelector(".skill-val").textContent = val + " / 100";
      const fill = row.querySelector(".skill-fill");
      fill.style.width = val + "%";
      fill.style.background = s.color;
      fill.style.color = s.color;
      bars.append(row);
    }

    // Today's plan
    const plan = $("plan-list");
    plan.replaceChildren();
    const items = [];
    if (weak === "tactics" || weak === "endgame") {
      const packId = weak === "endgame" ? "endgame" : "tactics";
      const pack = D.packs.find(p => p.id === packId);
      const solveDesc = weak === "endgame" ? "Solve an endgame puzzle" : "Solve a tactics puzzle";
      items.push({ icon: pack.icon, title: "Focus: " + pack.title, sub: solveDesc, weak: true, fn: () => openPack(packId) });
    } else if (weak === "openings") {
      const op = nextOpening();
      items.push({ icon: "📖", title: "Focus: " + op.name, sub: "Learn the moves and key ideas", weak: true, fn: () => openOpening(op.id) });
    } else {
      const key = recommendedLevelKey();
      items.push({ icon: "🎮", title: "Focus: play the coach", sub: "Face the " + levelInfo(key).title + " coach", weak: true, fn: () => playFromPlan(key) });
    }
    const np = nextPuzzle();
    items.push({ icon: np.pack.icon, title: "Puzzle: " + np.puzzle.name, sub: np.pack.title + " · find the best move", fn: () => openPack(np.pack.id, np.pack.puzzles.indexOf(np.puzzle)) });
    const no = nextOpening();
    items.push({ icon: "📖", title: "Opening: " + no.name, sub: no.summary, fn: () => openOpening(no.id) });
    const rl = recommendedLevelKey();
    items.push({ icon: "🎮", title: "Play vs " + levelInfo(rl).title + " coach", sub: "Estimated " + C.LEVELS[rl].rating + " strength", fn: () => playFromPlan(rl) });
    for (const it of items) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "plan-item" + (it.weak ? " weak" : "");
      b.innerHTML = "<span class='plan-ico'></span><span><b></b><small></small></span><span class='plan-arrow'>→</span>";
      b.querySelector(".plan-ico").textContent = it.icon;
      b.querySelector("b").textContent = it.title;
      b.querySelector("small").textContent = it.sub;
      b.addEventListener("click", () => { sfx("click"); it.fn(); });
      plan.append(b);
    }

    // Stats
    const totalPuzzles = allPuzzles().length;
    const solved = new Set(profile.solvedPuzzles).size;
    const g = profile.games;
    const winRate = g.played ? Math.round((g.wins / g.played) * 100) + "%" : "—";
    const stats = [
      { v: solved + " / " + totalPuzzles, l: "Puzzles solved" },
      { v: String(g.played), l: "Games played" },
      { v: winRate, l: "Win rate" },
      { v: new Set(profile.learnedOpenings).size + " / " + D.openings.length, l: "Openings learned" }
    ];
    const statWrap = $("stat-grid");
    statWrap.replaceChildren();
    for (const st of stats) {
      const d = document.createElement("div");
      d.className = "stat-box";
      d.innerHTML = "<b></b><small></small>";
      d.querySelector("b").textContent = st.v;
      d.querySelector("small").textContent = st.l;
      statWrap.append(d);
    }

    // Basics
    const basics = $("basics-list");
    basics.replaceChildren();
    for (const b of D.basics) {
      const d = document.createElement("div");
      d.className = "card cc-basics";
      d.innerHTML = "<div class='b-ico'></div><h2></h2><p></p>";
      d.querySelector(".b-ico").textContent = b.icon;
      d.querySelector("h2").textContent = b.title;
      d.querySelector("p").textContent = b.text;
      basics.append(d);
    }

    try {
      const saved = localStorage.getItem(SYNC_KEY);
      if (saved) {
        if (!$("sync-code").value) $("sync-code").value = saved;
        if (!$("sync-code-onboard").value) $("sync-code-onboard").value = saved;
      }
    } catch (e) { /* ignore */ }
  }

  function quickWorkout() {
    if (!profile.selfLevel) return;
    const weak = weakSkill();
    if (weak === "openings") { openOpening(nextOpening().id); return; }
    if (weak === "play") { playFromPlan(recommendedLevelKey()); return; }
    const prefer = weak === "endgame" ? "endgame" : "tactics";
    const pack = D.packs.find(p => p.id === prefer);
    const solved = new Set(profile.solvedPuzzles);
    let idx = pack.puzzles.findIndex(p => !solved.has(p.id));
    if (idx < 0) {
      const np = nextPuzzle();
      openPack(np.pack.id, np.pack.puzzles.indexOf(np.puzzle));
      return;
    }
    openPack(prefer, idx);
  }

  function playFromPlan(levelKey) {
    setup.level = levelKey;
    setup.levelTouched = true;
    renderPlaySetup();
    showTab("play");
    showPlaySetupView();
  }

  // ---------------- Sync (Firebase) ----------------
  function dbInit() {
    if (typeof firebase === "undefined") throw new Error("Online sync needs an internet connection.");
    if (!firebase.apps || !firebase.apps.length) firebase.initializeApp({ databaseURL: URL_DB });
    return firebase.database();
  }
  function setSync(msg, bad) {
    for (const id of ["sync-status", "sync-status-onboard"]) {
      const el = $(id);
      if (!el) continue;
      el.textContent = msg || "";
      el.style.color = bad ? "#ffa8a8" : "";
    }
  }
  function cleanCode(v) {
    return String(v || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4);
  }
  async function syncSave() {
    const code = cleanCode($("sync-code").value);
    $("sync-code").value = code;
    if (code.length !== 4) { setSync("Enter a 4-letter code (A–Z, 0–9).", true); return; }
    try {
      const db = dbInit();
      await db.ref("chessCoachRooms/" + code).set({ updated: Date.now(), data: JSON.stringify(profile) });
      try { localStorage.setItem(SYNC_KEY, code); } catch (e) { /* ignore */ }
      $("sync-code-onboard").value = code;
      setSync("Saved to code " + code + ".", false);
      sfx("pop");
    } catch (e) {
      setSync("Could not save: " + (e.message || "check your internet"), true);
    }
  }
  async function syncLoad(fromInput) {
    const input = fromInput || $("sync-code");
    const code = cleanCode(input.value);
    input.value = code;
    if (code.length !== 4) { setSync("Enter a 4-letter code (A–Z, 0–9).", true); return; }
    try {
      const db = dbInit();
      const snap = await db.ref("chessCoachRooms/" + code).once("value");
      const val = snap.val();
      if (!val || !val.data) { setSync("No saved profile found for " + code + ".", true); return; }
      profile = normalizeProfile(JSON.parse(val.data));
      saveProfile();
      try { localStorage.setItem(SYNC_KEY, code); } catch (e) { /* ignore */ }
      $("sync-code").value = code;
      $("sync-code-onboard").value = code;
      renderCoach();
      renderPlaySetup();
      setSync("Loaded profile from code " + code + ".", false);
      sfx("combo");
    } catch (e) {
      setSync("Could not load: " + (e.message || "check your internet"), true);
    }
  }

  // ================= PLAY TAB =================
  const setup = { side: "white", level: recommendedLevelKey(), levelTouched: false };
  const play = {
    state: null, level: "knight", playerColor: "w", orientation: "w",
    selected: -1, targets: [], lastMove: null, hint: null,
    history: [], thinking: false, status: "idle", gen: 0,
    feedbackOn: true, evalBefore: null, lastFb: null,
    fbCount: { brilliant: 0, best: 0, good: 0, inaccuracy: 0, mistake: 0, blunder: 0 },
    scored: false, resignArmed: false, resignTimer: null
  };

  function renderPlaySetup() {
    document.querySelectorAll("#side-pick .seg-btn").forEach(b => b.classList.toggle("active", b.dataset.side === setup.side));
    const grid = $("level-pick");
    grid.replaceChildren();
    const rec = recommendedLevelKey();
    if (!setup.levelTouched) setup.level = rec;
    for (const lv of D.playLevels) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "level-card" + (setup.level === lv.id ? " active" : "");
      b.innerHTML = "<b><span class='lvl-piece'></span> <span class='lname'></span><em></em></b><small></small>";
      b.querySelector(".lvl-piece").innerHTML = pieceSvgMarkup(lv.id ? lv.id[0] : "p");
      b.querySelector(".lname").textContent = lv.title;
      b.querySelector("small").textContent = lv.desc;
      if (lv.id === rec) b.querySelector("em").textContent = "Recommended";
      b.addEventListener("click", () => {
        setup.level = lv.id;
        setup.levelTouched = true;
        sfx("click");
        renderPlaySetup();
      });
      grid.append(b);
    }
    $("level-recommend").textContent = "Your coach recommends: " + levelInfo(rec).title + " (" + C.LEVELS[rec].rating + ") — based on your current skills.";
  }

  function showPlaySetupView() {
    play.gen++;
    play.status = "idle";
    play.thinking = false;
    $("play-setup").hidden = false;
    $("play-game").hidden = true;
    renderPlaySetup();
  }

  function startGame() {
    const side = setup.side === "random" ? (Math.random() < 0.5 ? "w" : "b") : setup.side === "black" ? "b" : "w";
    play.gen++;
    play.level = setup.level;
    play.playerColor = side;
    play.orientation = side;
    play.state = C.parseFen(C.START_FEN);
    play.selected = -1;
    play.targets = [];
    play.lastMove = null;
    play.hint = null;
    play.history = [];
    play.thinking = false;
    play.status = "playing";
    play.feedbackOn = $("coach-feedback").checked;
    play.evalBefore = null;
    play.lastFb = null;
    play.fbCount = { brilliant: 0, best: 0, good: 0, inaccuracy: 0, mistake: 0, blunder: 0 };
    play.scored = false;
    play.resignArmed = false;
    $("overlay-result").hidden = true;
    $("play-setup").hidden = true;
    $("play-game").hidden = false;
    resetFeedbackCard();
    renderPlayAll();
    sfx("spark");
    if (play.playerColor === "b") scheduleAI();
    else prepareEval();
  }

  function prepareEval() {
    if (play.status !== "playing" || !play.state || play.state.turn !== play.playerColor) return;
    play.evalBefore = C.analyze(play.state, 2, 90);
  }

  function resetFeedbackCard() {
    const card = $("play-feedback-card");
    card.className = "card cc-feedback-card";
    $("play-fb-icon").textContent = "🎓";
    $("play-fb-label").textContent = "Coach is watching";
    $("play-fb-tip").textContent = "Make your move — I'll tell you how it went.";
  }

  function showFeedback(key) {
    const fb = D.feedback[key];
    if (!fb) return;
    play.lastFb = key;
    const card = $("play-feedback-card");
    card.className = "card cc-feedback-card " + fb.cls;
    $("play-fb-icon").textContent = FB_ICON[key] || "🎓";
    $("play-fb-label").textContent = fb.label;
    $("play-fb-tip").textContent = fb.tip;
  }

  function playStatusText() {
    if (!play.state) return "";
    if (play.status === "over") return play.statusLabel || "Game over";
    if (play.thinking) return "Coach's move";
    if (play.state.turn === play.playerColor) {
      return C.inCheck(play.state, play.state.turn) ? "Your move — check!" : "Your move";
    }
    return "Coach's move";
  }

  function renderPlayerTags() {
    const coachLv = C.LEVELS[play.level] || C.LEVELS.knight;
    const info = levelInfo(play.level);
    const topIsCoach = play.orientation === play.playerColor;
    const topName = topIsCoach ? "Coach " + info.title : "You";
    const bottomName = topIsCoach ? "You" : "Coach " + info.title;
    const topSub = topIsCoach ? "≈ " + coachLv.rating : (play.playerColor === "w" ? "White" : "Black");
    const bottomSub = topIsCoach ? (play.playerColor === "w" ? "White" : "Black") : "≈ " + coachLv.rating;
    $("play-top-tag").innerHTML = "<b><span class='tag-ico'>" + (topIsCoach ? "🤖" : "🙂") + "</span><span class='tname'></span></b><span class='tag-right'></span>";
    $("play-top-tag").querySelector(".tname").textContent = topName;
    $("play-top-tag").querySelector(".tag-right").textContent = topSub;
    $("play-bottom-tag").innerHTML = "<b><span class='tag-ico'>" + (topIsCoach ? "🙂" : "🤖") + "</span><span class='tname'></span></b><span class='tag-right'></span>";
    $("play-bottom-tag").querySelector(".tname").textContent = bottomName;
    $("play-bottom-tag").querySelector(".tag-right").textContent = bottomSub;
  }

  function renderPlayMoves() {
    const wrap = $("play-moves");
    wrap.replaceChildren();
    if (!play.history.length) {
      const d = document.createElement("span");
      d.className = "empty";
      d.textContent = "No moves yet.";
      wrap.append(d);
      return;
    }
    for (let i = 0; i < play.history.length; i++) {
      const h = play.history[i];
      const chip = document.createElement("span");
      chip.className = "cc-move-chip";
      if (i === play.history.length - 1) chip.classList.add("active");
      if (i % 2 === 0) {
        const n = document.createElement("small");
        n.textContent = (Math.floor(i / 2) + 1) + ".";
        chip.append(n);
      }
      chip.append(document.createTextNode(h.san));
      wrap.append(chip);
    }
  }

  function renderPlayAll() {
    if (!play.state) return;
    const interactive = play.status === "playing" && !play.thinking && play.state.turn === play.playerColor;
    renderBoard($("play-board"), play.state, {
      orientation: play.orientation,
      selected: play.selected,
      targets: play.targets,
      lastMove: play.lastMove,
      hint: play.hint,
      check: true,
      interactive,
      onSquare: onPlaySquare
    });
    renderPlayerTags();
    $("play-status").textContent = playStatusText();
    $("play-thinking").hidden = !play.thinking;
    renderPlayMoves();
    $("btn-hint").disabled = !interactive;
    $("btn-undo").disabled = play.status !== "playing" || play.history.length === 0;
    $("btn-resign").disabled = play.status !== "playing";
    if (!play.resignArmed) $("btn-resign").textContent = "⚑ Resign";
  }

  function onPlaySquare(sq) {
    if (play.status !== "playing" || play.thinking || play.state.turn !== play.playerColor) return;
    const p = play.state.board[sq];
    if (play.selected >= 0) {
      if (play.targets.includes(sq)) {
        attemptPlayerMove(play.selected, sq);
        return;
      }
      if (p && C.colorOf(p) === play.playerColor) {
        selectPlaySquare(sq);
        return;
      }
      play.selected = -1;
      play.targets = [];
      renderPlayAll();
      return;
    }
    if (p && C.colorOf(p) === play.playerColor) selectPlaySquare(sq);
  }

  function selectPlaySquare(sq) {
    play.selected = sq;
    play.hint = null;
    const seen = {};
    play.targets = [];
    for (const m of C.legalMoves(play.state)) {
      if (m.from === sq && !seen[m.to]) { seen[m.to] = true; play.targets.push(m.to); }
    }
    sfx("click");
    renderPlayAll();
  }

  function attemptPlayerMove(from, to) {
    const moves = C.legalMoves(play.state).filter(m => m.from === from && m.to === to);
    if (!moves.length) return;
    if (moves[0].promo) {
      openPromo(play.playerColor, promo => {
        if (play.status !== "playing") return;
        makePlayerMove(from, to, promo);
      });
      return;
    }
    makePlayerMove(from, to, "");
  }

  function makePlayerMove(from, to, promo) {
    const before = play.state;
    const move = C.getMove(before, from, to, promo);
    if (!move) return;
    const beforeEval = play.evalBefore == null ? C.analyze(before, 2, 90) : play.evalBefore;
    const san = C.moveToSan(before, move);
    const next = C.applyMove(before, move);
    play.state = next;
    play.history.push({ before, move, san, color: play.playerColor });
    play.lastMove = { from, to };
    play.selected = -1;
    play.targets = [];
    play.hint = null;
    play.evalBefore = null;

    const st = C.gameStatus(next);
    if (play.feedbackOn) {
      let key;
      if (st.result === "checkmate" && st.winner === play.playerColor) {
        key = "brilliant";
      } else {
        const afterPov = -C.analyze(next, 2, 90);
        let loss = beforeEval - afterPov;
        if (!isFinite(loss)) loss = 0;
        loss = Math.max(0, loss);
        if (loss <= 25) key = "best";
        else if (loss <= 60) key = "good";
        else if (loss <= 120) key = "inaccuracy";
        else if (loss <= 250) key = "mistake";
        else key = "blunder";
      }
      play.fbCount[key]++;
      showFeedback(key);
      if (key === "best" || key === "good" || key === "brilliant") sfx("click");
      else sfx("nope");
    } else {
      sfx("click");
    }

    renderPlayAll();
    if (st.over) { endGame(st); return; }
    scheduleAI();
  }

  function scheduleAI() {
    const gen = play.gen;
    play.thinking = true;
    play.selected = -1;
    play.targets = [];
    play.hint = null;
    renderPlayAll();
    setTimeout(() => {
      if (gen !== play.gen || play.status !== "playing") return;
      if (play.state.turn === play.playerColor) { play.thinking = false; renderPlayAll(); return; }
      let mv = null;
      try { mv = C.chooseMove(play.state, play.level); }
      catch (e) { console.error("Coach move:", e); mv = null; }
      if (gen !== play.gen || play.status !== "playing") return;
      if (!mv) {
        play.thinking = false;
        const st = C.gameStatus(play.state);
        if (st.over) endGame(st); else renderPlayAll();
        return;
      }
      const before = play.state;
      const san = C.moveToSan(before, mv);
      play.state = C.applyMove(before, mv);
      play.history.push({ before, move: mv, san, color: C.colorOf(before.board[mv.from]) });
      play.lastMove = { from: mv.from, to: mv.to };
      play.thinking = false;
      const st = C.gameStatus(play.state);
      renderPlayAll();
      if (st.over) { endGame(st); return; }
      prepareEval();
    }, 420);
  }

  function playHint() {
    if (play.status !== "playing" || play.thinking || play.state.turn !== play.playerColor) return;
    let res;
    try { res = C.bestMove(play.state, 2, 500); } catch (e) { res = null; }
    if (!res || !res.move) return;
    play.hint = { from: res.move.from, to: res.move.to };
    const san = C.moveToSan(play.state, res.move);
    const card = $("play-feedback-card");
    card.className = "card cc-feedback-card warn";
    $("play-fb-icon").textContent = "💡";
    $("play-fb-label").textContent = "Hint";
    $("play-fb-tip").textContent = "Try " + C.sqName(res.move.from) + " → " + C.sqName(res.move.to) + (san ? " (" + san + ")." : ".") + " The squares are highlighted.";
    sfx("spark");
    renderPlayAll();
  }

  function undoMove() {
    if (play.status !== "playing" || !play.history.length) return;
    play.gen++;
    play.thinking = false;
    play.selected = -1;
    play.targets = [];
    play.hint = null;
    let restored = null;
    while (play.history.length && play.history[play.history.length - 1].color !== play.playerColor) play.history.pop();
    if (play.history.length && play.history[play.history.length - 1].color === play.playerColor) {
      restored = play.history.pop().before;
    }
    if (!restored) { renderPlayAll(); return; }
    play.state = restored;
    play.evalBefore = null;
    const last = play.history[play.history.length - 1];
    play.lastMove = last ? { from: last.move.from, to: last.move.to } : null;
    resetFeedbackCard();
    sfx("rewind");
    renderPlayAll();
    prepareEval();
  }

  function endGame(st) {
    play.status = "over";
    play.gen++;
    play.thinking = false;
    play.selected = -1;
    play.targets = [];
    play.hint = null;
    const playerWon = st.winner === play.playerColor;
    const coachWon = !!st.winner && st.winner !== play.playerColor;
    let title, sub, emoji;
    if (st.result === "resign") {
      title = playerWon ? "Coach resigned" : "You resigned";
      emoji = playerWon ? "🏆" : "🏳️";
      sub = playerWon ? "A win is a win!" : "Every game is practice. Reset and try again!";
    } else if (playerWon) {
      title = "You win!";
      emoji = "🏆";
      sub = "Checkmate — a brilliant finish!";
    } else if (coachWon) {
      title = "Coach wins this one";
      emoji = "💪";
      sub = "Checkmate. Review the coach tips and try again!";
    } else if (st.result === "stalemate") {
      title = "Stalemate";
      emoji = "🤝";
      sub = "No legal moves — the game is a draw.";
    } else if (st.result === "fifty") {
      title = "Draw";
      emoji = "🤝";
      sub = "Fifty moves without a pawn move or a capture.";
    } else if (st.result === "insufficient") {
      title = "Draw";
      emoji = "🤝";
      sub = "Not enough pieces left to checkmate.";
    } else {
      title = "Game over";
      emoji = "🎮";
      sub = "";
    }
    play.statusLabel = title;

    const totalFb = Object.values(play.fbCount).reduce((a, b) => a + b, 0);
    const points = play.fbCount.brilliant + play.fbCount.best + play.fbCount.good * 0.85 + play.fbCount.inaccuracy * 0.5 + play.fbCount.mistake * 0.2;
    const accuracy = totalFb ? Math.round((points / totalFb) * 100) : 100;
    const moveCount = Math.ceil(play.history.length / 2);
    const bestCount = play.fbCount.brilliant + play.fbCount.best;

    if (!play.scored) {
      play.scored = true;
      const g = profile.games;
      g.played++;
      if (playerWon) g.wins++;
      else if (st.winner && !playerWon) g.losses++;
      else g.draws++;
      g.history.push({ result: playerWon ? "win" : (st.winner ? "loss" : "draw"), level: play.level, accuracy, moves: moveCount, at: Date.now() });
      if (g.history.length > 10) g.history = g.history.slice(-10);
      let playGain = playerWon ? 10 : st.winner ? 3 : 6;
      if (accuracy >= 85) playGain += 2;
      play.lastGain = playGain;
      profile.skills.play = clamp(profile.skills.play + playGain);
      if (moveCount >= 30) profile.skills.endgame = clamp(profile.skills.endgame + 3);
      saveProfile();
    }

    $("result-emoji").textContent = emoji;
    $("result-title").textContent = title;
    $("result-sub").textContent = sub + " You earned +" + (play.lastGain || 3) + " playing skill.";
    const statWrap = $("result-stats");
    statWrap.replaceChildren();
    for (const s of [
      { v: String(moveCount), l: "Moves" },
      { v: accuracy + "%", l: "Accuracy" },
      { v: String(bestCount), l: "Best moves" }
    ]) {
      const d = document.createElement("div");
      d.className = "rs";
      d.innerHTML = "<b></b><small></small>";
      d.querySelector("b").textContent = s.v;
      d.querySelector("small").textContent = s.l;
      statWrap.append(d);
    }
    renderPlayAll();
    $("overlay-result").hidden = false;
    if (playerWon) sfx("win"); else if (coachWon) sfx("lose"); else sfx("combo");
  }

  // ================= OPENINGS TAB =================
  const openingUI = {
    opening: null, states: [], sans: [], step: 0,
    mode: "study",
    practice: { index: 0, state: null, selected: -1, targets: [], lastMove: null, busy: false, done: false, gen: 0, msg: "", msgCls: "" }
  };

  function renderOpeningsList() {
    const grid = $("openings-grid");
    grid.replaceChildren();
    const learned = new Set(profile.learnedOpenings);
    for (const op of D.openings) {
      const card = document.createElement("article");
      card.className = "card opening-card";
      card.innerHTML = "<div class='o-top'><h2></h2><span class='badge side'></span><span class='badge learned' hidden>Learned</span></div>" +
        "<p class='sum'></p><div class='o-preview'></div>" +
        "<div class='o-actions'><button class='btn primary study' type='button'>Study</button><button class='btn practice' type='button'>Practice</button></div>";
      card.querySelector("h2").textContent = op.name;
      const sideBadge = card.querySelector(".side");
      sideBadge.textContent = op.side === "white" ? "White" : "Black";
      sideBadge.classList.add(op.side);
      if (learned.has(op.id)) card.querySelector(".learned").hidden = false;
      card.querySelector(".sum").textContent = op.summary;
      // short preview of first few SAN moves
      let st = C.parseFen(C.START_FEN);
      const prev = [];
      for (const u of op.moves.slice(0, 6)) {
        const m = C.uciToMove(st, u);
        if (!m) break;
        prev.push(C.moveToSan(st, m));
        st = C.applyMove(st, m);
      }
      card.querySelector(".o-preview").textContent = prev.join(" ") + " … · " + op.eco;
      card.querySelector(".study").addEventListener("click", () => { sfx("click"); openOpening(op.id, "study"); });
      card.querySelector(".practice").addEventListener("click", () => { sfx("click"); openOpening(op.id, "practice"); });
      grid.append(card);
    }
  }

  function openOpening(id, startMode) {
    const op = D.openings.find(o => o.id === id);
    if (!op) return;
    openingUI.opening = op;
    openingUI.states = [C.parseFen(C.START_FEN)];
    openingUI.sans = [];
    for (const u of op.moves) {
      const prev = openingUI.states[openingUI.states.length - 1];
      const m = C.uciToMove(prev, u);
      if (!m) break;
      openingUI.sans.push(C.moveToSan(prev, m));
      openingUI.states.push(C.applyMove(prev, m));
    }
    openingUI.step = 0;
    openingUI.mode = "study";
    $("openings-list").hidden = true;
    $("opening-study").hidden = false;
    $("opening-name").textContent = op.name;
    $("opening-meta").textContent = op.eco + " · " + (op.side === "white" ? "Play as White" : "Play as Black") + " · " + op.level;
    $("opening-ideas").replaceChildren();
    for (const idea of op.ideas) {
      const li = document.createElement("li");
      li.textContent = idea;
      $("opening-ideas").append(li);
    }
    $("opening-trap").textContent = "⚠ " + op.trap;
    showTab("openings");
    if (startMode === "practice") startOpeningPractice();
    else renderOpeningStudy();
    if (currentTab !== "openings") showTab("openings");
  }

  function renderOpeningStudy() {
    const op = openingUI.opening;
    if (!op) return;
    openingUI.mode = "study";
    const step = openingUI.step;
    const lastMove = step > 0 ? C.uciToMove(openingUI.states[step - 1], op.moves[step - 1]) : null;
    renderBoard($("opening-board"), openingUI.states[step], {
      orientation: op.side === "white" ? "w" : "b",
      lastMove,
      check: true,
      interactive: false
    });
    $("opening-step-row").hidden = false;
    $("opening-practice-msg").hidden = true;
    $("btn-opening-practice").hidden = false;
    $("btn-opening-practice").textContent = "▶ Practice this opening";
    $("btn-opening-study-mode").hidden = true;
    $("opening-step-label").textContent = step === 0 ? "Start" : "Move " + step + " / " + op.moves.length;
    $("opening-note").textContent = step === 0 ? op.summary + " Use the arrows to step through the line." : op.notes[step - 1];
    $("btn-open-start").disabled = step === 0;
    $("btn-open-prev").disabled = step === 0;
    $("btn-open-next").disabled = step >= op.moves.length;
    $("btn-open-end").disabled = step >= op.moves.length;
    renderOpeningMoves(step, false);
    if (step >= op.moves.length && !profile.learnedOpenings.includes(op.id)) {
      profile.learnedOpenings.push(op.id);
      profile.skills.openings = clamp(profile.skills.openings + 4);
      saveProfile();
      sfx("combo");
    }
  }

  function renderOpeningMoves(activeCount, practice) {
    const wrap = $("opening-moves");
    wrap.replaceChildren();
    const sans = openingUI.sans;
    for (let i = 0; i < sans.length; i++) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "cc-move-btn";
      if (practice ? i < activeCount : i === activeCount - 1) b.classList.add("active");
      b.textContent = (i % 2 === 0 ? (Math.floor(i / 2) + 1) + ". " : "") + sans[i];
      if (!practice) {
        b.addEventListener("click", () => {
          openingUI.step = i + 1;
          sfx("click");
          renderOpeningStudy();
        });
      } else {
        b.disabled = true;
      }
      wrap.append(b);
    }
  }

  function startOpeningPractice() {
    const op = openingUI.opening;
    if (!op) return;
    openingUI.mode = "practice";
    const p = openingUI.practice;
    p.gen++;
    p.index = 0;
    p.state = C.parseFen(C.START_FEN);
    p.selected = -1;
    p.targets = [];
    p.lastMove = null;
    p.busy = false;
    p.done = false;
    p.msg = "";
    p.msgCls = "";
    $("opening-step-row").hidden = true;
    $("btn-opening-practice").textContent = "↺ Restart practice";
    $("btn-opening-practice").hidden = false;
    $("btn-opening-study-mode").hidden = false;
    $("opening-practice-msg").hidden = false;
    renderOpeningPractice();
    if (p.state.turn !== openingPlayerColor()) scheduleOpeningCoach();
  }

  function openingPlayerColor() {
    return openingUI.opening && openingUI.opening.side === "black" ? "b" : "w";
  }

  function renderOpeningPractice() {
    const p = openingUI.practice;
    const op = openingUI.opening;
    if (!op || !p.state) return;
    const playerColor = openingPlayerColor();
    const interactive = !p.busy && !p.done && p.state.turn === playerColor;
    renderBoard($("opening-board"), p.state, {
      orientation: playerColor,
      selected: p.selected,
      targets: p.targets,
      lastMove: p.lastMove,
      check: true,
      interactive,
      onSquare: onOpeningSquare
    });
    renderOpeningMoves(p.index, true);
    const msg = $("opening-practice-msg");
    msg.hidden = false;
    if (p.done) {
      msg.className = "cc-banner ok";
      msg.textContent = "🎉 Opening mastered! You played every book move. +8 openings skill.";
    } else if (p.msg) {
      msg.className = "cc-banner " + (p.msgCls || "info");
      msg.textContent = p.msg;
    } else if (p.busy) {
      msg.className = "cc-banner info";
      msg.textContent = "Coach is replying…";
    } else if (p.state.turn === playerColor) {
      msg.className = "cc-banner info";
      msg.textContent = "Your move — play the book move (" + (p.index + 1) + " of " + op.moves.length + ").";
    } else {
      msg.className = "cc-banner info";
      msg.textContent = "Coach to move…";
    }
    $("opening-step-label").textContent = p.index + " / " + op.moves.length;
  }

  function onOpeningSquare(sq) {
    const p = openingUI.practice;
    const op = openingUI.opening;
    if (!p || !op || p.busy || p.done || p.state.turn !== openingPlayerColor()) return;
    const piece = p.state.board[sq];
    if (p.selected >= 0) {
      if (p.targets.includes(sq)) {
        attemptOpeningMove(p.selected, sq);
        return;
      }
      if (piece && C.colorOf(piece) === openingPlayerColor()) {
        p.selected = sq;
        p.targets = openingTargets(sq);
        sfx("click");
        renderOpeningPractice();
        return;
      }
      p.selected = -1;
      p.targets = [];
      renderOpeningPractice();
      return;
    }
    if (piece && C.colorOf(piece) === openingPlayerColor()) {
      p.selected = sq;
      p.targets = openingTargets(sq);
      p.msg = "";
      sfx("click");
      renderOpeningPractice();
    }
  }

  function openingTargets(sq) {
    const p = openingUI.practice;
    const seen = {};
    const out = [];
    for (const m of C.legalMoves(p.state)) {
      if (m.from === sq && !seen[m.to]) { seen[m.to] = true; out.push(m.to); }
    }
    return out;
  }

  function attemptOpeningMove(from, to) {
    const p = openingUI.practice;
    const op = openingUI.opening;
    const legal = C.legalMoves(p.state).filter(m => m.from === from && m.to === to);
    p.selected = -1;
    p.targets = [];
    if (!legal.length) { renderOpeningPractice(); return; }
    const move = legal[0];
    const expected = C.uciToMove(p.state, op.moves[p.index]);
    if (!expected || !C.sameMove(move, expected)) {
      p.msg = "Not the book move — try again!";
      p.msgCls = "err";
      sfx("nope");
      renderOpeningPractice();
      return;
    }
    p.state = C.applyMove(p.state, move);
    p.index++;
    p.lastMove = { from: move.from, to: move.to };
    p.msg = "";
    p.msgCls = "";
    sfx("pop");
    if (p.index >= op.moves.length) {
      finishOpeningPractice();
      return;
    }
    renderOpeningPractice();
    if (p.state.turn !== openingPlayerColor()) scheduleOpeningCoach();
  }

  function scheduleOpeningCoach() {
    const p = openingUI.practice;
    const op = openingUI.opening;
    if (!p || !op) return;
    const gen = p.gen;
    p.busy = true;
    renderOpeningPractice();
    setTimeout(() => {
      if (gen !== p.gen || openingUI.mode !== "practice" || p.done) return;
      if (p.state.turn === openingPlayerColor()) { p.busy = false; renderOpeningPractice(); return; }
      const move = C.uciToMove(p.state, op.moves[p.index]);
      if (!move) { p.busy = false; renderOpeningPractice(); return; }
      p.state = C.applyMove(p.state, move);
      p.index++;
      p.lastMove = { from: move.from, to: move.to };
      p.busy = false;
      sfx("click");
      if (p.index >= op.moves.length) { finishOpeningPractice(); return; }
      renderOpeningPractice();
    }, 480);
  }

  function finishOpeningPractice() {
    const p = openingUI.practice;
    const op = openingUI.opening;
    p.done = true;
    p.busy = false;
    p.selected = -1;
    p.targets = [];
    p.msg = "";
    if (!profile.practicedOpenings.includes(op.id)) {
      profile.practicedOpenings.push(op.id);
      profile.skills.openings = clamp(profile.skills.openings + 8);
      saveProfile();
    }
    sfx("win");
    renderOpeningPractice();
  }

  // ================= PUZZLES TAB =================
  const puz = {
    pack: null, index: 0, state: null, orientation: "w",
    selected: -1, targets: [], lastMove: null, hint: null,
    solved: false, revealed: false
  };

  function renderPacks() {
    const grid = $("packs-grid");
    grid.replaceChildren();
    const solved = new Set(profile.solvedPuzzles);
    for (const pack of D.packs) {
      const done = pack.puzzles.filter(p => solved.has(p.id)).length;
      const card = document.createElement("article");
      card.className = "card pack-card";
      card.innerHTML = "<div class='pack-top'><span class='pack-ico'></span><h2></h2></div><p class='desc'></p>" +
        "<div class='pack-progress'><i></i></div><span class='pack-count'></span>" +
        "<button class='btn primary go' type='button'></button>";
      card.querySelector(".pack-ico").textContent = pack.icon;
      card.querySelector("h2").textContent = pack.title;
      card.querySelector(".desc").textContent = pack.desc;
      card.querySelector(".pack-progress i").style.width = (pack.puzzles.length ? (done / pack.puzzles.length) * 100 : 0) + "%";
      card.querySelector(".pack-count").textContent = done + " of " + pack.puzzles.length + " solved";
      const btn = card.querySelector(".go");
      btn.textContent = done >= pack.puzzles.length ? "Review pack" : done > 0 ? "Continue" : "Start";
      btn.addEventListener("click", () => { sfx("click"); openPack(pack.id); });
      grid.append(card);
    }
  }

  function openPack(packId, index) {
    const pack = D.packs.find(p => p.id === packId);
    if (!pack) return;
    puz.pack = pack;
    if (index == null) {
      const solved = new Set(profile.solvedPuzzles);
      const next = pack.puzzles.findIndex(p => !solved.has(p.id));
      index = next >= 0 ? next : 0;
    }
    puz.index = index;
    showTab("puzzles");
    $("packs-list").hidden = true;
    $("puzzle-view").hidden = false;
    loadPuzzle();
  }

  function currentPuzzle() {
    return puz.pack ? puz.pack.puzzles[puz.index] : null;
  }

  function loadPuzzle() {
    const p = currentPuzzle();
    if (!p) return;
    puz.state = C.parseFen(p.fen);
    puz.orientation = puz.state.turn === "w" ? "w" : "b";
    puz.selected = -1;
    puz.targets = [];
    puz.lastMove = null;
    puz.hint = null;
    puz.solved = false;
    puz.revealed = false;
    $("puzzle-pack-title").textContent = puz.pack.title;
    $("puzzle-counter").textContent = "Puzzle " + (puz.index + 1) + " of " + puz.pack.puzzles.length;
    $("puzzle-name").textContent = p.name;
    $("puzzle-goal").textContent = (puz.state.turn === "w" ? "White" : "Black") + " to move — " + (p.mate ? "find the checkmate!" : "find the best move!");
    const fb = $("puzzle-feedback");
    fb.textContent = "";
    fb.className = "cc-feedback-msg";
    $("puzzle-explain").hidden = true;
    $("puzzle-explain-text").textContent = "";
    $("btn-puzzle-hint").disabled = false;
    $("btn-puzzle-solution").disabled = false;
    $("btn-puzzle-prev").disabled = puz.index === 0;
    $("btn-puzzle-next").disabled = puz.index >= puz.pack.puzzles.length - 1;
    renderPuzzle();
  }

  function renderPuzzle() {
    if (!puz.state) return;
    renderBoard($("puzzle-board"), puz.state, {
      orientation: puz.orientation,
      selected: puz.selected,
      targets: puz.targets,
      lastMove: puz.lastMove,
      hint: puz.hint,
      check: true,
      interactive: !puz.solved,
      onSquare: onPuzzleSquare
    });
  }

  function setPuzzleMsg(text, cls) {
    const fb = $("puzzle-feedback");
    fb.textContent = text || "";
    fb.className = "cc-feedback-msg" + (cls ? " " + cls : "");
  }

  function onPuzzleSquare(sq) {
    if (puz.solved || !puz.state) return;
    const piece = puz.state.board[sq];
    if (puz.selected >= 0) {
      if (puz.targets.includes(sq)) {
        attemptPuzzleMove(puz.selected, sq);
        return;
      }
      if (piece && C.colorOf(piece) === puz.state.turn) {
        puz.selected = sq;
        puz.targets = puzzleTargets(sq);
        sfx("click");
        renderPuzzle();
        return;
      }
      puz.selected = -1;
      puz.targets = [];
      renderPuzzle();
      return;
    }
    if (piece && C.colorOf(piece) === puz.state.turn) {
      puz.selected = sq;
      puz.targets = puzzleTargets(sq);
      sfx("click");
      renderPuzzle();
    }
  }

  function puzzleTargets(sq) {
    const seen = {};
    const out = [];
    for (const m of C.legalMoves(puz.state)) {
      if (m.from === sq && !seen[m.to]) { seen[m.to] = true; out.push(m.to); }
    }
    return out;
  }

  function attemptPuzzleMove(from, to) {
    const legal = C.legalMoves(puz.state).filter(m => m.from === from && m.to === to);
    puz.selected = -1;
    puz.targets = [];
    if (!legal.length) { renderPuzzle(); return; }
    if (legal[0].promo) {
      openPromo(puz.state.turn, promo => {
        if (puz.solved) return;
        const m = legal.find(x => x.promo === promo) || legal[0];
        checkPuzzleMove(m);
      });
      return;
    }
    checkPuzzleMove(legal[0]);
  }

  function checkPuzzleMove(move) {
    const p = currentPuzzle();
    if (!p) return;
    const next = C.applyMove(puz.state, move);
    const good = p.mate ? C.gameStatus(next).result === "checkmate" : C.moveToUci(move) === p.sol;
    if (!good) {
      puz.selected = -1;
      puz.targets = [];
      puz.hint = null;
      setPuzzleMsg("Not quite — that's not the best move. Try again!", "err");
      sfx("nope");
      renderPuzzle();
      const board = $("puzzle-board");
      board.classList.remove("shake");
      void board.offsetWidth;
      board.classList.add("shake");
      return;
    }
    puz.state = next;
    puz.lastMove = { from: move.from, to: move.to };
    puz.hint = null;
    puz.solved = true;
    puz.selected = -1;
    puz.targets = [];
    puz.revealed = false;
    const isNew = !profile.solvedPuzzles.includes(p.id);
    if (isNew) {
      profile.solvedPuzzles.push(p.id);
      const base = puz.pack.id === "tactics" ? 7 : puz.pack.id === "endgame" ? 6 : 4;
      if (puz.pack.id === "endgame") profile.skills.endgame = clamp(profile.skills.endgame + base);
      else profile.skills.tactics = clamp(profile.skills.tactics + base);
      profile.skills.play = clamp(profile.skills.play + 1);
      saveProfile();
    }
    $("puzzle-feedback").className = "cc-feedback-msg ok";
    $("puzzle-feedback").textContent = "✅ Correct! " + C.moveToSan(C.parseFen(p.fen), move) + " — well spotted." + (isNew ? "" : " (Already solved before — good review!)");
    $("puzzle-explain").hidden = false;
    $("puzzle-explain-text").textContent = p.explain;
    $("puzzle-goal").textContent = "✅ Solved!";
    sfx("combo");
    renderPuzzle();
  }

  function puzzleHint() {
    const p = currentPuzzle();
    if (!p || puz.solved) return;
    setPuzzleMsg("💡 " + p.hint, "info");
    sfx("spark");
  }

  function puzzleSolution() {
    if (puz.solved) return;
    const p = currentPuzzle();
    if (!p) return;
    const m = C.uciToMove(puz.state, p.sol);
    if (!m) return;
    puz.revealed = true;
    puz.hint = { from: m.from, to: m.to };
    setPuzzleMsg("Solution: " + C.moveToSan(puz.state, m) + ". Try it on the board — the squares are highlighted.", "info");
    $("puzzle-explain").hidden = false;
    $("puzzle-explain-text").textContent = p.explain;
    sfx("spark");
    renderPuzzle();
  }

  function puzzleReset() {
    const p = currentPuzzle();
    if (!p || puz.solved) return;
    puz.state = C.parseFen(p.fen);
    puz.selected = -1;
    puz.targets = [];
    puz.lastMove = null;
    puz.hint = null;
    puz.revealed = false;
    setPuzzleMsg("", "");
    $("puzzle-explain").hidden = true;
    $("puzzle-goal").textContent = (puz.state.turn === "w" ? "White" : "Black") + " to move — " + (p.mate ? "find the checkmate!" : "find the best move!");
    sfx("rewind");
    renderPuzzle();
  }

  function puzzleNav(dir) {
    if (!puz.pack) return;
    const next = puz.index + dir;
    if (next < 0 || next >= puz.pack.puzzles.length) return;
    puz.index = next;
    sfx("click");
    loadPuzzle();
  }

  // ================= EVENTS / INIT =================
  function init() {
    // Tabs
    document.querySelectorAll(".cc-tab").forEach(tab => {
      tab.addEventListener("click", () => { sfx("click"); showTab(tab.dataset.tab); });
    });

    // Sound + global click feedback
    if (SFXLib) {
      SFXLib.bindButton($("btn-sound"));
    } else {
      $("btn-sound").hidden = true;
    }

    // Onboarding
    buildOnboarding();
    $("btn-quick-workout").addEventListener("click", () => { sfx("click"); quickWorkout(); });

    // Sync
    for (const id of ["sync-code", "sync-code-onboard"]) {
      $(id).addEventListener("input", () => { $(id).value = cleanCode($(id).value); });
      $(id).addEventListener("keydown", e => {
        if (e.key !== "Enter") return;
        e.preventDefault();
        if (id === "sync-code-onboard") syncLoad($(id));
        else syncSave();
      });
    }
    $("btn-sync-save").addEventListener("click", syncSave);
    $("btn-sync-load").addEventListener("click", () => syncLoad($("sync-code")));
    $("btn-sync-load-onboard").addEventListener("click", () => syncLoad($("sync-code-onboard")));
    $("btn-reset-profile").addEventListener("click", () => {
      if (!window.confirm || window.confirm("Reset your Chess Coach progress on this device?")) {
        profile = freshProfile();
        try { localStorage.removeItem(STORE_KEY); } catch (e) { /* ignore */ }
        setup.level = recommendedLevelKey();
        setup.levelTouched = false;
        setSync("Progress reset.", false);
        sfx("rewind");
        renderCoach();
        renderPlaySetup();
      }
    });

    // Play setup
    document.querySelectorAll("#side-pick .seg-btn").forEach(b => {
      b.addEventListener("click", () => { setup.side = b.dataset.side; sfx("click"); renderPlaySetup(); });
    });
    $("btn-start-game").addEventListener("click", () => { sfx("click"); startGame(); });
    $("btn-hint").addEventListener("click", playHint);
    $("btn-undo").addEventListener("click", undoMove);
    $("btn-flip").addEventListener("click", () => { play.orientation = play.orientation === "w" ? "b" : "w"; sfx("swap"); renderPlayAll(); });
    $("btn-resign").addEventListener("click", () => {
      if (play.status !== "playing") return;
      const btn = $("btn-resign");
      if (!play.resignArmed) {
        play.resignArmed = true;
        btn.textContent = "Tap again to resign";
        clearTimeout(play.resignTimer);
        play.resignTimer = setTimeout(() => { play.resignArmed = false; if (play.status === "playing") btn.textContent = "⚑ Resign"; }, 2600);
        return;
      }
      clearTimeout(play.resignTimer);
      play.resignArmed = false;
      btn.textContent = "⚑ Resign";
      const winner = play.playerColor === "w" ? "b" : "w";
      endGame({ over: true, result: "resign", winner, check: false });
    });
    $("btn-new-game").addEventListener("click", () => { sfx("click"); startGame(); });
    $("btn-back-setup").addEventListener("click", () => { sfx("click"); showPlaySetupView(); });
    $("btn-again").addEventListener("click", () => { sfx("click"); $("overlay-result").hidden = true; startGame(); });
    $("btn-result-coach").addEventListener("click", () => {
      $("overlay-result").hidden = true;
      showPlaySetupView();
      showTab("coach");
    });
    $("btn-promo-cancel").addEventListener("click", closePromo);
    $("overlay-promo").addEventListener("click", e => { if (e.target === $("overlay-promo")) closePromo(); });

    // Openings
    $("btn-opening-back").addEventListener("click", () => {
      sfx("click");
      openingUI.opening = null;
      openingUI.practice.gen++;
      $("opening-study").hidden = true;
      $("openings-list").hidden = false;
      renderOpeningsList();
    });
    $("btn-open-start").addEventListener("click", () => { openingUI.step = 0; sfx("click"); renderOpeningStudy(); });
    $("btn-open-prev").addEventListener("click", () => { if (openingUI.step > 0) openingUI.step--; sfx("click"); renderOpeningStudy(); });
    $("btn-open-next").addEventListener("click", () => { if (openingUI.opening && openingUI.step < openingUI.opening.moves.length) openingUI.step++; sfx("click"); renderOpeningStudy(); });
    $("btn-open-end").addEventListener("click", () => { if (openingUI.opening) openingUI.step = openingUI.opening.moves.length; sfx("click"); renderOpeningStudy(); });
    $("btn-opening-practice").addEventListener("click", () => { sfx("click"); startOpeningPractice(); });
    $("btn-opening-study-mode").addEventListener("click", () => {
      openingUI.practice.gen++;
      sfx("click");
      renderOpeningStudy();
    });

    // Puzzles
    $("btn-pack-back").addEventListener("click", () => {
      sfx("click");
      puz.pack = null;
      $("puzzle-view").hidden = true;
      $("packs-list").hidden = false;
      renderPacks();
    });
    $("btn-puzzle-hint").addEventListener("click", puzzleHint);
    $("btn-puzzle-solution").addEventListener("click", puzzleSolution);
    $("btn-puzzle-reset").addEventListener("click", puzzleReset);
    $("btn-puzzle-prev").addEventListener("click", () => puzzleNav(-1));
    $("btn-puzzle-next").addEventListener("click", () => puzzleNav(1));

    renderPlaySetup();
    renderCoach();
    showTab("coach");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
