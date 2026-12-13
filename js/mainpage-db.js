// Shared storage for the Main Page tiles (Firebase Realtime Database).
// Tiles are read from adminMainpage/public/tiles. Saving writes adminMainpage = { key, public: { tiles } }, and the
// database rules only accept the write if key equals the SHA-256 of the admin password.
const MainDB = (() => {
  const URL = "https://saraapp-7afca-default-rtdb.asia-southeast1.firebasedatabase.app";
  let db;
  function init() {
    if (typeof firebase === "undefined") throw new Error("Could not load the online service. Check your internet.");
    if (!db) { firebase.initializeApp({ databaseURL: URL }); db = firebase.database(); }
    return db;
  }
  async function sha256(text) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
  }
  async function load() {
    const snap = await init().ref("adminMainpage/public/tiles").get();
    const v = snap.val();
    return Array.isArray(v) ? v.filter(Boolean) : [];
  }
  async function save(password, tiles) {
    await init().ref("adminMainpage").set({ key: await sha256(password), public: { tiles } });
  }
  return { load, save, sha256 };
})();
