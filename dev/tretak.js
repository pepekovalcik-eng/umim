/*
 * 3. ročník (rodič 22. 12. 2026): zatiaľ len skúšobná verzia /dev/. Pridáva ho tools/web.py --dev spolu s druhak.js,
 * ktorý dáva obrazovku úlohy, číselník a odozvu; tu je len obsah a nastavenie zo školy.
 * Podklady: reports/Matematika a čeština tretiak.md. Počítanie podľa Matýska 7. a 8. díl, vyjmenovaná slova B až Z alebo od Z.
 * Všetky vety, slová a príbehy sú vlastné, nie z učebníc.
 * Navyše oproti druhak.js: q2.tip = nápoveda po prvej chybe, q2.traps = { zlá odpoveď: nápoveda }, q2.table = tabuľka nad otázkou.
 */
window.TRETAK = function (H) {
  "use strict";
  var item = H.item, uniq = H.uniq, forms = H.forms, fill = H.fill, store = H.store, esc = H.esc;

  // ---------- nastavenie zo školy ----------
  var STEPS = [
    ["Opakujeme do 100", "27 + 9, 35 − 7", "září"], ["Dvě dvojciferná čísla", "43 + 28, 76 − 29", "listopad"], ["Mimo násobilku", "14 · 3, 60 : 2", "prosinec"],
    ["Čísla do 1\u00A0000", "504 a 540", "únor"], ["Po stovkách", "300 + 400, 370 + 30", "únor"], ["Přes stovku", "398 + 5, 403 − 7", "březen"],
    ["Trojciferná čísla", "205 + 350, 453 − 200", "březen"], ["Dělení se zbytkem", "47 : 5 = 9 zb. 2", "duben"], ["Násobky 10 a 100", "30 · 4, 600 : 3", "květen"]];
  STEPS.forEach(function (s) { s[1] = s[1].replace(/ ([+−·:=]) /g, "\u00A0$1\u00A0"); }); // príklad sa nesmie zalomiť uprostred
  var TABLES = [2, 3, 4, 5, 6, 7, 8, 9, 10];
  var OPEN_ALL = true; // DOČASNE ako v druhak.js: raz odomkne všetko na prezretie, pôvodné nastavenie je v g3.before
  function cfg() {
    var g = store.g3 || (store.g3 = {});
    if (!Array.isArray(g.times)) g.times = TABLES.slice(); // škola celú násobilku opakuje hneď v septembri
    if (OPEN_ALL && !g.all) { g.before = { step: g.step || 1, spell: g.spell || 1 }; g.step = STEPS.length; g.spell = 15; g.all = 1; }
    if (!(g.step >= 1 && g.step <= STEPS.length)) g.step = 1;
    if (g.order !== "z") g.order = "b";
    if (!(g.spell >= 1 && g.spell <= 15)) g.spell = 1;
    return g;
  }
  function tables() { var g = cfg(); return TABLES.filter(function (n) { return g.times.indexOf(n) >= 0; }); }

  // ---------- počítanie ----------
  function jumps(a, op, b) { // stovky, desiatky, potom jednotky cez najbližšiu desiatku
    var d = op === "+" ? 1 : -1, out = [a], cur = a, h = b - b % 100, t = b % 100 - b % 10, u = b % 10, to, need;
    if (h) out.push(cur += d * h);
    [[t, 100], [u, 10]].forEach(function (p) {
      var x = p[0]; if (!x) return;
      to = d > 0 ? Math.ceil(cur / p[1]) * p[1] : Math.floor(cur / p[1]) * p[1]; need = Math.abs(to - cur);
      if (need && need < x) { out.push(cur = to); x -= need; }
      out.push(cur += d * x);
    });
    return out;
  }
  function pairsOf(s) {
    var out = [], a, b;
    function P(x, y) { if (x + y <= 1000) out.push([x, "+", y]); } function M(x, y) { if (x - y > 0) out.push([x, "−", y]); }
    if (s === 1) for (a = 21; a <= 98; a++) for (b = 3; b <= 9; b++) { if (a % 10 + b >= 10 && a + b <= 100) P(a, b); if (b > a % 10) M(a, b); }
    if (s === 2) for (a = 21; a <= 98; a++) for (b = 12; b <= 78; b++) if (a % 10 && b % 10 && (a * 3 + b) % 7 === 0) { if (a + b <= 100) P(a, b); if (a - b > 1) M(a, b); }
    if (s === 5) for (a = 1; a <= 9; a++) {
      for (b = 1; b <= 9; b++) { P(a * 100, b * 100); M(a * 100, b * 100); P(a * 100 + b * 10, 100 - b * 10); M(a * 100, b * 10); P(a * 100, b * 10 + (a + b) % 10); if (b > 1 && b < 9) P(a * 100 + b * 10 - 10, 10); }
    }
    if (s === 6) for (a = 1; a <= 9; a++) for (b = 2; b <= 9; b++) {
      P(a * 100 + 90 + (10 - Math.max(1, b - 1 - a % 2)), b); M(a * 100 + (b - 2), b);
      P(a * 100 + (11 - b) * 10, b * 10); M(a * 100 + (b - 1) * 10, b * 10);
    }
    if (s === 7) for (a = 1; a <= 8; a++) for (b = 1; b <= 8; b++) {
      var x = a * 100 + (a * b % 5) * 10 + (a + b) % 5, y = b * 100 + (a + 2 * b) % 5 * 10 + a * b % 5;
      if (a + b < 10) P(x, y); if (a > b) { M(x, b * 100); M(a * 100 + 90 + (a + b) % 5 + 4 - 0, b * 100 + (a + b) % 9 * 10 + (a * b) % 4); }
      if (a + b < 10) P(a * 100 + 5, b * 100 + 50);
    }
    return out;
  }
  // Os s jediným skokom by len zopakovala zadanie, vtedy radšej rada v stovkách alebo desiatkach.
  function help(q, a, op, b) {
    var l = jumps(a, op, b), u = [100, 10].filter(function (n) { return a % n === 0 && b % n === 0; })[0];
    if (l.length > 2 || !u) q.line = l;
    else q.tip = "Počítej " + (u === 100 ? "ve stovkách" : "v desítkách") + ": " + q.row.map(function (v) { return v === null ? "?" : typeof v === "number" ? v / u : v; }).join(" ") + ".";
    return q;
  }
  function near(s) { return s <= 2 ? s : s < 5 ? 2 : Math.min(s, 7); } // od ktorého kroku sú príklady na plus a mínus
  function pool(s, op) {
    var out = [], seen = {}, n = near(s), list = n === 1 ? [1] : n === 2 ? [2, 1] : n === 5 ? [5, 2] : n === 6 ? [6, 5, 2] : [7, 6, 5, 2];
    list.forEach(function (k) { pairsOf(k).forEach(function (p) { var id = p.join(""); if ((!op || p[1] === op) && !seen[id] && (seen[id] = 1)) out.push({ a: p[0], s: p[1], b: p[2], c: p[1] === "+" ? p[0] + p[2] : p[0] - p[2], f: k === n }); }); });
    return out;
  }
  function mk(op) { return function (s) { return pool(s, op).map(function (p) { return item(p.a + p.s + p.b, op === "+" ? "plus" : "minus", help({ k: "num", row: [p.a, p.s, p.b, "=", null], ans: p.c, a: p.a, s: p.s, b: p.b }, p.a, p.s, p.b), p.f); }); }; }
  function mkMissing(s) {
    return pool(s).filter(function (p, i) { return i % 2 === 0; }).map(function (p, i) {
      if (p.s === "+") return item(p.a + "+?=" + p.c, "chybi+", help({ k: "num", row: [p.a, "+", null, "=", p.c], ans: p.b, why: p.a + " + " + p.b + " = " + p.c }, p.a, "+", p.b), p.f);
      if (i % 2) return item("?-" + p.b + "=" + p.c, "zacatek", help({ k: "num", row: [null, "−", p.b, "=", p.c], ans: p.a, trap: p.c - p.b, why: p.a + " − " + p.b + " = " + p.c }, p.c, "+", p.b), p.f);
      return item(p.a + "-?=" + p.c, "chybi-", help({ k: "num", row: [p.a, "−", null, "=", p.c], ans: p.b, why: p.a + " − " + p.b + " = " + p.c }, p.a, "−", p.b), p.f);
    });
  }
  function krat(list) { return uniq([].concat.apply([], list.map(H.times))).filter(function (it) { return it[2].type === "krat"; }); }
  function deleni(list) { return H.divide(list).filter(function (it) { return it[2].type === "deleni"; }); }
  function cinitel(list) {
    var out = [];
    list.forEach(function (n) {
      for (var b = 2; b <= 10; b++) {
        var p = b * n, why = n + " · " + b + " = " + p, tip = b > 5 ? "Pomůže 5 · " + n + " = " + 5 * n + ". Kolik ještě chybí?" : "Říkej násobky: " + n + ", " + 2 * n + ", " + 3 * n + "…";
        out.push(item(n + "*?=" + p, "cinitel", { k: "num", row: [n, "·", null, "=", p], ans: b, why: why, tip: tip }, true));
        out.push(item("?*" + n + "=" + p, "cinitel", { k: "num", row: [null, "·", n, "=", p], ans: b, why: b + " · " + n + " = " + p, tip: tip }, true));
        out.push(item(p + ":?=" + n, "delitel", { k: "num", row: [p, ":", null, "=", n], ans: b, why: p + " : " + b + " = " + n, tip: "Kolikrát " + n + " je " + p + "?" }, b < 10));
      }
    });
    return uniq(out);
  }
  function mkMimo() {
    var out = [], a, b;
    for (a = 11; a <= 48; a++) for (b = 2; b <= 6; b++) if (a % 10 && a * b <= 100) {
      var t = a - a % 10, u = a % 10, w = t + " · " + b + " = " + t * b + ", " + u + " · " + b + " = " + u * b + ", dohromady " + a * b;
      out.push(item(a + "*" + b, "mimo", { k: "num", row: [a, "·", b, "=", null], ans: a * b, why: w, tip: "Rozděl to: " + t + " · " + b + " a " + u + " · " + b + "." }, true));
      if (u * b < 10) out.push(item(a * b + ":" + b, "mimodel", { k: "num", row: [a * b, ":", b, "=", null], ans: a, why: t * b + " : " + b + " = " + t + ", " + u * b + " : " + b + " = " + u + ", dohromady " + a, tip: "Rozděl to: " + t * b + " : " + b + " a " + u * b + " : " + b + "." }, true));
    }
    for (a = 1; a <= 5; a++) for (b = 2; b <= 9; b++) if (a * b <= 10) {
      out.push(item(a * 10 + "*" + b, "desitky", { k: "num", row: [a * 10, "·", b, "=", null], ans: a * b * 10, why: a + " · " + b + " = " + a * b + ", proto " + a * 10 + " · " + b + " = " + a * b * 10, tip: "Kolik je " + a + " · " + b + "? A teď v desítkách." }, true));
      out.push(item(a * b * 10 + ":" + b, "desitkydel", { k: "num", row: [a * b * 10, ":", b, "=", null], ans: a * 10, why: a * b + " : " + b + " = " + a + ", proto " + a * b * 10 + " : " + b + " = " + a * 10, tip: "Kolik je " + a * b + " : " + b + "? A teď v desítkách." }, true));
    }
    return uniq(out);
  }
  var HU = ["", "sto", "dvě stě", "tři sta", "čtyři sta", "pět set", "šest set", "sedm set", "osm set", "devět set"], TE = ["", "", "dvacet", "třicet", "čtyřicet", "padesát", "šedesát", "sedmdesát", "osmdesát", "devadesát"],
    UN = ["", "jedna", "dva", "tři", "čtyři", "pět", "šest", "sedm", "osm", "devět", "deset", "jedenáct", "dvanáct", "třináct", "čtrnáct", "patnáct", "šestnáct", "sedmnáct", "osmnáct", "devatenáct"];
  function word(n) { var r = n % 100; return [HU[Math.floor(n / 100)]].concat(r < 20 ? [UN[r]] : [TE[Math.floor(r / 10)], UN[r % 10]]).filter(Boolean).join(" "); }
  function sdj(n) { var h = Math.floor(n / 100), t = Math.floor(n % 100 / 10), u = n % 10; return h + " " + forms(h, ["stovka", "stovky", "stovek"]) + ", " + t + " " + forms(t, ["desítka", "desítky", "desítek"]) + " a " + u + " " + forms(u, ["jednotka", "jednotky", "jednotek"]); }
  var NUMS = [504, 540, 307, 370, 208, 280, 609, 690, 105, 150, 803, 830, 402, 420, 901, 910, 706, 760, 453, 312, 728, 961, 584, 236, 647, 819, 175, 391, 562, 413, 118, 214];
  function mkSto() {
    var out = [];
    NUMS.forEach(function (n) {
      var h = Math.floor(n / 100), t = Math.floor(n % 100 / 10), u = n % 10, tr = {}, zero = !t || !u;
      tr[+("" + h + (t || "") + (u || ""))] = "Prázdné místo drží nula.";
      if (tr[n]) tr = {};
      out.push(item("s" + n, "slozit3", { k: "num", ask: "Které je to číslo?", text: sdj(n) + ".", ans: n, why: h * 100 + " + " + t * 10 + " + " + u + " = " + n, traps: tr, tip: "Nejdřív stovky, pak desítky, pak jednotky." }, zero));
      var tw = {}; for (var k in tr) tw[k] = tr[k];
      tw[h * 1000 + n % 100] = "Číslo do tisíce má tři číslice.";
      out.push(item("w" + n, "slovem", { k: "num", ask: "Napiš číslo číslicemi.", text: word(n), ans: n, why: sdj(n), traps: tw, tip: "Kolik je tam stovek? A co zbývá?" }, zero));
      var miss = t && (n % 3 || !u) ? 1 : u ? 2 : 0, parts = [h * 100, t * 10, u], row = [n, "="], first = true;
      parts.forEach(function (v, i) { if (!v) return; if (!first) row.push("+"); first = false; row.push(i === miss ? null : v); });
      out.push(item("r" + n, "rozlozit3", { k: "num", row: row, ans: parts[miss], why: n + " = " + parts.filter(Boolean).join(" + "), tip: "Kolik je v čísle stovek, desítek a jednotek?" }, zero));
    });
    [199, 200, 299, 300, 399, 409, 500, 509, 599, 600, 700, 790, 899, 900, 999, 110].forEach(function (n) {
      out.push(item("za" + n, "soused", { k: "num", text: "Které číslo je hned za " + n + "?", ans: n + 1, tip: "Přidej jednu.", why: n + " + 1 = " + (n + 1) }, true));
      out.push(item("pred" + n, "soused", { k: "num", text: "Které číslo je hned před " + n + "?", ans: n - 1, tip: "Uber jednu.", why: n + " − 1 = " + (n - 1) }, true));
    });
    return out;
  }
  function sg(x, y) { return x > y ? ">" : x < y ? "<" : "="; }
  function mkVic(s) {
    var out = [];
    if (s >= 4) NUMS.forEach(function (n) {
      var h = Math.floor(n / 100), t = Math.floor(n % 100 / 10), u = n % 10;
      [h * 100 + u * 10 + t, t ? t * 100 + h * 10 + u : n + 1].forEach(function (m) { if (m !== n) out.push(item(n + "?" + m, "cisla3", { k: "pick", row: [n, null, m], opts: ["<", "=", ">"], ans: sg(n, m), why: Math.floor(m / 10) === Math.floor(n / 10) ? "Stovky i desítky mají stejně, rozhodnou jednotky." : Math.floor(m / 100) === h ? "Stovky mají stejně, rozhodnou desítky." : "Rozhodnou stovky.", tip: "Porovnej nejdřív stovky, pak desítky." }, true)); });
    });
    tables().forEach(function (n) {
      for (var b = 3; b <= 9; b++) { var x = b * n + [-2, 0, 3][(b + n) % 3]; out.push(item(b + "*" + n + "?" + x, "krat?", { k: "pick", row: [b, "·", n, null, x], opts: ["<", "=", ">"], ans: sg(b * n, x), why: b + " · " + n + " je " + b * n + ".", tip: "Nejdřív spočítej levou stranu." }, s < 4)); }
    });
    pool(s).forEach(function (p, i) { if (i % 6) return; var x = p.c + [-1, 0, 1][(p.a + p.b) % 3]; out.push(item(p.a + p.s + p.b + "?" + x, "priklad", { k: "pick", row: [p.a, p.s, p.b, null, x], opts: ["<", "=", ">"], ans: sg(p.c, x), why: p.a + " " + p.s + " " + p.b + " je " + p.c + ".", tip: "Nejdřív spočítej levou stranu." }, false)); });
    return out;
  }
  function mkZbytek() {
    var out = [];
    TABLES.slice(0, 8).forEach(function (d) {
      for (var q = 1; q <= 9; q++) {
        var r = 1 + (q * 5 + d) % (d - 1), n = q * d + r, why = q + " · " + d + " = " + q * d + ", do " + n + " chybí " + r, t1 = {}, t2 = {};
        t1[q + 1] = (q + 1) + " · " + d + " je " + (q + 1) * d + " a to je už moc."; t1[q - 1] = "Číslo " + d + " se tam vejde ještě jednou.";
        t2[r + d] = "Zbytek musí být menší než " + d + ".";
        out.push(item(n + ":" + d + "=?", "podil", { k: "num", row: [n, ":", d, "=", null, "zb.", r], ans: q, why: why, traps: t1, tip: "Kolikrát se " + d + " vejde do " + n + "?" }, q > 1));
        out.push(item(n + ":" + d + "zb?", "zbytek", { k: "num", row: [n, ":", d, "=", q, "zb.", null], ans: r, why: why, traps: t2, tip: q + " · " + d + " = " + q * d + ". Kolik chybí do " + n + "?" }, q > 1));
        if (q > 1 && d < 7) out.push(item("k" + n + ":" + d, "zbytekpribeh", { k: "num", text: "Máme " + n + " " + forms(n, ["bonbon", "bonbony", "bonbonů"]) + " pro " + d + " " + forms(d, ["dítě", "děti", "dětí"]) + ". Každé dostane stejně. Kolik bonbonů zbude?", ans: r, why: n + " : " + d + " = " + q + ", zbytek " + r, traps: t2, tip: "Každé dítě dostane " + q + "." }, true));
      }
    });
    return out;
  }
  function mkNasobky() {
    var out = [], a, b;
    function add(x, o, y, c, why, tip) { out.push(item(x + o + y, o === "·" ? "nasobky" : "nasobkydel", { k: "num", row: [x, o, y, "=", null], ans: c, why: why, tip: tip }, true)); }
    for (a = 2; a <= 9; a++) for (b = 2; b <= 9; b++) {
      var p = a * b;
      if ((a + b) % 2 || p < 25) { add(a * 10, "·", b, p * 10, a + " · " + b + " = " + p + ", proto " + a * 10 + " · " + b + " = " + p * 10, "Kolik je " + a + " · " + b + "? A teď v desítkách."); add(p * 10, ":", b, a * 10, p + " : " + b + " = " + a + ", proto " + p * 10 + " : " + b + " = " + a * 10, "Kolik je " + p + " : " + b + "? A teď v desítkách."); }
      if (p <= 10) { add(a * 100, "·", b, p * 100, a + " · " + b + " = " + p + ", proto " + a * 100 + " · " + b + " = " + p * 100, "Kolik je " + a + " · " + b + "? A teď ve stovkách."); add(p * 100, ":", b, a * 100, p + " : " + b + " = " + a + ", proto " + p * 100 + " : " + b + " = " + a * 100, "Kolik je " + p + " : " + b + "? A teď ve stovkách."); }
    }
    [14, 23, 36, 47, 58, 62, 75, 81, 99, 30].forEach(function (n) { add(n, "·", 10, n * 10, "Desetkrát víc: číslice se posunou doleva.", "Z jednotek jsou desítky, z desítek stovky."); add(n * 10, ":", 10, n, "Desetkrát méně: číslice se posunou doprava.", "Ze stovek jsou desítky, z desítek jednotky."); });
    for (a = 2; a <= 9; a++) { add(a, "·", 100, a * 100, a + " stovek je " + a * 100, "Kolik je to stovek?"); add(a * 100, ":", 100, a, a * 100 + " je " + a + " stovek", "Kolik je v čísle stovek?"); }
    return out.map(function (it) { var q = it[2].q2; q.why = q.why.replace(/\b([234]) stovek/g, "$1 stovky"); return it; });
  }
  // [vľavo, výsledok, jednotka, od kroku, prečo]
  var UNITS = [["1 m", 10, "dm", 1, "1 m = 10 dm"], ["1 m", 100, "cm", 1, "1 m = 100 cm"], ["1 dm", 10, "cm", 1, "1 dm = 10 cm"], ["1 cm", 10, "mm", 1, "1 cm = 10 mm"], ["3 m", 30, "dm", 1, "1 m = 10 dm"], ["6 dm", 60, "cm", 1, "1 dm = 10 cm"], ["4 cm", 40, "mm", 1, "1 cm = 10 mm"],
    ["2 m 5 dm", 25, "dm", 1, "2 m = 20 dm"], ["4 dm 3 cm", 43, "cm", 1, "4 dm = 40 cm"], ["7 cm 2 mm", 72, "mm", 1, "7 cm = 70 mm"], ["60 cm", 6, "dm", 1, "10 cm = 1 dm"], ["50 mm", 5, "cm", 1, "10 mm = 1 cm"], ["80 dm", 8, "m", 1, "10 dm = 1 m"],
    ["1 h", 60, "min", 1, "1 h = 60 min"], ["1 min", 60, "s", 1, "1 min = 60 s"], ["1 den", 24, "h", 1, "1 den = 24 h"], ["2 týdny", 14, "dní", 1, "1 týden = 7 dní"], ["1 h 15 min", 75, "min", 1, "1 h = 60 min"], ["1 h 30 min", 90, "min", 1, "1 h = 60 min"],
    ["1 km", 1000, "m", 4, "1 km = 1 000 m"], ["1 kg", 1000, "g", 4, "1 kg = 1 000 g"], ["1 hl", 100, "l", 4, "1 hl = 100 l"], ["3 hl", 300, "l", 4, "1 hl = 100 l"], ["5 m", 500, "cm", 4, "1 m = 100 cm"], ["400 cm", 4, "m", 4, "100 cm = 1 m"], ["3 m 20 cm", 320, "cm", 4, "3 m = 300 cm"], ["1 m 5 cm", 105, "cm", 4, "1 m = 100 cm"], ["700 l", 7, "hl", 4, "100 l = 1 hl"], ["2 h", 120, "min", 4, "1 h = 60 min"]];
  function mkUnits(s) { return UNITS.filter(function (u) { return u[3] <= s; }).map(function (u) { return item(u[0] + "=" + u[2], "jednotky", { k: "num", row: [u[0], "=", null, u[2]], ans: u[1], why: u[4], tip: u[4].indexOf(u[0] + " =") === 0 ? "Kolik se jich tam vejde? Zkus si vzpomenout." : u[4] + "." }, u[3] > 1 || u[0].indexOf(" ", 3) > 0); }); }
  var KRAT = { 2: "dvakrát", 3: "třikrát", 4: "čtyřikrát", 5: "pětkrát", 6: "šestkrát" };
  function mkKolikrat() { // tie isté čísla, raz „o“ a raz „krát“
    var out = [], K = ["kuličku", "kuličky", "kuliček"], a, b;
    for (a = 3; a <= 9; a++) for (b = 2; b <= 6; b++) {
      var T = "Tom má " + a + " " + forms(a, K) + ". ", m = a * b, tr;
      function add(k, text, ans, why, bad, hint) { tr = {}; if (bad !== ans) tr[bad] = hint; out.push(item(k + a + "/" + b, k, { k: "num", text: text, ans: ans, why: why, traps: tr, tip: "Přečti si to znovu: je tam „o“, nebo „krát“?" }, true)); }
      add("ovic", T + "Ema jich má o " + b + " víc. Kolik kuliček má Ema?", a + b, "O " + b + " víc: " + a + " + " + b + " = " + (a + b), m, "„O " + b + " víc“ znamená přidat " + b + ".");
      add("kratvic", T + "Ema jich má " + KRAT[b] + " víc. Kolik kuliček má Ema?", m, KRAT[b].charAt(0).toUpperCase() + KRAT[b].slice(1) + " víc: " + b + " · " + a + " = " + m, a + b, "„" + KRAT[b].charAt(0).toUpperCase() + KRAT[b].slice(1) + "“ znamená " + b + " stejné hromádky.");
      if ((a + b) % 2) add("kratmin", "Ema má " + m + " " + forms(m, K) + ". Tom jich má " + KRAT[b] + " méně. Kolik kuliček má Tom?", a, KRAT[b].charAt(0).toUpperCase() + KRAT[b].slice(1) + " méně: " + m + " : " + b + " = " + a, m - b, "„" + KRAT[b].charAt(0).toUpperCase() + KRAT[b].slice(1) + " méně“ znamená dělit.");
      else add("kolikrat", "Ema má " + m + " " + forms(m, K) + ", Tom " + a + ". Kolikrát víc má Ema?", b, m + " : " + a + " = " + b, m - a, "To je „o kolik víc“. Kolikrát se " + a + " vejde do " + m + "?");
    }
    out.forEach(function (it) { it[2].q2.traps && Object.keys(it[2].q2.traps).forEach(function (k) { it[2].q2.traps[k] = it[2].q2.traps[k].replace(/znamená ([56]) stejné hromádky/, "znamená $1 stejných hromádek"); }); });
    return out;
  }
  // Tabuľky: [nadpis, stĺpce, hodnoty, jednotka v 2. páde, otázka na jeden stĺpec s {x}, otázka na najviac]
  var TABS = [
    ["Lidé v autobuse", ["Po", "Út", "St", "Čt", "Pá"], [24, 31, 18, 40, 27], "Kolik lidí jelo {x}?", ["v pondělí", "v úterý", "ve středu", "ve čtvrtek", "v pátek"], "lidí jelo", "Který den jelo nejvíc lidí?", "Který den jelo nejméně lidí?"],
    ["Balíky v dodávce", ["Po", "Út", "St", "Čt", "Pá"], [35, 28, 42, 16, 50], "Kolik balíků rozvezli {x}?", ["v pondělí", "v úterý", "ve středu", "ve čtvrtek", "v pátek"], "balíků rozvezli", "Který den rozvezli nejvíc balíků?", "Který den rozvezli nejméně balíků?"],
    ["Prodané zmrzliny", ["Jaro", "Léto", "Podzim"], [60, 95, 25], "Kolik zmrzlin prodali {x}?", ["na jaře", "v létě", "na podzim"], "zmrzlin prodali"]];
  function mkTabulky() {
    var out = [];
    TABS.forEach(function (T, ti) {
      var tb = { title: T[0], head: T[1], vals: T[2] }, V = T[2], n = V.length;
      function add(k, type, q) { q.table = tb; q.text = q.text || ""; out.push(item("t" + ti + k, type, q, type !== "tabcti")); }
      T[4].forEach(function (w, i) {
        add("c" + i, "tabcti", { k: "num", text: T[3].replace("{x}", w), ans: V[i], why: T[1][i] + ": " + V[i], tip: "Najdi sloupec " + T[1][i] + "." });
        var j = (i + 1) % n, x = Math.max(V[i], V[j]), y = Math.min(V[i], V[j]), wx = V[i] === x ? w : T[4][j], wy = V[i] === x ? T[4][j] : w, mid = T[5];
        add("s" + i, "tabsoucet", { k: "num", text: "Kolik " + mid + " " + w + " a " + T[4][j] + " dohromady?", ans: V[i] + V[j], why: V[i] + " + " + V[j] + " = " + (V[i] + V[j]), tip: "Najdi obě čísla a sečti je." });
        add("r" + i, "tabrozdil", { k: "num", text: "O kolik víc " + mid + " " + wx + " než " + wy + "?", ans: x - y, why: x + " − " + y + " = " + (x - y), tip: "Najdi obě čísla. Jaký je mezi nimi rozdíl?" });
      });
      if (!T[6]) return;
      var hi = T[1][V.indexOf(Math.max.apply(null, V))], lo = T[1][V.indexOf(Math.min.apply(null, V))];
      add("max", "tabnej", { k: "pick", text: T[6], opts: T[1], ans: hi, why: hi + ": " + Math.max.apply(null, V) + " je nejvíc.", tip: "Hledej největší číslo." });
      add("min", "tabnej", { k: "pick", text: T[7], opts: T[1], ans: lo, why: lo + ": " + Math.min.apply(null, V) + " je nejméně.", tip: "Hledej nejmenší číslo." });
    });
    return out;
  }
  function mkStories(s) {
    var out = [], L = ["člověk", "lidé", "lidí"];
    function add(k, type, text, ans, why, tip) { out.push(item(type + k, type, { k: "num", text: text, ans: ans, why: why, tip: tip }, true)); }
    tables().forEach(function (n) {
      for (var b = 3; b <= 9; b++) {
        var p = b * n, k = b + "/" + n, x = 2 + (b + n) % 4;
        if (n < 3) continue;
        if ((b + n) % 3 === 0) add(k, "rady", "Na parkovišti " + (b < 5 ? "jsou " : "je ") + b + " " + forms(b, ["řada", "řady", "řad"]) + " aut. V každé " + (n < 5 ? "jsou " : "je ") + n + " " + forms(n, ["auto", "auta", "aut"]) + ". Kolik aut tam stojí?", p, b + " · " + n + " = " + p, "Kolik je řad a kolik aut je v jedné?");
        if ((b + n) % 3 === 1) add(k, "skupiny", "Trenér rozdělí " + p + " dětí do družstev po " + n + ". Kolik bude družstev?", b, p + " : " + n + " = " + b, "Kolikrát se " + n + " vejde do " + p + "?");
        if ((b + n) % 3 === 2) add(k, "susenky", "Máma koupila " + b + " " + forms(b, ["balíček", "balíčky", "balíčků"]) + " po " + n + " sušenkách. Děti snědly " + (x < 5 ? x + " sušenky" : x + " sušenek") + ". Kolik sušenek zbylo?", p - x, b + " · " + n + " = " + p + ", " + p + " − " + x + " = " + (p - x), "Má to dva kroky. Kolik sušenek bylo na začátku?");
        if (b < 6) add(k, "nakup", "Jeden sešit stojí " + n + " Kč. Ema koupí " + b + " " + forms(b, ["sešit", "sešity", "sešitů"]) + " a platí stokorunou. Kolik korun dostane zpátky?", 100 - p, b + " · " + n + " = " + p + ", 100 − " + p + " = " + (100 - p), "Má to dva kroky. Kolik stojí všechny sešity?");
      }
    });
    pool(s).filter(function (p) { return p.s === "−" && p.c > 5 && p.b > 5; }).forEach(function (p, i) {
      if (i % 9) return; var c = 3 + i % 6;
      if (p.a <= 98) add(p.a + "/" + p.b, "autobus", "V autobuse " + forms(p.a, ["jel", "jeli", "jelo"]) + " " + p.a + " " + forms(p.a, L) + ". Na zastávce " + p.b + " lidí vystoupilo a " + c + " " + (c < 5 ? "přistoupili" : "přistoupilo") + ". Kolik lidí jede dál?", p.c + c, p.a + " − " + p.b + " = " + p.c + ", " + p.c + " + " + c + " = " + (p.c + c), "Má to dva kroky. Nejdřív: kolik jich zůstalo?");
      else add(p.a + "/" + p.b, "sklad", "Ve skladu je " + p.a + " balíků. Kurýři jich " + p.b + " odvezou. Kolik balíků zůstane?", p.c, p.a + " − " + p.b + " = " + p.c, "Zůstane jich méně.");
    });
    return out;
  }
  function mathLevels() {
    var g = cfg(), s = g.step, ts = tables(), key = ts.join(".") + "/" + s, small = ts.filter(function (n) { return n <= 5; }), big = ts.filter(function (n) { return n > 5 && n < 10; });
    function lv(base, make, title, sample, tip, o) { var l = { id: "m3-" + base, base: "m3-" + base, key: key, n: 20, make: make, kind: "math", title: title, sample: sample, hint: "Spočítej.", tip: tip, ride: 10 }; for (var k in o) l[k] = o[k]; return l; }
    var st = near(s), out = [], by = function (f) { return function () { return f(s); }; }, ex = STEPS[st - 1][1].split(", ");
    if (small.length) out.push(lv("nas25", function () { return krat(small); }, "Násobilka 2 až 5", "4 · 5 = ?", "Zase od začátku: ve třetí třídě se celá násobilka opakuje. Stačí chvilka každý den."));
    if (big.length) out.push(lv("nas69", function () { return krat(big); }, "Násobilka 6 až 9", "7 · 8 = ?", "Těžký příklad se dá složit z lehčího: 7 · 8 je 5 · 8 a ještě 2 · 8."));
    if (ts.length) out.push(lv("deleni", function () { return deleni(ts); }, "Dělení", "56 : 7 = ?", "Dělení je násobilka pozpátku. Ptejte se: kolikrát 7 je 56?"),
      lv("cinitel", function () { return cinitel(ts); }, "Chybějící číslo", "7 · ? = 56", "Stejná trojice čísel, jen chybí jiné. Kdo tohle umí, umí i dělit."),
      lv("nasobilky", function () { return krat(ts).concat(deleni(ts)); }, "Násobilka dohromady", "6 · 9, 42 : 6", "Míchá jen násobilky, které jste zapnuli."));
    out.push(lv("plus", by(mk("+")), "Sčítání", ex[0] + " = ?", "Velká čísla po částech: nejdřív stovky, pak desítky, pak jednotky.", { id: "m3-plus-" + st }),
      lv("minus", by(mk("−")), "Odčítání", ex[1].indexOf("−") > 0 ? ex[1] + " = ?" : "500 − 30 = ?", "Odčítejte skokem: nejdřív k desítce nebo ke stovce, pak zbytek.", { id: "m3-minus-" + st }),
      lv("chybi", by(mkMissing), "Doplňovačka", { 1: "27 + ? = 36", 2: "43 + ? = 71", 5: "300 + ? = 700", 6: "398 + ? = 403", 7: "205 + ? = 555" }[st], "Zeptejte se: Co víme a co hledáme?", { id: "m3-chybi-" + st }));
    if (s >= 3) out.push(lv("mimo", mkMimo, "Mimo násobilku", "14 · 3 = ?", "Číslo se rozdělí: 14 · 3 je 10 · 3 a 4 · 3."));
    if (s >= 4) out.push(lv("sto", mkSto, "Stovky a nula", "pět set čtyři = ?", "Nejvíc se plete nula uprostřed. Pět set čtyři je 504, ne 54 ani 5004."));
    out.push(lv("vic", by(mkVic), "Porovnávání", s >= 4 ? "504 < 540" : "7 · 8 > 54", "Zobáček se otvírá k většímu číslu. U velkých čísel rozhodují nejdřív stovky.", { id: "m3-vic-" + (s >= 4 ? 4 : 1) }));
    if (s >= 8) out.push(lv("zbytek", mkZbytek, "Dělení se zbytkem", "47 : 5 = 9 zb. ?", "Zbytek je vždycky menší než číslo, kterým dělíme."));
    if (s >= 9) out.push(lv("nasobky", mkNasobky, "Násobky 10 a 100", "30 · 4 = ?", "30 · 4 jsou 3 desítky čtyřikrát, tedy 12 desítek."));
    out.push(lv("kolikrat", mkKolikrat, "O kolik a kolikrát", "o 3 víc × třikrát víc", "„O tři víc“ přidává tři. „Třikrát víc“ jsou tři stejné hromádky. Ukažte to na kostkách.", { hint: "Je tam „o“, nebo „krát“?" }),
      lv("pribehy", by(mkStories), "Příběhy", "někdy na dva kroky", "Ať dítě řekne příběh vlastními slovy. Některé mají dva kroky.", { hint: "Co se stalo?" }),
      lv("jednotky", by(mkUnits), "Jednotky", "2 m 5 dm = ? dm", "Ukažte si metr, decimetr a centimetr na pravítku nebo na metru."),
      lv("tabulky", mkTabulky, "Tabulky", "Po 24, Út 31, St 18", "Číst z tabulky je potřeba i u jízdního řádu. Najděte spolu nejdřív správný sloupec.", { hint: "Najdi to v tabulce." }));
    out.push(lv("vse", function () {
      var all = [krat(ts), deleni(ts), cinitel(ts), mk("+")(s), mk("−")(s), mkMissing(s), s >= 3 ? mkMimo() : [], s >= 4 ? mkSto() : [], mkVic(s), s >= 8 ? mkZbytek() : [], s >= 9 ? mkNasobky() : [], mkKolikrat(), mkStories(s), mkUnits(s), mkTabulky()];
      return uniq([].concat.apply([], all));
    }, "Všechno dohromady", "co jsme už brali", "Míchá všechno, co jste už brali."));
    return out;
  }

  // ---------- pravopis ----------
  function P(key, type, ask, main, ans, others, why, because) { return item(type + ":" + key, type, { k: "pick", ask: ask, main: main, opts: [ans].concat(others), ans: ans, why: why || main + " – " + ans, because: !!because, tip: /^rodina/.test(type) ? "Najdi stejný kousek slova i podobný význam." : /^co/.test(type) ? "Nejdřív vyluč, co určitě nesedí." : /^druh/.test(type) ? "Kdo, co? Jaký? Co dělá? Kolik? Jak, kde, kdy?" : "", shuffle: true }, true); }
  // Rady: y = vyjmenované a príbuzné, i = slová s i pre kontrast (len také, kde druhá možnosť nie je iné slovo), fam = rodina, co = význam, ve = dvojice vo vete.
  var RADY = {
    b: { y: "b[ý]k 🐂 | býk,b[y]lina 🌿 | bylina,kob[y]la 🐴 | kobyla,b[y]strý | bystrý,ob[y]čej | obyčej,náb[y]tek 🛋️ | nábytek,dob[y]tek 🐄 | dobytek,příb[y]tek | příbytek,b[y]dlet 🏠 | bydlet,b[y]dliště | bydlit,ob[y]vatel | obyvatel,zb[y]tek | být,ob[y]čejný | obyčej,kob[y]lka 🦗 | kobyla", i: "b[í]lý,ob[i]lí 🌾,bab[i]čka 👵,b[i]č,b[i]tva ⚔️",
      fam: [["být", "zbytek", "bitva", "bílý"], ["bylina", "bylinkový", "obilí", "bič"], ["obyčej", "obyčejný", "babička", "bílý"], ["bydlit", "bydliště", "bič", "obilí"], ["kobyla", "kobylka", "babička", "bitva"]],
      co: [["příbytek", "místo k bydlení", "kousek jídla", "druh auta"], ["obyčej", "zvyk", "obchod", "obličej"], ["dobytek", "zvířata na statku", "dobrý skutek", "kus nábytku"], ["bystrý", "chytrý a rychlý", "starý a slabý", "tichý"]],
      ve: [["Chci _ hasičem.", "být", "bít"], ["Nikdo nesmí psa _.", "bít", "být"], ["Musíš _ doma v šest.", "být", "bít"], ["Včera _ pátek.", "byl", "bil"], ["Zvon na věži _ dvanáct.", "bil", "byl"]] },
    l: { y: "sl[y]šet 👂 | slyšet,ml[ý]n | mlýn,ml[y]nář | mlýn,bl[ý]skat se ⚡ | blýskat se,pol[y]kat | polykat,pl[y]nout | plynout,pl[ý]tvat | plýtvat,vzl[y]kat 😢 | vzlykat,l[y]sý | lysý,l[ý]tko 🦵 | lýtko,l[ý]ko | lýko,l[y]že ⛷️ | lyže,l[y]žař ⛷️ | lyže,pel[y]něk | pelyněk,pl[y]š 🧸 | plyš,pl[y]n | plynout", i: "l[i]ška 🦊,l[í]zátko 🍭,l[í]pa 🌳,pl[í]ce 🫁,l[i]stopad 🍂",
      fam: [["lyže", "lyžař", "liška", "lízátko"], ["mlýn", "mlynář", "malina", "mléko"], ["slyšet", "neslyšný", "slib", "slina"], ["plynout", "plyn", "plíce", "plivat"], ["plyš", "plyšový", "pliskat", "plíce"]],
      co: [["plýtvat", "zbytečně vyhazovat", "rychle plavat", "hlasitě plakat"], ["lysý", "bez vlasů", "chytrý jako liška", "lesklý"], ["lýtko", "zadní část nohy", "malé léto", "kousek listu"], ["pelyněk", "hořká bylina", "psí pelíšek", "malý pelikán"], ["lýko", "vlákna pod kůrou", "sladká šťáva", "sáňky"]] },
    m: { y: "m[y]š 🐭 | myš,m[ý]dlo 🧼 | mýt,m[y]slet 💭 | myslet,m[ý]lit se | mýlit se,hm[y]z 🐞 | hmyz,hlem[ý]žď 🐌 | hlemýžď,zam[y]kat 🔒 | zamykat,sm[ý]kat | smýkat,dm[ý]chat | dmýchat,chm[ý]ří | chmýří,m[y]šlenka 💭 | myslet,m[ý]val 🦝 | mýt,nam[y]dlit | mýt,om[y]l | mýlit se", i: "m[í]č ⚽,m[i]ska 🥣,m[i]nuta ⏱️,m[i]minko 👶,zm[i]je 🐍",
      fam: [["mýt", "mýdlo", "minuta", "miska"], ["myslet", "myšlenka", "míč", "milý"], ["mýlit se", "omyl", "míle", "milý"], ["zamykat", "odemykat", "mikina", "zmije"], ["hmyz", "hmyzí", "mizet", "miminko"]],
      co: [["chmýří", "lehké jemné chloupky", "temná mračna", "zlobivé dítě"], ["smýkat", "táhnout po zemi", "hlasitě se smát", "smažit na pánvi"], ["mýtit", "kácet les", "mýt nádobí", "něco vlastnit"], ["dmýchat", "foukat do ohně", "dívat se z okna", "myslet na něco"]],
      ve: [["Před jídlem si jdu _ ruce.", "mýt", "mít"], ["Chtěl bych _ psa.", "mít", "mýt"], ["Zítra budeme _ návštěvu.", "mít", "mýt"], ["Táta jde _ auto.", "mýt", "mít"]] },
    p: { y: "p[ý]cha | pýcha,p[y]šný | pýcha,p[y]tel | pytel,p[y]tlík | pytel,p[y]sk | pysk,netop[ý]r 🦇 | netopýr,slep[ý]š | slepýš,kop[y]to 🐴 | kopyto,klop[ý]tat | klopýtat,třp[y]tit se ✨ | třpytit se,zp[y]tovat | zpytovat,p[ý]r | pýr,p[ý]řit se 😊 | pýřit se,čep[ý]řit se | čepýřit se", i: "p[í]sek 🏖️,p[i]rát 🏴‍☠️,p[í]seň 🎵,p[i]tí 🥤,p[í]smeno 🔤",
      fam: [["pytel", "pytlík", "pila", "písek"], ["pýcha", "pyšný", "píseň", "pirát"], ["kopyto", "kopýtko", "kapitán", "kopí"], ["třpytit se", "třpytivý", "pití", "trpitel"]],
      co: [["pýr", "plevelná tráva", "sova", "pták s dlouhým krkem"], ["slepýš", "ještěrka bez nohou", "slepé zvíře", "druh lepidla"], ["pýřit se", "červenat se", "chlubit se", "hlasitě pít"], ["klopýtat", "zakopávat při chůzi", "klepat na dveře", "kopat jámu"], ["pykat", "nést trest", "píchat jehlou", "pískat"]],
      ve: [["Včela sbírá _.", "pyl", "pil"], ["Táta ráno _ kávu.", "pil", "pyl"], ["Z kytky se práší žlutý _.", "pyl", "pil"], ["Kocour _ mléko z misky.", "pil", "pyl"]] },
    s: { y: "s[ý]r 🧀 | sýr,s[y]n 👦 | syn,s[y]novec | syn,s[y]tý | sytý,s[y]rový | syrový,s[y]chravý 🌧️ | sychravý,us[y]chat 🥀 | usychat,s[ý]kora 🐦 | sýkora,s[ý]ček 🦉 | sýček,s[y]sel | sysel,s[y]čet 🐍 | syčet,s[y]pat | sypat,nas[y]tit | sytý,s[y]pký | sypat", i: "s[i]lnice 🛣️,s[í]la 💪,s[í]ť 🥅,s[í]dliště 🏢,s[i]lný 💪",
      fam: [["syn", "synovec", "síla", "siréna"], ["sypat", "sypký", "sípat", "silnice"], ["sytý", "nasytit", "síto", "sítko"], ["sýr", "syreček", "siréna", "širý"]],
      co: [["sychravý", "vlhký a studený", "suchý a teplý", "hodně sladký"], ["sysel", "zvíře z nory", "malý vysavač", "druh sýra"], ["sýček", "malá sova", "kousek sýra", "malý syn"], ["syrový", "neuvařený", "z ovoce", "plný jídla"]] },
    v: { y: "v[y]soký 🗼 | vysoký,v[ý]ška | vysoký,zv[y]kat si | zvykat si,zv[y]k | zvykat,žv[ý]kat | žvýkat,žv[ý]kačka | žvýkat,v[y]dra 🦦 | vydra,v[y]žle 🐕 | vyžle,pov[y]k | povyk,v[ý]heň 🔥 | výheň,cav[y]ky | cavyky,v[y]kat | vy,v[ý]let 🎒 | předpona vý-,v[ý]kop | předpona vý-,v[ý]tah 🛗 | předpona vý-", i: "v[í]tr 💨,v[i]dlička 🍴,v[i]šně 🍒,zv[í]ře 🐾,v[i]dět 👀",
      fam: [["vysoký", "výška", "vítr", "višně"], ["zvykat", "zlozvyk", "zvíře", "zvítězit"], ["žvýkat", "žvýkačka", "živý", "vidlička"], ["výt", "zavýt", "vítat", "zvíře"]],
      co: [["povyk", "hluk a křik", "malý povoz", "pohádka"], ["vyžle", "hubené dítě nebo pes", "vysoký strom", "zlá čarodějnice"], ["výheň", "oheň u kováře", "vysoká skála", "zimní počasí"], ["cavyky", "zbytečné okolky", "sladké bonbony", "mladé vydry"]],
      ve: [["V noci houká _.", "výr", "vír"], ["Voda v řece dělá _.", "vír", "výr"], ["Vlk začal _ na měsíc.", "výt", "vít"], ["Babička umí _ věnečky.", "vít", "výt"]] },
    z: { y: "brz[y] ⏰ | brzy,jaz[y]k 👅 | jazyk,jaz[ý]ček | jazyk,jaz[y]lka | jazyk,naz[ý]vat | nazývat,oz[ý]vat se | nazývat,vyz[ý]vat | nazývat,vz[ý]vat | nazývat,Ruz[y]ně ✈️ | Ruzyně", i: "z[i]ma ❄️,z[í]tra,z[í]vat 🥱,voz[í]k 🛒,z[i]mnice 🥶,koz[í] mléko 🐐",
      fam: [["jazyk", "jazýček", "zítra", "vozík"], ["nazývat", "ozývat se", "zívat", "zima"]],
      co: [["nazývat", "dávat jméno", "otvírat pusu únavou", "zpívat nahlas"], ["Ruzyně", "část Prahy s letištěm", "řeka na Moravě", "růžová květina"]] }
  };
  function yi(x) { return "íý".indexOf(x) >= 0 ? ["í", "ý"] : ["i", "y"]; }
  function radaFill(r) {
    var R = RADY[r];
    return fill(R.y.split(","), "vy" + r, yi, function (x, full, rel) { return rel.indexOf("předpona") === 0 ? full + ": " + rel + " se píše s ý." : full === rel || !rel ? full + " je vyjmenované slovo." : full + " patří ke slovu " + rel + "."; })
      .concat(fill(R.i.split(","), "vi" + r, yi, function (x, full) { return full + " nepatří k žádnému vyjmenovanému slovu."; }));
  }
  function rada(r) {
    var R = RADY[r];
    return radaFill(r).concat(
      R.fam.map(function (f) { return P(f[0] + f[1], "rodina" + r, "Které slovo je příbuzné?", f[0], f[1], f.slice(2), f[1] + " patří ke slovu " + f[0]); }),
      R.co.map(function (c) { return P(c[0], "co" + r, "Co to znamená?", c[0], c[1], c.slice(2)); }),
      (R.ve || []).map(function (v) { var p = v[0].split("_"); return item("ve:" + v[0], "ve" + r, { k: "pick", pre: p[0], post: p[1], long: true, opts: [v[1], v[2]].sort(), ans: v[1], full: v[0].replace("_", v[1]), why: WHY[v[1]] }, true); }));
  }
  var WHY = { "být": "Být: jsem, jsi, je.", "bít": "Bít znamená tlouct.", byl: "Byl je od slova být.", bil: "Bil je od slova bít.", "mýt": "Mýt znamená umývat.", "mít": "Mít: mám, máš, má.", pyl: "Pyl je prášek z květů.", pil: "Pil je od slova pít.", "výr": "Výr je velká sova.", "vír": "Vír se točí ve vodě.", "výt": "Výt znamená dělat aúú.", "vít": "Vít znamená plést věnec." };
  var FAM = [["les", "lesník", "lev", "lepidlo"], ["voda", "vodník", "vosa", "ovoce"], ["hora", "horský", "hodiny", "hokej"], ["škola", "školák", "šála", "skála"], ["zahrada", "zahradník", "zajíc", "záhada"], ["ryba", "rybník", "rytíř", "ruka"], ["kniha", "knihovna", "knedlík", "kino"], ["sníh", "sněhulák", "snídaně", "sen"], ["dům", "domov", "dub", "doktor"], ["hrad", "hradní", "hrách", "hračka"], ["strom", "stromek", "stroj", "strop"], ["zima", "zimní", "zítra", "zmije"], ["let", "letadlo", "led", "ledový"]];
  var UVNITR = "ry[b]ka 🐟 | ryba,cho[d]ba | chodit,zahrá[d]ka 🌷 | zahrada,kní[ž]ka 📖 | knížečka,le[h]ký 🪶 | lehounký,sla[d]ký 🍬 | sladit,hla[d]ký | hladit,klu[z]ký ⛸️ | klouzat,ú[z]ký | úzounký,ní[z]ký | nízounký,há[d]ka | hádat se,bo[t]ka 🥾 | botička,ka[p]ka 💧 | kapička,ma[t]ka 👩 | matička".split(",");
  var ABC2 = ["balón bota brambor", "kabát kolo kytka", "maso med myš", "sova strom sýr", "pes pilot pták", "talíř tráva tygr", "dárek deka dům", "hlava hora hrad", "vana vlak vosa", "lampa les list", "jablko jelen jih", "nebo nos nůž", "kabát kalhoty kapsa", "pára pastelka pavouk", "štěně šunka švestka", "rak ryba řeka", "cibule cukr čepice", "hrad hřib chata"];
  function order2(list, type, ask, tip, o) { return list.map(function (l) { var q = { k: "order", ans: l, ask: ask, tip: tip }; for (var k in o) q[k] = o[k]; return item(type + ":" + l.join("-"), type, q, true); }); }
  var DRUHY = { "podstatné jméno": "škola pes strom radost maminka", "přídavné jméno": "velký modrý veselá rychlé dřevěný", "zájmeno": "já ty on my oni", "číslovka": "pět dvanáct sto první druhý", "sloveso": "běží píše spal zpívá stavíme", "příslovce": "rychle dnes venku vesele doma", "předložka": "na pod za před bez", "spojka": "a ale protože nebo že", "částice": "kéž nechť", "citoslovce": "haf bum mňau cink kikirikí" };
  var DWHY = { "podstatné jméno": "Osoba, zvíře nebo věc: ten, ta, to.", "přídavné jméno": "Ptáme se: jaký? jaká? jaké?", "zájmeno": "Zastupuje jméno.", "číslovka": "Říká kolik nebo kolikátý.", "sloveso": "Říká, co kdo dělá.", "příslovce": "Ptáme se: jak? kde? kdy?", "předložka": "Stojí před jménem: na stole, bez čepice.", "spojka": "Spojuje slova nebo věty.", "částice": "Uvozuje přání: Kéž by!", "citoslovce": "Je to zvuk nebo zvolání." };
  // nesprávna možnosť nesmie byť obhájiteľná (sto a pět bývajú aj podstatné mená, první ako přídavné)
  var NE = { sto: "podstatné jméno", "pět": "sloveso", "první": "přídavné jméno", "druhý": "přídavné jméno", a: "částice citoslovce", ale: "částice citoslovce", "že": "částice", nebo: "částice", "protože": "příslovce", "kéž": "citoslovce spojka", "nechť": "spojka sloveso", "před": "příslovce", "na": "citoslovce" };
  function druhy() {
    var N = Object.keys(DRUHY), out = [];
    N.forEach(function (d, i) { DRUHY[d].split(" ").forEach(function (w, j) { out.push(P(w, "druh" + i, "Jaký je to slovní druh?", w, d, [1, 5, 3, 7, 2, 6].map(function (k) { return N[(i + k + j) % 10]; }).filter(function (o) { return o !== d && (NE[w] || "").indexOf(o) < 0; }).slice(0, 2), DWHY[d], true)); }); });
    return out;
  }
  var ROD = { "mužský": ["ten", "hrad strom vlak stůl pes"], "ženský": ["ta", "kočka škola řeka židle noc"], "střední": ["to", "auto město kuře moře kolo"] };
  function podstatna() {
    var out = [];
    Object.keys(ROD).forEach(function (r) { ROD[r][1].split(" ").forEach(function (w) { var q = item("rod:" + w, "rod", { k: "pick", ask: "Jaký je to rod?", main: w, opts: ["mužský", "ženský", "střední"], ans: r, why: ROD[r][0] + " " + w, because: true, tip: "Zkus ten, ta, to." }, true); out.push(q); }); });
    [["stromy", 1], ["kniha", 0], ["kočky", 1], ["město", 0], ["auta", 1], ["vlak", 0], ["ryby", 1], ["koleno", 0], ["ptáci", 1], ["řidič", 0]].forEach(function (x) { out.push(item("cislo:" + x[0], "cislo", { k: "pick", ask: "Jaké je to číslo?", main: x[0], opts: ["číslo jednotné", "číslo množné"], ans: x[1] ? "číslo množné" : "číslo jednotné", why: x[0], tip: "Je jedno, nebo je jich víc?" }, true)); });
    [["Vidím _psa_.", "4. pád", "Vidím koho, co?"], ["Jdu bez _čepice_.", "2. pád", "Bez koho, čeho?"], ["_Vlak_ přijel.", "1. pád", "Kdo, co přijel?"], ["Mluvím o _škole_.", "6. pád", "O kom, o čem?"], ["Jedu _autobusem_.", "7. pád", "Čím jedu?"], ["Dám to _mamince_.", "3. pád", "Komu, čemu?"], ["_Petře_, pojď sem!", "5. pád", "Někoho voláme."], ["Hraju si s _bratrem_.", "7. pád", "S kým, čím?"], ["Bojím se _bouřky_.", "2. pád", "Bojím se koho, čeho?"]].forEach(function (x) {
      var n = +x[1][0], w = /_(.+)_/.exec(x[0])[1], a = n % 7 + 1, b = (n + 2) % 7 + 1;
      out.push(P(x[0], "pad", "V jakém pádě je slovo „" + (w === "Vlak" ? "vlak" : w) + "“?", x[0].replace(/_/g, ""), x[1], [a + ". pád", b + ". pád"], x[2], true)); out[out.length - 1][2].q2.tip = n === 5 ? x[2] : "Zeptej se pádovou otázkou: " + x[2];
    });
    return out;
  }
  function slovesa() {
    var out = [], CAS = { "minulý": "běžel|psala|zpívali|spal|jeli", "přítomný": "běží|píše|zpívají|spím|jedou", "budoucí": "poběží|bude psát|budou zpívat|budu spát|pojedou" }, OS = [["píšu", 1], ["píšeš", 2], ["jdeme", 1], ["jdete", 2], ["jdou", 3], ["spím", 1], ["spíš", 2], ["zpívají", 3], ["čte", 3], ["nesu", 1], ["kreslíte", 2], ["skáče", 3]], W = { 1: "já, my", 2: "ty, vy", 3: "on, ona, oni" };
    Object.keys(CAS).forEach(function (c) { CAS[c].split("|").forEach(function (w) { out.push(item("cas:" + w, "cas", { k: "pick", ask: "Jaký je to čas?", main: w, opts: ["minulý", "přítomný", "budoucí"], ans: c, why: { "minulý": "Bylo to včera.", "přítomný": "Je to teď.", "budoucí": "Bude to zítra." }[c], because: true, tip: "Bylo to včera, je to teď, nebo to bude zítra?" }, true)); }); });
    OS.forEach(function (o) { out.push(item("osoba:" + o[0], "osoba", { k: "pick", ask: "Která je to osoba?", main: o[0], opts: ["1. osoba", "2. osoba", "3. osoba"], ans: o[1] + ". osoba", why: "Patří k tomu: " + W[o[1]] + ".", because: true, tip: "Zkus dát před slovo já, ty, on nebo oni." }, true)); });
    return out;
  }
  function souveti() {
    return [["Pes štěká na kočku.", "štěká"], ["Petr a Jana jedou vlakem.", "jedou"], ["Ráno svítilo slunce.", "svítilo"], ["Vlak přijel na nádraží.", "přijel"], ["Babička peče koláč a buchty.", "peče"], ["Malé kotě spí v košíku.", "spí"],
      ["Prší a fouká vítr.", "prší, fouká"], ["Petr spí, protože je unavený.", "spí, je"], ["Když zazvonil budík, vstal jsem.", "zazvonil, vstal jsem"], ["Máma vaří a táta uklízí.", "vaří, uklízí"], ["Hledal klíče, ale nenašel je.", "hledal, nenašel"], ["Vlak přijel a lidé vystoupili.", "přijel, vystoupili"]].map(function (r) {
      var two = r[1].indexOf(",") > 0;
      return item("souv:" + r[0], two ? "souveti" : "jedna", { k: "pick", ask: "Věta jednoduchá, nebo souvětí?", main: r[0], opts: ["věta jednoduchá", "souvětí"], ans: two ? "souvětí" : "věta jednoduchá", full: r[0], why: (two ? "Dvě slovesa: " : "Jedno sloveso: ") + r[1], because: true }, true);
    });
  }
  function opakovani() { return H.spell2(["tvrde", "mekke", "ditini", "ee", "parove", "uu"]); }
  var BASE = {
    opak: ["opak", "Opakování", "r_ba, du_, _kol", "", "Rozcvička z druhé třídy: tvrdé a měkké souhlásky, ú a ů, ě, slova jako dub.", opakovani, "Řekni slovo nahlas.", "Pamatuju si pravopis z druhé třídy."],
    abeceda: ["abeceda", "Abeceda podruhé", "balón, bota, brambor", "", "Když je první písmeno stejné, rozhoduje druhé. A když i to, tak třetí.", function () { return order2(ABC2.map(function (x) { return x.split(" "); }), "abc2", "Ťukej slova podle abecedy.", "První písmeno je stejné? Podívej se na druhé."); }, "", "Seřadím slova podle abecedy."],
    rodina: ["rodina", "Příbuzná slova", "les – lesník", "", "Příbuzná slova mají společný kousek i význam. Bez toho vyjmenovaná slova nejdou.", function () { return FAM.map(function (f) { return P(f[0], "rodina", "Které slovo je příbuzné?", f[0], f[1], f.slice(2)); }).concat(H.spell2(["vyznam"])); }, "", "Poznám příbuzná slova."],
    uvnitr: ["uvnitr", "Uvnitř slova", "ry_ka, le_ký", "", "Najděte příbuzné slovo, kde je hláska slyšet: rybka – ryba.", function () { return fill(UVNITR, "uvnitr", function (x) { return [x, H.PAIR[x]].sort(); }, function (x, full, rel) { return full + " – " + rel; }); }, "Najdi příbuzné slovo.", "Vím, co napsat uvnitř slova."],
    druhy: ["druhy", "Slovní druhy", "běží je sloveso", "", "Pomáhají otázky: Kdo, co? Jaký? Co dělá? Kolik? Jak, kde, kdy?", druhy, "", "Poznám slovní druhy."],
    podstatna: ["podstatna", "Rod, číslo, pád", "ta kniha, ty knihy", "", "Rod pomůže najít ten, ta, to. Pád najdete pádovou otázkou.", podstatna, "", "Poznám rod, číslo i pád."],
    slovesa: ["slovesa", "Osoba a čas", "běžel, běží, poběží", "", "Čas: včera, teď, zítra. Osoba: já, ty, on.", slovesa, "", "Poznám osobu a čas."],
    souveti: ["souveti", "Věta a souvětí", "Prší a fouká.", "", "Spočítejte slovesa. Jedno je věta jednoduchá, dvě a víc je souvětí.", souveti, "", "Poznám větu a souvětí."]
  };
  Object.keys(RADY).forEach(function (r) {
    var U = r.toUpperCase(), w = RADY[r].y.split(",").slice(0, 3).map(function (x) { return x.replace(/\[.+?\]/, "_").split(" ")[0]; }).join(", ");
    BASE["po" + r] = ["po" + r, "Vyjmenovaná po\u00A0" + U, w, "", "Řadu odříkat nestačí. Ptejte se: ke kterému vyjmenovanému slovu tohle patří?", function () { return rada(r); }, "Patří k vyjmenovanému slovu?", "Znám vyjmenovaná slova po " + U + "."];
  });
  var MES = ["září", "září", "říjen", "listopad", "listopad", "prosinec", "leden", "únor", "březen", "březen", "duben", "duben", "květen", "květen", "červen"];
  function spells() {
    var o = (cfg().order === "z" ? "zlbmpsv" : "blmpsvz").split("").map(function (r) { return "po" + r; });
    return ["opak", "abeceda", "rodina", "uvnitr"].concat(o.slice(0, 3), ["druhy", "podstatna"], o.slice(3), ["slovesa", "souveti"]).map(function (k, i) { var b = BASE[k].slice(); b[3] = MES[i]; return b; });
  }
  function spellLevels() {
    var g = cfg(), SP = spells(), none = function () { return []; }, known = SP.slice(0, g.spell), rady = known.filter(function (s) { return /^po[blmpsvz]$/.test(s[0]); }).map(function (s) { return s[0][2]; }), key = g.spell + g.order;
    var out = SP.map(function (s, i) { return { id: "p3-" + s[0], base: "p3-" + s[0], n: 1, make: i < g.spell ? s[5] : none, key: i < g.spell ? "1" : "0", kind: "spell", title: s[1], sample: s[2], hint: s[6], tip: s[4], ride: 10, raw: true }; });
    function all(f) { return [].concat.apply([], rady.map(f)); }
    out.push({ id: "p3-rady", base: "p3-rady", n: 1, key: key, kind: "spell", title: "Všechny řady", sample: "vyjmenovaná dohromady", hint: "Patří k vyjmenovanému slovu?", tip: "Míchá řady, které jste už brali. Právě to je na nich nejtěžší.", ride: 10, raw: true, make: rady.length > 1 ? function () { return all(function (r) { return rada(r).map(function (it) { it[2].type = "po" + r; return it; }); }); } : none },
      { id: "p3-diktat", base: "p3-diktat", n: 1, key: key, kind: "spell", title: "Diktát na papír", sample: "slyším, píšu, zkontroluju", hint: "", tip: "Napsat celé slovo zpaměti je víc než doplnit písmeno. Pak spolu porovnejte každé písmeno.", ride: 8, solo: true, raw: true,
        make: function () { return (rady.length ? all(function (r) { return radaFill(r); }) : known.length ? opakovani() : []).filter(function (it) { return it[2].q2.full; }).map(function (it) { var q = it[2].q2; return item("dikt:" + q.full, it[2].type, { k: "paper", word: q.full, cue: q.cue, why: q.why }, true); }); } },
      { id: "p3-vse", base: "p3-vse", n: 1, key: key, kind: "spell", title: "Všechno dohromady", sample: "co jsme už brali", hint: "", tip: "Míchá jen to, co jste už ve škole brali.", ride: 10, raw: true,
        make: function () { return g.spell < 2 ? [] : uniq([].concat.apply([], known.map(function (s) { return s[5]().map(function (it) { it[2].type = s[0]; return it; }); }))); } });
    return out;
  }

  // ---------- čtení ----------
  // Otázka sa pýta „proč“ alebo „jak to víš“: to je podľa PIRLS slabina českých detí.
  var TEXTY = [
    ["Tichý řidič", "🚌", "Pan Bartoš řídil autobus číslo dvanáct už dvacet let. Každé ráno všechny nahlas zdravil. Jednou v pondělí ale neřekl ani slovo. Jen kýval hlavou a usmíval se. Cestující si šeptali, že se na ně asi zlobí. Malá Nela si všimla, že má pan Bartoš kolem krku tlustou šálu, i když bylo teplo. Na konečné mu podala bonbon na bolavý krk. Řidič se rozzářil a zapsal na papírek jediné slovo: Děkuju!", "Proč řidič nemluvil?", "bolelo ho v krku", "zlobil se na lidi", "zapomněl pozdravit", "Podle čeho to Nela poznala?"],
    ["Mapa v knize", "🗺️", "Matěj si v knihovně půjčil starou knihu o ostrovech. Mezi stránkami našel složenou mapu. Byl na ní jejich park, lavička a u velkého dubu červený křížek. Matěj běžel domů pro lopatku. Pod dubem opravdu ležela plechová krabička. Uvnitř byl vzkaz: Našel jsi můj poklad. Vezmi si jednu věc a jednu tam dej pro dalšího. Matěj si vzal modrou skleněnku a vložil do krabičky své nejlepší autíčko. Pak mapu zase složil a vrátil ji do knihy.", "Proč Matěj vrátil mapu do knihy?", "aby poklad našel někdo další", "protože se mu nelíbila", "aby ji nikdo nenašel", "Co bys do krabičky dal nebo dala ty?"],
    ["Závod draků", "🪁", "Na kopci za vesnicí se každý podzim konal závod draků. Tonda měl nového draka z obchodu, velkého a lesklého. Lída přinesla draka z novin, kterého slepila s dědou. Tonda se smál, že ten papír hned spadne. Foukal silný vítr. Těžký lesklý drak se zvedl jen kousek a zabodl se do trávy. Ten z novin byl lehký a stoupal výš a výš. Lída pak Tondovi půjčila provázek, aby si to taky zkusil.", "Proč drak z novin letěl výš?", "protože byl lehký", "protože byl lesklý", "protože byl z obchodu", "Jak se asi cítil Tonda, když mu Lída půjčila provázek?"],
    ["Zvonek o půlnoci", "🔔", "Ve starém zámku zvonil každou půlnoc zvonek, i když na něj nikdo nesahal. Lidé říkali, že tam straší. Princezna Johana se nebála. Vzala si svíčku a schovala se za závěs. O půlnoci uslyšela cupitání. Po provaze od zvonku lezla malá myška. Nahoře totiž ležel kousek sýra, který tam zapomněl kominík. Johana se rozesmála. Druhý den dala sýr na talířek do kouta a zvonek už nikdy v noci nezazvonil.", "Proč přestal zvonek zvonit?", "myška už nelezla po provaze", "Johana ho rozbila", "strašidlo se odstěhovalo", "Čeho ses bál nebo bála a pak to nebylo tak hrozné?"],
    ["Pes na nádraží", "🐕", "Na nádraží v Kolíně sedával každý večer hnědý pes. Vždycky přišel chvíli před šestou a díval se na třetí kolej. Lidé mysleli, že nemá domov, a nosili mu rohlíky. Pes si jich ani nevšiml. V šest přijel vlak z Prahy. Vystoupil z něj pán s aktovkou, pes vyskočil a radostně štěkal. Pak šli spolu domů. Nová pokladní se smála: Vždyť on má domov! A ví přesně, kolik je hodin.", "Proč pes chodil na nádraží?", "čekal na svého pána", "měl hlad", "neměl domov", "Jak mohl pes vědět, že je skoro šest?"],
    ["Rozbitá váza", "🏺", "Když se babička vrátila z nákupu, ležela na koberci rozbitá váza. Okno bylo otevřené a záclona vlála ven. Viktor hned řekl, že za to nemůže. Sestra Bára ukázala na kocoura Mikeše. Babička se rozhlédla. Kocour spal v zavřené kuchyni. Na parapetu ležely mokré listy a venku se blýskalo. Babička okno zavřela a usmála se. Neviděla jsem to, ale už vím, kdo to byl, řekla. A nikdo z vás to není.", "Kdo asi vázu shodil?", "vítr", "kocour Mikeš", "Viktor", "Které stopy babičce pomohly?"],
    ["Most pro ježky", "🦔", "Za školou vedla rušná silnice. Děti ze třetí třídy si všimly, že přes ni v noci přecházejí ježci. Napsaly dopis na úřad a namalovaly k němu obrázek. Dlouho se nic nedělo. Pak přijeli dělníci a pod silnicí udělali úzký tunel. Úřednice dětem řekla, že dopisů dostává mnoho, ale tenhle měl i plán, kudy ježci chodí. Na jaře našli u tunelu malé stopy v blátě.", "Proč úřad dětem vyhověl?", "dopis měl i plán", "děti byly smutné", "ježci patřili úřednici", "Co by se dalo zlepšit u vaší školy?"],
    ["Dort pro draka", "🐉", "Princ Oldřich měl porazit draka, který kradl z vesnice koláče. Meč mu ale připadal těžký, a tak si místo něj vzal vařečku. Přišel k jeskyni a zeptal se draka, proč koláče bere. Drak zčervenal. Já péct neumím, zašeptal, všechno mi hned shoří. Princ se rozesmál a ukázal mu recept na studený dort z tvarohu. Od té doby nosí drak do vesnice dorty sám a nikdo se ho nebojí.", "Proč drakovi koláče shořely?", "protože chrlí oheň", "protože měl starou troubu", "protože spal", "Byla lepší vařečka, nebo meč? Proč?"]
  ];
  var DEJ = [["Semínko spadlo do hlíny.", "Vyrostl malý stonek.", "Rozkvetla slunečnice."], ["Zazvonil budík.", "Oblékl jsem se.", "Šel jsem do školy."], ["Mraky zakryly slunce.", "Začalo hustě pršet.", "Na nebi byla duha."], ["Vajíčko puklo.", "Vylezlo mokré kuře.", "Kuře zobe zrní."], ["Koupili jsme lístek.", "Nastoupili jsme do vlaku.", "Vystoupili jsme v Brně."], ["Máma zadělala těsto.", "Koláč se pekl.", "Koláč jsme snědli."], ["Tom spadl z kola.", "Sestra mu ošetřila koleno.", "Koleno už nebolí."], ["Napadl sníh.", "Postavili jsme sněhuláka.", "Sněhulák roztál."], ["Ema napsala dopis.", "Dala ho do schránky.", "Pošťák ho doručil."], ["Hasiči slyšeli poplach.", "Rychle vyjeli.", "Oheň uhasili."]];
  function readLevels() {
    function lv(id, make, kind, title, sample, tip, o) { var l = { id: "c3-" + id, base: "c3-" + id, n: 1, make: make, kind: kind, title: title, sample: sample, hint: "", tip: tip, ride: 1, raw: false }; for (var k in o) l[k] = o[k]; return l; }
    return [
      lv("dlouha", function () { return H.dict(function (w) { return w.slabiky >= 4; }); }, "word", "Rozcvička", "čokoláda · lokomotiva", "Dlouhá slova jedním dechem. Když slovo nejde, klepněte na něj a rozdělí se.", { ride: 15, hint: "Přečti celé slovo najednou." }),
      lv("dej", function () { return order2(DEJ, "dej", "Co bylo dřív? Ťukej popořadě.", "Co se muselo stát nejdřív?", { list: true }); }, "text", "Co bylo dřív", "napadl sníh, roztál", "Po seřazení ať dítě příběh převypráví vlastními slovy.", { ride: 6 }),
      lv("opak", function () { return H.stories(); }, "text", "Čteme plynule", "Kouzelný klíč", "Známý příběh čtěte víckrát v různé dny. Pokaždé půjde plynuleji.", { solo: true }),
      lv("proc", function () { return H.texts(TEXTY, "proc"); }, "text", "Příběhy s otázkou proč", "Tichý řidič", "Odpověď není napsaná přímo, musí se domyslet. Zeptejte se: Podle čeho to víš?", { solo: true })];
  }

  // ---------- nastavenie a texty rozhrania ----------
  var CAN = { "c3-dlouha": "Přečtu i dlouhá slova.", "c3-dej": "Vím, co bylo dřív.", "c3-opak": "Čtu plynule.", "c3-proc": "Vím, proč se to stalo.", "m3-nas25": "Umím násobilku 2 až 5.", "m3-nas69": "Umím násobilku 6 až 9.", "m3-deleni": "Umím dělit.", "m3-cinitel": "Najdu chybějící číslo.", "m3-nasobilky": "Umím násobit i dělit.", "m3-plus": "Umím sčítat velká čísla.", "m3-minus": "Umím odčítat velká čísla.", "m3-chybi": "Doplním, co chybí.", "m3-mimo": "Násobím i větší čísla.", "m3-sto": "Znám čísla do tisíce.", "m3-vic": "Poznám, kde je víc.", "m3-zbytek": "Umím dělit se zbytkem.", "m3-nasobky": "Násobím desítky a stovky.", "m3-kolikrat": "Vím, co je o kolik a kolikrát.", "m3-pribehy": "Vyřeším slovní úlohu.", "m3-jednotky": "Převádím jednotky.", "m3-tabulky": "Najdu to v tabulce.", "m3-vse": "Počítám všechno.", "p3-rady": "Zvládám všechny řady.", "p3-diktat": "Napíšu slova zpaměti.", "p3-vse": "Zvládám pravopis dohromady." };
  Object.keys(BASE).forEach(function (k) { CAN["p3-" + k] = BASE[k][7]; });
  var UI = { readingSub: "Příběhy a otázky proč", mathSub: "Násobilka, do 1\u00A0000", spellSub: "Vyjmenovaná slova, diktát", canDo: CAN };
  var ASK = { step: "Co právě berete v počítání?", times: "Které násobilky procvičovat?", spell: "Kam jste došli v pravopisu?", order: "V jakém pořadí berete vyjmenovaná slova?" };
  function btns(act, list, cur) { return list.map(function (s, i) { return '<button type="button" data-act="' + act + '" data-v="' + (i + 1) + '" aria-pressed="' + (cur === i + 1) + '"><b>' + esc(s[0]) + "</b><small>" + esc(s[1]) + "</small></button>"; }).join(""); }
  function timesBtns() { var ts = tables(); return TABLES.map(function (n) { return '<button type="button" data-act="g3-times" data-v="' + n + '" aria-pressed="' + (ts.indexOf(n) >= 0) + '" aria-label="Násobilka ' + n + '">· ' + n + "</button>"; }).join(""); }
  function orderBtns() { var g = cfg(); return [["b", "B, L, M, P, S, V, Z"], ["z", "Z, L, B, M, P, S, V"]].map(function (o) { return '<button type="button" data-act="g3-order" data-v="' + o[0] + '" aria-pressed="' + (g.order === o[0]) + '">' + o[1] + "</button>"; }).join(""); }
  function quick(mod, open) {
    if (mod === "read") return "";
    var g = cfg(), ts = tables(), SP = spells(), line = mod === "math" ? "Bereme: " + STEPS[g.step - 1][1] : "Došli jsme k: " + SP[g.spell - 1][1];
    return '<div class="mquick"><button type="button" class="mquick-btn" data-act="mqToggle" aria-expanded="' + open + '">' + esc(line) + " " + (open ? "▴" : "▾") + "</button>" +
      (!open ? "" : mod === "math" ? '<div class="g2-list" role="group" aria-label="' + ASK.step + '">' + btns("g3-step", STEPS.map(function (s) { return [s[1], s[0]]; }), g.step) + '</div><p class="g2-ask">' + ASK.times + '</p><div class="g2-times" role="group" aria-label="' + ASK.times + '">' + timesBtns() + "</div>"
        : '<div class="g2-list" role="group" aria-label="' + ASK.spell + '">' + btns("g3-spell", SP.map(function (s) { return [s[1], s[3]]; }), g.spell) + "</div>") + "</div>";
  }
  function stepName(s) { return s[1] + " · " + s[0]; }
  function settings() {
    var g = cfg();
    return '<div class="field"><span id="s-g2math-label">' + ASK.step + "</span>" + H.setSelect("g3-step", "s-g2math-label", STEPS.map(stepName), g.step) + '<small class="help">Podle Matýskovy matematiky 3. Máte jinou učebnici? Vyberte krok, který právě děláte.</small></div>' +
      '<div class="field"><span>' + ASK.times + '</span><div class="g2-times">' + timesBtns() + "</div></div>" +
      '<div class="field"><span id="s-g3order-label">' + ASK.order + '</span><div class="seg g3-order" role="group" aria-labelledby="s-g3order-label">' + orderBtns() + '</div><small class="help">Většina učebnic začíná od B, některé od\u00A0Z.</small></div>' +
      '<div class="field"><span id="s-g2spell-label">' + ASK.spell + "</span>" + H.setSelect("g3-spell", "s-g2spell-label", spells().map(function (s) { return s[1] + " (" + s[3] + ")"; }), g.spell) + '<small class="help">Měsíce jsou jen přibližné. Appka dá jen to, co jste už brali.</small></div>';
  }
  function welcome() {
    var g = cfg();
    return H.select("w-step", ASK.step, STEPS.map(stepName), g.step) + H.select("w-spell", ASK.spell, spells().map(function (s) { return s[1]; }), g.spell) + '<small class="help">Když nevíte, nechte to tak. Změnit to můžete přímo na trati. Berete vyjmenovaná slova od\u00A0Z? Pořadí přepnete v Nastavení.</small>';
  }
  function welcomed() { var g = cfg(), a = document.getElementById("w-step"), b = document.getElementById("w-spell"); if (a) g.step = +a.value; if (b) g.spell = +b.value; }
  function set(name, v) { // vráti [pole, hodnota] do štatistiky
    var g = cfg();
    if (name === "g3-step") g.step = +v;
    else if (name === "g3-spell") g.spell = +v;
    else if (name === "g3-times") { var i = g.times.indexOf(+v); if (i >= 0) g.times.splice(i, 1); else g.times.push(+v); v = tables().join(",") || "0"; }
    else if (name === "g3-order") { // „kam jste došli“ zostane pri tej istej stanici
      var cur = spells()[g.spell - 1][0]; g.order = v === "z" ? "z" : "b"; g.spell = spells().map(function (s) { return s[0]; }).indexOf(cur) + 1;
    } else return null;
    return [name, v];
  }
  return {
    UI: UI, quick: quick, settings: settings, welcome: welcome, welcomed: welcomed, set: set, cfg: cfg,
    sig: function () { var g = cfg(); return g.step + "/" + tables().join(".") + "/" + g.spell + g.order; },
    levels: function (mod) { return mod === "math" ? mathLevels() : mod === "spell" ? spellLevels() : readLevels(); }
  };
};
