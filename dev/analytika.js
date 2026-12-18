/* Len verejný web: anonymná analytika Umami (umami.is), bez cookies, takže netreba lištu so súhlasom.
   Umami sama zaráta návštevy, stránky, odkiaľ ľudia prišli, krajinu, prehliadač, systém a zariadenie.
   Appka k tomu posiela udalosti (app.js → track, ucet.js): prvé spustenie, začatá a dokončená jazda,
   level, svet, verzia A/B, nastavenia, Průvodce, hosť alebo e-mail. Nikdy meno dieťaťa ani e-mail.
   Bez ID webu (UMAMI_ID) sa nič nenačíta. Skúšobná verzia má značku „dev“, aby sa dala odfiltrovať. */
(function () {
  "use strict";
  var UMAMI_ID = "301eb075-f589-4a1a-b187-3345e1884128"; // Website ID z umami.is (účet rodiča cez Google, región EÚ, plán Hobby)
  if (!UMAMI_ID || !/(^|\.)skolajede\.cz$/.test(location.hostname)) return;
  var queue = [];
  function send(e) {
    if (window.umami && window.umami.track) window.umami.track(e.name, e.data);
    else if (queue.length < 50) queue.push(e);
  }
  document.addEventListener("appka:event", function (ev) { if (ev.detail) send(ev.detail); });
  var s = document.createElement("script");
  s.defer = true; s.src = "https://cloud.umami.is/script.js";
  s.setAttribute("data-website-id", UMAMI_ID);
  if (/^\/dev\//.test(location.pathname)) s.setAttribute("data-tag", "dev");
  s.onload = function () { var q = queue; queue = []; q.forEach(send); };
  document.head.appendChild(s);
})();
