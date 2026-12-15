// Online Bingo. Firebase path: bingoRooms/<CODE> = { round, drawn: [numbers], claims: { id: { name, round, card } } }
// The host draws numbers. Each player makes their own card. A claim is only shown as a winner
// if the card's line is really made of called numbers (checked on every screen).
const ONLINE_URL = "https://saraapp-7afca-default-rtdb.asia-southeast1.firebasedatabase.app";
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const LETTERS = "BINGO";
// Picture mode: number n shows PICS[n-1] (picture, name) instead of the number
const PICS = [
  ["🌙", "Crescent"],
  ["🕌", "Mosque"],
  ["🌟", "Star"],
  ["🥮", "Mooncake"],
  ["🏮", "Lantern"],
  ["🧧", "Red packet"],
  ["🐉", "Dragon"],
  ["🦁", "Lion dance"],
  ["🧨", "Firecracker"],
  ["🎆", "Fireworks"],
  ["🎇", "Sparkler"],
  ["🪔", "Diya lamp"],
  ["🌼", "Marigold"],
  ["🍬", "Sweets"],
  ["🎄", "Christmas tree"],
  ["🎅", "Santa"],
  ["🤶", "Mrs Claus"],
  ["🦌", "Reindeer"],
  ["⛄", "Snowman"],
  ["❄️", "Snowflake"],
  ["🎁", "Present"],
  ["🔔", "Bell"],
  ["🕯️", "Candle"],
  ["⭐", "Gold star"],
  ["🧦", "Stocking"],
  ["🍪", "Cookie"],
  ["🥧", "Pie"],
  ["🦃", "Turkey"],
  ["🎃", "Pumpkin"],
  ["👻", "Ghost"],
  ["🦇", "Bat"],
  ["🕸️", "Spider web"],
  ["🌸", "Cherry blossom"],
  ["🎎", "Dolls"],
  ["🎏", "Carp streamer"],
  ["🎋", "Tanabata"],
  ["🍡", "Dango"],
  ["🍵", "Tea"],
  ["🥟", "Dumpling"],
  ["🍊", "Orange"],
  ["🍎", "Apple"],
  ["🍯", "Honey"],
  ["🥭", "Mango"],
  ["🍉", "Watermelon"],
  ["🍚", "Rice"],
  ["🍢", "Satay"],
  ["🥘", "Rendang"],
  ["🍛", "Curry"],
  ["🍘", "Rice cracker"],
  ["🍰", "Cake"],
  ["🎂", "Birthday cake"],
  ["🎈", "Balloon"],
  ["🎉", "Party popper"],
  ["🎊", "Confetti"],
  ["🎶", "Music"],
  ["🥁", "Drum"],
  ["🎺", "Trumpet"],
  ["💃", "Dancer"],
  ["🕺", "Dancing man"],
  ["👗", "Dress"],
  ["👘", "Kimono"],
  ["🎭", "Masks"],
  ["🎪", "Circus tent"],
  ["🎠", "Carousel"],
  ["🎡", "Ferris wheel"],
  ["🌈", "Rainbow"],
  ["🌻", "Sunflower"],
  ["🌷", "Tulip"],
  ["🌹", "Rose"],
  ["🌺", "Hibiscus"],
  ["🌴", "Palm tree"],
  ["🏖️", "Beach"],
  ["🚩", "Flag"],
  ["🏆", "Trophy"],
  ["❤️", "Heart"]
];
const picMode = () => !!(room && room.mode === "pic");
const label = n => (picMode() ? PICS[n - 1][0] : String(n));
const spoken = n => (picMode() ? PICS[n - 1][1] : letterOf(n) + " " + String(n).split("").join(" ") + ", " + n);
const $ = id => document.getElementById(id);
let db, code = "", room = null, isHost = false, name = "", card = null, marks = new Set(), cardRound = -1;
let auto = null, voice = false, lastSpoken = 0, ref = null;

function dbInit() {
  if (db) return db;
  if (typeof firebase === "undefined") throw new Error("Could not load the online service. Check your internet and reload.");
  firebase.initializeApp({ databaseURL: ONLINE_URL });
  return (db = firebase.database());
}
const makeCode = () => Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join("");
const letterOf = n => LETTERS[Math.floor((n - 1) / 15)];
const show = id => ["v-start", "v-host", "v-play"].forEach(v => { $(v).hidden = v !== id; });
const err = m => { $("startErr").textContent = m || ""; };

function makeCard() {
  const cols = [0, 1, 2, 3, 4].map(c => {
    const pool = Array.from({ length: 15 }, (_, i) => c * 15 + i + 1);
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    return pool.slice(0, 5);
  });
  const cells = [];
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) cells.push(r === 2 && c === 2 ? 0 : cols[c][r]);
  return cells; // 0 = free centre
}
const LINES = (() => {
  const L = [];
  for (let i = 0; i < 5; i++) { L.push([0, 1, 2, 3, 4].map(c => i * 5 + c), [0, 1, 2, 3, 4].map(r => r * 5 + i)); }
  L.push([0, 6, 12, 18, 24], [4, 8, 12, 16, 20]);
  return L;
})();
const hasBingo = (cells, drawn) => cells.length === 25 && LINES.some(l => l.every(i => cells[i] === 0 || drawn.includes(cells[i])));
const drawnOf = () => (room && Array.isArray(room.drawn) ? room.drawn.filter(Boolean) : []);
const round = () => (room && room.round) || 0;

function winners() {
  const drawn = drawnOf();
  return Object.values((room && room.claims) || {}).filter(c => c.round === round() && hasBingo(c.card || [], drawn)).map(c => c.name);
}
function ballHtml(drawn) {
  if (!drawn.length) return '<p class="text-center text-secondary mb-0">' + (picMode() ? 'No picture yet.' : 'No number yet.') + '</p>';
  const n = drawn[drawn.length - 1];
  if (picMode()) return '<div class="ball pic"><b>' + PICS[n - 1][0] + "</b><small>" + PICS[n - 1][1] + "</small></div>";
  return '<div class="ball"><small>' + letterOf(n) + "</small><b>" + n + "</b></div>";
}
function winHtml() {
  const w = winners();
  return w.length ? '<div class="alert alert-success text-center fw-bold my-3">🎉 BINGO! ' + w.map(x => String(x).replace(/[<>&"]/g, "")).join(", ") + "</div>" : "";
}
function speak(drawn) {
  if (!voice || !drawn.length || drawn.length === lastSpoken || !window.speechSynthesis) return;
  lastSpoken = drawn.length;
  const n = drawn[drawn.length - 1];
  speechSynthesis.speak(new SpeechSynthesisUtterance(spoken(n)));
}

function renderHost() {
  document.body.classList.toggle("picmode", picMode());
  const drawn = drawnOf();
  $("hostCode").textContent = code;
  $("playerCount").textContent = Object.keys((room && room.players) || {}).length;
  $("hostBall").innerHTML = ballHtml(drawn);
  $("hostWin").innerHTML = winHtml();
  $("hostCount").textContent = drawn.length;
  $("hostBoard").innerHTML = Array.from({ length: 75 }, (_, i) => '<span class="' + (drawn.includes(i + 1) ? "on" : "") + '">' + label(i + 1) + "</span>").join("");
  $("btnDraw").disabled = drawn.length >= 75;
  speak(drawn);
}

function renderPlay() {
  document.body.classList.toggle("picmode", picMode());
  const drawn = drawnOf();
  if (cardRound !== round() || !card) { card = makeCard(); marks = new Set(); cardRound = round(); $("bingoMsg").textContent = ""; }
  $("myName").textContent = name;
  $("playBall").innerHTML = ballHtml(drawn);
  $("playWin").innerHTML = winHtml();
  const box = $("card");
  box.replaceChildren();
  LETTERS.split("").forEach(l => { const h = document.createElement("div"); h.className = "h"; h.textContent = l; box.append(h); });
  card.forEach((n, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = n ? label(n) : "FREE";
    if (!n) b.className = "free mark";
    else {
      if (marks.has(i)) b.classList.add("mark");
      if (drawn.includes(n)) b.classList.add("called");
      b.onclick = () => { marks.has(i) ? marks.delete(i) : marks.add(i); b.classList.toggle("mark"); };
    }
    box.append(b);
  });
  $("history").innerHTML = drawn.slice(-12).reverse().map(n => '<span class="chip">' + (picMode() ? label(n) : letterOf(n) + n) + "</span>").join("") || '<span class="text-secondary small">Waiting for the host…</span>';
  speak(drawn);
}

function listen() {
  ref = db.ref("bingoRooms/" + code);
  $("roomTag").textContent = "Room " + code;
  ref.on("value", snap => {
    room = snap.val();
    if (!room) { $("roomTag").textContent = "Room closed"; return; }
    isHost ? renderHost() : renderPlay();
  });
}

async function hostRoom(mode) {
  err();
  try {
    dbInit();
    for (let i = 0; i < 8; i++) {
      const c = makeCode();
      const res = await db.ref("bingoRooms/" + c).transaction(cur => cur === null ? { round: 0, mode, created: firebase.database.ServerValue.TIMESTAMP } : undefined);
      if (res.committed) { code = c; isHost = true; show("v-host"); listen(); return; }
    }
    err("Could not make a free room code. Try again.");
  } catch (e) { err(e.message); }
}
$("btnHost").onclick = () => hostRoom("num");
$("btnHostPic").onclick = () => hostRoom("pic");

$("btnJoin").onclick = async () => {
  err();
  const c = $("inCode").value.trim().toUpperCase(), n = $("inName").value.trim();
  if (!n) return err("Please type your name.");
  if (!/^[A-Z0-9]{4}$/.test(c)) return err("The code has 4 letters or numbers.");
  try {
    dbInit();
    const snap = await db.ref("bingoRooms/" + c).once("value");
    if (!snap.exists()) return err("No room with that code.");
    code = c; name = n; isHost = false;
    await db.ref("bingoRooms/" + c + "/players").push({ name: n });
    show("v-play"); listen();
  } catch (e) { err(e.message); }
};
$("inCode").addEventListener("keydown", e => { if (e.key === "Enter") $("btnJoin").click(); });

function drawOne() {
  ref.child("drawn").transaction(cur => {
    const list = Array.isArray(cur) ? cur.filter(Boolean) : [];
    if (list.length >= 75) return;
    const left = Array.from({ length: 75 }, (_, i) => i + 1).filter(n => !list.includes(n));
    return list.concat(left[Math.floor(Math.random() * left.length)]);
  });
}
$("btnDraw").onclick = drawOne;
$("btnAuto").onclick = () => {
  if (auto) { clearInterval(auto); auto = null; }
  else auto = setInterval(() => { if (drawnOf().length >= 75) { clearInterval(auto); auto = null; $("btnAuto").textContent = "Auto: off"; } else drawOne(); }, 6000);
  $("btnAuto").textContent = "Auto: " + (auto ? "on (6s)" : "off");
};
$("btnVoice").onclick = () => {
  voice = !voice; lastSpoken = drawnOf().length;
  $("btnVoice").textContent = "Read aloud: " + (voice ? "on" : "off");
};
$("btnNew").onclick = () => {
  if (!confirm("Start a new game? Called items are cleared and everyone gets a new card.")) return;
  lastSpoken = 0;
  ref.update({ round: round() + 1, drawn: null, claims: null });
};

$("btnBingo").onclick = async () => {
  const drawn = drawnOf(), msg = $("bingoMsg");
  if (!hasBingo(card, drawn)) { msg.className = "mt-2 mb-0 small text-danger"; msg.textContent = "Not yet: no full row, column or diagonal of called numbers."; return; }
  await ref.child("claims").push({ name, round: round(), card });
  msg.className = "mt-2 mb-0 small text-success"; msg.textContent = "BINGO sent! 🎉";
};
