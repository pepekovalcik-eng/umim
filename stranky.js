/* Vstupné stránky (len verejný web): tá istá anonymná analytika Umami ako v appke, bez cookie lišty.
   Kto v appke súhlasil s meraním, má tu to isté náhodné číslo; inak sa nič neukladá. */
(function () {
  "use strict";
  if (!/(^|\.)skolajede\.cz$/.test(location.hostname)) return;
  var s = document.createElement("script");
  s.defer = true; s.src = "https://cloud.umami.is/script.js";
  s.setAttribute("data-website-id", "301eb075-f589-4a1a-b187-3345e1884128");
  try {
    if (localStorage.getItem("skolajede-statistiky") === "1" && localStorage.getItem("skolajede-stat-id"))
      s.setAttribute("data-distinct-id", localStorage.getItem("skolajede-stat-id"));
  } catch (e) { /* nic */ }
  document.head.appendChild(s);
})();

/* „Začít“: appka sa otvorí na tej istej stránke, bez nového načítania (rodič 21. 12. 2026: prvá karta musí mať zvuk).
   Prehliadač totiž pustí zvuk až po ťuknutí a po načítaní novej stránky naň zabudne. Zvuk sa preto odomkne
   priamo pri ťuknutí a appka ho prevezme (window.ZVUK v app.js → newAudio). Keď čokoľvek zlyhá, otvorí sa po starom. */
(function () {
  "use strict";
  var HREF = "./#hrat", busy = false;
  function unlock() {
    try {
      try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) { /* nic */ }
      var c = new (window.AudioContext || window.webkitAudioContext)(), b = c.createBufferSource();
      b.buffer = c.createBuffer(1, 1, 22050); b.connect(c.destination); b.start(0);
      if (c.resume) c.resume();
      window.ZVUK = c;
    } catch (e) { /* bez zvuku */ }
  }
  function add(tag, props) {
    return new Promise(function (ok, bad) {
      var e = document.createElement(tag);
      for (var k in props) e[k] = props[k];
      e.onload = function () { ok(e); }; e.onerror = bad;
      document.head.appendChild(e);
    });
  }
  function start() {
    return fetch("./").then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (html) {
      var css = html.match(/href="(styles\.css[^"]*)"/)[1], js = [];
      html.replace(/<script src="([^"]+\.js[^"]*)">/g, function (m, src) { if (src.indexOf("stranky.js") !== 0) js.push(src); });
      var at = js.findIndex(function (s) { return s.indexOf("app.js") === 0; });
      if (at < 0) throw 0;
      var doc = new DOMParser().parseFromString(html, "text/html"), body = document.createDocumentFragment();
      doc.querySelectorAll("#fx, #app, body > dialog").forEach(function (n) { body.appendChild(document.importNode(n, true)); });
      var view = doc.querySelector('meta[name="viewport"]').content;
      function load(list) { // sťahujú sa naraz, spustia sa v poradí
        return Promise.all(list.map(function (s) { return add("script", { async: false, src: s }); }));
      }
      // Až keď je všetko stiahnuté, vymení sa úvodná stránka za appku, aby nič nebliklo.
      return Promise.all([load(js.slice(0, at)), fetch(js[at]).then(function (r) { return r.text(); }), add("link", { rel: "stylesheet", media: "print", href: css })]).then(function (got) {
        history.pushState(null, "", HREF);
        window.HRAJE = window.ZACATEK = true;
        document.querySelectorAll('link[href^="stranky.css"]').forEach(function (l) { l.remove(); });
        got[2].media = "all";
        document.documentElement.className = "hraje";
        document.querySelector('meta[name="viewport"]').content = view;
        document.body.replaceChildren(body);
        scrollTo(0, 0);
        addEventListener("popstate", function () { if (location.hash !== "#hrat") location.reload(); }); // Späť
        return load(js.slice(at));
      });
    });
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href="' + HREF + '"]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (!window.fetch || !window.DOMParser || !document.body.replaceChildren) return;
    e.preventDefault();
    if (busy) return;
    busy = true; unlock(); a.setAttribute("aria-busy", "true");
    if (window.umami && window.umami.track && a.dataset.stranka) window.umami.track("vstup-otevrit", { stranka: a.dataset.stranka, kde: a.dataset.kde });
    start().catch(function () { location.href = HREF; if (location.hash === "#hrat") location.reload(); });
  });
})();
