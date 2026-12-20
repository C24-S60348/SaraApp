// Battleship. Firebase: battleshipRooms/<CODE> = { round, turn:"A"|"B", joined:true,
//   A:{ships:[[cells]], shots:[cells]}, B:{...} }.  A = host, B = guest.
// "shots" of a player are the squares THEY fired at the enemy; hits are worked out from the enemy's ships.
// Note: ships are stored in the database, so a determined cheater could peek. Fine for friends.
const URL_DB = "https://saraapp-7afca-default-rtdb.asia-southeast1.firebasedatabase.app";
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const N = 8, A = window.BS_ASSETS, FLEET = A.fleet;
const $ = id => document.getElementById(id);
let db, ref, code = "", me = "", room = null, placed = [], horiz = true, hover = -1, sent = false;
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

function renderPlace() {
  const next = FLEET[placed.length];
  $("shipName").textContent = next ? next.name + " (" + next.len + ")" : "all placed";
  $("btnReady").disabled = placed.length !== FLEET.length || sent;
  const prev = next && hover >= 0 ? cellsFor(hover, next.len, horiz) : null;
  draw($("myPlace"), i => {
    const on = placed.some(s => s.includes(i));
    return { cls: (on ? "ship " : "") + (prev && prev.includes(i) ? "preview" : ""), html: on ? icon(A.ship) : "" };
  }, i => {
    const idx = placed.findIndex(s => s.includes(i));
    if (idx >= 0) { placed.splice(idx, 1); return renderPlace(); }
    if (!next) return;
    const cs = cellsFor(i, next.len, horiz);
    if (cs && free(cs, placed)) placed.push(cs);
    renderPlace();
  });
}

function render() {
  if (!room) return;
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

$("btnRot").onclick = () => { horiz = !horiz; $("btnRot").textContent = "Direction: " + (horiz ? "across" : "down"); renderPlace(); };
$("btnRand").onclick = () => { placed = randomFleet(); renderPlace(); };
$("btnClear").onclick = () => { placed = []; renderPlace(); };
$("btnReady").onclick = () => { sent = true; $("btnReady").disabled = true; ref.child(me + "/ships").set(placed); };
$("btnAgain").onclick = () => {
  if (!confirm("Start a new game in this room?")) return;
  placed = []; sent = false;
  ref.set({ round: ((room && room.round) || 0) + 1, turn: "A", joined: true });
};
$("myPlace").addEventListener("mouseover", e => { const b = e.target.closest("button"); if (!b) return; const h = [...b.parentNode.children].indexOf(b); if (h !== hover) { hover = h; renderPlace(); } });
