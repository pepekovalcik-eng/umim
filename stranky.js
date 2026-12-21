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
