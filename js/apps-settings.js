const $ = id => document.getElementById(id);
let images = {}, password = "";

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
  window.APPS.forEach(app => {
    const card = document.createElement("div");
    card.className = "card card-body";
    card.innerHTML =
      '<div class="d-flex gap-3 align-items-center">' +
      '<div class="flex-shrink-0 rounded bg-light border" style="width:110px;height:70px;overflow:hidden"><img class="w-100 h-100" style="object-fit:cover" alt="" hidden></div>' +
      '<div class="flex-grow-1"><b class="d-block mb-1 t-name"></b>' +
      '<input class="form-control form-control-sm" type="file" accept="image/*"></div>' +
      '<button type="button" class="btn btn-sm btn-outline-danger rm">Remove</button></div>';
    card.querySelector(".t-name").textContent = app.title;
    const im = card.querySelector("img");
    const paint = () => { im.hidden = !images[app.id]; if (images[app.id]) im.src = images[app.id]; };
    paint();
    card.querySelector("input").onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      try { images[app.id] = await shrink(f); paint(); } catch (err) { say(err.message); }
    };
    card.querySelector(".rm").onclick = () => { delete images[app.id]; paint(); };
    list.append(card);
  });
}

$("lock").addEventListener("submit", async e => {
  e.preventDefault();
  password = $("pw").value;
  try { images = await AppImages.load(); } catch (err) { alert(err.message); return; }
  $("lock").hidden = true; $("editor").hidden = false; render();
});
$("save").onclick = async () => {
  try {
    await AppImages.save(password, images);
    say("Saved. Our Apps is updated.", true);
  } catch (err) {
    say(/permission/i.test(err.message) ? "Wrong password, or the database rules are not updated yet." : err.message);
  }
};
