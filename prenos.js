/* Len verejný web: jednorazový prenos postupu zo starej adresy (github.io) na skolajede.cz.
   Postup je v prehliadači viazaný na adresu. Stará stránka /vlacek/ (web/stara-adresa.html) ho prečíta
   a pošle sem za znakom # (tá časť adresy neodchádza na server). Musí sa načítať pred app.js. */
(function () {
  "use strict";
  var KEY = "vlacek-v1", MARK = "#prenos=";
  if (location.hostname === "skolajede.cz") window.PRENOS_URL = "https://pepekovalcik-eng.github.io/vlacek/";
  fromDev();
  if (location.hash.indexOf(MARK) !== 0) return;
  var raw = location.hash.slice(MARK.length);
  try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* nic */ }

  // Adresu môže vyrobiť ktokoľvek, preto sa berú len známe polia správneho typu a bez znakov HTML.
  var TYPES = { name: "string", lang: "string", caps: "boolean", sound: "boolean", progress: "object", themes: "array", rides: "object",
    school: "object", days: "array", route: "object", trip: "number", wow: "number", routeKind: "string", routes: "object", trips: "object", rewards: "object" };
  function type(v) { return Array.isArray(v) ? "array" : v === null ? "null" : typeof v; }
  function text(s) { return s.replace(/[<>"]/g, ""); }
  function clean(v) {
    var t = type(v), out;
    if (t === "string") return text(v);
    if (t === "array") return v.map(clean);
    if (t === "object") { out = {}; Object.keys(v).forEach(function (k) { if (k !== "__proto__") out[text(k)] = clean(v[k]); }); return out; }
    return v;
  }
  function hasProgress(s) { // dokončené jazdy alebo zvládnuté slová
    if (!s) return false;
    if (s.days && s.days.length) return true;
    if (Object.keys(s.log || {}).some(function (l) { return Object.keys(s.log[l] || {}).some(function (k) { return ((s.log[l][k] || {}).days || []).length > 0; }); })) return true;
    return Object.keys(s.progress || {}).some(function (l) {
      return Object.keys(s.progress[l] || {}).some(function (k) { return (s.progress[l][k] || []).length > 0; });
    });
  }
  // Jednorazovo: kto čítal na skúšobnej verzii /dev/ (rovnaká adresa, iné úložisko), dostane ten postup aj sem,
  // ak tu ešte nič neprečítal (rodič 19. 12. 2026: všetko sa robí na hlavnej adrese). Hotový postup sa neprepíše.
  function fromDev() {
    try {
      if (localStorage.getItem(KEY + "-zdev")) return;
      var dev = localStorage.getItem("skolajede-dev"), here = JSON.parse(localStorage.getItem(KEY) || "null");
      if (!dev || !hasProgress(JSON.parse(dev)) || hasProgress(here)) return;
      localStorage.setItem(KEY, dev); localStorage.setItem(KEY + "-zdev", "1");
    } catch (e) { /* nic */ }
  }
  try {
    if (hasProgress(JSON.parse(localStorage.getItem(KEY) || "null"))) return; // hotový postup nikdy neprepísať
    var sent = JSON.parse(decodeURIComponent(raw)), store = {};
    if (type(sent) !== "object") return;
    for (var k in TYPES) if (type(sent[k]) === TYPES[k]) store[k] = clean(sent[k]);
    if (store.name) localStorage.setItem(KEY, JSON.stringify(store));
  } catch (e) { /* poškodený odkaz: appka začne uvítaním */ }
})();
