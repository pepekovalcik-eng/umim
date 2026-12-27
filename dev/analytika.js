/* Len verejný web: anonymná analytika Umami (umami.is), bez cookies.
   Umami sama zaráta návštevy, stránky, odkiaľ ľudia prišli, krajinu, prehliadač, systém a zariadenie.
   Appka k tomu posiela udalosti (app.js → track, ucet.js): prvé spustenie, začatá a dokončená jazda
   (level, dĺžka, čas aktívneho ťukania), trasa, svet, nastavenia, Průvodce, hosť alebo e-mail. Nikdy meno dieťaťa ani e-mail.
   Súhlas (rodič 20. 12. 2026): kto súhlasí, dostane náhodné anonymné číslo (uložené v prehliadači), aby sa jeho
   návštevy dali spojiť aj cez iné siete a dni. Bez súhlasu (predvolene) sa nič také neukladá a Umami počíta ako doteraz.
   Pýtame sa raz cookie lištou (Povolit vše / Odmítnout vše / Další možnosti ako Google, rodič 20. 12. 2026); postup v zariadení je nevyhnutný a ukladá sa vždy,
   súhlas je len na štatistiku. Zmena v Nastaveniach → Ostatní → Měření návštěvnosti.
   Načíta sa pred ucet.js, aby počúvala aj jej udalosti. Skúšobná verzia má značku „dev“. */
(function () {
  "use strict";
  var UMAMI_ID = "301eb075-f589-4a1a-b187-3345e1884128"; // Website ID z umami.is (účet rodiča cez Google, región EÚ, plán Hobby)
  if (!UMAMI_ID || !/(^|\.)skolajede\.cz$/.test(location.hostname)) return;
  var CONSENT = "skolajede-statistiky", IDK = "skolajede-stat-id"; // spoločné pre hlavnú adresu aj /dev/
  var TEXT = {
    cs: { title: "Cookies", ask: "Používáme cookies a podobné technologie, aby appka fungovala, a k měření návštěvnosti.",
      all: "Povolit vše", pick: "Další možnosti", none: "Odmítnout vše", save: "Uložit", more: "Více",
      need: "Nezbytné", needText: "Aby appka fungovala a pamatovala si postup dítěte. Vždy zapnuté.",
      stat: "Měření návštěvnosti", statText: "Anonymní statistika s náhodným číslem, díky které appku zlepšujeme. Bez jména a e\u2011mailu.",
      yes: "Ano", no: "Ne", field: "Měření návštěvnosti", help: "Ano: náhodné číslo v tomto prohlížeči, vidíme, jak se appka používá v čase. Ne: jen souhrnné počty návštěv. Nikdy jméno ani e\u2011mail." },
    sk: { title: "Cookies", ask: "Používame cookies a podobné technológie, aby appka fungovala, a na meranie návštevnosti.",
      all: "Povoliť všetko", pick: "Ďalšie možnosti", none: "Odmietnuť všetko", save: "Uložiť", more: "Viac",
      need: "Nevyhnutné", needText: "Aby appka fungovala a pamätala si postup dieťaťa. Vždy zapnuté.",
      stat: "Meranie návštevnosti", statText: "Anonymná štatistika s náhodným číslom, vďaka ktorej appku zlepšujeme. Bez mena a e\u2011mailu.",
      yes: "Áno", no: "Nie", field: "Meranie návštevnosti", help: "Áno: náhodné číslo v tomto prehliadači, vidíme, ako sa appka používa v čase. Nie: len súhrnné počty návštev. Nikdy meno ani e\u2011mail." },
  };
  function t(k) { var l = window.APPKA && window.APPKA.lang ? window.APPKA.lang() : "cs"; return (TEXT[l] || TEXT.cs)[k]; }
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function write(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* nic */ } }
  function newId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "x" + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
  }
  function choice() { return read(CONSENT); } // "1" súhlas, "0" nie, null ešte nevybral
  function myId() {
    if (choice() !== "1") return null;
    var v = read(IDK); if (!v) { v = newId(); write(IDK, v); }
    return v;
  }

  var queue = [];
  function send(e) {
    if (window.umami && window.umami.track) window.umami.track(e.name, e.data);
    else if (queue.length < 50) queue.push(e);
  }
  document.addEventListener("appka:event", function (ev) { if (ev.detail) send(ev.detail); });

  function set(yes, where) { // where: uvitani / bublina / nastaveni
    var was = choice();
    write(CONSENT, yes ? "1" : "0");
    if (yes) { var id = myId(); if (window.umami && window.umami.identify) window.umami.identify(id); }
    else write(IDK, null); // bez súhlasu číslo zmizne; ďalšie návštevy sú znova anonymné
    if (was !== (yes ? "1" : "0")) send({ name: "statistiky", data: { volba: yes ? "ano" : "ne", kde: where } });
    place();
  }
  window.STATISTIKY = { choice: choice, set: set };

  // Po „Začít“ na úvodnej stránke už Umami beží (stranky.js), druhýkrát sa nenačíta.
  var had = document.querySelector('script[src="https://cloud.umami.is/script.js"]'), s = had || document.createElement("script");
  s.defer = true; if (!had) s.src = "https://cloud.umami.is/script.js";
  s.setAttribute("data-website-id", UMAMI_ID);
  if (myId()) s.setAttribute("data-distinct-id", myId());
  if (/^\/dev\//.test(location.pathname)) s.setAttribute("data-tag", "dev");
  s.onload = function () { var q = queue; queue = []; q.forEach(send); };
  if (!had) document.head.appendChild(s);

  // ---------- otázka a nastavenie ----------
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function more() { var a = el("a", "stat-more", t("more")); a.href = "zasady.html"; a.target = "_blank"; a.rel = "noopener"; return a; }
  function bubble() { // cookie lišta (rodič 20. 12. 2026: ako na bežných weboch); nie počas čítania a úvodných kariet
    var old = document.querySelector(".stat-ask"), app = document.getElementById("app");
    var busy = !app || /\bview-(play|intro|welcome|comic|stories)\b/.test(app.className) || document.querySelector("dialog[open], .lv-pick"); // jazda, úvodné karty, uvítací formulár (rodič 27. 12. 2026), komiks, okno, bublina ⋯ pri leveli
    if (choice() != null || busy) { if (old) { old.remove(); document.body.classList.remove("has-stat-ask"); document.body.style.removeProperty("--stat-h"); } return; }
    if (old) { measure(); return; }
    var box = el("div", "stat-ask"); box.setAttribute("role", "region"); box.setAttribute("aria-label", t("title"));
    var txt = el("div", "stat-text");
    txt.appendChild(el("strong", "", t("title")));
    var p = el("p", "", t("ask") + " "); p.appendChild(more()); txt.appendChild(p); box.appendChild(txt);
    var row = el("div", "stat-row");
    // ako na bežných weboch (rodič 20. 12. 2026, vzor Google): Povolit a Odmítnout rovnako výrazné, Další možnosti biele
    [["all", "primary", function () { set(true, "lista"); }], ["none", "primary", function () { set(false, "lista"); }], ["pick", "ghost", pick]].forEach(function (o) {
      var b = el("button", "btn stat-" + o[1], t(o[0])); b.type = "button"; b.addEventListener("click", o[2]); row.appendChild(b);
    });
    box.appendChild(row);
    document.body.appendChild(box);
    // pod lištou musí ostať miesto, aby sa dal doscrollovať koniec stránky
    document.body.classList.add("has-stat-ask"); measure();
  }
  function measure() { var b = document.querySelector(".stat-ask"); if (b) document.body.style.setProperty("--stat-h", b.offsetHeight + "px"); }
  window.addEventListener("resize", measure);
  var dlg = null;
  function pick() { // „Další možnosti“: nezbytné (vždy) a štatistika (prepínač), Uložit
    if (!dlg) { dlg = el("dialog"); dlg.id = "stat-dlg"; document.body.appendChild(dlg); dlg.addEventListener("close", function () { setTimeout(bubble, 0); }); }
    dlg.textContent = "";
    var f = el("form", "ucet-form stat-form"); f.method = "dialog"; dlg.appendChild(f);
    f.appendChild(el("h2", "", t("title")));
    function line(name, text, on, off) {
      var l = el("label", "stat-line"), c = el("input"); c.type = "checkbox"; c.checked = on; c.disabled = !!off;
      var tx = el("span", ""); tx.appendChild(el("b", "", name)); tx.appendChild(el("span", "", text));
      l.appendChild(tx); l.appendChild(c); f.appendChild(l); return c;
    }
    line(t("need"), t("needText"), true, true);
    var st = line(t("stat"), t("statText"), choice() === "1");
    var m = el("p", "stat-dlg-more"); m.appendChild(more()); f.appendChild(m);
    var go = el("button", "btn primary", t("save")); go.type = "button";
    go.addEventListener("click", function () { dlg.close(); set(st.checked, "vybrat"); });
    f.appendChild(go);
    dlg.showModal();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }
  function settingsRow() { // v Nastaveniach pod účtom
    var acc = document.getElementById("s-account");
    if (!acc) return;
    var f = document.getElementById("s-stats"), c0 = choice();
    if (f && f.dataset.lang === t("field")) { // už postavený: len prepnúť voľbu, fokus ostane na tlačidle
      f.querySelectorAll(".seg button").forEach(function (b, k) { b.setAttribute("aria-pressed", String(k === 0 ? c0 === "1" : c0 === "0")); });
      return;
    }
    if (!f) { f = el("div", "field"); f.id = "s-stats"; acc.parentNode.insertBefore(f, acc.nextSibling); }
    f.textContent = ""; f.dataset.lang = t("field");
    f.appendChild(el("span", "", t("field")));
    var seg = el("div", "seg"), c = choice();
    [["yes", true], ["no", false]].forEach(function (o) {
      var b = el("button", "", t(o[0])); b.type = "button";
      b.setAttribute("aria-pressed", String(o[1] ? c === "1" : c === "0"));
      b.addEventListener("click", function () { set(o[1], "nastaveni"); });
      seg.appendChild(b);
    });
    f.appendChild(seg);
    var h = el("small", "help", t("help") + " "); h.appendChild(more()); f.appendChild(h);
  }
  function place() { bubble(); settingsRow(); }
  document.addEventListener("appka:render", place);
  document.addEventListener("click", function () { setTimeout(bubble, 0); }); // po zatvorení okna (Vítejte, Průvodce, Nastavenia)
  document.addEventListener("close", function () { setTimeout(bubble, 0); }, true); // okno zavreté aj klávesom Esc
  // okno otvorené kódom (účet, Průvodce): lišta sa skryje a po zatvorení vráti
  if (window.MutationObserver) new MutationObserver(function () { bubble(); }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open"] });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", place); else place();
})();
