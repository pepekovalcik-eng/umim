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
    cs: { ask: "Smíme anonymně sledovat, jak se appka používá? Pomůže nám ji zlepšovat. Uložíme jen náhodné číslo, žádné jméno ani e-mail. Změníte to v Nastavení.",
      yes: "Ano", no: "Ne", more: "Více", field: "Anonymní statistiky", help: "Náhodné číslo v tomto prohlížeči, abychom viděli, jak se appka používá. Bez jména a e-mailu.",
      check: "Pomoci zlepšovat appku anonymní statistikou (bez jména a e-mailu)" },
    sk: { ask: "Smieme anonymne sledovať, ako sa appka používa? Pomôže nám ju zlepšovať. Uložíme len náhodné číslo, žiadne meno ani e-mail. Zmeníte to v Nastaveniach.",
      yes: "Áno", no: "Nie", more: "Viac", field: "Anonymné štatistiky", help: "Náhodné číslo v tomto prehliadači, aby sme videli, ako sa appka používa. Bez mena a e-mailu.",
      check: "Pomôcť zlepšovať appku anonymnou štatistikou (bez mena a e-mailu)" },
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
  window.STATISTIKY = { choice: choice, set: set, text: t };

  var s = document.createElement("script");
  s.defer = true; s.src = "https://cloud.umami.is/script.js";
  s.setAttribute("data-website-id", UMAMI_ID);
  if (myId()) s.setAttribute("data-distinct-id", myId());
  if (/^\/dev\//.test(location.pathname)) s.setAttribute("data-tag", "dev");
  s.onload = function () { var q = queue; queue = []; q.forEach(send); };
  document.head.appendChild(s);

  // ---------- otázka a nastavenie ----------
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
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
    if (!show) { if (old) old.remove(); return; }
    if (old) return;
    var box = el("div", "stat-ask"); box.setAttribute("role", "region"); box.setAttribute("aria-label", t("field"));
    var p = el("p", "", t("ask") + " "), a = el("a", "", t("more"));
    a.href = "zasady.html#statistika"; a.target = "_blank"; a.rel = "noopener"; p.appendChild(a); box.appendChild(p);
    buttons("bublina", box);
    document.body.appendChild(box);
  }
  function settingsRow() { // v Nastaveniach pod účtom
    var acc = document.getElementById("s-account");
    if (!acc) return;
    var f = document.getElementById("s-stats");
    if (!f) { f = el("div", "field"); f.id = "s-stats"; acc.parentNode.insertBefore(f, acc.nextSibling); }
    f.textContent = "";
    f.appendChild(el("span", "", t("field")));
    var seg = el("div", "seg"), c = choice();
    [["yes", true], ["no", false]].forEach(function (o) {
      var b = el("button", "", t(o[0])); b.type = "button";
      b.setAttribute("aria-pressed", String(o[1] ? c === "1" : c === "0"));
      b.addEventListener("click", function () { set(o[1], "nastaveni"); });
      seg.appendChild(b);
    });
    f.appendChild(seg);
    f.appendChild(el("small", "help", t("help")));
  }
  function place() { bubble(); settingsRow(); }
  document.addEventListener("appka:render", place);
  document.addEventListener("click", function () { setTimeout(bubble, 0); }); // po zatvorení okna (Vítejte, Průvodce, Nastavenia)
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", place); else place();
})();
