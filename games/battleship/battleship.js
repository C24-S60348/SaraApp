// Battleship. Firebase: battleshipRooms/<CODE> = { round, turn:"A"|"B", joined:true,
//   A:{ships:[[cells]], shots:[cells]}, B:{...} }.  A = host, B = guest.
// "shots" of a player are the squares THEY fired at the enemy; hits are worked out from the enemy's ships.
// Note: ships are stored in the database, so a determined cheater could peek. Fine for friends.
const URL_DB = "https://saraapp-7afca-default-rtdb.asia-southeast1.firebasedatabase.app";
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const N = 8, A = window.BS_ASSETS, FLEET = A.fleet;
const $ = id => document.getElementById(id);
let db, ref, code = "", me = "", room = null, placed = [], horiz = true, hover = -1, sent = false, drag = null;
const other = r => (r === "A" ? "B" : "A");
const err = m => { $("startErr").textContent = m || ""; };

function dbInit() {
  if (db) return db;
  if (typeof firebase === "undefined") throw new Error("Could not load the online service. Check your internet and reload.");
  firebase.initializeApp({ databaseURL: URL_DB });
  return (db = firebase.database());
}
function icon(v) { return /[\/.]/.test(v) ? '<img alt="" src="' + v + '">' : v; }
const arr = v => (Array.isArray(v) ? v : v ? Object.values(v) : []);
const shipsOf = r => arr(room && room[r] && room[r].ships).map(arr);
const shotsOf = r => arr(room && room[r] && room[r].shots);

function cellsFor(i, len, h) {
  const r = Math.floor(i / N), c = i % N, out = [];
  for (let k = 0; k < len; k++) {
    const rr = h ? r : r + k, cc = h ? c + k : c;
    if (rr >= N || cc >= N) return null;
    out.push(rr * N + cc);
  }
  return out;
}
function free(cells, ships) { const used = new Set(ships.flat()); return cells.every(x => !used.has(x)); }
function randomFleet() {
  const out = [];
  for (const f of FLEET) {
    for (let t = 0; t < 500; t++) {
      const cs = cellsFor(Math.floor(Math.random() * N * N), f.len, Math.random() < .5);
      if (cs && free(cs, out)) { out.push(cs); break; }
    }
  }
  return out;
}
function sunkShips(ships, shots) { return ships.filter(s => s.every(c => shots.includes(c))); }
const winner = () => {
  if (!room || !room.A || !room.B) return "";
  for (const r of ["A", "B"]) {
    const s = shipsOf(other(r));
    if (s.length === FLEET.length && sunkShips(s, shotsOf(r)).length === s.length) return r;
  }
  return "";
};

function draw(box, fn, onClick) {
  box.replaceChildren();
  for (let i = 0; i < N * N; i++) {
    const b = document.createElement("button");
    b.type = "button";
    const r = fn(i); b.className = r.cls || ""; b.innerHTML = r.html || ""; b.disabled = !!r.off;
    if (onClick && !r.off) b.onclick = () => onClick(i);
    box.append(b);
  }
}

function canPlace(k, i, h) {
  const cs = cellsFor(i, FLEET[k].len, h);
  if (!cs) return null;
  const others = placed.filter(p => p.k !== k).map(p => p.cells);
  return free(cs, others) ? cs : null;
}
function renderPlace() {
  $("btnReady").disabled = placed.length !== FLEET.length || sent;
  // dock
  const dock = $("dock"); dock.replaceChildren();
  FLEET.forEach((f, k) => {
    if (placed.some(p => p.k === k)) return;
    const b = document.createElement("button");
    b.type = "button"; b.className = "dock-ship" + (drag && drag.k === k && !drag.fromBoard ? " dragging" : "");
    b.innerHTML = "<span>" + icon(A.ship) + "</span><b>" + f.name + " (" + f.len + ")</b>";
    b.onpointerdown = e => startDrag(e, k, false);
    dock.append(b);
  });
  if (!dock.children.length) { const m = document.createElement("div"); m.className = "dock-done"; m.textContent = "All ships placed ✓"; dock.append(m); }

  let prev = null, prevOk = false;
  if (drag && hover >= 0) { prev = cellsFor(hover, FLEET[drag.k].len, drag.horiz); prevOk = !!canPlace(drag.k, hover, drag.horiz); }

  draw($("myPlace"), i => {
    const on = placed.find(p => p.cells.includes(i));
    return { cls: (on ? "ship " : "") + (prev && prev.includes(i) ? (prevOk ? "preview" : "preview bad") : ""), html: on ? icon(A.ship) : "" };
  });
  Array.from($("myPlace").children).forEach((b, i) => {
    const on = placed.find(p => p.cells.includes(i));
    if (on) {
      b.onpointerdown = e => startDrag(e, on.k, true);
    }
  });
  const g = $("ghost");
  if (drag && drag.active) {
    const board = $("myPlace");
    const cell = board.getBoundingClientRect().width / N;
    g.hidden = false; g.className = "ghost " + (drag.ok ? "ok" : "bad");
    g.style.width = (drag.horiz ? drag.len : 1) * cell + "px";
    g.style.height = (drag.horiz ? 1 : drag.len) * cell + "px";
    g.style.left = (drag.px - cell * 0.4) + "px"; g.style.top = (drag.py - cell * 0.4) + "px";
    g.textContent = FLEET[drag.k].name;
  } else g.hidden = true;
}

function startDrag(e, k, fromBoard) {
  if (sent) return;
  e.preventDefault();
  drag = { k, len: FLEET[k].len, horiz, fromBoard, active: false, moved: false, px: e.clientX, py: e.clientY, ok: false, startX: e.clientX, startY: e.clientY, pid: e.pointerId };
  const onMove = ev => {
    if (!drag) return;
    drag.px = ev.clientX; drag.py = ev.clientY;
    if (Math.hypot(ev.clientX - drag.startX, ev.clientY - drag.startY) > 6) drag.active = drag.moved = true;
    const el = document.elementFromPoint(ev.clientX, ev.clientY);
    const cell = el && el.closest("#myPlace button");
    if (cell) {
      hover = Array.from(cell.parentNode.children).indexOf(cell);
      drag.ok = !!canPlace(drag.k, hover, drag.horiz);
    } else { hover = -1; drag.ok = false; }
    renderPlace();
  };
  const onUp = () => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
    if (!drag) return;
    const d = drag; drag = null;
    if (d.active && hover >= 0) {
      const cs = canPlace(d.k, hover, d.horiz);
      if (cs) { placed = placed.filter(p => p.k !== d.k); placed.push({ k: d.k, cells: cs }); }
    } else if (d.fromBoard && !d.moved) {
      // tap a placed ship to remove it
      placed = placed.filter(p => p.k !== d.k);
    }
    hover = -1; renderPlace();
  };
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);
  renderPlace();
}

function render() {
  if (!room) return;
  if (drag) return; // don't interrupt an active drag
  const win = winner(), mine = shipsOf(me), foe = shipsOf(other(me));
  const myReady = mine.length === FLEET.length, foeReady = foe.length === FLEET.length;
  $("placeBox").hidden = myReady;
  $("fightBox").hidden = !(myReady);
  $("btnAgain").hidden = !win;
  if (!myReady) {
    $("status").textContent = room.joined || me === "B" ? "Place your fleet, then press Ready." : "Share the code. Waiting for your friend…";
    return renderPlace();
  }
  if (!foeReady) $("status").textContent = "Waiting for your friend to place their fleet…";
  else if (win) $("status").textContent = win === me ? "🎉 You win! You sank the whole fleet." : "You lost. Your fleet was sunk.";
  else $("status").textContent = room.turn === me ? "Your turn: fire!" : "Friend's turn…";

  const myShots = shotsOf(me), foeShots = shotsOf(other(me));
  const sunkCells = new Set(sunkShips(foe, myShots).flat());
  const canFire = foeReady && !win && room.turn === me;
  draw($("enemy"), i => {
    if (!myShots.includes(i)) return { off: !canFire, html: "" };
    const hit = foe.some(s => s.includes(i));
    return hit ? { cls: sunkCells.has(i) ? "sunk" : "hit", html: icon(sunkCells.has(i) ? A.sunk : A.hit), off: true } : { cls: "miss", html: icon(A.miss), off: true };
  }, i => fire(i));
  draw($("mine"), i => {
    const s = mine.some(x => x.includes(i)), shot = foeShots.includes(i);
    return { off: true, cls: shot ? (s ? "hit" : "miss") : s ? "ship" : "", html: shot ? icon(s ? A.hit : A.miss) : s ? icon(A.ship) : "" };
  });
}

function fire(i) {
  ref.child(me + "/shots").transaction(cur => {
    const l = arr(cur);
    if (l.includes(i)) return;
    return l.concat(i);
  }).then(res => {
    if (!res.committed) return;
    const foe = shipsOf(other(me)), hit = foe.some(s => s.includes(i));
    if (!hit) ref.child("turn").set(other(me)); // a hit keeps the turn
  });
}

function listen() {
  ref = db.ref("battleshipRooms/" + code);
  $("roomTag").textContent = "Room " + code; $("codeShow").textContent = code;
  $("v-start").hidden = true; $("v-game").hidden = false;
  ref.on("value", s => { room = s.val(); if (!room) { $("status").textContent = "Room closed."; return; } render(); });
}

$("btnHost").onclick = async () => {
  err();
  try {
    dbInit();
    for (let i = 0; i < 8; i++) {
      const c = Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join("");
      const res = await db.ref("battleshipRooms/" + c).transaction(cur => cur === null ? { round: 0, turn: "A", joined: false } : undefined);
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
    const res = await db.ref("battleshipRooms/" + c).transaction(cur => (cur && !cur.joined ? Object.assign(cur, { joined: true }) : undefined));
    if (!res.committed) return err("No room with that code, or it is already full.");
    code = c; me = "B"; listen();
  } catch (e) { err(e.message); }
};
$("inCode").addEventListener("keydown", e => { if (e.key === "Enter") $("btnJoin").click(); });

$("btnRot").onclick = () => { horiz = !horiz; if (drag) drag.horiz = horiz; $("btnRot").textContent = "Direction: " + (horiz ? "across" : "down"); renderPlace(); };
$("btnRand").onclick = () => { placed = randomFleet().map((cells, k) => ({ k, cells })); renderPlace(); };
$("btnClear").onclick = () => { placed = []; renderPlace(); };
$("btnReady").onclick = () => { sent = true; $("btnReady").disabled = true; const ordered = FLEET.map((_, k) => (placed.find(p => p.k === k) || {}).cells); ref.child(me + "/ships").set(ordered); };
$("btnAgain").onclick = () => {
  if (!confirm("Start a new game in this room?")) return;
  placed = []; sent = false;
  ref.set({ round: ((room && room.round) || 0) + 1, turn: "A", joined: true });
};

