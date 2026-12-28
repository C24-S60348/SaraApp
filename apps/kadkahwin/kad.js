// Kad Kahwin Designer — SaraApp.
// Shared data uses SaraApp Firebase: kadkahwinRooms/MAIN = the shared Guest card anyone can edit.
// Public/secret cards live at kadkahwinRooms/<4-char code> (matches firebase.rules.json).
// Secret cards with a password are encrypted client-side (PBKDF2 + AES-GCM) before saving.
const URL_DB = "https://saraapp-7afca-default-rtdb.asia-southeast1.firebasedatabase.app";
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const $ = id => document.getElementById(id);
const msg = (t, err) => { const e = $("kad-msg"); e.textContent = t || ""; e.className = err ? "err" : ""; };

// hamburger menu toggle
function setMenu(open) {
  $("kadMenu").hidden = !open;
  $("btnMenuToggle").setAttribute("aria-expanded", open ? "true" : "false");
}
$("btnMenuToggle").onclick = () => setMenu($("kadMenu").hidden);
$("btnMenuClose").onclick = () => setMenu(false);
$("kadMenu").addEventListener("click", e => { if (e.target.closest("[data-close-menu]")) setMenu(false); });
document.addEventListener("click", e => {
  if (!$("kadMenu").hidden && !e.target.closest("#kadMenu") && !e.target.closest("#btnMenuToggle")) setMenu(false);
});
document.addEventListener("keydown", e => { if (e.key === "Escape") setMenu(false); });

const fieldMap = [
  { field: 'f-guest',      card: 'card-guest',       fallback: '' },
  { field: 'f-groom',      card: 'card-groom',       fallback: 'Afwan Haziq' },
  { field: 'f-bride',      card: 'card-bride',       fallback: 'Umi Safierah' },
  { field: 'f-majlis',     card: 'card-majlis',      fallback: 'Majlis Walimatul Urus' },
  { field: 'f-tarikh',     card: 'card-tarikh',      fallback: 'Ahad, 1 Ogos 2027' },
  { field: 'f-masa',       card: 'card-masa',        fallback: '10.00 pagi – 4.00 petang' },
  { field: 'f-venue-name', card: 'card-venue-name',  fallback: 'De Sabil Homestay & Hall' },
  { field: 'f-venue-addr', card: 'card-venue-addr',  fallback: 'Sijangkang, Selangor' },
  { field: 'f-map-url',    card: null,               fallback: 'https://maps.google.com/?q=De+Sabil+Homestay+%26+Hall+Sijangkang' },
];
const COUPLE_FONTS = {
  parisienne: { font: "'Parisienne', cursive", size: "2.75rem", line: "1.2" },
  marck:      { font: "'Marck Script', cursive", size: "2.55rem", line: "1.25" },
  montez:     { font: "'Montez', cursive", size: "3.1rem", line: "1.15" },
  greatvibes: { font: "'Great Vibes', cursive", size: "2.7rem", line: "1.25" }
};
const HEADER = {
  jawi: { text: 'وَلِيمَةُ الْعُرْسِ', cls: 'walimah-jawi' },
  rumi: { text: 'WALIMATUL URUS', cls: 'walimah-rumi' }
};

let db, guestRef, qrCodeInstance = null;
let guests = [], currentHeaderType = 'jawi', currentCoupleFont = 'parisienne';
let applyingRemote = false, lastGuestPush = "", guestMode = true, saveTimer, guestTimer, localTimer;

function dbInit() {
  if (db) return db;
  if (typeof firebase === "undefined") throw new Error("Could not load Firebase. Check your internet.");
  firebase.initializeApp({ databaseURL: URL_DB });
  return (db = firebase.database());
}
function updateQRCode(url) {
  const fallback = fieldMap.find(f => f.field === 'f-map-url').fallback;
  const target = (url && url.trim()) ? url.trim() : fallback;
  $("qr-maps-link").href = target;
  const box = $("card-qrcode"); box.replaceChildren();
  if (typeof QRCode === 'undefined') { box.textContent = "QR unavailable offline"; return; }
  try {
    qrCodeInstance = new QRCode(box, { text: target, width: 80, height: 80, colorDark: '#3a0007', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.L });
  } catch (e) { console.error("QR error", e); }
}
function setHeader(type) {
  const conf = HEADER[type] || HEADER.jawi;
  currentHeaderType = type === 'rumi' ? 'rumi' : 'jawi';
  $("card-header-text").textContent = conf.text;
  $("card-header-text").className = conf.cls;
  $("btn-walimah-jawi").classList.toggle('active', currentHeaderType === 'jawi');
  $("btn-walimah-rumi").classList.toggle('active', currentHeaderType === 'rumi');
}
function setCoupleFont(key) {
  const conf = COUPLE_FONTS[key] || COUPLE_FONTS.parisienne;
  currentCoupleFont = key;
  ["card-groom", "card-bride"].forEach(id => {
    const el = $(id); el.style.fontFamily = conf.font; el.style.fontSize = conf.size; el.style.lineHeight = conf.line;
  });
  Object.keys(COUPLE_FONTS).forEach(k => $("btn-font-" + k).classList.toggle('active', k === key));
}
function renderList() {
  const ul = $("invite-list"); ul.replaceChildren();
  guests.forEach((g, i) => {
    const li = document.createElement("li");
    if (g.sent) li.className = "sent";
    const tick = document.createElement("button"); tick.type = "button"; tick.className = "btn-tick"; tick.textContent = "✓"; tick.title = "Kad dihantar";
    tick.onclick = () => { guests[i].sent = !guests[i].sent; renderList(); changed(); };
    const name = document.createElement("span"); name.className = "guest-name-item"; name.textContent = g.name; name.title = "Klik untuk Khas Untuk";
    name.onclick = () => { $("f-guest").value = g.name; $("card-guest").textContent = g.name; changed(); };
    const del = document.createElement("button"); del.type = "button"; del.className = "btn-del"; del.textContent = "✕"; del.title = "Padam";
    del.onclick = () => { guests.splice(i, 1); renderList(); changed(); };
    li.append(tick, name, del); ul.append(li);
  });
  const sent = guests.filter(g => g.sent).length;
  $("list-stats").replaceChildren();
  const s1 = document.createElement("span"); s1.textContent = guests.length;
  $("list-stats").append(s1, document.createTextNode(" tetamu  |  "));
  const s2 = document.createElement("span"); s2.textContent = sent;
  $("list-stats").append(s2, document.createTextNode(" kad dihantar"));
}
function addGuest() {
  const input = $("todo-input"), name = input.value.trim();
  if (!name) return;
  guests.push({ name, sent: false }); input.value = "";
  renderList(); changed();
}
function getDownloadFilename(ext) {
  const groomRaw = ($("f-groom").value || '').trim() || 'Afwan';
  const brideRaw = ($("f-bride").value || '').trim() || 'Umi';
  const coupleLabel = `${groomRaw.split(/\s+/)[0]} dan ${brideRaw.split(/\s+/)[0]}`;
  const guestName = ($("f-guest").value || '').trim();
  const safeGuest = guestName ? guestName.replace(/[/\\?%*:|"<>]/g, '') : 'Umum';
  return `kad kahwin ${coupleLabel} - ${safeGuest}.${ext}`;
}
function getData() {
  const fields = {};
  fieldMap.forEach(({ field }) => { fields[field] = $(field).value; });
  return { fields, guests, headerType: currentHeaderType, coupleFont: currentCoupleFont, name: ($("cardName").value || "").trim() };
}
function applyData(d) {
  applyingRemote = true;
  if (d && typeof d === 'object') {
    $("cardName").value = d.name || "";
    const fields = d.fields || {};
    fieldMap.forEach(({ field, card, fallback }) => {
      let val = fields[field];
      if (val === undefined || val === null || (field !== 'f-guest' && String(val).trim() === '')) val = fallback;
      val = String(val);
      $(field).value = val;
      if (card) $(card).textContent = val || fallback;
    });
    updateQRCode(fields['f-map-url']);
    setCoupleFont(d.coupleFont || 'parisienne');
    setHeader(d.headerType === 'rumi' ? 'rumi' : 'jawi');
    guests = Array.isArray(d.guests) ? d.guests : [];
  }
  renderList();
  applyingRemote = false;
}

// ---- autosave (local + shared guest card) ----
function saveLocal() {
  try { localStorage.setItem('kadKahwinData', JSON.stringify(getData())); } catch (e) {}
  const badge = $("saved-badge"); badge.classList.add('show');
  setTimeout(() => badge.classList.remove('show'), 1200);
}
function changed() {
  if (applyingRemote) return;
  clearTimeout(localTimer); localTimer = setTimeout(saveLocal, 400);
  if (guestMode) {
    clearTimeout(guestTimer);
    guestTimer = setTimeout(() => {
      try {
        const payload = getData(); payload.updated = Date.now();
        lastGuestPush = JSON.stringify(payload);
        guestRef.set(payload).catch(e => msg("Guest save failed: " + e.message, true));
      } catch (e) {}
    }, 900);
  }
}
function startGuestSync() {
  try {
    dbInit();
    guestRef = db.ref("kadkahwinRooms/MAIN");
    guestRef.on("value", s => {
      const v = s.val();
      if (!v) return; // keep local/default until someone saves to Guest
      const incoming = JSON.stringify(v);
      if (incoming === lastGuestPush) return;
      applyingRemote = true; applyData(v); applyingRemote = false;
    });
  } catch (e) { msg("Firebase offline (local still works): " + e.message, true); }
}

// ---- modal helper ----
function openModal(title, bodyEl, onOK, okLabel) {
  $("modalTitle").textContent = title;
  const body = $("modalBody"); body.replaceChildren(bodyEl);
  $("modalCancel").hidden = false; $("modalCancel").textContent = "Tutup";
  $("modalOK").hidden = false; $("modalOK").textContent = okLabel || "OK";
  $("modalCancel").onclick = closeModal;
  $("modalOK").onclick = () => { if (!onOK || onOK() !== false) closeModal(); };
  $("kadModal").classList.add('show');
}
function showInfoModal(title, bodyEl, okLabel) {
  openModal(title, bodyEl, () => {}, okLabel || "OK");
  $("modalCancel").hidden = true;
}
function closeModal() { $("kadModal").classList.remove('show'); }
$("kadModal").addEventListener('click', e => { if (e.target === $("kadModal")) closeModal(); });
function askPassword(title, onDone) {
  const wrap = document.createElement("div");
  const label = document.createElement("label"); label.className = "field-label"; label.textContent = "Password (optional — leave blank for no password)";
  const input = document.createElement("input"); input.type = "password"; input.className = "form-control"; input.placeholder = "Kata laluan";
  wrap.append(label, input);
  openModal(title, wrap, () => { onDone(input.value); }, "Save");
  setTimeout(() => input.focus(), 50);
  return input;
}

// ---- crypto for secret cards ----
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = str => Uint8Array.from(atob(str), c => c.charCodeAt(0));
async function deriveKey(password, salt) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
async function encryptData(obj, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt);
  const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(JSON.stringify(obj)));
  return { locked: true, salt: b64(salt), iv: b64(iv), cipher: b64(cipher) };
}
async function decryptData(entry, password) {
  const key = await deriveKey(password, unb64(entry.salt));
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(entry.iv) }, key, unb64(entry.cipher));
  return JSON.parse(new TextDecoder().decode(plain));
}
function randomCode() {
  return Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join("");
}

// ---- toolbar buttons ----
$("btnGuest").onclick = () => {
  msg("Shared Guest card: anyone can change it. Load it to start from the shared version.");
  try {
    dbInit(); guestMode = true;
    guestRef = db.ref("kadkahwinRooms/MAIN");
    guestRef.once('value').then(s => {
      if (s.val()) { applyData(s.val()); msg("Loaded the Guest (shared) card."); }
      else { changed(); msg("Guest (shared) card created from what is on screen."); }
    }).catch(e => msg(e.message, true));
  } catch (e) { msg(e.message, true); }
};
$("btnLocal").onclick = () => {
  const blob = new Blob([JSON.stringify(getData(), null, 2)], { type: "application/json" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = getDownloadFilename("json"); a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  msg("Saved local JSON: " + a.download);
};
$("localFile").onchange = e => {
  const file = e.target.files[0]; if (!file) return;
  file.text().then(txt => { applyData(JSON.parse(txt)); saveLocal(); changed(); msg("Imported local JSON: " + file.name); })
    .catch(() => msg("Could not read that JSON file.", true));
  e.target.value = "";
};
async function savePublic() {
  try {
    dbInit();
    const code = randomCode();
    await db.ref("kadkahwinRooms/" + code).set({ visibility: 'public', name: ($("cardName").value || "").trim(), data: getData(), updated: Date.now() });
    msg(`Saved as Public! Code: ${code}. It appears in the Public list.`);
  } catch (e) { msg(e.message, true); }
}
$("btnPublic").onclick = () => {
  if (!($("cardName").value || "").trim()) {
    const wrap = document.createElement("div");
    const hint = document.createElement("p");
    hint.className = "small text-warning";
    hint.textContent = "Recommend: add a name so people can recognise your card in the Public list. Leave it blank and the code will be shown instead.";
    const label = document.createElement("label"); label.className = "field-label"; label.textContent = "Name (optional)";
    const input = document.createElement("input");
    input.type = "text"; input.className = "form-control"; input.maxLength = 40; input.placeholder = "e.g. Afwan & Umi";
    wrap.append(hint, label, input);
    openModal("Name your Public card", wrap, () => { $("cardName").value = input.value.trim(); savePublic(); }, "Save Public");
    setTimeout(() => input.focus(), 50);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') $("modalOK").click(); });
  } else savePublic();
};
$("btnSecret").onclick = () => {
  askPassword("Save as Secret code", async password => {
    try {
      dbInit();
      const code = randomCode();
      const cardData = getData(); cardData.name = ""; // secret cards are identified only by their one-time code
      const payload = { visibility: 'secret', updated: Date.now() };
      if (password) Object.assign(payload, await encryptData(cardData, password));
      else Object.assign(payload, { locked: false, data: cardData });
      await db.ref("kadkahwinRooms/" + code).set(payload);
      const box = document.createElement("div");
      const p1 = document.createElement("p"); p1.textContent = "Successfully saved! Your code is:";
      const big = document.createElement("div"); big.className = "kad-secret-code"; big.textContent = code;
      const p2 = document.createElement("p"); p2.className = "small text-warning";
      p2.textContent = "Please save this code to your notes — you will not see it again.";
      box.append(p1, big, p2);
      showInfoModal("Secret card saved", box, "OK");
      msg("Saved as Secret code.");
    } catch (e) { msg(e.message, true); }
  });
};
async function importCode(code) {
  if (!/^[A-Z0-9]{4}$/.test(code)) return msg("Type a 4-letter/number code first.", true);
  try {
    dbInit();
    const s = await db.ref("kadkahwinRooms/" + code).once('value'), entry = s.val();
    if (!entry) return msg("No card with code " + code + ".", true);
    if (entry.locked) {
      const input = askPassword("Password for " + code, async pass => {
        try { applyData(await decryptData(entry, pass)); msg("Imported secret card " + code + "."); }
        catch (e) { msg("Wrong password or unreadable card.", true); }
      });
      input.addEventListener('keydown', e => { if (e.key === 'Enter') $("modalOK").click(); });
    } else {
      applyData(entry.data || entry);
      msg("Imported card " + code + ".");
    }
  } catch (e) { msg(e.message, true); }
}
$("btnImportCode").onclick = () => {
  const wrap = document.createElement("div");
  const label = document.createElement("label"); label.className = "field-label"; label.textContent = "Code (4 letters / numbers)";
  const input = document.createElement("input");
  input.type = "text"; input.className = "form-control"; input.maxLength = 4; input.placeholder = "e.g. ABCD";
  wrap.append(label, input);
  openModal("Import by code", wrap, () => importCode(input.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4)), "Import");
  setTimeout(() => input.focus(), 50);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') $("modalOK").click(); });
};
$("btnPublicList").onclick = async () => {
  try {
    dbInit();
    const s = await db.ref("kadkahwinRooms").once('value');
    const list = [];
    s.forEach(child => {
      const v = child.val();
      if (v && v.visibility === 'public') list.push({ code: child.key, ...v });
    });
    list.sort((a, b) => (b.updated || 0) - (a.updated || 0));
    const box = document.createElement("div");
    if (!list.length) box.textContent = "No public cards saved yet.";
    list.forEach(item => {
      const row = document.createElement("div"); row.className = "kad-list-item";
      const left = document.createElement("div");
      const hasName = !!(item.name && String(item.name).trim());
      const strong = document.createElement("strong"); strong.className = "kad-code";
      strong.textContent = hasName ? String(item.name).trim() : item.code;
      const small = document.createElement("small");
      const groom = (item.data && item.data.fields && item.data.fields['f-groom']) || '';
      small.textContent = (hasName ? item.code : "Tiada nama") + (groom ? " · " + groom : "");
      left.append(strong, small);
      const hint = document.createElement("span"); hint.className = "small text-warning"; hint.textContent = "Load →";
      row.append(left, hint);
      row.onclick = () => { applyData(item.data || item); closeModal(); msg("Loaded public card " + item.code + "."); };
      box.append(row);
    });
    showInfoModal("Public Kad Kahwin list", box, "Tutup");
  } catch (e) { msg(e.message, true); }
};

// ---- preview bindings ----
$("cardName").addEventListener('input', changed);
fieldMap.forEach(({ field, card, fallback }) => {
  const input = $(field);
  input.addEventListener('input', () => {
    const el = card ? $(card) : null;
    if (el) el.textContent = input.value.trim() || fallback;
    if (field === 'f-map-url') updateQRCode(input.value);
    changed();
  });
});
$("btn-walimah-jawi").onclick = () => { setHeader('jawi'); changed(); };
$("btn-walimah-rumi").onclick = () => { setHeader('rumi'); changed(); };
Object.keys(COUPLE_FONTS).forEach(k => { $("btn-font-" + k).onclick = () => { setCoupleFont(k); changed(); }; });
$("btnAddGuest").onclick = addGuest;
$("todo-input").addEventListener('keydown', e => { if (e.key === 'Enter') addGuest(); });

// ---- PNG / PDF download ----
async function downloadPNG() {
  const canvas = await html2canvas($("card-preview"), { scale: 4, useCORS: true, backgroundColor: '#fff8e7' });
  const a = document.createElement("a"); a.download = getDownloadFilename("png"); a.href = canvas.toDataURL("image/png"); a.click();
}
async function downloadPDF() {
  const { jsPDF } = window.jspdf;
  const canvas = await html2canvas($("card-preview"), { scale: 2, useCORS: true, backgroundColor: '#fff8e7' });
  const pxToMm = 25.4 / 96, w = canvas.width * pxToMm, h = canvas.height * pxToMm;
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [w, h] });
  pdf.addImage(canvas.toDataURL('image/jpeg', 0.85), 'JPEG', 0, 0, w, h, '', 'FAST');
  pdf.save(getDownloadFilename("pdf"));
}
$("btnPNG").onclick = () => downloadPNG().catch(e => msg("PNG failed: " + e.message, true));
$("btnPDF").onclick = () => downloadPDF().catch(e => msg("PDF failed: " + e.message, true));

// ---- init: local autosave backup + shared Guest card first ----
let saved = null;
try { saved = JSON.parse(localStorage.getItem('kadKahwinData') || 'null'); } catch (e) {}
if (saved) applyData(saved); else { setHeader('jawi'); setCoupleFont('parisienne'); }
updateQRCode($("f-map-url").value);
startGuestSync();
