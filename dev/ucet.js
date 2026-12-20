/* Len verejný web: nepovinný účet rodiča (Firebase projekt skola-jede-app), aby sa postup uložil a dal otvoriť inde.
   Bez hesla: na e-mail príde prihlasovací odkaz. Prihlásenie si prehliadač pamätá.
   Appka funguje aj bez účtu; knižnice z gstatic.com sa načítajú až keď rodič účet otvorí alebo ho už má.
   Načíta sa po app.js, ktorá posiela udalosti appka:save a appka:render a nastaví window.APPKA. */
(function () {
  "use strict";
  var A = window.APPKA, KEY = A.key, MINE = KEY + "-ucet", COLL = KEY === "skolajede-dev" ? "postup-dev" : "postup";
  var SDK = "https://www.gstatic.com/firebasejs/12.6.0/firebase-";
  var CONFIG = { apiKey: "AIzaSyB_t6zXdGJPRSIP0QYAhAUtSc3o2jFZzXQ", authDomain: "skola-jede-app.firebaseapp.com", projectId: "skola-jede-app", appId: "1:462736480998:web:a8b74c34c69af1552af927" }; // verejné údaje; chránia ich firebase/firestore.rules
  var TEXT = {
    cs: { save: "Uložit postup na víc zařízení", open: "Už mám účet, načíst postup", title: "Účet rodiče", field: "Účet",
      intro: "Postup zůstane uložený, i když vyměníte telefon nebo tablet. Heslo není potřeba.", mail: "Váš e-mail", send: "Poslat odkaz", sending: "Posílám…",
      sent: "Odkaz je na cestě na {m}. Otevřete ho na zařízení, kde se má číst. Když nepřijde, podívejte se do spamu.",
      privacy: "Uložíme jen e-mail, jméno nebo přezdívku dítěte, nastavení a postup ve čtení. Účet můžete kdykoli smazat.",
      again: "Pro jistotu ještě jednou zadejte e-mail, na který odkaz přišel.", confirm: "Přihlásit se", working: "Přihlašuji…",
      on: "Přihlášeno: {m}. Postup se ukládá sám.", out: "Odhlásit", del: "Smazat účet", delSure: "Opravdu smazat? Klepněte znovu", deleted: "Účet je smazaný. Postup zůstal jen v tomto zařízení.",
      relogin: "Pro smazání se prosím odhlaste, znovu přihlaste a zkuste to ještě jednou.",
      which: "Který postup chcete nechat?", whichSub: "Ten druhý se přepíše.", cloud: "Z účtu", local: "Z tohoto zařízení", days: "dní čtení: {n}",
      bad: "Odkaz už neplatí. Pošlete si prosím nový.", badMail: "Zkontrolujte prosím e-mail.", many: "Dnes už odešlo moc e-mailů. Zkuste to prosím zítra.", fail: "Nepovedlo se to. Zkontrolujte připojení a zkuste to znovu.", close: "Zavřít",
      guest: "Host", signed: "Přihlášeno", hi: "Jak chcete pokračovat?",
      hiText: "Jako host: postup zůstane jen v tomto telefonu.",
      hiSave: "S e-mailem: postup se uloží a najdete ho i jinde. Heslo není potřeba.",
      asGuest: "Pokračovat jako host", saveMail: "Uložit postup e-mailem", rules: "Info o GDPR", gdpr: "Ukládáme jen e-mail a postup. " },
    sk: { save: "Uložiť postup na viac zariadení", open: "Už mám účet, načítať postup", title: "Účet rodiča", field: "Účet",
      intro: "Postup zostane uložený, aj keď vymeníte telefón alebo tablet. Heslo netreba.", mail: "Váš e-mail", send: "Poslať odkaz", sending: "Posielam…",
      sent: "Odkaz je na ceste na {m}. Otvorte ho na zariadení, kde sa má čítať. Ak nepríde, pozrite sa do spamu.",
      privacy: "Uložíme len e-mail, meno alebo prezývku dieťaťa, nastavenia a postup v čítaní. Účet môžete kedykoľvek zmazať.",
      again: "Pre istotu ešte raz zadajte e-mail, na ktorý odkaz prišiel.", confirm: "Prihlásiť sa", working: "Prihlasujem…",
      on: "Prihlásené: {m}. Postup sa ukladá sám.", out: "Odhlásiť", del: "Zmazať účet", delSure: "Naozaj zmazať? Ťuknite znova", deleted: "Účet je zmazaný. Postup zostal len v tomto zariadení.",
      relogin: "Na zmazanie sa prosím odhláste, znova prihláste a skúste to ešte raz.",
      which: "Ktorý postup chcete nechať?", whichSub: "Ten druhý sa prepíše.", cloud: "Z účtu", local: "Z tohto zariadenia", days: "dní čítania: {n}",
      bad: "Odkaz už neplatí. Pošlite si prosím nový.", badMail: "Skontrolujte prosím e-mail.", many: "Dnes už odišlo priveľa e-mailov. Skúste to prosím zajtra.", fail: "Nepodarilo sa to. Skontrolujte pripojenie a skúste to znova.", close: "Zavrieť",
      guest: "Hosť", signed: "Prihlásené", hi: "Ako chcete pokračovať?",
      hiText: "Ako hosť: postup zostane len v tomto telefóne.",
      hiSave: "S e-mailom: postup sa uloží a nájdete ho aj inde. Heslo netreba.",
      asGuest: "Pokračovať ako hosť", saveMail: "Uložiť postup e-mailom", rules: "Info o GDPR", gdpr: "Ukladáme len e-mail a postup. " },
  };
  function t(k, v) { var s = (TEXT[A.lang()] || TEXT.cs)[k]; for (var x in v) s = s.replace("{" + x + "}", v[x]); return s; }
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function write(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* nic */ } }

  // me = { mail, uid, synced: čas poslednej zhody s účtom, copy: postup v čase tej zhody }
  var me = {}, user = null, fb = null, timer = 0, busy = false, asking = false, checked = false;
  try { me = JSON.parse(read(MINE) || "{}") || {}; } catch (e) { /* nic */ }
  function keep() { write(MINE, JSON.stringify(me)); }
  // Prihlásenie Firebase je spoločné pre celú adresu skolajede.cz (hlavná aj /dev/), záznam o ňom má každá zvlášť.
  function signedHere() {
    if (me.uid || me.signed) return true;
    return ["vlacek-v1-ucet", "skolajede-dev-ucet"].some(function (k) {
      try { var o = JSON.parse(read(k) || "{}") || {}; return !!(o.uid || o.signed); } catch (e) { return false; }
    });
  }

  function load() {
    if (!fb) fb = Promise.all([import(SDK + "app.js"), import(SDK + "auth.js"), import(SDK + "firestore-lite.js")]).then(function (m) {
      // initializeAuth bez popupRedirectResolver: getAuth na mobile najprv načíta skrytý iframe z firebaseapp.com
      // (pre prihlásenie cez Google okno/presmerovanie), čo zdržalo zobrazenie prihlásenia o niekoľko sekúnd.
      // Prihlasovací odkaz z e-mailu ho nepotrebuje; pri Google prihlásení ho treba odovzdať priamo signInWithPopup.
      var app = m[0].initializeApp(CONFIG), auth = m[1].initializeAuth(app, { persistence: [m[1].indexedDBLocalPersistence, m[1].browserLocalPersistence] });
      return { a: m[1], d: m[2], auth: auth, db: m[2].getFirestore(app) };
    }).catch(function (e) { fb = null; throw e; });
    return fb;
  }
  function valid(s) { try { var o = JSON.parse(s); return !!o && typeof o === "object" && typeof o.name === "string"; } catch (e) { return false; } }
  function remote(f) { // postup uložený v účte, alebo null
    return f.d.getDoc(f.d.doc(f.db, COLL, user.uid)).then(function (s) {
      if (!s.exists() || !valid(s.data().data)) return null;
      return { data: s.data().data, at: s.data().updated.toMillis() };
    });
  }
  function matched(data, at) { me.copy = data; me.synced = at; me.uid = user.uid; me.mail = user.email; keep(); }
  function take(r) { // prevziať postup z účtu; počas čítania počká, kým sa jazda skončí
    if (document.querySelector("#app.view-play")) return;
    matched(r.data, r.at); write(KEY, r.data); location.reload();
  }
  function push(f, expect) { // zapíše len vtedy, keď účet medzitým nezmenilo iné zariadenie
    var data = read(KEY), ref = f.d.doc(f.db, COLL, user.uid);
    return f.d.runTransaction(f.db, function (tx) {
      return tx.get(ref).then(function (s) {
        if ((s.exists() ? s.data().updated.toMillis() : 0) !== expect) throw new Error("conflict");
        tx.set(ref, { data: data, updated: f.d.serverTimestamp() });
      });
    }).then(function () { return remote(f); }).then(function (r) { if (r) matched(r.data, r.at); });
  }
  function sync() {
    if (!user || busy || asking) return Promise.resolve();
    busy = true;
    return load().then(function (f) {
      return remote(f).then(function (r) {
        var mine = read(KEY), same = me.uid === user.uid;
        if (!r) return mine ? push(f, 0) : null;
        if (!mine) return take(r);
        if (mine === r.data) return matched(r.data, r.at);
        if (same && r.at === me.synced) return push(f, r.at);
        if (same && mine === me.copy) return take(r);
        if (!document.querySelector("#app.view-play")) ask(r, mine);
      });
    }).catch(function (e) { /* bez pripojenia sa uloží nabudúce */ }).then(function () { busy = false; });
  }

  // ---------- okno ----------
  var dlg = document.createElement("dialog"), body;
  dlg.id = "ucet"; document.body.appendChild(dlg);
  function ev(name, data) { document.dispatchEvent(new CustomEvent("appka:event", { detail: { name: name, data: data || {} } })); } // pre web/analytika.js, bez e-mailu
  function rulesLink() { // drobný riadok hneď pod e-mailom, odkaz na zásady (web/zasady.html) v novej karte
    var p = el("p", "ucet-rules", t("gdpr")), a = el("a", "", t("rules"));
    a.href = "zasady.html"; a.target = "_blank"; a.rel = "noopener"; p.appendChild(a); body.appendChild(p);
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function open(build, title) {
    dlg.textContent = ""; body = el("form", "ucet-form"); body.noValidate = true; dlg.appendChild(body);
    body.appendChild(el("h2", "", title || t("title"))); build(body);
    if (!dlg.open) dlg.showModal();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); // žiadny rámček fokusu na prvom tlačidle
  }
  function button(text, cls, fn) { var b = el("button", "btn " + cls, text); b.type = "button"; b.addEventListener("click", function () { fn(b); }); body.appendChild(b); return b; }
  function note(text) { var p = el("p", "help", text); p.setAttribute("role", "status"); body.appendChild(p); return p; }
  function closer() { button(t("close"), "ghost", function () { dlg.close(); }); }
  function fail(e) {
    var c = (e && e.code) || "";
    return t(/invalid-email|missing-email/.test(c) ? "badMail" : /quota|too-many/.test(c) ? "many" : /action-code/.test(c) ? "bad" : "fail");
  }
  function mailForm(intro, label, run) {
    open(function (b) {
      b.appendChild(el("p", "", intro));
      var l = el("label", "field"), i = el("input", "ucet-mail"); l.appendChild(el("span", "", t("mail")));
      i.type = "email"; i.autocomplete = "email"; i.value = me.mail || ""; l.appendChild(i); b.appendChild(l); rulesLink();
      var go = el("button", "btn primary", label), msg; go.type = "submit"; b.appendChild(go);
      msg = note(""); closer();
      b.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var m = i.value.trim();
        if (!/^\S+@\S+\.\S+$/.test(m)) { msg.textContent = t("badMail"); i.focus(); return; }
        go.disabled = true; go.textContent = t("sending"); msg.textContent = "";
        run(m).catch(function (e) { msg.textContent = fail(e); go.disabled = false; go.textContent = label; });
      });
    });
  }
  function signInForm() {
    mailForm(t("intro"), t("send"), function (m) {
      return load().then(function (f) {
        f.auth.languageCode = A.lang();
        return f.a.sendSignInLinkToEmail(f.auth, m, { url: location.origin + location.pathname, handleCodeInApp: true });
      }).then(function () { me.mail = m; keep(); open(function (b) { b.appendChild(el("p", "ucet-plain", t("sent", { m: m }))); closer(); }); });
    });
  }
  function account() {
    // ťuknutie skôr, než Firebase potvrdí prihlásenie: počká sa naň (inak by sa ukázalo prihlásenie hosťa)
    if (!user && !checked && signedHere()) return load().then(function (f) { return f.auth.authStateReady().then(function () { user = f.auth.currentUser; checked = true; place(); account(); }); }).catch(signInForm);
    if (!user) return signInForm();
    open(function (b) {
      b.appendChild(el("p", "ucet-plain", t("on", { m: user.email || "" })));
      button(t("out"), "ghost", function () { load().then(function (f) { return f.a.signOut(f.auth); }).then(function () { me = { mail: me.mail }; keep(); dlg.close(); place(); }); });
      var armed = false;
      button(t("del"), "ghost danger", function (x) {
        if (!armed) { armed = true; x.textContent = t("delSure"); return; }
        x.disabled = true;
        load().then(function (f) {
          // Firebase dovolí zmazať účet len krátko po prihlásení; overiť to treba skôr, než sa zmaže postup.
          if (Date.now() - Date.parse(user.metadata.lastSignInTime) > 4 * 60000) throw { relogin: true };
          clearTimeout(timer); busy = true;
          return f.d.deleteDoc(f.d.doc(f.db, COLL, user.uid)).then(function () { return f.a.deleteUser(user); });
        }).then(function () { me = {}; keep(); ev("ucet-smazan"); open(function (d) { d.appendChild(el("p", "", t("deleted"))); closer(); }); })
          .catch(function (e) { note(e.relogin ? t("relogin") : fail(e)); }).then(function () { busy = false; });
      });
      closer();
    });
  }
  function ask(r, mine) { // na oboch miestach je iný postup: rozhodne rodič
    asking = true;
    function label(k, s) { var o = JSON.parse(s); return t(k) + ": " + (o.name || "?") + ", " + t("days", { n: (o.days || []).length }); }
    open(function (b) {
      b.appendChild(el("p", "", t("which") + " " + t("whichSub")));
      button(label("cloud", r.data), "primary", function () { asking = false; dlg.close(); take(r); });
      button(label("local", mine), "ghost", function () { asking = false; dlg.close(); load().then(function (f) { return push(f, r.at); }).catch(function () { sync(); }); });
    });
  }
  dlg.addEventListener("close", function () { asking = false; });
  function firstVisit() { // prvá návšteva bez uloženého postupu: host, alebo účet len s e-mailom
    me.seen = true; keep();
    open(function (b) {
      b.appendChild(el("p", "", t("hiText")));
      b.appendChild(el("p", "", t("hiSave")));
      // Súhlas so štatistikou (web/analytika.js, rodič 20. 12. 2026): nezaškrtnuté, platí po ťuknutí na jedno z tlačidiel.
      var st = window.STATISTIKY, box = null;
      if (st && st.choice() == null) {
        var l = el("label", "stat-check"); box = el("input"); box.type = "checkbox";
        var tx = el("span", "", st.text("check") + " "); l.appendChild(box); l.appendChild(tx); b.appendChild(l);
        var m = st.more(); m.addEventListener("click", function (e) { e.stopPropagation(); }); tx.appendChild(m); // odkaz nezaškrtne pole
      }
      function agree() { if (box) st.set(box.checked, "uvitani"); }
      button(t("asGuest"), "primary", function () { agree(); ev("uvitani", { volba: "host" }); dlg.close(); });
      button(t("saveMail"), "ghost", function () { agree(); ev("uvitani", { volba: "email" }); signInForm(); });
    }, t("hi"));
  }

  // ---------- tlačidlá v appke ----------
  function link(where, text) {
    if (!where || where.querySelector(".ucet-link")) return;
    var b = el("button", "btn link ucet-link", text); b.type = "button"; b.addEventListener("click", account); where.appendChild(b);
  }
  function badge() { // okrúhly avatar hore vpravo na úvode: prvé písmeno e-mailu, alebo sivá postavička pre hosťa
    var bar = document.querySelector("#app.view-home .topbar");
    if (!bar || bar.querySelector(".ucet-badge")) return;
    // Kým Firebase neodpovie, ukáže sa rovno posledný prihlásený e-mail z tohto prehliadača (nečaká sa na sieť).
    var was = me.signed === undefined ? me.uid : me.signed; // "" = naposledy odhlásený
    var mail = user ? user.email : !checked && was && me.mail ? me.mail : "";
    var b = el("button", "icon-btn ucet-badge" + (mail || user ? " on" : "")); b.type = "button";
    b.setAttribute("aria-label", mail || user ? t("on", { m: mail || "" }) : t("guest"));
    if (mail || user) b.textContent = (mail || "?").charAt(0).toUpperCase();
    else b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="4" fill="currentColor"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" fill="currentColor"/></svg>';
    b.addEventListener("click", account);
    bar.appendChild(b);
  }
  function place() {
    var old = document.querySelector(".ucet-badge"); if (old) old.remove();
    badge();
    link(document.querySelector(".welcome"), t("open"));
    if (!user) link(document.querySelector(".win"), t("save"));
    var s = document.getElementById("s-account"); s.hidden = false; s.textContent = "";
    s.appendChild(el("span", "", t("field")));
    var b = el("button", "btn ghost", user ? t("title") : t("save")); b.type = "button"; b.addEventListener("click", account); s.appendChild(b);
  }

  document.addEventListener("appka:render", function () { place(); if (user && !document.querySelector("#app.view-play") && read(KEY) !== me.copy) later(); });
  document.addEventListener("appka:save", later);
  function later() { if (user) { clearTimeout(timer); timer = setTimeout(sync, 3000); } }
  document.addEventListener("visibilitychange", function () { if (user && (!document.hidden || read(KEY) !== me.copy)) sync(); });

  function watch() { load().then(function (f) { f.a.onAuthStateChanged(f.auth, function (u) {
    // me.signed = kto je v tomto prehliadači prihlásený, aj keď sa postup ešte nezladil (napr. čaká sa na voľbu rodiča)
    user = u; checked = true; if (u) { me.signed = u.uid; me.mail = u.email; } else me.signed = ""; keep(); place(); if (u) sync();
  }); }).catch(function () { /* offline */ }); }
  place();
  var href = location.href;
  if (/[?&]mode=signIn/.test(href) && /[?&]oobCode=/.test(href)) { // príchod z odkazu v e-maile
    history.replaceState(null, "", location.pathname);
    var enter = function (m) {
      return load().then(function (f) { return f.a.signInWithEmailLink(f.auth, m, href); }).then(function () { me.mail = m; keep(); ev("ucet-prihlasen"); if (dlg.open) dlg.close(); watch(); });
    };
    // Rodič často otvára appku znova tým istým odkazom z e-mailu. Kto je už prihlásený, okno nevidí:
    // starý odkaz sa ticho ignoruje (inak by hlásil „odkaz už neplatí“ a ponúkal prihlásenie).
    load().then(function (f) { return f.auth.authStateReady().then(function () { return f.auth.currentUser; }); }).catch(function () { return null; }).then(function (u) {
      if (u) return watch();
      if (me.mail) {
        open(function (b) { b.appendChild(el("p", "", t("working"))); });
        enter(me.mail).catch(function (e) { open(function (b) { b.appendChild(el("p", "", fail(e))); button(t("send"), "primary", signInForm); closer(); }); });
      } else mailForm(t("again"), t("confirm"), enter);
    });
  } else if (signedHere()) watch();
  else if (!me.seen && document.querySelector("#app.view-welcome")) firstVisit();
  else if (!me.seen && document.querySelector("#app.view-intro")) // „Vítejte!“ až po úvodných kartách
    document.addEventListener("intro-done", function () { if (!me.seen && document.querySelector("#app.view-welcome")) firstVisit(); });
})();
