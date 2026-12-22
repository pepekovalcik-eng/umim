/*
 * 2. ročník (rodič 21. 12. 2026): zatiaľ len skúšobná verzia /dev/. Súbor pridáva do stránky tools/web.py --dev;
 * bez neho sa appka správa presne ako doteraz (app.js: G2 je null).
 * Podklady: reports/Matematika a čeština druhák.md. Poradie: počítanie Matýsek 3. až 6. díl, pravopis Hanami.
 * Všetky vety, slová a príbehy sú vlastné, nie z učebníc.
 *
 * Položka: [kľúč, obrázok po odpovedi, { type, focus, q2 }]. Druhy q2.k:
 *   num   – číslo z číselníka (row = príklad, null je okienko; alebo text = slovná úloha)
 *   pick  – 2 až 4 veľké tlačidlá (príklad, slovo s medzerou pre/post, otázka, slovo vo vete)
 *   order – ťukanie v poradí (abeceda)
 *   paper – diktát na papier, kontroluje rodič ✓ a ✕
 *   text  – krátky text, otázka s kontrolou a otázka na povídání
 */
window.DRUHAK = function (A) {
  "use strict";
  var store = A.store, S = A.S, esc = A.esc, C = window.CONTENT.cs;

  // ---------- nastavenie zo školy ----------
  // Počítanie: „Bereme“ po krokoch Matýska; násobilky sa zapínajú po jednej, lebo tempo škôl sa veľmi líši.
  var STEPS = [
    ["Do 20 bez přechodu", "13 + 4, 17 − 5"], ["9+ a 11−", "9 + 5, 11 − 4"], ["8+ a 12−", "8 + 6, 12 − 5"], ["7+ a 13−", "7 + 5, 13 − 6"],
    ["6+, 5+ a 14−, 15−", "6 + 8, 15 − 7"], ["Celé do 20", "3 + 9, 17 − 8"], ["Celé desítky", "30 + 40"], ["Do 100 bez přechodu", "34 + 5, 34 + 20"],
    ["Do 100 s přechodem", "27 + 9, 35 − 7"], ["Dvě dvojciferná čísla", "43 + 28"]];
  var TABLES = [2, 3, 4, 5, 10, 6, 7, 8, 9];
  var OPEN_ALL = true; // DOČASNE (rodič 21. 12. 2026, na prezretie): raz odomkne všetko, pôvodné nastavenie je v g2.before
  function cfg() { var g = store.g2 || (store.g2 = {}); if (OPEN_ALL && !g.all) { g.before = { step: g.step || 1, times: g.times || [], spell: g.spell || 1 }; g.step = STEPS.length; g.times = TABLES.slice(); g.spell = SPELL.length; g.all = 1; } if (!(g.step >= 1 && g.step <= STEPS.length)) g.step = 1; if (!Array.isArray(g.times)) g.times = []; if (!(g.spell >= 1 && g.spell <= SPELL.length)) g.spell = 1; return g; }
  function tables() { var g = cfg(); return TABLES.filter(function (n) { return g.times.indexOf(n) >= 0; }); }

  function item(key, type, q2, focus, pic) { q2.type = type; return [key, pic || null, { temy: ["zaklad"], narocnost: focus ? 2 : 1, type: type, focus: focus !== false, q2: q2 }]; }
  function uniq(list) { var seen = {}; return list.filter(function (it) { return seen[it[0]] ? false : (seen[it[0]] = 1); }); }
  function forms(n, f) { return n === 1 ? f[0] : n >= 2 && n <= 4 ? f[1] : f[2]; }

  // ---------- počítanie ----------
  // Skoky po osi: najprv desiatky, potom k najbližšej desiatke a zvyšok (65 − 49: 25, 20, 16).
  function jumps(a, op, b) {
    var out = [a], cur = a, d = op === "+" ? 1 : -1, tens = b - b % 10, u = b % 10;
    if (tens) out.push(cur += d * tens);
    if (u) {
      var to = d > 0 ? Math.ceil(cur / 10) * 10 : Math.floor(cur / 10) * 10, need = Math.abs(to - cur);
      if (need && need < u) { out.push(cur = to); u -= need; }
      out.push(cur + d * u);
    }
    return out;
  }
  function pairsOf(s) { // dvojice [a, znamienko, b] daného kroku
    var out = [], a, b;
    function P(x, y) { out.push([x, "+", y]); } function M(x, y) { out.push([x, "−", y]); }
    if (s === 1) for (a = 10; a <= 19; a++) for (b = 1; b <= 9; b++) { if (a % 10 + b <= 10) { P(a, b); if (a > 10) P(b, a); } if (a > 10 && b <= a % 10) M(a, b); }
    var first = { 2: [9], 3: [8], 4: [7], 5: [6, 5], 6: [4, 3, 2] }[s] || [], top = { 2: [11], 3: [12], 4: [13], 5: [14, 15], 6: [16, 17, 18] }[s] || [];
    first.forEach(function (x) { for (b = 2; b <= 9; b++) if (x + b > 10) { P(x, b); if (b !== x) P(b, x); } });
    top.forEach(function (x) { for (b = 2; b <= 9; b++) if (b > x % 10 && x - b <= 9) M(x, b); });
    if (s === 7) for (a = 10; a <= 100; a += 10) for (b = 10; b <= 90; b += 10) { if (a + b <= 100) P(a, b); if (a - b >= 10) M(a, b); }
    if (s === 8) for (a = 21; a <= 98; a++) { if (a % 10) { for (b = 2; b <= 9; b++) { if (a % 10 + b < 10) P(a, b); if (b <= a % 10) M(a, b); } for (b = 10; b <= 70; b += 10) if ((a + b / 10) % 3 === 0) { if (a + b < 100) P(a, b); if (a - b > 10) M(a, b); } } }
    if (s === 9) for (a = 21; a <= 98; a++) for (b = 3; b <= 9; b++) { if (a % 10 + b >= 10 && a + b <= 100) P(a, b); if (b > a % 10) M(a, b); }
    if (s === 10) for (a = 21; a <= 98; a++) for (b = 12; b <= 78; b++) if (b % 10 && a % 10 && (a * 3 + b) % 7 === 0) { if (a + b < 100) P(a, b); if (a - b > 1) M(a, b); }
    return out;
  }
  function pool(s, op) { // focus = práve preberaný krok, ostatné sú z predchádzajúcich krokov
    var out = [], seen = {}, from = s === 7 ? 2 : Math.max(1, s - 1);
    for (var k = s; k >= from; k--) pairsOf(k).forEach(function (p) { if ((!op || p[1] === op) && !seen[p.join("")] && (seen[p.join("")] = 1)) out.push({ a: p[0], s: p[1], b: p[2], c: p[1] === "+" ? p[0] + p[2] : p[0] - p[2], f: k === s }); });
    return out;
  }
  function calc(a, s, b, f) { var c = s === "+" ? a + b : a - b; return item(a + s + b, s === "+" ? "plus" : "minus", { k: "num", row: [a, s, b, "=", null], ans: c, a: a, s: s, b: b, line: jumps(a, s, b) }, f); }
  function mk(op) { return function (s) { return pool(s, op).map(function (p) { return calc(p.a, p.s, p.b, p.f); }); }; }
  function mkMissing(s) {
    var out = [];
    pool(s).forEach(function (p) {
      if (p.s === "+") out.push(item(p.a + "+?=" + p.c, "chybi+", { k: "num", row: [p.a, "+", null, "=", p.c], ans: p.b, line: jumps(p.a, "+", p.b), why: p.a + " + " + p.b + " = " + p.c }, p.f));
      else {
        out.push(item(p.a + "-?=" + p.c, "chybi-", { k: "num", row: [p.a, "−", null, "=", p.c], ans: p.b, line: jumps(p.a, "−", p.b), why: p.a + " − " + p.b + " = " + p.c }, p.f));
        if (s >= 2) out.push(item("?-" + p.b + "=" + p.c, "zacatek", { k: "num", row: [null, "−", p.b, "=", p.c], ans: p.a, trap: p.c - p.b, line: jumps(p.c, "+", p.b), why: p.a + " − " + p.b + " = " + p.c }, p.f));
      }
    });
    return out;
  }
  // „=“ neznamená „napíš výsledok“: najväčšia nájdená slabina českých druhákov (10 + 5 = ▢ + 3 zvládlo 24,5 %).
  function mkBalance(s) {
    if (s < 2) return [];
    var out = [];
    pool(s, "+").forEach(function (p) {
      out.push(item(p.c + "=?+" + p.b, "vaha1", { k: "num", row: [p.c, "=", null, "+", p.b], ans: p.a, side: p.c, why: p.c + " = " + p.a + " + " + p.b }, p.f));
      [1, 2, 3, 10].forEach(function (d) {
        if (s < 7 ? d === 10 : s === 7 ? d !== 10 : false) return;
        if (p.b - d < 1 || (p.a + p.b + d) % 3) return;
        out.push(item(p.a + "+" + p.b + "=?+" + (p.b - d), "vaha2", { k: "num", row: [p.a, "+", p.b, "=", null, "+", p.b - d], ans: p.a + d, trap: p.c, side: p.c, why: p.a + " + " + p.b + " je " + p.c + " a " + (p.a + d) + " + " + (p.b - d) + " je taky " + p.c }, p.f));
      });
    });
    return out;
  }
  function mkThree(s) {
    var out = [];
    pool(s).forEach(function (p) {
      var j = jumps(p.a, p.s, p.b);
      if (j.length === 3) { var x = Math.abs(j[1] - j[0]), y = Math.abs(j[2] - j[1]); out.push(item([p.a, p.s, x, p.s, y].join(""), "tri", { k: "num", row: [p.a, p.s, x, p.s, y, "=", null], ans: p.c, line: j }, p.f)); }
      else if (s === 1 && p.s === "+" && p.b >= 2 && p.a >= 10) { var h = Math.floor(p.b / 2); out.push(item(p.a + "+" + h + "+" + (p.b - h), "tri", { k: "num", row: [p.a, "+", h, "+", p.b - h, "=", null], ans: p.c, line: [p.a, p.a + h, p.c] }, p.f)); }
      else if (s === 8 && p.f && p.s === "+" && p.b >= 10 && p.a % 10 < 9) { var u = 1 + p.b / 10 % (9 - p.a % 10); if (p.a % 10 + u < 10) out.push(item(p.a + "+" + p.b + "+" + u, "tri", { k: "num", row: [p.a, "+", p.b, "+", u, "=", null], ans: p.c + u, line: [p.a, p.c, p.c + u] }, true)); }
      else if (s === 7 && p.s === "+" && p.c < 100) out.push(item(p.a + "+" + p.b + "+" + (p.a / 10), "tri", { k: "num", row: [p.a, "+", p.b, "+", p.a / 10, "=", null], ans: p.c + p.a / 10, line: [p.a, p.c, p.c + p.a / 10] }, p.f));
    });
    return out;
  }
  function mkCompare(s) {
    var out = [];
    function sg(x, y) { return x > y ? ">" : x < y ? "<" : "="; }
    if (s >= 7) for (var a = 12; a <= 98; a++) { var r = a % 10 * 10 + Math.floor(a / 10); if (r > 9 && r !== a) out.push(item(a + "?" + r, "cisla", { k: "pick", row: [a, null, r], opts: ["<", "=", ">"], ans: sg(a, r), why: a + " má " + Math.floor(a / 10) + " " + forms(Math.floor(a / 10), ["desítku", "desítky", "desítek"]) + ", " + r + " má " + Math.floor(r / 10) + "." }, true)); }
    pool(s).forEach(function (p, i) {
      if (s >= 7 && i % 5) return;
      var x = p.c + [-1, 0, 1][(p.a + p.b) % 3];
      if (x >= 0) out.push(item(p.a + p.s + p.b + "?" + x, "priklad", { k: "pick", row: [p.a, p.s, p.b, null, x], opts: ["<", "=", ">"], ans: sg(p.c, x), why: p.a + " " + p.s + " " + p.b + " je " + p.c + "." }, p.f && s < 7));
    });
    return out;
  }
  function mkTens(s) {
    if (s < 7) return [];
    var out = [];
    for (var a = 21; a <= 99; a++) {
      var d = Math.floor(a / 10), u = a % 10; if (!u) continue;
      out.push(item("d" + a, "slozit", { k: "num", text: d + " " + forms(d, ["desítka", "desítky", "desítek"]) + " a " + u + " " + forms(u, ["jednotka", "jednotky", "jednotek"]) + ". Které je to číslo?", ans: a, trap: u * 10 + d, why: d * 10 + " + " + u + " = " + a }));
      if (a % 2) out.push(item("r" + a, "rozlozit", { k: "num", row: [a, "=", null, "+", u], ans: d * 10, trap: d, why: a + " = " + d * 10 + " + " + u }));
      else out.push(item("j" + a, "rozlozit", { k: "num", row: [a, "=", d * 10, "+", null], ans: u, why: a + " = " + d * 10 + " + " + u }));
    }
    return out;
  }
  // Slovné úlohy: pribudlo, ubudlo, neznámy začiatok, porovnanie. Žiadne kľúčové slová (víc nie je vždy plus).
  function mkStories(s) {
    var out = [], CAR = ["auto", "auta", "aut"], MAN = ["člověk", "lidé", "lidí"], BALL = ["míč", "míče", "míčů"], CARD = ["kartička", "kartičky", "kartiček"], CARDA = ["kartičku", "kartičky", "kartiček"], PACK = ["balík", "balíky", "balíků"];
    function n(x, f) { return x + " " + forms(x, f); }
    function add(p, i, text, ans, why) { out.push(item("s" + i + "/" + p.a + p.s + p.b, "pribeh" + i, { k: "num", text: text, ans: ans, why: why }, p.f)); }
    pool(s).forEach(function (p) {
      var a = p.a, b = p.b, c = p.c, k = (a * 7 + b * 3) % 6;
      if (b < 2 || a < 2 || c < 2) return;
      if (p.s === "+") {
        if (k === 0) add(p, 1, "Na parkovišti stojí " + n(a, CAR) + ". " + forms(b, ["Přijede", "Přijedou", "Přijede"]) + " ještě " + n(b, CAR) + ". Kolik aut tam bude stát?", c, a + " + " + b + " = " + c);
        if (k === 1) add(p, 2, "Z autobusu " + (b < 5 ? "vystoupili " : "vystoupilo ") + n(b, MAN) + ". " + (a < 5 ? "Zůstali v něm " + a : "Zůstalo jich v něm " + a) + ". Kolik lidí jelo na začátku?", c, "Na začátku jich bylo víc: " + a + " + " + b + " = " + c);
        if (k === 2) add(p, 3, "Tom má " + n(a, CARDA) + ". Ema jich má o " + b + " víc. Kolik kartiček má Ema?", c, a + " + " + b + " = " + c);
        if (k === 3) add(p, 4, "Tom má " + n(a, CARDA) + ". To je o " + b + " méně, než má Ema. Kolik kartiček má Ema?", c, "Ema jich má víc: " + a + " + " + b + " = " + c);
        if (k === 4) add(p, 5, "Ve skladu " + (a < 5 ? "jsou " : "je ") + n(a, PACK) + ". Kurýr přiveze další a pak je jich " + c + ". Kolik balíků přivezl?", b, a + " + " + b + " = " + c);
      } else {
        if (k === 0) add(p, 6, "V autobuse " + forms(a, ["jede", "jedou", "jede"]) + " " + n(a, MAN) + ". Na zastávce " + b + " z nich vystoupí. Kolik lidí jede dál?", c, a + " − " + b + " = " + c);
        if (k === 1) add(p, 7, "V tělocvičně " + (a < 5 ? "jsou " : "je ") + n(a, BALL) + ". Děti si " + b + " z nich půjčí. Kolik míčů zůstane?", c, a + " − " + b + " = " + c);
        if (k === 2) add(p, 8, "Ema má " + n(a, CARDA) + ", Tom " + b + ". O kolik kartiček má Ema víc než Tom?", c, a + " − " + b + " = " + c);
        if (k === 3) add(p, 9, "Ema má " + n(a, CARDA) + ". To je o " + b + " víc, než má Tom. Kolik kartiček má Tom?", c, "Tom jich má méně: " + a + " − " + b + " = " + c);
        if (k === 4) add(p, 10, "Na parkovišti " + forms(a, ["stálo", "stála", "stálo"]) + " " + n(a, CAR) + ". Některá odjela a " + (c < 5 ? "zůstala " : "zůstalo jich ") + c + ". Kolik aut odjelo?", b, a + " − " + b + " = " + c);
      }
    });
    return out;
  }
  function times(n) { // jedna násobilka: rady vecí, potom spoje
    var out = [];
    for (var b = 0; b <= 10; b++) {
      out.push(item(b + "*" + n, "krat", { k: "num", row: [b, "·", n, "=", null], ans: b * n, add: b + n, rows: b && [b, n], why: b + " · " + n + " = " + b * n }, b >= 2 && b < 10));
      if (b !== n) out.push(item(n + "*" + b, "krat", { k: "num", row: [n, "·", b, "=", null], ans: b * n, add: b + n, rows: b && [n, b], why: n + " · " + b + " = " + b * n }, b >= 2 && b < 10));
      if (b >= 2 && b <= 5 && n <= 6) out.push(item("r" + b + "*" + n, "rady", { k: "num", rows: [b, n], show: true, ask: "Kolik jich je dohromady?", ans: b * n, add: b + n, why: b + " · " + n + " = " + b * n }));
    }
    return out;
  }
  function divide(list) {
    var out = [];
    list.forEach(function (n) {
      for (var b = 1; b <= 10; b++) {
        out.push(item(b * n + ":" + n, "deleni", { k: "num", row: [b * n, ":", n, "=", null], ans: b, rows: [b, n], why: b + " · " + n + " = " + b * n + ", proto " + b * n + " : " + n + " = " + b }, b >= 2));
        if (b >= 2 && n <= 6) out.push(item("k" + b * n + ":" + n, "rozdelit", { k: "num", text: "Rozdělíme " + b * n + " " + forms(b * n, ["bonbon", "bonbony", "bonbonů"]) + " spravedlivě mezi " + n + " " + forms(n, ["dítě", "děti", "dětí"]) + ". Kolik dostane každé?", ans: b, why: b * n + " : " + n + " = " + b }));
      }
    });
    return out;
  }
  function sampleOf(list) { var a = list.filter(function (it) { return it[2].q2.row; }), r = a[a.length >> 1]; return r ? r[2].q2.row.map(function (v) { return v === null ? "?" : v; }).join(" ") : ""; }
  function mathLevels() {
    var g = cfg(), s = g.step, ts = tables(), key = ts.join("."), st = STEPS[s - 1][1].split(", ");
    function lv(base, make, title, sample, tip, o) {
      var l = { id: "d-" + base + "-" + s, base: "d-" + base, n: 20, make: make, kind: "math", title: title, sample: sample, hint: "Spočítej.", tip: tip, ride: 10 };
      for (var k in o) l[k] = o[k]; return l;
    }
    var by = function (f) { return function () { return f(s); }; };
    var out = [
      lv("plus", by(mk("+")), "Sčítání", st[0] + " = ?", "Přes desítku pomáhá skok: 9 + 5 je nejdřív 9 + 1 a pak + 4."),
      lv("minus", by(mk("−")), "Odčítání", (st[1] && st[1].indexOf("−") > 0 ? st[1] : { 7: "80 − 50", 8: "47 − 20", 10: "65 − 49" }[s]) + " = ?", "Odčítejte skokem: nejdřív k desítce, pak zbytek. U velkých čísel nejdřív celé desítky.")];
    if (s >= 7) out.push(lv("desitky", by(mkTens), "Desítky a jednotky", "43 = 40 + ?", "Čtyřicet tři je 40 a 3. Číslo říkejte „čtyřicet tři“, ne „třiačtyřicet“: děti pak číslice méně prohazují."));
    out.push(lv("vic", by(mkCompare), "Porovnávání", s >= 7 ? "34 < 43" : "9 + 4 > 12", "Zobáček se otvírá k většímu číslu. Nejdřív spočítat příklad, pak porovnat."),
      lv("chybi", by(mkMissing), "Doplňovačka", sampleOf(mkMissing(s)), "Zeptejte se: Co víme a co hledáme? Když chybí začátek, pomůže příběh: něco bylo, něco ubylo, něco zůstalo."),
      lv("tri", by(mkThree), "Tři čísla", sampleOf(mkThree(s)), "Tři čísla ukazují skok přes desítku: 9 + 1 je 10 a ještě 4."));
    if (s >= 2) out.push(lv("vaha", by(mkBalance), "Rovnováha", sampleOf(mkBalance(s)), "Znaménko = znamená „na obou stranách je stejně“, ne „napiš výsledek“. Pro druháky je to jedna z nejtěžších věcí."));
    out.push(lv("pribehy", by(mkStories), "Příběhy", "přijelo, odjelo, zůstalo", "Přečtěte příběh spolu a zeptejte se: Co se stalo? Slovo „víc“ neznamená vždycky plus.", { hint: "Co se stalo?" }));
    ts.forEach(function (n) {
      out.push(lv("krat", function () { return times(n); }, "Násobilka " + n, "3 · " + n + " = ?", "3 · " + n + " jsou 3 řady po " + n + ". Nejdřív řady, potom zpaměti. 3 · " + n + " a " + n + " · 3 je stejně.", { id: "d-krat" + n }));
    });
    if (ts.length) out.push(lv("deleni", function () { return divide(ts); }, "Dělení", ts[0] * 4 + " : " + ts[0] + " = ?", "Dělení je rozdávání na stejné hromádky. Pomáhá otázka: kolikrát něco je tohle číslo?", { id: "d-deleni", key: key }));
    else out.push(lv("krat", function () { return []; }, "Násobilka a dělení", "3 · 2, 12 : 3", "", { id: "d-krat0" }));
    if (ts.length > 1) out.push(lv("nasobilky", function () { return uniq([].concat.apply([], ts.map(times))).filter(function (it) { return it[2].type === "krat"; }).concat(divide(ts).filter(function (it) { return it[2].type === "deleni"; })); },
      "Násobilky dohromady", "4 · 3, 10 : 2", "Míchá jen násobilky, které jste zapnuli.", { id: "d-nasobilky", key: key }));
    out.push(lv("vse", function () {
      var all = [].concat(mk("+")(s), mk("−")(s), mkTens(s), mkCompare(s), mkMissing(s), mkThree(s), mkBalance(s), mkStories(s));
      ts.forEach(function (n) { all = all.concat(times(n)); }); if (ts.length) all = all.concat(divide(ts));
      return uniq(all);
    }, "Všechno dohromady", st.join(", "), "Míchá všechno, co jste už brali.", { key: key }));
    return out;
  }

  // ---------- pravopis ----------
  // Poradie podľa Hanami (Český jazyk a komunikace pro 2. ročník). Pýta sa len na to, čo sa v danej stanici učí;
  // nikdy na i/y po obojetných (3. ročník) ani v cudzích slovách. Chybný celý tvar sa neukazuje, len medzera.
  function fill(list, type, opts, why) { // "tr[á]va 🌿" alebo "le[d] 🧊 ledy"
    return list.map(function (row) {
      var m = /^(.*?)\[(.+?)\](\S*(?: [^\s\p{Extended_Pictographic}]+)*?)(?: (\p{Extended_Pictographic}\S*))?(?: \| (.+))?$/u.exec(row);
      var full = m[1] + m[2] + m[3];
      return item(type + ":" + full, type, { k: "pick", pre: m[1], post: m[3], cue: m[4] || "", opts: opts(m[2], full), ans: m[2], full: full, why: why(m[2], full, m[5]) }, true);
    });
  }
  function yi(x) { return "íý".indexOf(x) >= 0 ? ["í", "ý"] : ["i", "y"]; }
  function pick(type, rows) { // [kľúč položky, správne, možnosti, prečo, pokyn, obsah]
    return rows.map(function (r) { return item(type + ":" + r[0] + r[1], type, { k: "pick", ask: r[4], main: r[5], opts: r[2], ans: r[1], why: r[3] || "", shuffle: true }, true); });
  }
  var ABC = "auto balón cibule dům eskymák fotbal garáž had indián jablko kolo les motor noha okno pes rak sova traktor ulice vlak zebra".split(" ");
  function abeceda() {
    var out = [], L1 = "abcdefghijklmnoprstuvyz".split("");
    for (var i = 0; i < 18; i++) {
      var a = i, b = i + 1 + i % 3, c = b + 1 + i % 2;
      if (c < L1.length) { var l = [L1[a], L1[b], L1[c]]; out.push(item("abc:" + l.join(""), "pismena", { k: "order", ans: l, ask: "Ťukej písmena podle abecedy." })); }
    }
    for (i = 0; i < 24; i++) {
      var idx = [i % ABC.length, (i * 5 + 7) % ABC.length, (i * 3 + 13) % ABC.length].filter(function (x, k, z) { return z.indexOf(x) === k; }).sort(function (x, y) { return x - y; });
      if (idx.length === 3) { var w = idx.map(function (x) { return ABC[x]; }); out.push(item("abc:" + w.join("-"), "slova", { k: "order", ans: w, ask: "Ťukej slova podle abecedy." })); }
    }
    return uniq(out);
  }
  var OPP = [["velký", "malý", "silný", "modrý"], ["den", "noc", "ráno", "týden"], ["nahoře", "dole", "venku", "vedle"], ["rychlý", "pomalý", "nový", "veselý"], ["teplo", "zima", "slunce", "léto"], ["začátek", "konec", "střed", "cesta"], ["plný", "prázdný", "těžký", "kulatý"], ["mokrý", "suchý", "studený", "čistý"], ["tichý", "hlasitý", "hodný", "malý"], ["dlouhý", "krátký", "úzký", "rovný"], ["veselý", "smutný", "hodný", "unavený"], ["přijet", "odjet", "zastavit", "zatroubit"]],
    SYN = [["kluk", "chlapec", "dědeček", "soused"], ["auto", "vůz", "vlak", "garáž"], ["hezký", "pěkný", "velký", "rychlý"], ["dívka", "holka", "teta", "babička"], ["běžet", "utíkat", "sedět", "ležet"], ["mluvit", "povídat", "spát", "psát"], ["maminka", "máma", "sestra", "teta"], ["chytrý", "bystrý", "vysoký", "tichý"]],
    SUP = [["jablko, hruška, švestka", "ovoce", "zelenina", "stromy"], ["pes, kočka, kráva", "zvířata", "ptáci", "hračky"], ["mrkev, okurka, zelí", "zelenina", "ovoce", "pečivo"], ["auto, vlak, tramvaj", "dopravní prostředky", "nářadí", "budovy"], ["kladivo, pila, kleště", "nářadí", "nádobí", "hračky"], ["červená, modrá, zelená", "barvy", "tvary", "čísla"], ["sova, vrána, kos", "ptáci", "ryby", "hmyz"], ["židle, stůl, skříň", "nábytek", "nádobí", "oblečení"], ["tričko, svetr, kalhoty", "oblečení", "nábytek", "obuv"], ["leden, únor, březen", "měsíce", "dny", "hodiny"]];
  function vyznam() {
    return pick("opak", OPP.map(function (r) { return ["Co je opak slova „" + r[0] + "“?", r[1], r.slice(1), r[0] + " × " + r[1], "Co je opak?", r[0]]; }))
      .concat(pick("stejne", SYN.map(function (r) { return ["Které slovo znamená totéž co „" + r[0] + "“?", r[1], r.slice(1), r[0] + " = " + r[1], "Které slovo znamená totéž?", r[0]]; })))
      .concat(pick("skupina", SUP.map(function (r) { return ["Jak se jim říká dohromady? " + r[0], r[1], r.slice(1), r[0] + ": " + r[1], "Jak se jim říká dohromady?", r[0]]; })));
  }
  var LEN = { a: "á", e: "é", i: "í", o: "ó", u: "ú" }, SHORTOF = { "á": "a", "é": "e", "í": "i", "ó": "o" };
  var DELKA = "tr[á]va 🌿,k[á]va ☕,v[á]za 🏺,ž[á]ba 🐸,kr[á]va 🐄,m[á]k 🌺,k[á]men 🪨,sl[á]ma 🌾,br[á]na ⛩️,h[a]d 🐍,l[a]mpa 💡,m[a]pa 🗺️,t[a]ška 👜,r[a]keta 🚀,b[a]nán 🍌,p[e]s 🐕,l[e]s 🌲,m[e]d 🍯,ř[e]ka 🏞️,ml[é]ko 🥛,l[é]to ☀️,chl[é]b 🍞,c[í]l 🏁,j[í]dlo 🍲,č[í]slo 🔢,kl[í]č 🔑,l[i]ška 🦊,l[i]st 🍃,ž[i]rafa 🦒,s[í]ť 🥅".split(",");
  var UU = "[ú]kol ✏️,[ú]l 🐝,[ú]terý,[ú]nor,[ú]směv 😊,[ú]klid 🧹,[ú]zký,[ú]čet 🧾,[ú]dolí 🏞️,[ú]raz 🩹,[ú]roda 🌾,[ú]spěch 🏆,[ú]sta 👄,[ú]navný,d[ů]m 🏠,st[ů]l,k[ů]ň 🐴,s[ů]l 🧂,n[ů]ž 🔪,r[ů]že 🌹,k[ů]že,p[ů]l,d[ů]l ⛏️,v[ů]z 🚚,m[ů]j,tv[ů]j,h[ů]l 🦯,dom[ů],dol[ů] ⬇️,k[ů]ra 🌳,m[ů]ra 🦋,h[ů]lka 🪄,v[ů]ně 🌸".split(",");
  var TVRDE = "r[y]ba 🐟,k[y]tka 🌼,k[y]selý 🍋,r[ý]že 🍚,t[y]gr 🐅,t[ý]den 📅,t[y]č,ch[y]ba ❌,ch[y]trý 🧠,poh[y]b 🏃,hor[y] ⛰️,hrad[y] 🏰,nohy[] ,kor[y]to,r[y]bník 🎣,br[ý]le 👓,k[ý]bl 🪣,d[ý]ně 🎃,d[ý]chat,jahod[y] 🍓,bot[y] 🥾,not[y] 🎵,h[ý]bat,r[y]chlý 🏎️,nov[ý]".split(",").filter(function (x) { return x.indexOf("[]") < 0 && x !== "nov[ý]"; });
  var MEKKE = "ž[i]dle 🪑,ž[i]vot,š[i]ška 🌲,š[i]roký,č[í]slo 🔢,č[i]stý 🧼,ř[i]dič 🚚,ř[í]zek,ř[í]jen 📅,c[i]bule 🧅,c[i]hla 🧱,c[í]l 🏁,j[i]h 🧭,j[í]dlo 🍲,j[i]skra ✨,oč[i] 👀,nož[í]k,koš[í]k 🧺,š[í]p 🏹,ž[í]zeň 🥤,uš[i] 👂,ježc[i] 🦔,kluc[i] 👦,klíč[í],č[í]st 📖,ř[í]kat 💬".split(",").filter(function (x) { return x !== "klíč[í]"; });
  var DITINI = "d[i]vadlo 🎭,d[i]voký,hod[i]ny 🕐,rod[i]na 👪,d[í]tě 🧒,d[í]ra 🕳️,sed[í] 🪑,t[i]cho 🤫,t[i]síc,let[í] ✈️,n[i]t 🧵,n[i]c,kn[i]ha 📖,sn[í]h ❄️,pen[í]ze 💰,d[ý]ně 🎃,d[ý]m 💨,jahod[y] 🍓,hrad[y] 🏰,hod[y],t[y]gr 🐅,t[ý]den 📅,bot[y] 🥾,not[y] 🎵,t[y]kev,nov[i]ny 📰,stan[y] ⛺,n[y]ní,kos[t]i".split(",").filter(function (x) { return x !== "kos[t]i" && x !== "nov[i]ny 📰" && x !== "hod[y]"; });
  var VELKA = "město [P]raha,město [B]rno,řeka [V]ltava,řeka [L]abe,kamarád [P]etr,sestra [J]ana,bratr [T]omáš,teta [E]va,pes [P]unťa 🐶,kočka [M]icka 🐱,město [O]strava,strýc [K]arel,velké [m]ěsto 🏙️,dlouhá [ř]eka,náš [p]es 🐶,malá [k]očka 🐱,nová [š]kola 🏫,hodná [t]eta,starý [h]rad 🏰,červené [a]uto 🚗,můj [b]ratr,vysoký [d]ům 🏢".split(",");
  var EEE = "d[ě]ti 🧒,d[ě]da 👴,t[ě]lo 🧍,t[ě]sto 🥣,n[ě]co,kon[ě] 🐴,ned[ě]le 📅,pond[ě]lí 📅,d[ě]lo,d[e]n ☀️,d[e]set 🔟,t[e]ta 👩,n[e]be 🌤️,t[e]nis 🎾,n[e]mocnice 🏥".split(","),
    BPV = "b[ě]h 🏃,ob[ě]d 🍲,b[ě]žec 🏃,p[ě]t ✋,p[ě]na 🧼,op[ě]t,p[ě]kný,v[ě]ta 💬,v[ě]ž 🗼,kv[ě]t 🌸,sv[ě]t 🌍,hv[ě]zda ⭐,medv[ě]d 🐻".split(","),
    MNE = "m[ě]sto 🏙️,m[ě]síc 🌙,nám[ě]stí ⛲,pam[ě]ť 🧠,m[ě]kký 🧸,m[ě]řit 📏".split(",");
  var PAR = "du[b] 🌳 | duby,zu[b] 🦷 | zuby,chlé[b] 🍞 | chleba,holu[b] 🕊️ | holubi,stro[p] | stropy,sno[p] 🌾 | snopy,le[d] 🧊 | ledy,ha[d] 🐍 | hadi,hra[d] 🏰 | hrady,me[d] 🍯 | medu,kabá[t] 🧥 | kabáty,mos[t] 🌉 | mosty,le[t] ✈️ | lety,sní[h] ❄️ | sněhu,plu[h] 🚜 | pluhy,hrá[ch] 🫛 | hrachu,oře[ch] 🌰 | ořechy,pra[ch] | prachu,mrá[z] 🥶 | mrazy,vů[z] 🚚 | vozy,obra[z] 🖼️ | obrazy,le[s] 🌲 | lesy,no[s] 👃 | nosy,hla[s] 🗣️ | hlasy,nů[ž] 🔪 | nože,gará[ž] 🅿️ | garáže,my[š] 🐭 | myši,ko[š] 🧺 | koše,le[v] 🦁 | lvi,rukáv[] | x,ostro[v] 🏝️ | ostrovy,kre[v] 🩸 | krve,lo[ď] 🚢 | lodě,ze[ď] 🧱 | zdi,sí[ť] 🥅 | sítě,labu[ť] 🦢 | labutě".split(",").filter(function (x) { return x.indexOf("[]") < 0; });
  var PAIR = { b: "p", p: "b", d: "t", t: "d", h: "ch", ch: "h", z: "s", s: "z", "ž": "š", "š": "ž", v: "f", "ď": "ť", "ť": "ď" }, PAIRO = ["b", "p", "d", "t", "h", "ch", "z", "s", "ž", "š", "v", "f", "ď", "ť"];
  function parove() {
    return PAR.map(function (r) { return r.replace(/ \| /, " | "); }).reduce(function (o, r) {
      return o.concat(fill([r], "par", function (x) { return [x, PAIR[x]].sort(function (p, q) { return PAIRO.indexOf(p) - PAIRO.indexOf(q); }); }, function (x, full, rel) { return full + " – " + rel; }));
    }, []);
  }
  function vety() {
    var r = [["Venku svítí sluníčko", "."], ["Tramvaj jede do depa", "."], ["Babička peče koláč", "."], ["Dnes je pondělí", "."], ["Náš pes rád plave", "."], ["Zítra pojedeme na výlet", "."], ["Kde máš batoh", "?"], ["Kolik je hodin", "?"], ["Proč pláčeš", "?"], ["Kdo řídí ten autobus", "?"], ["Kam jede vlak", "?"], ["Máš rád zmrzlinu", "?"], ["Pozor, jede auto", "!"], ["Rychle zavři dveře", "!"], ["Počkej na mě", "!"], ["Stůj, je tam červená", "!"], ["Kéž by už byly prázdniny", "!"], ["Ať zítra nasněží", "!"]];
    var W = { ".": "Věta něco oznamuje.", "?": "Věta se na něco ptá.", "!": "Věta rozkazuje, varuje nebo si něco přeje." };
    return r.map(function (x) { return item("vety:" + x[0], x[1], { k: "pick", text: x[0], tail: true, opts: [".", "?", "!"], ans: x[1], why: W[x[1]] }, true); });
  }
  function najdi(type, ask, rows, why) { // presne jedno slovo hľadaného druhu, označené hviezdičkou
    return rows.map(function (r) {
      var ws = r.split(" "), a = ws.filter(function (w) { return w[0] === "*"; })[0].slice(1).replace(/[.,]/g, "");
      return item(type + ":" + r, type, { k: "pick", inline: true, ask: ask, opts: ws.map(function (w) { return w.replace(/[*.,]/g, ""); }), ans: a, end: ".", why: why.replace("{x}", a.toLowerCase()) }, true);
    });
  }
  var PODST = ["Malý *pes štěká.", "Nové *auto rychle jede.", "Venku svítí *sluníčko.", "Naše *babička zpívá.", "Dlouhý *vlak zastavil.", "*Kočka spokojeně přede.", "Starý *strom spadl.", "Zelený *traktor hlasitě troubí.", "Rád čtu *knihu.", "Hladový *medvěd běží.", "Dnes pečeme *koláč.", "Veselé *děti zpívají."],
    SLOVESA = ["Malý pes *štěká.", "Tramvaj *jede do města.", "Babička *peče koláč.", "Venku *svítí slunce.", "Petr rychle *běží domů.", "Ptáci večer *zpívají.", "Teta *čte dlouhou knihu.", "Kočka *spí na okně.", "Děti *staví velký hrad.", "Řidič *otevírá dveře.", "Táta *myje auto.", "Letadlo *letí vysoko."];
  function spojky() {
    var o = ["a", "ale", "protože"], W = { a: "„a“ jen přidává další věc.", ale: "„ale“ říká, že něco je jinak, než čekáme.", "protože": "„protože“ říká důvod." };
    return [["Mám rád jablka _ hrušky.", "a"], ["Koupili jsme chleba _ máslo.", "a"], ["Prší _ fouká vítr.", "a"], ["Petr _ Jana jedou vlakem.", "a"], ["Pes štěká _ vrtí ocasem.", "a"], ["Je malý, _ má velkou sílu.", "ale"], ["Auto je staré, _ pořád jezdí.", "ale"], ["Spěchali jsme, _ vlak nám ujel.", "ale"], ["Hledal klíče, _ nenašel je.", "ale"], ["Jdu spát, _ jsem unavený.", "protože"], ["Beru si deštník, _ prší.", "protože"], ["Autobus stojí, _ je červená.", "protože"], ["Raduje se, _ dostala dárek.", "protože"], ["Mám žízeň, _ je velké horko.", "protože"]]
      .map(function (x) { var p = x[0].split("_"); return item("spoj:" + x[0], x[1], { k: "pick", pre: p[0], post: p[1], long: true, opts: o, ans: x[1], full: x[0].replace("_", x[1]), why: W[x[1]] }, true); });
  }
  var SPELL = [
    ["abeceda", "Abeceda", "auto, dům, les", "září", "Říkejte si abecedu od písmena, u kterého jste. CH je hned za H.", abeceda],
    ["vyznam", "Význam slov", "velký × malý", "říjen", "Vymyslete ještě jedno slovo se stejným nebo opačným významem.", vyznam],
    ["delka", "Krátká a dlouhá", "tr_va: a, nebo á?", "listopad", "Řekněte slovo nahlas a vytleskejte ho: dlouhou hlásku protáhněte.", function () { return fill(DELKA, "delka", function (x) { return LEN[x] ? [x, LEN[x]] : [SHORTOF[x], x]; }, function (x) { return LEN[x] ? "Slyšíme krátké " + x + "." : "Slyšíme dlouhé " + x + "."; }); }],
    ["uu", "Ú, nebo ů", "_kol, d_m", "prosinec", "Ú píšeme na začátku slova, ů uvnitř a na konci.", function () { return fill(UU, "uu", function () { return ["ú", "ů"]; }, function (x) { return x === "ú" ? "Na začátku slova píšeme ú." : "Uvnitř a na konci slova píšeme ů."; }); }],
    ["druhyvet", "Druhy vět", "Kde máš batoh _", "prosinec", "Přečtěte větu nahlas tak, jak končí. Na otázku se hlas zvedá.", vety],
    ["tvrde", "Tvrdé souhlásky", "r_ba, k_tka", "leden", "Tvrdé jsou h, ch, k, r, d, t, n. Píšeme po nich y.", function () { return fill(TVRDE, "tvrde", yi, function (x, full) { return "Po tvrdé souhlásce píšeme " + x + "."; }); }],
    ["podstatna", "Podstatná jména", "Malý PES štěká.", "leden", "Podstatné jméno je osoba, zvíře nebo věc. Zkuste před něj dát ten, ta nebo to.", function () { return najdi("podst", "Najdi podstatné jméno.", PODST, "Osoba, zvíře nebo věc: {x}."); }],
    ["mekke", "Měkké souhlásky", "ž_dle, c_hla", "únor", "Měkké jsou ž, š, č, ř, c, j, ď, ť, ň. Píšeme po nich i.", function () { return fill(MEKKE, "mekke", yi, function (x) { return "Po měkké souhlásce píšeme " + x + "."; }); }],
    ["slovesa", "Slovesa", "Malý pes ŠTĚKÁ.", "únor", "Sloveso říká, co kdo dělá. Zeptejte se: Co dělá?", function () { return najdi("sloveso", "Najdi sloveso.", SLOVESA, "Říká, co se děje: {x}."); }],
    ["ditini", "Di, nebo dy", "d_vadlo, d_ně", "březen", "Řekněte slovo nahlas: slyšíme měkké ď, ť, ň, nebo tvrdé d, t, n? Pomůže 🔊.", function () { return fill(DITINI, "ditini", yi, function (x) { return "ií".indexOf(x) >= 0 ? "Slyšíme měkce, píšeme " + x + "." : "Slyšíme tvrdě, píšeme " + x + "."; }); }],
    ["velka", "Velká písmena", "město _raha", "březen", "Jména lidí, zvířat, měst a řek píšeme s velkým písmenem.", function () { return fill(VELKA, "velka", function (x) { return [x.toLocaleUpperCase("cs"), x.toLocaleLowerCase("cs")]; }, function (x) { return x === x.toLocaleUpperCase("cs") ? "Je to jméno, píšeme velké písmeno." : "Není to jméno, píšeme malé písmeno."; }).map(function (it) { it[2].q2.raw = it[2].q2.long = true; return it; }); }],
    ["spojky", "Spojky", "Prší _ fouká.", "duben", "Přečtěte větu se všemi třemi spojkami. Která dává smysl?", spojky],
    ["ee", "Dě tě ně, bě pě vě mě", "d_ti, m_sto", "duben", "Řekněte slovo pomalu. Ve slově běh slyšíme bje, ale píšeme bě.", function () {
      return fill(EEE, "dete", function () { return ["e", "ě"]; }, function (x, full) { return x === "ě" ? "Slyšíme měkce, píšeme ě." : "Slyšíme tvrdě, píšeme e."; })
        .concat(fill(BPV, "bepeve", function () { return ["ě", "je"]; }, function (x, full) { return "Slyšíme „je“, ale píšeme ě."; }), fill(MNE, "me", function () { return ["ě", "ně"]; }, function () { return "Slyšíme „mně“, ale píšeme mě."; })); }],
    ["parove", "Dub, duby", "du_, le_, sní_", "květen", "Řekněte slovo tak, aby na konci přibyla samohláska: dub – duby. Hned slyšíte správné písmeno.", parove]
  ];
  var WRITE = ["delka", "uu", "tvrde", "mekke", "ditini", "ee", "parove"];
  var HINT = { delka: "Řekni slovo nahlas a poslouchej.", uu: "Kde ve slově je mezera?", druhyvet: "Přečti větu nahlas. Jak končí?", tvrde: "Podívej se na souhlásku před mezerou.", mekke: "Podívej se na souhlásku před mezerou.",
    podstatna: "Kdo nebo co to je?", slovesa: "Co se děje?", ditini: "Zní to měkce, nebo tvrdě?", velka: "Je to jméno?", spojky: "Zkus všechny tři. Která sedí?", ee: "Řekni slovo pomalu.", parove: "Řekni slovo jinak: dub, duby." };
  var CAN = { abeceda: "Umím abecedu.", vyznam: "Najdu opak i stejné slovo.", delka: "Slyším, co je krátké a co dlouhé.", uu: "Vím, kdy psát ú a kdy ů.", druhyvet: "Poznám, jak věta končí.", tvrde: "Vím, co se píše po tvrdých souhláskách.", podstatna: "Najdu podstatné jméno.", mekke: "Vím, co se píše po měkkých souhláskách.", slovesa: "Najdu sloveso.", ditini: "Rozeznám di a dy.", velka: "Vím, co se píše s velkým písmenem.", spojky: "Vyberu správnou spojku.", ee: "Umím dě, tě, ně, bě, pě, vě, mě.", parove: "Vím, jak poznat písmeno na konci." };
  function spellLevels() {
    var g = cfg(), out = SPELL.map(function (s, i) {
      return { id: "p-" + s[0], base: "p-" + s[0], n: 1, make: i < g.spell ? s[5] : function () { return []; }, key: i < g.spell ? "1" : "0", kind: "spell", title: s[1], sample: s[2], hint: HINT[s[0]] || "", tip: s[4], ride: 10, raw: true, keepCase: s[0] === "velka" };
    });
    function known(only) { return SPELL.filter(function (s, i) { return i < g.spell && (!only || WRITE.indexOf(s[0]) >= 0); }); }
    out.push({ id: "p-diktat", base: "p-diktat", n: 1, key: String(g.spell), kind: "spell", title: "Diktát na papír", sample: "slyším, píšu, zkontroluju", hint: "", ride: 8, solo: true, raw: true,
      tip: "Napsat celé slovo zpaměti je víc než doplnit písmeno. Dítě píše na papír, pak spolu porovnáte každé písmeno.",
      make: function () { return known(true).reduce(function (o, s) { return o.concat(s[5]().map(function (it) { var q = it[2].q2; return item("dikt:" + q.full, s[0], { k: "paper", word: q.full, cue: q.cue, why: q.why }, true); })); }, []); } });
    out.push({ id: "p-vse", base: "p-vse", n: 1, key: String(g.spell), kind: "spell", title: "Všechno dohromady", sample: "co jsme už brali", hint: "", ride: 10, raw: true, tip: "Míchá jen to, co jste už ve škole brali.",
      make: function () { return g.spell < 2 ? [] : known().reduce(function (o, s) { return o.concat(s[5]().map(function (it) { it[2].type = s[0]; return it; })); }, []); } });
    return out;
  }

  // ---------- čtení ----------
  var LOOK = { a: "oe", b: "dp", c: "oe", "č": "cř", d: "bp", "ď": "dť", e: "ca", "ě": "éc", f: "tj", g: "qy", h: "nk", i: "lj", j: "ig", k: "hx", l: "it", m: "nw", n: "mu", "ň": "nm", o: "ac", p: "bd", r: "nv", "ř": "rž", s: "zc", "š": "sž", t: "fl", "ť": "ďt", u: "nv", v: "uy", y: "vg", z: "sc", "ž": "zš", q: "gp", w: "vm", x: "zk" };
  function letters() {
    return Object.keys(LOOK).map(function (l) {
      return item("Aa:" + l, "pismena", { k: "pick", big: l.toLocaleUpperCase("cs"), ask: "Které malé písmeno k němu patří?", opts: [l].concat(LOOK[l].split("")), ans: l, raw: true, shuffle: true, why: l.toLocaleUpperCase("cs") + " je " + l }, "bdpďťňřěgqaeft".indexOf(l) >= 0);
    });
  }
  function dict(test, type) {
    return ((window.SLOVNIK || {}).cs || []).filter(test).map(function (w) { var m = {}; for (var k in w) m[k] = w[k]; m.type = w.temy[0]; m.focus = w.temy.some(function (x) { return store.themes.indexOf(x) >= 0; }); return [w.slovo, w.obrazek || null, m]; });
  }
  function lines(kind, list) { return list.map(function (x) { var p = x.split(" # "); return [p[0], p[1] || null, { temy: ["zaklad"], narocnost: 1, type: kind, focus: true }]; }); }
  var FRAZE = ["červené auto # 🚗", "rychlý vlak # 🚄", "zelená tráva # 🌿", "velký dům # 🏠", "studená voda # 💧", "hodný pes # 🐶", "čerstvý chléb # 🍞", "nová koloběžka # 🛴", "dlouhá cesta # 🛣️", "tichá noc # 🌙", "plný autobus # 🚌", "sladké jablko # 🍎", "ve staré garáži # 🚙", "na konci města # 🏙️", "pod vysokým stromem # 🌳", "u řeky Vltavy # 🌉", "s teplou čepicí # 🧢", "přes dřevěný most # 🌉", "za modrou skříní # 🚪", "z hlavního nádraží # 🚉", "v zimní bundě # 🧥", "do nemocnice # 🏥", "veselé štěně # 🐶", "tři malá koťata # 🐱"];
  var VETY = ["Kurýr veze velký balík. # 📦", "Tramvaj zastavila u školy. # 🚋", "Dědeček staví dřevěný plot. # 👴", "Děti běží na hřiště. # 🛝", "Na střeše sedí černý kos. # 🐦", "Maminka hledá klíče od auta. # 🔑", "V noci napadlo hodně sněhu. # ❄️", "Štěně spí v teplém pelíšku. # 🐶", "Řidič otevřel zadní dveře. # 🚌", "Ježek hledá večeři v trávě. # 🦔", "Petr má nové zelené kolo. # 🚲", "V kuchyni voní teplý koláč. # 🥧", "Letadlo letí vysoko nad mraky. # ✈️", "Babička nalila čaj do hrníčku. # 🍵", "Na nádraží čeká spousta lidí. # 🚉", "Kočka se dívá z okna. # 🐱", "Hasiči rychle vyjeli z garáže. # 🚒", "Večer svítí na nebi měsíc. # 🌙", "Teta poslala dopis z hor. # ✉️", "Kůň pije vodu z potoka. # 🐴", "Bagr hloubí velkou jámu. # 🚧", "Rytíř jede přes dlouhý most. # 🏰", "Zítra pojedeme vlakem do Brna. # 🚆", "Na louce roste žlutá pampeliška. # 🌼"];
  // [názov, obrázok, text, otázka, správne, iné, iné, otázka na povídání]
  var TEXTY = [
    ["Ztracená čepice", "🧢", "Ema nemůže najít čepici. Dívá se do skříně i pod postel. Pes Bady leží v pelíšku a vrtí ocasem. Pod jeho hlavou je něco červeného. Je to čepice!", "Kde byla čepice?", "v pelíšku u psa", "ve skříni", "pod postelí", "Proč si asi Bady čepici vzal?"],
    ["Prázdný autobus", "🚌", "Je pozdě večer. Autobus číslo pět jede na konečnou. Uvnitř sedí jen jeden pán a spí. Řidič zastaví a jemně ho probudí. Pán se usměje a poděkuje.", "Kolik lidí v autobuse spalo?", "jeden", "pět", "nikdo", "Co by se stalo, kdyby ho řidič neprobudil?"],
    ["Ježek na zahradě", "🦔", "Na zahradě něco šustí. Tom vezme baterku a jde se podívat. V listí je malý ježek. Tom na něj nesahá. Dá mu do misky vodu a potichu odejde.", "Co dal Tom ježkovi?", "vodu", "mléko", "jablko", "Proč odešel Tom potichu?"],
    ["Balík pro souseda", "📦", "Kurýr zvoní u dveří. Pan Novák není doma. Paní Malá od vedle balík převezme. Večer ho sousedovi odnese. Pan Novák jí za to dá kus koláče.", "Kdo balík převzal?", "paní Malá", "pan Novák", "kurýr", "Komu jsi ty někdy s něčím pomohl nebo pomohla?"],
    ["Sněhulák", "⛄", "Děti postavily sněhuláka. Místo nosu má mrkev. Ráno mrkev chybí. Ve sněhu jsou malé stopy. Vedou k zaječí noře.", "Co ráno chybělo?", "mrkev", "hrnec", "sněhulák", "Kdo asi mrkev vzal a jak to víš?"],
    ["Vlak má zpoždění", "🚉", "Jana s tátou čekají na vlak. Hlásí, že přijede o deset minut později. Je zima, a tak si koupí teplý čaj. Než ho vypijí, vlak je tady.", "Proč si koupili čaj?", "protože byla zima", "protože měli hlad", "protože jim vlak ujel", "Co děláš ty, když musíš dlouho čekat?"],
    ["Nová koloběžka", "🛴", "Petr dostal koloběžku. Chtěl jet hned z kopce. Maminka řekla: Nejdřív helma! Petr si ji nasadil. Za chvíli spadl, ale hlava ho nebolela.", "Co si Petr nasadil?", "helmu", "rukavice", "boty", "Co by se mohlo stát bez helmy?"],
    ["Drak a svíčky", "🐉", "Malý drak měl narozeniny. Chtěl sfouknout svíčky na dortu. Foukl a z tlamy mu vyletěl oheň. Svíčky svítily ještě víc! Všichni se smáli a drak také.", "Co drakovi vyletělo z tlamy?", "oheň", "voda", "dort", "Jak jinak by mohl drak svíčky zhasnout?"]];
  var DLOUHE = [
    ["Noční hlídka v muzeu", "🚂", "Pan Dvořák hlídá v muzeu vlaků. Jednou v noci uslyšel tiché pískání. Posvítil si baterkou na starou lokomotivu. Nikde nikdo nebyl. Pískání se ozvalo znovu, tentokrát z komína. Pan Dvořák vylezl po žebříku a podíval se dovnitř. V komíně sedělo mládě sovy. Opatrně ho vyndal a zanesl na strom za muzeem. Tam už na něj čekala máma sova.", "Kdo v komíně pískal?", "mládě sovy", "stará lokomotiva", "zloděj", "Co by sis v noci v muzeu myslel nebo myslela ty?"],
    ["Závod přes řeku", "🛶", "Karel a Jana závodili na lodičkách. Karel vesloval tak rychle, že se nedíval kolem sebe. Jana jela pomaleji. Najednou uviděla ve vodě kachnu zamotanou v provázku. Zastavila a provázek rozmotala. Karel byl první v cíli. Když se ale dozvěděl, co Jana udělala, dal jí svou medaili.", "Proč Jana zastavila?", "pomáhala kachně", "byla unavená", "ztratila veslo", "Udělal Karel správně, že medaili dal Janě? Proč?"],
    ["Poslední tramvaj", "🚋", "Řidička Věra jezdí noční tramvají. Na konečné našla pod sedadlem plyšového medvěda. Měl na krku šátek a na něm číslo telefonu. Věra ráno zavolala. Ozval se smutný kluk Vojta. Celou noc nespal, protože mu medvěd chyběl. Odpoledne pro něj přijel s babičkou. Za odměnu si směl sednout na místo řidiče a zazvonit.", "Jak Věra zjistila, komu medvěd patří?", "podle čísla na šátku", "podle jména na tlapce", "poznala Vojtu", "Kterou věc bys nechtěl nebo nechtěla ztratit ty?"],
    ["Kouzelný klíč", "🔑", "Princezna Klára našla v zahradě rezavý klíč. Zkusila ho ve všech dveřích na zámku, ale nikam nepasoval. Už ho chtěla zahodit. Vtom si všimla malých dvířek ve starém dubu. Klíč se otočil a dvířka se otevřela. Uvnitř byla lahvička s vodou a lístek: Zalij, co usychá. Klára zalila starou růži u brány. Do rána celá rozkvetla.", "Kam klíč pasoval?", "do dvířek v dubu", "do brány zámku", "do truhly", "Co bys tou vodou zalil nebo zalila ty?"],
    ["Bouřka na horách", "⛈️", "Rodina šla na výlet na kopec. Obloha najednou ztmavla a zahřmělo. Táta chtěl jít rychle dál k rozhledně. Maminka ale řekla, že na kopci je při bouřce nebezpečně. Vrátili se tedy k chatě pod lesem. Za hodinu už zase svítilo slunce. Nad údolím byla duha a rozhledna počkala na odpoledne.", "Kam se rodina při bouřce schovala?", "do chaty", "na rozhlednu", "pod strom", "Proč je na kopci při bouřce nebezpečně?"],
    ["Popelář Ruda", "🚛", "Popelář Ruda vstává, když ještě všichni spí. Jednou ráno uviděl vedle popelnice krabici. Něco se v ní hýbalo. Uvnitř byla dvě koťata. Ruda je dal do teplé kabiny a po práci je odvezl do útulku. Jedno z nich si tam vzala paní s holčičkou. To druhé dnes bydlí u Rudy a jmenuje se Popelka.", "Kde teď bydlí Popelka?", "u Rudy", "v útulku", "u holčičky", "Proč Ruda pojmenoval kotě Popelka?"]];
  function texts(list, type) { return list.map(function (x) { return item("text:" + x[0], type, { k: "text", title: x[0], text: x[2], ask: x[3], opts: [x[4], x[5], x[6]], ans: x[4], talk: x[7], shuffle: true }, true, x[1]); }); }
  function readLevels() {
    function lv(id, make, kind, title, sample, tip, o) { var l = { id: "c-" + id, base: "c-" + id, n: 1, make: make, kind: kind, title: title, sample: sample, hint: "Přečti celé slovo najednou.", tip: tip, ride: 15, raw: false }; for (var k in o) l[k] = o[k]; return l; }
    return [
      lv("pismena", letters, "letter", "Velká a malá písmena", "B b · D d · P p", "Rozcvička na malá písmena. Nejvíc se pletou b, d a p.", { ride: 12, raw: true, hint: "", keepCase: true }),
      lv("hacky", function () { return dict(function (w) { return /[řďťňě]/.test(w.slovo); }); }, "word", "Slova s háčky", "řeka · děda · loď", "Písmena ř, ď, ť, ň a slabiky dě, tě, ně. Když slovo nejde, klepněte na něj a rozdělí se na slabiky."),
      lv("shluky", function () { return dict(function (w) { return w.level === "shluky" && w.pismen >= 6; }); }, "word", "Souhlásky vedle sebe", "stříkačka · hvězda", "Nejdřív začátek slova, potom celé. Klepnutím na slovo se ukážou slabiky."),
      lv("dlouha", function () { return dict(function (w) { return w.slabiky >= 4; }); }, "word", "Dlouhá slova", "čokoláda · lokomotiva", "Dlouhé slovo přečíst po částech a pak ještě jednou plynule."),
      lv("spojeni", function () { return lines("fraze", FRAZE); }, "sentence", "Slova k sobě", "červené auto", "Dvě nebo tři slova jedním dechem.", { hint: "Přečti všechna slova plynule." }),
      lv("vety", function () { return lines("veta", VETY); }, "sentence", "Věty", "Kurýr veze balík.", "Po přečtení se zeptejte: Kdo? Co dělá? Kde?", { hint: "Přečti celou větu. O čem je?", ride: 10 }),
      lv("texty", function () { return texts(TEXTY, "kratky"); }, "text", "Krátké příběhy", "Ztracená čepice", "Přečíst jednou pomalu, podruhé plynule. Pak přijde otázka a jedna věc na povídání.", { ride: 2, solo: true }),
      lv("dlouhe", function () { return texts(DLOUHE, "delsi"); }, "text", "Delší příběhy", "Kouzelný klíč", "Můžete se střídat po větách. Kde to nejde, přečtěte větu nejdřív vy a dítě po vás.", { ride: 1, solo: true })];
  }

  // ---------- texty rozhrania ----------
  var UI = {
    readingSub: "Slova, věty a příběhy", mathSub: "Do 100, násobení a dělení", spell: "Pravopis", spellSub: "Doplň písmeno, diktát",
    comicsSub: "Čteme spolu s rodičem",
    locked: "Až to budete brát",
    kinds: { letter: "Písmeno", syllable: "Slabika", word: "Slovo", sentence: "Věta", math: "Příklad", spell: "Úkol", text: "Příběh" },
    tryAgain: "Zkus to znovu.",
    canDo: { "c-pismena": "Znám velká i malá písmena.", "c-hacky": "Umím přečíst slova s háčky.", "c-shluky": "Umím přečíst těžká slova.", "c-dlouha": "Umím přečíst dlouhá slova.", "c-spojeni": "Čtu víc slov najednou.", "c-vety": "Umím přečíst celé věty.", "c-texty": "Přečtu příběh a vím, o čem je.", "c-dlouhe": "Přečtu dlouhý příběh.",
      "d-plus": "Umím sčítat.", "d-minus": "Umím odčítat.", "d-desitky": "Vím, co jsou desítky a jednotky.", "d-vic": "Poznám, kde je víc.", "d-chybi": "Najdu chybějící číslo.", "d-tri": "Spočítám tři čísla.", "d-vaha": "Vím, že obě strany mají stejně.", "d-pribehy": "Vyřeším slovní úlohu.", "d-krat": "Umím násobit.", "d-deleni": "Umím dělit.", "d-nasobilky": "Umím násobit i dělit.", "d-vse": "Počítám všechno." },
    guide: {
      setTitle: "Ještě si můžete nastavit",
      set: [["🎓", "Ročník", "Každý ročník má vlastní trať a postup", "s-grade-label"], ["🔢", "Počítání ve škole", "Co právě berete a které násobilky", "s-g2math-label"], ["✏️", "Pravopis ve škole", "Úkoly jen z toho, co jste už brali", "s-g2spell-label"]].concat(C.ui.guide.set.filter(function (x) { return x[3] !== "s-school-label" && x[3] !== "s-mschool-label"; })),
      howTitle: "Jak appka učí",
      how: [["📖", "Čtení a diktát spolu", "Dítě čte nebo píše, vy klepnete ✓ nebo ✕."], ["🔢", "Příklady a doplňování hlídá appka", "Po chybě napoví, pak ukáže řešení a proč."], ["🔁", "Co nešlo, se vrací", "Úkol s chybou přijde v jízdě znovu."], ["⭐", "Hvězda až po čase", "9 z 10 napoprvé, ve dvou různých dnech, a po týdnu znovu."]],
      note: C.ui.guide.note
    },
    mapTitle: "Trať čtení", mapSub: "Každá stanice je jeden level. Jeďte popořadě, nebo si vyberte."
  };
  SPELL.forEach(function (s) { UI.canDo["p-" + s[0]] = CAN[s[0]]; });
  UI.canDo["p-diktat"] = "Napíšu slova zpaměti."; UI.canDo["p-vse"] = "Zvládám pravopis dohromady.";
  // Text pre oba ročníky (len tam, kde je 2. ročník)
  C.ui.intro.tagline = "Ahoj :)|Vítej u domácího procvičování pro prvňáčky a druháky";

  // 3. ročník (tretak.js) pridáva len obsah a svoje nastavenie, obrazovka úlohy je spoločná
  var T3 = window.TRETAK ? window.TRETAK({ item: item, uniq: uniq, forms: forms, fill: fill, times: times, divide: divide, dict: dict, texts: texts, setSelect: setSelect, select: select, store: store, esc: esc, PAIR: PAIR,
    stories: function () { return texts(DLOUHE, "delsi"); },
    spell2: function (ids) { return SPELL.filter(function (s) { return ids.indexOf(s[0]) >= 0; }).reduce(function (o, s) { return o.concat(s[5]().map(function (it) { it[2].type = s[0]; return it; })); }, []); } }) : null;
  function third() { return !!T3 && store.grade === 3; }
  if (T3) C.ui.intro.tagline = "Ahoj :)|Vítej u domácího procvičování pro první až třetí třídu";
  var memo = {};
  function ctx(mod) {
    var t3 = third(), g = cfg(), key = t3 ? "3/" + mod + "/" + T3.sig() : mod + "/" + g.step + "/" + tables().join(".") + "/" + g.spell;
    if (memo[key]) return memo[key];
    var c = Object.create(C), ui = Object.create(C.ui), k;
    if (mod === "math") for (k in C.math.ui) ui[k] = C.math.ui[k];
    for (k in UI) if (k !== "mapTitle" && k !== "mapSub") ui[k] = UI[k];
    if (t3) for (k in T3.UI) ui[k] = T3.UI[k];
    ui.mapTitle = mod === "math" ? "Trať počítání" : mod === "spell" ? "Trať pravopisu" : UI.mapTitle; ui.mapSub = UI.mapSub;
    c.ui = ui; c.school = null;
    c.levels = t3 ? T3.levels(mod) : mod === "math" ? mathLevels() : mod === "spell" ? spellLevels() : readLevels();
    return (memo[key] = c);
  }

  // ---------- výber toho, čo škola berie ----------
  function stepBtns(act) { var g = cfg(); return STEPS.map(function (s, i) { return '<button type="button" data-act="' + act + '" data-v="' + (i + 1) + '" aria-pressed="' + (g.step === i + 1) + '"><b>' + esc(s[1]) + "</b><small>" + esc(s[0]) + "</small></button>"; }).join(""); }
  function timesBtns() { var ts = tables(); return TABLES.map(function (n) { return '<button type="button" data-act="g2-times" data-v="' + n + '" aria-pressed="' + (ts.indexOf(n) >= 0) + '" aria-label="Násobilka ' + n + '">· ' + n + "</button>"; }).join(""); }
  function spellBtns(act) { var g = cfg(); return SPELL.map(function (s, i) { return '<button type="button" data-act="' + act + '" data-v="' + (i + 1) + '" aria-pressed="' + (g.spell === i + 1) + '"><b>' + esc(s[1]) + "</b><small>" + s[3] + "</small></button>"; }).join(""); }
  var ASK = { step: "Co právě berete v počítání?", times: "Které násobilky už berete?", spell: "Kam jste došli v pravopisu?" };
  function quick() {
    if (third()) return T3.quick(S.mod, !!S.mqOpen);
    if (S.mod === "read") return "";
    var g = cfg(), ts = tables(), line = S.mod === "math" ? "Bereme: " + STEPS[g.step - 1][1] + (ts.length ? " · násobilky " + ts.join(", ") : "") : "Došli jsme k: " + SPELL[g.spell - 1][1];
    return '<div class="mquick"><button type="button" class="mquick-btn" data-act="mqToggle" aria-expanded="' + !!S.mqOpen + '">' + esc(line) + " " + (S.mqOpen ? "▴" : "▾") + "</button>" +
      (!S.mqOpen ? "" : S.mod === "math" ? '<div class="g2-list" role="group" aria-label="' + ASK.step + '">' + stepBtns("g2-step") + '</div><p class="g2-ask">' + ASK.times + '</p><div class="g2-times" role="group" aria-label="' + ASK.times + '">' + timesBtns() + "</div>"
        : '<div class="g2-list" role="group" aria-label="' + ASK.spell + '">' + spellBtns("g2-spell") + "</div>") + "</div>";
  }

  function stepName(s) { return s[1] + " · " + s[0]; }
  function setSelect(ch, lab, list, cur) { return '<select class="g2-select" data-ch="' + ch + '" aria-labelledby="' + lab + '">' + list.map(function (x, i) { return '<option value="' + (i + 1) + '"' + (cur === i + 1 ? " selected" : "") + ">" + esc(x) + "</option>"; }).join("") + "</select>"; }
  function settings() {
    if (third()) return T3.settings();
    var g = cfg();
    return '<div class="field"><span id="s-g2math-label">' + ASK.step + '</span>' + setSelect("g2-step", "s-g2math-label", STEPS.map(stepName), g.step) + '<small class="help">Podle Matýskovy matematiky 2. Máte jinou učebnici? Vyberte krok, který právě děláte.</small></div>' +
      '<div class="field"><span>' + ASK.times + '</span><div class="g2-times">' + timesBtns() + "</div></div>" +
      '<div class="field"><span id="s-g2spell-label">' + ASK.spell + '</span>' + setSelect("g2-spell", "s-g2spell-label", SPELL.map(function (s) { return s[1] + " (" + s[3] + ")"; }), g.spell) + '<small class="help">Měsíce jsou jen přibližné. Appka dá jen to, co jste už brali.</small></div>';
  }
  function select(id, label, list, cur) { return '<label class="field" for="' + id + '"><span>' + label + '</span><select id="' + id + '" class="g2-select">' + list.map(function (x, i) { return '<option value="' + (i + 1) + '"' + (cur === i + 1 ? " selected" : "") + ">" + esc(x) + "</option>"; }).join("") + "</select></label>"; }
  function welcome() {
    if (third()) return T3.welcome();
    var g = cfg();
    return select("w-step", ASK.step, STEPS.map(stepName), g.step) + select("w-spell", ASK.spell, SPELL.map(function (s) { return s[1]; }), g.spell) +
      '<small class="help">Když nevíte, nechte to tak. Změnit to můžete přímo na trati, zapnete tam i násobilky.</small>';
  }
  function welcomed() { if (third()) return T3.welcomed(); var g = cfg(), a = document.getElementById("w-step"), b = document.getElementById("w-spell"); if (a) g.step = +a.value; if (b) g.spell = +b.value; }

  // ---------- obrazovka úlohy ----------
  function q() { return S.order[S.pos][2].q2; }
  function low(s) { return store.caps && !(q() && q().raw) ? s.toLocaleUpperCase("cs") : s; }
  function lineSvg(pts, reveal, hideSteps) { // prázdna číselná os so skokmi
    var n = pts.length, W = 320, x = function (i) { return pts[n - 1] >= pts[0] ? 34 + i * (W - 68) / (n - 1) : W - 34 - i * (W - 68) / (n - 1); }, h = '<path d="M8 74H312" class="ax"/>';
    pts.forEach(function (p, i) {
      if (i) { var a = x(i - 1), b = x(i), d = p - pts[i - 1]; h += '<path d="M' + a + " 70Q" + (a + b) / 2 + " 14 " + b + ' 70" class="jp"/><text x="' + (a + b) / 2 + '" y="32" class="js">' + (hideSteps && !reveal ? "?" : (d > 0 ? "+" : "−") + Math.abs(d)) + "</text>"; }
      h += '<circle cx="' + x(i) + '" cy="74" r="5"/><text x="' + x(i) + '" y="100" class="jn">' + (i === n - 1 && !reveal && !hideSteps ? "?" : p) + "</text>";
    });
    return '<svg class="g2-line" viewBox="0 0 320 108" role="img" aria-label="Skoky po číselné ose">' + h + "</svg>";
  }
  function large(r) { return r[0] * r[1] > 50; } // toľko vecí sa už nespočíta: pomôže známy spoj
  function bigHelp(x) { var b = x.rows[0], n = x.rows[1]; return '<p class="g2-why">' + (x.row[1] === ":" ? "5 · " + n + " je " + 5 * n + ". Kolik ještě chybí do " + x.row[0] + "?" : "5 · " + n + " je " + 5 * n + ". A ještě " + (b - 5) + " · " + n + ".") + "</p>"; }
  function rowsHtml(r) { var t = A.thing(), h = ""; for (var i = 0; i < r[0]; i++) { h += '<span class="g2-row">'; for (var j = 0; j < r[1]; j++) h += "<b>" + t + "</b>"; h += "</span>"; } return '<div class="g2-rows' + (r[0] * r[1] > 16 || r[1] > 6 || r[0] > 4 ? " many" : "") + '" style="--r:' + r[0] + '">' + h + "</div>"; }
  function boxHtml(x) {
    if (S.g2show || S.fb === "ok") return '<span class="mans">' + esc(String(x.raw ? x.ans : low(String(x.ans)))) + "</span>";
    return '<span class="mbox' + (S.typed ? " typed" : "") + '">' + (S.typed ? esc(S.typed) : x.k === "num" ? "?" : "&nbsp;") + "</span>";
  }
  function body(x) {
    var tries = S.tries[S.pos] || 0, help = tries > 0 || S.g2show, h = "";
    if (x.k === "text") {
      if (S.stage === 0) return '<h2 class="g2-title">' + esc(low(x.title)) + '</h2><p class="g2-text">' + esc(low(x.text)) + "</p>";
      if (S.stage === 2) return '<p class="g2-ask">Na povídání</p><p class="g2-q">' + esc(low(x.talk)) + "</p>";
      return '<p class="g2-q">' + esc(low(x.ask)) + "</p>" + (S.g2show ? '<div class="g2-word long"><span class="mans">' + esc(low(x.ans)) + "</span></div>" : '<button type="button" class="btn ghost g2-say" data-act="g2-reread">↩\uFE0E Přečíst znovu</button>');
    }
    if (x.k === "paper") {
      if (S.stage === 0) return (x.cue ? '<span class="g2-cue" aria-hidden="true">' + x.cue + "</span>" : "") + '<p class="g2-q">' + esc(low("Napiš slovo na papír.")) + '</p><button type="button" class="btn ghost g2-say" data-act="g2-say">🔊 Přehrát slovo</button>' + '<button type="button" class="btn link" data-act="g2-peek">' + (S.peek ? esc(x.word) : "Nejde zvuk? Ukázat rodiči") + "</button>";
      return '<p class="g2-ask">Máš to stejně?</p><p class="g2-word" style="--n:' + x.word.length + '"><span>' + esc(low(x.word)) + "</span></p>" + (x.why ? '<p class="g2-why">' + esc(x.why) + "</p>" : "");
    }
    if (x.big) h += '<div class="g2-word g2-big">' + esc(x.big) + " " + boxHtml(x) + "</div>";
    if (x.cue) h += '<span class="g2-cue" aria-hidden="true">' + x.cue + "</span>";
    if (x.table) h += '<table class="g2-table"><caption>' + esc(low(x.table.title)) + "</caption><tr>" + x.table.head.map(function (c) { return '<th scope="col">' + esc(low(c)) + "</th>"; }).join("") + "</tr><tr>" + x.table.vals.map(function (c) { return "<td>" + c + "</td>"; }).join("") + "</tr></table>";
    if (x.text) h += '<p class="g2-q' + (x.k === "num" ? " g2-story" : "") + '">' + esc(low(x.text)) + (x.tail ? " " + boxHtml(x) : "") + "</p>";
    if (x.ask) h += '<p class="g2-ask">' + esc(low(x.ask)) + "</p>";
    if (x.main) { var on = S.g2show || S.fb === "ok"; h += '<p class="g2-main' + (x.main.indexOf(",") > 0 || x.main.length > 12 ? " list" : "") + '">' + esc(low(x.main)) + '</p><div class="g2-slot' + (on ? " on" : "") + '">' + (on ? esc(low(x.ans)) : "") + "</div>"; if (S.g2show && x.because) h += '<p class="g2-why">' + esc(low(x.why)) + "</p>"; }
    if (x.show) h += rowsHtml(x.rows);
    if (x.pre != null) h += '<div class="g2-word' + (x.long ? " long" : "") + '" style="--n:' + (x.pre + x.ans + x.post).length + '"><span>' + esc(low(x.pre)) + boxHtml(x) + esc(low(x.post)) + "</span></div>";
    if (x.row) h += '<div class="g2-eq" style="--w:' + x.row.reduce(function (w, v) { return w + 0.24 + (v === null ? 1.65 : String(v).length * 0.62); }, 0).toFixed(2) + '">' + x.row.map(function (v) { return v === null ? boxHtml(x) : "<span>" + v + "</span>"; }).join("") + "</div>";
    else if (x.k === "num") h += '<div class="g2-eq">' + boxHtml(x) + "</div>";
    if (x.inline) h += '<div class="g2-sent">' + x.opts.map(function (o) { return '<button type="button" data-act="g2-pick" data-v="' + esc(o) + '" class="' + ((S.g2show || S.fb === "ok") && o === x.ans ? "right" : "") + '">' + esc(low(o)) + "</button>"; }).join("") + "</div>";
    if (x.k === "order") {
      var sel = S.g2show || S.fb === "ok" ? x.ans : S.sel || [];
      h += '<div class="g2-slots' + (x.list ? " list" : "") + '">' + x.ans.map(function (_, i) { return '<span class="' + (sel[i] ? "on" : "") + '">' + (sel[i] ? esc(low(sel[i])) : i + 1) + "</span>"; }).join("") + "</div>";
    }
    if (help && !x.show) {
      if (x.line) h += lineSvg(x.line, S.g2show, x.row && x.row.indexOf(null) !== x.row.length - 1 && x.row[0] !== null);
      else if (x.rows && x.row) h += large(x.rows) ? (S.g2show ? "" : bigHelp(x)) : rowsHtml(x.rows);
      else if (x.side && !S.g2show) h += '<p class="g2-why">Vlevo je dohromady ' + x.side + ". Vpravo musí být taky " + x.side + ".</p>";
    }
    if (S.g2show && x.why && !x.main && !(x.row && x.k === "num" && x.why === x.row.map(function (v) { return v === null ? x.ans : v; }).join(" "))) h += '<p class="g2-why">' + esc(low(x.why)) + "</p>";
    return h;
  }
  function shuffled(x) { // možnosti sa zamiešajú raz na príklad, i/y a e/ě majú stále miesto
    if (!x.shuffle) return x.opts;
    if (S.optAt !== S.order || S.optPos !== S.pos) { S.optAt = S.order; S.optPos = S.pos; S.opts = A.shuffle(x.opts.slice()); }
    return S.opts;
  }
  function padKind(x) { // koľko miesta pod kartou druh úlohy potrebuje, aj keď tam je práve „Dál“
    return x.inline ? "none" : x.k === "order" || (x.k === "pick" || x.k === "text" && S.stage === 1) && x.opts.some(function (v) { return v.length > 3; }) ? "opts" : x.k === "pick" ? "letters" : x.k === "num" ? "num" : "one";
  }
  function pad(x) {
    var go = function (act, label) { return '<div class="controls g2-one"><button type="button" class="btn primary" data-act="' + act + '">' + label + "</button></div>"; };
    if (S.g2show) return go("g2-next", "Dál " + A.ic().fwd);
    if (x.k === "text" && S.stage === 0) return go("g2-stage", "Přečteno ✓");
    if (x.k === "text" && S.stage === 2) return go("g2-talked", "Hotovo ✓");
    if (x.k === "paper" && S.stage === 0) return go("g2-stage", "Mám napsáno");
    if (x.k === "paper") return '<div class="controls"><button class="ok" data-act="ok" aria-label="Správně">' + A.ic().yes + '</button><button class="nope" data-act="retry" aria-label="Ještě potrénujeme">' + A.ic().no + "</button></div>";
    if (x.inline) return '<div class="controls g2-one"></div>';
    if (x.k === "order") {
      var sel = S.sel || [];
      return '<div class="controls g2-opts">' + shuffledOrder(x).map(function (o) { return '<button type="button" class="mkey" data-act="g2-ord" data-v="' + esc(o) + '"' + (sel.indexOf(o) >= 0 ? " disabled" : "") + ">" + esc(low(o)) + "</button>"; }).join("") + "</div>";
    }
    if (x.k === "pick" || x.k === "text") {
      var o = shuffled(x), lng = o.some(function (v) { return v.length > 3; });
      return '<div class="controls ' + (lng ? "g2-opts" : "g2-letters") + '" style="--c:' + o.length + '">' + o.map(function (v) { return '<button type="button" class="mkey" data-act="g2-pick" data-v="' + esc(v) + '">' + esc(low(v)) + "</button>"; }).join("") + "</div>";
    }
    var keys = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return '<button type="button" class="mkey" data-act="g2-dig" data-v="' + n + '">' + n + "</button>"; }).join("");
    return '<div class="controls g2-num">' + keys + '<button type="button" class="mkey" data-act="g2-dig" data-v="0">0</button><button type="button" class="mkey" data-act="g2-del" aria-label="Smazat číslici">⌫</button><button type="button" class="mkey go" data-act="g2-enter" aria-label="Potvrdit">' + A.ic().yes + "</button></div>";
  }
  function shuffledOrder(x) {
    if (S.optAt !== S.order || S.optPos !== S.pos) {
      S.optAt = S.order; S.optPos = S.pos; S.opts = A.shuffle(x.ans.slice());
      if (S.opts.join() === x.ans.join()) S.opts.reverse(); // nikdy nie rovno v správnom poradí
    }
    return S.opts;
  }
  function speakRow(r) { return r.map(function (v) { return v === null ? "kolik" : { "+": "plus", "−": "mínus", "·": "krát", ":": "děleno", "=": "je", "zb.": "zbytek" }[v] || v; }).join(" "); }
  function say(x) {
    if (x.k === "paper") return x.word;
    if (x.main) return x.ask + " " + x.main;
    if (x.text && x.k !== "text") return x.text;
    if (x.k === "text") return S.stage === 2 ? x.talk : S.stage ? x.ask : "";
    if (x.long && !x.raw && !S.g2show) return x.pre + ", " + x.post; // spojku neprezradí
    if (x.k === "pick" && x.row) return speakRow(x.row.slice(0, -2)) + ", nebo " + x.row[x.row.length - 1] + "?";
    if (x.full) return x.full;
    if (x.inline) return x.ask + " " + x.opts.join(" ");
    if (x.row) return speakRow(x.row);
    return x.ask || "";
  }
  function render() {
    var x = q(), n = S.order.length, d = S.order.filter(function (_, i) { return S.done[i]; }).length, pct = d / n * 100, lv = A.lvOf(S.order[S.pos]);
    var hint = S.g2hint || (S.g2show ? "" : lv.hint && /^(num|pick)$/.test(x.k) ? lv.hint : ""), sound = A.canSpeak && x.k !== "paper" && !x.big && x.k !== "order" && !(x.k === "text" && S.stage === 0);
    A.app.innerHTML =
      '<div class="topbar"><button class="icon-btn" data-act="map" aria-label="Zpět">' + A.ic().back + "</button><h1>" + A.rideTitle(A.level()) + '</h1><span class="count"></span></div>' +
      '<div class="rail" role="progressbar" aria-valuemin="0" aria-valuemax="' + n + '" aria-valuenow="' + d + '" aria-label="' + d + " / " + n + '"><div class="track"><div class="fill" style="width:' + pct + '%"></div></div><span class="loco" style="left:calc(22px + (100% - 44px) * ' + pct / 100 + ')">' + A.vehicle() + "</span></div>" +
      '<section class="card mcard g2card' + (x.raw || lv.raw ? " raw" : "") + " g2-" + S.mod + '" data-pad="' + padKind(x) + '"><div class="mhead"><div class="eyebrow">' + esc(A.t("of", { kind: A.t("kinds")[lv.kind] || "", a: A.shownNo(), b: n })) + '</div><span class="mfb-slot" id="mfb" aria-live="polite">' + A.fbHtml() + "</span></div>" +
      '<div class="g2-body" id="word">' + body(x) + "</div>" +
      '<p class="hint mhint">' + (sound ? '<button class="chip-btn" data-act="g2-say" aria-label="Poslechni">🔊</button> ' : "") + "<span>" + esc(hint) + "</span></p></section>" + (x.raw || lv.raw ? pad(x).replace('class="controls', 'class="raw controls') : pad(x)) +
      '<div class="grid">' + S.order.map(function (_, i) { var c = i === S.pos ? "cur" : S.done[i] ? "done" : S.retry[i] ? "retry" : ""; return '<button class="' + c + '" data-act="jump" data-i="' + i + '"' + (c === "cur" ? ' data-v="' + A.vehicle() + '"' : "") + ">" + (i + 1) + "</button>"; }).join("") + "</div>" +
      '<details class="tip"><summary>' + esc(A.t("tipTitle")) + "</summary><p>" + esc(lv.tip) + '</p></details><div class="foot"><button class="btn link" data-act="restart">↺ ' + esc(A.t("restart")) + "</button></div>";
  }

  // Nápoveda podľa toho, čo dieťa odpovedalo.
  function diagnose(x, v) {
    var a = x.a, b = x.b;
    if (x.traps && x.traps[v]) return x.traps[v];
    if (x.tip && !x.s && x.trap !== +v) return x.tip;
    if (x.k === "text") return "Najdi to v příběhu.";
    if (x.k === "pick" && x.row) return x.row.length > 3 ? "Nejdřív spočítej levou stranu." : "Nejdřív se podívej na desítky.";
    if (x.k !== "num") return x.k === "order" ? "Které je v abecedě dřív?" : "";
    v = +v;
    if (x.trap === v && x.type === "vaha2") return "Vpravo je ještě něco. Obě strany mají mít stejně.";
    if (x.trap === v && x.type === "zacatek") return "Na začátku bylo víc. Něco ubylo.";
    if (x.trap === v && x.type === "slozit") return "Desítky píšeme vlevo, jednotky vpravo.";
    if (x.trap === v) return "Kolik jsou ty desítky dohromady?";
    if (x.add === v && v !== x.ans) return "To je plus. Krát znamená stejné řady.";
    if (x.s) {
      if (v === (x.s === "+" ? a - b : a + b)) return x.s === "+" ? "Pozor, je tam plus." : "Pozor, je tam mínus.";
      if (x.s === "+" && v === x.ans - 10) return "Jedna desítka se ztratila.";
      if (x.s === "−" && a % 10 < b % 10 && v % 10 === b % 10 - a % 10) return "Skákej k desítce a pak dál.";
      if (v > 9 && v < 100 && v % 10 * 10 + Math.floor(v / 10) === x.ans) return "Prohozené číslice. Desítky jsou vlevo.";
      if (Math.abs(v - x.ans) === 1) return x.line ? "Skoro! Zkus to po skocích." : "Skoro! " + x.tip;
    }
    if (x.type === "rozlozit") return "Kolik je v čísle desítek a kolik jednotek?";
    if (x.rows && large(x.rows)) return "Pomůže, co už víš.";
    return x.tip ? x.tip : x.line ? "Zkus to po skocích." : x.side ? "Obě strany mají mít stejně." : x.rows ? "Spočítej řady." : x.text ? "Přečti si to znovu: co se stalo?" : "";
  }
  function right() {
    S.fb = "ok"; S.g2hint = ""; S.typed = "";
    A.render(); A.ok();
  }
  function wrong(v) {
    var x = q(), it = S.order[S.pos];
    if (!it[2].taste && !S.missed[S.pos] && !S.done[S.pos]) A.markItem(A.itemLevel(it), it[0], false);
    S.missed[S.pos] = true; S.retry[S.pos] = true; A.save();
    var n = S.tries[S.pos] = (S.tries[S.pos] || 0) + 1;
    A.buzz(); S.typed = ""; S.sel = [];
    // pri dvoch možnostiach je druhý pokus zbytočný: rovno správne slovo a dôvod
    if (n >= 2 || x.k === "pick" && x.opts.length === 2) { S.fb = "x"; S.g2show = true; S.g2hint = ""; }
    else { S.fb = "no"; S.g2hint = diagnose(x, v); }
    A.render();
    var el = document.getElementById("word"); if (el && !S.g2show) el.classList.add("wobble");
  }
  function answer(v) {
    if (S.busy || S.g2show) return;
    var x = q();
    if (String(v) !== String(x.ans)) return wrong(v);
    if (x.k === "text") { S.stage = 2; S.fb = "ok"; A.chime(); return A.render(); }
    right();
  }
  function digit(v) { if (S.busy || S.g2show) return; S.fb = ""; S.typed = ((S.typed || "") + v).replace(/^0+(?=\d)/, "").slice(0, 4); paint(); }
  function paint() { var b = document.querySelector(".g2card .mbox"); if (!b) return A.render(); b.textContent = S.typed || "?"; b.classList.toggle("typed", !!S.typed); var f = document.getElementById("mfb"); if (f) f.innerHTML = A.fbHtml(); }
  function setup(key, v) { A.save(); A.track("nastaveni", { pole: key, hodnota: v }); }
  function act(name, b) {
    var v = b.dataset.v, x, g = cfg(), t3 = third() && T3.set(name, v);
    if (t3) { setup(t3[0], t3[1]); return A.refresh(name === "g3-times"); }
    if (name === "g2-step") { g.step = +v; setup("g2-step", v); return A.refresh(); }
    if (name === "g2-spell") { g.spell = +v; setup("g2-spell", v); return A.refresh(); }
    if (name === "g2-times") { var i = g.times.indexOf(+v); if (i >= 0) g.times.splice(i, 1); else g.times.push(+v); setup("g2-times", tables().join(",") || "0"); return A.refresh(true); }
    if (S.view !== "play") return;
    x = q();
    if (S.busy) { if (name !== "g2-say") A.skipShow(); return; }
    if (name === "g2-pick") answer(v);
    else if (name === "g2-dig") digit(v);
    else if (name === "g2-del") { if (!S.g2show) { S.typed = (S.typed || "").slice(0, -1); paint(); } }
    else if (name === "g2-enter") { if (S.typed) answer(+S.typed); }
    else if (name === "g2-ord") {
      S.sel = (S.sel || []).concat(v); S.fb = "";
      if (S.sel.length < x.ans.length) return A.render();
      if (S.sel.join("|") === x.ans.join("|")) right(); else wrong(v);
    }
    else if (name === "g2-stage") { S.stage = 1; A.render(); }
    else if (name === "g2-reread") { S.stage = 0; S.fb = ""; S.g2hint = ""; A.render(); }
    else if (name === "g2-talked") right();
    else if (name === "g2-peek") { S.peek = !S.peek; A.render(); }
    else if (name === "g2-say") A.speak(say(x));
    else if (name === "g2-next") { S.tries[S.pos] = x.k === "num" ? 1 : 0; var nx = A.nextOpen(S.pos); A.goTo(nx < 0 ? S.pos : nx); }
  }
  function key(e) {
    var x = q();
    if (/^[0-9]$/.test(e.key) && x.k === "num") digit(e.key);
    else if (e.key === "Backspace" && x.k === "num" && !S.busy && !S.g2show) { S.typed = (S.typed || "").slice(0, -1); paint(); }
    else if (e.key === "Enter" && !(e.target.closest && e.target.closest("button, summary"))) { if (S.g2show) act("g2-next", { dataset: {} }); else if (x.k === "num" && S.typed && !S.busy) answer(+S.typed); }
  }
  function text(it) { // na víťaznú obrazovku
    var x = it[2].q2;
    if (x.k === "text") return x.title; if (x.k === "paper") return x.word; if (x.table) return ""; if (x.full) return x.full; if (x.main) return x.main + " – " + x.ans; if (x.big) return x.big + " " + x.ans;
    if (x.row) return x.row.map(function (v) { return v === null ? x.ans : v; }).join(" ");
    if (x.k === "order") return x.ans.join(x.list ? " " : ", "); if (x.tail) return x.text + x.ans; if (x.inline) return x.ans;
    return x.why || String(x.ans);
  }
  return { grades: T3 ? [1, 2, 3] : [1, 2], ctx: ctx, quick: quick, settings: settings, welcome: welcome, welcomed: welcomed, render: render, act: act, key: key, text: text, cfg: cfg, stepBtns: stepBtns, timesBtns: timesBtns, spellBtns: spellBtns, ASK: ASK, _levels: { m: mathLevels, p: spellLevels, c: readLevels } };
};
