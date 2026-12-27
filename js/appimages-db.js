// Card images for "Our Apps" (Firebase). Read from adminApps/public/images/<appId>.
// Saving writes adminApps = { key, public: { images } } and the rules check key = SHA-256 of the admin password.
const AppImages = (() => {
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
    return (await init().ref("adminApps/public/images").get()).val() || {};
  }
  async function save(password, images) {
    await init().ref("adminApps").set({ key: await sha256(password), public: { images } });
  }
  const orderRef = () => init().ref("appOrderRooms/MAIN/order");
  async function loadOrder() { return (await orderRef().get()).val(); }
  async function saveOrder(ids) { await orderRef().set(ids); }
  function watchOrder(cb) { return orderRef().on("value", s => cb(s.val())); }
  return { load, save, loadOrder, saveOrder, watchOrder };
})();
