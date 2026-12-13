const $ = id => document.getElementById(id);
const MAX_TILES = 30;
let tiles = [], password = "";

function say(text, ok) { $("msg").textContent = text; $("msg").className = "mt-3 mb-0 " + (ok ? "text-success" : "text-danger"); }

// Shrink the picture so it fits comfortably in the database
function shrink(file) {
  return new Promise((resolve, reject) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const w = Math.min(640, img.width), h = Math.round(img.height * w / img.width);
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      c.getContext("2d").drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = () => reject(new Error("Not a valid image"));
    img.src = url;
  });
}

function render() {
  const list = $("list");
  list.replaceChildren();
  tiles.forEach((t, i) => {
    const card = document.createElement("div");
    card.className = "card card-body";
    card.innerHTML =
      '<div class="d-flex gap-3 align-items-start">' +
      '<div class="flex-shrink-0 rounded bg-light border" style="width:110px;height:70px;overflow:hidden"><img class="w-100 h-100" style="object-fit:cover" alt="" hidden></div>' +
      '<div class="flex-grow-1">' +
      '<input class="form-control mb-2 t-title" placeholder="Title" maxlength="80">' +
      '<input class="form-control mb-2 t-link" placeholder="Link, e.g. planner.html or https://…">' +
      '<input class="form-control form-control-sm t-file" type="file" accept="image/*"></div></div>' +
      '<div class="d-flex gap-2 mt-3"><button type="button" class="btn btn-sm btn-outline-secondary up">↑</button>' +
      '<button type="button" class="btn btn-sm btn-outline-secondary down">↓</button>' +
      '<button type="button" class="btn btn-sm btn-outline-danger ms-auto del">Delete</button></div>';
    const im = card.querySelector("img");
    if (t.img) { im.src = t.img; im.hidden = false; }
    const title = card.querySelector(".t-title"), link = card.querySelector(".t-link");
    title.value = t.title || ""; link.value = t.link || "";
    title.oninput = () => { t.title = title.value; };
    link.oninput = () => { t.link = link.value; };
    card.querySelector(".t-file").onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      try { t.img = await shrink(f); im.src = t.img; im.hidden = false; } catch (err) { say(err.message); }
    };
    card.querySelector(".up").onclick = () => { if (i > 0) { tiles.splice(i - 1, 0, tiles.splice(i, 1)[0]); render(); } };
    card.querySelector(".down").onclick = () => { if (i < tiles.length - 1) { tiles.splice(i + 1, 0, tiles.splice(i, 1)[0]); render(); } };
    card.querySelector(".del").onclick = () => { if (confirm("Delete this tile?")) { tiles.splice(i, 1); render(); } };
    list.append(card);
  });
}

$("lock").addEventListener("submit", async e => {
  e.preventDefault();
  password = $("pw").value;
  try { tiles = await MainDB.load(); } catch (err) { alert(err.message); return; }
  $("lock").hidden = true; $("editor").hidden = false; render();
});
$("add").onclick = () => {
  if (tiles.length >= MAX_TILES) return say("Maximum " + MAX_TILES + " tiles.");
  tiles.push({ title: "", link: "", img: "" }); render();
};
$("save").onclick = async () => {
  const clean = tiles.filter(t => t.title.trim() || t.img).map(t => ({ title: t.title.trim(), link: t.link.trim(), img: t.img || "" }));
  try {
    await MainDB.save(password, clean);
    tiles = clean; render(); say("Saved. The Main Page is updated.", true);
  } catch (err) {
    say(/permission/i.test(err.message) ? "Wrong password, or the database rules are not updated yet." : err.message);
  }
};
