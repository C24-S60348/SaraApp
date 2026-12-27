// Puzzle Car UI.
// Modes: solo, local (2 players, 1 device, side by side), race (online via Firebase).
// Firebase: puzzleCarRooms/<CODE> = { seed, level, round, joined, A:{moves,done}, B:{moves,done} }.
const URL_DB = "https://saraapp-7afca-default-rtdb.asia-southeast1.firebasedatabase.app";
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const $ = id => document.getElementById(id);
const AS = window.PC_ASSETS, N = PC.N;
let db, ref, code = "", me = "", room = null, mode = "solo", start = [], best = 0, level = "medium", seedShown = -1, animToken = 0;
// single-board state (solo / race)
let cars = [], moves = 0, finished = false;
// local 2-player state
let L = null; // {p1:{cars,moves,finished,token}, p2:{...}}

const err = m => { $("startErr").textContent = m || ""; };
function dbInit() {
  if (db) return db;
  if (typeof firebase === "undefined") throw new Error("Could not load the online service. Check your internet and reload.");
  firebase.initializeApp({ databaseURL: URL_DB });
  return (db = firebase.database());
}

function loadPuzzle(seed, lv) {
  const p = PC.make(seed, lv);
  start = p.cars.map(c => Object.assign({}, c)); best = p.best;
  if (mode === "local") resetLocal(); else resetPuzzle();
}
function resetPuzzle() {
  animToken++;
  cars = start.map(c => Object.assign({}, c)); moves = 0; finished = false;
  $("bestMoves").textContent = best; $("myMoves").textContent = 0;
  drawBoard("board", cars, (e, i, d) => startDrag(e, i, d, { boardId: "board", getCars: () => cars, getFinished: () => finished, onMove: afterMove }));
  status();
}

function style(i) { return i === 0 ? AS.red : AS.others[(i - 1) % AS.others.length]; }
function place(d, car) {
  d.style.left = (car.c * 100 / N) + "%"; d.style.top = (car.r * 100 / N) + "%";
  d.style.width = ((car.h ? car.len : 1) * 100 / N) + "%"; d.style.height = ((car.h ? 1 : car.len) * 100 / N) + "%";
}
function drawBoard(boardId, carList, onDown) {
  const b = $(boardId); b.replaceChildren();
  if (AS.board) b.style.backgroundImage = "url(" + AS.board + ")";
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const d = document.createElement("div"); d.className = "pc-cell";
    d.style.left = (c * 100 / N) + "%"; d.style.top = (r * 100 / N) + "%"; b.append(d);
  }
  const ex = document.createElement("div"); ex.className = "pc-exit"; ex.textContent = AS.exit; b.append(ex);
  carList.forEach((car, i) => {
    const o = style(i), d = document.createElement("div");
    d.className = "pc-car " + (car.h ? "h" : "v");
    place(d, car);
    const inner = document.createElement("div");
    inner.style.background = o.color;
    if (o.img) { inner.className = "img"; inner.style.backgroundImage = "url(" + o.img + ")"; inner.style.backgroundColor = "transparent"; }
    else if (i === 0 && o.icon) inner.textContent = o.icon;
    d.append(inner); b.append(d);
    d.addEventListener("pointerdown", e => onDown(e, i, d));
  });
}

function startDrag(e, i, d, ctx) {
  if (ctx.getFinished()) return;
  e.preventDefault(); d.setPointerCapture(e.pointerId); d.classList.add("drag");
  const carList = ctx.getCars();
  const car = carList[i], rg = PC.range(carList, i), cell = $(ctx.boardId).getBoundingClientRect().width / N;
  const x0 = e.clientX, y0 = e.clientY, base = car.h ? car.c : car.r;
  let delta = 0;
  const mv = ev => {
    const px = car.h ? ev.clientX - x0 : ev.clientY - y0;
    delta = Math.max(rg.min, Math.min(rg.max, Math.round(px / cell)));
    const f = Math.max(rg.min, Math.min(rg.max, px / cell));
    if (car.h) d.style.left = ((base + f) * 100 / N) + "%"; else d.style.top = ((base + f) * 100 / N) + "%";
  };
  const up = () => {
    d.removeEventListener("pointermove", mv); d.removeEventListener("pointerup", up); d.removeEventListener("pointercancel", up);
    d.classList.remove("drag");
    if (delta) { if (car.h) car.c += delta; else car.r += delta; ctx.onMove(i); }
    place(d, car);
  };
  d.addEventListener("pointermove", mv); d.addEventListener("pointerup", up); d.addEventListener("pointercancel", up);
}

function animateExit(boardId, carList, tokGetter, cb) {
  const el = $(boardId).querySelectorAll(".pc-car")[0];
  const red = carList[0];
  if (!el || !red) { cb && cb(); return; }
  const step = () => {
    if (tokGetter() !== tokGetter.__val) { /* stale */ }
    if (!tokGetter.ok()) return;
    if (red.c >= PC.N) { cb && cb(); return; }
    red.c += 1;
    place(el, red);
    setTimeout(step, 180);
  };
  el.classList.add("exit-anim");
  setTimeout(step, 150);
}

function afterMove() {
  $("myMoves").textContent = moves;
  if (mode === "race" && ref) ref.child(me + "/moves").set(moves);
  if (PC.solved(cars)) {
    finished = true;
    status();
    const tok = animToken;
    animateExit("board", cars, { ok: () => tok === animToken, __val: tok }, () => {
      if (mode === "race" && ref) ref.child(me + "/done").set(firebase.database.ServerValue.TIMESTAMP);
      status();
    });
    return;
  }
  status();
}

// ---- local 2-player (one device) ----
function resetLocal() {
  animToken++;
  L = {
    p1: { cars: start.map(c => Object.assign({}, c)), moves: 0, finished: false, token: ++animToken },
    p2: { cars: start.map(c => Object.assign({}, c)), moves: 0, finished: false, token: ++animToken }
  };
  $("p1Moves").textContent = "0"; $("p2Moves").textContent = "0";
  $("bestMoves2").textContent = best;
  drawLocalBoards();
  status();
}
function drawLocalBoards() {
  drawBoard("board1", L.p1.cars, (e, i, d) => startDrag(e, i, d, { boardId: "board1", getCars: () => L.p1.cars, getFinished: () => L.p1.finished || !!localWinner(), onMove: () => afterLocalMove("p1") }));
  drawBoard("board2", L.p2.cars, (e, i, d) => startDrag(e, i, d, { boardId: "board2", getCars: () => L.p2.cars, getFinished: () => L.p2.finished || !!localWinner(), onMove: () => afterLocalMove("p2") }));
}
function localWinner() {
  if (!L) return "";
  if (L.p1.finished && L.p2.finished) return L.p1.doneAt <= L.p2.doneAt ? "p1" : "p2";
  if (L.p1.finished) return "p1";
  if (L.p2.finished) return "p2";
  return "";
}
function afterLocalMove(who) {
  const p = L[who];
  p.moves++;
  $(who + "Moves").textContent = p.moves;
  if (PC.solved(p.cars) && !p.finished) {
    p.finished = true; p.doneAt = Date.now();
    status();
    const tok = p.token;
    animateExit(who === "p1" ? "board1" : "board2", p.cars, { ok: () => tok === p.token, __val: tok }, () => { status(); });
    return;
  }
  status();
}

function winnerRole() {
  if (!room) return "";
  const a = room.A && room.A.done, b = room.B && room.B.done;
  if (a && b) return a <= b ? "A" : "B";
  return a ? "A" : b ? "B" : "";
}
function status() {
  const s = $("status");
  if (mode === "solo") {
    s.textContent = finished ? "🎉 Solved in " + moves + " moves" + (moves <= best ? " — perfect!" : " (best is " + best + ").") : "Drag the cars. Get the red car to the flag.";
    return;
  }
  if (mode === "local") {
    const w = localWinner();
    if (!w) s.textContent = "Race! First to slide the red car out wins.";
    else if (L.p1.finished && L.p2.finished) s.textContent = (w === "p1" ? "🎉 Player 1" : "🎉 Player 2") + " wins! (P1: " + L.p1.moves + " moves, P2: " + L.p2.moves + " moves)";
    else s.textContent = (w === "p1" ? "🎉 Player 1" : "🎉 Player 2") + " finished! Other player can still finish.";
    return;
  }
  const foe = room && room[me === "A" ? "B" : "A"], foeMoves = (foe && foe.moves) || 0;
  $("foeLine").textContent = room && room.joined ? "Friend's moves: " + foeMoves : "";
  const w = winnerRole();
  if (!room || !room.joined) s.textContent = "Share the code. Waiting for your friend…";
  else if (w) s.textContent = w === me ? "🎉 You won the race in " + moves + " moves!" : "Your friend finished first.";
  else s.textContent = "Go! First to free the red car wins.";
}

function enter(m) {
  mode = m; $("v-start").hidden = true; $("v-game").hidden = false;
  $("soloWrap").hidden = (m === "local");
  $("localWrap").hidden = (m !== "local");
  $("codeLine").hidden = (m !== "race");
  $("btnNext").hidden = false;
}
$("btnSolo").onclick = () => {
  level = $("level").value; enter("solo");
  $("status").textContent = "Making a puzzle…";
  setTimeout(() => loadPuzzle(Math.floor(Math.random() * 1e9), level), 30);
};
$("btnLocal").onclick = () => {
  level = $("level").value; enter("local");
  $("status").textContent = "Making a puzzle…";
  setTimeout(() => loadPuzzle(Math.floor(Math.random() * 1e9), level), 30);
};
$("btnNext").onclick = () => {
  if (mode === "solo" || mode === "local") { $("status").textContent = "Making a puzzle…"; setTimeout(() => loadPuzzle(Math.floor(Math.random() * 1e9), level), 30); }
  else if (me === "A" && ref) ref.update({ seed: Math.floor(Math.random() * 1e9), round: ((room && room.round) || 0) + 1, A: null, B: null });
};
$("btnReset").onclick = () => {
  if (mode === "race" && ref) ref.child(me).update({ moves: 0, done: null });
  if (mode === "local") resetLocal(); else resetPuzzle();
};

function listen() {
  ref = db.ref("puzzleCarRooms/" + code);
  enter("race"); $("codeLine").hidden = false; $("codeShow").textContent = code; $("roomTag").textContent = "Room " + code;
  $("btnNext").hidden = me !== "A";
  ref.on("value", s => {
    room = s.val();
    if (!room) { $("status").textContent = "Room closed."; return; }
    const sig = room.seed + ":" + room.round;
    if (room.joined && sig !== seedShown) { seedShown = sig; level = room.level; loadPuzzle(room.seed, room.level); }
    status();
  });
}
$("btnHost").onclick = async () => {
  err();
  try {
    dbInit(); level = $("level").value;
    for (let i = 0; i < 8; i++) {
      const c = Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join("");
      const res = await db.ref("puzzleCarRooms/" + c).transaction(cur => cur === null ? { seed: Math.floor(Math.random() * 1e9), level, round: 0, joined: false } : undefined);
      if (res.committed) { code = c; me = "A"; listen(); return; }
    }
    err("Could not make a free room code. Try again.");
  } catch (e) { err(e.message); }
};
$("btnJoin").onclick = async () => {
  err();
  const c = $("inCode").value.trim().toUpperCase();
  if (!/^[A-Z0-9]{4}$/.test(c)) return err("The code has 4 letters or numbers.");
  try {
    dbInit();
    const res = await db.ref("puzzleCarRooms/" + c).transaction(cur => (cur && !cur.joined ? Object.assign(cur, { joined: true }) : undefined));
    if (!res.committed) return err("No room with that code, or it is already full.");
    code = c; me = "B"; listen();
  } catch (e) { err(e.message); }
};
$("inCode").addEventListener("keydown", e => { if (e.key === "Enter") $("btnJoin").click(); });
