// Lari Lari — main game logic (menu, local 2-player, shared lane renderer).
// Online Firebase logic is in the second half of this file.
const $ = id => document.getElementById(id);
const GOAL = 10;
const ONLINE_URL = "https://saraapp-7afca-default-rtdb.asia-southeast1.firebasedatabase.app";
const ROOT = "lariRooms";
const LOBBY_PATH = ROOT + "/LOBB/rooms";
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const RESERVED_CODES = new Set(["LOBB"]);
const START_DELAY = 3000; // ms from host writing startAt to GO!

let game = null; // active local or online game state (see renderArena)

const sleep = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

// ---------- deterministic random helpers (same seed = same questions everywhere) ----------
function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}
function mulberry32(a) {
  return () => {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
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
  const rnd = mulberry32(hashSeed("lari:" + seed));
  return shuffle(bank, rnd).map(q => {
    q.opts = shuffle(q.opts, rnd);
    return q;
  });
}
function questionFor(lane) {
  if (!game || !game.deck.length) return { q: "", say: "", opts: [] };
  return game.deck[lane.qi % game.deck.length];
}
function obstacleFor(lane) {
  return LARI_ART.obstacleAt(lane.progress + lane.seat * 5 + (game.seed || 0) % 10);
}

// ---------- wrong-answer body parts ----------
// Every wrong answer knocks off a random limb (each one once); the 5th wrong takes the ears and loses the race.
const LIMB_PARTS = ["leg-b", "leg-a", "arm-b", "arm-a", "ears"];
const LIMB_LABELS = { "leg-b": "Right leg", "leg-a": "Left leg", "arm-b": "Right hand", "arm-a": "Left hand", "ears": "Ears" };
const MAX_WRONGS = LIMB_PARTS.length;
function limbOrder(seed, seat) {
  const rnd = mulberry32(hashSeed("limbs:" + seed + ":" + seat));
  const limbs = shuffle(["leg-b", "leg-a", "arm-b", "arm-a"], rnd);
  limbs.push("ears");
  return limbs;
}
function lostParts(lane) {
  if (!game || !lane) return [];
  const n = Math.max(0, Math.min(MAX_WRONGS, Number(lane.wrong) || 0));
  return limbOrder(game.seed || 0, lane.seat).slice(0, n);
}
function partLabelAt(lane, wrongCount) {
  if (!game || !lane) return "";
  const order = limbOrder(game.seed || 0, lane.seat);
  return LIMB_LABELS[order[Math.max(0, Math.min(order.length - 1, wrongCount - 1))]] || "";
}
function syncRunnerLimbs(i) {
  if (!game) return;
  const runner = $("runner-" + i);
  const lane = game.lanes && game.lanes[i];
  if (!runner || !lane) return;
  const lost = lostParts(lane);
  LIMB_PARTS.forEach(part => runner.classList.toggle("lost-" + part, lost.indexOf(part) >= 0));
  if (lane.eliminated) runner.classList.add("piece-less");
}

// ---------- friendly generated names for online lobby ----------
const NAME_KEY = "lari-player-name";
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

// ---------- speech ----------
function speak(text) {
  if (!("speechSynthesis" in window)) { toast("Read aloud is not available in this browser."); return; }
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(text));
    u.lang = "en-US";
    u.rate = 0.82;
    u.pitch = 1.12;
    speechSynthesis.speak(u);
  } catch (e) { /* ignore */ }
}

// ---------- toast & dialogs ----------
let toastTimer = null;
function toast(msg, ms = 2600) {
  const t = $("toast");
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
      <div class="how-step"><span class="how-ico">👀</span><div><b>1. See the obstacle</b><span class="how-txt">A short question pops up in your lane.</span></div></div>
      <div class="how-step"><span class="how-ico">👆</span><div><b>2. Tap the right answer</b><span class="how-txt">Pick the picture or word. Tap 🔊 to hear the question.</span></div></div>
      <div class="how-step"><span class="how-ico">🏁</span><div><b>3. Run to win</b><span class="how-txt">Right answers jump ahead. First to 10 wins!</span></div></div>
    </div>
    <p class="how-note">2 Players, 1 Screen: Player 1 uses keys 1 2 3 · Player 2 uses keys 7 8 9.<br>Careful! Every wrong answer knocks off a random leg or hand. Lose the ears on the 5th miss and you're out!</p>
  `, [{ label: "Got it!", cls: "primary", fn: closeDialog }]);
}

// ---------- screens ----------
const SCREENS = ["menu", "lobby", "game"];
let currentScreen = "menu";
function showScreen(name) {
  currentScreen = name;
  SCREENS.forEach(s => { $("screen-" + s).hidden = s !== name; });
  $("btn-menu").hidden = name === "menu";
  window.scrollTo(0, 0);
}
function showMenu() {
  cleanupLobbyScreen();
  closeDialog();
  closeResult();
  $("overlay-match").hidden = true;
  hideCountdown();
  if (game && game.mode === "local") game = null;
  showScreen("menu");
  $("btn-menu").hidden = true;
  $("race-banner").innerHTML = "";
}
function closeResult() {
  $("overlay-result").hidden = true;
  $("result-burst").replaceChildren();
  try { if ("speechSynthesis" in window) speechSynthesis.cancel(); } catch (e) { /* ignore */ }
}

// ---------- lane helpers ----------
function makeLane({ seat, label, sub, color, kind, interactive, progress = 0, wrong = 0 }) {
  return { seat, label, sub, color, kind, interactive, progress, wrong, qi: 0, busy: false, finished: false, eliminated: false };
}
function laneShellHTML(lane, i) {
  return `
    <div class="lane-head">
      <span class="avatar" aria-hidden="true">${lane.kind === "bunny" ? "🐰" : "🦊"}</span>
      <span class="lane-name"><b>${esc(lane.label)}</b><small>${esc(lane.sub || "")}</small></span>
      <span class="rank" id="rank-${i}" data-rank="">1st</span>
      <span class="frac" id="frac-${i}">0/${GOAL}</span>
    </div>
    <div class="pbar" id="pbar-${i}" role="progressbar" aria-label="${esc(lane.label)} progress" aria-valuemin="0" aria-valuemax="${GOAL}" aria-valuenow="0"><div class="pfill" id="pfill-${i}"></div></div>
    <div class="scene" id="scene-${i}">
      <span class="scene-cloud c1"></span><span class="scene-cloud c2"></span>
      <span class="scene-bush b1"></span><span class="scene-bush b2"></span>
      <span class="scene-track"></span>
      <span class="scene-flag" aria-hidden="true"></span>
      <div class="runner" id="runner-${i}" style="--p:0">${LARI_ART.runnerSVG(lane.kind)}</div>
      <div class="feedback" id="feedback-${i}" role="status"></div>
    </div>
    <div class="${lane.interactive ? "quiz" : "opp-status"}" id="panel-${i}"></div>`;
}

function renderArena() {
  if (!game) return;
  const arena = $("arena");
  arena.className = "arena " + game.mode + (game.playing ? " live" : "");
  [0, 1].forEach(i => {
    const lane = game.lanes[i];
    const node = $("lane-" + i);
    node.className = "lane " + lane.color + (lane.interactive ? "" : " is-opponent");
    node.innerHTML = laneShellHTML(lane, i);
  });
  [0, 1].forEach(i => {
    if (game.lanes[i].interactive) renderQuestion(i);
    else updateOppStatus("Opponent is getting ready…");
    syncRunnerLimbs(i);
  });
  updateHud();
}

function speakQuestion(i) {
  if (!game) return;
  const lane = game.lanes[i];
  if (!lane) return;
  const q = questionFor(lane);
  SFX.play("click");
  speak(q.say || q.q);
}

function renderQuestion(i) {
  if (!game) return;
  const lane = game.lanes[i];
  if (!lane || !lane.interactive) return;
  const panel = $("panel-" + i);
  if (!panel) return;
  const q = questionFor(lane);
  const obs = obstacleFor(lane);
  const locked = !game.playing || lane.busy || !!game.over || game.winner !== undefined && game.mode === "online" && game.winner !== null;
  const keys = i === 0 ? ["1", "2", "3"] : ["7", "8", "9"];
  const showKeys = game.mode === "local" || (game.mode === "online" && i === 1);
  panel.innerHTML = `
    <div class="obs-row">
      <div class="obs-art" id="obs-${i}">${obs.svg}</div>
      <div class="obs-text"><small>Obstacle ${Math.min(GOAL, lane.progress + 1)} of ${GOAL}</small><b>${esc(obs.name)}!</b></div>
    </div>
    <div class="q-line">
      <p class="question" id="qtext-${i}">${esc(q.q)}</p>
      <button class="speak-btn" id="speak-${i}" type="button" aria-label="Read the question aloud" title="Read aloud">🔊</button>
    </div>
    <div class="opts n${Math.min(3, q.opts.length)}" id="opts-${i}">
      ${q.opts.map((o, k) => `
        <button class="opt" type="button" data-k="${k}" aria-label="${esc(o.label)}" ${locked ? "disabled" : ""}>
          <span class="opt-art">${o.art}</span>
          <span class="opt-label">${esc(o.label)}</span>
          ${showKeys ? `<kbd>${game.mode === "online" ? ["1", "2", "3"][k] : keys[k]}</kbd>` : ""}
        </button>`).join("")}
    </div>`;
  panel.querySelectorAll(".opt").forEach(btn => {
    btn.addEventListener("click", () => {
      const k = +btn.dataset.k;
      if (game.mode === "local") handleLocalAnswer(i, k);
      else if (game.mode === "online") handleOnlineAnswer(k);
    });
  });
  $("speak-" + i).addEventListener("click", () => speakQuestion(i));
  const obsEl = $("obs-" + i);
  if (obsEl) { obsEl.classList.add("pop"); setTimeout(() => obsEl.classList.remove("pop"), 400); }
}

function updateOppStatus(text, withDots = true) {
  const p = $("panel-0");
  if (!p) return;
  const dots = withDots ? '<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>' : "";
  p.innerHTML = `${dots}<span>${esc(text)}</span>`;
}

function updateHud() {
  if (!game) return;
  const [a, b] = game.lanes;
  let ranks;
  if (a.progress === b.progress) {
    ranks = [{ t: "1st", c: "tied" }, { t: "1st", c: "tied" }];
  } else if (a.progress > b.progress) {
    ranks = [{ t: "1st", c: "" }, { t: "2nd", c: "second" }];
  } else {
    ranks = [{ t: "2nd", c: "second" }, { t: "1st", c: "" }];
  }
  [0, 1].forEach(i => {
    const lane = game.lanes[i];
    const pct = clamp(lane.progress / GOAL, 0, 1) * 100;
    const frac = $("frac-" + i);
    if (frac) frac.textContent = Math.min(GOAL, lane.progress) + "/" + GOAL;
    const fill = $("pfill-" + i);
    if (fill) fill.style.width = pct + "%";
    const bar = $("pbar-" + i);
    if (bar) bar.setAttribute("aria-valuenow", Math.min(GOAL, lane.progress));
    const runner = $("runner-" + i);
    if (runner) runner.style.setProperty("--p", clamp(lane.progress / GOAL, 0, 1));
    const rankEl = $("rank-" + i);
    if (rankEl) {
      const next = ranks[i].t + "|" + ranks[i].c;
      const prev = rankEl.dataset.rank || "";
      rankEl.dataset.rank = next;
      rankEl.textContent = ranks[i].t;
      rankEl.className = "rank " + ranks[i].c;
      if (prev && prev !== next) {
        void rankEl.offsetWidth; rankEl.classList.add("bump");
      }
    }
    const laneEl = $("lane-" + i);
    if (laneEl) {
      const leading = a.progress !== b.progress && lane.progress > game.lanes[1 - i].progress;
      laneEl.classList.toggle("is-first", leading && !game.over);
      laneEl.classList.toggle("is-winner", !!game.over && game.winnerLane === i);
    }
    syncRunnerLimbs(i);
  });
  updateBanner();
}

function updateBanner() {
  const banner = $("race-banner");
  if (!banner || !game) return;
  if (!game.playing && !game.over) {
    banner.innerHTML = '<span class="banner-pill">Get ready…</span>';
    return;
  }
  if (game.over) { banner.innerHTML = ""; return; }
  const [a, b] = game.lanes;
  if (a.progress === b.progress) {
    banner.innerHTML = '<span class="banner-pill">Neck and neck — go go go!</span>';
    return;
  }
  const leader = a.progress > b.progress ? 0 : 1;
  if (game.mode === "local") {
    banner.innerHTML = `<span class="banner-pill ${leader === 0 ? "blue" : "gold"}">${esc(game.lanes[leader].label)} is ahead!</span>`;
  } else {
    const meAhead = leader === 1; // online: lane 0 = opponent, lane 1 = you
    banner.innerHTML = meAhead
      ? '<span class="banner-pill gold">You are 1st — keep going!</span>'
      : '<span class="banner-pill blue">You are 2nd — catch up!</span>';
  }
}

function lockAllOptions() {
  [0, 1].forEach(i => {
    const opts = $("opts-" + i);
    if (opts) opts.querySelectorAll(".opt").forEach(b => { b.disabled = true; });
  });
}
function enableAllOptions() {
  if (!game || !game.playing) return;
  [0, 1].forEach(i => {
    const lane = game.lanes[i];
    if (!lane.interactive || lane.busy || lane.finished) return;
    const opts = $("opts-" + i);
    if (opts) opts.querySelectorAll(".opt").forEach(b => { b.disabled = false; });
  });
}
function clearRunnerAnim(i) {
  const r = $("runner-" + i);
  if (r) r.classList.remove("running", "jump", "bump");
}

// visual feedback when an answer is chosen. Only right/wrong is shown, with the right option glowing on a miss.
function showAnswerFeedback(i, k, ok) {
  const lane = game.lanes[i];
  const optsEl = $("opts-" + i);
  if (optsEl) {
    const buttons = [...optsEl.querySelectorAll(".opt")];
    const chosen = buttons.find(b => +b.dataset.k === k);
    const q = questionFor(lane);
    const rightK = q.opts.findIndex(o => o.ok);
    const right = buttons.find(b => +b.dataset.k === rightK);
    buttons.forEach(b => { b.disabled = true; });
    buttons.forEach(b => { if (b !== chosen && b !== right) b.classList.add("dim"); });
    if (ok) chosen && chosen.classList.add("right");
    else {
      chosen && chosen.classList.add("wrong");
      right && right.classList.add("reveal");
    }
  }
  const fb = $("feedback-" + i);
  if (fb) {
    let msg = ok ? "✓ Great! +1" : "✗ Oops!";
    if (!ok) {
      const part = partLabelAt(lane, lane.wrong);
      if (lane.wrong >= MAX_WRONGS) msg = "✗ Ears gone!";
      else if (part) msg = "✗ Oops! " + part + " gone";
    }
    fb.textContent = msg;
    fb.className = "feedback" + (ok ? "" : " bad");
    void fb.offsetWidth;
    fb.classList.add("show");
  }
  syncRunnerLimbs(i);
  const obs = $("obs-" + i);
  if (obs) {
    obs.classList.remove("pop", "cleared", "shake");
    void obs.offsetWidth;
    obs.classList.add(ok ? "cleared" : "shake");
  }
  const runner = $("runner-" + i);
  if (runner) {
    runner.classList.remove("running", "jump", "bump");
    void runner.offsetWidth;
    if (ok) runner.classList.add("running", "jump");
    else runner.classList.add("bump");
  }
  SFX.play(ok ? "combo" : "nope");
}

// ---------- countdown ----------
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
function hideCountdown() {
  const box = $("countdown");
  if (box) box.hidden = true;
  clearTimeout(countdownTimer);
}

// =====================================================================
// Local 2-player mode (same device)
// =====================================================================
let localCountdownToken = 0;

function startLocalGame() {
  cleanupLobbyScreen();
  leaveOnline(false);
  closeDialog();
  closeResult();
  $("overlay-match").hidden = true;
  hideCountdown();
  const token = ++localCountdownToken;
  const seed = Math.floor(Math.random() * 2147483646) + 1;
  game = {
    mode: "local",
    seed,
    deck: buildDeck(seed),
    lanes: [
      makeLane({ seat: 0, label: "Player 1", sub: "Keys 1 2 3", color: "blue", kind: "bunny", interactive: true }),
      makeLane({ seat: 1, label: "Player 2", sub: "Keys 7 8 9", color: "coral", kind: "fox", interactive: true })
    ],
    playing: false,
    over: false,
    winner: null,
    winnerLane: -1,
    winnerReason: null,
    countdownToken: token
  };
  showScreen("game");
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
  beginPlaying();
}

function beginPlaying() {
  if (!game) return;
  game.playing = true;
  game.startPerf = performance.now();
  const arena = $("arena");
  if (arena) arena.classList.add("live");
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
  lane.busy = true;

  if (ok) {
    lane.progress++;
    if (lane.progress >= GOAL) {
      lane.finished = true;
      lane.busy = false;
      game.winner = i;
      game.winnerLane = i;
      game.playing = false;
      game.over = true;
      showAnswerFeedback(i, k, true);
      lockAllOptions();
      updateHud();
      setTimeout(() => {
        if (game && game.mode === "local" && game.winnerLane === i) showResult(i);
      }, 860);
      return;
    }
  } else {
    lane.wrong++;
    if (lane.wrong >= MAX_WRONGS) {
      // Ears gone — the runner loses every piece and the race ends at once.
      lane.wrong = MAX_WRONGS;
      lane.eliminated = true;
      lane.finished = true;
      lane.busy = false;
      const winnerLane = 1 - i;
      game.winner = winnerLane;
      game.winnerLane = winnerLane;
      game.winnerReason = "ear";
      game.playing = false;
      game.over = true;
      showAnswerFeedback(i, k, false);
      lockAllOptions();
      updateHud();
      setTimeout(() => {
        if (game && game.mode === "local" && game.winnerLane === winnerLane) showResult(winnerLane);
      }, 980);
      return;
    }
  }

  showAnswerFeedback(i, k, ok);
  updateHud();
  const delay = ok ? 600 : 840;
  setTimeout(() => {
    if (!game || game.mode !== "local" || game.winner !== null) return;
    lane.qi++;
    lane.busy = false;
    clearRunnerAnim(i);
    renderQuestion(i);
    updateHud();
  }, delay);
}

// =====================================================================
// Result overlay (shared by local + online)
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
    bit.style.setProperty("--rot", Math.round(Math.random() * 720 - 360) + "deg");
    bit.style.animationDelay = (Math.random() * .25) + "s";
    bit.style.width = (6 + Math.random() * 5) + "px";
    bit.style.height = (11 + Math.random() * 8) + "px";
    burst.append(bit);
  }
}

function resultRowHTML(lane, isWinner) {
  const pct = clamp(lane.progress / GOAL, 0, 1) * 100;
  return `
    <div class="res-row ${lane.color} ${isWinner ? "winner" : ""}">
      <span class="avatar" aria-hidden="true">${lane.kind === "bunny" ? "🐰" : "🦊"}</span>
      <div class="res-main">
        <div class="res-name">${esc(lane.label)}${lane.sub ? ` <small>${esc(lane.sub)}</small>` : ""}</div>
        <div class="res-bar"><i style="width:${pct}%"></i></div>
      </div>
      <div class="res-score">${Math.min(GOAL, lane.progress)}/${GOAL}<span class="res-rank">${isWinner ? "1st place" : (lane.eliminated ? "Out of parts" : "2nd place")}</span></div>
    </div>`;
}

function showResult(winnerLane) {
  if (!game) return;
  const isLocal = game.mode === "local";
  const iWon = isLocal ? true : (net && game.lanes[winnerLane] && game.lanes[winnerLane].seat === net.seat);
  const winnerLaneData = game.lanes[winnerLane];
  const loserLaneData = game.lanes[1 - winnerLane];
  const byElimination = game.winnerReason === "ear" || !!(loserLaneData && loserLaneData.eliminated);
  $("result-title").textContent = isLocal
    ? `${winnerLaneData.label} wins!`
    : (iWon ? "You win!" : "Opponent wins!");
  if (byElimination) {
    $("result-sub").textContent = isLocal
      ? `${loserLaneData.label} lost every piece — ears and all!`
      : (iWon ? "Your opponent lost every piece — ears and all!" : "You lost every piece — ears and all! Ouch!");
  } else {
    $("result-sub").textContent = isLocal
      ? "First to the finish line — great running!"
      : (iWon ? "You crossed the finish line first!" : "So close! Try another race?");
  }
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
    addBtn("Menu", "ghost", () => { closeResult(); game = null; showMenu(); });
  } else {
    addBtn("Play Again", "primary", () => { closeResult(); leaveOnline(); quickMatch(); });
    addBtn("Menu", "ghost", () => { closeResult(); leaveOnline(); showMenu(); });
  }
  if (iWon) launchConfetti(); else $("result-burst").replaceChildren();
  $("overlay-result").hidden = false;
  SFX.play(iWon ? "win" : "lose");
}

// =====================================================================
// Menu wiring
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
  $("overlay-match").hidden = true;
  closeResult();
  if (game && game.mode === "online") leaveOnline();
  game = null;
  releaseResultState();
  showMenu();
}
function releaseResultState() {
  if (speechSynthesis) { try { speechSynthesis.cancel(); } catch (e) { /* ignore */ } }
}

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

// keyboard: P1 1 2 3, P2 7 8 9 in local; 1 2 3 for your lane online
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

// =====================================================================
// Online multiplayer (Firebase Realtime Database)
// Rooms: lariRooms/<4-char CODE>. Public open-room index: lariRooms/LOBB/rooms/<CODE>.
// =====================================================================
let db = null;
let serverOffset = 0;
let net = null;
let matchOp = null;
let searchSerial = 0;
let lobbyLiveOff = null;
let lobbyEntries = {};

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

// ---------- matchmaking overlay ----------
function showMatchOverlay(title, text) {
  $("match-title").textContent = title;
  $("match-text").textContent = text;
  $("match-anim").innerHTML = LARI_ART.matchRunnersHTML();
  $("match-spinner").hidden = false;
  $("match-cancel").hidden = false;
  $("overlay-match").hidden = false;
}
function hideMatchOverlay() { $("overlay-match").hidden = true; }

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
  const m = Math.floor(s / 60);
  return m + "m ago";
}

// ---------- Search Lobby screen ----------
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
  if (!$("overlay-match").hidden) return; // hidden behind match overlay; will re-render when reopened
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
    meta.textContent = "Waiting for a runner · " + ageLabel(entry.createdAt);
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

// ---------- room create / claim ----------
async function createPublicRoom() {
  dbInit();
  for (let attempt = 0; attempt < 12; attempt++) {
    let code = makeCode();
    while (RESERVED_CODES.has(code)) code = makeCode();
    const ref = db.ref(ROOT + "/" + code);
    const seed = Math.floor(Math.random() * 2147483646) + 1;
    const res = await ref.transaction(cur => {
      if (cur !== null) return undefined; // already taken: try another code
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
  // Prime the transaction cache with a real value listener. A transaction on a
  // location with no cached data sees cur === null first and would abort before
  // asking the server, even after a one-time read.
  let off = null;
  let sawValue = false;
  await new Promise(resolve => {
    let done = false;
    const finish = () => { if (done) return; done = true; resolve(); };
    const timer = setTimeout(finish, 3000);
    off = ref.on("value", snap => {
      if (!snap.exists() && !sawValue) {
        // Could be real empty data or transient; give the server a moment.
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

// ---------- Quick Game / lobby room creation ----------
async function quickMatch(origin = "menu", hostOnly = false) {
  cleanupLobbyScreen();
  if (matchOp) { matchOp.cancelled = true; matchOp = null; }
  leaveOnline();
  if (game && game.mode === "online") game = null;
  closeDialog(); closeResult(); hideCountdown(); hideMatchOverlay();
  const op = { token: ++searchSerial, origin, cancelled: false, role: "searching" };
  matchOp = op;
  if (hostOnly) {
    showMatchOverlay("Opening a room…", "Putting your race in the lobby so others can find you.");
  } else {
    showMatchOverlay("Looking for a runner…", "Searching the lobby for someone ready to race.");
  }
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
    // No open race to join (or hostOnly): open our own room and wait.
    if (op.cancelled || matchOp !== op) return;
    const created = await createPublicRoom();
    if (op.cancelled || matchOp !== op) {
      // Cancelled while creating: remove everything we made.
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
    if (origin === "lobby") {
      // Keep the lobby visible underneath; the dialog's OK re-attaches the live list.
    }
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

// ---------- online room session ----------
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
  if (seat === 0) {
    showMatchOverlay("Waiting for a runner…", "Your room is open in the lobby. The race starts as soon as someone joins!");
  } else {
    showMatchOverlay("Joining race…", "Your friend's race is starting…");
  }

  // presence: mark here true when connected, false automatically if the tab closes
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

  // main room listener
  const roomHandler = snap => {
    if (!net || net.ref !== ref) return;
    handleRoomUpdate(snap.val());
  };
  ref.on("value", roomHandler);
  net.offs.push(() => ref.off("value", roomHandler));

  // Quick Game host: if someone older opens a room too, switch over to join them so two hosts never wait forever.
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
  if (ownIdx <= 0) return; // our entry missing or we are already the oldest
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
      // leave our hosted room + lobby entry, then enter the older room as guest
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
  net.resultShown = true; // ignore further room updates
  if (game) {
    game.playing = false;
    game.over = true;
    lockAllOptions();
    clearRunnerAnim(0); clearRunnerAnim(1);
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
  const me = room[myKey];
  const opp = room[net.oppKey];

  // Host pre-race: guest joined -> start; guest left -> reopen lobby.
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

  // Race begins when host has written the synchronized start time.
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
      deliverOnlineResult(room.winner, room);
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

  // Guest waiting for the host to start.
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
  closeResult();
  closeDialog();
  hideCountdown();
  const mySeat = net.seat;
  const oppSeat = 1 - mySeat;
  const meData = room["p" + (mySeat + 1)] || {};
  const oppData = room["p" + (oppSeat + 1)] || {};
  const myName = meData.name || getPlayerName();
  const oppName = oppData.name || "Opponent";
  game = {
    mode: "online",
    seed: room.seed,
    deck: buildDeck(room.seed),
    lanes: [
      makeLane({
        seat: oppSeat, label: "Opponent", sub: oppName, color: "coral", kind: "fox", interactive: false,
        progress: clamp(Number(oppData.progress) || 0, 0, GOAL),
        wrong: Math.max(0, Number(oppData.wrong) || 0)
      }),
      makeLane({ seat: mySeat, label: "You", sub: myName, color: "blue", kind: "bunny", interactive: true })
    ],
    playing: false, over: false, winner: null, winnerLane: -1, winnerReason: null,
    startAt: room.startAt
  };
  game.lanes.forEach(l => { if (l.wrong >= MAX_WRONGS) l.eliminated = true; });
  net.winnerShown = false;
  net.resultShown = false;
  net.disconnectedShown = false;
  showScreen("game");
  renderArena();
  updateOppStatus("Opponent is getting ready…");
  startSyncedCountdown(room.startAt, game);
}

function startSyncedCountdown(startAt, myGame) {
  if (!game || game !== myGame) return;
  let lastLabel = "";
  const tick = () => {
    if (!game || game !== myGame || game.mode !== "online" || !net || myGame.over) return;
    if (myGame.playing) return;
    const remaining = startAt - serverNow();
    if (remaining <= 0) {
      myGame.playing = true;
      myGame.startPerf = performance.now();
      const arena = $("arena");
      if (arena) arena.classList.add("live");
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

function animateOpponent(ok, text = null) {
  if (!game) return;
  const runner = $("runner-0");
  if (runner) {
    runner.classList.remove("running", "jump", "bump");
    void runner.offsetWidth;
    if (ok) runner.classList.add("running", "jump");
    else runner.classList.add("bump");
    setTimeout(() => {
      const r = $("runner-0");
      if (r) r.classList.remove("running", "jump", "bump");
    }, 720);
  }
  const fb = $("feedback-0");
  if (fb) {
    fb.textContent = ok ? "Opponent jumped ahead!" : (text || "Opponent tripped!");
    fb.className = "feedback" + (ok ? "" : " bad");
    void fb.offsetWidth;
    fb.classList.add("show");
  }
  if (ok) updateOppStatus("Opponent jumped ahead!");
  else updateOppStatus(text || "Opponent tripped!", false);
  SFX.play(ok ? "spark" : "click");
}

function syncOpponentFromRoom(opp) {
  if (!game || game.mode !== "online" || !game.lanes || !game.lanes[0] || !opp) return;
  const lane = game.lanes[0];
  const newProgress = clamp(Number(opp.progress) || 0, 0, GOAL);
  const newWrong = Math.max(0, Number(opp.wrong) || 0);
  let changed = false;
  if (newProgress > lane.progress) {
    lane.progress = newProgress;
    animateOpponent(true);
    changed = true;
  } else if (newProgress !== lane.progress) {
    lane.progress = newProgress;
    changed = true;
  }
  if (newWrong > lane.wrong) {
    lane.wrong = newWrong;
    if (lane.wrong >= MAX_WRONGS) {
      lane.wrong = MAX_WRONGS;
      lane.eliminated = true;
      animateOpponent(false, "Opponent lost their ears!");
    } else {
      animateOpponent(false);
    }
    changed = true;
  }
  if (opp.finished && lane.progress < GOAL) {
    lane.progress = GOAL;
    changed = true;
  }
  if (changed) updateHud();
}

function deliverOnlineResult(winnerSeat, room = null) {
  if (!net || net.resultShown || !game || game.mode !== "online") return;
  net.resultShown = true;
  net.winnerShown = true;
  const idx = game.lanes.findIndex(l => l.seat === winnerSeat);
  const loserLane = game.lanes.find(l => l.seat !== winnerSeat);
  // A 5th wrong answer (ears gone) ends the race without reaching the finish line.
  const p1Wrong = Math.max(0, Number(room && room.p1 && room.p1.wrong) || 0);
  const p2Wrong = Math.max(0, Number(room && room.p2 && room.p2.wrong) || 0);
  const byElimination = p1Wrong >= MAX_WRONGS || p2Wrong >= MAX_WRONGS || !!(loserLane && (loserLane.eliminated || loserLane.wrong >= MAX_WRONGS));
  game.playing = false;
  game.over = true;
  game.winner = winnerSeat;
  game.winnerLane = idx >= 0 ? idx : 0;
  game.winnerReason = byElimination ? "ear" : "finish";
  if (loserLane && byElimination) { loserLane.wrong = MAX_WRONGS; loserLane.eliminated = true; }
  if (idx >= 0 && !byElimination) game.lanes[idx].progress = GOAL;
  lockAllOptions();
  clearRunnerAnim(0); clearRunnerAnim(1);
  hideCountdown();
  updateHud();
  if (idx >= 0 && idx === 0) updateOppStatus(byElimination ? "Opponent won — you lost your ears!" : "Opponent finished!", false);
  const myNet = net;
  setTimeout(() => {
    if (game && game.mode === "online" && net === myNet && myNet.resultShown) {
      showResult(game.winnerLane);
    }
  }, 480);
}

function pushOnlineProgress() {
  if (!net || !game || game.mode !== "online") return Promise.resolve();
  const lane = game.lanes[1];
  if (!lane) return Promise.resolve();
  return net.ref.child("p" + (net.seat + 1)).update({
    progress: Math.min(GOAL, lane.progress),
    wrong: lane.wrong,
    finished: lane.finished ? 1 : 0
  }).catch(err => {
    console.warn("Lari progress update failed:", err);
    toast("Connection problem — progress may not reach your friend.");
  });
}

async function claimOnlineWin(seat = null) {
  if (!net || !game || game.mode !== "online") return;
  const myNet = net;
  const mySeat = net.seat;
  const winnerSeat = seat === null || seat === undefined ? mySeat : seat;
  try {
    await myNet.ref.child("winner").transaction(cur => (cur === null || cur === undefined) ? winnerSeat : undefined);
    if (net !== myNet) return;
    const snap = await myNet.ref.child("winner").once("value");
    const w = snap.val();
    if (net !== myNet) return;
    if (w !== null && w !== undefined) deliverOnlineResult(w, myNet.room || null);
    else toast("Could not finish the race. Check your internet.");
  } catch (e) {
    console.warn("claimOnlineWin failed:", e);
    if (net === myNet) toast("Connection lost — could not record the winner. Check your internet.");
  }
}

function handleOnlineAnswer(k) {
  if (!game || game.mode !== "online" || !game.playing || game.over || !net) return;
  const lane = game.lanes[1];
  if (!lane || !lane.interactive || lane.busy || lane.finished) return;
  const q = questionFor(lane);
  const opt = q.opts[k];
  if (!opt) return;
  const ok = !!opt.ok;
  lane.busy = true;
  if (ok) lane.progress++; else lane.wrong++;
  const reachedGoal = ok && lane.progress >= GOAL;
  const outOfParts = !ok && lane.wrong >= MAX_WRONGS;

  if (outOfParts) {
    // Ears gone: lock up, tell the room, and hand the win to the other runner.
    lane.wrong = MAX_WRONGS;
    lane.eliminated = true;
    lane.busy = false;
    game.playing = false;
    showAnswerFeedback(1, k, false);
    lockAllOptions();
    updateHud();
    const oppSeat = 1 - net.seat;
    pushOnlineProgress().then(() => claimOnlineWin(oppSeat));
    return;
  }

  if (reachedGoal) {
    lane.progress = GOAL;
    lane.finished = true;
    lane.busy = false;
    game.playing = false;
    game.over = true;
    showAnswerFeedback(1, k, true);
    lockAllOptions();
    updateHud();
    pushOnlineProgress().then(() => claimOnlineWin());
    return;
  }

  showAnswerFeedback(1, k, ok);
  updateHud();
  pushOnlineProgress();
  const delay = ok ? 600 : 840;
  setTimeout(() => {
    if (!game || game.mode !== "online" || !net) return;
    if (game.over || game.winner !== null || net.resultShown || net.disconnectedShown) return;
    lane.qi++;
    lane.busy = false;
    clearRunnerAnim(1);
    renderQuestion(1);
    updateHud();
  }, delay);
}

function leaveOnline(clearScreenOverlays = true) {
  const n = net;
  if (n) {
    net = null;
    n.leaving = true;
    try { n.offs.forEach(fn => { try { fn(); } catch (e) { /* ignore */ } }); } catch (e) { /* ignore */ }
    try {
      if (n.myRef) n.myRef.child("here").onDisconnect().cancel();
    } catch (e) { /* ignore */ }
    try {
      if (n.role === "host") {
        if (n.lobbyRef) n.lobbyRef.onDisconnect().cancel();
        if (db) {
          db.ref(LOBBY_PATH + "/" + n.code).remove().catch(() => {});
          n.ref.remove().catch(() => {});
        }
      } else {
        if (db) {
          const hostGone = !n.room || !n.room.p1 || n.room.p1.here === false;
          if (hostGone) {
            // The host disconnected or vanished: the guest cleans up the whole room.
            n.ref.remove().catch(() => {});
          } else {
            n.ref.child("p2").remove().catch(() => {});
          }
          db.ref(LOBBY_PATH + "/" + n.code).remove().catch(() => {});
        }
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

// ---------- startup ----------
$("match-cancel").addEventListener("click", () => { SFX.play("click"); cancelMatchmaking(); });
SFX.bindButton($("btn-sound"));
$("menu-hero").innerHTML = LARI_ART.heroSVG();
showMenu();
