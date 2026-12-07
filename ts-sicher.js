/* Sicherung für jedes Werkzeug, das online ohne Server läuft (Baustein seit 02.12.2026, Pflicht für jedes Werkzeug und jedes neue Kleid).
   Robert 02.12.2026: «Ich akzeptiere es nicht ein einziges Mal mehr irgendwo zu einer Zeit, dass ein Tool beim Kunden nicht angezeigt wird
   oder noch viel schlimmer, in der Präsentation bei Anna nicht angezeigt wird.»
   Auslöser: Angelina Strelow, Termin 29.11.2026, «Tischkarten & Menü» öffnete sich bei Anna (Safari) nicht.

   Alle Demos unter tastyrob123.github.io teilen sich EINEN Browser-Speicher (rund 5 MB). Ist er voll, gesperrt (Safari, privates Fenster,
   Rahmen einer anderen Seite) oder hängt IndexedDB, darf das Werkzeug trotzdem nie hängen bleiben. Darum:

   TS_SICHER.speicher(praefix, {platz})  Speicher mit derselben Bedienung wie localStorage (getItem, setItem, removeItem, key, length).
       Wahrheit liegt im Arbeitsspeicher; localStorage ist nur Ablage. Schlägt das Ablegen fehl (voll, gesperrt), läuft das Werkzeug
       ohne Unterbrechung weiter, nur nicht über das Neuladen hinaus, und der halbe Stand in der Ablage wird geräumt, damit beim
       nächsten Öffnen wieder sauber die Beispiele stehen. Wirft nie.
       platz(): darf ältere Fassungen wegräumen, bevor aufgegeben wird; gibt true zurück, solange es etwas weggeräumt hat.
   TS_SICHER.mitFrist(versprechen, ms, ersatz)  wartet höchstens ms, dann geht es mit dem Ersatz weiter (gegen hängendes IndexedDB in Safari).
   TS_SICHER.melden(text, mehr)  schickt einen Fehler an den Fehler-Kanal (Roberts Mac mailt ihn sofort, ~/Dienste/_Melder/fehler/).
       Still bei Prüfprogrammen (navigator.webdriver), ausser die Adresse trägt ?probe. Jeder Text nur einmal je Seite.
   TS_SICHER.wache({tuer, zuruecksetzen})  sieht beim Start nach, ob das Werkzeug seine Fehler-Tür («… startet nicht.») zeigt.
       Wenn ja: meldet es, setzt die Beispiele zurück und lädt die Seite EINMAL neu (Adresse mit ts_frisch=1, nie eine Schleife).

   Einbau: <script src=".../ts-sicher.js"></script> als erstes Skript jeder Werkzeug-Seite, vor demo.js. */
(function () {
  'use strict';
  if (window.TS_SICHER) return;
  var KANAL = 'https://ntfy.sh/tasty-fehler-a01deab72d92180303fc';
  var adresse = location.search || '';
  var probe = /[?&]probe\b/.test(adresse);
  var gemeldet = {}, anzahl = 0;
  var zustand = { ablage: 'ja', grund: '' };   // ja | nur-hier (Ablage voll oder gesperrt)

  function melden(text, mehr) {
    text = String(text || '').slice(0, 600);
    if (!text || gemeldet[text] || anzahl >= 6) return;
    gemeldet[text] = 1; anzahl++;
    try { console.warn('[TS_SICHER] ' + text); } catch (e) { /* */ }
    if (navigator.webdriver && !probe) return;
    var ua = navigator.userAgent, tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { /* */ }
    var d = { art: 'fehler', text: text, seite: location.href.slice(0, 300), titel: document.title.slice(0, 120), zeit: new Date().toISOString(),
      browser: ua.slice(0, 200), tz: tz, bi: screen.width + 'x' + screen.height, ablage: zustand.ablage + (zustand.grund ? ' (' + zustand.grund + ')' : ''),
      rahmen: window.top !== window ? 1 : 0, pr: probe ? 1 : 0 };
    if (mehr) for (var k in mehr) d[k] = String(mehr[k]).slice(0, 600);
    try {
      var s = JSON.stringify(d);
      if (!(navigator.sendBeacon && navigator.sendBeacon(KANAL, s))) fetch(KANAL, { method: 'POST', body: s, keepalive: true, mode: 'cors' }).catch(function () { /* */ });
    } catch (e) { /* */ }
  }

  function speicher(praefix, opt) {
    opt = opt || {};
    var MEM = Object.create(null), LS = null, aus = false;
    try {
      LS = window.localStorage;
      var t = praefix + '__probe'; LS.setItem(t, '1'); LS.removeItem(t);
    } catch (e) {
      // gesperrt oder schon voll: lesen geht vielleicht noch, schreiben nicht
      zustand.ablage = 'nur-hier'; zustand.grund = (e && e.name) || 'gesperrt';
      try { if (LS && LS.length >= 0) { /* lesbar */ } else LS = null; } catch (x) { LS = null; }
      aus = true;
    }
    if (LS) {
      try {
        for (var i = 0; i < LS.length; i++) { var k = LS.key(i); if (k && k.indexOf(praefix) === 0) MEM[k] = LS.getItem(k); }
      } catch (e) { LS = null; aus = true; }
    }
    function raeumen() {   // halben Stand aus der Ablage nehmen: beim nächsten Öffnen kommen wieder sauber die Beispiele
      if (!LS) return;
      try {
        var weg = [];
        for (var i = 0; i < LS.length; i++) { var k = LS.key(i); if (k && k.indexOf(praefix) === 0) weg.push(k); }
        weg.forEach(function (k) { LS.removeItem(k); });
      } catch (e) { /* */ }
    }
    function aufgeben(e) {
      if (aus) return;
      aus = true; zustand.ablage = 'nur-hier'; zustand.grund = (e && e.name) || 'voll';
      raeumen();
    }
    function ablegen(k, v) {
      if (aus || !LS) return;
      for (var n = 0; n < 60; n++) {
        try { LS.setItem(k, v); return; } catch (e) {
          var weiter = false;
          try { weiter = !!(opt.platz && opt.platz()); } catch (x) { weiter = false; }
          if (!weiter) { aufgeben(e); return; }
        }
      }
      aufgeben({ name: 'voll' });
    }
    var api = {
      getItem: function (k) { k = String(k); return k in MEM ? MEM[k] : null; },
      setItem: function (k, v) { k = String(k); v = String(v); MEM[k] = v; ablegen(k, v); },
      removeItem: function (k) { k = String(k); delete MEM[k]; if (LS && !aus) { try { LS.removeItem(k); } catch (e) { /* */ } } },
      key: function (i) { return Object.keys(MEM)[i] || null; },
      // ältere Fassung wegräumen, ohne erneut platz() auszulösen
      still: function (k, v) { k = String(k); v = String(v); MEM[k] = v; if (LS && !aus) { try { LS.setItem(k, v); } catch (e) { /* */ } } },
      alle: function () { return Object.keys(MEM); },
      leeren: function () { Object.keys(MEM).forEach(function (k) { if (k.indexOf(praefix) === 0) delete MEM[k]; }); raeumen(); },
      dauerhaft: function () { return !aus; }
    };
    Object.defineProperty(api, 'length', { get: function () { return Object.keys(MEM).length; } });
    return api;
  }

  function mitFrist(p, ms, ersatz) {
    return new Promise(function (ok) {
      var fertig = false;
      var uhr = setTimeout(function () { if (!fertig) { fertig = true; ok(ersatz); } }, ms);
      Promise.resolve(p).then(function (x) { if (!fertig) { fertig = true; clearTimeout(uhr); ok(x); } },
        function () { if (!fertig) { fertig = true; clearTimeout(uhr); ok(ersatz); } });
    });
  }

  // Fehler-Tür sichtbar? Jede Tür der Werkzeuge sagt «… startet nicht.»
  function tuerOffen() {
    var kand = document.querySelectorAll('#tuer, .tuer, .start-tuer, .ti-tuer, [role="alert"]');
    for (var i = 0; i < kand.length; i++) {
      var el = kand[i];
      if (el.hidden || !/startet nicht/.test(el.textContent || '')) continue;
      var r = el.getBoundingClientRect(), st = getComputedStyle(el);
      if (r.width > 0 && r.height > 0 && st.visibility !== 'hidden' && st.display !== 'none') return (el.textContent || '').replace(/\s+/g, ' ').trim();
    }
    return '';
  }

  function wache(o) {
    o = o || {};
    var frisch = /[?&]ts_frisch=1\b/.test(adresse), los = Date.now(), fertig = false;
    function pruefen() {
      if (fertig) return;
      var t = (o.tuer || tuerOffen)();
      if (t) {
        fertig = true;
        melden((frisch ? 'Tür nach Neustart: ' : 'Tür beim Start: ') + t.slice(0, 300));
        if (frisch || !o.zuruecksetzen) return;
        Promise.resolve().then(o.zuruecksetzen).catch(function () { /* */ }).then(function () {
          var u = new URL(location.href); u.searchParams.set('ts_frisch', '1'); location.replace(u.toString());
        });
        return;
      }
      if (Date.now() - los < 25000) setTimeout(pruefen, 500);
      else if (frisch) {   // nach dem Neustart wieder die gewohnte Adresse
        try { var u = new URL(location.href); u.searchParams.delete('ts_frisch'); history.replaceState(history.state, '', u.toString()); } catch (e) { /* */ }
      }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pruefen); else pruefen();
  }

  window.addEventListener('error', function (ev) {
    if (ev.target && ev.target !== window) return;
    melden('Skriptfehler: ' + (ev.message || '?'), { wo: (ev.filename || '') + ':' + (ev.lineno || '') });
  });

  window.TS_SICHER = { speicher: speicher, mitFrist: mitFrist, melden: melden, wache: wache, tuerOffen: tuerOffen, zustand: zustand };
})();
