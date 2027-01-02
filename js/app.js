const KEY = "saraapp-done";

function loadSaved() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) { /* storage blocked: ignore */ }
}

// Ticks made in this browser: { "appId:itemIndex": true/false }
const saved = loadSaved();
const keyOf = (app, i) => app.id + ":" + i;
const isDone = (app, i) => (keyOf(app, i) in saved ? saved[keyOf(app, i)] : app.items[i].done);

let images = {};
const listEl = document.getElementById("todo-list");
const modal = new bootstrap.Modal(document.getElementById("todo-modal"));
let openApp = null;

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

function counts(app) {
  const done = app.items.filter((_, i) => isDone(app, i)).length;
  return { done, total: app.items.length };
}

// Card order, shared with everyone: appOrderRooms/MAIN/order (an open "Rooms" path, so no password)
const ORDER_KEY = "saraapp-order";
let order = [];
try { order = JSON.parse(localStorage.getItem(ORDER_KEY)) || []; } catch (e) { /* ignore */ }

function sortedApps() {
  const all = window.APPS;
  const byId = new Map(all.map(a => [a.id, a]));
  const seq = [];
  const seen = new Set();
  // Keep the shared order, then slot in any app it does not know yet
  // (at the position of the nearest earlier app in data/todos.js).
  order.forEach(id => { if (byId.has(id) && !seen.has(id)) { seen.add(id); seq.push(byId.get(id)); } });
  all.forEach((app, i) => {
    if (seen.has(app.id)) return;
    let at = 0;
    for (let j = i - 1; j >= 0; j--) {
      const k = seq.indexOf(byId.get(all[j].id));
      if (k >= 0) { at = k + 1; break; }
    }
    seq.splice(at, 0, app);
    seen.add(app.id);
  });
  return seq;
}

function move(app, dir) {
  const ids = sortedApps().map(a => a.id);
  const i = ids.indexOf(app.id), j = i + dir;
  if (j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  order = ids;
  try { localStorage.setItem(ORDER_KEY, JSON.stringify(order)); } catch (e) { /* ignore */ }
  try { AppImages.saveOrder(order).catch(err => console.error("Order:", err)); } catch (e) { /* offline */ }
  render();
}

// Apps-per-row choice (dropdown on the home page), saved in this browser.
const PER_ROW_KEY = "saraapp-per-row";
let perRow = parseInt(localStorage.getItem(PER_ROW_KEY) || "2", 10);
if (![1, 2, 3].includes(perRow)) perRow = 2;

function colClass() {
  if (perRow === 1) return "col-12";
  if (perRow === 3) return "col-12 col-md-6 col-lg-4";
  return "col-12 col-sm-6"; // 2 per row
}

const perRowSel = document.getElementById("per-row");
if (perRowSel) {
  perRowSel.value = String(perRow);
  perRowSel.addEventListener("change", () => {
    perRow = parseInt(perRowSel.value, 10) || 2;
    try { localStorage.setItem(PER_ROW_KEY, String(perRow)); } catch (e) { /* ignore */ }
    render();
  });
}

function render() {
  listEl.replaceChildren();
  const apps = sortedApps();
  apps.forEach((app, idx) => {
    const { done, total } = counts(app);
    const col = el("div", colClass());
    const card = el("article", "card app-card h-100");
    if (images[app.id]) {
      const pic = el("img", "card-img-top");
      pic.src = images[app.id]; pic.alt = "";
      pic.style.cssText = "aspect-ratio:16/9;object-fit:cover";
      card.append(pic);
    }
    const body = el("div", "card-body d-flex flex-column");
    body.append(el("h3", "h5 fw-bold", app.title), el("p", "text-secondary small flex-grow-1", app.desc));

    const bar = el("div", "progress");
    bar.style.height = "8px";
    const fill = el("div", "progress-bar");
    fill.style.width = (total ? (done / total) * 100 : 0) + "%";
    bar.append(fill);
    body.append(bar, el("p", "small text-secondary mt-1 mb-3", done + " of " + total + " done"));

    const row = el("div", "d-flex gap-2");
    const more = el("button", "btn btn-primary btn-sm", "Read more");
    more.type = "button";
    more.addEventListener("click", () => openDialog(app));
    row.append(more);
    const mv = el("div", "btn-group btn-group-sm ms-auto");
    const up = el("button", "btn btn-outline-secondary", "\u2212"), down = el("button", "btn btn-outline-secondary", "+");
    up.type = down.type = "button";
    up.title = "Move up"; down.title = "Move down";
    up.disabled = idx === 0; down.disabled = idx === apps.length - 1;
    up.addEventListener("click", () => move(app, -1));
    down.addEventListener("click", () => move(app, 1));
    mv.append(up, down);
    if (app.link) {
      const play = el("a", "btn btn-outline-primary btn-sm", app.linkLabel || "Play");
      play.href = app.link;
      row.append(play);
    }
    row.append(mv);
    body.append(row);
    card.append(body);
    col.append(card);
    listEl.append(col);
  });
}

function checkItem(app, i, done) {
  const li = el("li");
  const label = el("label", "d-flex gap-2");
  const box = el("input");
  box.type = "checkbox";
  box.className = "form-check-input flex-shrink-0";
  box.checked = done;
  box.addEventListener("change", () => {
    saved[keyOf(app, i)] = box.checked;
    save();
    renderDialog();
    render();
  });
  label.append(box, el("span", done ? "is-done" : null, app.items[i].t));
  li.append(label);
  return li;
}

function renderDialog() {
  const app = openApp;
  const todo = [], doneList = [];
  app.items.forEach((_, i) => (isDone(app, i) ? doneList : todo).push(checkItem(app, i, isDone(app, i))));
  document.getElementById("d-todo").replaceChildren(...todo);
  if (!todo.length) document.getElementById("d-todo").append(el("li", null, "Everything is done!"));
  document.getElementById("d-done").replaceChildren(...doneList);
  document.getElementById("d-done-count").textContent = "Already done (" + doneList.length + ")";
  document.getElementById("d-done-box").hidden = doneList.length === 0;
}

function openDialog(app) {
  openApp = app;
  document.getElementById("d-title").textContent = app.title;
  document.getElementById("d-desc").textContent = app.desc;
  const link = document.getElementById("d-link");
  link.hidden = !app.link;
  if (app.link) link.href = app.link;
  renderDialog();
  modal.show();
}

render();

// Card images come from Firebase (set in apps-settings.html). If it fails, the cards simply have no picture.
try { AppImages.load().then(v => { images = v; render(); }).catch(err => console.error('Card images:', err)); } catch (e) { /* offline */ }
// Live order sync: another device's + / - changes appear here without a refresh.
try {
  AppImages.watchOrder(o => {
    if (!Array.isArray(o) || !o.length || JSON.stringify(o) === JSON.stringify(order)) return;
    order = o;
    try { localStorage.setItem(ORDER_KEY, JSON.stringify(o)); } catch (e) { /* ignore */ }
    render();
  });
} catch (e) { /* offline */ }
