(function () {
  "use strict";

  var KEY = "skolajede-dev";
  var VOWELS = "aáäeéěiíoóôuúůyý";
  var app = document.getElementById("app");

  // ---------- uložený stav ----------
  var store = { name: "", lang: "cs", caps: true, sound: true, progress: {}, themes: ["doprava"], rides: {}, school: { cs: "r" }, days: [], route: {}, trip: 0, wow: 5, routeKind: "kuryr", routes: {}, trips: {}, world: "doprava", mem: {}, log: {}, memV: 0, variant: "B", mix: 2, mschool: 10, open: {}, coll: { got: [], sets: [], used: {} },
    lines: {}, wins: 0, comics: {}, stories: {}, today: null, tipSeen: false, splitTog: {},
    grade: 1, g2: null, g3: null, capsBy: {}, pseudo: 3, hlasky: false, // ročník; 2. ročník je v druhak.js (zatiaľ len /dev/)
    rewards: { on: false, prize: "", goal: 10, per: 10, stickers: 0, partial: 0, claimed: 0, v: 2 } };
  var isNew = true; // prvé spustenie na tomto zariadení: najprv uvítanie s menom
  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (saved && typeof saved === "object") {
      isNew = false;
      for (var k in store) if (saved[k] !== undefined) store[k] = saved[k];
    }
  } catch (e) { /* bez úložiště appka funguje, jen si nepamatuje postup */ }
  // Predvoľby vyššie patria starším uloženým verziám; nový človek začína bez nich.
  if (isNew) { store.name = ""; store.school = { cs: "all" }; }
  if (!window.CONTENT[store.lang]) store.lang = "cs";
  (function () { // doplň chýbajúce polia režimu odmien zo staršej uloženej verzie
    var d = { on: false, prize: "", goal: 10, per: 10, stickers: 0, partial: 0, claimed: 0 };
    for (var k in d) if (store.rewards[k] === undefined) store.rewards[k] = d[k];
    if (store.rewards.v !== 2 && store.rewards.v !== 3) { store.rewards.v = 2; store.rewards.per = 10; store.rewards.partial = 0; }
    // Rodič 20. 12. 2026: jeden systém pre všetkých. Zbierka je zapnutá každému (verzia B je štandard),
    // dokresľovanie nálepky po kúskoch sa ruší; rozkreslená nálepka sa prevedie na obrázky v zbierke.
    if (store.rewards.v === 2) {
      var R0 = store.rewards, part = Math.round((R0.partial || 0) / (R0.per || 10) * 5);
      store.variant = "B"; R0.v = 3; R0.convert = part; R0.partial = 0;
      if (!isNew) save();
    }
  })();

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* nic */ }
    tell("save");
  }
  // Pre nepovinný účet na verejnom webe (web/ucet.js); bez neho udalosti nikto nepočúva.
  function tell(what, detail) { document.dispatchEvent(new CustomEvent("appka:" + what, { detail: detail })); }
  // Anonymná udalosť pre analytiku na webe (web/analytika.js); nikdy meno dieťaťa ani e-mail.
  function track(name, data) {
    var d = { svet: store.world || "doprava", verze: isB() ? "B" : "A", jazyk: store.lang, modul: isMath() ? "pocitani" : S.mod === "spell" ? "pravopis" : "cteni" };
    for (var k in data) d[k] = data[k];
    tell("event", { name: name, data: d });
  }
  function daysBucket() { var n = (store.days || []).length; return n <= 1 ? "1" : n <= 3 ? "2-3" : n <= 7 ? "4-7" : n <= 20 ? "8-20" : "21+"; }
  window.APPKA = { key: KEY, lang: function () { return store.lang; } };
  // Modul: čítanie alebo počítanie. Počítanie má vlastné levely a texty (content.js → math),
  // ostatné (zvládnutie, trať, oslavy, nálepky, trasa) je spoločné, preto L() vráti zložený obsah.
  var mathCtx = {};
  // 2. ročník: druhak.js pridáva do stránky len skúšobná verzia (tools/web.py --dev); bez neho je G2 null a nič sa nemení.
  // Je len po česky, lebo pravopis je český.
  var G2 = null;
  function grade2() { return !!G2 && store.grade > 1 && G2.grades.indexOf(store.grade) >= 0 && store.lang === "cs"; }
  function setGrade(g) { // každý ročník si pamätá svoje písmo; druhák začína malými písmenami
    if (g === store.grade) return;
    store.capsBy[store.grade] = store.caps; store.grade = g;
    store.caps = store.capsBy[g] !== undefined ? store.capsBy[g] : g === 1;
    S.mod = "read"; S.mqOpen = false; S.lvMenu = -1;
  }
  function gradeBtns(act) {
    return G2.grades.map(function (g) { return '<button type="button" data-act="' + act + '" data-v="' + g + '" aria-pressed="' + (store.grade === g) + '">' + g + ". ročník</button>"; }).join("");
  }
  function L() {
    var c = window.CONTENT[store.lang];
    if (grade2()) return G2.ctx(S.mod);
    if (typeof S === "undefined" || S.mod !== "math" || !c.math) return c;
    // Číslo zo školy (nastavenie) určuje obťažnosť; stanice sú druhy úloh. Každé číslo má vlastný
    // postup (id levelu nesie číslo), lebo s novým číslom sa v škole tie isté úlohy robia znova.
    var N = mathMax(), ck = store.lang + "/" + N;
    if (mathCtx[ck]) return mathCtx[ck];
    var m = Object.create(c), ui = Object.create(c.ui);
    for (var k in c.math.ui) ui[k] = c.math.ui[k];
    m.ui = ui;
    // rozcvička (Kolik jich je) len pri prvých číslach, potom by bola zbytočne ľahká
    m.levels = c.math.levels.filter(function (x) { return !x.upTo || N <= x.upTo; }).map(function (x) {
      var o = {}; for (var j in x) o[j] = x[j];
      o.base = x.id; o.id = x.id + "-" + N; o.n = N; o.sample = x.types.length > 2 ? mathSampleAll(x.types, c.math.levels, N) : mathSample(x.types, N);
      return o;
    });
    return (mathCtx[ck] = m);
  }
  function mathSampleAll(types, levels, N) { // ukážka zmiešanej stanice len z druhov úloh, ktoré kniha už brala
    var nums = MATH_ORDER.slice(0, MATH_ORDER.indexOf(N) + 1), open = types.filter(function (ty) {
      var lv = levels.filter(function (l) { return l.types.length <= 2 && l.types.indexOf(ty) >= 0; })[0];
      return !lv || nums.indexOf(lv.from) >= 0;
    });
    return open.slice(-2).reverse().map(function (ty) { return mathSample([ty], N); }).join(",  "); // bodka by vyzerala ako krát
  }
  function mathSample(types, N) { // ukážka na trati podľa čísla zo školy
    var a = Math.max(1, Math.ceil(N / 2)), b = N - a;
    if (types[0] === "all") return a + " + " + b + ",  " + (N >= 4 ? N + " − ? = " + b : a + " + ? = " + N);
    return { count: "📦📦📦 → 3", compare: N + " > " + (N - 2 > 0 ? N - 2 : 1), plus: a + " + " + b + " = ?", minus: N + " − " + b + " = ?",
      split: N + " = " + a + " + ?", missing: a + " + ? = " + N, three: "1 + " + Math.max(0, a - 1) + " + " + b }[types[0]] || "";
  }
  function isMath() { return typeof S !== "undefined" && S.mod === "math"; }
  function t(key, vars) {
    var s = L().ui[key] || key;
    if (vars) for (var v in vars) s = s.split("{" + v + "}").join(vars[v]);
    return s;
  }
  // ---------- svety ----------
  // Svet mení, s čím sa dieťa hrá: prednostnú Tému slov, trasu, veľké oslavy, nálepky a farby (styles.css → data-world).
  // Levely, písmená, postup a farby slabík zostávajú vo všetkých svetoch rovnaké.
  var WORLDS = {
    doprava: { e: "🚐", loco: "🚐", day: "📦", theme: "doprava", route: "kuryr",
      fx: ["raketa", "vlak", "kamion", "dort", "ohnostroj", "balony", "lietadlo", "stihacka", "titanic", "autobus", "trolejbus", "tramvaj", "metro", "iveco", "vrtulnik", "konvoj", "popelari", "sanitka", "policie", "hasici", "traktor", "motorka", "formule", "bagr", "ufo", "plachetnice", "lanovka", "cyklisti", "monstertruck", "parnik", "raketoplan", "dvojpatro"],
      sparks: ["#ffbe2e", "#ffe08a", "#ee5a43", "#2f62d0", "#16936a", "#ffffff"],
      stickers: ["🚐", "🚛", "🚌", "🚜", "🚒", "🚑", "🚂", "🚀", "✈️", "🚁", "🏎️", "🚚", "🛵", "🚢", "🚓"],
      trophies: ["🏆", "🚀", "🥇", "🏁", "🎉", "🚒", "🌟"] },
    zvirata: { e: "🐴", loco: "🐎", day: "🥕", theme: "zvirata", route: "konik",
      fx: ["stado", "prekazky", "kocka", "pes", "slon", "lev", "velryba", "opice", "motyli", "dort", "ohnostroj", "balony"],
      sparks: ["#ffbe2e", "#ffe08a", "#e8793a", "#7bb661", "#b5713a", "#ffffff"],
      stickers: ["🐴", "🐶", "🐱", "🐰", "🦊", "🐻", "🐼", "🦁", "🐯", "🐮", "🐷", "🐸", "🐵", "🐥", "🐬"],
      trophies: ["🏆", "🐎", "🥇", "🦁", "🎉", "🐬", "🌟"] },
    pohadka: { e: "🏰", loco: "🦄", day: "👑", theme: "pohadka", route: "hrady",
      fx: ["drak", "hrad", "kocar", "jednorozec", "kouzelnik", "poklad", "vily", "motyli", "dort", "ohnostroj", "balony"],
      sparks: ["#ffd34d", "#fff0a8", "#c56be0", "#7a3fb8", "#ff8fc7", "#ffffff"],
      stickers: ["👑", "🏰", "🐉", "🦄", "🧚", "🧙", "🧜", "🔮", "🌟", "🌈", "🪄", "🐸", "💎", "🗝️", "🌹"],
      trophies: ["🏆", "👑", "🦄", "💎", "🎉", "🐉", "🌟"] },
  };
  function world() { return WORLDS[store.world] || WORLDS.doprava; }
  function worldT() { return L().ui.worlds[WORLDS[store.world] ? store.world : "doprava"]; }
  function setWorld(k) { // vymení Tému sveta a trasu; ostatné zvolené Témy nechá
    if (!WORLDS[k] || k === store.world) return;
    var old = world().theme;
    store.world = k; store.routeKind = world().route; effectBag = [];
    store.themes = store.themes.filter(function (x) { return x !== old && x !== world().theme; });
    store.themes.unshift(world().theme);
  }
  function routeTiles() {
    var rts = L().ui.routes;
    return Object.keys(rts).map(function (k) {
      return '<button type="button" class="route-tile" data-act="wRoute" data-v="' + k + '" aria-pressed="' + (routeKind() === k) + '"><b aria-hidden="true">' + rts[k].e + "</b><span>" + esc(rts[k].name) + "</span></button>";
    }).join("");
  }
  function worldTiles(act) {
    return Object.keys(WORLDS).map(function (k) {
      return '<button type="button" class="world" data-act="' + act + '" data-v="' + k + '" aria-pressed="' + (world() === WORLDS[k]) + '"><b aria-hidden="true">' + WORLDS[k].e + "</b>" + esc(L().ui.worlds[k].name) + "</button>";
    }).join("");
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function masteredList(levelId) {
    var p = store.progress[store.lang] || (store.progress[store.lang] = {});
    return p[levelId] || (p[levelId] = []);
  }
  // ---------- prebrané písmená ----------
  // Jazyk so školským poradím (content.js → school) dá dieťaťu čítať len to,
  // čo je zložené z písmen, ktoré už v škole prebrali. Tak to robí aj učebnica.
  function school() { return L().school || null; }
  function schoolUpTo() { // posledné prebraté písmeno alebo "all"
    var sc = school(), v = store.school && store.school[store.lang];
    return sc && (v === "all" || sc.order.indexOf(v) >= 0) ? v : "all";
  }
  // Na výber sa písmená ukazujú podľa abecedy (rýchlejšie sa hľadajú); prebrané sú aj tak podľa poradia v knihe.
  function lettersAbc() {
    return school().order.slice().sort(function (a, b) { return a.localeCompare(b, store.lang); });
  }
  function learnedLetters() { // prebrané písmená v školskom poradí, dlhé samohlásky hneď za krátkou
    var sc = school(), upto = schoolUpTo(), out = [];
    var n = upto === "all" ? sc.order.length : sc.order.indexOf(upto) + 1;
    sc.order.slice(0, n).forEach(function (l) {
      out.push(l);
      (sc.long[l] || "").split("").forEach(function (x) { out.push(x); });
    });
    return out;
  }
  function letterTokens(text) { // "ch" je jedno písmeno
    return text.toLocaleLowerCase(store.lang).replace(/[\s\-.,!?;:"„“'()]/g, "").match(/ch|./g) || [];
  }
  function readable(text) {
    if (!school() || schoolUpTo() === "all") return true;
    var ok = learnedLetters();
    return letterTokens(text).every(function (x) { return ok.indexOf(x) >= 0; });
  }
  var SHORT = "aeiouy", ALL_V = "aáeéiíoóuúůyý";
  // Otvorené slabiky z prebraných spoluhlások a samohlások. Vynecháva di/ti/ni (čítajú sa mäkko),
  // y po mäkkých spoluhláskach a i po tvrdých, ktoré sa v českých slovách nevyskytujú.
  function syllableItems() {
    var L2 = learnedLetters();
    var cons = L2.filter(function (x) { return ALL_V.indexOf(x) < 0; });
    var vows = L2.filter(function (x) { return ALL_V.indexOf(x) >= 0 && x !== "ů"; });
    var out = [];
    cons.forEach(function (c) {
      vows.forEach(function (v) {
        if ("ií".indexOf(v) >= 0 && ["d", "t", "n", "h", "ch", "k", "r", "g"].indexOf(c) >= 0) return;
        if ("yý".indexOf(v) >= 0 && ["j", "c", "ž", "š", "č", "ř"].indexOf(c) >= 0) return;
        out.push([c + v, null, { temy: ["zaklad"], narocnost: SHORT.indexOf(v) >= 0 ? 0 : 1 }]);
      });
    });
    return out;
  }

  // Položky Levelu: vygenerované podľa školy, zo Slovníka, ak ho jazyk má, inak pevný zoznam
  // z content.js. Vždy len z prebraných písmen.
  var itemCache = {};
  function levelItems(level) {
    var key = store.lang + "/" + level.id + "/" + (level.make ? level.key + "/" + store.themes.join() : level.gen === "math" ? "m" + mathUpTo() : schoolUpTo());
    if (itemCache[key]) return itemCache[key];
    if (level.make) return (itemCache[key] = level.make());
    if (level.gen === "math") return (itemCache[key] = mathItems(level));
    var dict = (window.SLOVNIK || {})[store.lang], items;
    if (level.gen === "letters" && school()) items = learnedLetters().map(function (x) { return [x]; });
    else if (level.gen === "syllables" && school()) items = syllableItems();
    else if (level.dict && dict) {
      items = dict.filter(function (w) { return w.level === level.id; })
        .map(function (w) { return [w.slovo, w.obrazek || null, w]; });
    } else items = level.items;
    if (school()) items = items.filter(function (it) { return readable(it[0]); });
    return (itemCache[key] = items);
  }
  // Jazda: Sedenie po 20 vybraných Položkách (Slovník, vygenerované slabiky); inak sa prejde celý zoznam.
  function usesDict(level) {
    if (level.gen === "math" || level.make) return true;
    return !!(level.dict && (window.SLOVNIK || {})[store.lang]) || (level.gen === "syllables" && !!school());
  }
  function countDone(level) { // staré počítanie (slovo raz prečítané); už len na prevod starého postupu
    var m = masteredList(level.id);
    return levelItems(level).filter(function (it) { return m.indexOf(it[0]) >= 0; }).length;
  }

  // ---------- Zvládnutie: čo dieťa naozaj vie ----------
  // Raz prečítané nestačí. Položka si pamätá dni, keď išla na prvý pokus (najviac 3),
  // a deň poslednej chyby. Známa je po 3 rôznych dňoch bez chyby; chyba ju vráti o krok, nie na nulu.
  // Level sa hodnotí jazdami: úspech = aspoň 85 % na prvý pokus.
  //   učí sa → „už to jde“ (úspech v 2 rôznych dňoch, odporučí sa ďalší level)
  //   → po týždni od prvého úspechu „zkontrolovat“ → tretí úspech aspoň 7 dní po prvom = ★ umí
  //   ★ a posledná jazda nevyšla = „zopakovat“ (hviezda ostane, level sa vráti do jázd).
  // Rodič môže level v nastaveniach označiť „Umí“ alebo „Procvičit“.
  var PASS = 0.85, KNOWN_DAYS = 3, STAR_GAP = 7;
  function today() { return dayKey(); }
  function daysBetween(a, b) { return Math.round((new Date(b) - new Date(a)) / 864e5); }
  function memOf(levelId) {
    var m = store.mem[store.lang] || (store.mem[store.lang] = {});
    return m[levelId] || (m[levelId] = {});
  }
  function itemRec(levelId, word) { return memOf(levelId)[word] || null; }
  function markItem(levelId, word, firstTry) {
    var m = memOf(levelId), r = m[word] || (m[word] = [[], ""]), d = today();
    if (firstTry) {
      if (r[0][r[0].length - 1] !== d) r[0].push(d);
      r[0] = r[0].slice(-KNOWN_DAYS); r[1] = "";
    } else { r[0].pop(); r[1] = d; }
  }
  function itemKnown(r) { return !!r && r[0].length >= KNOWN_DAYS && !r[1]; }
  function levelLog(levelId) {
    var l = store.log[store.lang] || (store.log[store.lang] = {});
    return l[levelId] || (l[levelId] = { days: [], star: "", set: "", setAt: "" });
  }
  function levelInfo(lv) {
    var g = levelLog(lv.id);
    if (!levelItems(lv).length) return { state: "empty", wins: 0 };
    if (g.set === "known") return { state: "star", wins: KNOWN_DAYS, set: true };
    var from = g.set === "practice" ? g.setAt : "";
    var rides = g.days.filter(function (x) { return x[0] >= from; });
    var wins = [];
    rides.forEach(function (x) { if (x[1] >= PASS && wins.indexOf(x[0]) < 0) wins.push(x[0]); });
    var last = rides[rides.length - 1], lastDay = last ? last[0] : "";
    if (g.set === "firm") return { state: "good", wins: KNOWN_DAYS - 1, lastDay: lastDay, set: true };
    if (g.star && g.star >= from)
      return { state: last && last[1] < PASS ? "again" : "star", wins: KNOWN_DAYS, lastDay: lastDay };
    if (wins.length >= 2) return { state: daysBetween(wins[0], today()) >= STAR_GAP ? "check" : "good", wins: Math.min(wins.length, KNOWN_DAYS - 1), lastDay: lastDay };
    return { state: "learning", wins: wins.length, lastDay: lastDay, started: rides.length > 0 };
  }
  function passed(st) { return st === "good" || st === "check" || st === "star" || st === "again"; }
  // Kam ďalej: najprv kontrola alebo zopakovanie (raz za deň), potom prvý level, ktorý sa ešte učí.
  // Utvrdzovaný level sa jazdí ťuknutím naň: k jeho položkám sa primieša vyšší level.
  function nextLevelIdx() {
    var levels = L().levels, due = -1, p = pair(), learn = p ? p.n : -1, firm = p ? p.f : -1;
    if (!p) levels.forEach(function (lv, i) { if (learn < 0 && levelInfo(lv).state === "learning") learn = i; });
    levels.forEach(function (lv, i) {
      var f = levelInfo(lv);
      if (due < 0 && i !== firm && (f.state === "check" || f.state === "again") && f.lastDay !== today()) due = i;
    });
    return due >= 0 ? due : learn;
  }
  // „Další level“ po jazde ide vždy dopredu: najbližší vyšší level s obsahom po tom, na ktorý sa ťuklo.
  // Kontrolu nižšieho levelu ponúka len trať (rodič 26. 12. 2026: po leveli 3 appka skočila na Písmená).
  function levelAfter() {
    var levels = L().levels, base = S.from >= 0 ? S.from : S.level;
    if (S.level > base && passed(levelInfo(levels[S.level]).state)) base = S.level; // zmiešaná jazda a vyšší level už ide tiež
    for (var i = base + 1; i < levels.length; i++) if (levelItems(levels[i]).length) return i;
    return -1;
  }
  // Level, ktorý sa utvrdzuje: najbližší neprázdny level pred novým, ak už ide, ale hviezdu ešte nemá.
  function firmIdx(i) {
    var levels = L().levels;
    if (levelInfo(levels[i]).state !== "learning") return -1;
    for (var j = i - 1; j >= 0; j--) {
      var st = levelInfo(levels[j]).state;
      if (st === "empty") continue;
      return st === "good" || st === "check" || st === "again" ? j : -1;
    }
    return -1;
  }
  // Dvojica na zmiešanú jazdu: utvrdzovaný level a nový za ním.
  // Rodič ju určí tak, že level označí „Utvrzujeme“ (novým je najbližší ďalší neprázdny level bez hviezdy);
  // inak ju appka nájde sama: prvý level, čo sa učí, a pred ním level, čo už ide.
  function pair() {
    var levels = L().levels, f = -1, n = -1;
    levels.forEach(function (lv, i) { if (f < 0 && levelLog(lv.id).set === "firm" && levelItems(lv).length) f = i; });
    if (f >= 0) {
      levels.forEach(function (lv, i) { var o = levelLog(lv.id); if (i !== f && o.set === "firm") o.set = ""; });
      for (var j = f + 1; j < levels.length && n < 0; j++) {
        var st = levelInfo(levels[j]).state;
        if (st !== "empty" && st !== "star") n = j;
      }
      return n >= 0 ? { f: f, n: n } : null;
    }
    levels.forEach(function (lv, i) { if (n < 0 && levelInfo(lv).state === "learning") n = i; });
    f = n >= 0 ? firmIdx(n) : -1;
    return f >= 0 ? { f: f, n: n } : null;
  }
  // Prevod starého postupu (slovo raz prečítané): slová sú „už raz videl“, hotové levely „už to jde“.
  function migrateMemory() {
    if (store.memV === 1) return;
    var d = today(), y = dayKey(new Date(Date.now() - 864e5)), rides = store.rides[store.lang] || {}, far = -1;
    // Levely pred najďalším rozčítaným dieťa už prešlo (rodič ho posunul ďalej).
    L().levels.forEach(function (lv, i) { if (countDone(lv) || (rides[lv.id] || {}).count) far = i; });
    L().levels.forEach(function (lv, i) {
      var n = levelItems(lv).length, g = levelLog(lv.id), st = rides[lv.id];
      if (!n || g.days.length) return;
      if (countDone(lv) === n || i < far) g.days.push([y, 1], [d, 1]);
      else if (st && st.last >= PASS) g.days.push([d, st.last]);
    });
    store.memV = 1; save();
  }

  // ---------- stav obrazovky ----------
  var S = { mod: "read", tries: {}, load: [], say: "", showAns: false, lvMenu: -1, view: "home", level: 0, order: [], done: {}, missed: {}, okCount: 0, newSticker: -1, grewFrom: -1, pos: 0, retry: {}, split: true, revealed: false, busy: false };

  // ---------- vykreslení textu ke čtení ----------
  function cased(s) { return store.caps ? s.toLocaleUpperCase(store.lang) : s; }

  // Hlásky (rodič 29. 12. 2026): v Nastaveniach sa dá zvoliť delenie po hláskach namiesto slabík; CH (v slovenčine aj DZ, DŽ) je jedna hláska.
  function sounds(s) { return s.match(store.lang === "sk" ? /ch|dz|dž|./gi : /ch|./gi) || []; }
  var DASH = '<span class="dash">-</span>';
  function canSplit(item) { return hasSyllables(item) || (!!store.hlasky && sounds(item[0].replace(/[ .!?,-]/g, "")).length > 1); }
  function wordHtml(item, level, split) {
    var hl = !!store.hlasky && split;
    var words = item[0].split(" ");
    var single = words.length === 1 && words[0].indexOf("-") < 0;
    var html = words.map(function (raw, wi) {
      var punct = (raw.match(/[.!?]+$/) || [""])[0];
      var word = punct ? raw.slice(0, -punct.length) : raw;
      var out;
      if (single) {
        // jedna slabika: samohlásky zeleně, souhlásky modře
        out = (hl ? sounds(word) : word.split("")).map(function (ch, ci) {
          var shown = !store.caps && ci === 0 && item[2] && item[2].vlastniJmeno ? ch.charAt(0).toLocaleUpperCase(store.lang) + ch.slice(1) : cased(ch);
          return '<span class="' + (VOWELS.indexOf(ch.charAt(0).toLowerCase()) >= 0 ? "v" : "c") + '">' + esc(shown) + "</span>";
        }).join(hl ? DASH : "");
      } else {
        // víc slabik: slabiky se střídají modrá / zelená
        out = word.split("-").map(function (syl, i) {
          var txt = cased(syl);
          var proper = item[2] && item[2].vlastniJmeno;
          if (!store.caps && i === 0 && (proper || (level.kind === "sentence" && wi === 0))) {
            txt = txt.charAt(0).toLocaleUpperCase(store.lang) + txt.slice(1);
          }
          return '<span class="' + (i % 2 ? "b" : "a") + '">' + (hl ? sounds(txt).map(esc).join(DASH) : esc(txt)) + "</span>";
        }).join(split ? DASH : "");
      }
      return '<span class="w">' + out + esc(punct) + "</span>";
    }).join("");
    return html;
  }
  function plain(item) { return item[0].replace(/-/g, ""); }
  function hasSyllables(item) { return item[0].indexOf("-") >= 0; }
  function sizeN(item, level) {
    if (level.kind === "sentence") return 12;
    var len = store.hlasky && level.kind !== "letter" ? item[0].replace(/-/g, "").length + sounds(item[0].replace(/-/g, "")).length - 1 : item[0].length; // po hláskach je pomlčiek viac
    return Math.max(len, 2) + (level.kind === "letter" ? 3 : 0);
  }

  // ---------- zvuk ----------
  var actx = null, audioStale = false, tapped = false;
  // Pred prvým ťuknutím prehliadač zvuk nepustí; zadržané zvuky by potom zazneli všetky naraz, preto sa vynechajú.
  function audioHeld() { return !tapped && actx.state !== "running"; }
  function tone(freq, start, dur, type, to) {
    var o = actx.createOscillator(), g = actx.createGain();
    o.type = type || "triangle";
    o.frequency.setValueAtTime(freq, actx.currentTime + start);
    if (to) o.frequency.exponentialRampToValueAtTime(to, actx.currentTime + start + dur);
    g.gain.setValueAtTime(0.0001, actx.currentTime + start);
    g.gain.exponentialRampToValueAtTime(0.22, actx.currentTime + start + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + start + dur);
    o.connect(g); g.connect(master);
    o.start(actx.currentTime + start); o.stop(actx.currentTime + start + dur + 0.05);
  }
  function play(notes) {
    if (!store.sound) return;
    try {
      wakeAudio(); if (audioHeld()) return;
      notes.forEach(function (n) { tone(n[0], n[1], n[2], n[3], n[4]); });
    } catch (e) { /* zvuk není k dispozici */ }
  }
  var master = null, noiseBuf = null;
  // iPhone občas zvuk „uspí“ (zamknutie, hovor, iná appka, dlhé ticho) a stav ostane prerušený.
  // Pri každom ťuknutí ho preto zobudíme; keď sa nezobudí, vytvoríme zvuk nanovo, aby netrebalo obnoviť stránku.
  function newAudio() {
    if (window.ZVUK) { actx = window.ZVUK; window.ZVUK = null; tapped = true; setupAudio(actx); return; } // odomknutý ťuknutím na „Začít“ (web/stranky.js)
    try { if (actx && actx.state !== "closed") actx.close(); } catch (e) { /* nic */ }
    // iPhone: zvuk appky hrá aj pri stlmenom zvonení (vypína sa v nastaveniach appky)
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) { /* nic */ }
    actx = new (window.AudioContext || window.webkitAudioContext)();
    setupAudio(actx);
    try { // krátke ticho počas ťuknutia odomkne zvuk na iPhone
      var b = actx.createBufferSource(); b.buffer = actx.createBuffer(1, 1, 22050); b.connect(actx.destination); b.start(0);
    } catch (e) { /* nic */ }
  }
  function wakeAudio() {
    // Nový zvuk sa dá vytvoriť len počas ťuknutia, preto zaseknutý sa vymení až pri ďalšom ťuknutí.
    if (!actx || actx.state === "closed" || audioStale) { audioStale = false; newAudio(); }
    if (actx.state === "running") return;
    var c = actx, p = null;
    try { p = c.resume(); } catch (e) { /* nic */ }
    if (p && p.catch) p.catch(function () { if (actx === c) audioStale = true; });
    setTimeout(function () { if (actx === c && c.state !== "running") audioStale = true; }, 400);
  }
  function unlockAudio() {
    tapped = true;
    if (!store.sound) return;
    try { wakeAudio(); } catch (e) { /* nic */ }
    try { if (canSpeak && speechSynthesis.paused) speechSynthesis.resume(); } catch (e) { /* nic */ }
  }
  document.addEventListener("touchend", unlockAudio, true);
  document.addEventListener("pointerdown", unlockAudio, true);
  function setupAudio(c) { // kompresor drží hlasné zvuky pokope, aby nepraskali
    master = c.createDynamicsCompressor();
    master.threshold.value = -14; master.ratio.value = 8;
    var level = c.createGain(); level.gain.value = 0.7; master.connect(level); level.connect(c.destination);
    noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  // Zvuky vozidiel. Časy sú v sekundách od začiatku, hlasitosť 0 až 1.
  // Malý reproduktor telefónu nehrá hlboké tóny, preto má každý motor aj vyššie zložky a šum.
  function env(start, dur, vol, attack) {
    var g = actx.createGain(), a = actx.currentTime + start;
    g.gain.setValueAtTime(0.0001, a);
    g.gain.linearRampToValueAtTime(vol, a + Math.min(attack || 0.03, dur / 3));
    g.gain.setValueAtTime(vol, a + dur * 0.7);
    g.gain.linearRampToValueAtTime(0.0001, a + dur);
    return g;
  }
  function osc(type, f0, f1, start, dur, out) {
    var o = actx.createOscillator(), a = actx.currentTime + start;
    o.type = type; o.frequency.setValueAtTime(f0, a);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, a + dur);
    o.connect(out); o.start(a); o.stop(a + dur + 0.05);
    return o;
  }
  var VOICES = {
    noise: function (out, start, dur, f0, f1, vol, q) { // fúkanie, para, dunenie
      var b = actx.createBufferSource(), f = actx.createBiquadFilter(), g = env(start, dur, vol), a = actx.currentTime + start;
      b.buffer = noiseBuf; b.loop = true; f.type = "bandpass"; f.Q.value = q || 0.8;
      f.frequency.setValueAtTime(f0, a); f.frequency.exponentialRampToValueAtTime(f1, a + dur);
      b.connect(f); f.connect(g); g.connect(out); b.start(a); b.stop(a + dur + 0.05);
    },
    horn: function (out, start, dur, freqs, vol) { // húkačka: rozladené píly cez filter
      var f = actx.createBiquadFilter(), g = env(start, dur, vol / freqs.length);
      f.type = "lowpass"; f.frequency.value = 2600; f.connect(g); g.connect(out);
      freqs.forEach(function (x) { osc("sawtooth", x, x, start, dur, f); osc("sawtooth", x * 1.007, x * 1.007, start, dur, f); });
    },
    engine: function (out, start, dur, f0, f1, vol, beat) { // motor: bručí a chveje sa
      var f = actx.createBiquadFilter(), g = env(start, dur, vol, 0.2), m = actx.createGain(), depth = actx.createGain();
      f.type = "lowpass"; f.frequency.value = 1100; m.gain.value = 0.65; depth.gain.value = 0.35;
      osc("sine", beat || 18, beat || 18, start, dur, depth); depth.connect(m.gain);
      osc("sawtooth", f0, f1, start, dur, f); osc("square", f0 * 1.5, f1 * 1.5, start, dur, f);
      f.connect(m); m.connect(g); g.connect(out);
    },
    siren: function (out, start, dur, lo, hi, step, vol) { // dvojtónová húkačka
      var f = actx.createBiquadFilter(), g = env(start, dur, vol);
      f.type = "lowpass"; f.frequency.value = 3200; f.connect(g); g.connect(out);
      var o = osc("square", lo, lo, start, dur, f), a = actx.currentTime + start;
      for (var k = 0; k * step < dur; k++) o.frequency.setValueAtTime(k % 2 ? hi : lo, a + k * step);
    },
    wail: function (out, start, dur, lo, hi, step, vol) { // kĺzavá siréna
      var f = actx.createBiquadFilter(), g = env(start, dur, vol);
      f.type = "lowpass"; f.frequency.value = 3200; f.connect(g); g.connect(out);
      var o = osc("sawtooth", lo, lo, start, dur, f), a = actx.currentTime + start;
      for (var k = 1; (k - 1) * step < dur; k++) o.frequency.linearRampToValueAtTime(k % 2 ? hi : lo, a + k * step);
    },
    bell: function (out, start, f, vol) { // zvonec električky
      [1, 2.01, 2.76, 5.4].forEach(function (m, i) {
        var g = actx.createGain(), a = actx.currentTime + start;
        g.gain.setValueAtTime(vol / (i + 1), a); g.gain.exponentialRampToValueAtTime(0.0001, a + 0.6 / (1 + i * 0.4));
        osc("sine", f * m, f * m, start, 0.6, g); g.connect(out);
      });
    },
    cry: function (out, start, dur, pitches, vol, tone, shake) { // hlas zvieraťa: výška ide po bodoch, shake = chvenie v Hz
      var f = actx.createBiquadFilter(), g = env(start, dur, vol, 0.04), a = actx.currentTime + start;
      f.type = "bandpass"; f.Q.value = 1.1; f.frequency.value = tone; f.connect(g); g.connect(out);
      [1, 1.01].forEach(function (m) {
        var o = osc("sawtooth", pitches[0] * m, pitches[0] * m, start, dur, f);
        for (var i = 1; i < pitches.length; i++) o.frequency.linearRampToValueAtTime(pitches[i] * m, a + dur * i / (pitches.length - 1));
        if (shake) { var d = actx.createGain(); d.gain.value = pitches[0] * 0.09; osc("sine", shake, shake, start, dur, d); d.connect(o.frequency); }
      });
    },
    thud: function (out, start, vol) { // úder, tresk
      VOICES.noise(out, start, 0.5, 900, 120, vol, 0.5);
      var g = env(start, 0.4, vol, 0.005); osc("triangle", 190, 45, start, 0.4, g); g.connect(out);
    },
  };
  function hooves(from, dur, vol) { // cval: tri údery a pauza
    var n = [];
    for (var b = from; b < from + dur; b += 0.36) [0, 0.09, 0.18].forEach(function (d, i) {
      n.push(["noise", b + d, 0.07, 1500 - i * 250, 500, vol * (i === 2 ? 1 : 0.7), 2]);
      n.push(["noise", b + d, 0.1, 260, 120, vol * 0.8]);
    });
    return n;
  }
  function neigh(at, vol) { return [["cry", at, 1, [700, 1250, 1050, 780, 480], vol, 1700, 13], ["noise", at + 0.9, 0.35, 900, 300, vol * 0.5]]; }
  function sparkle(at) { return [1047, 1319, 1568, 2093, 2637].map(function (f, i) { return ["bell", at + i * 0.09, f, 0.3]; }); }
  function sfx(list, pan) { // pan 1: zvuk prejde zľava doprava, -1: sprava doľava
    if (!store.sound) return;
    try {
      wakeAudio(); if (audioHeld()) return;
      var out = master;
      if (pan && actx.createStereoPanner) {
        out = actx.createStereoPanner(); out.connect(master);
        out.pan.setValueAtTime(-0.8 * pan, actx.currentTime);
        out.pan.linearRampToValueAtTime(0.8 * pan, actx.currentTime + 2.4);
      }
      list.forEach(function (n) { VOICES[n[0]].apply(null, [out].concat(n.slice(1))); });
    } catch (e) { /* zvuk není k dispozici */ }
  }
  // Bežné „OK“: krátka melódia, zakaždým trochu iná, aby neomrzela.
  var CHIMES = [
    [[784, 0, 0.18], [1175, 0.1, 0.3]],
    [[659, 0, 0.14], [880, 0.08, 0.14], [1319, 0.16, 0.3]],
    [[880, 0, 0.16], [1109, 0.09, 0.16], [1319, 0.18, 0.3]],
    [[1047, 0, 0.12], [784, 0.08, 0.12], [1568, 0.16, 0.32]],
  ];
  var lastChime = -1;
  function chime() {
    var i;
    do { i = (Math.random() * CHIMES.length) | 0; } while (i === lastChime && CHIMES.length > 1);
    lastChime = i; play(CHIMES[i]);
  }
  function fanfare() { play([[523, 0, 0.2], [659, 0.15, 0.2], [784, 0.3, 0.2], [1047, 0.45, 0.6], [784, 0.45, 0.6]]); }
  var canSpeak = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
  function speak(text) {
    try {
      var u = new SpeechSynthesisUtterance(text);
      u.lang = L().speech; u.rate = 0.75;
      speechSynthesis.cancel(); if (speechSynthesis.paused) speechSynthesis.resume(); speechSynthesis.speak(u);
    } catch (e) { /* nic */ }
  }

  // ---------- prskavky ----------
  var fx = document.getElementById("fx"), ctx = fx.getContext("2d"), sparks = [], sprites = [], raf = 0;
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function fitFx() {
    var d = Math.min(window.devicePixelRatio || 1, 2);
    fx.width = innerWidth * d; fx.height = innerHeight * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  addEventListener("resize", fitFx); fitFx();
  function burst(x, y, n, power) {
    if (calm) n = Math.round(n / 4);
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, sp = (0.35 + Math.random()) * power;
      sparks.push({
        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - power * 0.25,
        life: 1, fade: 0.012 + Math.random() * 0.02,
        c: world().sparks[(Math.random() * world().sparks.length) | 0], w: 2 + Math.random() * 3,
      });
    }
    if (!raf) raf = requestAnimationFrame(tick);
  }
  var lastTs = 0, owed = 0, STEP = 1000 / 60, lastTick = 0;
  function tick(ts) {
    lastTick = Date.now();
    try {
      owed = lastTs ? Math.min(owed + ts - lastTs, STEP * 4) : STEP;
      lastTs = ts;
      while (owed > STEP * 0.9) { owed -= STEP; moveFx(); }
      drawFx();
    } catch (e) { wipeFx(); } // chyba v jednom efekte nesmie nechať na obrazovke zamrznutý obrázok
    raf = sparks.length || sprites.length || flash > 0 ? requestAnimationFrame(tick) : 0;
    if (!raf) { lastTs = 0; owed = 0; ctx.clearRect(0, 0, innerWidth, innerHeight); }
  }
  // Všetko zmaže a vráti plátno do pôvodného stavu (aj keď efekt nechal rozbitý stav kreslenia).
  function wipeFx() { sprites = []; sparks = []; tint = null; flash = 0; fitFx(); }
  // Strážca: iPhone niekedy prestane volať snímky (napr. po prepnutí appky alebo pri preťažení).
  // Keď sa animácia vyše sekundy nepohla, rozbehne ju znova; po oslave počas čítania nič neostane visieť.
  setInterval(function () {
    if (raf && Date.now() - lastTick > 1000) { cancelAnimationFrame(raf); raf = 0; lastTs = 0; raf = requestAnimationFrame(tick); }
  }, 1000);
  document.addEventListener("visibilitychange", function () { if (document.hidden) { if (raf) cancelAnimationFrame(raf); raf = 0; wipeFx(); } });
  function moveFx() {
    tint = null;
    sparks = sparks.filter(function (p) { return p.life > 0; });
    sparks.forEach(function (p) {
      p.vy += 0.16; p.vx *= 0.985; p.vy *= 0.985;
      p.x += p.vx; p.y += p.vy; p.life -= p.fade;
    });
    sprites = sprites.filter(function (p) { return p.life > 0 && p.t < 420; }); // nič nežije dlhšie než 7 s
    sprites.forEach(function (p) {
      p.t++;
      if (p.step) p.step(p);
      p.x += p.vx; p.y += p.vy; p.vy += p.g || 0;
      p.life -= p.fade || 0;
    });
    if (flash > 0) flash = Math.max(0, flash - 0.05);
  }
  function drawFx() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    if (tint) { ctx.globalAlpha = 0.22; ctx.fillStyle = tint; ctx.fillRect(0, 0, innerWidth, innerHeight); }
    ctx.lineCap = "round";
    sparks.forEach(function (p) {
      if (p.life <= 0) return;
      ctx.globalAlpha = p.life;
      ctx.strokeStyle = p.c; ctx.lineWidth = p.w;
      ctx.beginPath(); ctx.moveTo(p.x - p.vx * 2, p.y - p.vy * 2); ctx.lineTo(p.x, p.y); ctx.stroke();
    });
    sprites.forEach(function (p) {
      if (p.life <= 0) return;
      ctx.globalAlpha = Math.min(p.life, 1);
      ctx.save(); ctx.translate(p.x, p.y); if (p.rot) ctx.rotate(p.rot); if (p.flip) ctx.scale(-1, 1);
      if (p.draw) p.draw(ctx, p); else glyph(p.e, p.size, 0, 0);
      ctx.restore();
    });
    if (flash > 0) { ctx.globalAlpha = flash; ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, innerWidth, innerHeight); }
    ctx.globalAlpha = 1;
  }
  function glyph(e, size, x, y) {
    ctx.font = size + "px system-ui, 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#17233f";
    ctx.fillText(e, x, y);
  }
  function clearFx() { sprites = []; sparks = []; tint = null; flash = 0; fitFx(); } // zmaže aj plátno, nielen zoznam
  function sprite(o) { o.t = 0; o.life = o.life || 1; sprites.push(o); if (!raf) raf = requestAnimationFrame(tick); }

  // Väčšia oslava po každých `store.wow` správnych položkách. Najprv krátke napätie
  // (prečítané slovo sa roztrasie, bubnuje sa a vystrelí), potom veľké predstavenie, zakaždým iné. Skončí pred ďalším slovom.
  var W = function () { return innerWidth; }, H = function () { return innerHeight; };
  // Mierka vozidiel: na ležato ju určuje výška, na stojato šírka; má vyplniť veľkú časť obrazovky.
  var U = function () { return Math.min(innerWidth * 1.55, innerHeight * 1.7); }; // rodič 20. 12. 2026: oslavy ešte väčšie
  var flash = 0, lastFlash = 0, tint = null;
  function blink(v) { // záblesk najviac dvakrát za sekundu, rýchle blikanie deťom neprospieva
    var now = Date.now();
    if (now - lastFlash < 500) return;
    lastFlash = now; flash = v;
  }
  // Otras obrazovky: druh určí len to, či je krátky alebo dlhý; konkrétny pohyb je zakaždým iný.
  var MOVES = { shake: ["shake", "knock", "tilt", "punch"], rumble: ["rumble", "pulse", "sway", "bounce"] };
  var moveBag = { shake: [], rumble: [] }, moveTimer = 0;
  function shake(kind, ms) {
    var a = document.getElementById("app"), all = MOVES.shake.concat(MOVES.rumble);
    if (!moveBag[kind].length) moveBag[kind] = shuffle(MOVES[kind].slice());
    var move = moveBag[kind].pop();
    a.classList.remove.apply(a.classList, all); void a.offsetWidth; a.classList.add(move);
    clearTimeout(moveTimer);
    moveTimer = setTimeout(function () { a.classList.remove(move); }, kind === "shake" ? Math.max(ms, 480) : ms);
  }
  function boom(x, y, n, power) { burst(x, y, n, power); blink(0.5); sfx([["thud", 0, 0.8]]); }
  // Prejazd vozidla sprava doľava so zastávkou v strede: príde, v čase stojí niečo urobí, odíde.
  function visit(p, y, sz, stopFrom, stopTo, end) {
    var t = p.t, e, x0 = W() + sz, xm = W() * 0.5, x1 = -sz;
    if (t < stopFrom) { e = t / stopFrom; p.x = x0 + (xm - x0) * (1 - Math.pow(1 - e, 2)); }
    else if (t < stopTo) p.x = xm;
    else { e = (t - stopTo) / (end - stopTo); p.x = xm + (x1 - xm) * e * e; }
    p.y = y + (t < stopFrom || t > stopTo ? Math.sin(t / 2) * 3 : 0);
    if (t > end) p.life = 0;
  }
  function smoke(x, y, size, vx, vy) { sprite({ e: "💨", size: size, x: x, y: y, vx: vx, vy: vy, fade: 0.03, step: function (q) { q.size *= 1.03; } }); }
  // Popelářske auto (emoji preň nie je): oranžové, s majákom, vzadu vyklápa popolnicu.
  function drawGarbage(c, p) {
    var s = p.size, k = p.lift || 0;
    function box(col, x, y, w, h) { c.fillStyle = col; c.fillRect(x * s, y * s, w * s, h * s); }
    function poly(col, pts) { c.fillStyle = col; c.beginPath(); pts.forEach(function (q, i) { c[i ? "lineTo" : "moveTo"](q[0] * s, q[1] * s); }); c.closePath(); c.fill(); }
    box("#3a4256", -0.48, 0.17, 0.94, 0.06);
    poly("#f07d1a", [[-0.2, -0.3], [0.3, -0.3], [0.36, -0.2], [0.36, 0.18], [-0.2, 0.18]]);
    box("#ffffff", -0.2, 0.06, 0.56, 0.035);
    poly("#c95f0c", [[0.32, -0.27], [0.47, -0.1], [0.47, 0.18], [0.32, 0.18]]);
    poly("#f59a3c", [[-0.22, -0.2], [-0.42, -0.2], [-0.49, 0], [-0.49, 0.18], [-0.22, 0.18]]);
    poly("#bfe3ff", [[-0.27, -0.15], [-0.4, -0.15], [-0.45, 0], [-0.27, 0]]);
    box("#fff3b0", -0.49, 0.07, 0.03, 0.05);
    c.fillStyle = Math.floor(p.t / 15) % 2 ? "#ffe25a" : "#e08a00"; c.beginPath(); c.arc(-0.32 * s, -0.21 * s, 0.035 * s, Math.PI, 0); c.fill();
    glyph("♻️", s * 0.2, 0.07 * s, -0.12 * s);
    [-0.34, 0.1, 0.3].forEach(function (x) {
      c.fillStyle = "#1d2333"; c.beginPath(); c.arc(x * s, 0.24 * s, 0.085 * s, 0, 7); c.fill();
      c.fillStyle = "#aab3c5"; c.beginPath(); c.arc(x * s, 0.24 * s, 0.035 * s, 0, 7); c.fill();
    });
    if (p.bin) { // popolnica sa zdvihne a preklopí do auta
      c.save(); c.translate((0.56 - k * 0.04) * s, (0.2 - k * 0.36) * s); c.rotate(-2.1 * k);
      poly("#2f6b3c", [[-0.07, -0.2], [0.09, -0.2], [0.07, 0.1], [-0.05, 0.1]]);
      c.save(); c.translate(0.1 * s, -0.2 * s); c.rotate(1.6 * k); box("#235230", -0.19, -0.035, 0.2, 0.035); c.restore();
      c.restore();
    }
  }
  function drawCoin(c, p) { // emoji mince je na Apple tmavá, preto vlastná zlatá; pri páde sa pretáča
    var r = p.size * 0.5, w = r * Math.max(0.2, Math.abs(Math.cos(p.t / 6 + p.x)));
    c.fillStyle = "#d9941a"; c.beginPath(); c.ellipse(0, 0, w, r, 0, 0, 7); c.fill();
    c.fillStyle = "#ffd34d"; c.beginPath(); c.ellipse(0, 0, w * 0.8, r * 0.8, 0, 0, 7); c.fill();
  }
  // Kočiar (emoji preň nie je): zlatý, s oknom, závesmi a veľkými kolesami.
  function drawCarriage(c, p) {
    var s = p.size;
    c.strokeStyle = "#8a5a12"; c.lineWidth = s * 0.03; c.beginPath(); c.moveTo(-0.6 * s, 0.2 * s); c.lineTo(0.3 * s, 0.2 * s); c.stroke();
    c.fillStyle = "#f4b92f"; c.beginPath(); c.ellipse(0, 0, 0.36 * s, 0.3 * s, 0, 0, 7); c.fill();
    c.fillStyle = "#d9941a"; c.beginPath(); c.ellipse(0, 0.1 * s, 0.35 * s, 0.2 * s, 0, 0, Math.PI); c.fill();
    c.fillStyle = "#fff6d8"; c.beginPath(); c.ellipse(0, -0.04 * s, 0.17 * s, 0.17 * s, 0, 0, 7); c.fill();
    glyph("👸", s * 0.26, 0, -0.02 * s);
    glyph("👑", s * 0.2, 0, -0.36 * s);
    [-0.25, 0.25].forEach(function (x) {
      c.save(); c.translate(x * s, 0.3 * s); c.rotate(-p.t / 8); c.strokeStyle = "#8a5a12"; c.lineWidth = s * 0.025;
      c.beginPath(); c.arc(0, 0, 0.14 * s, 0, 7); c.stroke();
      for (var k = 0; k < 4; k++) { c.rotate(Math.PI / 4); c.beginPath(); c.moveTo(-0.14 * s, 0); c.lineTo(0.14 * s, 0); c.stroke(); }
      c.restore();
    });
  }
  var EFFECTS = {
    raketa: function () { // obrovská raketa preletí šikmo cez celú obrazovku a vybuchne
      var u = U(), x0 = -u * 0.3, y0 = H() + u * 0.3, x1 = W() + u * 0.3, y1 = -u * 0.3, N = 80;
      var rot = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 4;
      sprite({ e: "🚀", size: u * 0.5, x: x0, y: y0, vx: (x1 - x0) / N, vy: (y1 - y0) / N, rot: rot, fade: 0,
        step: function (p) {
          var bx = p.x - p.vx * 3, by = p.y - p.vy * 3;
          for (var i = 0; i < 6; i++) sparks.push({ x: bx, y: by, vx: -p.vx * 0.3 + (Math.random() - 0.5) * 5, vy: -p.vy * 0.3 + (Math.random() - 0.5) * 5,
            life: 1, fade: 0.03, c: world().sparks[(Math.random() * 3) | 0], w: 8 + Math.random() * 8 });
          if (p.t === 50) boom(W() * 0.7, H() * 0.3, 220, 15);
          if (p.t === 62) boom(W() * 0.35, H() * 0.22, 160, 13);
          if (p.t > N + 10) p.life = 0;
        } });
      shake("rumble", 1400);
      sfx([["noise", 0, 1.7, 350, 2600, 0.7], ["engine", 0, 1.6, 90, 460, 0.4, 30]], 1);
    },
    vlak: function () { // veľký vlak prejde cez obrazovku, zem sa trasie
      var u = U(), sz = u * 0.34, y = H() * 0.62, cars = ["🚂", "🚃", "🚃", "🚃"], v = (W() + sz * 5) / 120;
      cars.forEach(function (e, i) {
        sprite({ e: e, size: sz, x: -sz * 0.6 - i * sz * 0.98, y: y, vx: v, vy: 0, flip: true, fade: 0,
          step: function (p) {
            if (i === 0 && p.t % 5 === 0) sprite({ e: "💨", size: sz * 0.45, x: p.x - sz * 0.1, y: p.y - sz * 0.55, vx: -2, vy: -2.5, fade: 0.025, step: function (q) { q.size *= 1.02; } });
            p.y = y + Math.sin(p.t / 1.6 + i) * 3;
            if (p.x > W() + sz) p.life = 0;
          } });
      });
      shake("rumble", 2000);
      var n = [["horn", 0, 0.4, [622, 740, 932], 0.5], ["noise", 0, 0.4, 2600, 2400, 0.15], ["horn", 0.5, 0.8, [622, 740, 932], 0.55], ["noise", 0.5, 0.8, 2600, 2400, 0.2]];
      for (var k = 0; k < 13; k++) n.push(["noise", 0.1 + k * 0.17, 0.12, 700, 260, k % 2 ? 0.45 : 0.7]);
      sfx(n, 1);
    },
    kamion: function () { // obrovský kamión prefrčí sprava doľava a dvakrát zatrúbi
      var u = U(), sz = u * 0.55, y = H() * 0.62, v = -(W() + sz * 2) / 110;
      sprite({ e: "🚛", size: sz, x: W() + sz * 0.7, y: y, vx: v, vy: 0, fade: 0,
        step: function (p) {
          p.y = y + Math.sin(p.t / 1.8) * 4;
          if (p.t % 4 === 0) sprite({ e: "💨", size: sz * 0.3, x: p.x + sz * 0.45, y: p.y + sz * 0.3, vx: 3, vy: -1, fade: 0.03, step: function (q) { q.size *= 1.03; } });
          if (p.t === 28) shake("shake", 350);
          if (p.t === 60) shake("rumble", 800);
          if (p.x < -sz) p.life = 0;
        } });
      sfx([["engine", 0, 2.3, 85, 120, 0.5, 14], ["noise", 0, 2.3, 260, 420, 0.3], ["horn", 0.45, 0.28, [233, 294, 370], 0.6], ["horn", 0.85, 0.8, [233, 294, 370], 0.7]], -1);
    },
    dort: function () { // obrovská torta vyskočí zdola a z rohov vystrelia konfety
      var u = U(), cy = H() * 0.5, sz = u * 0.6;
      sprite({ e: "🎂", size: sz, x: W() / 2, y: H() + sz, vx: 0, vy: 0, fade: 0,
        step: function (p) {
          var k = Math.min(p.t / 22, 1); // vyskočí a pruží
          p.y = cy + (H() * 0.5 + sz) * (1 - k) - Math.sin(Math.min(p.t / 40, 1) * Math.PI * 3) * 30 * (p.t > 22 ? 1 : 0) * Math.max(0, 1 - (p.t - 22) / 40);
          p.rot = Math.sin(p.t / 6) * 0.06;
          if (p.t === 22) {
            blink(0.4); shake("shake", 400); sfx([["thud", 0, 0.5]]);
            [[0, H()], [W(), H()]].forEach(function (c, s) {
              for (var i = 0; i < 160; i++) {
                var a = -Math.PI / 2 + (s ? -1 : 1) * (0.25 + Math.random() * 0.55), sp = 10 + Math.random() * 12;
                sparks.push({ x: c[0], y: c[1], vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, fade: 0.009 + Math.random() * 0.01,
                  c: world().sparks[(Math.random() * world().sparks.length) | 0], w: 4 + Math.random() * 5 });
              }
              sprite({ e: "🎉", size: u * 0.22, x: c[0] + (s ? -u * 0.12 : u * 0.12), y: c[1] - u * 0.12, vx: 0, vy: 0, flip: !!s, fade: 0.015 });
            });
          }
          if (p.t > 120) p.life -= 0.06;
        } });
      play([[300, 0.3, 0.35, "sawtooth", 700], [523, 0.4, 0.15], [659, 0.52, 0.15], [784, 0.64, 0.15], [1047, 0.76, 0.5]]);
    },
    ohnostroj: function () { // veľký ohňostroj na celú oblohu
      [0, 280, 560, 840, 1150].forEach(function (d, i) {
        setTimeout(function () {
          var x = W() * (0.18 + Math.random() * 0.64), y = H() * (0.15 + Math.random() * 0.3);
          boom(x, y, i === 4 ? 320 : 160, i === 4 ? 17 : 13);
          if (i === 0) shake("rumble", 900);
          if (i === 4) shake("shake", 450);
        }, d);
      });
    },
    balony: function () { // nebo plné veľkých balónov, niektoré prasknú
      var u = U();
      for (var i = 0; i < 16; i++) {
        (function (i) {
          var x0 = W() * (0.04 + (i % 8) * 0.13) + (Math.random() - 0.5) * 30, pop = i % 4 === 1, popY = H() * (0.25 + Math.random() * 0.3);
          sprite({ e: "🎈", size: u * (0.17 + Math.random() * 0.08), x: x0, y: H() + u * 0.2 + (i >> 3) * u * 0.25, vx: 0, vy: -(H() + u) / (95 + Math.random() * 20), fade: 0,
            step: function (p) {
              p.x = x0 + Math.sin(p.t / 14 + i) * 18;
              if (pop && p.y < popY) { p.life = 0; burst(p.x, p.y, 60, 9); play([[1400, 0, 0.05, "square", 200]]); }
              if (p.y < -u * 0.3) p.life = 0;
            } });
        })(i);
      }
      shake("rumble", 1200);
      play([[523, 0, 0.12], [659, 0.1, 0.12], [784, 0.2, 0.12], [1047, 0.3, 0.3], [1319, 0.45, 0.4]]);
    },
    // --- ďalšie dopravné prostriedky (želanie rodiča po prvom behu) ---
    lietadlo: function () { // veľké lietadlo preletí oblohou a nechá za sebou bielu čiaru
      var u = U(), sz = u * 0.45, y0 = H() * 0.32, N = 120;
      sprite({ e: "✈️", size: sz, x: -sz, y: y0 + sz * 0.3, vx: (W() + sz * 2) / N, vy: -sz * 0.6 / N, rot: Math.PI / 4 - 0.25, fade: 0,
        step: function (p) {
          for (var i = 0; i < 3; i++) sparks.push({ x: p.x - sz * 0.35, y: p.y + sz * 0.12 + (Math.random() - 0.5) * 6, vx: -0.5, vy: 0, life: 1, fade: 0.025, c: "#ffffff", w: 10 });
          if (p.x > W() + sz) p.life = 0;
        } });
      shake("rumble", 1700);
      sfx([["noise", 0, 2.2, 500, 1500, 0.8], ["engine", 0, 2.2, 190, 130, 0.35, 40], ["noise", 0.4, 1.4, 2600, 900, 0.25]], 1);
    },
    stihacka: function () { // tri stíhačky prefrčia, potom tresk zvukovej bariéry
      var u = U(), sz = u * 0.26, N = 55;
      [[0, 0], [-1, 1], [-1, -1]].forEach(function (o, i) {
        var y = H() * 0.35 + o[1] * sz * 0.7;
        sprite({ e: "✈️", size: sz, x: -sz * 1.2 + o[0] * sz * 1.1, y: y, vx: (W() + sz * 3) / N, vy: 0, rot: Math.PI / 4, fade: 0,
          step: function (p) {
            for (var k = 0; k < 3; k++) sparks.push({ x: p.x - sz * 0.45, y: p.y + (Math.random() - 0.5) * 8, vx: -3 - Math.random() * 3, vy: (Math.random() - 0.5), life: 0.9, fade: 0.05, c: k ? "#ffbe2e" : "#ee5a43", w: 6 + Math.random() * 5 });
            if (i === 0 && p.t === 40) { boom(W() * 0.6, H() * 0.35, 160, 13); shake("shake", 450); }
            if (p.x > W() + sz * 2) p.life = 0;
          } });
      });
      sfx([["noise", 0, 0.8, 3200, 700, 0.9], ["engine", 0, 0.8, 520, 180, 0.3, 45]], 1);
    },
    titanic: function () { // obrovská loď sa pomaly preplaví po vlnách a zatrúbi
      var u = U(), sz = u * 0.62, y = H() * 0.66, N = 128;
      for (var w = 0; w < 7; w++) (function (w) {
        sprite({ e: "🌊", size: u * 0.2, x: W() * (w / 6), y: y + sz * 0.32, vx: 0, vy: 0, fade: 0,
          step: function (p) { p.y = y + sz * 0.32 + Math.sin(p.t / 8 + w) * 6; if (p.t > N) p.life -= 0.08; } });
      })(w);
      sprite({ e: "🚢", size: sz, x: W() + sz * 0.6, y: y, vx: -(W() + sz * 1.2) / N, vy: 0, fade: 0,
        step: function (p) {
          p.y = y + Math.sin(p.t / 12) * 6; p.rot = Math.sin(p.t / 12) * 0.03;
          if (p.t % 7 === 0) sprite({ e: "💨", size: sz * 0.25, x: p.x + sz * 0.05, y: p.y - sz * 0.45, vx: 1.5, vy: -2, fade: 0.025, step: function (q) { q.size *= 1.02; } });
          if (p.x < -sz * 0.6) p.life = 0;
        } });
      sfx([["horn", 0.1, 0.95, [110, 165, 220], 0.8], ["horn", 1.2, 1.1, [110, 165, 220], 0.8], ["noise", 0, 2.4, 500, 800, 0.25]], -1);
      shake("rumble", 900);
    },
    autobus: function () { // autobus prijde na zastávku, cinkne dverami a odíde
      var u = U(), sz = u * 0.5, y = H() * 0.64, x0 = W() + sz, xm = W() * 0.5, x1 = -sz;
      sprite({ e: "🚏", size: u * 0.28, x: W() * 0.5 - sz * 0.62, y: y - sz * 0.05, vx: 0, vy: 0, fade: 0, step: function (p) { if (p.t > 140) p.life -= 0.08; } });
      sprite({ e: "🚌", size: sz, x: x0, y: y, vx: 0, vy: 0, fade: 0,
        step: function (p) {
          var t = p.t, e;
          if (t < 45) { e = t / 45; p.x = x0 + (xm - x0) * (1 - Math.pow(1 - e, 2)); }
          else if (t < 90) { p.x = xm; if (t === 50) play([[1319, 0, 0.12], [1047, 0.14, 0.2]]); }
          else { e = (t - 90) / 50; p.x = xm + (x1 - xm) * e * e; }
          p.y = y + (t < 45 || t > 90 ? Math.sin(t / 2) * 2 : 0);
          if (t > 140) p.life = 0;
        } });
      shake("rumble", 700);
      sfx([["engine", 0, 0.75, 130, 70, 0.5, 14], ["noise", 0.7, 0.25, 3000, 1800, 0.35], ["engine", 1.5, 0.9, 75, 150, 0.5, 14]], -1);
    },
    trolejbus: function () { // trolejbus prefrčí a z tyčí na streche lietajú iskry
      var u = U(), sz = u * 0.5, y = H() * 0.62;
      sprite({ e: "🚎", size: sz, x: W() + sz * 0.7, y: y, vx: -(W() + sz * 1.4) / 115, vy: 0, fade: 0,
        step: function (p) {
          if (p.t % 2 === 0) for (var k = 0; k < 5; k++) sparks.push({ x: p.x + sz * 0.1, y: p.y - sz * 0.5, vx: (Math.random() - 0.3) * 6, vy: -Math.random() * 5, life: 1, fade: 0.04, c: Math.random() < 0.5 ? "#7fd6ff" : "#ffffff", w: 3 });
          if (p.t % 25 === 0) { blink(0.18); sfx([["noise", 0, 0.09, 4500, 2500, 0.6]]); }
          p.y = y + Math.sin(p.t / 2) * 2;
          if (p.x < -sz) p.life = 0;
        } });
      shake("rumble", 1300);
      sfx([["engine", 0, 2, 260, 520, 0.25, 50], ["noise", 0, 2, 500, 700, 0.3], ["horn", 0.4, 0.3, [349, 440], 0.45]], -1);
    },
    tramvaj: function () { // tramvaj s dvoma vozňami prejde a zvoní „cink cink“
      var u = U(), sz = u * 0.36, y = H() * 0.63, v = (W() + sz * 3) / 125;
      [0, 1, 2].forEach(function (i) {
        sprite({ e: "🚋", size: sz, x: W() + sz * 0.6 + i * sz * 0.95, y: y, vx: -v, vy: 0, fade: 0,
          step: function (p) { p.y = y + Math.sin(p.t / 2 + i) * 1.5; if (p.x < -sz) p.life = 0; } });
      });
      var b = [["noise", 0, 2.2, 350, 500, 0.45], ["engine", 0, 2.2, 150, 240, 0.25, 22]];
      [0.1, 0.28, 0.46, 1.3, 1.48].forEach(function (x) { b.push(["bell", x, 1480, 0.4]); });
      sfx(b, -1);
      shake("rumble", 1600);
    },
    metro: function () { // metro vyletí z tunela: najprv znak M, potom rýchly vlak a fúkne vietor
      var u = U(), sz = u * 0.34, y = H() * 0.62, v = (W() + sz * 6) / 70;
      sprite({ e: "🚇", size: u * 0.3, x: W() / 2, y: H() * 0.3, vx: 0, vy: 0, fade: 0,
        step: function (p) { p.size = u * (0.3 + Math.min(p.t / 20, 1) * 0.08); if (p.t > 110) p.life -= 0.06; } });
      ["🚄", "🚃", "🚃", "🚃", "🚃"].forEach(function (e, i) {
        sprite({ e: e, size: sz, x: -sz * 0.6 - i * sz * 0.92 - v * 30, y: y, vx: v, vy: 0, flip: true, fade: 0,
          step: function (p) {
            if (i === 4 && p.x > 0 && p.x < W() && p.t % 2 === 0) sparks.push({ x: p.x - sz * 0.5, y: p.y + (Math.random() - 0.5) * sz * 0.6, vx: -8, vy: 0, life: 0.7, fade: 0.05, c: "#ffffff", w: 3 });
            if (p.x > W() + sz * 6) p.life = 0;
          } });
      });
      setTimeout(function () { shake("rumble", 1000); sfx([["noise", 0, 1.3, 2200, 350, 0.9], ["engine", 0, 1.2, 320, 160, 0.35, 35]], 1); }, 450);
      play([[659, 0, 0.18], [523, 0.2, 0.3]]); // „pozor, dveře se zavírají“ ding-dong
    },
    iveco: function () { // dodávka Iveco zastaví, zatrúbi a vyhodí balíky
      var u = U(), sz = u * 0.5, y = H() * 0.64, x0 = W() + sz, xm = W() * 0.55, x1 = -sz;
      sprite({ e: "🚐", size: sz, x: x0, y: y, vx: 0, vy: 0, fade: 0,
        step: function (p) {
          var t = p.t, e;
          if (t < 40) { e = t / 40; p.x = x0 + (xm - x0) * (1 - Math.pow(1 - e, 2)); }
          else if (t < 85) {
            p.x = xm;
            if (t === 42) { sfx([["horn", 0, 0.18, [392, 494], 0.55], ["horn", 0.26, 0.4, [392, 494], 0.6]]); shake("shake", 300); }
            if (t === 50) for (var k = 0; k < 6; k++) sprite({ e: "📦", size: u * (0.1 + Math.random() * 0.06), x: p.x + sz * 0.2, y: p.y - sz * 0.1,
              vx: 2 + Math.random() * 7, vy: -9 - Math.random() * 6, g: 0.5, rot: 0, fade: 0.012, step: function (q) { q.rot += 0.12; if (q.y > H() * 0.75) { q.y = H() * 0.75; q.vy *= -0.45; q.vx *= 0.7; } } });
          }
          else { e = (t - 85) / 50; p.x = xm + (x1 - xm) * e * e; }
          p.y = y + (t < 40 || t > 85 ? Math.sin(t / 2) * 2 : 0);
          if (t > 135) p.life = 0;
        } });
      sfx([["engine", 0, 0.7, 140, 80, 0.5, 16], ["engine", 1.4, 0.9, 80, 170, 0.5, 16]], -1);
    },
    // --- ďalšie vozidlá (želanie rodiča po druhom čítaní) ---
    vrtulnik: function () { // vrtuľník priletí, chvíľu visí v strede, rozfúka všetko okolo a odletí
      var u = U(), sz = u * 0.5, y = H() * 0.42;
      sprite({ e: "🚁", size: sz, x: W() + sz, y: y, vx: 0, vy: 0, fade: 0,
        step: function (p) {
          visit(p, y, sz, 45, 95, 145);
          p.y = y + Math.sin(p.t / 7) * sz * 0.06 - (p.t > 95 ? Math.pow((p.t - 95) / 50, 2) * H() * 0.4 : 0);
          p.rot = p.t < 45 ? -0.14 * (1 - p.t / 45) : p.t < 95 ? Math.sin(p.t / 6) * 0.05 : -0.2;
          for (var k = 0; k < 4; k++) { // vietor od vrtule
            var side = Math.random() < 0.5 ? -1 : 1;
            sparks.push({ x: p.x + side * sz * 0.2, y: p.y + sz * 0.5, vx: side * (6 + Math.random() * 10), vy: -Math.random() * 2, life: 0.8, fade: 0.04, c: Math.random() < 0.5 ? "#ffffff" : "#9cc3f0", w: 3 + Math.random() * 4 });
          }
        } });
      shake("rumble", 2000);
      var n = [["engine", 0, 2.4, 170, 190, 0.3, 13]];
      for (var k = 0; k < 30; k++) n.push(["noise", k * 0.08, 0.07, 900, 350, k < 5 || k > 25 ? 0.4 : 0.85]);
      sfx(n, -1);
    },
    konvoj: function () { // tri obrovské nákladiaky za sebou, každý zatrúbi inak
      var u = U(), sz = u * 0.5, y = H() * 0.6, v = -(W() + sz * 4) / 135;
      ["🚛", "🚚", "🚛"].forEach(function (e, i) {
        sprite({ e: e, size: sz, x: W() + sz * (0.6 + i * 1.08), y: y, vx: v, vy: 0, fade: 0,
          step: function (p) { p.y = y + Math.sin(p.t / 1.8 + i * 2) * 4; if (p.t % 8 === i) smoke(p.x + sz * 0.5, p.y + sz * 0.3, sz * 0.22, 3, -1); if (p.x < -sz) p.life = 0; } });
      });
      shake("rumble", 2200);
      sfx([["engine", 0, 2.5, 80, 105, 0.55, 12], ["noise", 0, 2.5, 220, 380, 0.4], ["horn", 0.3, 0.5, [185, 233, 294], 0.6], ["horn", 1, 0.45, [277, 349], 0.55], ["horn", 1.65, 0.7, [147, 185, 220], 0.7]], -1);
    },
    popelari: function () { // popeláři: zastavia, vyklopia popolnicu a idú ďalej
      var u = U(), sz = u * 0.62, y = H() * 0.56;
      sprite({ size: sz, x: W() + sz, y: y, vx: 0, vy: 0, fade: 0, bin: true, draw: drawGarbage,
        step: function (p) {
          visit(p, y, sz, 35, 100, 148);
          var t = p.t;
          p.lift = t < 42 ? 0 : t < 62 ? (t - 42) / 20 : t < 78 ? 1 + Math.sin(t) * 0.04 : t < 95 ? 1 - (t - 78) / 17 : 0;
          if (t === 64) { shake("shake", 400); sfx([["thud", 0, 0.7], ["thud", 0.18, 0.5]]); }
          if (t >= 62 && t < 76 && t % 3 === 0) sprite({ e: ["📦", "🍌", "🥫", "📰", "🍎"][(t / 3 | 0) % 5], size: sz * 0.13, x: p.x + sz * 0.5, y: p.y - sz * 0.3, vx: -1 - Math.random() * 4, vy: -5 - Math.random() * 5, g: 0.5, fade: 0.02, step: function (q) { q.rot = (q.rot || 0) + 0.15; } });
        } });
      shake("rumble", 600);
      sfx([["engine", 0, 0.7, 120, 75, 0.5, 13], ["engine", 0.7, 0.9, 210, 300, 0.3, 24], ["noise", 0.65, 0.3, 2800, 1500, 0.4], ["engine", 1.6, 0.9, 75, 140, 0.55, 13]], -1);
    },
    sanitka: function () { // sanitka s majákom prefrčí
      var u = U(), sz = u * 0.56, y = H() * 0.6;
      sprite({ e: "🚑", size: sz, x: W() + sz * 0.7, y: y, vx: -(W() + sz * 1.6) / 125, vy: 0, fade: 0,
        step: function (p) {
          p.y = y + Math.sin(p.t / 2) * 3;
          tint = Math.floor(p.t / 20) % 2 ? "#2f62d0" : null;
          if (p.x < -sz) p.life = 0;
        } });
      shake("rumble", 1500);
      sfx([["siren", 0, 2.2, 660, 880, 0.3, 0.3], ["engine", 0, 2.2, 150, 190, 0.3, 20], ["noise", 0.3, 1.6, 500, 800, 0.25]], -1);
    },
    policie: function () { // dve policajné autá v naháňačke, svetlo sa strieda modrá a červená
      var u = U(), sz = u * 0.46, y = H() * 0.6, v = -(W() + sz * 2.8) / 105;
      [0, 1].forEach(function (i) {
        sprite({ e: i ? "🚓" : "🚔", size: sz, x: W() + sz * (0.6 + i * 1.15), y: y, vx: v, vy: 0, fade: 0,
          step: function (p) {
            p.y = y + Math.sin(p.t / 1.7 + i) * 4;
            if (i) tint = Math.floor(p.t / 20) % 2 ? "#2f62d0" : "#ee5a43";
            if (p.t % 6 === 0) smoke(p.x + sz * 0.5, p.y + sz * 0.3, sz * 0.2, 4, -0.5);
            if (p.x < -sz) p.life = 0;
          } });
      });
      shake("rumble", 1700);
      sfx([["wail", 0, 2, 600, 1250, 0.32, 0.35], ["engine", 0, 2, 190, 260, 0.35, 26], ["noise", 1.1, 0.5, 2600, 1900, 0.35, 4]], -1);
    },
    hasici: function () { // hasiči zastavia a striekajú vodu cez celú obrazovku
      var u = U(), sz = u * 0.56, y = H() * 0.62;
      sprite({ e: "🚒", size: sz, x: W() + sz, y: y, vx: 0, vy: 0, fade: 0,
        step: function (p) {
          visit(p, y, sz, 35, 105, 148);
          tint = Math.floor(p.t / 20) % 2 ? "#2f62d0" : null;
          if (p.t > 38 && p.t < 102) for (var k = 0; k < 7; k++) {
            var a = -2.2 - Math.sin(p.t / 14) * 0.35 + (Math.random() - 0.5) * 0.16, sp = 13 + Math.random() * 5;
            sparks.push({ x: p.x - sz * 0.1, y: p.y - sz * 0.38, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, fade: 0.018, c: Math.random() < 0.6 ? "#4da3ff" : "#d8efff", w: 4 + Math.random() * 6 });
          }
        } });
      shake("rumble", 1300);
      sfx([["siren", 0, 1.1, 440, 587, 0.35, 0.4], ["engine", 0, 0.7, 120, 80, 0.4, 14], ["noise", 0.65, 1.15, 3000, 2600, 0.5], ["siren", 1.75, 0.75, 440, 587, 0.35, 0.35]], -1);
    },
    // --- svet zvierat ---
    // ---- 20. 12. 2026: ďalšie oslavy (rodič: väčšie a zakaždým prekvapenie) ----
    traktor: function () { // traktor pomaly prejde, poskakuje na hrudách a za ním letí hlina
      var u = U(), sz = u * 0.55, y = H() * 0.62, v = -(W() + sz * 2) / 150;
      sprite({ e: "🚜", size: sz, x: W() + sz * 0.7, y: y, vx: v, vy: 0, fade: 0,
        step: function (p) {
          p.y = y - Math.abs(Math.sin(p.t / 5)) * sz * 0.08; p.rot = Math.sin(p.t / 5) * 0.06;
          if (p.t % 3 === 0) sparks.push({ x: p.x + sz * 0.4, y: p.y + sz * 0.35, vx: 3 + Math.random() * 4, vy: -4 - Math.random() * 4, life: 1, fade: 0.03, c: "#8a5a2b", w: 8 + Math.random() * 6 });
          if (p.t % 20 === 0) shake("rumble", 300);
          if (p.x < -sz) p.life = 0;
        } });
      sfx([["engine", 0, 2.8, 55, 70, 0.55, 9], ["noise", 0, 2.8, 180, 260, 0.25], ["horn", 1.2, 0.5, [196, 247], 0.55]], -1);
    },
    motorka: function () { // motorka prefrčí po zadnom kolese a za ňou dym
      var u = U(), sz = u * 0.42, y = H() * 0.64, v = (W() + sz * 2) / 60;
      sprite({ e: "🏍️", size: sz, x: -sz, y: y, vx: v, vy: 0, flip: true, fade: 0,
        step: function (p) {
          p.rot = -0.35 + Math.sin(p.t / 3) * 0.05;
          if (p.t % 2 === 0) smoke(p.x - sz * 0.45, p.y + sz * 0.25, sz * 0.25, -4, -1);
          if (p.x > W() + sz) p.life = 0;
        } });
      shake("shake", 400);
      sfx([["engine", 0, 1.4, 180, 520, 0.6, 40], ["noise", 0, 1.3, 900, 2400, 0.35]], 1);
    },
    formule: function () { // tri formule závodia, posledná dobehne s vlajkou
      var u = U(), sz = u * 0.34;
      ["🏎️", "🏎️", "🏎️"].forEach(function (e, i) {
        var y = H() * (0.45 + i * 0.13), v = (W() + sz * 2) / (38 + i * 7);
        sprite({ e: e, size: sz, x: -sz - i * sz * 0.5, y: y, vx: v, vy: 0, flip: true, fade: 0,
          step: function (p) { if (p.t % 2 === 0) smoke(p.x - sz * 0.5, p.y + sz * 0.15, sz * 0.2, -6, 0); if (p.x > W() + sz) p.life = 0; } });
      });
      setTimeout(function () { sprite({ e: "🏁", size: u * 0.45, x: W() / 2, y: H() * 0.28, vx: 0, vy: 0, fade: 0, step: function (p) { p.rot = Math.sin(p.t / 3) * 0.3; if (p.t > 70) p.life -= 0.05; } }); boom(W() / 2, H() * 0.28, 120, 11); }, 900);
      sfx([["engine", 0, 0.9, 400, 900, 0.5, 60], ["engine", 0.25, 0.9, 380, 850, 0.45, 55], ["engine", 0.5, 0.9, 360, 820, 0.4, 50]], 1);
      shake("shake", 500);
    },
    bagr: function () { // bager príde, nabere a vysype veľkú kopu kamienkov
      var u = U(), sz = u * 0.55, y = H() * 0.62;
      sprite({ e: "🏗️", size: sz, x: W() + sz, y: y, vx: 0, vy: 0, fade: 0,
        step: function (p) {
          visit(p, y, sz, 35, 100, 145);
          if (p.t === 55 || p.t === 75) { shake("shake", 300); sfx([["thud", 0, 0.7], ["noise", 0, 0.6, 400, 200, 0.5]]);
            for (var k = 0; k < 14; k++) sprite({ e: k % 3 ? "🪨" : "✨", size: u * (0.05 + Math.random() * 0.06), x: p.x - sz * 0.35, y: p.y - sz * 0.3, vx: -2 - Math.random() * 6, vy: -8 - Math.random() * 6, g: 0.5, fade: 0.015 }); }
        } });
      sfx([["engine", 0, 3, 70, 90, 0.5, 12]], -1);
    },
    ufo: function () { // UFO prilieta, zasvieti lúčom a odletí do vesmíru
      var u = U(), sz = u * 0.45;
      sprite({ e: "🛸", size: sz, x: -sz, y: H() * 0.3, vx: 0, vy: 0, fade: 0,
        step: function (p) {
          if (p.t < 35) { p.x = -sz + (W() / 2 + sz) * (1 - Math.pow(1 - p.t / 35, 2)); p.y = H() * 0.3 + Math.sin(p.t / 4) * 10; }
          else if (p.t < 95) { p.x = W() / 2 + Math.sin(p.t / 6) * 12;
            if (p.t % 2 === 0) for (var k = 0; k < 4; k++) sparks.push({ x: p.x + (Math.random() - 0.5) * sz * 0.6, y: p.y + sz * 0.3, vx: (Math.random() - 0.5) * 2, vy: 5 + Math.random() * 5, life: 1, fade: 0.025, c: ["#7cf2ff", "#c6ff7a", "#ffffff"][k % 3], w: 6 + Math.random() * 6 }); }
          else { p.y -= 18; p.size *= 0.97; if (p.y < -sz) p.life = 0; }
        } });
      sfx([["wail", 0, 2.6, 500, 1400, 0.25, 0.35]]);
      setTimeout(function () { blink(0.4); }, 700);
    },
    plachetnice: function () { // plachetnica sa plaví na vlnách cez obrazovku
      var u = U(), sz = u * 0.55, y = H() * 0.58, v = -(W() + sz * 2) / 140;
      for (var k = 0; k < 8; k++) (function (k) { sprite({ e: "🌊", size: u * 0.2, x: (k + 0.5) * W() / 7, y: H() * 0.74, vx: 0, vy: 0, fade: 0, step: function (p) { p.y = H() * 0.74 + Math.sin(p.t / 6 + k) * 10; if (p.t > 140) p.life -= 0.05; } }); })(k);
      sprite({ e: "⛵", size: sz, x: W() + sz * 0.6, y: y, vx: v, vy: 0, fade: 0,
        step: function (p) { p.y = y + Math.sin(p.t / 6) * 14; p.rot = Math.sin(p.t / 6) * 0.1; if (p.x < -sz) p.life = 0; } });
      sfx([["noise", 0, 2.8, 300, 500, 0.4], ["horn", 0.8, 0.9, [262, 330], 0.4]], -1);
    },
    lanovka: function () { // lanovka sa prevezie šikmo hore po lane
      var u = U(), sz = u * 0.36, N = 120;
      for (var k = 0; k < 3; k++) (function (k) {
        sprite({ e: "🚡", size: sz, x: -sz - k * sz * 1.4, y: H() * 0.75 + k * sz * 0.6, vx: (W() + sz * 3) / N, vy: -(H() * 0.6) / N, fade: 0,
          step: function (p) { p.rot = Math.sin(p.t / 7) * 0.08; if (p.x > W() + sz) p.life = 0; } });
      })(k);
      sfx([["engine", 0, 2.6, 120, 140, 0.25, 6], ["bell", 0.1, 1320, 0.35], ["bell", 2.0, 1320, 0.35]], 1);
    },
    cyklisti: function () { // pelotón cyklistov a za nimi kolobežka a skejt
      var u = U(), sz = u * 0.3, y = H() * 0.63;
      ["🚴", "🚴‍♀️", "🚴", "🚴‍♂️", "🛴", "🛹"].forEach(function (e, i) {
        var v = (W() + sz * 3) / (70 + (i % 3) * 8);
        sprite({ e: e, size: sz, x: -sz - i * sz * 0.85, y: y + (i % 2) * sz * 0.25, vx: v, vy: 0, flip: true, fade: 0,
          step: function (p) { p.y += Math.sin(p.t / 2 + i) * 0.8; if (p.x > W() + sz) p.life = 0; } });
      });
      var b = [["noise", 0, 2, 1200, 1800, 0.2]]; [0.2, 0.35, 1.1, 1.25].forEach(function (x) { b.push(["bell", x, 2400, 0.35]); });
      sfx(b, 1);
    },
    monstertruck: function () { // obrí pick-up skáče po obrazovke a pri dopade otrasie
      var u = U(), sz = u * 0.5, gy = H() * 0.64, x = W() + sz, vy = 0, y = gy;
      sprite({ e: "🛻", size: sz, x: x, y: y, vx: -(W() + sz * 2) / 120, vy: 0, fade: 0,
        step: function (p) {
          vy += 1.4; p.y += vy; if (p.y > gy) { p.y = gy; if (vy > 4) { shake("shake", 250); sfx([["thud", 0, 0.8]]); boom(p.x, p.y + sz * 0.3, 40, 7); } vy = -22; }
          p.rot = vy * 0.012;
          if (p.x < -sz) p.life = 0;
        } });
      sfx([["engine", 0, 2.6, 70, 110, 0.55, 18]], -1);
    },
    parnik: function () { // veľký parník zatrúbi trikrát a z komína idú obláčiky
      var u = U(), sz = u * 0.62, y = H() * 0.6, v = -(W() + sz * 2) / 160;
      sprite({ e: "🛳️", size: sz, x: W() + sz * 0.6, y: y, vx: v, vy: 0, fade: 0,
        step: function (p) { p.y = y + Math.sin(p.t / 8) * 6; if (p.t % 6 === 0) smoke(p.x + sz * 0.05, p.y - sz * 0.45, sz * 0.25, 1, -3); if (p.x < -sz) p.life = 0; } });
      sfx([["horn", 0.2, 0.7, [110, 139, 165], 0.7], ["horn", 1.1, 0.7, [110, 139, 165], 0.7], ["horn", 2.0, 1.0, [110, 139, 165], 0.75]], -1);
      setTimeout(function () { shake("rumble", 900); }, 300);
    },
    raketoplan: function () { // raketoplán štartuje zdola s veľkým oblakom a ohňom
      var u = U(), sz = u * 0.5, x = W() / 2;
      sprite({ e: "🚀", size: sz, x: x, y: H() + sz * 0.3, vx: 0, vy: 0, rot: -Math.PI / 4, fade: 0,
        step: function (p) {
          if (p.t < 25) { p.x = x + (Math.random() - 0.5) * 6; if (p.t % 2 === 0) smoke(x + (Math.random() - 0.5) * sz, H() - 10, sz * 0.5, (Math.random() - 0.5) * 8, -1); }
          else { p.vy -= 1.1; p.y += p.vy; for (var k = 0; k < 5; k++) sparks.push({ x: p.x + (Math.random() - 0.5) * 10, y: p.y + sz * 0.45, vx: (Math.random() - 0.5) * 4, vy: 6 + Math.random() * 6, life: 1, fade: 0.04, c: ["#ffd84a", "#ff8a3d", "#ff4d4d"][k % 3], w: 8 + Math.random() * 8 }); }
          if (p.y < -sz * 2) p.life = 0;
        } });
      sfx([["noise", 0, 1, 120, 200, 0.6], ["noise", 0.9, 2, 200, 1600, 0.8], ["thud", 0.9, 0.9]]);
      setTimeout(function () { shake("rumble", 1400); blink(0.5); }, 800);
    },
    dvojpatro: function () { // dvojposchodový autobus zastaví a vyskáču balóniky
      var u = U(), sz = u * 0.55, y = H() * 0.6;
      sprite({ e: "🚌", size: sz, x: W() + sz, y: y, vx: 0, vy: 0, fade: 0,
        step: function (p) {
          visit(p, y, sz, 35, 90, 135);
          if (p.t === 40) { sfx([["horn", 0, 0.25, [349, 440], 0.6], ["horn", 0.32, 0.4, [349, 440], 0.6]]); shake("shake", 300);
            for (var k = 0; k < 10; k++) sprite({ e: "🎈", size: u * (0.1 + Math.random() * 0.06), x: p.x + (Math.random() - 0.5) * sz * 0.8, y: p.y - sz * 0.3, vx: (Math.random() - 0.5) * 4, vy: -4 - Math.random() * 4, fade: 0.008 }); }
        } });
      sfx([["engine", 0, 2.6, 90, 130, 0.45, 15]], -1);
    },
    stado: function () { // stádo koní precvála cez celú obrazovku a zaerdží
      var u = U(), v = -(W() + u * 1.5) / 125;
      [[0, 0.5, 0.36], [0.42, 0.66, 0.44], [0.75, 0.44, 0.34], [1.05, 0.62, 0.42], [1.4, 0.5, 0.36]].forEach(function (h, i) {
        var sz = u * h[2], y = H() * h[1];
        sprite({ e: i % 3 === 1 ? "🏇" : "🐎", size: sz, x: W() + sz * 0.6 + h[0] * u * 0.75, y: y, vx: v * (1 + h[0] * 0.28), vy: 0, fade: 0,
          step: function (p) {
            p.y = y - Math.abs(Math.sin(p.t / 6.5 + i)) * sz * 0.12; p.rot = Math.sin(p.t / 6.5 + i) * 0.07;
            if (p.t % 6 === i % 6) smoke(p.x + sz * 0.4, y + sz * 0.4, sz * 0.22, 3, -1);
            if (p.x < -sz) p.life = 0;
          } });
      });
      shake("rumble", 2200);
      sfx(hooves(0, 2.3, 0.9).concat(hooves(0.12, 2.1, 0.5), neigh(0.35, 0.8)), -1);
    },
    prekazky: function () { // kôň preskočí prekážku a vyhrá pohár
      var u = U(), sz = u * 0.5, y = H() * 0.6, N = 130, v = -(W() + sz * 2) / N, xm = W() * 0.5;
      sprite({ size: u * 0.4, x: xm, y: y + sz * 0.22, vx: 0, vy: 0, fade: 0,
        draw: function (c, p) {
          var s = p.size;
          [-0.34, 0.34].forEach(function (x) { c.fillStyle = "#8a4b1c"; c.fillRect((x - 0.035) * s, -0.3 * s, 0.07 * s, 0.62 * s); });
          [-0.2, -0.02, 0.16].forEach(function (yy) { for (var k = 0; k < 6; k++) { c.fillStyle = k % 2 ? "#ffffff" : "#e0402f"; c.fillRect((-0.31 + k * 0.1033) * s, yy * s, 0.105 * s, 0.07 * s); } });
        }, step: function (p) { if (p.t > N) p.life -= 0.06; } });
      sprite({ e: "🏇", size: sz, x: W() + sz, y: y, vx: v, vy: 0, fade: 0,
        step: function (p) {
          var d = (p.x - xm) / (sz * 1.05), up = Math.max(0, 1 - d * d); // oblúk skoku nad prekážkou
          p.y = y - up * sz * 0.62 - (up ? 0 : Math.abs(Math.sin(p.t / 6)) * sz * 0.08); p.rot = up ? -d * 0.35 : 0;
          if (up && !p.fly) { p.fly = 1; sfx(neigh(0, 0.8)); }
          if (!up && p.fly === 1) { p.fly = 2; shake("shake", 450); boom(xm, y - sz * 0.6, 200, 13); sprite({ e: "🏆", size: u * 0.34, x: xm, y: Math.max(y - sz * 0.7, u * 0.2), vx: 0, vy: 0, life: 1.6, fade: 0.035 }); }
          if (p.x < -sz) p.life = 0;
        } });
      sfx(hooves(0, 0.75, 0.9).concat(hooves(1.5, 0.8, 0.9)), -1);
    },
    kocka: function () { // obrovská mačka prejde, zamňauká a nechá za sebou stopy
      var u = U(), sz = u * 0.66, y = H() * 0.56;
      sprite({ e: "🐈", size: sz, x: W() + sz, y: y, vx: 0, vy: 0, fade: 0,
        step: function (p) {
          visit(p, y, sz, 42, 88, 146);
          p.y = y + Math.sin(p.t / 5) * 5; p.rot = p.t > 42 && p.t < 88 ? Math.sin(p.t / 5) * 0.05 : 0;
          if (p.t % 9 === 0 && (p.t < 42 || p.t > 88)) sprite({ e: "🐾", size: sz * 0.17, x: p.x + sz * 0.3, y: y + sz * 0.45 + (p.t % 18 ? 10 : -10), vx: 0, vy: 0, rot: -1.4, life: 1.5, fade: 0.018 });
          if (p.t === 48) for (var k = 0; k < 5; k++) sprite({ e: ["🧶", "🐟", "🐭"][k % 3], size: u * 0.13, x: W() * (0.15 + k * 0.17), y: -u * 0.1, vx: 0, vy: 2 + k % 3, g: 0.35, fade: 0.013, step: function (q) { q.rot = (q.rot || 0) + 0.1; if (q.y > H() * 0.82) { q.y = H() * 0.82; q.vy *= -0.55; } } });
        } });
      setTimeout(function () { shake("shake", 500); }, 780);
      sfx([["cry", 0.75, 0.85, [480, 820, 900, 700, 430], 1, 1300], ["cry", 1.7, 0.6, [560, 900, 620], 0.8, 1500], ["engine", 0, 0.7, 55, 60, 0.3, 24]], -1);
    },
    pes: function () { // pes naháňa loptu, ktorá skáče po obrazovke, a šteká
      var u = U(), sz = u * 0.5, y = H() * 0.62, v = -(W() + sz * 2.6) / 118;
      sprite({ e: "⚽", size: u * 0.2, x: W() + u * 0.1, y: y, vx: v, vy: 0, fade: 0,
        step: function (p) { p.y = y + sz * 0.25 - Math.abs(Math.sin(p.t / 9)) * H() * 0.42; p.rot = -p.t / 7; if (p.x < -u * 0.2) p.life = 0; } });
      sprite({ e: "🐕", size: sz, x: W() + sz * 1.15, y: y, vx: v, vy: 0, fade: 0,
        step: function (p) {
          p.y = y - Math.abs(Math.sin(p.t / 5)) * sz * 0.14; p.rot = Math.sin(p.t / 5) * 0.08;
          if (p.t % 6 === 0) smoke(p.x + sz * 0.45, y + sz * 0.4, sz * 0.2, 3, -1);
          if (p.t === 40 || p.t === 76) shake("shake", 300);
          if (p.x < -sz) p.life = 0;
        } });
      var n = [];
      [0.15, 0.4, 0.95, 1.2, 1.45].forEach(function (a) { n.push(["cry", a, 0.15, [380, 620, 260], 1, 1000], ["noise", a, 0.12, 1400, 500, 0.5]); });
      sfx(n.concat(hooves(0, 1.9, 0.3)), -1);
    },
    slon: function () { // slon pridupe, zatrúbi a ostrieka celú obrazovku
      var u = U(), sz = u * 0.68, y = H() * 0.56;
      sprite({ e: "🐘", size: sz, x: W() + sz, y: y, vx: 0, vy: 0, fade: 0,
        step: function (p) {
          visit(p, y, sz, 44, 102, 148);
          var walk = p.t < 44 || p.t > 102;
          p.y = y - (walk ? Math.abs(Math.sin(p.t / 7)) * sz * 0.07 : 0); p.rot = walk ? Math.sin(p.t / 7) * 0.05 : 0.09;
          if (!walk && p.t > 48) for (var k = 0; k < 8; k++) {
            var a = -2.15 - Math.sin(p.t / 12) * 0.45 + (Math.random() - 0.5) * 0.25, sp = 12 + Math.random() * 7;
            sparks.push({ x: p.x - sz * 0.42, y: p.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, fade: 0.016, c: Math.random() < 0.6 ? "#4da3ff" : "#d8efff", w: 4 + Math.random() * 7 });
          }
        } });
      shake("rumble", 900);
      setTimeout(function () { shake("shake", 600); }, 800);
      sfx([["thud", 0.05, 0.7], ["thud", 0.35, 0.7], ["thud", 0.65, 0.7], ["cry", 0.8, 1.1, [320, 620, 760, 700, 820], 1, 1500, 22], ["horn", 0.8, 0.9, [466, 622], 0.4], ["noise", 0.9, 0.9, 3000, 2400, 0.4], ["thud", 1.8, 0.6], ["thud", 2.1, 0.6]], -1);
    },
    lev: function () { // lev sa vynorí, zareve a celá obrazovka sa zatrasie
      var u = U(), y = H() * 0.48;
      sprite({ e: "🦁", size: u * 0.3, x: W() / 2, y: H() + u * 0.4, vx: 0, vy: 0, fade: 0,
        step: function (p) {
          var k = Math.min(p.t / 24, 1), r = p.t > 34 && p.t < 100;
          p.y = y + (H() - y + u * 0.4) * Math.pow(1 - k, 2);
          p.size = u * (0.5 + (r ? 0.24 + Math.sin(p.t * 1.4) * 0.02 : 0.02)); p.rot = r ? Math.sin(p.t * 0.9) * 0.05 : 0;
          if (p.t === 34) { shake("rumble", 1100); blink(0.3); }
          if (r && p.t % 2 === 0) for (var i = 0; i < 6; i++) { var a = Math.random() * 6.28; sparks.push({ x: p.x + Math.cos(a) * p.size * 0.5, y: p.y + Math.sin(a) * p.size * 0.5, vx: Math.cos(a) * 12, vy: Math.sin(a) * 12, life: 0.9, fade: 0.03, c: world().sparks[i % 3], w: 6 + Math.random() * 6 }); }
          if (p.t > 125) p.life -= 0.07;
        } });
      sfx([["cry", 0.5, 1.3, [130, 210, 190, 110], 1, 600, 27], ["engine", 0.5, 1.3, 95, 60, 0.8, 27], ["noise", 0.5, 1.3, 700, 250, 0.8]]);
    },
    velryba: function () { // veľryba vyskočí z vody a s obrovským šplechom dopadne
      var u = U(), sz = u * 0.62, sea = H() * 0.8, N = 100;
      for (var w = 0; w < 8; w++) (function (w) {
        sprite({ e: "🌊", size: u * 0.26, x: W() * (w / 7), y: sea, vx: 0, vy: 0, fade: 0, step: function (p) { p.y = sea + u * 0.06 + Math.sin(p.t / 8 + w) * 9; if (p.t > 135) p.life -= 0.09; } });
      })(w);
      function splash(x) {
        for (var i = 0; i < 170; i++) { var a = -Math.PI / 2 + (Math.random() - 0.5) * 1.7, sp = 7 + Math.random() * 15; sparks.push({ x: x + (Math.random() - 0.5) * sz * 0.6, y: sea, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, fade: 0.013 + Math.random() * 0.01, c: Math.random() < 0.5 ? "#4da3ff" : "#e4f4ff", w: 5 + Math.random() * 8 }); }
      }
      sprite({ e: "🐋", size: sz, x: W() * 0.82, y: H() + sz, vx: 0, vy: 0, fade: 0,
        step: function (p) {
          var k = p.t / N; p.x = W() * (0.82 - 0.64 * k); p.y = sea + sz * 0.6 - Math.sin(Math.min(k, 1) * Math.PI) * (sea * 0.62 + sz * 0.6); p.rot = 0.75 - 1.5 * k;
          if (p.t === 10) { splash(p.x); shake("shake", 350); }
          if (p.t === N - 12) { splash(p.x); shake("rumble", 700); blink(0.25); }
          if (p.t > N) p.life = 0;
        } });
      [0, 1].forEach(function (i) { sprite({ e: "🐬", size: u * 0.26, x: 0, y: H() * 2, vx: 0, vy: 0, fade: 0, step: function (p) { var k = (p.t - 45 - i * 14) / 60; if (k < 0) return; p.x = W() * (0.95 - 0.8 * k); p.y = sea - Math.sin(k * Math.PI) * H() * 0.4; p.rot = 0.6 - 1.2 * k; if (k > 1) p.life = 0; } }); });
      sfx([["noise", 0.12, 0.7, 2600, 500, 0.9], ["cry", 0.35, 1.1, [220, 420, 300, 520], 0.6, 800, 5], ["thud", 1.45, 1], ["noise", 1.45, 1, 2200, 350, 1], ["cry", 1, 0.5, [1600, 2300, 1900], 0.3, 2400, 18]], -1);
    },
    opice: function () { // opice skáču a hádžu banány na všetky strany
      var u = U(), sz = u * 0.34;
      [0.18, 0.5, 0.82].forEach(function (fx, i) {
        sprite({ e: "🐒", size: sz, x: W() * fx, y: H() + sz, vx: 0, vy: 0, fade: 0, flip: i === 0,
          step: function (p) {
            var k = Math.min(p.t / 18, 1), base = H() * 0.66;
            p.y = base + (H() * 0.34 + sz) * (1 - k) - Math.abs(Math.sin(p.t / 9 + i)) * H() * 0.24; p.rot = Math.sin(p.t / 7 + i) * 0.25;
            if (p.t > 18 && p.t < 105 && p.t % 12 === i * 4) sprite({ e: "🍌", size: u * 0.13, x: p.x, y: p.y - sz * 0.3, vx: (Math.random() - 0.5) * 16, vy: -9 - Math.random() * 6, g: 0.45, fade: 0.012, step: function (q) { q.rot = (q.rot || 0) + 0.2; } });
            if (p.t > 125) p.life -= 0.08;
          } });
      });
      shake("rumble", 1500);
      var n = []; for (var k = 0; k < 11; k++) n.push(["cry", 0.1 + k * 0.19, 0.15, k % 2 ? [900, 1500] : [520, 760], 0.85, k % 2 ? 1900 : 1100]);
      sfx(n);
    },
    motyli: function () { // obrovský kŕdeľ motýľov sa rozletí zo slova po celej obrazovke
      var u = U();
      for (var i = 0; i < 26; i++) (function (i) {
        var a = (i / 26) * 6.28, sp = u / 260 * (0.6 + Math.random() * 0.8), big = u * (i % 5 ? 0.13 : 0.26);
        sprite({ e: "🦋", size: big, x: W() / 2, y: H() * 0.5, vx: 0, vy: 0, fade: 0,
          step: function (p) {
            p.vx = Math.cos(a + Math.sin(p.t / 20 + i) * 0.6) * sp * (1 + p.t / 45); p.vy = Math.sin(a + Math.sin(p.t / 20 + i) * 0.6) * sp * (1 + p.t / 45) - 0.6;
            p.size = big * (0.72 + Math.abs(Math.sin(p.t / 3.2 + i)) * 0.4); p.rot = Math.sin(p.t / 8 + i) * 0.35;
            if (p.t > 125) p.life -= 0.07;
          } });
      })(i);
      boom(W() / 2, H() * 0.5, 200, 13); shake("rumble", 1000);
      sfx(sparkle(0.1).concat(sparkle(0.7), sparkle(1.3), [["noise", 0, 1.8, 1800, 3200, 0.35]]));
    },
    // --- svet rozprávky ---
    drak: function () { // drak priletí, vychrlí oheň a odletí
      var u = U(), sz = u * 0.7, y = H() * 0.46;
      sprite({ e: "🐉", size: sz, x: W() + sz, y: y, vx: 0, vy: 0, fade: 0,
        step: function (p) {
          visit(p, y, sz, 42, 100, 148);
          p.y = y + Math.sin(p.t / 8) * sz * 0.07 - (p.t > 100 ? Math.pow((p.t - 100) / 48, 2) * H() * 0.35 : 0); p.rot = Math.sin(p.t / 8) * 0.06;
          var fire = p.t > 46 && p.t < 96;
          tint = fire ? "#ff8a2b" : null;
          if (fire) for (var k = 0; k < 11; k++) {
            var a = Math.PI + 0.12 + Math.sin(p.t / 10) * 0.3 + (Math.random() - 0.5) * 0.5, sp = 12 + Math.random() * 12;
            sparks.push({ x: p.x - sz * 0.36, y: p.y - sz * 0.2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, fade: 0.026, c: ["#ffe25a", "#ff9a2b", "#ee5a43", "#fff3b0"][(Math.random() * 4) | 0], w: 8 + Math.random() * 14 });
          }
        } });
      shake("rumble", 800); setTimeout(function () { shake("rumble", 900); }, 820);
      var n = [["cry", 0.1, 0.65, [180, 320, 240], 0.9, 800, 30], ["noise", 0.75, 1, 900, 2200, 1], ["engine", 0.75, 1, 90, 130, 0.6, 30], ["cry", 1.8, 0.6, [300, 420, 200], 0.6, 900, 30]];
      for (var k = 0; k < 6; k++) n.push(["noise", k * 0.4, 0.22, 420, 160, 0.7]); // mávanie krídel
      sfx(n, -1);
    },
    hrad: function () { // zo zeme vyrastie hrad a nad ním vybuchuje ohňostroj
      var u = U(), sz = u * 0.72, y = H() * 0.56;
      sprite({ e: "🏰", size: sz, x: W() / 2, y: H() + sz, vx: 0, vy: 0, fade: 0,
        step: function (p) {
          var k = Math.min(p.t / 40, 1); p.y = y + (H() - y + sz * 0.6) * Math.pow(1 - k, 2); p.x = W() / 2 + (k < 1 ? Math.sin(p.t * 1.6) * 5 : 0);
          if ([44, 64, 84, 106].indexOf(p.t) >= 0) boom(W() * [0.22, 0.78, 0.4, 0.62][[44, 64, 84, 106].indexOf(p.t)], H() * (0.14 + Math.random() * 0.14), 190, 14);
          if (p.t > 122) p.life -= 0.07;
        } });
      [0.12, 0.88].forEach(function (fx) { sprite({ e: "🎺", size: u * 0.22, x: W() * fx, y: H() * 0.62, vx: 0, vy: 0, flip: fx > 0.5, fade: 0, step: function (p) { p.rot = Math.sin(p.t / 5) * 0.12; if (p.t > 125) p.life -= 0.08; } }); });
      shake("rumble", 750);
      sfx([["noise", 0, 0.7, 250, 180, 1], ["horn", 0.62, 0.14, [523, 659], 0.5], ["horn", 0.8, 0.14, [523, 659], 0.5], ["horn", 0.98, 0.14, [523, 659], 0.5], ["horn", 1.16, 0.8, [659, 784, 1047], 0.6]]);
    },
    kocar: function () { // zlatý kočiar s dvoma koňmi, za ním sa sypú hviezdičky
      var u = U(), sz = u * 0.36, y = H() * 0.6, v = -(W() + sz * 4.2) / 138;
      [0, 1].forEach(function (i) {
        sprite({ e: "🐎", size: sz, x: W() + sz * (0.6 + i * 0.7), y: y, vx: v, vy: 0, fade: 0,
          step: function (p) { p.y = y + i * 6 - Math.abs(Math.sin(p.t / 7 + i)) * sz * 0.1; p.rot = Math.sin(p.t / 7 + i) * 0.05; if (p.x < -sz * 3) p.life = 0; } });
      });
      sprite({ size: sz * 1.5, x: W() + sz * 2.5, y: y - sz * 0.12, vx: v, vy: 0, fade: 0, draw: drawCarriage,
        step: function (p) {
          p.y = y - sz * 0.12 + Math.sin(p.t / 3) * 2;
          for (var k = 0; k < 3; k++) sparks.push({ x: p.x + sz * 0.6, y: p.y + (Math.random() - 0.5) * sz, vx: 2 + Math.random() * 4, vy: (Math.random() - 0.7) * 4, life: 1, fade: 0.025, c: world().sparks[k % 2], w: 4 + Math.random() * 5 });
          if (p.t % 16 === 0) sprite({ e: "✨", size: sz * 0.4, x: p.x + sz * 0.5, y: p.y - sz * 0.4, vx: 1, vy: -1, fade: 0.025 });
          if (p.x < -sz) p.life = 0;
        } });
      shake("rumble", 1700);
      sfx(hooves(0, 2.2, 0.8).concat([0.1, 0.46, 0.82, 1.18, 1.54, 1.9].map(function (a, i) { return ["bell", a, i % 2 ? 1760 : 2093, 0.35]; }), neigh(0.9, 0.5)), -1);
    },
    jednorozec: function () { // jednorožec preletí po dúhe
      var u = U(), sz = u * 0.5, N = 120, cols = ["#ee5a43", "#ff9a2b", "#ffd34d", "#4bbf73", "#4da3ff", "#a05be0"];
      sprite({ size: 1, x: 0, y: 0, vx: 0, vy: 0, fade: 0, // dúha sa kreslí za jednorožcom
        draw: function (c, p) {
          var R = Math.max(W() * 0.5, H() * 0.6), k = Math.min(p.t / 95, 1), ry = H() * 0.72;
          cols.forEach(function (col, i) { c.strokeStyle = col; c.lineWidth = u * 0.04; c.lineCap = "butt"; c.beginPath(); c.ellipse(W() / 2, H() * 0.95, R - i * u * 0.039, ry - i * u * 0.039, 0, 0, -Math.PI * k, true); c.stroke(); });
        }, step: function (p) { if (p.t > N) p.life -= 0.07; } });
      sprite({ e: "🦄", size: sz, x: W() + sz, y: H(), vx: 0, vy: 0, fade: 0,
        step: function (p) {
          var k = p.t / 95, a = -Math.PI * k, R = Math.max(W() * 0.5, H() * 0.6);
          p.x = W() / 2 + Math.cos(a) * R; p.y = Math.max(H() * 0.95 + Math.sin(a) * H() * 0.72, sz * 0.42); p.rot = Math.sin(p.t / 6) * 0.12;
          for (var i = 0; i < 4; i++) sparks.push({ x: p.x + sz * 0.2, y: p.y + (Math.random() - 0.5) * sz * 0.6, vx: 2 + Math.random() * 4, vy: (Math.random() - 0.5) * 5, life: 1, fade: 0.025, c: cols[(Math.random() * 6) | 0], w: 5 + Math.random() * 5 });
          if (p.t === 48) { boom(p.x, p.y, 180, 13); shake("shake", 400); }
          if (k > 1.12) p.life = 0;
        } });
      shake("rumble", 700);
      sfx(sparkle(0).concat(neigh(0.3, 0.7), sparkle(0.8), sparkle(1.5)), -1);
    },
    kouzelnik: function () { // čarodej mávne paličkou a z dymu vyskočia žaby, králiky a hviezdy
      var u = U(), sz = u * 0.52, y = H() * 0.56;
      sprite({ e: "🧙", size: sz, x: W() / 2, y: H() + sz, vx: 0, vy: 0, fade: 0,
        step: function (p) {
          var k = Math.min(p.t / 22, 1); p.y = y + (H() - y + sz) * Math.pow(1 - k, 2); p.rot = Math.sin(p.t / 7) * 0.08;
          if (p.t > 22 && p.t < 50) { var a = p.t / 4; for (var i = 0; i < 4; i++) sparks.push({ x: p.x + Math.cos(a) * sz * 0.7, y: p.y + Math.sin(a) * sz * 0.5, vx: (Math.random() - 0.5) * 4, vy: (Math.random() - 0.5) * 4, life: 1, fade: 0.03, c: world().sparks[i], w: 7 }); }
          if (p.t === 52) {
            boom(p.x, p.y, 260, 16); shake("shake", 500);
            for (var j = 0; j < 12; j++) sprite({ e: ["🐸", "🐰", "⭐", "🕊️", "🎩", "🌟"][j % 6], size: u * (0.14 + Math.random() * 0.06), x: p.x, y: p.y, vx: (j - 5.5) * u / 260, vy: -8 - Math.random() * 8, g: 0.42, fade: 0.009,
              step: function (q) { q.rot = (q.rot || 0) + q.vx * 0.012; if (q.y > H() * 0.85) { q.y = H() * 0.85; q.vy *= -0.65; } } });
          }
          if (p.t > 118) p.life -= 0.07;
        } });
      sfx([["noise", 0.3, 0.55, 600, 3500, 0.5, 3]].concat(sparkle(0.35), sparkle(1), [["cry", 1.35, 0.14, [320, 260], 0.8, 700, 40], ["cry", 1.6, 0.14, [320, 260], 0.8, 700, 40]]));
    },
    poklad: function () { // obrovská koruna dopadne a z neba pršia mince a drahokamy
      var u = U(), y = H() * 0.5;
      sprite({ e: "👑", size: u * 0.6, x: W() / 2, y: -u * 0.5, vx: 0, vy: 0, fade: 0,
        step: function (p) {
          var k = Math.min(p.t / 26, 1), b = p.t > 26 ? Math.abs(Math.sin((p.t - 26) / 8)) * Math.max(0, 1 - (p.t - 26) / 45) * H() * 0.12 : 0;
          p.y = -u * 0.5 + (y + u * 0.5) * k * k - b; p.rot = p.t > 26 ? Math.sin(p.t / 6) * 0.07 : 0;
          if (p.t === 26) { boom(p.x, p.y, 220, 15); shake("shake", 550); }
          if (p.t > 120) p.life -= 0.06;
        } });
      for (var i = 0; i < 34; i++) (function (i) {
        var gem = ["", "💎", "", "💍", ""][i % 5];
        sprite({ e: gem, draw: gem ? null : drawCoin, size: u * (0.08 + Math.random() * 0.07), x: W() * Math.random(), y: -u * 0.1 - i * H() * 0.035 - H() * 0.45, vx: 0, vy: 5, g: 0.28, fade: 0,
          step: function (q) { q.rot = (q.rot || 0) + 0.08; if (q.y > H() * 0.92) { q.y = H() * 0.92; q.vy *= -0.4; q.hit = (q.hit || 0) + 1; } if (q.t > 115) q.life -= 0.07; } });
      })(i);
      var n = [["noise", 0, 0.42, 3000, 600, 0.4]];
      for (var k = 0; k < 16; k++) n.push(["bell", 0.6 + k * 0.1 + Math.random() * 0.05, 1900 + Math.random() * 1700, 0.28]);
      sfx(n);
    },
    vily: function () { // tri víly krúžia a sypú čarovný prach, obrazovka sa rozžiari
      var u = U();
      [0, 1, 2].forEach(function (i) {
        sprite({ e: i === 1 ? "🧜‍♀️" : "🧚", size: u * 0.36, x: 0, y: 0, vx: 0, vy: 0, fade: 0,
          step: function (p) {
            var a = p.t / 17 + i * 2.09, g = Math.min(p.t / 30, 1);
            p.x = W() / 2 + Math.cos(a) * W() * 0.33 * g; p.y = H() * 0.46 + Math.sin(a) * H() * 0.27 * g; p.rot = Math.cos(a) * 0.2;
            for (var k = 0; k < 3; k++) sparks.push({ x: p.x + (Math.random() - 0.5) * u * 0.2, y: p.y + u * 0.12, vx: (Math.random() - 0.5) * 3, vy: Math.random() * 2, life: 1, fade: 0.018, c: world().sparks[(Math.random() * 5) | 0], w: 4 + Math.random() * 6 });
            if (i === 0 && (p.t === 50 || p.t === 95)) { boom(W() / 2, H() * 0.45, 200, 14); shake("shake", 400); }
            if (p.t > 125) p.life -= 0.07;
          } });
      });
      shake("rumble", 700);
      sfx(sparkle(0).concat(sparkle(0.5), sparkle(1), sparkle(1.5), [["cry", 0.2, 0.5, [1200, 1700, 1500], 0.2, 2400, 9]]));
    },
  };
  var effectBag = [], lastEffect = "";
  window.__fx = function (n) { if (EFFECTS[n]) EFFECTS[n](); }; // na skúšanie efektov z konzoly
  var wipeTimer = 0;
  var TENSE_MS = 520; // napätie pred predstavením
  var SHOW_MS = TENSE_MS + 2800; // napätie + predstavenie; ďalšie slovo príde až potom
  function celebrate() {
    if (!effectBag.length) {
      effectBag = shuffle(world().fx.slice());
      if (effectBag[0] === lastEffect) effectBag.push(effectBag.shift());
    }
    lastEffect = effectBag.shift();
    if (calm) { var r = document.getElementById("word"); if (r) { var b = r.getBoundingClientRect(); burst(b.left + b.width / 2, b.top, 40, 8); } chime(); return; }
    var which = lastEffect, el = document.getElementById("word"), roll = [];
    for (var i = 0; i < 9; i++) roll.push([100 + i * 12, i * 0.055, 0.045, "square"]);
    play(roll);
    if (el) { el.classList.remove("pop"); el.classList.add("charge"); }
    setTimeout(function () {
      if (S.view !== "play") return; // rodič medzitým odišiel na mapu
      if (el && el.isConnected) {
        var r = el.getBoundingClientRect();
        el.classList.remove("charge"); el.classList.add("launch");
        burst(r.left + r.width / 2, r.top + r.height / 2, 70, 10);
      }
      EFFECTS[which]();
    }, TENSE_MS);
    clearTimeout(wipeTimer);
    wipeTimer = setTimeout(function () { if (S.view === "play") { if (raf) cancelAnimationFrame(raf); raf = 0; wipeFx(); } }, SHOW_MS + 2500);
  }
  // Rodič 20. 12. 2026: dojazd na konečnú = poriadna oslava (fanfáry, výbuchy, veľký obrázok uprostred).
  function finale() {
    // deti 20. 12. 2026: krátko (asi 4 s) a len v hornej časti, aby nezakrývala Nová trasa / Jet zpátky; vlajka podľa sveta
    if (S.view !== "win") return;
    var u = U(), flag = { doprava: "🏁", zvirata: "🐎", pohadka: "👑" }[store.world] || "🏁", t0 = Date.now(), done = function () { return Date.now() - t0 > 3600; };
    var pics = [routeT().e, flag, world().trophies ? world().trophies[0] : "🏆"];
    var re = document.querySelector(".route-end"), rt0 = re ? re.getBoundingClientRect().top : -1, lim = rt0 > 80 && rt0 < H() ? rt0 : H() * 0.45; // nič nesmie siahať na „Konečná!“ a tlačidlá
    var big = Math.min(u * 0.38, lim * 0.55), side = Math.min(u * 0.16, lim * 0.4);
    sprite({ e: "🏆", size: big * 0.3, x: W() / 2, y: lim * 0.45, vx: 0, vy: 0, fade: 0,
      step: function (p) { p.size = big * (0.3 + Math.min(p.t / 18, 1) * 0.7); p.rot = Math.sin(p.t / 5) * 0.12; if (done()) p.life -= 0.06; } });
    pics.forEach(function (e, i) {
      sprite({ e: e, size: side, x: i === 1 ? W() / 2 : i ? W() + u * 0.2 : -u * 0.2, y: i === 1 ? -0.2 * H() : lim * 0.5, vx: 0, vy: 0, flip: i === 0, fade: 0,
        step: function (p) { var k = Math.min(p.t / 30, 1), tx = W() * [0.16, 0.5, 0.84][i], ty = lim * [0.5, 0.18, 0.5][i];
          p.x += (tx - p.x) * 0.15 * k; p.y += (ty - p.y) * 0.15; p.rot = Math.sin(p.t / 4 + i) * 0.15; if (done()) p.life -= 0.06; } });
    });
    for (var k = 0; k < 40; k++) sprite({ e: ["🎉", "🎊", "⭐", "✨"][k % 4], size: u * (0.05 + Math.random() * 0.05), x: Math.random() * W(), y: -20 - Math.random() * H() * 0.5, vx: (Math.random() - 0.5) * 3, vy: 3 + Math.random() * 4, fade: 0.006, step: function (p) { p.rot = (p.rot || 0) + 0.08; } });
    play([[523, 0, 0.18], [523, 0.18, 0.18], [523, 0.36, 0.18], [659, 0.54, 0.5], [587, 1.0, 0.2], [659, 1.2, 0.2], [784, 1.4, 0.9], [1047, 1.4, 0.9]]);
    sfx([["thud", 0, 0.9], ["noise", 0, 0.8, 300, 1800, 0.5]].concat(sparkle(1.4), sparkle(2.0)));
    blink(0.5); shake("shake", 700);
    var n = 0, tm = setInterval(function () {
      if (S.view !== "win" || ++n > 8) return clearInterval(tm);
      boom(W() * (0.15 + Math.random() * 0.7), H() * (0.12 + Math.random() * 0.4), 110, 11);
    }, 480);
    burst(W() / 2, H() * 0.42, 160, 13);
  }
  var showTimer = 0;
  function fireworks() {
    var shots = 0;
    clearInterval(showTimer);
    showTimer = setInterval(function () {
      if (S.view !== "win" || ++shots > 9) return clearInterval(showTimer);
      burst(innerWidth * (0.15 + Math.random() * 0.7), innerHeight * (0.15 + Math.random() * 0.35), 70, 9);
    }, 420);
    burst(innerWidth / 2, innerHeight * 0.3, 110, 11);
  }

  // ---------- režim odmien ----------
  // Nálepka sa kreslí počas jazdy; po `per` dokončených jazdách je celá a ide na tabuľku.
  // Plná tabuľka (`goal` nálepiek) = odmena, ktorú určil rodič.
  var R = store.rewards;
  // Skutočnú odmenu určuje len rodič (20. 12. 2026): kým ju nezadá, dieťa žiadnu nevidí a so svetom sa nemení.
  function prize() { return R.prize || ""; }
  function stickerAt(i) {
    // rodič 20. 12. 2026: získaná nálepka si nechá obrázok zo sveta, kde ju dieťa získalo (nemení sa so svetom)
    var pics = R.pics || (R.pics = []);
    if (pics[i]) return pics[i];
    var st = world().stickers, e = st[(R.claimed * 7 + i) % st.length];
    if (i < R.stickers) { pics[i] = e; save(); }
    return e;
  }
  function rideFraction() { return Math.min(1, R.partial / R.per); } // ako ďaleko je rozkreslená nálepka (0 až 1)
  function stickerHtml(e, fill, cls, from) {
    return '<span class="sticker' + (cls ? " " + cls : "") + '" style="--fill:' + Math.round(fill * 100) + '%' +
      (from >= 0 ? ";--from:" + Math.round(from * 100) + "%" : "") + '">' +
      '<span class="ghost">' + e + '</span><span class="ink">' + e + "</span></span>";
  }
  function plural(n) { return n === 1 ? t("jizda1") : n < 5 ? t("jizda2") : t("jizda5"); }
  function nowHtml() { // nálepka, ktorá sa práve kreslí: veľký obrázok, dielik za každú jazdu a počet
    var grow = S.view === "win" && S.grewFrom >= 0 && R.partial > 0, left = R.per - R.partial, bits = "";
    for (var i = 0; i < R.per; i++) bits += '<i class="' + (i < R.partial ? "on" : "") + (grow && i === R.partial - 1 ? " fresh" : "") + '"></i>';
    return '<div class="now">' + stickerHtml(stickerAt(R.stickers), rideFraction(), grow ? "grow" : "", grow ? S.grewFrom : -1) +
      '<div class="now-text"><strong>' + esc(t("stickerNow", { a: R.partial, b: R.per, jizd: t(R.per === 1 ? "jizda2" : "jizda5") })) + "</strong>" +
      '<span class="bits" aria-hidden="true">' + bits + "</span>" +
      "<span>" + esc(t("stickerSoon", { a: left, jizd: plural(left) })) + "</span></div></div>";
  }
  function boardHtml(newIdx) {
    var full = R.stickers >= R.goal, cells = "";
    for (var i = 0; i < R.goal; i++) {
      var got = coll().got.length, drawing = i === R.stickers && got > 0; // ďalšia nálepka sa plní obrázkami zo zbierky
      cells += '<span class="bubble' + (i < R.stickers ? " has" : drawing ? " drawing" : "") + '">' +
        (i < R.stickers ? stickerHtml(stickerAt(i), 1, i === newIdx ? "new" : "") :
          drawing ? stickerHtml(stickerAt(i), got / SET, "", -1) : "") + "</span>";
    }
    return '<section class="board' + (full ? " full" : "") + '" aria-label="' + esc(t("board")) + '">' +
      '<div class="board-head"><strong>' + esc(full ? t("boardFull") : t("board")) + "</strong>" +
      "<span>" + esc(t("boardCount", { a: Math.min(R.stickers, R.goal), b: R.goal })) + "</span></div>" +

      '<div class="bubbles">' + cells + "</div>" +
      (full ? "" : '<p class="board-next">' + esc(t("boardNext", { x: ridesLeft(SET - coll().got.length) })) + "</p>") +
      (full ? "" : '<p class="how">' + esc(t("boardHow")) + (prize() ? "" : " " + esc(t("boardHowSet"))) + "</p>") +
      (full
        ? '<p class="board-prize">' + esc(prize() ? t("boardFullSub", { name: store.name, x: prize() }) : t("boardFullNo", { name: store.name })) + "</p>" +
          '<button class="btn primary" data-act="claim">' + esc(t("claim")) + "</button>"
        : prize() ? '<p class="board-prize">' + esc(t("boardPrize", { x: prize() })) + "</p>" : "") +
      "</section>";
  }
  function ridesLeft(n) { return n === 1 ? t("rides1") : fill(n >= 2 && n <= 4 ? t("rides2") : t("rides5"), { n: n }); }
  function earnRide() { // volá sa po dokončení jazdy; vráti index novej nálepky alebo -1
    S.grewFrom = -1;
    if (!R.on || R.stickers >= R.goal) return -1;
    S.grewFrom = rideFraction();
    R.partial++;
    if (R.partial < R.per) { save(); return -1; }
    R.partial = 0; R.stickers++; save();
    return R.stickers - 1;
  }

  // ---------- zbierka (verzia B) ----------
  // Po každej dokončenej jazde pribudne náhodný kúsok zo sveta dieťaťa; SET kúskov = jedna nálepka.
  // Kúsky sa neopakujú, kým dieťa nevyzbiera celú knižnicu sveta.
  function isB() { return store.variant === "B"; }
  var SET = 5; // rodič 20. 12. 2026: 5 jázd na nálepku (asi 2 až 3 dni)
  var LIB = {
    doprava: "🚗 🚕 🚙 🚌 🚎 🏎️ 🚓 🚑 🚒 🚐 🛻 🚚 🚛 🚜 🏍️ 🛵 🚲 🛴 🛹 🚂 🚆 🚇 🚊 🚝 🚄 🚞 🚋 ✈️ 🛩️ 🚁 🚀 🛸 ⛵ 🚤 🛳️ ⛴️ 🚢 🛶 🚠 🚡 🪂 🛺".split(" "),
    zvirata: "🐴 🐶 🐱 🐰 🦊 🐻 🐼 🐨 🦁 🐯 🐮 🐷 🐸 🐵 🐔 🐥 🦆 🦉 🐺 🐝 🐞 🦋 🐌 🐢 🦎 🐙 🦀 🐬 🐳 🐠 🦈 🦓 🦒 🐘 🦛 🦏 🐪 🦘 🐿️ 🦔 🐧 🦩 🦜 🐑 🐐".split(" "),
    pohadka: "👑 🏰 🐉 🦄 🧚 🧙 🧜 🧞 🧝 👸 🤴 🐸 🪄 🔮 💎 🗝️ 🌹 🦢 🐺 🧸 🎠 🕯️ 🧹 🎩 🌟 🌈 🍄 🏹 🛡️ 👠 🎃 🐭 🪞 🦉 🍯 🫖 🎻 ⭐ 🐈".split(" ")
  };
  function coll() {
    var c = store.coll || (store.coll = {});
    if (!c.got) c.got = []; if (!c.sets) c.sets = []; if (!c.used) c.used = {};
    if (R.convert > 0) { // rozkreslená nálepka zo starej verzie = toľko obrázkov v zbierke
      var lib = LIB[WORLDS[store.world] ? store.world : "doprava"];
      while (R.convert > 0 && c.got.length < SET - 1) { var e = lib[(Math.random() * lib.length) | 0]; if (c.got.indexOf(e) < 0) c.got.push(e); R.convert--; }
      R.convert = 0; save();
    }
    if (c.got.length >= SET) { c.sets.push(c.got.slice(0, SET)); c.got = c.got.slice(SET); }
    return c;
  }
  function collect() { // volá sa po dokončení jazdy vo verzii B; vráti index novej nálepky alebo -1
    var c = coll(), w = WORLDS[store.world] ? store.world : "doprava", lib = LIB[w], used = c.used[w] || (c.used[w] = []);
    var pool = lib.filter(function (e) { return used.indexOf(e) < 0 && c.got.indexOf(e) < 0; });
    if (!pool.length) { used.length = 0; pool = lib.filter(function (e) { return c.got.indexOf(e) < 0; }); }
    var e = pool[(Math.random() * pool.length) | 0];
    used.push(e); c.got.push(e); S.collNew = e; S.collFull = null; S.grewFrom = -1;
    if (c.got.length < SET) { save(); return -1; }
    S.collFull = c.got.slice(); c.sets.push(c.got.slice()); c.got = [];
    if (R.stickers < R.goal) {
      var at = R.stickers; (R.sets || (R.sets = []))[at] = S.collFull.slice(); stickerAt(at); // obrázok aj 5 obrázkov misie ostanú pri nálepke
      R.stickers++; stickerAt(at); save(); return at;
    }
    save(); return -1;
  }
  function collHtml(win) {
    var c = coll(), items = win && S.collFull ? S.collFull : c.got, slots = "";
    for (var i = 0; i < SET; i++) {
      var e = items[i], fresh = win && e && e === S.collNew;
      slots += e ? '<button type="button" class="slot-c has' + (fresh ? " fresh" : "") + '" data-act="collPic" data-e="' + e + '" aria-label="' + esc(t("collZoom")) + '">' + e + "</button>"
        : '<span class="slot-c"></span>';
    }
    var head = win && S.collFull ? t("collDone") : win ? t("collNew") : t("collTitle");
    return '<section class="coll' + (win && S.collFull ? " full" : "") + '"><div class="coll-head"><strong>' + esc(head) + "</strong><span>" +
      esc(t("collCount", { a: win && S.collFull ? SET : c.got.length, b: SET })) + "</span></div>" +
      '<div class="slots-c">' + slots + "</div>" + (win ? "" : '<p class="how">' + esc(t("collHow")) + "</p>") + "</section>"; // hotové zbierky ukazuje tabuľka nálepiek (rodič 20. 12. 2026)
  }

  // ---------- týždeň, trasa, „Umím…“, gratulácia ----------
  function dayKey(d) { d = d || new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function markDay() {
    var k = dayKey();
    if (store.days.indexOf(k) < 0) { store.days.push(k); store.days = store.days.slice(-90); save(); }
  }
  function weekHtml() { // tichý prehľad pre rodiča: odcvičené dni tohto týždňa, bez série
    var now = new Date(), mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
    var names = t("weekDays").split(" "), cells = "", n = 0;
    for (var i = 0; i < 7; i++) {
      var d = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i), k = dayKey(d), has = store.days.indexOf(k) >= 0;
      if (has) n++;
      cells += '<span class="day' + (has ? " has" : "") + (k === dayKey(now) ? " today" : "") + '"><b>' + (has ? world().day : "") + "</b>" + esc(names[i]) + "</span>";
    }
    var dni = n === 1 ? t("den1") : n < 5 ? t("den2") : t("den5");
    return '<section class="week" aria-label="' + esc(t("week")) + '"><div class="days">' + cells + "</div>" +
      "<p>" + esc(n ? t("weekCount", { n: n, dni: dni }) : t("weekCount0")) + "</p></section>";
  }
  // Šablóna trasy (kuriér, vlak, lietadlo): vozidlo, texty a zastávky z content.js. Rodič môže
  // pri každej prepísať zastávky; každá si pamätá, kde vozidlo stojí.
  // Kuriér má zastávky a pozíciu na pôvodnom mieste (route, trip), aby sa nestratil starý postup.
  function routeKind() { return L().ui.routes[store.routeKind] ? store.routeKind : "kuryr"; }
  function routeT() { return L().ui.routes[routeKind()]; }
  function ownStops() {
    var k = routeKind();
    return (k === "kuryr" ? store.route && store.route[store.lang] : (store.routes || {})[store.lang + "/" + k]) || "";
  }
  function setOwnStops(v) {
    var k = routeKind();
    if (k === "kuryr") { store.route = store.route || {}; store.route[store.lang] = v; }
    else store.routes[store.lang + "/" + k] = v;
  }
  function trip() { var k = routeKind(); return (k === "kuryr" ? store.trip : store.trips[k]) || 0; }
  // Rodič 20. 12. 2026: aby dieťa nejazdilo každý deň po tých istých zastávkach, má každá trasa
  // viac liniek (ROUTE_LINES v content.js) a každý nový deň ide ďalšia, od prvej zastávky.
  // Vlastné zastávky od rodiča sa nestriedajú.
  function routeLines() {
    var x = (window.ROUTE_LINES || {})[routeKind()];
    x = x && (x[store.lang] || x.cs);
    return x && x.length > 1 && !ownStops() ? x : null;
  }
  function lineNow() { // { i: číslo linky, start: kde sa na nej začalo }; nový deň = ďalšia linka
    var ls = routeLines();
    if (!ls) return null;
    var all = store.lines || (store.lines = {}), k = routeKind(), s = all[k], d = today();
    if (!s) s = all[k] = { day: d, i: 0, start: 0 }; // prvý deň: doterajšia trasa aj poloha ostanú
    else if (s.day !== d) { s.day = d; s.i = (s.i + 1) % ls.length; s.start = trip(); save(); }
    s.i = s.i % ls.length;
    return s;
  }
  function tripPos() { var s = lineNow(); return trip() - (s ? s.start : 0); } // poloha na dnešnej linke
  // Rodič 20. 12. 2026: na konečnej si dieťa vyberie, či chce novú trasu, alebo ísť späť.
  function endChoice() {
    var s = lineNow(), n = routeStops().length;
    if (!s || n < 2 || s.chose === trip()) return false;
    var at = tripAt(tripPos(), n);
    return at.i === n - 1 && !at.back && tripPos() > 0;
  }
  function endHtml() {
    if (!endChoice()) return "";
    return '<div class="route-end"><strong>' + esc(t("endTitle")) + "</strong>" +
      (S.view === "win" // rodič 20. 12. 2026: na víťaznej obrazovke voľba rovno spustí ďalšiu jazdu; zelená nová trasa, žltá späť, biela trať
        ? '<div class="route-end-btns"><button type="button" class="btn primary" data-act="newLine">' + esc(t("endNew")) + "</button>" +
          '<button type="button" class="btn primary firm" data-act="lineBack">' + esc(t("endBack")) + "</button>" +
          '<button type="button" class="btn ghost" data-act="map">' + esc(t("toMap")) + "</button></div></div>"
        : '<div class="route-end-btns"><button type="button" class="btn route-pick" data-act="newLine">' + esc(t("endNew")) + "</button>" +
          '<button type="button" class="btn route-pick" data-act="lineBack">' + esc(t("endBack")) + "</button></div></div>");
  }
  // Po voľbe na konečnej sa prekreslí len trasa, aby sa oslavy na víťaznej obrazovke neprehrali znova.
  function redrawRoute(fresh) {
    var old = document.querySelector(".route");
    if (!old) return render();
    var box = document.createElement("div");
    box.innerHTML = routeHtml(-1, S.view === "win");
    var nu = box.firstChild; old.replaceWith(nu);
    var tl = document.querySelector(".trip-line");
    if (tl && fresh) tl.textContent = fill(t("endNewLine"), { x: routeStops()[0] || "" });
    var v = nu.querySelector(".van"); if (v) vanTap(v);
  }
  function newLine() { var s = lineNow(), ls = routeLines(); s.i = (s.i + 1) % ls.length; s.start = trip(); s.chose = -1; save(); }
  function moveTrip() { var k = routeKind(); if (k === "kuryr") store.trip = trip() + 1; else store.trips[k] = trip() + 1; }
  function fill(s, vars) { return s.replace(/\{(\w+)\}/g, function (_, k) { return vars[k]; }); }
  function stopLabel(lab, x, y, up) { lab = cased(lab); // dlhý názov na dva riadky, aby sa nebil so susedným
    var at = lab.length > 9 ? lab.lastIndexOf(" ") : -1;
    if (at < 0) return '<text x="' + x + '" y="' + y + '" text-anchor="middle">' + esc(lab) + "</text>";
    return '<text x="' + x + '" y="' + (up ? y - 34 : y) + '" text-anchor="middle"><tspan x="' + x + '">' + esc(lab.slice(0, at)) +
      '</tspan><tspan x="' + x + '" dy="34">' + esc(lab.slice(at + 1)) + "</tspan></text>";
  }
  function routeStops() {
    var s = lineNow(), ls = s && routeLines();
    return (ownStops() || (ls ? ls[s.i] : routeT().stops)).split(",").map(function (x) { return x.trim(); }).filter(Boolean);
  }
  // Trasa kuriéra: po každej dokončenej jazde dodávka popojde o jednu zastávku.
  // Na konci trasy sa otočí a ide späť, ako autobus. Nezávisí od levelu.
  function tripAt(pos, n) {
    if (n < 2) return { i: 0, back: false };
    var c = 2 * (n - 1), k = pos % c;
    return k < n ? { i: k, back: k === n - 1 ? false : false } : { i: c - k, back: true };
  }
  function stopXY(i, n) { // dva rady: tam zľava doprava, potom zákruta a druhý rad sprava doľava
    var top = Math.ceil(n / 2), row = i < top ? 0 : 1, j = row ? i - top : i, cnt = row ? n - top : top;
    var span = 840, x = 80 + (cnt > 1 ? (span * j) / (Math.max(top, 2) - 1) : 0);
    if (row) x = 920 - (span * j) / (Math.max(top, 2) - 1);
    return [x, row ? 250 : 80];
  }
  // Na úzkom displeji (mobil na výšku) ide cesta hadom po dvoch zastávkach v rade, aby sa zmestila bez posúvania.
  function narrowRoute() { return window.innerWidth < 700; }
  function snakeXY(i) {
    var row = Math.floor(i / 2), col = i % 2;
    if (row % 2) col = 1 - col;
    return [col ? 445 : 175, 110 + row * 200, col];
  }
  // Cesta medzi radmi zatáča až za krajnými zastávkami, aby názvy nad zastávkami nestáli na koľajach.
  function roadPath(pts) {
    return pts.map(function (p, i) {
      var q = pts[i - 1];
      if (!q) return "M" + p[0] + " " + p[1];
      if (q[1] === p[1] || p[2] === undefined) return "L" + p[0] + " " + p[1];
      var cx = p[2] ? 590 : 30;
      return "L" + cx + " " + q[1] + " L" + cx + " " + p[1] + " L" + p[0] + " " + p[1];
    }).join(" ");
  }
  function vanY(y) { return y > 150 ? y - 26 : y + 84; } // dodávka stojí na opačnej strane cesty ako názov zastávky
  function routeHtml(fromPos, noTitle) { // fromPos >= 0: dodávka sa animovane presunie z tejto pozície na aktuálnu
    var stops = routeStops(), n = stops.length;
    if (!n) return "";
    var now = tripAt(tripPos(), n), rt = routeT(), nar = narrowRoute();
    var pts = stops.map(function (_, i) { return nar ? snakeXY(i) : stopXY(i, n); });
    // dodávka: na mobile stojí na ceste vedľa zastávky smerom dnu, inak pod/nad cestou
    // deti 20. 12. 2026: vozidlo stojí vždy za zastávkou, na úseku, ktorým prišlo (nie raz pred ňou a raz za ňou)
    var side = function (i) {
      var p = pts[i], pr = pts[now.back ? i + 1 : i - 1], nx2 = pts[now.back ? i - 1 : i + 1];
      if (i === 0 && tripPos() > 0) return 1; // po návrate na prvú zastávku: stojí na úseku, ktorým prišlo (cesta vľavo nepokračuje)
      if (pr && pr[1] === p[1]) return pr[0] < p[0] ? -1 : 1;
      if (nx2 && nx2[1] === p[1]) return nx2[0] > p[0] ? -1 : 1;
      return p[2] ? 1 : -1;
    };
    var vx = function (p, i) { return nar ? p[0] + side(i) * 100 : p[0]; }, vy = function (p) { return nar ? p[1] + 22 : vanY(p[1]); };
    var d = roadPath(pts);
    var lo = now.back ? now.i : 0, hi = now.back ? n - 1 : now.i;
    var dd = roadPath(pts.slice(lo, hi + 1));
    var dots = pts.map(function (p, i) {
      var cur = i === now.i, lab = stops[i], below = !nar && p[1] > 150;
      return '<g class="stopg' + (cur ? " cur" : "") + '"><circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (cur ? 20 : 14) + '"/>' +
        stopLabel(lab, p[0], below ? p[1] + 58 : p[1] - 34, !below) + "</g>";
    }).join("");
    var fi = fromPos >= 0 ? tripAt(fromPos, n).i : now.i, cur = pts[now.i], from = pts[fi];
    var nx = pts[now.back ? now.i - 1 : now.i + 1] || cur; // na konečnej sa pozerá tam, kam prišlo, nie späť
    // na zákrute (ďalšia zastávka je pod touto) sa vozidlo pozerá tam, kam práve išlo, nie späť
    var pv = pts[now.back ? now.i + 1 : now.i - 1];
    var right = nx[0] !== cur[0] ? nx[0] > cur[0] : pv && pv[0] !== cur[0] ? cur[0] > pv[0] : !!(nar ? !cur[2] : now.i < Math.ceil(n / 2)) !== now.back; // vozidlo sa otočí podľa smeru jazdy; emoji smerujú doľava, lietadlo šikmo doprava hore
    var turn = rt.look === "air" ? "rotate(" + (right ? 45 : -135) + " 0 -24)" : right ? "scale(-1 1)" : "";
    return '<section class="route look-' + rt.look + '" aria-label="' + esc(t("sRoute")) + '">' +
      (noTitle ? "" : '<p class="route-title">' + esc(endChoice() ? rt.e + " " + fill(t("endHere"), { x: stops[now.i] }) : fill(now.back || now.i === n - 1 ? rt.back : rt.now, { x: stops[now.i], y: stops[now.back || now.i === n - 1 ? 0 : n - 1] })) + "</p>") +
      '<div class="route-scroll" data-x="' + cur[0] + '"><svg viewBox="' + (nar ? "-10 10 640 " + (Math.ceil(n / 2) * 200 - 50) : "-50 -30 1100 400") + '"' + (nar ? ' class="narrow"' : "") + ' role="img">' +
      '<path class="road" d="' + d + '"/><path class="road-done" d="' + (dd || "M0 0") + '"/><path class="road-dash" d="' + d + '"/>' + dots +
      '<g class="van" data-act="van" role="button" tabindex="0" aria-label="' + esc(t("vanTap")) + '" data-x="' + vx(cur, now.i) + '" data-y="' + vy(cur) + '" style="transform:translate(' + vx(from, fi) + "px," + vy(from) + 'px)">' +
      '<circle class="van-hit" cx="0" cy="-22" r="62"/><g class="van-bob"><text x="0" y="0"' + (turn ? ' transform="' + turn + '"' : "") + ">" + rt.e + "</text></g></g>" +
      "</svg></div>" + endHtml() + "</section>";
  }
  var wasNarrow = narrowRoute();
  window.addEventListener("resize", function () {
    if (narrowRoute() === wasNarrow) return;
    wasNarrow = narrowRoute();
    if (S.view === "map" || S.view === "home") render();
  });
  function scrollRoute() { // na úzkom displeji je mapa širšia ako obrazovka: posuň ju k vozidlu
    var r = document.querySelector(".route-scroll"), svg = r && r.querySelector("svg");
    if (!r || r.scrollWidth <= r.clientWidth + 2) return;
    r.scrollLeft = ((+r.dataset.x + 50) / 1100) * svg.clientWidth - r.clientWidth / 2;
  }
  var winScroll = 0;
  function vanSound() {
    var look = routeT().look;
    sfx(look === "trail" ? hooves(0, 1.5, 0.55) : look === "magic" ? sparkle(0) : look === "air" ? [["noise", 0, 1.6, 500, 1500, 0.5]] : look === "rail" ? [["horn", 0, 0.5, [622, 740, 932], 0.4]] : [["horn", 0, 0.18, [392, 494], 0.4]]);
  }
  function vanTap(g) { // rodič 20. 12. 2026: ťuknutie na vozidlo na trase niečo urobí (len mimo čítania)
    var b = g.querySelector(".van-bob");
    if (!b) return;
    vanSound(); track("vozidlo", { trasa: routeKind(), kde: S.view });
    b.classList.remove("hop"); void b.getBoundingClientRect(); b.classList.add("hop");
  }
  // Nový obrázok do zbierky najprv vyskočí veľký v strede a potom odletí na svoje miesto (rodič 20. 12. 2026).
  function popNew() {
    if (S.view !== "win" || !S.collNew || S.popped === S.winSeed || S.newSticker >= 0) return 0; // pri novej nálepke je hviezdou nálepka hore
    S.popped = S.winSeed;
    var slot = document.querySelector(".coll .slot-c.fresh");
    if (!slot) return 0;
    if (calm) return 0;
    slot.classList.add("waiting");
    var p = document.createElement("div");
    p.className = "coll-pop"; p.setAttribute("aria-hidden", "true"); p.textContent = S.collNew;
    document.body.appendChild(p);
    setTimeout(function () { sfx(sparkle(0)); }, 250);
    setTimeout(function () {
      var c = slot.getBoundingClientRect(); // miesto v zbierke musí byť na očiach, inak dieťa nevidí, kam obrázok patrí
      if (S.newSticker < 0 && (c.top < 0 || c.bottom > innerHeight)) slot.closest(".coll").scrollIntoView({ block: "center" }); // pri novej nálepke ostať hore pri nej
      // stred obrázka je pevne v strede obrazovky (left 50 %, top 42 %), veľkosť bez práve bežiacej animácie
      var r = slot.getBoundingClientRect();
      p.style.transform = "translate(" + (r.left + r.width / 2 - innerWidth / 2) + "px," + (r.top + r.height / 2 - innerHeight * 0.42) + "px) scale(" + (r.height * 0.8 / p.offsetHeight).toFixed(3) + ")";
      p.classList.add("fly");
    }, 1300);
    setTimeout(function () { p.remove(); slot.classList.remove("waiting"); play([[880, 0, 0.12, "sine"], [1320, 0.08, 0.2, "sine"]]); }, 1950);
    return 1;
  }
  function zoomPic(e) { // ťuknutie na obrázok v zbierke: zväčší sa a ozve sa; ďalšie ťuknutie ho zavrie
    var z = document.createElement("button");
    z.type = "button"; z.className = "zoom"; z.setAttribute("aria-label", t("close"));
    z.innerHTML = '<span class="zoom-pic">' + e + "</span>";
    z.addEventListener("click", function () { z.remove(); });
    document.body.appendChild(z);
    z.focus();
    sfx(sparkle(0));
    setTimeout(function () { if (z.isConnected) z.remove(); }, 2600);
  }
  // Nová nálepka = veľká oslava (rodič 20. 12. 2026): nálepka narastie uprostred, fanfáry a výbuchy; aj z komiksu.
  function stickerParty(e) {
    scrollTo(0, 0);
    var z = document.createElement("div");
    z.className = "sticker-party"; z.setAttribute("aria-hidden", "true");
    z.innerHTML = '<span class="zoom-pic">' + e + '</span><strong>' + esc(t("newSticker")) + "</strong>";
    document.body.appendChild(z);
    fanfare(); sfx([["thud", 0, 0.8]].concat(sparkle(0.5), sparkle(1.0)));
    if (!calm) { blink(0.4); shake("shake", 500); burst(innerWidth / 2, innerHeight * 0.42, 150, 12);
      var n = 0, tm = setInterval(function () { if (++n > 4 || !z.isConnected) return clearInterval(tm); burst(innerWidth * (0.2 + Math.random() * 0.6), innerHeight * (0.2 + Math.random() * 0.4), 90, 10); }, 450); }
    var close = function () { if (z.isConnected) { z.classList.add("out"); setTimeout(function () { z.remove(); }, 400); } };
    z.addEventListener("click", close); setTimeout(close, 2800);
  }
  function moveVan() { // po vykreslení víťaznej obrazovky dodávka prejde na novú zastávku
    var v = document.querySelector(".route .van");
    if (!v) return;
    function go() {
      if (!v.isConnected) return;
      v.style.transform = "translate(" + v.dataset.x + "px," + v.dataset.y + "px)";
      vanSound();
      var ln = lineNow();
      if (endChoice() && ln && ln.party !== trip()) { // oslava konečnej až keď je „Konečná!“ na očiach (nie súbežne s oslavou nálepky)
        var endEl = document.querySelector(".route-end");
        if (endEl && "IntersectionObserver" in window) {
          var io = new IntersectionObserver(function (es) {
            if (!es[0].isIntersecting || S.view !== "win") return;
            io.disconnect(); if (ln.party === trip()) return;
            ln.party = trip(); save(); setTimeout(finale, 500);
          }, { threshold: 0.6 });
          setTimeout(function () { if (S.view === "win") io.observe(endEl); }, S.newSticker >= 0 ? 3500 : 0);
        } else { ln.party = trip(); save(); setTimeout(finale, 700); }
      }
    }
    // Rodič 19. 12. 2026: po „Super!“ sa obrazovka sama posunie k trase a až tam vozidlo popojde,
    // aby to bolo vidieť bez posúvania prstom.
    var userMoved = false, mark = function () { userMoved = true; };
    addEventListener("touchmove", mark, { once: true, passive: true }); addEventListener("wheel", mark, { once: true, passive: true });
    setTimeout(function () {
      removeEventListener("touchmove", mark); removeEventListener("wheel", mark);
      if (S.view !== "win" || !v.isConnected) return;
      var route = v.closest(".route"), aim = route.querySelector(".route-end") || route.querySelector(".stopg.cur") || v, r = aim.getBoundingClientRect();
      if (userMoved || S.newSticker >= 0 || (r.top >= innerHeight * 0.15 && r.bottom <= innerHeight * 0.7)) return go(); // rodič posúva sám, alebo je zastávka už na očiach
      if (route.getBoundingClientRect().height <= innerHeight - 20) aim = route; // celá trasa sa zmestí: ukáž ju celú
      var done = false, once = function () { if (done) return; done = true; winScroll = 0; removeEventListener("scrollend", once); if (S.view === "win") setTimeout(go, 150); };
      winScroll = 1;
      addEventListener("scrollend", once); // vozidlo sa pohne, až keď posun dobehne
      aim.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "center" });
      setTimeout(once, calm ? 100 : 1100);
    }, S.newSticker >= 0 && S.partied !== S.winSeed ? (S.partied = S.winSeed, stickerParty(stickerAt(S.newSticker)), 3300) : popNew() ? 2300 : 1800);
  }
  function canDoHtml(lv) {
    var line = (L().ui.canDo || {})[lv.base || lv.id];
    if (!line) return "";
    var picks = [], dull = [];
    // deti 20. 12. 2026: radšej ukázať príklady, ktorými sa dá pochváliť, nie 9 − 9 = 0 alebo 3 + 0
    var boring = function (it) { var q = it[2] && it[2].q ? mathText(it[2].q) : ""; return /(^|\D)(\d+) − \2(\D|$)|[+−] 0(\D|$)|(^|\D)0 \+|= 0$/.test(q); };
    S.order.forEach(function (it, k) { if (S.done[k] && !S.missed[k] && !extraItem(it) && itemLevel(it) === lv.id) (boring(it) ? dull : picks).push(it); });
    picks = picks.concat(dull).slice(0, 3);
    return '<section class="cando"><span class="cando-title">' + esc(t("canDoTitle")) + "</span><strong>" + esc(line) + "</strong>" +
      (picks.length ? '<span class="cando-words">' + picks.map(function (it) { return it[2] && it[2].q ? mathText(it[2].q) : it[2] && it[2].q2 ? G2.text(it) : cased(plain(it)); }).filter(Boolean).map(function (s) { return "<span>" + esc(s) + "</span>"; }).join("") + "</span>" : "") +
      "</section>";
  }
  function askPrizeHtml() { // po prvej nálepke sa appka rodiča raz spýta, či chce za plnú tabuľku niečo sľúbiť
    if (prize() || R.asked || S.newSticker < 0) return "";
    R.asked = true; save();
    return '<section class="ask-prize"><p>' + esc(t("askPrize")) + '</p><button class="btn ghost" data-act="setPrize">' + esc(t("askPrizeBtn")) + "</button></section>";
  }
  function certHtml(full) { // gratulácia, ktorá sa dá vytlačiť a nalepiť vedľa papierovej tabuľky
    var date = new Date().toLocaleDateString(store.lang === "sk" ? "sk-SK" : "cs-CZ", { day: "numeric", month: "long", year: "numeric" });
    var e = full ? "🏆" : stickerAt(S.newSticker);
    return '<section class="cert' + (full ? " full" : "") + '"><div class="cert-pic">' + e + "</div>" +
      "<h2>" + esc(full ? t("certFull", { name: store.name }) : t("certSticker", { name: store.name })) + "</h2>" +
      "<p>" + esc(full ? (prize() ? t("certFullSub", { x: prize() }) : t("certFullNo")) : t("certStickerSub", { n: SET, jizd: plural(SET) })) + "</p>" +
      '<p class="cert-date">' + esc(date) + "</p>" +
      // tlačiť sa dá len plná tabuľka; jednotlivú nálepku nie (rodič 20. 12. 2026: nevidí v tom hodnotu)
      (full ? '<button class="btn ghost" data-act="print">' + esc(t("print")) + "</button>" : "") + "</section>";
  }

  // ---------- ikony ----------
  var IC = {
    yes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 13l5.5 5.5L20 6.5"/></svg>',
    no: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4.2" stroke-linecap="round" aria-hidden="true"><path d="M5.5 5.5l13 13M18.5 5.5l-13 13"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    fwd: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.5" r=".6" fill="currentColor"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  };

  // ---------- obrazovky ----------
  function render() {
    document.documentElement.lang = store.lang;
    // Písmo VELKÁ platí pre celú appku (prvák iné písmená ešte nepozná), nielen pre čítané slová.
    document.documentElement.classList.toggle("caps", !!store.caps);
    document.documentElement.dataset.world = WORLDS[store.world] ? store.world : "doprava";
    app.className = "view-" + S.view;
    document.title = store.name ? t("appName", { name: store.name }) : t("appTitle");
    if (S.view === "intro") renderIntro();
    else if (S.view === "welcome") renderWelcome();
    else if (S.view === "home") renderHome();
    else if (S.view === "map") renderMap();
    else if (S.view === "play") renderPlay();
    else if (S.view === "comics") renderComics();
    else if (S.view === "comic") renderComic();
    else if (S.view === "stories") renderStories();
    else { renderWin(); moveVan(); }
    // Rozbehnutý posun víťaznej obrazovky nesmie dobehnúť na ďalšej obrazovke.
    if (S.view !== "win" && (winScroll || S.lastView === "win")) { // z víťaznej obrazovky vždy začať hore
      winScroll = 0;
      var top = function () { window.scrollTo({ top: 0, behavior: "instant" }); };
      top(); setTimeout(top, 60); setTimeout(top, 250); // plynulý posun v prehliadači môže ešte chvíľu dobiehať
    }
    scrollRoute();
    fitMath();
    // na šírku: pri príchode na trať posunúť tak, aby bolo vidno level „Jedeme sem“ (rozhodol rodič 19. 12. 2026)
    if (S.view === "map" && S.lastView !== "map" && window.matchMedia("(orientation: landscape) and (max-height: 540px)").matches) {
      var nx = app.querySelector(".station.next");
      if (nx && nx.getBoundingClientRect().bottom > window.innerHeight) window.scrollTo(0, Math.max(0, nx.getBoundingClientRect().top + window.scrollY - 70));
    }
    S.lastView = S.view;
    tell("render");
  }

  // Uvítanie pri prvom spustení: meno a nepovinné posledné prebraté písmeno. Uloží sa až po „Začít“.
  // Úvod pri prvej návšteve (rodič 20. 12. 2026): 3 posuvné karty pre rodiča, princípy a motivácia, s obrázkami
  // a minimom textu. Normálnym písmom, lebo ich číta rodič. Znova sa dá pustiť z Průvodce (ⓘ).
  // Vlastné kreslené obrázky úvodu (rodič 20. 12. 2026: emoji z iPhonu pôsobia lacno). Ploché farby, tmavý obrys.
  var O = 'stroke="#24324f" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"';
  var IA = {
    van: '<svg viewBox="0 0 120 84"><g ' + O + ' stroke-width="3"><path d="M8 60V26q0-9 9-9h58q6 0 10 5l19 21q4 4 4 10v7q0 4-4 4H12q-4 0-4-4z" fill="#ffd23f"/>' +
      '<path d="M81 24l15 17H81z" fill="#bfe6ff"/><rect x="18" y="25" width="22" height="15" rx="3" fill="#bfe6ff"/><rect x="47" y="25" width="25" height="15" rx="3" fill="#bfe6ff"/></g>' +
      '<rect x="10" y="47" width="96" height="6" fill="#ff6b6b"/><path d="M76 26v32" stroke="#24324f" stroke-width="2.5"/><circle cx="103" cy="52" r="3.5" fill="#fff6c2" stroke="#24324f" stroke-width="2"/><g ' + O + ' stroke-width="3"><circle cx="33" cy="66" r="11" fill="#4a5568"/><circle cx="88" cy="66" r="11" fill="#4a5568"/></g>' +
      '<circle cx="33" cy="66" r="4" fill="#fff"/><circle cx="88" cy="66" r="4" fill="#fff"/></svg>',
    princess: '<svg viewBox="0 0 80 110"><g ' + O + ' stroke-width="3">' +
      '<path d="M22 44q-2-30 18-30q20 0 18 30l3 22q-21 8-42 0z" fill="#a0622d"/>' +
      '<path d="M40 60q-10 0-12 10L15 104q25 7 50 0L52 70q-2-10-12-10z" fill="#ff8fc7"/>' +
      '<path d="M30 74q10 4 20 0" fill="none"/><path d="M22 92q18 6 36 0" fill="none"/>' +
      '<circle cx="29" cy="64" r="6.5" fill="#ffb6dc"/><circle cx="51" cy="64" r="6.5" fill="#ffb6dc"/>' +
      '<rect x="36" y="50" width="8" height="10" fill="#ffd9b8"/>' +
      '<circle cx="40" cy="40" r="13" fill="#ffd9b8"/>' +
      '<path d="M27 38q1-13 13-13q12 0 13 13q-7-6-13-5q-6-1-13 5z" fill="#a0622d"/>' +
      '<path d="M30 24l2-11 5 6 3-8 3 8 5-6 2 11z" fill="#ffd23f"/>' +
      '<circle cx="26" cy="80" r="3.5" fill="#ffd9b8"/><circle cx="54" cy="80" r="3.5" fill="#ffd9b8"/></g>' +
      '<path d="M27 70q-2 5-1 10M53 70q2 5 1 10" stroke="#ffd9b8" stroke-width="4" fill="none" stroke-linecap="round"/>' +
      '<circle cx="40" cy="16" r="2" fill="#ff6b6b"/>' +
      '<circle cx="35.5" cy="41" r="2.1" fill="#24324f"/><circle cx="44.5" cy="41" r="2.1" fill="#24324f"/>' +
      '<path d="M36 46q4 3 8 0" stroke="#24324f" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
      '<circle cx="31.5" cy="45" r="2.4" fill="#ff9fb0"/><circle cx="48.5" cy="45" r="2.4" fill="#ff9fb0"/></svg>',
    train: '<svg viewBox="0 0 150 86"><g ' + O + ' stroke-width="3">' +
      '<rect x="84" y="34" width="60" height="36" rx="6" fill="#4b8bf5"/><rect x="92" y="41" width="16" height="13" rx="3" fill="#bfe6ff"/><rect x="118" y="41" width="16" height="13" rx="3" fill="#bfe6ff"/>' +
      '<path d="M6 70V40q0-6 6-6h30V16h26v54z" fill="#ff6b6b"/><rect x="46" y="22" width="18" height="16" rx="3" fill="#bfe6ff"/>' +
      '<path d="M14 34V20h10v14" fill="#4a5568"/><path d="M6 70h72" fill="none"/><path d="M78 58h6" fill="none"/>' +
      '<circle cx="22" cy="72" r="9" fill="#4a5568"/><circle cx="56" cy="72" r="9" fill="#4a5568"/><circle cx="100" cy="72" r="8" fill="#4a5568"/><circle cx="128" cy="72" r="8" fill="#4a5568"/>' +
      '<circle cx="6" cy="56" r="4" fill="#fff6c2"/></g>' +
      '<circle cx="22" cy="72" r="3" fill="#fff"/><circle cx="56" cy="72" r="3" fill="#fff"/><circle cx="100" cy="72" r="3" fill="#fff"/><circle cx="128" cy="72" r="3" fill="#fff"/>' +
      '<g fill="#fff" stroke="#24324f" stroke-width="2.5" vector-effect="non-scaling-stroke"><circle cx="20" cy="11" r="5"/><circle cx="30" cy="5" r="4"/></g></svg>',
    car: '<svg viewBox="0 0 110 70"><g ' + O + ' stroke-width="3"><path d="M6 52V40q0-6 7-7l14-3 12-14q4-4 10-4h22q6 0 10 5l11 14 10 2q6 1 6 8v11q0 3-3 3H9q-3 0-3-3z" fill="#4cc38a"/>' +
      '<path d="M34 31l9-11q2-2 5-2h10v13z" fill="#bfe6ff"/><path d="M64 18h7q3 0 5 3l7 10H64z" fill="#bfe6ff"/>' +
      '<circle cx="28" cy="56" r="10" fill="#4a5568"/><circle cx="84" cy="56" r="10" fill="#4a5568"/><circle cx="101" cy="44" r="3" fill="#fff6c2"/></g>' +
      '<circle cx="28" cy="56" r="3.5" fill="#fff"/><circle cx="84" cy="56" r="3.5" fill="#fff"/></svg>',
    city: '<svg viewBox="0 0 400 120" preserveAspectRatio="xMidYMax meet"><g ' + O + ' stroke-width="2.5" opacity=".9">' +
      '<rect x="8" y="58" width="44" height="62" fill="#dfe8fb"/><rect x="52" y="38" width="36" height="82" fill="#e9eefc"/>' +
      '<path d="M150 120V44h14V30h12v14h12V30h12v14h14v76z" fill="#f3e7ff"/><path d="M176 30V8" fill="none"/><path d="M176 8l18 6-18 6z" fill="#ff6b6b"/>' +
      '<path d="M200 120V54l14-18 14 18v66z" fill="#f3e7ff"/>' +
      '<path d="M96 120V70l20-16 20 16v50z" fill="#fff1d6"/><rect x="250" y="48" width="40" height="72" fill="#e9eefc"/><rect x="290" y="66" width="46" height="54" fill="#dfe8fb"/><path d="M342 120V76l22-14 22 14v44z" fill="#fff1d6"/></g>' +
      '<g fill="#fff">' + [[18,68],[34,68],[18,86],[34,86],[60,50],[74,50],[60,68],[74,68],[60,86],[74,86],[258,60],[274,60],[258,80],[274,80],[300,78],[318,78],[300,96],[318,96]].map(function (w) { return '<rect x="' + w[0] + '" y="' + w[1] + '" width="9" height="11" rx="2"/>'; }).join("") + "</g>" +
      '<path d="M168 120v-22q8-10 16 0v22" fill="#a0622d" stroke="#24324f" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg>',
    star: '<svg viewBox="0 0 100 100"><path d="M50 8l12 26 28 3-21 19 6 28-25-14-25 14 6-28L10 37l28-3z" fill="#ffd23f" ' + O + ' stroke-width="3"/></svg>',
    note: '<svg viewBox="0 0 100 100"><g ' + O + ' stroke-width="3"><path d="M41 72V24l36-9v49" fill="none"/><ellipse cx="29" cy="74" rx="13" ry="10" fill="#7c5cff"/><ellipse cx="65" cy="66" rx="13" ry="10" fill="#7c5cff"/></g></svg>',
    balloon: '<svg viewBox="0 0 100 100"><g ' + O + ' stroke-width="3"><path d="M50 72q-6 10 4 22" fill="none"/><ellipse cx="50" cy="38" rx="24" ry="30" fill="#ff6b6b"/><path d="M45 67h10l-5 7z" fill="#ff6b6b"/></g><ellipse cx="41" cy="27" rx="5" ry="9" fill="#fff" opacity=".55"/></svg>',
    rocket: '<svg viewBox="0 0 100 100"><g transform="rotate(35 50 50)" ' + O + ' stroke-width="3"><path d="M40 70q10 24 20 0z" fill="#ffb03b"/><path d="M50 8q16 14 16 40v22H34V48q0-26 16-40z" fill="#fff"/>' +
      '<circle cx="50" cy="40" r="7" fill="#7fc8ff"/><path d="M34 54l-13 17h13zM66 54l13 17H66z" fill="#ff6b6b"/></g></svg>',
    burst: '<svg viewBox="0 0 100 100"><path d="M50 6l8 26 24-14-10 26 26 6-26 8 12 24-24-12-10 26-8-26-24 12 12-24-26-8 26-6-10-26 24 14z" fill="#ff8a3d" ' + O + ' stroke-width="3"/><circle cx="50" cy="50" r="12" fill="#ffd23f"/></svg>',
    sparkle: '<svg viewBox="0 0 100 100"><path d="M50 8q7 35 42 42q-35 7-42 42q-7-35-42-42q35-7 42-42z" fill="#ffd23f" ' + O + ' stroke-width="3"/></svg>',
    speaker: '<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z" fill="#2f62d0" ' + O + ' stroke-width="2"/><path d="M15.5 8.5q2.6 3.5 0 7M18.5 5.5q5.5 6.5 0 13" stroke="#24324f" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
    map: '<svg viewBox="0 0 24 24"><path d="M2.5 6l6-2.5 7 2.5 6-2.5v15l-6 2.5-7-2.5-6 2.5z" fill="#9fd88a" ' + O + ' stroke-width="2"/><path d="M8.5 3.5v15M15.5 6v15" stroke="#24324f" stroke-width="2"/><circle cx="12" cy="11" r="2.2" fill="#ff6b6b"/></svg>',
    bookR: '<svg viewBox="0 0 24 24"><path d="M5 3h12a2 2 0 0 1 2 2v16H7a2 2 0 0 1-2-2z" fill="#ff6b6b" ' + O + ' stroke-width="2"/><path d="M5 19a2 2 0 0 1 2-2h12" fill="none" stroke="#24324f" stroke-width="2"/><path d="M9 7h6" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>',
    bookG: '<svg viewBox="0 0 24 24"><path d="M5 3h12a2 2 0 0 1 2 2v16H7a2 2 0 0 1-2-2z" fill="#4cc38a" ' + O + ' stroke-width="2"/><path d="M5 19a2 2 0 0 1 2-2h12" fill="none" stroke="#24324f" stroke-width="2"/><path d="M9 7h6" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>',
    stop: '<svg viewBox="0 0 24 24"><path d="M12 11v11" stroke="#24324f" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="7" r="5.5" fill="#2f62d0" ' + O + ' stroke-width="2"/><path d="M9 7h6" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>',
    sticker: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="#fff" ' + O + ' stroke-width="3"/><circle cx="50" cy="50" r="35" fill="#ffd23f"/>' +
      '<path d="M50 26l7 15 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2z" fill="#fff" ' + O + ' stroke-width="3"/><path d="M80 72q-12 2-14 14" fill="#e9eef7" ' + O + ' stroke-width="3"/></svg>',
    gift: '<svg viewBox="0 0 24 24"><g ' + O + ' stroke-width="2"><rect x="4" y="10" width="16" height="11" rx="1.5" fill="#ff6b6b"/><rect x="3" y="7" width="18" height="4" rx="1.2" fill="#ff8fa0"/>' +
      '<path d="M12 7v14" stroke-width="2" stroke="#ffd23f"/><path d="M12 7q-6-6-6 0zM12 7q6-6 6 0z" fill="#ffd23f"/></g></svg>'
  };
  IA.bubble = '<svg viewBox="0 0 24 24"><path d="M4 5h16a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 20 17h-9l-5 4v-4H4a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 4 5z" fill="#fff" ' + O + ' stroke-width="2"/><path d="M7 10h10M7 13h6" stroke="#24324f" stroke-width="2" stroke-linecap="round"/></svg>';
  IA.print = '<svg viewBox="0 0 24 24"><g ' + O + ' stroke-width="2"><rect x="6" y="3" width="12" height="6" fill="#fff"/><rect x="3" y="9" width="18" height="8" rx="2" fill="#9fb4d9"/><rect x="6" y="14" width="12" height="7" fill="#fff"/></g><path d="M8.5 17h7M8.5 19h5" stroke="#24324f" stroke-width="1.6" stroke-linecap="round"/></svg>';
  var CHIP_ICON = { "🔊": "speaker", "🗺️": "map", "📕": "bookR", "📗": "bookG", "🚏": "stop", "🎁": "gift", "💬": "bubble", "🖨️": "print" };
  function iaSvg(k, cls, tag) { tag = tag || "i"; return "<" + tag + ' class="ia-svg ' + (cls || "") + '" aria-hidden="true">' + IA[k] + "</" + tag + ">"; }
  function introFive() { var p = LIB[store.world] || LIB.doprava; return (typeof p === "string" ? p.split(" ") : p).slice(0, 5); }
  function introSticker() { // nálepka nesmie vyzerať ako ďalší obrázok ani ako vozidlo
    var five = introFive(); return world().stickers.filter(function (e) { return five.indexOf(e) < 0 && e !== routeT().e; })[0] || "⭐";
  }
  function introArt(kind) {
    if (kind === "read") return '<div class="ia-read"><div class="ia-word"><span class="a s1">LO</span><i>-</i><span class="b s2">PA</span><i>-</i><span class="a s3">TA</span></div>' +
      '<div class="ia-sum">3 + <b><s>?</s><u>5</u></b> = 8</div>' + // rodič 20. 12. 2026: knihy sa naskladajú, slabiky naskočia, príklad sa doplní
      '<span class="ia-books bl" aria-hidden="true"><i class="k1"></i><i class="k2"></i><i class="k3"></i></span>' +
      '<span class="ia-books br" aria-hidden="true"><i class="k1"></i><i class="k2"></i><i class="k3"></i></span>' +
"</div>";
    if (kind === "demo") { // rodič 20. 12. 2026: príklad, ťuk, ✓ a potom skutočná oslava z appky cez celú obrazovku (otras, vozidlo, zvuk)
      return '<div class="ia-demo" aria-hidden="true">' +
        '<div class="dm dmA"><div class="dm-sum"><span>3</span><span>+</span><span>5</span><span>=</span><span class="dm-box"><b>8</b></span></div>' +
        '<div class="dm-keys"><i>6</i><i>7</i><i class="k8">8<em class="dm-tap"></em></i><i>9</i></div><span class="dm-ok">✓</span></div></div>';
    }
    if (kind === "comic") { // rodič 21. 12. 2026: komiks v zozname, ťuk na „PDF na tisk“, stiahne sa a cez celé okno vyskočia 2 skutočné strany komiksu
      var im = function (n, cls) { return '<img class="' + cls + '" src="komiks/nahled/zlaty-klic-' + n + '.webp" alt="" decoding="async">'; };
      return '<div class="ia-live ia-comic" aria-hidden="true">' +
        '<div class="cm-card"><span class="cm-cover">' + im("obalka", "cm-img") + '<b>ZLATÝ KLÍČ</b></span>' +
        '<span class="cm-side"><b class="cm-t">Kurýr Adam</b><span class="cm-btn"><i class="cm-ar">⬇</i> ' + esc(t("comicPdf")) + '<em class="cm-tap"></em><s class="cm-bar"></s></span></span></div>' +
        im(2, "cm-pg pg2") + im(1, "cm-pg pg1") + "</div>";
    }
    if (kind === "goal") { // rodič 20. 12. 2026: živá ukážka ako v appke – auto ide po zastávkach, v cieli nálepka letí na tabuľku, 10 nálepiek = darček
      var names = L().ui.intro.stops || ["Zličín", "Anděl", "Můstek", "Letná", "Háje"], stops = "", cells = "";
      names.forEach(function (x, k) { stops += '<span class="gl-st gl-st' + k + '" style="left:' + (10 + k * 20) + '%"><i></i><em>' + esc(x) + "</em></span>"; });
      for (var c = 0; c < 10; c++) cells += '<span class="gl-cell' + (c < 3 ? " has" : c === 3 ? " nx" : "") + '" style="left:' + (18 + (c % 5) * 11) + "%;top:" + (c < 5 ? 65 : 86) + '%">' + (c < 4 ? iaSvg("sticker", "", "span") : "") + "</span>";
      return '<div class="ia-live" aria-hidden="true"><span class="gl-line"></span><span class="gl-done"></span><span class="gl-dash"></span>' + stops +
        '<span class="gl-van">' + iaSvg("van", "", "span") + "</span>" +
        '<span class="gl-dim"></span>' +
        '<span class="gl-tray"></span>' + cells + '<span class="gl-gift">' + iaSvg("gift", "", "span") + "</span>" +
        '<span class="gl-fly">' + iaSvg("sticker", "", "span") + "</span></div>";
    }
    if (kind === "goal-old") {
      var st = introSticker();
      return '<div class="ia-goal"><div class="ia-route"><span class="ia-line"></span><i class="on"></i><i class="on"></i><i></i><i></i><i></i>' +
        iaSvg("sticker", "ia-stk sm", "span") + iaSvg("van", "ia-veh ia-veh-svg", "span") + "</div>" +
        '<div class="ia-mis"><span class="ia-ten">10 ×</span>' + iaSvg("sticker", "ia-stk", "span") + '<span class="ia-arr">→</span>' + iaSvg("gift", "ia-gift2") + "</div></div>";
    }
    var five = introFive(), st = introSticker();
    return '<div class="ia-mis"><span class="ia-slots">' + five.map(function (e) { return "<b>" + e + "</b>"; }).join("") +
      '</span><span class="ia-arr">→</span><span class="ia-st">' + st + '</span><span class="ia-arr">→</span><span class="ia-gift">🎁</span></div>';
  }
  // Kto prišiel z úvodnej stránky webu cez „Začít“, 1. kartu nevidí: opakovala by, čo práve čítal (rodič 21. 12. 2026).
  // Z Průvodce, na /dev/ a v artifacte sú všetky 4: 1. karta je bez zvuku a ten sa odomkne až ťuknutím.
  function introCards() {
    var c = L().ui.intro.cards;
    return window.ZACATEK && S.introFrom !== "home" ? c.slice(1) : c;
  }
  function renderIntro() {
    var I = L().ui.intro, cards = introCards(), n = cards.length;
    app.innerHTML = '<section class="intro" aria-roledescription="carousel">' +
      '<div class="intro-top"><button type="button" class="btn link" data-act="introEnd" data-v="skip">' + esc(I.skip) + "</button></div>" +
      '<div class="intro-track" id="intro-track">' + cards.map(function (c, i) {
        // rodič 21. 12. 2026: pozdrav len na 1. karte; na ďalších je hore namiesto neho nadpis karty (väčší)
        var greet = c.art === "read", head = !greet ? '<h2 class="intro-hi intro-head"><span>' + esc(c.t) + "</span></h2>"
          : '<h1 class="intro-hi">' + I.tagline.split("|").map(function (x, k) { return '<span class="hi' + k + '">' + esc(x) + "</span>"; }).join("") + "</h1>";
        return '<div class="intro-card" role="group" aria-roledescription="slide" aria-label="' + esc(I.card.replace("{a}", i + 1).replace("{b}", n)) + '">' + head +
          '<div class="intro-art" aria-hidden="true">' + introArt(c.art) + '</div><div class="intro-txt">' +
          (greet ? "<h2>" + esc(c.t) + "</h2>" : "") +
          (c.chips ? '<div class="intro-chips">' + c.chips.map(function (x) {
            var st = x.indexOf("{st}") === 0, sp = x.indexOf(" "), ic = CHIP_ICON[x.slice(0, sp)];
            return "<span" + (ic === "bubble" ? ' class="chip-comics"' : "") + ">" + (st ? iaSvg("sticker", "chip-ic") + esc(x.slice(5)) : ic ? iaSvg(ic, "chip-ic") + esc(x.slice(sp + 1)) : esc(x)) + "</span>";
          }).join("") + "</div>" : "") + "</div></div>";
      }).join("") + "</div>" +
      '<div class="intro-foot"><div class="intro-dots">' + cards.map(function (c, i) {
        return '<button type="button" data-act="introGo" data-v="' + i + '" aria-label="' + esc(I.dot.replace("{a}", i + 1)) + '"><i' + (i ? "" : ' class="on"') + "></i></button>";
      }).join("") + "</div>" +
      '<button type="button" class="btn primary" id="intro-next" data-act="introNext">' + esc(I.next) + " →</button></div></section>";
    var tr = document.getElementById("intro-track");
    var tm = 0; // počas plynulého posunu bodky nepreskakujú: prepočítajú sa až keď posun dobehne
    tr.addEventListener("scroll", function () { clearTimeout(tm); tm = setTimeout(function () { introDots(); }, 90); }, { passive: true });
    introDots(0);
    introHeads(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(introHeads); window.removeEventListener("resize", introHeads); window.addEventListener("resize", introHeads);
    tr.addEventListener("click", function (e) {
      var art = e.target.closest(".intro-art"); if (!art) return;
      var k = [].indexOf.call(tr.querySelectorAll(".intro-art"), art), dm = art.querySelector(".ia-demo, .ia-live, .ia-read");
      if (dm) { dm.dataset.on = "0"; introDots(k); }
      var sb = document.querySelector(".ia-sound"); if (sb) sb.remove(); introSnd.heard = true;
    });
  }
  function introHeads() { // hlavičky kariet rovnako vysoké, aby obrázky na všetkých kartách boli na tom istom mieste
    var hs = document.querySelectorAll(".intro-card .intro-hi"), m = 0;
    hs.forEach(function (h) { h.style.minHeight = ""; m = Math.max(m, h.offsetHeight); });
    if (m) hs.forEach(function (h) { h.style.minHeight = m + "px"; });
  }
  function introAt() { var tr = document.getElementById("intro-track"); return tr ? Math.round(tr.scrollLeft / Math.max(1, tr.clientWidth)) : 0; }
  function introDots(at) {
    var I = L().ui.intro, i = at == null ? introAt() : at, last = i >= introCards().length - 1, b = document.getElementById("intro-next");
    document.querySelectorAll(".intro-dots i").forEach(function (d, k) { d.classList.toggle("on", k === i); d.parentNode.setAttribute("aria-current", k === i ? "true" : "false"); });
    if (b) b.textContent = last ? I.go : I.next + " →";
    // ukážka beží od začiatku, keď na jej kartu rodič príde; mimo nej stojí
    document.querySelectorAll(".intro-card").forEach(function (c, k) {
      var dm = c.querySelector(".ia-demo, .ia-live");
      if (!dm || !dm.getAnimations) return;
      var on = k === i, was = dm.dataset.on === "1";
      dm.dataset.on = on ? "1" : "0";
      dm.getAnimations({ subtree: true }).forEach(function (an) { if (on && !was) { an.currentTime = 0; an.play(); } else if (!on) an.pause(); });
      if (on && !was) introSound(dm.classList.contains("ia-comic") ? "comic" : dm.classList.contains("ia-live") ? "goal" : dm.classList.contains("ia-read") ? "read" : "demo"); else if (!on && was) introSound(null);
    });
  }
  // Zvuky k ukážkam na úvodných kartách (rodič 20. 12. 2026), v čase podľa animácie; mimo karty ticho
  var introSnd = { timers: [], loop: 0 };
  function introSound(kind) {
    introSnd.timers.forEach(clearTimeout); introSnd.timers = []; clearInterval(introSnd.loop); introSnd.loop = 0;
    if (introSnd.party) { if (raf) cancelAnimationFrame(raf); raf = 0; wipeFx(); var ap = document.getElementById("app"); if (ap) ap.classList.remove.apply(ap.classList, MOVES.shake.concat(MOVES.rumble)); }
    introSnd.party = kind === "demo";
    if (!kind || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var pop = function () { play([[660, 0, 0.1], [990, 0.07, 0.22]]); },
      blip = function () { play([[1319, 0, 0.12], [1760, 0.06, 0.16]]); },
      tap = function () { play([[520, 0, 0.06, "square"]]); },
      step = function (f) { return function () { play([[f, 0, 0.12], [f * 1.5, 0.06, 0.16]]); }; };
    var thud = function (f) { return function () { play([[f, 0, 0.12, "triangle", f * 0.6], [f * 2, 0, 0.05, "square"]]); }; };
    var party = function () { // ako celebrate(): bubny, napätie, potom veľký efekt sveta
      var sum = document.querySelector(".intro-card .dm-sum"), roll = [];
      for (var r = 0; r < 9; r++) roll.push([100 + r * 12, r * 0.055, 0.045, "square"]);
      play(roll); if (sum) { sum.classList.remove("dm-charge"); void sum.offsetWidth; sum.classList.add("dm-charge"); }
      introSnd.timers.push(setTimeout(function () {
        if (!document.querySelector(".intro") || introCards()[introAt()].art !== "demo") return;
        if (!effectBag.length) { effectBag = shuffle(world().fx.slice()); if (effectBag[0] === lastEffect) effectBag.push(effectBag.shift()); }
        lastEffect = effectBag.shift();
        try { EFFECTS[lastEffect](); } catch (e) { wipeFx(); }
      }, TENSE_MS));
    };
    var plan = kind === "read"
      ? { len: 8000, at: [[400, thud(220)], [720, thud(196)], [1040, thud(175)], [1280, thud(220)], [1600, thud(196)], [1920, thud(175)], [2400, step(523)], [2880, step(659)], [3360, step(784)], [4480, chime]] }
      : kind === "demo"
      ? { len: 8000, at: [[960, tap], [1300, chime], [1700, party]] }
      : kind === "comic"
      ? { len: 8000, at: [[1440, tap], [1760, function () { play([[880, 0, 0.1], [660, 0.08, 0.1], [440, 0.16, 0.14]]); }], [3200, pop], [3760, pop], [4400, chime]] }
      : { len: 10000, at: [[500, vanSound], [1200, step(523)], [2400, step(587)], [3600, step(659)], [4800, fanfare], [5300, function () { sfx(sparkle(0)); }], [6750, chime]] };
    var run = function () { plan.at.forEach(function (x) { introSnd.timers.push(setTimeout(function () { if (S.view === "intro" || document.querySelector(".intro")) x[1](); }, x[0])); }); };
    run(); introSnd.loop = setInterval(function () { introSnd.timers = []; run(); }, plan.len);
  }
  function introEnd(how) {
    introSound(null);
    track("uvod", { volba: how, karta: introAt() + 1 + L().ui.intro.cards.length - introCards().length });
    S.view = S.introFrom === "home" ? "home" : "welcome"; S.introFrom = "";
    render(); scrollTo(0, 0);
  }

  // Rodič 27. 12. 2026: prvá obrazovka je len meno a svet, pod nimi „Začít“ a „Dodatečné nastavení“;
  // trasa a učivo zo školy sa rozbalia až druhým tlačidlom (S.wMore), inak platia predvolené.
  function renderWelcome() {
    var sc = school();
    app.innerHTML =
      '<section class="welcome"><div class="welcome-pic" aria-hidden="true">' + world().e + "</div>" +
      "<h1>" + esc(t("wTitle")) + "</h1>" +
      '<label class="field" for="w-name"><span>' + esc(t("wName")) + "</span>" +
      '<input id="w-name" type="text" maxlength="20" autocomplete="off" enterkeyhint="done" aria-describedby="w-name-err"><strong class="field-err" id="w-name-err" role="alert"></strong></label>' +
      (G2 && store.lang === "cs" ? '<div class="field w-grade"><span id="w-grade-label">Do kterého ročníku chodí?</span><div class="seg" role="group" aria-labelledby="w-grade-label">' + gradeBtns("wGrade") + "</div></div>" : "") +
      '<div class="field"><span id="w-world-label">' + esc(t("wWorld")) + '</span><div class="worlds" id="w-world" role="group" aria-labelledby="w-world-label">' + worldTiles("wWorld") + "</div></div>" +
      '<div class="w-more" id="w-more"' + (S.wMore ? "" : " hidden") + '><div class="field" id="w-route-field" tabindex="-1"><span id="w-route-label">' + esc(t("wRoute")) + '</span><div class="routes-pick" id="w-route" role="group" aria-labelledby="w-route-label">' + routeTiles() + "</div></div>" +
      (grade2() ? G2.welcome() : (!sc ? "" : '<div class="field"><span id="w-school-label">' + esc(t("wSchool")) + "</span>" +
        '<div class="seg seg-wrap" id="w-school" role="group" aria-labelledby="w-school-label">' + lettersAbc().map(function (l) {
          return '<button type="button" data-act="wLetter" data-v="' + l + '" aria-pressed="false">' + esc(l.toLocaleUpperCase(store.lang)) + "</button>";
        }).join("") + '</div><small class="help">' + esc(t("wSchoolHelp")) + "</small></div>") +
      '<div class="field"><span id="w-math-label">' + esc(t("wMath")) + "</span>" +
        '<div class="seg seg-wrap" id="w-math" role="group" aria-labelledby="w-math-label">' + MATH_ORDER.map(function (v) {
          return '<button type="button" data-act="wMath" data-v="' + v + '" aria-pressed="' + (v === store.mschool) + '">' + v + "</button>";
        }).join("") + '</div><small class="help">' + esc(t("wMathHelp")) + "</small></div>") + "</div>" +
      '<div class="w-go"><button class="btn primary" data-act="wStart">' + esc(t("wStart")) + "</button>" +
      (S.wMore ? "" : '<button type="button" class="btn ghost" data-act="wMore" aria-describedby="w-more-help">' + esc(t("wMore")) + '</button><small class="help" id="w-more-help">' + esc(t(grade2() ? "wMoreHelp2" : "wMoreHelp")) + "</small>") + "</div>" +
      // len na verejnom webe po presťahovaní (web/prenos.js)
      (window.PRENOS_URL ? '<a class="help welcome-move" href="' + esc(window.PRENOS_URL) + '">' + esc(t("wMove")) + "</a>" : "") + "</section>";
    var input = document.getElementById("w-name");
    // rodič 27. 12. 2026: kvačka na klávesnici len zavrie klávesnicu, formulár potvrdí až zelené „Začít“ dole
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); input.blur(); } });
    input.addEventListener("input", function () { input.removeAttribute("aria-invalid"); document.getElementById("w-name-err").textContent = ""; });
  }
  function startWelcome() {
    var input = document.getElementById("w-name"), name = input.value.trim();
    if (!name) { input.value = ""; input.setAttribute("aria-invalid", "true"); document.getElementById("w-name-err").textContent = t("wNameMissing"); input.focus(); return; }
    var picked = document.querySelector('#w-school [aria-pressed="true"]');
    store.name = name;
    var pm = document.querySelector('#w-math [aria-pressed="true"]'); if (pm) store.mschool = +pm.dataset.v;
    if (school()) store.school[store.lang] = picked ? picked.dataset.v : "all";
    if (grade2()) G2.welcomed();
    S.view = "home"; save(); render(); scrollTo(0, 0);
    track("prvni-spusteni", { trasa: routeKind(), pismeno: picked ? picked.dataset.v : "zadne", cislo: store.mschool, donastavil: S.wMore ? "ano" : "ne" });
  }

  // Dlaždice na úvode majú jeden tvar (rodič 27. 12. 2026): obrázok vľavo, veľký názov, pod ním popis.
  function tile(cls, attrs, pic, name, sub) {
    return '<button class="module ' + cls + '" ' + attrs + '><span class="pic">' + pic + '</span><span class="txt"><strong>' + esc(name) + "</strong><span>" + esc(sub) + "</span></span></button>";
  }
  function renderHome() {
    app.innerHTML =
      '<div class="topbar"><button class="icon-btn" data-act="guide" aria-label="' + esc(t("guideBtn")) + '">' + IC.info + "</button>" +
      '<button class="icon-btn" data-act="settings" aria-label="' + esc(t("settings")) + '">' + IC.gear + "</button></div>" +
      '<h1 class="hello">' + t("hello", { name: "<em>" + esc(store.name) + "</em>" }) + "</h1>" +
      (G2 && store.lang === "cs" ? '<div class="seg g2-grade" role="group" aria-label="Ročník">' + gradeBtns("grade") + "</div>" : "") +
      '<p class="lead">' + esc(t("pick")) + "</p>" +
      '<div class="modules">' +
      tile("read", 'data-act="mod" data-v="read"', "📖", t("reading"), t("readingSub")) +
      tile("math", 'data-act="mod" data-v="math"', "🔢", t("math"), t("mathSub")) +
      (grade2() ? tile("spell", 'data-act="mod" data-v="spell"', "✏️", t("spell"), t("spellSub")) : "") +
      (comicList().length ? tile("comics", 'data-act="comics"', "💬", t("comics"), t("comicsSub")) : "") +
      storiesTile() +
      '</div><div class="worlds" role="group" aria-label="' + esc(t("wWorld")) + '">' + worldTiles("world") + "</div>" + weekHtml() + (isB() ? collHtml(false) + boardHtml(-1) : "");
  }

  // Komiksy (rodič 20. 12. 2026): tretia dlaždica na úvode. Hotové komiksy sú v COMICS (content.js), súbory v komiks/.
  // Svet dieťaťa dá svoje komiksy dopredu. Číta rodič s dieťaťom, dieťa veľké slová so žltou bodkou.
  function comicList() {
    var all = (window.COMICS || []).slice(), w = store.world;
    return all.filter(function (c) { return c.w === w; }).concat(all.filter(function (c) { return c.w !== w; }));
  }
  // Čti a objevuj (rodič 27. 12. 2026): príbehy s nápismi, dlaždica pod komiksami. Bežia v okne z pribehy.html
  // (len po česky) a slová sú z prebraných písmen; pred R ich je na príbeh málo, vtedy je dlaždica sivá ako level bez slov.
  function storiesReady() { return grade2() || !school() || schoolUpTo() === "all" || learnedLetters().indexOf("r") >= 0; }
  function storiesTile() {
    if (store.lang !== "cs") return "";
    var ok = storiesReady();
    return tile("stories", 'data-act="stories"' + (ok ? "" : " disabled"), "🔎", t("stories"), t(ok ? "storiesSub" : "storiesSoon"));
  }
  function renderStories() {
    var l = grade2() || !school() || schoolUpTo() === "all" ? "all" : learnedLetters().join(",");
    // kým sa okno načíta (alebo keď nie je sieť), je hore šípka späť
    app.innerHTML = '<div class="comic-top"><button class="icon-btn" data-act="home" aria-label="' + esc(t("back")) + '">' + IC.back + "</button><h1>" + esc(t("storiesLoad")) + "</h1></div>" +
      '<iframe class="stories-frame" title="' + esc(t("stories")) + '" src="pribehy.html?app=1&zvuk=' + (store.sound ? 1 : 0) + "&pismena=" + encodeURIComponent(l) + "&hotove=" + Object.keys(store.stories).join(",") + '"></iframe>';
  }
  // Správy z okna príbehov. Prvé dočítanie príbehu dá obrázok do misie ako komiks; ukáže sa až po záverečnom okne.
  window.addEventListener("message", function (e) {
    var f = document.querySelector(".stories-frame"), d = e.data;
    if (!f || e.source !== f.contentWindow || !d || !d.pribehy) return;
    if (d.pribehy === "konec") {
      var first = !store.stories[d.id];
      store.stories[d.id] = today(); save(); track("pribeh-docitany", { pribeh: d.id });
      if (first && isB()) { var idx = collect(); markDay(); save(); S.storyPend = function () { comicShow(idx, t("storyDone")); }; }
      return;
    }
    if (d.pribehy === "pripraveno") { f.classList.add("on"); var bar = document.querySelector(".view-stories .comic-top"); if (bar) bar.remove(); return; }
    if (d.pribehy === "zvuk") { store.sound = !!d.id; save(); return; }
    if (d.pribehy === "start") { track("pribeh", { pribeh: d.id }); return; } // „Znovu“: obrázok počká, aby neprekryl novú hru
    if (d.pribehy === "zpet") { S.view = "home"; render(); window.scrollTo(0, 0); }
    var go = S.storyPend; S.storyPend = null;
    if (go) go();
  });
  function renderComics() {
    app.innerHTML =
      '<div class="topbar"><button class="icon-btn" data-act="home" aria-label="' + esc(t("back")) + '">' + IC.back + "</button>" +
      "<h1>" + esc(t("comics")) + '</h1><span class="topbar-gap"></span></div>' +
      '<p class="map-sub">' + esc(t("comicsHelp")) + "</p>" +
      '<div class="comic-list">' + comicList().map(function (c) {
        var seen = store.comics && store.comics[c.f];
        return '<div class="comic-item"><button class="comic-card" data-act="comic" data-v="' + esc(c.f) + '"><span class="pic">' + c.e + "</span>" +
          "<strong>" + esc(c.t) + "</strong>" + (seen ? '<span class="comic-seen">✓ ' + esc(t("comicSeen")) + "</span>" : "") + "</button>" +
          '<a class="comic-pdf" href="komiks/pdf/' + encodeURIComponent(c.f) + '.pdf" download="' + esc(c.t) + '.pdf" data-pdf="' + esc(c.f) + '">⬇ ' + esc(t("comicPdf")) + "</a></div>";
      }).join("") + "</div>";
  }
  // Dočítaný komiks (rodič 20. 12. 2026): prvýkrát dá obrázok do misie ako dokončená jazda; ukáže sa nenápadne hore, komiks ostane čitateľný.
  // deti 20. 12. 2026: dočítanie sa zapíše hneď, ale ukáže sa až keď rodič dočíta poslednú stranu (odíde z nej)
  function comicDone(f) {
    store.comics = store.comics || {};
    var first = !store.comics[f];
    store.comics[f] = today(); save(); track("komiks-docitany", { komiks: f });
    if (!first || !isB()) return null;
    var idx = collect(); markDay();
    return function () { comicShow(idx); };
  }
  function comicShow(idx, done) {
    // najprv veľký obrázok misie v strede, potom (pri novej nálepke) oslava nálepky
    var pop = document.createElement("div");
    pop.className = "coll-pop comic-pop"; pop.setAttribute("aria-hidden", "true"); pop.textContent = S.collNew;
    document.body.appendChild(pop);
    setTimeout(function () { pop.remove(); }, 1800);
    if (idx >= 0) { if (store.sound) sfx(sparkle(0)); setTimeout(function () { if (/^(comics?|stories|home)$/.test(S.view)) stickerParty(stickerAt(idx)); }, 1900); return; }
    var box = document.createElement("div");
    box.className = "comic-done"; box.setAttribute("role", "status");
    box.innerHTML = '<span class="pic">' + S.collNew + "</span><span><strong>" + esc(done || t("comicDone")) + "</strong><br>" +
      esc(t("collNew") + " " + t("collCount", { a: coll().got.length, b: SET })) + "</span>";
    app.appendChild(box);
    if (store.sound) sfx(sparkle(0).concat(sparkle(0.5)));
    setTimeout(function () { box.classList.add("out"); }, 4200);
    setTimeout(function () { if (box.parentNode) box.remove(); }, 4800);
  }
  function renderComic() {
    var c = (window.COMICS || []).filter(function (x) { return x.f === S.comic; })[0];
    if (!c) { S.view = "comics"; return renderComics(); }
    app.innerHTML =
      '<div class="comic-top"><button class="icon-btn" data-act="comics" aria-label="' + esc(t("back")) + '">' + IC.back + "</button>" +
      "<h1>" + esc(c.t) + "</h1></div>" +
      '<p class="comic-turn">📱↻ ' + esc(t("comicTurn")) + "</p>" +
      '<iframe class="comic-frame" src="komiks/' + encodeURIComponent(c.f) + '.html" title="' + esc(c.t) + '"></iframe>';
  }

  var TAGS = { learning: "", good: "stGood", check: "stCheck", star: "stStar", again: "stAgain" };
  // Ručné nastavenie levelu rodičom: na trati (⋯ pri leveli) aj v nastaveniach.
  // Ponuka ⋯ pri leveli: tri farby ako na trati. Biely = ešte nehotový, žltý = utvrdzujeme, zelený = umí.
  var LV_COLORS = [["white", "sLearn", ""], ["firm", "sFirm", "↻"], ["known", "sKnown", "✓"]];
  var TRY_NEXT = 10; // po toľkých jazdách levelu trať navrhne pridať ďalší level
  function setLevel(id, v) {
    // Utvrdzuje sa vždy len jeden level: nové „Utvrzujeme“ zruší to staré.
    if (v === "firm") L().levels.forEach(function (lv) { var o = levelLog(lv.id); if (o.set === "firm") o.set = ""; });
    var g = levelLog(id); g.set = v === "auto" ? "" : v; g.setAt = today(); save();
    track("level-oznacen", { level: id, stav: v });
  }
  // Rýchla zmena čísla zo školy priamo na trati: ťuknutie na „Počítáme do 9 ▾“ rozbalí čísla.
  function mathQuick() {
    var cur = mathUpTo();
    return '<div class="mquick"><button type="button" class="mquick-btn" data-act="mqToggle" aria-expanded="' + !!S.mqOpen + '">' +
      esc(t("mathNow", { x: mathMax() })) + " " + (S.mqOpen ? "▴" : "▾") + "</button>" +
      (S.mqOpen ? '<div class="mquick-list" role="group" aria-label="' + esc(t("sMSchool")) + '">' + MATH_ORDER.map(function (v) {
        return '<button type="button" data-act="mqPick" data-v="' + v + '" aria-pressed="' + (v === cur) + '">' + v + "</button>";
      }).join("") + "</div>" : "") + "</div>";
  }
  // To isté pri čítaní: „Čteme písmena: O–R ▾“ rozbalí písmená (ako v Nastaveniach, podľa abecedy).
  function readQuick(line) {
    var cur = schoolUpTo();
    return '<div class="mquick"><button type="button" class="mquick-btn" data-act="mqToggle" aria-expanded="' + !!S.mqOpen + '">' +
      esc(line) + " " + (S.mqOpen ? "▴" : "▾") + "</button>" +
      (S.mqOpen ? '<p class="mquick-ask">' + esc(t("qLast")) + '</p><div class="mquick-list" role="group" aria-label="' + esc(t("sSchool")) + '">' + lettersAbc().map(function (l) {
        return '<button type="button" data-act="rqPick" data-v="' + esc(l) + '" aria-pressed="' + (l === cur) + '">' + esc(l.toLocaleUpperCase(store.lang)) + "</button>";
      }).join("") + '<button type="button" class="wide" data-act="rqPick" data-v="all" aria-pressed="' + (cur === "all") + '">' + esc(t("sSchoolAll")) + "</button></div>" : "") + "</div>";
  }
  function renderMap() {
    var levels = L().levels, nextIdx = nextLevelIdx();
    var sc = school(), upto = sc ? schoolUpTo() : "", letters = grade2() ? G2.quick() : isMath() ? mathQuick() : !sc ? "" : readQuick(t("schoolNow", { x: upto === "all" ? t("schoolAll") : cased(sc.order[0]) + "–" + cased(upto) }));
    var names = L().ui.themes, hasDict = !!(window.SLOVNIK || {})[store.lang];
    // Témata sú nastavenie pre rodiča: zbalené do jedného riadka úplne dolu, rozbalia sa ťuknutím.
    var chips = !names || !hasDict || S.mod !== "read" ? "" : '<div class="themes">' +
      '<button type="button" class="themes-toggle" data-act="themesToggle" aria-expanded="' + !!S.themesOpen + '"><span class="themes-title">' + esc(t("themesTitle")) + ":</span> " +
      esc(store.themes.map(function (k) { return names[k]; }).join(", ") || "—") + " " + (S.themesOpen ? "▴" : "▾") + "</button>" +
      (S.themesOpen ? '<div class="themes-list">' + Object.keys(names).map(function (k) {
        return '<button class="chip-btn theme" data-act="theme" data-v="' + k + '" aria-pressed="' + (store.themes.indexOf(k) >= 0) + '">' + esc(names[k]) + "</button>";
      }).join("") + "</div>" : "") + "</div>";
    var go = ""; // zelené „Pokračovat“ rodič zrušil (19. 12. 2026): rušilo; cieľ ukazuje „Jedeme sem“ pri leveli
    // rodič 20. 12. 2026: keď je niekde rozjetá jazda, hore je nenápadné tlačidlo späť k nej
    levels.some(function (lv, i) {
      var h = openRide(lv.id); if (!h) return false;
      go = '<button class="btn back-ride" data-act="open" data-i="' + i + '">↩\uFE0E ' + esc(t("backRide", { x: (i + 1) + ". " + lv.title, a: h.a, b: h.b })) + "</button>";
      return true;
    });
    var pr = pair(), li = pr ? pr.n : -1, fi = pr ? pr.f : -1, hint = "";
    if (!pr) levels.forEach(function (lv, i) { if (li < 0 && levelInfo(lv).state === "learning") li = i; });
    if (fi >= 0) hint = t("mixLine", { a: levels[fi].title, b: levels[li].title, x: 5 - store.mix, y: store.mix });
    else if (li >= 0 && rideStats(levels[li].id).count >= TRY_NEXT)
      hint = t("lvHint", { n: rideStats(levels[li].id).count, x: levels[li].title });
    if (hint) go += '<p class="map-hint">' + esc(hint) + "</p>";
    app.innerHTML =
      '<div class="topbar">' +
      '<button class="icon-btn" data-act="home" aria-label="' + esc(t("back")) + '">' + IC.back + "</button>" +
      "<h1>" + esc(t("mapTitle")) + "</h1>" +
      '<button class="icon-btn" data-act="settings" aria-label="' + esc(t("settings")) + '">' + IC.gear + "</button></div>" +
      (nextIdx < 0 ? '<p class="map-sub">' + esc(t("allDone")) + "</p>" : "") + (letters || '<p class="map-sub">' + esc(t("mapSub")) + "</p>") + go +
      '<ol class="stations">' +
      levels.map(function (lv, i) {
        var f = levelInfo(lv), empty = f.state === "empty", star = f.state === "star";
        var label = empty ? t("locked") : i === nextIdx ? t(f.state === "learning" || i === li ? "next" : TAGS[f.state]) : i === fi ? t("stFirm") : TAGS[f.state] ? t(TAGS[f.state]) : "";
        var passedLv = f.state === "good" || f.state === "check" || star;
        // hotový level, na ktorom sa už nepracuje: jeden nízky riadok, vpravo len zelená kvačka, bez štítku
        var done1 = passedLv && i !== nextIdx && i !== fi && i !== li;
        // 2. ročník: z neprebraných staníc je vidieť len najbližšia, ostatné len počtom
        if (lv.make && empty) {
          if (levels.slice(0, i).some(function (x) { return x.make && levelInfo(x).state === "empty"; })) return "";
          var later = levels.filter(function (x) { return levelInfo(x).state === "empty"; }).length - 1;
          if (later) label += " · +" + later;
        }
        var tag = label && !done1 ? '<span class="tag st-' + f.state + '">' + esc(label) + "</span>" : "";
        var dots = empty ? "" : '<span class="wins" aria-label="' + esc(t("winsAria", { a: f.wins, b: KNOWN_DAYS })) + '">' +
          [0, 1, 2].map(function (k) { return k < f.wins ? "●" : "○"; }).join("") + "</span>";
        var n = rideStats(lv.id).count;
        var look = i === fi ? "firm" : passedLv ? "known" : "white"; // čo trať práve ukazuje: žltý, zelený alebo biely level
        
        var rides = empty || !n ? "" : '<span class="rides">' + esc(t("ridesN", { n: n })) + "</span>";
        var half = empty ? null : openRide(lv.id); // rozrobená jazda: nenápadná sivá značka (rozhodol rodič 19. 12. 2026)
        if (half) rides += '<span class="rides half">' + esc(t("halfRide", { a: half.a, b: half.b })) + "</span>";
        // ⋯ je pri každom leveli rovnaké (aj pri hotovom), kvačka je len značka v riadku
        var check = done1 ? '<span class="done-ok" aria-hidden="true">✓</span>' : "";
        var menu = empty ? "" : '<button type="button" class="lv-mark" data-act="lvMenu" data-i="' + i + '" aria-label="' + esc(t("sLevels")) + '" aria-expanded="' + (S.lvMenu === i) + '">⋯</button>' +
          (S.lvMenu === i ? '<div class="lv-pick" data-lv="' + esc(lv.id) + '"><span class="lv-pick-t">' + esc(t("lvAsk")) + "</span>" + LV_COLORS.map(function (o) {
            return '<button type="button" class="sw sw-' + o[0] + '" data-act="lvPick" data-v="' + o[0] + '" aria-pressed="' + (o[0] === look) + '"><span class="dot" aria-hidden="true">' + o[2] + '</span><span class="sw-l">' + esc(t(o[1])) + "</span></button>";
          }).join("") + "</div>" : "");
        return '<li class="st-li"><button class="station' + (star ? " done" : "") + (passedLv ? " passed" : "") + ((passedLv || empty) && i !== nextIdx && i !== fi && i !== li ? " compact" : "") + (empty ? " empty" : "") + (i === nextIdx ? " next" : "") + (i === fi ? " firm" : "") + '" data-act="open" data-i="' + i + '"' + (empty ? " disabled" : "") + ">" +
          '<span class="num">' + (i + 1) + "</span>" +
          '<span class="txt">' + '<span class="title">' + esc(lv.title) + '</span><span class="sample' + (lv.keepCase ? " raw" : "") + '">' + esc(store.caps || lv.make ? lv.sample : lv.sample.toLocaleLowerCase(store.lang)) + "</span>" + tag + check + "</span>" +
          '<span class="meta">' + dots + rides + "</span></button>" + menu + "</li>";
      }).join("") +
      "</ol>" + routeHtml(-1) + chips;
  }

  // ---------- počítanie ----------
  // Poradie čísel podľa učebnice Matýskova matematika: 1 až 5, potom 0, potom 6 až 10.
  // Level = číslo z učebnice; v jazde sa ako v knihe miešajú všetky druhy úloh (lv.types),
  // a pri čísle 6 a vyššie má väčšina príkladov výsledok alebo začiatok práve toto číslo.
  var MATH_ORDER = [1, 2, 3, 4, 5, 0, 6, 7, 8, 9, 10], MATH_RIDE = 10;
  function mathUpTo() { var v = store.mschool; return v !== "" && v != null && MATH_ORDER.indexOf(+v) >= 0 ? +v : 10; }
  function mathNums() { return MATH_ORDER.slice(0, MATH_ORDER.indexOf(mathUpTo()) + 1); }
  function mathMax() { return Math.max.apply(null, mathNums()); }
  function mathTaught(x) { return mathNums().indexOf(x) >= 0; }
  function mathItems(lv) {
    var out = [], n = lv.n, zero = mathTaught(0), lo = zero ? 0 : 1;
    if (!mathTaught(lv.from)) return out;
    var big = n >= 6, seen = {};
    function ok(x) { return x >= 0 && x <= n && mathTaught(x); }
    function add(key, type, q, focus) {
      if (seen[key]) return; seen[key] = 1;
      q.op = type;
      // pri vyšších číslach sú príklady s nulou len na doplnenie, nie hlavná náplň
      if (big && type !== "compare" && /(^|[^0-9])0([^0-9]|$)/.test(key)) focus = false;
      out.push([key, null, { temy: ["zaklad"], narocnost: focus ? 2 : 1, q: q, type: type, focus: !!focus }]);
    }
    var from = {};
    window.CONTENT[store.lang].math.levels.forEach(function (x) { if (x.types.length <= 2) x.types.forEach(function (ty) { if (!(ty in from)) from[ty] = x.from; }); });
    var has = function (t) { return lv.types.indexOf(t) >= 0 && (!(t in from) || mathTaught(from[t])); }, a, b, c;
    var minusOk = mathTaught(from.minus != null ? from.minus : 4); // mínus až keď ho kniha brala (u Matýska od štvorky)
    for (a = 0; a <= n; a++) {
      if (has("count") && a >= 1 && ok(a)) add("k" + a, "count", { n: a, ans: a }, a === n);
      if (has("load") && a >= 1 && ok(a)) add("l" + a, "load", { n: a, ans: a }, a === n);
      for (b = 0; b <= n; b++) {
        if (has("compare") && ok(a) && ok(b) && (a !== b || a === n) && (a >= 1 || b >= 1))
          add(a + "?" + b, "compare", { a: a, b: b, ans: a > b ? ">" : a < b ? "<" : "=" }, !big || (Math.max(a, b) >= n - 2 && Math.abs(a - b) <= 4));
        if (has("plus") && a >= lo && b >= lo && ok(a) && ok(b) && ok(a + b) && a + b >= 1 && !(a === 0 && b === 0))
          add(a + "+" + b, "plus", { a: a, b: b, ans: a + b }, !big || a + b >= n - 1);
        if (has("minus") && a >= 1 && b >= lo && b <= a && (zero || a - b >= 1) && ok(a) && ok(b) && ok(a - b))
          add(a + "-" + b, "minus", { a: a, b: b, ans: a - b }, !big || a >= n - 1);
        if (has("missing") && a >= 1 && b >= lo && ok(a + b) && a + b >= 2) {
          add(a + "+?=" + (a + b), "missing", { a: a, s: "+", c: a + b, ans: b }, !big || a + b === n);
          if (minusOk && b >= 1 && a + b >= 3) add((a + b) + "-?=" + a, "missing", { a: a + b, s: "−", c: a, ans: b }, !big || a + b === n);
        }
        if (has("split") && a >= 1 && b >= (zero ? 0 : 1) && ok(a + b) && a + b >= 2)
          add((a + b) + "=" + a + "+?", "split", { n: a + b, a: a, ans: b }, !big || a + b === n);
        if (has("three")) for (c = 0; c <= n; c++) {
          var z = (a === 0) + (b === 0) + (c === 0);
          if (z > (zero ? 1 : 0)) continue;
          if (ok(a + b + c)) add(a + "+" + b + "+" + c, "three", { t: [a, "+", b, "+", c], ans: a + b + c }, !big || a + b + c >= n - 1);
          if (minusOk && n >= 8 && c >= 1 && ok(a + b) && ok(a + b - c) && a + b - c >= 0) add(a + "+" + b + "-" + c, "three", { t: [a, "+", b, "−", c], ans: a + b - c }, a + b >= n - 1);
          if (minusOk && n >= 8 && b >= 1 && a - b >= 0 && ok(a) && ok(a - b + c)) add(a + "-" + b + "+" + c, "three", { t: [a, "−", b, "+", c], ans: a - b + c }, a >= n - 1);
        }
      }
    }
    return out;
  }
  // Jazda počítania: chyby najprv, potom striedavo všetky druhy úloh (nie najľahšie ako prvé),
  // pri vyššom čísle prednostne príklady s tým číslom.
  function pickMath(level, count) {
    var d = today(), all = levelItems(level), missed = [], pools = {};
    all.forEach(function (it) {
      var r = itemRec(level.id, it[0]);
      if (r && r[1]) { missed.push(it); return; }
      var done = itemKnown(r) || (r && r[0][r[0].length - 1] === d);
      var t = it[2].type, p = pools[t] || (pools[t] = { focus: [], other: [], rest: [] });
      (done ? p.rest : it[2].focus ? p.focus : p.other).push(it);
    });
    missed = shuffle(missed);
    var out = missed.slice(0, Math.ceil(count / 4)), types = shuffle(Object.keys(pools));
    // porovnanie je pri vyšších číslach už ľahké: najviac jedno za jazdu
    var queues = types.map(function (t) { var p = pools[t], q = shuffle(p.focus).concat(shuffle(p.other), shuffle(p.rest)); return t === "compare" && level.n >= 6 && level.types.length > 1 ? q.slice(0, 1) : q; });
    for (var guard = 0; out.length < count && guard < 200; guard++) {
      var q = queues[guard % queues.length];
      if (q && q.length) out.push(q.shift());
      if (queues.every(function (x) { return !x.length; })) break;
    }
    if (level.make) out = out.concat(missed.slice(Math.ceil(count / 4))); // málo položiek: jazdu doplnia ďalšie s chybou
    return out.slice(0, count);
  }
  function mThing() { return { doprava: "📦", zvirata: "🐞", pohadka: "💎" }[store.world] || "📦"; }
  function rep(c, n) { var a = []; for (var i = 0; i < n; i++) a.push(c); return a; }
  // Skupina vecí po päť v rade, ako obrázky v učebnici. cls: "" (veci), "out" (preškrtnuté), "gap" (chýba).
  function group(cells, numbered, start, per) {
    var rows = [], k = start || 0, w = per || 5;
    for (var i = 0; i < cells.length; i += w) rows.push(cells.slice(i, i + w));
    if (!rows.length) return '<span class="mgrp empty">0</span>';
    return '<span class="mgrp">' + rows.map(function (r) {
      return '<span class="mrow">' + r.map(function (c) {
        k++;
        return '<span class="mt ' + c + '">' + (c === "gap" ? "" : mThing()) + (numbered ? "<i>" + k + "</i>" : "") + "</span>";
      }).join("") + "</span>";
    }).join("") + "</span>";
  }
  function sign(x) { return '<span class="msign">' + x + "</span>"; }
  // Obrázková pomoc: tie isté čísla ako veci v skupinách (pribudne, ubudne, chýba).
  function mathPicture(q, numbered) {
    if (q.op === "count") return group(rep("", q.n), numbered);
    if (q.op === "compare") return group(rep("", q.a), numbered) + sign("&nbsp;") + group(rep("", q.b), numbered);
    if (q.op === "plus") return group(rep("", q.a), numbered) + sign("+") + group(rep("", q.b), numbered, q.a);
    if (q.op === "minus") return group(rep("", q.a - q.b).concat(rep("out", q.b)), numbered);
    if (q.op === "three") {
      var html = "", at = 0;
      for (var i = 0; i < q.t.length; i += 2) {
        if (i) html += sign(q.t[i - 1]);
        html += group(rep(q.t[i - 1] === "−" ? "out" : "", q.t[i]), numbered, at); at += q.t[i];
      }
      return html;
    }
    if (q.op === "missing") return q.s === "+" ? group(rep("", q.a), numbered) + sign("+") + group(rep("gap", q.c - q.a), numbered, q.a)
      : group(rep("", q.c).concat(rep("gap", q.a - q.c)), numbered);
    if (q.op === "split") return group(rep("", q.a), numbered) + sign("+") + group(rep("gap", q.n - q.a), numbered, q.a);
    return "";
  }
  // Pomoc je pri prvých číslach vždy (kniha tam stojí na obrázkoch), inde až po chybe.
  function mathHelp(item) {
    var q = item[2].q, lv = L().levels.filter(function (x) { return x.id === itemLevel(item); })[0] || {};
    return q.op === "count" || (S.tries[S.pos] || 0) > 0 || (lv.n <= 4 && q.op !== "load");
  }
  // Príklad je hore číslami ako v knihe; pomoc (veci) stojí pod každým číslom, aby bolo vidno, čo k čomu patrí.
  // Plocha príkladu pri počítaní (UX review 19. 12. 2026):
  // - karta siaha presne po číselník, takže číselník je vždy celý na obrazovke (na výšku),
  // - príklad má jednu veľkosť písma a pevné miesto hore, pomoc (veci) pribúda pod ním,
  // - veci sú čo najväčšie, aby sa zmestili; v jednej jazde sa už nezväčšia (jedna veľkosť na jazdu).
  var KS = [1.9, 1.75, 1.6, 1.45, 1.3, 1.18, 1.06, .96, .86, .76, .68, .6, .53, .47];
  function mathFits(box) {
    var b = box.getBoundingClientRect(), ok = true;
    box.querySelectorAll("*").forEach(function (e) {
      if (!ok) return;
      var r = e.getBoundingClientRect();
      if (r.width && (r.left < b.left - 1 || r.right > b.right + 1 || r.top < b.top - 1 || r.bottom > b.bottom + 1)) ok = false;
    });
    return ok;
  }
  function fitMath() {
    var box = app.querySelector(".mcard .mq.xq"), card = app.querySelector(".mcard"), pad = app.querySelector(".controls.mpad");
    if (!box || !card) return;
    var land = window.matchMedia("(orientation: landscape) and (max-height: 540px)").matches;
    card.style.height = "";
    if (!land && pad) {
      var top = card.getBoundingClientRect().top + window.scrollY, gap = pad.getBoundingClientRect().top - card.getBoundingClientRect().bottom;
      card.style.height = Math.max(200, Math.floor(window.innerHeight - 10 - top - gap - pad.offsetHeight)) + "px";
    }
    if (S.kRide !== S.order) { S.kRide = S.order; S.kMax = KS[0]; }
    var st = box.style, done = false;
    st.setProperty("--ke", 1);
    for (var e = 0; e < 3 && !done; e++) {
      if (e) st.setProperty("--ke", [1, .82, .66][e]);
      for (var i = 0; i < KS.length && !done; i++) {
        if (KS[i] > S.kMax) continue;
        for (var per = 6; per >= 1 && !done; per--) {
          st.setProperty("--k", KS[i]); st.setProperty("--per", per);
          if (!box.querySelector(".xg") || mathFits(box)) { done = true; if (box.querySelector(".xg") && !box.querySelector(".xcount") && !box.querySelector(".xt i")) S.kMax = KS[i]; }
        }
      }
    }
    if (!done) { st.setProperty("--k", KS[KS.length - 1]); st.setProperty("--per", 6); }
  }
  window.addEventListener("resize", function () { if (S.view === "play") { S.kRide = null; fitMath(); } });
  // Skupina vecí: obyčajné, „out“ (ubudne, preškrtnuté), „gap“ (chýba, prázdne miesto), „add“ (doplnené, zelený rámik).
  function things(cells, numbered, start) {
    if (!cells.length) return '<span class="xg empty">0</span>';
    var k = start || 0;
    return '<span class="xg">' + cells.map(function (c) {
      k++;
      return '<span class="xt ' + c + '"><b>' + (c === "gap" ? "" : mThing()) + "</b>" + (numbered ? "<i>" + k + "</i>" : "") + "</span>";
    }).join("") + "</span>";
  }
  // Príklad je hore číslami ako v knihe; pomoc (veci) stojí pod každým číslom, aby bolo vidno, čo k čomu patrí.
  function mathQuestion(item) {
    var q = item[2].q, tries = S.tries[S.pos] || 0, help = mathHelp(item) && q.op !== "load", nb = tries >= 2 || S.showAns;
    var box = S.showAns ? '<span class="mans">' + esc(String(q.ans)) + "</span>" : '<span class="mbox">?</span>';
    function num(x) { return '<span class="xn">' + x + "</span>"; }
    function col(top, under) { return '<span class="xcol">' + top + (help && under ? under : "") + "</span>"; }
    function sg(x) { return '<span class="xcol xs">' + num(x) + "</span>"; }
    function g(list, start) { return things(list, nb, start); }
    function eq(row) { return '<div class="xeq">' + row + "</div>"; }
    function pic(html) { return '<div class="xpic">' + html + "</div>"; }
    var plain = col(num(q.a)), wrap = function (h) { return '<div class="xwrap' + (help ? " helped" : "") + '">' + h + "</div>"; };
    if (q.op === "load") {
      var sel = S.load || [], max = mathMax(), cells = "";
      for (var i = 0; i < 10; i++) cells += '<button type="button" class="mslot' + (sel[i] ? " on" : "") + (i >= max ? " off" : "") + '" data-act="mslot" data-i="' + i + '"' + (i >= max ? ' tabindex="-1" aria-hidden="true"' : "") + ">" + (sel[i] ? mThing() : "") + "</button>";
      return '<div class="meq">' + '<span class="mbig">' + q.n + "</span></div>" + '<div class="mslots">' + cells + "</div>";
    }
    if (q.op === "count") return wrap(pic('<span class="xcount">' + things(rep("", q.n), nb) + "</span>") + eq(col(box)));
    if (q.op === "split") return wrap('<div class="mtree"><span class="mtop">' + q.n + '</span><span class="mlegs"><span class="mpart">' + q.a + "</span>" + box + "</span></div>" +
      (help ? pic(g(rep("", q.a)) + '<span class="xplus">+</span>' + g(rep(nb ? "add" : "gap", q.n - q.a), q.a)) : ""));
    if (q.op === "compare") return wrap(eq(col(num(q.a), g(rep("", q.a))) + col(box) + col(num(q.b), g(rep("", q.b)))));
    if (q.op === "plus") return wrap(eq(col(num(q.a), g(rep("", q.a))) + sg("+") + col(num(q.b), g(rep("", q.b), q.a)) + sg("=") + col(box)));
    if (q.op === "minus") {
      // po prvej chybe veci pod oboma číslami (rozdiel si dieťa nájde samo), po druhej jeden obrázok po lopate
      if (nb) return wrap(eq(plain + sg("−") + col(num(q.b)) + sg("=") + col(box)) + pic(things(rep("", q.a - q.b).concat(rep("out", q.b)), true)));
      return wrap(eq(col(num(q.a), g(rep("", q.a))) + sg("−") + col(num(q.b), g(rep("", q.b))) + sg("=") + col(box)));
    }
    if (q.op === "three" && nb) {
      var plainRow = "", cells = [];
      for (var m = 0; m < q.t.length; m += 2) {
        if (m) plainRow += sg(q.t[m - 1]);
        plainRow += col(num(q.t[m]));
        if (q.t[m - 1] === "−") { // ubudne: preškrtnú sa posledné ešte nepreškrtnuté veci
          for (var z = cells.length - 1, left = q.t[m]; z >= 0 && left; z--) if (!cells[z]) { cells[z] = "out"; left--; }
        } else cells = cells.concat(rep("", q.t[m]));
      }
      return wrap(eq(plainRow + sg("=") + col(box)) + pic(things(cells, true)));
    }
    if (q.op === "three") {
      var row = "", at = 0;
      for (var k = 0; k < q.t.length; k += 2) {
        if (k) row += sg(q.t[k - 1]);
        var minus = q.t[k - 1] === "−";
        row += col(num(q.t[k]), g(rep(minus && nb ? "out" : "", q.t[k]), minus ? 0 : at));
        at = minus ? at - q.t[k] : at + q.t[k]; // ďalšia skupina sa dopočítava od toho, čo práve zostalo
      }
      return wrap(eq(row + sg("=") + col(box)));
    }
    if (q.op === "missing") {
      if (q.s === "+") return wrap(eq(col(num(q.a), g(rep("", q.a))) + sg("+") + col(box, g(rep(nb ? "add" : "gap", q.c - q.a), q.a)) + sg("=") + col(num(q.c))));
      if (nb) return wrap(eq(plain + sg("−") + col(box) + sg("=") + col(num(q.c))) + pic(things(rep("", q.c).concat(rep("out", q.a - q.c)), true)));
      return wrap(eq(col(num(q.a), g(rep("", q.a))) + sg("−") + col(box) + sg("=") + col(num(q.c), g(rep("", q.c)))));
    }
    return "";
  }
  function mathHint(item) {
    var q = item[2].q, u = L().ui, lv = L().levels[S.level];
    return q.op === "count" ? u.hCount : q.op === "load" ? fill(u.hLoad, { n: q.n }) : q.op === "compare" ? u.hCompare
      : q.op === "missing" ? u.hMissing : q.op === "split" ? u.hSplit : lv.hint;
  }
  function mathPad(item) {
    var q = item[2].q, nums = mathNums(), want = S.showAns ? String(q.ans) : "";
    function key(v, label) {
      return '<button type="button" class="mkey' + (want && want !== v ? " dim" : "") + '" data-act="ans" data-v="' + esc(v) + '">' + esc(label) + "</button>";
    }
    if (q.op === "compare") return '<div class="controls mpad mcmp3">' + key("<", "<") + key("=", "=") + key(">", ">") + "</div>";
    if (q.op === "load") return '<div class="controls mpad mone"><button type="button" class="ok" data-act="mload" aria-label="' + esc(t("ok")) + '">' + IC.yes + "</button></div>";
    // číselník 0 až 10 vždy na tom istom mieste; neprebrané čísla sú prázdne miesta
    var keys = "", few = mathMax() <= 5;
    // do päť: len prebrané čísla v jednom vycentrovanom rade; od šiestich celý číselník 0–10 na stálych miestach
    for (var v = 0; v <= 10; v++) keys += nums.indexOf(v) >= 0 ? key(String(v), String(v)) : few ? "" : '<span class="mkey gap" aria-hidden="true"></span>';
    return '<div class="controls mpad' + (few ? " mfew" : "") + '" style="--cols:' + (few ? nums.length : 6) + '">' + keys + "</div>";
  }
  function mathSay(item) {
    var q = item[2].q, w = L().ui.say;
    function sp(x) { return String(x).replace("+", w.plus).replace("−", w.minus); }
    if (q.op === "plus") return q.a + " " + w.plus + " " + q.b + " " + w.is + " " + w.what + "?";
    if (q.op === "minus") return q.a + " " + w.minus + " " + q.b + " " + w.is + " " + w.what + "?";
    if (q.op === "three") return q.t.map(sp).join(" ") + " " + w.is + " " + w.what + "?";
    if (q.op === "split") return q.n + " " + w.is + " " + q.a + " " + w.plus + " " + w.what + "?";
    if (q.op === "missing") return q.a + " " + sp(q.s) + " " + w.what + " " + w.is + " " + q.c + "?";
    return mathHint(item);
  }
  function mathText(q) { // príklad s výsledkom, na víťaznú obrazovku
    if (q.op === "plus") return q.a + " + " + q.b + " = " + q.ans;
    if (q.op === "minus") return q.a + " − " + q.b + " = " + q.ans;
    if (q.op === "three") return q.t.join(" ") + " = " + q.ans;
    if (q.op === "missing") return q.a + " " + q.s + " " + q.ans + " = " + q.c;
    if (q.op === "split") return q.n + " = " + q.a + " + " + q.ans;
    if (q.op === "compare") return q.a + " " + q.ans + " " + q.b;
    return String(q.ans);
  }
  // Číslo v mriežke jazdy (na šírku dielik pruhu): zelené = na prvý pokus, červené = chyba, ešte sa vráti,
  // žlté = chyba už opravená (rodič 26. 12. 2026). Rovnako v čítaní, počítaní aj vo vyšších ročníkoch.
  function gridBtn(i) {
    var fixed = S.done[i] && S.missed[i], cls = i === S.pos ? "cur" : fixed ? "done fixed" : S.done[i] ? "done" : S.retry[i] ? "retry" : "";
    var say = cls === "done fixed" ? t("dotFixed") : cls === "retry" ? t("dotBad") : "";
    return '<button class="' + cls + '" data-act="jump" data-i="' + i + '"' + (say ? ' aria-label="' + (i + 1) + ", " + esc(say) + '"' : "") + (cls === "cur" ? ' aria-current="step" data-v="' + routeT().e + '"' : "") + ">" + (i + 1) + "</button>";
  }
  function fbHtml() {
    return S.fb === "ok" ? '<span class="mfb ok' + (S.missed[S.pos] ? " fixed" : "") + '" aria-hidden="true">' + IC.yes + '</span>' : S.fb === "no" ? '<span class="mfb no">' + esc(t("tryAgain")) + "</span>" : S.fb === "x" ? '<span class="mfb x" aria-hidden="true">' + IC.no + '</span>' : "";
  }
  function renderMathPlay() {
    var lv = L().levels[S.level], n = S.order.length, item = S.order[S.pos], meta = item[2] || {};
    var d = S.order.filter(function (_, i) { return S.done[i]; }).length, pct = (d / n) * 100;
    var ilv = L().levels.filter(function (x) { return x.id === itemLevel(item); })[0] || lv;
    var eyebrow = t("of", { kind: L().ui.kinds.math, a: shownNo(), b: n });
    var note = S.say || (meta.taste ? t("taste") : "");
    app.innerHTML =
      '<div class="topbar">' +
      '<button class="icon-btn" data-act="map" aria-label="' + esc(t("back")) + '">' + IC.back + "</button>" +
      "<h1>" + rideTitle(lv) + "</h1>" +
      '<span class="count">' + "" + "</span></div>" +
      '<div class="rail" role="progressbar" aria-valuemin="0" aria-valuemax="' + n + '" aria-valuenow="' + d + '" aria-label="' + esc(t("mastered", { a: d, b: n })) + '">' +
      '<div class="track"><div class="fill" style="width:' + pct + '%"></div></div>' +
      '<span class="loco" style="left:calc(22px + (100% - 44px) * ' + (pct / 100) + ')">' + routeT().e + "</span></div>" +
      '<section class="card mcard">' +
      '<div class="mhead"><div class="eyebrow">' + esc(eyebrow) + '</div><span class="mfb-slot" id="mfb" aria-live="polite">' + fbHtml() + "</span></div>" +
      '<div class="note' + (S.say ? " say" : "") + '">' + esc(note) + "</div>" +
      '<div class="mq' + (item[2].q.op === "load" ? "" : " xq") + '" id="word">' + mathQuestion(item) + "</div>" +
      '<p class="hint mhint">' + (canSpeak ? '<button class="chip-btn" data-act="mspeak" aria-label="' + esc(t("listen")) + '">🔊</button> ' : "") + esc(mathHint(item)) + "</p>" +
      "</section>" +
      mathPad(item) +
      '<div class="grid">' +
      S.order.map(function (_, i) {
        return gridBtn(i);
      }).join("") +
      "</div>" +
      '<details class="tip"><summary>' + esc(t("tipTitle")) + "</summary><p>" + esc(ilv.tip) + "</p></details>" +
      '<div class="foot"><button class="btn link" data-act="restart">↺ ' + esc(t("restart")) + "</button></div>";
  }
  // Odpoveď dieťaťa. Správne: zelená ✓ vpravo hore (po chybe žltá) a ďalej ako ✓ pri čítaní. Zle: červené „Zkus to znovu“
  // a obrázok s vecami; 2. chyba veci s číslami; 3. chyba appka ukáže výsledok a dieťa naň ťukne.
  function mathAnswer(v) {
    if (S.busy) return;
    var item = S.order[S.pos], q = item[2].q;
    if (String(q.ans) === String(v)) {
      S.say = ""; S.fb = "ok";
      var slot = document.getElementById("mfb"); if (slot) slot.innerHTML = fbHtml();
      var nt = document.querySelector(".note"); if (nt) { nt.textContent = ""; nt.classList.remove("say"); }
      var box = document.querySelector(".mbox"); if (box) { box.className = "mans"; box.textContent = String(q.ans); }
      ok(); return;
    }
    if (S.showAns) return;
    if (!extraItem(item) && !S.missed[S.pos] && !S.done[S.pos]) { markItem(itemLevel(item), item[0], false); save(); }
    S.missed[S.pos] = true; S.retry[S.pos] = true; delete S.done[S.pos]; S.fb = "no";
    var n = S.tries[S.pos] = (S.tries[S.pos] || 0) + 1;
    play([[392, 0, 0.16, "sine"], [330, 0.13, 0.26, "sine"]]);
    if (n >= 2) {
      // Druhá chyba: červené ✕, ukáž výsledok po lopate a choď na ďalší príklad; tento sa v jazde ešte vráti.
      S.fb = "x"; S.showAns = true; S.busy = true; S.say = fill(t("wasIt"), { x: q.ans });
      if (q.op === "load") S.load = rep(true, q.n);
      render(); speak(String(q.ans));
      var at = S.order, pos = S.pos, lv = L().levels[S.level];
      setTimeout(function () {
        if (S.view !== "play" || S.order !== at) return;
        S.tries[pos] = 1; // keď sa vráti, hneď s pomocou pod číslami
        var nxt = nextOpen(lv, pos);
        goTo(nxt < 0 ? pos : nxt);
      }, calm ? 1200 : 2600);
      return;
    }
    S.say = "";
    render();
    var el = document.getElementById("word"); if (el) el.classList.add("wobble");
  }
  function renderPlay() {
    if (L().levels[S.level].gen === "math") return renderMathPlay();
    if (S.order[S.pos][2] && S.order[S.pos][2].q2) return G2.render();
    var lv = L().levels[S.level], n = S.order.length;
    var item = S.order[S.pos], meta = item[2] || {};
    var d = S.order.filter(function (_, i) { return S.done[i]; }).length, pct = (d / n) * 100;
    var eyebrow = t("of", { kind: L().ui.kinds[meta.kind || lv.kind], a: shownNo(), b: n });
    // Každý prvok karty má svoje pevné miesto, aby sa obrazovka medzi Položkami nehýbala:
    // čo Položka nemá, zostane ako neviditeľná výplň.
    function slot(on, html) { return '<span class="slot' + (on ? "" : " off") + '">' + html + "</span>"; }
    var extras = "";
    var anySyl = S.order.some(hasSyllables), anyPic = S.order.some(function (it) { return it[1]; });
    // rodič 20. 12. 2026: karta čistá, bez tlačidiel Rozdělit / Poslechni / Co to je;
    // slabiky sa rozdelia ťuknutím na slovo, obrázok sa ukáže až po prečítaní
    if (anyPic) extras += slot(true, S.revealed && item[1] ? '<span class="picture" role="img">' + item[1] + "</span>" : '<span class="pic-wait"></span>');
    // Jedna veľkosť písma na celé Sedenie: podľa najdlhšej Položky.
    var size = Math.max.apply(null, S.order.map(function (it) { return sizeN(it, lv); }));
    var note = meta.pseudo ? t("pseudo") : meta.taste ? t("taste") : meta.vyslovnost ? t("saidAs", { x: meta.vyslovnost }) : "";
    app.innerHTML =
      '<div class="topbar">' +
      '<button class="icon-btn" data-act="map" aria-label="' + esc(t("back")) + '">' + IC.back + "</button>" +
      "<h1>" + rideTitle(lv) + "</h1>" +
      '<span class="count">' + "" + "</span></div>" +
      '<div class="rail" role="progressbar" aria-valuemin="0" aria-valuemax="' + n + '" aria-valuenow="' + d + '" aria-label="' + esc(t("mastered", { a: d, b: n })) + '">' +
      '<div class="track"><div class="fill" style="width:' + pct + '%"></div></div>' +
      '<span class="loco" style="left:calc(22px + (100% - 44px) * ' + (pct / 100) + ')">' + routeT().e + "</span></div>" +
      '<section class="card">' +
      '<div class="eyebrow">' + esc(eyebrow) + "</div>" +
      '<div class="note">' + esc(note) + "</div>" +
      '<button class="word' + (lv.kind === "sentence" ? " sent" : "") + (store.hlasky && S.split ? " hl" : "") + '" id="word" data-act="toggle" title="' + esc(t("split")) + '" style="--n:' + size + '" aria-label="' + esc(plain(item)) + '">' + wordHtml(item, lv, S.split) + "</button>" +
      '<p class="hint">' + esc(splitDef(lvOf(item)) && !S.split && canSplit(item) ? t("hintWhole") : store.hlasky && S.split && lvOf(item).kind !== "sentence" && lvOf(item).kind !== "letter" && canSplit(item) ? t("hintHlasky") : lvOf(item).hint) + "</p>" +
      '<div class="extras">' + extras + "</div>" +
      (store.tipSeen ? "" : '<div class="first-tip" role="note"><p>' + esc(t("tipFirst")) + '</p><button type="button" class="btn ghost" data-act="tipOk">' + esc(t("tipOk")) + "</button></div>") +
      "</section>" +
      '<div class="controls">' +
      // rodič 20. 12. 2026: pri prvom čítaní raz vysvetliť, kto ťuká ✓ a ✕ (zmizne po prvom ťuknutí)
      '<button class="ok" data-act="ok" aria-label="' + esc(t("ok")) + '">' + IC.yes + "</button>" +
      '<button class="nope" data-act="retry" aria-label="' + esc(t("retry")) + '">' + IC.no + "</button></div>" +
      '<div class="steps">' +
      '<button class="icon-btn" data-act="prev" aria-label="' + esc(t("prev")) + '">' + IC.back + "</button>" +
      '<button class="icon-btn" data-act="next" aria-label="' + esc(t("nextItem")) + '">' + IC.fwd + "</button></div>" +
      '<div class="grid">' +
      S.order.map(function (_, i) {
        return gridBtn(i);
      }).join("") +
      "</div>" +
      '<details class="tip"><summary>' + esc(t("tipTitle")) + "</summary><p>" + esc(lv.tip) + "</p></details>" +
      '<div class="foot"><button class="btn link" data-act="restart">↺ ' + esc(t("restart")) + "</button></div>";
  }

  // Rodič 20. 12. 2026: víťazná obrazovka nemá byť zakaždým rovnaká; pochvala a pohár sa striedajú
  // (v rámci jednej víťaznej obrazovky ostane rovnaké aj po novom vykreslení).
  function winPick(list) { return list[(S.winSeed || 0) % list.length]; }
  function tipGone() { if (!store.tipSeen) { store.tipSeen = true; save(); var ft = document.querySelector(".first-tip"); if (ft) ft.remove(); } }
  function todayRides() { return store.today && store.today.day === today() ? store.today.n : 0; }
  function renderWin() {
    var last = levelAfter() < 0, lv = L().levels[S.level];
    var st = levelInfo(lv).state, stay = !passed(st);
    var msg = S.levelUp === "star" ? t("winStar", { n: S.upN }) : S.levelUp === "good" ? t("winGood", { n: S.upN })
      : st === "learning" && S.rideShare >= PASS ? t("winAlmost") : t("winRide");
    app.innerHTML =
      '<section class="win' + (isB() && S.newSticker >= 0 ? " has-sticker" : "") + '">' +
      '<div class="trophy">' + (S.levelUp === "star" ? "⭐" : winPick(world().trophies || ["🏆"])) + "</div>" +
      "<h1><span>" + esc(t("winLine1", { name: store.name })) + "</span><span>" + esc(winPick(L().ui.winCheers || [t("winLine2")])) + "</span></h1>" +
      "<p>" + esc(msg) + "</p>" +
      // rodič 20. 12. 2026: nová nálepka a otázka na odmenu hneď pod pochvalou, nie až pod trasou
      (isB() && S.newSticker >= 0 ? certHtml(R.stickers >= R.goal) : "") +
      '<div class="actions">' +
      (stay || last ? '<button class="btn primary firm" data-act="again">' + esc(t("againRide")) + " →</button>" : "") +
      (last ? "" : '<button class="btn ' + (stay ? "ghost" : "primary") + '" data-act="nextLevel">' + esc(t("nextLevel")) + " →</button>") +
      (stay || last ? "" : '<button class="btn ghost firm" data-act="again">' + esc(t("againRide")) + "</button>") +
      '<button class="btn ghost" data-act="map">' + esc(t("toMap")) + "</button>" +
      "</div>" +
      '<p class="how win-day">' + esc(todayRides() >= 2 ? t("dayEnough") : t("dayHint")) + "</p>" +
      (isB() && S.newSticker >= 0 ? askPrizeHtml() : "") +
      canDoHtml(lv) +
      (isB() ? collHtml(true) : "") +
      '<p class="trip-line">' + esc(fill(routeT().arrived, { x: (function () { var st = routeStops(); return st[tripAt(tripPos(), st.length).i] || ""; })() })) + "</p>" +
      routeHtml(tripPos() - 1, true) +
      // po posune k trase sú horné tlačidlá mimo obrazovky: hlavné tlačidlo ešte raz pod trasou
      (endChoice() ? "" : '<div class="actions after-route">' + (stay || last ? '<button class="btn primary firm" data-act="again">' + esc(t("againRide")) + " →</button>"
        : '<button class="btn primary" data-act="nextLevel">' + esc(t("nextLevel")) + " →</button>") +
      '<button class="btn ghost" data-act="map">' + esc(t("toMap")) + "</button></div>") +
      (isB() ? boardHtml(S.newSticker) : "") +
      "</section>";
  }

  // ---------- logika levelu ----------
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = (Math.random() * (i + 1)) | 0, x = a[i]; a[i] = a[j]; a[j] = x;
    }
    return a;
  }
  function isDone(lv, pos) { return !!S.done[pos]; }
  function nextOpen(lv, from) {
    var n = S.order.length;
    for (var k = 1; k <= n; k++) {
      var i = (from + k) % n;
      if (!isDone(lv, i)) return i;
    }
    return -1;
  }
  function splitKey(lv) { return lv.kind === "sentence" ? "sent" : lv.make ? "make" : "on"; } // vety a slová druháka si pamätajú zvlášť
  function splitDef(lv) { return lv.kind !== "sentence" && !lv.make; } // predvolene po slabikách?
  function goTo(pos) {
    var lv = L().levels[S.level];
    S.pos = pos; S.revealed = false; S.busy = false; S.say = ""; S.fb = ""; S.showAns = false; S.load = [];
    S.typed = ""; S.sel = []; S.stage = 0; S.peek = false; S.g2show = false; S.g2hint = "";
    var o = store.open && store.open[S.rideKey];
    if (o && o.order === S.order) { o.pos = pos; o.ok = S.okCount; o.tries = S.tries; save(); }
    clearFx(); // na pomalom zariadení nesmie zvyšok oslavy zakryť ďalšie slovo
    S.split = splitDef(lv) !== !!(store.splitTog && store.splitTog[splitKey(lv)]); // druhák číta celé slovo, slabiky až po ťuknutí; ťuknutie platí aj pre ďalšie slová a jazdy (rodič 23. 12. 2026)
    S.view = "play"; render();
  }

  // Jedno Sedenie zo Slovníka: nezvládnuté slová Levelu, zvolené Témy majú prednosť,
  // zvyšok doplní Základná sada; zhruba každé štvrté slovo je Ochutnávka z ďalšieho Levelu.
  var RIDE = 20, FIRST_RIDE = 10;
  // Rodič 31. 12. 2026: úplne prvá jazda čítania má len 10 položiek (noví ľudia dlhú nedokončili);
  // platí, kým dieťa nedokončí prvú jazdu čítania v ktoromkoľvek leveli. Ďalšie sú ako predtým.
  function firstRead() {
    if (isMath() || grade2()) return false;
    function any(all, has) { // vo všetkých jazykoch, bez počítania (id „m-…“)
      return Object.keys(all || {}).some(function (lg) {
        return Object.keys(all[lg] || {}).some(function (id) { return id.indexOf("m-") !== 0 && has(all[lg][id]); });
      });
    }
    return !any(store.log, function (g) { return g && g.days && g.days.length; }) && !any(store.progress, function (l) { return l && l.length; });
  }
  function rideN(lv) { return lv && lv.ride ? lv.ride : isMath() ? MATH_RIDE : firstRead() ? FIRST_RIDE : RIDE; }
  function byEase(a, b) { return a[2].narocnost - b[2].narocnost || Math.random() - 0.5; }
  // Poradie: slová s chybou, rozpracované (nie dnes), nové (Témy majú prednosť), potom zvyšok.
  function pickWords(level, count) {
    if (level.gen === "math" || (level.make && level.kind !== "word" && level.kind !== "sentence")) return pickMath(level, count);
    var seen = masteredList(level.id), d = today(), all = levelItems(level);
    var missed = [], growing = [], fresh = [], rest = [];
    all.forEach(function (it) {
      var r = itemRec(level.id, it[0]);
      if (r && r[1]) missed.push(it);
      else if (itemKnown(r) || (r && r[0][r[0].length - 1] === d)) rest.push(it);
      else if (r || seen.indexOf(it[0]) >= 0) growing.push(it);
      else fresh.push(it);
    });
    function inTheme(it) { return it[2].temy.some(function (x) { return store.themes.indexOf(x) >= 0; }); }
    function byTheme(list) {
      var themed = list.filter(inTheme).sort(byEase);
      var base = list.filter(function (it) { return !inTheme(it) && it[2].temy.indexOf("zaklad") >= 0; }).sort(byEase);
      var other = list.filter(function (it) { return !inTheme(it) && it[2].temy.indexOf("zaklad") < 0; }).sort(byEase);
      var lead = themed.slice(0, Math.ceil(count * 2 / 3));
      return lead.concat(base, other, themed.slice(lead.length));
    }
    missed = shuffle(missed); growing = byTheme(growing);
    var a = Math.ceil(count / 4), b = Math.ceil(count / 3);
    return missed.slice(0, a).concat(growing.slice(0, b), byTheme(fresh), missed.slice(a), growing.slice(b), shuffle(rest)).slice(0, count);
  }
  // Na zopakovanie: pár slov zo starších zvládnutých Levelov, najdlhšie nevidené ako prvé.
  var REVIEW = 3;
  function reviewN() { return isMath() ? 2 : REVIEW; }
  // Rodič 19. 12. 2026: do jazdy nepatrí nič z nižšieho levelu; staršie levely opakuje kontrola cez „Pokračovat“.
  function reviewWords() { return []; }

  // Ochutnávky až keď posledná jazda Levelu dopadla aspoň na 85 % na prvý pokus.
  function rideStats(levelId) {
    var r = store.rides[store.lang] || (store.rides[store.lang] = {});
    return r[levelId] || (r[levelId] = { count: 0, best: 0, last: 0 });
  }
  function recordRide() {
    var levels = L().levels, lv = levels[S.level], main = 0, first = 0, mix = 0, mixFirst = 0, mixLv = "";
    S.order.forEach(function (it, k) {
      if (it[2] && it[2].mix) { mix++; mixLv = it[2].lvl; if (S.done[k] && !S.missed[k]) mixFirst++; return; }
      if (it[2] && (it[2].taste || it[2].pseudo || it[2].review)) return;
      main++;
      if (S.done[k] && !S.missed[k]) first++;
    });
    S.levelUp = "";
    if (mix >= 5) levels.forEach(function (o, i) { // aj utvrdzovaný level má z jazdy svoj výsledok
      if (o.id !== mixLv) return;
      var up = logRide(o, mixFirst / mix);
      if (up === "star") { S.levelUp = up; S.upN = i + 1; }
    });
    if (!main) { save(); return; }
    var up = logRide(lv, first / main);
    if (up && S.levelUp !== "star") { S.levelUp = up; S.upN = S.level + 1; }
    S.rideShare = first / main;
    save();
  }
  function logRide(lv, share) { // zapíše výsledok jazdy levelu; vráti "star"/"good", keď sa level posunul
    var st = rideStats(lv.id), g = levelLog(lv.id), d = today();
    st.count++; st.last = share; st.best = Math.max(st.best || 0, share);
    var was = levelInfo(lv).state;
    g.days.push([d, Math.round(share * 100) / 100]); g.days = g.days.slice(-40);
    // ★: tretí úspešný deň, aspoň týždeň po prvom
    var from = g.set === "practice" ? g.setAt : "", wins = [];
    g.days.forEach(function (x) { if (x[0] >= from && x[1] >= PASS && wins.indexOf(x[0]) < 0) wins.push(x[0]); });
    if (!g.star && wins.length >= KNOWN_DAYS && daysBetween(wins[0], wins[wins.length - 1]) >= STAR_GAP) g.star = d;
    var now = levelInfo(lv).state;
    return now !== was && (now === "star" || (now === "good" && !passed(was))) ? now : "";
  }
  function buildRide(i) {
    var levels = L().levels, lv = levels[i], next = levels[i + 1];
    var ready = (rideStats(lv.id).last || 0) >= PASS;
    var tasters = !lv.make && ready && next && usesDict(next) && levelInfo(next).state === "learning"
      ? pickWords(next, Math.floor(rideN() / 4)).map(function (it) {
          var meta = {}; for (var k in it[2]) meta[k] = it[2][k];
          meta.taste = true; return [it[0], it[1], meta];
        })
      : [];
    var review = reviewWords(i);
    var main = shuffle(fillUp(pickWords(lv, rideN(lv) - tasters.length - review.length), lv, rideN(lv) - tasters.length - review.length).concat(review)), out = [];
    main.forEach(function (it, k) {
      out.push(it);
      if ((k + 1) % 3 === 0 && tasters.length) out.push(tasters.shift());
    });
    return addPseudo(out.concat(tasters), lv);
  }
  // Vymyslené slová (rodič 24. 12. 2026, proti hádaniu podľa začiatku slova): skutočné slovo levelu
  // s inou samohláskou v jednej slabike (MA-SO → MA-SU). Stavba aj písmená ostanú, uhádnuť sa nedá.
  // Nepočítajú sa do postupu; po ✓ sa ukáže mimozemšťan.
  var PSEUDO_BAD = ["prd", "sra", "ser", "kak", "kurv", "pič", "píč", "pic", "čůr", "čur", "hovn", "jeb", "mrd", "kokot", "debil", "kret", "buzn", "chca", "zadek", "prc", "šuk", "kund", "pind", "fuk", "lul", "pyj", "sex", "čub", "děvk", "idiot", "blb", "smrd", "zmrd", "hajzl", "pakl"];
  // bežné slová a tvary, ktoré v Slovníku nie sú, ale zmenou samohlásky by vznikli (z UX review 24. 12. 2026)
  var PSEUDO_REAL = ["papa", "hady", "kose", "leda", "gama", "beta", "lono", "kaci", "malo", "mela", "dole", "mame", "mate", "tady", "tedy", "doma", "lesa", "pata", "repa", "vole", "kolo", "kola", "nese", "nosi", "pije", "peje", "laje", "myje", "meje", "maje", "seda", "sady", "sopa", "rasa", "lopota"];
  function bare(x) { return x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ů/g, "u"); }
  var dictWords = null;
  function realWord(x) {
    if (!dictWords) {
      dictWords = {};
      ((window.SLOVNIK || {})[store.lang] || []).forEach(function (w) { dictWords[bare(w.slovo.replace(/-/g, ""))] = 1; });
      PSEUDO_REAL.forEach(function (w) { dictWords[w] = 1; });
    }
    return !!dictWords[bare(x)];
  }
  function pseudoFrom(word) {
    var ch = word.split(""), ok = learnedLetters(), spots = [];
    function vow(c) { return c && (ALL_V + "ě").indexOf(c) >= 0; }
    function near(i, d) { var j = i + d; while (ch[j] === "-") j += d; return ch[j]; }
    // vo viacslabičnom slove sa posledná slabika nemení: inak by vznikali skutočné tvary (MASO → MASU, MASE)
    var last = word.lastIndexOf("-");
    if (last < 0) return ""; // jednoslabičné slová sa nemenia: skoro vždy vznikne skutočné (VLAK → VLEK, JDE → JDU)
    ch.forEach(function (c, i) { if ("aeou".indexOf(c) >= 0 && i < last && !vow(near(i, -1)) && !vow(near(i, 1))) spots.push(i); });
    shuffle(spots);
    for (var k = 0; k < spots.length; k++) {
      var i = spots[k], alt = shuffle("aeou".replace(ch[i], "").split("")).filter(function (v) { return !school() || schoolUpTo() === "all" || ok.indexOf(v) >= 0; });
      for (var m = 0; m < alt.length; m++) {
        var c2 = ch.slice(); c2[i] = alt[m];
        var w = c2.join(""), flat = w.replace(/-/g, "");
        if (realWord(flat) || PSEUDO_BAD.some(function (b) { return flat.indexOf(b) >= 0; })) continue;
        return w;
      }
    }
    return "";
  }
  function addPseudo(list, lv) {
    var n = store.pseudo || 0;
    if (!n || firstRead() || !lv || !lv.dict || !(window.SLOVNIK || {})[store.lang] || list.length < 8) return list;
    var used = {}, made = [];
    shuffle(levelItems(lv).filter(function (it) { return !it[2].vlastniJmeno && !(it[2].znaky || []).length; })).some(function (it) {
      var w = pseudoFrom(it[0]);
      if (w && !used[w]) { used[w] = 1; made.push([w, "👽", { temy: [], narocnost: it[2].narocnost, pseudo: true, lvl: lv.id, kind: lv.kind }]); }
      return made.length >= n;
    });
    var out = list.slice(), step = Math.floor(out.length / (made.length + 1));
    made.forEach(function (it, k) { // nahradí slovo levelu, nie ochutnávku ani slovo z utvrdzovaného levelu
      var start = Math.max(2, step * (k + 1) + Math.floor(Math.random() * 3) - 1); // nie vždy na tom istom mieste
      for (var p = start; p < out.length; p++) {
        var m = out[p][2] || {};
        var near = (out[p - 1] && out[p - 1][2] && out[p - 1][2].pseudo) || (out[p + 1] && out[p + 1][2] && out[p + 1][2].pseudo);
        if (!m.taste && !m.mix && !m.pseudo && !near) { out[p] = it; break; }
      }
    });
    return out;
  }
  function extraItem(it) { return !!(it && it[2] && (it[2].taste || it[2].pseudo)); }
  // Počítanie má málo rôznych príkladov (napr. 1 až 5): jazda sa doplní opakovaním, aby mala plnú dĺžku.
  function fillUp(list, lv, n) {
    if (lv.gen !== "math" || !list.length) return list;
    var out = list.slice();
    while (out.length < n) out = out.concat(shuffle(list.slice()));
    return out.slice(0, n);
  }
  // Položky levelu bez Slovníka (písmená, slabiky): najprv tie s chybou, potom ostatné.
  function pickPlain(lv, count) {
    var missed = [], rest = [];
    levelItems(lv).forEach(function (it) { var r = itemRec(lv.id, it[0]); (r && r[1] ? missed : rest).push(it); });
    return shuffle(missed).concat(shuffle(rest)).slice(0, count);
  }
  function tagged(it, lv, key) {
    var meta = {}; for (var k in it[2] || {}) meta[k] = it[2][k];
    meta[key] = true; meta.lvl = lv.id; meta.kind = lv.kind; return [it[0], it[1], meta];
  }
  // Zmiešaná jazda: utvrdzovaný level a nový v pomere, ktorý určí rodič (predvolene 3 : 2),
  // v pravidelnom rytme, napr. 3 staré a 2 nové stále dokola.
  function mixRide(i, f) {
    var RIDE = rideN(L().levels[i]);
    var levels = L().levels, lv = levels[i], old = levels[f], m = store.mix, nNew = Math.round(RIDE * m / 5);
    var nw = shuffle(fillUp(usesDict(lv) ? pickWords(lv, RIDE) : pickPlain(lv, RIDE), lv, RIDE).slice());
    var ol = shuffle(fillUp(usesDict(old) ? pickWords(old, RIDE) : pickPlain(old, RIDE), old, RIDE).map(function (it) { return tagged(it, old, "mix"); }));
    var a = nw.slice(0, nNew), b = ol.slice(0, RIDE - nNew);
    if (a.length < nNew) b = ol.slice(0, RIDE - a.length);
    if (b.length < RIDE - nNew) a = nw.slice(0, RIDE - b.length);
    var out = [];
    while (a.length || b.length) {
      for (var k = 0; k < 5 - m && b.length; k++) out.push(b.shift());
      for (k = 0; k < m && a.length; k++) out.push(a.shift());
    }
    return addPseudo(out, lv);
  }
  // Rozrobená jazda: kto odskočí na trať a vráti sa na ten istý level, pokračuje tam, kde prestal
  // (čítanie aj počítanie). Nová jazda len cez „Začít znovu“ dolu pod jazdou. Platí najviac 3 dni.
  function openRide(id) {
    var open = store.open || {}, pre = (isMath() ? "m" : "r") + "/" + store.lang + "/";
    for (var k in open) {
      if (k.indexOf(pre) !== 0) continue;
      var parts = k.split("/"), o = open[k];
      if ((parts[3] || parts[2]) === id && o && o.order && o.day && daysBetween(o.day, today()) <= 3) {
        var a = Object.keys(o.done || {}).filter(function (x) { return o.done[x]; }).length;
        if (a > 0 && a < o.order.length) return { a: a, b: o.order.length };
      }
    }
    return null;
  }
  // Po zmene posledného písmena sa zahodí rozrobená jazda, v ktorej ešte čaká neprebraté písmeno; iné jazdy ostanú.
  function dropUnread() {
    if (grade2() || !store.open) return;
    Object.keys(store.open).forEach(function (k) {
      var o = store.open[k];
      if (k.indexOf("r/" + store.lang + "/") === 0 && o && o.order && o.order.some(function (it, i) { return !(o.done || {})[i] && !readable(String(it[0])); })) delete store.open[k];
    });
  }
  function rideKey(lv, f) { return (isMath() ? "m" : "r") + "/" + store.lang + "/" + lv.id + "/" + (f >= 0 ? L().levels[f].id : ""); }
  function openLevel(i, fresh) {
    var f = -1, tapped = i;
    // Jazda levelu má len jeho položky (rozhodol rodič 19. 12. 2026: nikdy sa nemieša s nižším levelom).
    // Keď level už ide (sám alebo „Utvrzujeme“), primieša sa k nemu najbližší vyšší level v pomere z nastavení.
    // Diktát a príbehy (solo) sa s ničím nemiešajú.
    if (!L().levels[i].solo && passed(levelInfo(L().levels[i]).state)) {
      for (var j = i + 1; j < L().levels.length; j++) if (!L().levels[j].solo && levelItems(L().levels[j]).length) { f = i; i = j; break; }
    }
    var lv = L().levels[i];
    S.level = i; S.from = tapped; S.mixOf = f; S.retry = {}; S.done = {}; S.missed = {}; S.tries = {}; S.okCount = 0; S.levelUp = ""; S.upN = i + 1; S.rideShare = 0;
    S.t0 = S.tLast = Date.now(); S.tAct = 0; // dĺžka jazdy a čas aktívneho ťukania pre analytiku (pauzy nad 1 min sa nerátajú)
    var key = rideKey(lv, f), open = store.open || (store.open = {}), was = open[key];
    function old(o) { return !o || !o.day || daysBetween(o.day, today()) > 3; }
    for (var k in open) if (old(open[k])) delete open[k];
    was = open[key];
    if (!fresh && was && was.order && was.order.length) {
      S.order = was.order; S.done = was.done || {}; S.missed = was.missed || {}; S.retry = was.retry || {}; S.tries = was.tries || {};
      S.okCount = was.ok || 0; S.rideKey = key; open[key] = was;
      var at = S.done[was.pos] ? nextOpen(lv, was.pos) : was.pos;
      goTo(at >= 0 && at < S.order.length ? at : 0); return;
    }
    if (f >= 0) S.order = mixRide(i, f);
    else if (usesDict(lv)) S.order = buildRide(i);
    else {
      S.order = levelItems(lv).slice();
      if (firstRead()) { // najprv prvé písmená podľa učebnice, dlhé samohlásky až nakoniec
        var isLong = function (it) { return /^[áéíóúůý]$/i.test(it[0]); };
        S.order = S.order.filter(function (it) { return !isLong(it); }).concat(S.order.filter(isLong)).slice(0, FIRST_RIDE);
      }
      S.order = shuffle(S.order);
      if (!S.order.length) { S.view = "map"; render(); return; }
    }
    track("jazda-zacatek", { level: lv.id, smisena: f >= 0 ? "ano" : "ne", dni: daysBucket(), trasa: routeKind() });
    S.rideKey = key; open[key] = { day: today(), order: S.order, done: S.done, missed: S.missed, retry: S.retry, tries: S.tries, pos: 0, ok: 0 };
    goTo(0);
  }
  // Názov jazdy: zmiešaná jazda nesie názov levelu, na ktorý sa ťuklo, a číslo primiešaného („2. Slabiky + 3.“).
  function rideTitle(lv) {
    var f = S.mixOf;
    return f >= 0 ? (f + 1) + ". " + esc(L().levels[f].title) + " + " + (S.level + 1) + "." : (S.level + 1) + ". " + esc(lv.title);
  }
  // Číslo položky v jazde: koľko je hotových + táto, aby počítadlo pri vrátených slovách neskákalo späť.
  function shownNo() {
    function seen(i) { return S.done[i] || S.missed[i] || S.retry[i]; } // hotové alebo už raz skúšané
    var n = S.order.length, d = S.order.filter(function (_, i) { return seen(i); }).length;
    return Math.min(n, d + (seen(S.pos) ? 0 : 1));
  }
  function lvOf(item) { var id = itemLevel(item); return L().levels.filter(function (l) { return l.id === id; })[0] || L().levels[S.level]; }
  function itemLevel(item) { return (item[2] && item[2].lvl) || L().levels[S.level].id; }
  function resetLevel() { if (store.open) delete store.open[S.rideKey]; openLevel(S.from != null ? S.from : S.level, true); } // „Začít znovu“: nová jazda, nič sa nemaže
  function advance() {
    var lv = L().levels[S.level], nxt = nextOpen(lv, S.pos);
    if (nxt < 0) {
      var firstOk = S.order.filter(function (it, k) { return S.done[k] && !S.missed[k]; }).length;
      track("jazda-konec", { level: lv.id, prvniPokus: Math.round(100 * firstOk / Math.max(1, S.order.length)), dni: daysBucket(), sekundy: Math.round((Date.now() - (S.t0 || Date.now())) / 1000), aktivne: Math.round((S.tAct || 0) / 1000) });
      if (store.open) delete store.open[S.rideKey];
      S.winSeed = (store.wins = (store.wins || 0) + 1);
      store.today = store.today && store.today.day === today() ? { day: today(), n: store.today.n + 1 } : { day: today(), n: 1 };
      recordRide(); markDay(); moveTrip(); save(); S.newSticker = isB() ? collect() : -1; S.grewFrom = -1; S.view = "win"; S.busy = false; render(); fanfare(); fireworks(); return; }
    goTo(nxt);
  }
  function skipShow() { // rodič alebo dieťa ťukne počas veľkej oslavy: oslava skončí, príde ďalšie slovo
    if (!S.busy || !(S.bigUntil > Date.now()) || S.view !== "play") return false;
    S.bigUntil = 0; if (raf) cancelAnimationFrame(raf); raf = 0; wipeFx(); advance(); return true;
  }
  function ok() {
    if (skipShow()) return;
    if (S.busy) return;
    S.busy = true;
    var lv = L().levels[S.level], item = S.order[S.pos];
    // Ochutnávka sa do Zvládnutia nepočíta; slovo s chybou v tejto jazde už ako „na prvý pokus“ nie.
    if (!extraItem(item) && !S.done[S.pos] && !S.missed[S.pos]) markItem(itemLevel(item), item[0], true);
    S.done[S.pos] = true; delete S.retry[S.pos]; save();
    var el = document.getElementById("word");
    // Bežné „OK“ je len potvrdenie (zvuk, poskočenie slova, zelené číslo), bez prskavky.
    if (el) el.classList.add("pop");
    // Po prečítaní ukáž obrázok ako odmenu (dieťa už slovo prečítalo, nehádalo).
    var gift = document.querySelector(".extras .pic-wait");
    if (gift && item[1]) gift.outerHTML = '<span class="picture" role="img">' + item[1] + "</span>";
    // Väčšia oslava po každých `wow` správnych položkách (nastavuje rodič, predvolene 5).
    S.okCount++;
    var last = nextOpen(lv, S.pos) < 0;
    var big = !last && S.okCount >= store.wow;
    if (big) S.okCount = 0;
    if (big) { celebrate(); S.bigUntil = Date.now() + SHOW_MS; } else chime();
    var ride = S.order;
    var at = S.pos; // po preskočení oslavy (skipShow) už sa druhýkrát neposúva
    setTimeout(function () { if (S.view === "play" && S.order === ride && S.busy && S.pos === at) advance(); }, calm ? 350 : big ? SHOW_MS : item[1] ? 1000 : 750);
  }
  function retry() {
    if (skipShow()) return;
    if (S.busy) return;
    var lv = L().levels[S.level];
    var item = S.order[S.pos];
    if (!extraItem(item) && !S.missed[S.pos] && !S.done[S.pos]) { markItem(itemLevel(item), item[0], false); save(); }
    S.retry[S.pos] = true; S.missed[S.pos] = true; delete S.done[S.pos]; // aj hotové slovo sa po ✕ vráti
    // Krátke mäkké potvrdenie, že sa slovo ešte vráti, potom ďalšie.
    S.busy = true;
    var el = document.getElementById("word"), note = document.querySelector(".note"), at = S.order;
    if (el) el.classList.add("wobble");
    if (note) { note.textContent = t("retryNote"); note.classList.add("say"); }
    play([[392, 0, 0.16, "sine"], [330, 0.13, 0.26, "sine"]]);
    setTimeout(function () {
      if (S.view !== "play" || S.order !== at) return;
      var nxt = nextOpen(lv, S.pos);
      goTo(nxt < 0 ? S.pos : nxt);
    }, 850);
  }
  function step(d) {
    if (S.busy) return;
    var n = S.order.length;
    goTo((S.pos + d + n) % n);
  }

  // ---------- události ----------
  app.addEventListener("keydown", function (e) { // vozidlo na trase sa dá „ťuknúť“ aj klávesom
    var g = e.target.closest && e.target.closest('[data-act="van"]');
    if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); vanTap(g); }
  });
  app.addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]");
    if (!b) return;
    var act = b.dataset.act;
    if (S.view === "play" && S.tLast) { var now = Date.now(); S.tAct += Math.min(now - S.tLast, 60000); S.tLast = now; }
    if (act === "home") { S.view = "home"; render(); }
    else if (act === "grade") { setGrade(+b.dataset.v); save(); render(); track("nastaveni", { pole: "grade", hodnota: b.dataset.v, kde: "uvod" }); }
    else if (act === "wGrade") { // meno, písmeno a číslo prežijú nové vykreslenie
      var nm = $("w-name").value, on = function (id) { var x = document.querySelector("#" + id + ' [aria-pressed="true"]'); return x ? x.dataset.v : null; };
      if ($("w-school")) S.wPick = { "w-school": on("w-school"), "w-math": on("w-math") };
      setGrade(+b.dataset.v); render(); $("w-name").value = nm;
      if (S.wPick && $("w-school")) Object.keys(S.wPick).forEach(function (id) {
        document.querySelectorAll("#" + id + " button").forEach(function (x) { x.setAttribute("aria-pressed", String(x.dataset.v === S.wPick[id])); });
      });
    }
    else if (/^g[23]-/.test(act)) { if (grade2()) G2.act(act, b); }
    else if (act === "stories") { S.storyPend = null; S.view = "stories"; render(); window.scrollTo(0, 0); }
    else if (act === "comics") { S.view = "comics"; render(); window.scrollTo(0, 0); }
    else if (act === "comic") {
      S.comic = b.dataset.v; track("komiks", { komiks: S.comic }); S.view = "comic"; render(); window.scrollTo(0, 0);
      // „už jsme četli“ až keď dôjdu na poslednú stranu (tlačidlo ďalej v komikse je vypnuté)
      clearInterval(S.comicWatch);
      S.comicWatch = setInterval(function () {
        var f = document.querySelector(".comic-frame");
        if (!f || S.view !== "comic") { clearInterval(S.comicWatch); var g = S.comicPend; S.comicPend = 0; if (g && g !== 1 && S.view === "comics") g(); return; }
        try {
          // deti 20. 12. 2026: dočítané už na poslednej strane príbehu (napr. „10 / 10“), nie až na „Konec“
          var d = f.contentDocument, nx = d && d.getElementById("next"), pg = d && d.getElementById("pg"), m = pg && /^(\d+) \/ (\d+)$/.exec(pg.textContent.trim());
          if (!S.comicPend && (m && m[1] === m[2] || nx && nx.disabled)) { S.comicPend = comicDone(S.comic) || 1; S.comicAt = pg ? pg.textContent : ""; S.comicT = Date.now(); }
          if (S.comicPend && (pg && pg.textContent !== S.comicAt || Date.now() - S.comicT > 15000)) { var go = S.comicPend; S.comicPend = 0; clearInterval(S.comicWatch); if (go !== 1) go(); }
        } catch (e) { clearInterval(S.comicWatch); }
      }, 1000);
    }
    else if (act === "wStart") startWelcome();
    else if (act === "wMore") { // rozbalí na mieste, aby nezmizlo napísané meno
      S.wMore = true;
      $("w-more").hidden = false; $("w-more-help").remove(); b.remove();
      var wf = $("w-route-field"); wf.focus({ preventScroll: true });
      wf.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
    else if (act === "wWorld") { // bez nového vykreslenia, aby nezmizlo napísané meno
      var ownRoute = S.wRouteSet && store.routeKind;
      setWorld(b.dataset.v);
      if (ownRoute) store.routeKind = ownRoute; // trasu, ktorú rodič sám ťukol, svet neprepíše
      document.documentElement.dataset.world = store.world;
      document.querySelector(".welcome-pic").textContent = world().e;
      document.querySelectorAll("#w-world button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      document.getElementById("w-route").innerHTML = routeTiles(); // svet nastaví predvolenú trasu, dá sa prepísať
    }
    else if (act === "wRoute") {
      store.routeKind = b.dataset.v; S.wRouteSet = true;
      document.querySelectorAll("#w-route button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    }
    else if (act === "world") { setWorld(b.dataset.v); save(); render(); chime(); }
    else if (act === "tipOk") { store.tipSeen = true; save(); var ft = document.querySelector(".first-tip"); if (ft) ft.remove(); }
    else if (act === "wMath") {
      document.querySelectorAll("#w-math button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    }
    else if (act === "wLetter") { // druhé ťuknutie výber zruší
      var was = b.getAttribute("aria-pressed") === "true";
      document.querySelectorAll("#w-school button").forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
      if (!was) b.setAttribute("aria-pressed", "true");
    }
    else if (act === "map") { clearFx(); S.view = "map"; render(); }
    else if (act === "mod") { S.mqOpen = false; S.mod = b.dataset.v === "math" ? "math" : b.dataset.v === "spell" && grade2() ? "spell" : "read"; S.lvMenu = -1; S.view = "map"; render(); }
    else if (act === "ans") mathAnswer(b.dataset.v);
    else if (act === "rqPick") { store.school = store.school || {}; store.school[store.lang] = b.dataset.v; dropUnread(); S.mqOpen = false; S.lvMenu = -1; save(); render(); track("nastaveni", { pole: "school", hodnota: b.dataset.v, kde: "trat" }); }
    else if (act === "mqToggle") { S.mqOpen = !S.mqOpen; render(); }
    else if (act === "mqPick") { store.mschool = +b.dataset.v; S.mqOpen = false; S.lvMenu = -1; save(); render(); track("nastaveni", { pole: "mschool", hodnota: b.dataset.v, kde: "trat" }); }
    else if (act === "mload") mathAnswer((S.load || []).filter(Boolean).length);
    else if (act === "mslot") { if (!S.busy && !S.showAns) { S.load[+b.dataset.i] = !S.load[+b.dataset.i]; render(); } }
    else if (act === "mspeak") speak(mathSay(S.order[S.pos]));
    else if (act === "settings") openSettings();
    else if (act === "guide") { openGuide(); track("pruvodce"); }
    else if (act === "introNext") {
      var tr = document.getElementById("intro-track"), i = introAt();
      if (i >= introCards().length - 1) introEnd("hotovo");
      else introDots(i + 1), tr.scrollTo({ left: (i + 1) * tr.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
    else if (act === "introEnd") introEnd("preskocit");
    else if (act === "introGo") { // bodky: späť aj dopredu aj bez potiahnutia
      var tg = document.getElementById("intro-track"), k = +b.dataset.v;
      introDots(k); tg.scrollTo({ left: k * tg.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
    else if (act === "open") openLevel(+b.dataset.i);
    else if (act === "lvMenu") { S.lvMenu = S.lvMenu === +b.dataset.i ? -1 : +b.dataset.i; render(); }
    else if (act === "lvPick") {
      // Ťuknutie na farbu, ktorú level už má, nič nemení; biely z iného stavu = znova procvičiť.
      if (b.getAttribute("aria-pressed") !== "true") setLevel(b.closest("[data-lv]").dataset.lv, b.dataset.v === "white" ? "practice" : b.dataset.v);
      S.lvMenu = -1; render();
    }
    else if (act === "go") { var gi = nextLevelIdx(); if (gi >= 0) openLevel(gi); }
    else if (act === "ok") { tipGone(); ok(); }
    else if (act === "retry") { tipGone(); retry(); }
    else if (act === "prev") step(-1);
    else if (act === "next") step(1);
    else if (act === "jump") { if (!S.busy) goTo(+b.dataset.i); }
    else if (act === "toggle") {
      var item = S.order[S.pos];
      if (!S.busy && canSplit(item)) {
        S.split = !S.split;
        var dl = splitDef(L().levels[S.level]); store.splitTog = store.splitTog || {}; store.splitTog[splitKey(L().levels[S.level])] = S.split !== dl; save();
        render();
      }
    }
    else if (act === "reveal") { S.revealed = true; render(); }
    else if (act === "speak") speak((S.order[S.pos][2] || {}).vyslovnost || plain(S.order[S.pos]));
    else if (act === "restart") {
      // rozrobená jazda sa nestratí jedným ťuknutím: prvé ťuknutie sa spýta (R11, P23)
      var done1 = S.order.some(function (_, i) { return S.done[i] || S.retry[i]; });
      if (done1 && !b.classList.contains("sure")) { b.classList.add("sure"); b.textContent = "↺ " + t("restartSure"); return; }
      resetLevel();
    }
    else if (act === "again") openLevel(S.level);
    else if (act === "print") window.print();
    else if (act === "van") vanTap(b);
    else if (act === "newLine") { var w1 = S.view === "win"; newLine(); track("nova-trasa", { trasa: routeKind() }); if (w1) openLevel(S.level); else redrawRoute(true); }
    else if (act === "lineBack") { var w2 = S.view === "win"; track("jet-zpatky", { trasa: routeKind() }); lineNow().chose = trip(); save(); if (w2) openLevel(S.level); else redrawRoute(false); }
    else if (act === "collPic") { zoomPic(b.dataset.e); track("zbirka-obrazek"); }
    else if (act === "setPrize") {
      openSettings();
      setTimeout(function () { var f = $("s-prize"); f.scrollIntoView({ block: "center" }); f.focus(); }, 60);
    }
    else if (act === "claim") { R.stickers = 0; R.partial = 0; R.claimed++; R.pics = []; R.sets = []; S.newSticker = -1; save(); render(); }
    else if (act === "themesToggle") { S.themesOpen = !S.themesOpen; render(); }
    else if (act === "theme") {
      var at = store.themes.indexOf(b.dataset.v);
      if (at >= 0) store.themes.splice(at, 1); else store.themes.push(b.dataset.v);
      save(); render();
    }
    else if (act === "nextLevel") {
      var ni = levelAfter();
      if (ni >= 0) openLevel(ni); else { S.view = "map"; render(); }
    }
  });
  addEventListener("keydown", function (e) {
    if (S.view !== "play" || dlg.open) return;
    if (e.key === "ArrowLeft") step(-1);
    else if (e.key === "ArrowRight") step(1);
    else if (S.order[S.pos][2] && S.order[S.pos][2].q2) G2.key(e);
    else if (isMath()) { if (/^[0-9]$/.test(e.key)) mathAnswer(e.key); }
    else if (e.key === "Enter" && !e.target.closest("button, summary")) ok();
  });

  // ---------- nastavení ----------
  var dlg = document.getElementById("settings"), resetArmed = false;
  function $(id) { return document.getElementById(id); }
  function seg(id, options, current, onPick) {
    $(id).innerHTML = options.map(function (o) {
      return '<button type="button" data-v="' + esc(o[0]) + '" aria-pressed="' + (String(o[0]) === String(current)) + '">' + esc(o[1]) + "</button>";
    }).join("");
    $(id).onclick = function (e) {
      var b = e.target.closest("button");
      if (b) { onPick(b.dataset.v); save(); fillSettings(); render(); track("nastaveni", { pole: id.replace("s-", ""), hodnota: b.dataset.v }); }
    };
  }
  function showWow() { // číslo vedľa posuvníka a zelená časť dráhy
    $("s-wow-num").textContent = store.wow;
    $("s-wow").style.setProperty("--p", (store.wow - 1) / 9);
  }
  function fillSettings() {
    $("s-title").textContent = t("settings");
    $("s-back").setAttribute("aria-label", t("back"));
    var sx = L().ui.secs || {};
    ["child", "school", "ride", "reward", "route", "more"].forEach(function (k) { $("s-sec-" + k).textContent = sx[k] || ""; });
    $("s-name-label").textContent = t("sName");
    $("s-lang-label").textContent = t("sLang");
    $("s-case-label").textContent = t("sCase");
    $("s-sound-label").textContent = t("sSound");
    $("s-method").textContent = t("method");
    $("s-method-text").textContent = t("methodText");
    $("s-close").textContent = t("close");
    $("s-reset").textContent = t(resetArmed ? "sResetSure" : "sReset");
    seg("s-lang", Object.keys(window.CONTENT).map(function (c) { return [c, window.CONTENT[c].label]; }), store.lang, function (v) {
      store.lang = v;
      $("s-route").value = ownStops();
      if (S.view === "play" || S.view === "win") S.view = "map";
    });
    seg("s-case", [["1", t("sCaseUp")], ["0", t("sCaseLow")]], store.caps ? "1" : "0", function (v) { store.caps = v === "1"; });
    seg("s-sound", [["1", t("on")], ["0", t("off")]], store.sound ? "1" : "0", function (v) { store.sound = v === "1"; });
    var sc = school();
    $("s-school-field").hidden = !sc;
    if (sc) {
      $("s-school-label").textContent = t("secSchoolRead");
      $("s-school-help").textContent = t("sSchoolHelp");
      seg("s-school", lettersAbc().map(function (l) { return [l, l.toLocaleUpperCase(store.lang)]; }).concat([["all", t("sSchoolAll")]]),
        schoolUpTo(), function (v) { store.school = store.school || {}; store.school[store.lang] = v; dropUnread(); });
    }
    $("s-mschool-label").textContent = t("secSchoolMath");
    $("s-mschool-help").textContent = t("sMSchoolHelp");
    seg("s-mschool", MATH_ORDER.map(function (v) { return [String(v), String(v)]; }), String(mathUpTo()), function (v) { store.mschool = +v; });
    if (G2) { // pole ročníka a „co bereme“ pre 2. ročník; v index.html nie sú, aby hlavná verzia ostala bez nich
      if (!$("s-grade")) $("s-sec-school").insertAdjacentHTML("afterend", '<div class="field" id="s-grade-field"><span id="s-grade-label">Ročník</span><div class="seg" id="s-grade"></div><small class="help">Každý ročník má vlastní úkoly a vlastní postup. Nic se nesmaže, můžete se kdykoli vrátit.</small></div><div id="s-g2"></div>');
      $("s-grade-field").hidden = store.lang !== "cs";
      seg("s-grade", G2.grades.map(function (g) { return [String(g), g + ". ročník"]; }), store.grade, function (v) { setGrade(+v); if (S.view !== "home") S.view = "map"; });
      $("s-mschool-label").closest(".field").hidden = grade2();
      $("s-g2").innerHTML = grade2() ? G2.settings() : "";
      $("s-g2").onclick = function (e) { var b = e.target.closest("[data-act]"); if (b) G2.act(b.dataset.act, b); };
      $("s-g2").onchange = function (e) { var s = e.target; if (s.dataset.ch) G2.act(s.dataset.ch, { dataset: { v: s.value } }); };
    }
    $("s-mix-label").textContent = t("sMix");
    $("s-mix-help").textContent = t("sMixHelp");
    seg("s-mix", [4, 3, 2, 1].map(function (m) { return [String(m), (5 - m) + " : " + m]; }), String(store.mix), function (v) { store.mix = +v; });
    $("s-hlasky-label").textContent = t("sHlasky");
    $("s-hlasky-help").textContent = t("sHlaskyHelp");
    seg("s-hlasky", [["0", t("sHlaskySyl")], ["1", t("sHlaskyOn")]], store.hlasky ? "1" : "0", function (v) { store.hlasky = v === "1"; if (store.splitTog) delete store.splitTog.on; }); // po prepnutí sú slová zase rozdelené, aby rodič zmenu hneď videl
    $("s-pseudo-label").textContent = t("sPseudo");
    $("s-pseudo-help").textContent = t("sPseudoHelp");
    seg("s-pseudo", [0, 2, 3, 5].map(function (m) { return [String(m), m ? String(m) : t("off")]; }), String(store.pseudo || 0), function (v) { store.pseudo = +v; });
    $("s-variant-label").textContent = t("sVariant");
    $("s-variant-help").textContent = t("sVariantHelp");
    $("s-variant").closest(".field").hidden = true; // A/B skončilo: zbierka je štandard (rodič 20. 12. 2026)
    $("s-per-field").hidden = true;
    $("s-wow-label").textContent = t("sWow");
    $("s-wow").value = store.wow; showWow();
    $("s-world-label").textContent = t("sWorld");
    $("s-world-help").textContent = t("sWorldHelp");
    seg("s-world", Object.keys(WORLDS).map(function (k) { return [k, WORLDS[k].e + " " + L().ui.worlds[k].name]; }),
      WORLDS[store.world] ? store.world : "doprava", function (v) { setWorld(v); $("s-route").value = ownStops(); });
    $("s-kind-label").textContent = t("sRoute");
    seg("s-kind", Object.keys(L().ui.routes).map(function (k) { return [k, L().ui.routes[k].e + " " + L().ui.routes[k].name]; }), routeKind(), function (v) {
      store.routeKind = v; $("s-route").value = ownStops();
    });
    $("s-route-label").textContent = t("sStops");
    $("s-route-help").textContent = t("sRouteHelp");
    $("s-route").placeholder = routeT().stops;
    $("s-reward-label").textContent = t("sReward");
    $("s-reward-help").textContent = t("sRewardHelp");
    $("s-prize-label").textContent = t("sPrize");
    $("s-prize").placeholder = t("sPrizeHint");
    $("s-goal-label").textContent = t("sGoal");
    $("s-per-label").textContent = t("sPer");
    $("s-reward-more").hidden = !isB();
    seg("s-reward", [["1", t("on")], ["0", t("off")]], isB() ? "1" : "0", function (v) {
      store.variant = v === "1" ? "B" : "A"; $("s-reward-more").hidden = v !== "1";
    });
    seg("s-goal", [["5", "5"], ["10", "10"], ["15", "15"]], String(R.goal), function (v) { R.goal = +v; });
    seg("s-per", [["1", "1"], ["3", "3"], ["5", "5"], ["10", "10"]], String(R.per), function (v) { R.per = +v; if (R.partial >= R.per) R.partial = R.per - 1; });
  }
  function openGuide() {
    var g = $("guide");
    $("guide-title").textContent = t("guideTitle");
    $("guide-close").textContent = t("guideClose");
    var G = L().ui.guide;
    var tiles = G2 && !grade2() && store.lang === "cs" ? [["🎓", "Ročník", "Každý ročník má vlastní trať a postup", "s-grade-label"]].concat(G.set) : G.set;
    $("guide-body").innerHTML = "<h3>" + esc(G.setTitle) + '</h3><div class="g-grid">' + tiles.map(function (x) {
      return '<button type="button" class="g-tile" data-field="' + x[3] + '"><span class="g-e">' + x[0] + '</span><b>' + esc(x[1]) + "</b><small>" + esc(x[2]) + "</small></button>";
    }).join("") + "</div><h3>" + esc(G.howTitle) + '</h3><ol class="g-how">' + G.how.map(function (x) {
      return '<li><span class="g-e">' + x[0] + "</span><span><b>" + esc(x[1]) + "</b><small>" + esc(x[2]) + "</small></span></li>";
    }).join("") + '</ol><p class="g-note">💾 ' + esc(G.note) + "</p>";
    $("guide-body").insertAdjacentHTML("afterbegin", '<button type="button" class="btn ghost g-intro" id="g-intro">▶ ' + esc(L().ui.intro.replay) + "</button>");
    if (g.showModal) g.showModal(); else g.setAttribute("open", "");
    $("guide-title").focus();
    $("guide-body").scrollTop = 0;
  }
  $("guide-body").addEventListener("click", function (e) { // dlaždica otvorí Nastavenia pri danej položke
    if (e.target.closest("#g-intro")) { // úvod ešte raz, napr. keď rodič appku ukazuje iným
      var gd = $("guide"); if (gd.close) gd.close(); else gd.removeAttribute("open");
      S.introFrom = "home"; S.view = "intro"; render(); scrollTo(0, 0); track("uvod-znovu"); return;
    }
    var b = e.target.closest(".g-tile");
    if (!b) return;
    var g = $("guide"); if (g.close) g.close(); else g.removeAttribute("open");
    track("pruvodce-dlazdice", { pole: b.dataset.field });
    if (b.dataset.field === "map") { S.view = "map"; render(); scrollTo(0, 0); return; }
    openSettings();
    var f = document.getElementById(b.dataset.field);
    if (f) setTimeout(function () { f.scrollIntoView({ block: "start" }); }, 50);
  });
  $("guide-close").addEventListener("click", function () { var g = $("guide"); if (g.close) g.close(); else g.removeAttribute("open"); });
  function openSettings() {
    resetArmed = false;
    $("s-name").value = store.name;
    $("s-prize").value = R.prize;
    $("s-route").value = ownStops();
    fillSettings();
    dlg.scrollTop = 0; // vždy od začiatku, nie tam, kde rodič naposledy skončil
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
    dlg.scrollTop = 0;
    $("s-title").focus(); // nie pole s menom: bez žltého rámika a bez klávesnice na iPhone (P18)
  }
  // Šípka späť hore vľavo: Nastavenia sa dajú zavrieť aj vtedy, keď sa v prehliadači nedá posunúť dolu (rodič 20. 12. 2026).
  $("s-back").addEventListener("click", function () { if (dlg.close) dlg.close(); else dlg.removeAttribute("open"); });
  $("s-wow").addEventListener("input", function () {
    store.wow = +this.value; showWow(); save();
  });
  $("s-prize").addEventListener("input", function () {
    R.prize = this.value.trim(); save(); render();
  });
  $("s-route").addEventListener("input", function () {
    setOwnStops(this.value.trim()); save(); render();
  });
  // aj v Nastaveniach kvačka na klávesnici len zavrie klávesnicu, nie celé okno
  $("settings-form").addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.matches('input[type="text"]')) { e.preventDefault(); e.target.blur(); } });
  $("s-name").addEventListener("input", function () {
    if (!this.value.trim()) return; // prázdne pole ponechá doterajšie meno
    store.name = this.value.trim(); save(); render();
  });
  $("s-reset").addEventListener("click", function () {
    if (!resetArmed) { resetArmed = true; this.textContent = t("sResetSure"); return; }
    store.progress = {}; store.mem = {}; store.log = {}; store.rides = {}; save(); resetArmed = false;
    this.textContent = t("sResetDone");
    if (S.view !== "home") S.view = "map";
    render();
  });

  if (window.DRUHAK) G2 = window.DRUHAK({
    store: store, S: S, app: app, esc: esc, t: t, save: save, track: track, render: render, ok: ok, goTo: goTo, shuffle: shuffle, speak: speak, canSpeak: canSpeak, chime: chime,
    skipShow: skipShow, markItem: markItem, itemLevel: itemLevel, lvOf: lvOf, rideTitle: rideTitle, shownNo: shownNo, fbHtml: fbHtml, gridBtn: gridBtn, thing: mThing,
    ic: function () { return IC; }, vehicle: function () { return routeT().e; }, level: function () { return L().levels[S.level]; },
    nextOpen: function (from) { return nextOpen(null, from); },
    buzz: function () { play([[392, 0, 0.16, "sine"], [330, 0.13, 0.26, "sine"]]); },
    refresh: function (keepOpen) { if (dlg.open) fillSettings(); else if (!keepOpen) S.mqOpen = false; S.lvMenu = -1; render(); }
  });
  if (!store.capsBy) store.capsBy = {};

  migrateMemory();
  // Bez mena (nový prehliadač, alebo staršia chyba uložila prázdne meno): najprv uvítanie, postup ostane.
  if (isNew || !store.name) S.view = isNew ? "intro" : "welcome"; // nový prehliadač: najprv 4 karty úvodu
  render();
})();
