/* Len verejný web: anonymná analytika Umami (umami.is), bez cookies.
   Umami sama zaráta návštevy, stránky, odkiaľ ľudia prišli, krajinu, prehliadač, systém a zariadenie.
   Appka k tomu posiela udalosti (app.js → track, ucet.js): prvé spustenie, začatá a dokončená jazda
   (level, dĺžka, čas aktívneho ťukania), trasa, svet, nastavenia, Průvodce, hosť alebo e-mail. Nikdy meno dieťaťa ani e-mail.
   Súhlas (rodič 20. 12. 2026): kto súhlasí, dostane náhodné anonymné číslo (uložené v prehliadači), aby sa jeho
   návštevy dali spojiť aj cez iné siete a dni. Bez súhlasu (predvolene) sa nič také neukladá a Umami počíta ako doteraz.
   Pýtame sa raz: novým v okne „Vítejte!“ (web/ucet.js, zaškrtávacie pole), ostatným bublinou na úvode; zmena v Nastaveniach.
   Načíta sa pred ucet.js, aby počúvala aj jej udalosti. Skúšobná verzia má značku „dev“. */
(function () {
  "use strict";
  var UMAMI_ID = "301eb075-f589-4a1a-b187-3345e1884128"; // Website ID z umami.is (účet rodiča cez Google, región EÚ, plán Hobby)
  if (!UMAMI_ID || !/(^|\.)skolajede\.cz$/.test(location.hostname)) return;
  var CONSENT = "skolajede-statistiky", IDK = "skolajede-stat-id"; // spoločné pre hlavnú adresu aj /dev/
  var TEXT = {
    cs: { ask: "Pro rodiče: pomůžete nám appku zlepšovat? Ano: uložíme jen náhodné číslo, žádné jméno ani e‑mail. Ne: počítáme jen souhrnné návštěvy.",
      yes: "Ano", no: "Ne", more: "Více", field: "Anonymní statistiky", help: "Ano: náhodné číslo v tomto prohlížeči, vidíme, jak se appka používá v čase. Ne: jen souhrnné počty návštěv. Nikdy jméno ani e‑mail.",
      check: "Pomoci zlepšovat appku anonymní statistikou (bez jména a e‑mailu)" },
    sk: { ask: "Pre rodičov: pomôžete nám appku zlepšovať? Áno: uložíme len náhodné číslo, žiadne meno ani e‑mail. Nie: počítame len súhrnné návštevy.",
      yes: "Áno", no: "Nie", more: "Viac", field: "Anonymné štatistiky", help: "Áno: náhodné číslo v tomto prehliadači, vidíme, ako sa appka používa v čase. Nie: len súhrnné počty návštev. Nikdy meno ani e‑mail.",
      check: "Pomôcť zlepšovať appku anonymnou štatistikou (bez mena a e‑mailu)" },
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
  window.STATISTIKY = { choice: choice, set: set, text: t, more: function () { return more(); } };

  var s = document.createElement("script");
  s.defer = true; s.src = "https://cloud.umami.is/script.js";
  s.setAttribute("data-website-id", UMAMI_ID);
  if (myId()) s.setAttribute("data-distinct-id", myId());
  if (/^\/dev\//.test(location.pathname)) s.setAttribute("data-tag", "dev");
  s.onload = function () { var q = queue; queue = []; q.forEach(send); };
  document.head.appendChild(s);

  // ---------- otázka a nastavenie ----------
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function more() { var a = el("a", "stat-more", t("more")); a.href = "zasady.html#statistika"; a.target = "_blank"; a.rel = "noopener"; return a; }
  function buttons(where, box) {
    var row = el("div", "stat-row");
    [["yes", true], ["no", false]].forEach(function (o) {
      var b = el("button", "btn ghost", t(o[0])); b.type = "button";
      b.addEventListener("click", function () { set(o[1], where); });
      row.appendChild(b);
    });
    box.appendChild(row);
  }
  function bubble() { // raz na úvode tým, čo appku už mali (noví odpovedia v okne „Vítejte!“)
    var old = document.querySelector(".stat-ask");
    var show = choice() == null && document.querySelector("#app.view-home") && !document.querySelector("dialog[open]");
    if (!show) { if (old) { old.remove(); document.body.classList.remove("has-stat-ask"); document.body.style.removeProperty("--stat-h"); } return; }
    if (old) return;
    var box = el("div", "stat-ask"); box.setAttribute("role", "region"); box.setAttribute("aria-label", t("field"));
    var p = el("p", "", t("ask") + " "); p.appendChild(more()); box.appendChild(p);
    buttons("bublina", box);
    document.body.appendChild(box);
    // pod bublinou musí ostať miesto, aby sa dal doscrollovať koniec úvodu
    document.body.classList.add("has-stat-ask"); document.body.style.setProperty("--stat-h", box.offsetHeight + "px");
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
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", place); else place();
})();
