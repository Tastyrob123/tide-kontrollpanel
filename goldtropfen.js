/* Goldtropfen · der goldene Knopf fliesst als zähe Goldmasse von Knopf zu Knopf (Robert 05.12.2026: «so richtig elegant überfließen …
   diese schwarze Masse, wenn die sich so bewegt … dass sich das so richtig über das andere einnimmt»). Vorlage für alle neun Werkzeuge.
   Aufruf: goldTropfen(leiste, auswahlSelektor[, schluessel])
     leiste           Element mit den Knöpfen (position:relative), z. B. document.querySelector('nav.reiter')
     auswahlSelektor  der gewählte Knopf darin, z. B. 'button.an'
     schluessel       freiwillig: Name der Leiste, wenn das Werkzeug die Leiste bei jedem Wechsel neu zeichnet (neues Element). Die neue Leiste
                      übernimmt dann Lage und Flug der alten und fliesst von dort weiter.
   Der Knopf ist ein <span class="nl-knopf"> als erstes Kind der Leiste; Gold, Kreuzschraffur und Schatten kommen aus dem CSS (Ruhezustand unverändert).
   Bewegung: aus dem alten Knopf wächst ein zäher Strang zum neuen Knopf, sein Kopf legt sich über ihn und füllt ihn von der Seite her aus;
   der alte Knopf läuft in den Strang nach, bis alles im neuen Knopf sitzt. Die Masse hängt immer zusammen: der Strang ist eine glatte Form, in der Mitte
   weich eingeschnürt, je länger, desto dünner (wie zäher Sirup, ohne harte Kante). Die Form wird je Bild als SVG-Pfad gezeichnet und als
   clip-path auf den Knopf gelegt, Gold und Schraffur liegen darunter und bleiben scharf. 640 ms (Robert 05.12.2026: «zu langsam, vorher war es besser», dann «noch ein kleines bisschen schneller»), gleichmässig an- und auslaufend
   (Kosinus), ohne Federn, ohne Überschwingen. Ein neuer Klick fliesst aus der jetzigen Lage und mit der jetzigen Geschwindigkeit weiter.
   Leisten auf zwei Zeilen: der Strang läuft schräg zur anderen Zeile. Bewegung reduziert: der Knopf springt.
   Mehrfacher Aufruf auf derselben Leiste ist erlaubt: er misst nur neu. */
(function () {
  'use strict';
  if (window.goldTropfen) return;
  var ruhig = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var DAUER = 640, KOPF0 = 0.62;
  /* Zeitfenster je Grösse (Anteil der Dauer): Kopf vorne (hl), Kopf Länge (hw, der Tropfen bleibt kompakt und füllt den neuen Knopf erst am Ende von der Seite her aus), Kopf Mitte senkrecht (hy), Kopf Höhe (hh),
     Rest hinten (tt), Rest vorne (tf), Rest Mitte senkrecht (ty), Rest Höhe (th) */
  var FE = { hl: [0, 0.72], hw: [0.4, 1], hy: [0, 0.72], hh: [0.16, 0.74], tt: [0.3, 1], tf: [0.12, 0.94], ty: [0.3, 1], th: [0, 1] };
  var GR = ['hl', 'hw', 'hy', 'hh', 'tt', 'tf', 'ty', 'th'];
  var aktiv = [], bild = 0, vorher = 0, ERBE = {};

  function E(x) { return x <= 0 ? 0 : x >= 1 ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * x); }
  function phi(s) { return s >= 1 ? 0 : s <= 0 ? 0 : s * (1 - s) * (1 - s); }   // trägt die Geschwindigkeit beim Abflug weich aus (Hermite)
  function wert(f, k, s) { var w = FE[k]; return f.a[k] + f.v[k] * (DAUER / 1000) * phi(s) + (f.z[k] - f.a[k]) * E((s - w[0]) / (w[1] - w[0])); }
  function werte(f, s) { var o = {}; GR.forEach(function (k) { o[k] = wert(f, k, s); }); return o; }
  function tempo(f, s) {   // px je Sekunde
    var o = {}, e = 0.004; GR.forEach(function (k) { o[k] = s >= 1 ? 0 : (wert(f, k, s + e) - wert(f, k, Math.max(0, s - e))) / ((s + e - Math.max(0, s - e)) * DAUER / 1000); }); return o;
  }

  function mass(b) { return { l: b.offsetLeft, r: b.offsetLeft + b.offsetWidth, t: b.offsetTop, u: b.offsetTop + b.offsetHeight }; }
  function gleich(a, b) { return a && b && a.l === b.l && a.r === b.r && a.t === b.t && a.u === b.u; }

  /* Ruhelage als Ausgang eines Flugs: der Rest ist der ganze Knopf, der Kopf ein kleiner Tropfen innen am vorderen Ende (unsichtbar) */
  function ausRuhe(z, d) {
    var h = z.u - z.t, hh = h * KOPF0, lead = d > 0 ? z.r : z.l, cy = (z.t + z.u) / 2;
    return { hl: lead, hw: hh, hy: cy, hh: hh, tt: d > 0 ? z.l : z.r, tf: lead, ty: cy, th: h };
  }
  function ziel(z, d) {
    var h = z.u - z.t, cy = (z.t + z.u) / 2, tt = d > 0 ? z.l : z.r;
    return { hl: d > 0 ? z.r : z.l, hw: z.r - z.l, hy: cy, hh: h, tt: tt, tf: tt + d * Math.min(h, z.r - z.l), ty: cy, th: h };
  }
  /* Richtung kehrt: Kopf und Rest tauschen (über die Kanten, gilt für Lage und Geschwindigkeit, beides linear) */
  function tausch(o, d0, d1) {
    var hb = o.hl - d0 * o.hw;
    return { hl: o.tt, hw: d1 * (o.tt - o.tf), hy: o.ty, hh: o.th, tt: o.hl, tf: hb, ty: o.hy, th: o.hh };
  }

  function rechteck(a, b, cy, h) {
    var x0 = Math.min(a, b), x1 = Math.max(a, b); h = Math.max(0.5, h);
    if (x1 - x0 < h) { var m = (x0 + x1) / 2; x0 = m - h / 2; x1 = m + h / 2; }
    return { x0: x0, x1: x1, y0: cy - h / 2, y1: cy + h / 2 };
  }
  function f1(n) { return Math.round(n * 10) / 10; }
  function rund(q, R, ox, oy) {   // abgerundetes Rechteck, im Uhrzeigersinn
    var w = q.x1 - q.x0, h = q.y1 - q.y0, r = Math.min(R, h / 2, w / 2), x = q.x0 - ox, y = q.y0 - oy;
    return 'M' + f1(x + r) + ' ' + f1(y) + 'H' + f1(x + w - r) + 'A' + f1(r) + ' ' + f1(r) + ' 0 0 1 ' + f1(x + w) + ' ' + f1(y + r) + 'V' + f1(y + h - r)
      + 'A' + f1(r) + ' ' + f1(r) + ' 0 0 1 ' + f1(x + w - r) + ' ' + f1(y + h) + 'H' + f1(x + r) + 'A' + f1(r) + ' ' + f1(r) + ' 0 0 1 ' + f1(x) + ' ' + f1(y + h - r)
      + 'V' + f1(y + r) + 'A' + f1(r) + ' ' + f1(r) + ' 0 0 1 ' + f1(x + r) + ' ' + f1(y) + 'Z';
  }

  function zeichne(s) {
    var o = s.o, d = s.d, R = s.R, k = s.k.style;
    var H = rechteck(o.hl, o.hl - d * o.hw, o.hy, o.hh), T = rechteck(o.tt, o.tf, o.ty, o.th);
    var x0 = Math.floor(Math.min(H.x0, T.x0)), y0 = Math.floor(Math.min(H.y0, T.y0)), x1 = Math.ceil(Math.max(H.x1, T.x1)), y1 = Math.ceil(Math.max(H.y1, T.y1));
    var p = rund(T, R, x0, y0) + rund(H, R, x0, y0);
    /* Strang vom vorderen Ende des Rests zum hinteren Ende des Kopfs: Kreise dicht an dicht, in der Mitte dünner, je länger, desto dünner (Sirup) */
    var rt = Math.min((T.y1 - T.y0) / 2, (T.x1 - T.x0) / 2), rh = Math.min((H.y1 - H.y0) / 2, (H.x1 - H.x0) / 2);
    var px = (d > 0 ? T.x1 : T.x0) - d * rt, py = o.ty, qx = (d > 0 ? H.x0 : H.x1) + d * rh, qy = o.hy;
    var len = Math.sqrt((qx - px) * (qx - px) + (qy - py) * (qy - py));
    if (len > 0.5) {
      /* Umriss des Strangs als eine glatte Linie: oben hin, unten zurück (gleicher Umlaufsinn wie die Rechtecke, die Flächen verschmelzen) */
      var hm = Math.max(rt, rh) * 2, zieh = Math.min(0.72, 0.8 * len / (len + 1.8 * hm)), ax = (qx - px) / len, ay = (qy - py) / len, nx = ay, ny = -ax, N = 40, oben = [], unten = [];
      for (var i = 0; i <= N; i++) {
        var u = i / N, sn = Math.sin(Math.PI * u), r = (rt + (rh - rt) * u) * (1 - zieh * sn * sn), mx = px + (qx - px) * u - x0, my = py + (qy - py) * u - y0;
        oben.push(f1(mx + nx * r) + ' ' + f1(my + ny * r)); unten.unshift(f1(mx - nx * r) + ' ' + f1(my - ny * r));
      }
      p += 'M' + oben.join('L') + 'L' + unten.join('L') + 'Z';
    }
    k.transform = 'translate3d(' + x0 + 'px,' + y0 + 'px,0)';
    k.width = (x1 - x0) + 'px'; k.height = (y1 - y0) + 'px';
    k.borderRadius = '0'; k.clipPath = k.webkitClipPath = 'path("' + p + '")';
  }

  function ruhe(s) {
    var z = s.z, k = s.k.style;
    s.flug = null; s.o = null;
    k.clipPath = k.webkitClipPath = ''; k.borderRadius = s.R + 'px';
    k.transform = 'translate3d(' + z.l + 'px,' + z.t + 'px,0)'; k.width = (z.r - z.l) + 'px'; k.height = (z.u - z.t) + 'px';
    var i = aktiv.indexOf(s); if (i > -1) aktiv.splice(i, 1);
  }

  /* nach echter Zeit: 640 ms bleiben auch unter Last 640 ms (Robert 05.12.2026), nichts hängt nach */
  function schritt(s, dt) {
    s.flug.el += dt;
    var sl = s.flug.el / DAUER;
    if (sl >= 1) { ruhe(s); return; }
    s.o = werte(s.flug, sl); zeichne(s);
  }
  function lauf(jetzt) {
    var dt = Math.max(0, jetzt - vorher); vorher = jetzt;
    aktiv.slice().forEach(function (s) { if (s.k.isConnected) schritt(s, dt); });
    bild = aktiv.length ? requestAnimationFrame(lauf) : 0;
  }
  function an(s) { if (aktiv.indexOf(s) < 0) aktiv.push(s); if (!bild) { vorher = performance.now(); bild = requestAnimationFrame(lauf); } }

  function fliege(s, z) {
    var alt = s.flug, a, v, d;
    if (alt) {
      var sl = Math.min(1, alt.el / DAUER); a = werte(alt, sl); v = tempo(alt, sl);
      var mitte = (2 * a.hl - s.d * a.hw + a.tt + a.tf) / 4, dx = (z.l + z.r) / 2 - mitte;
      d = Math.abs(dx) < 0.5 ? s.d : dx > 0 ? 1 : -1;
      if (d !== s.d) { a = tausch(a, s.d, d); v = tausch(v, s.d, d); }
    } else {
      var dx2 = (z.l + z.r - s.z.l - s.z.r) / 2;
      d = Math.abs(dx2) < 0.5 ? (s.d || 1) : dx2 > 0 ? 1 : -1;
      a = ausRuhe(s.z, d); v = {}; GR.forEach(function (k) { v[k] = 0; });
    }
    s.d = d; s.z = z;
    s.flug = { el: 0, a: a, v: v, z: ziel(z, d) };
    s.o = a; zeichne(s); an(s);
  }

  function setze(s) {
    if (!s.leiste.isConnected || !s.leiste.offsetWidth) return;   // Leiste gerade umgehängt oder verborgen: Lage behalten, danach weiterfliessen
    var b = s.leiste.querySelector(s.sel);
    if (!b || !b.offsetWidth) { s.k.style.opacity = '0'; s.b = null; s.gezeigt = false; s.flug = null; var i = aktiv.indexOf(s); if (i > -1) aktiv.splice(i, 1); return; }
    var z = mass(b);
    s.R = parseFloat(getComputedStyle(b).borderTopLeftRadius) || 18;
    s.R = Math.min(s.R, (z.u - z.t) / 2);
    s.k.style.opacity = '1';
    if (gleich(s.z, z)) { s.b = b; if (!s.flug) ruhe(s); return; }   // schon dort oder auf dem Weg dorthin
    if (!s.gezeigt || ruhig.matches || b === s.b || !s.z) { s.b = b; s.z = z; s.gezeigt = true; ruhe(s); return; }   // erster Auftritt, ruhig, oder nur die Leiste hat sich verschoben
    s.b = b; fliege(s, z);
  }

  window.goldTropfen = function (leiste, sel, schluessel) {
    if (!leiste) return null;
    if (leiste.__goldTropfen) { leiste.__goldTropfen.sel = sel; setze(leiste.__goldTropfen); return leiste.__goldTropfen; }
    var k = leiste.querySelector(':scope > .nl-knopf');
    if (!k) { k = document.createElement('span'); k.className = 'nl-knopf'; k.setAttribute('aria-hidden', 'true'); leiste.insertBefore(k, leiste.firstChild); }
    k.getAnimations && k.getAnimations().forEach(function (x) { x.cancel(); });
    k.style.left = '0'; k.style.top = '0'; k.style.willChange = 'transform'; k.style.contain = 'layout size style';
    var s = { leiste: leiste, sel: sel, k: k, z: null, b: null, R: 18, d: 1, flug: null, o: null, gezeigt: false };
    var alt = schluessel && ERBE[schluessel];
    if (alt && alt.leiste !== leiste) {   // neu gezeichnete Leiste: Lage und Flug der alten übernehmen
      s.z = alt.z; s.b = alt.b; s.R = alt.R; s.d = alt.d; s.flug = alt.flug; s.gezeigt = alt.gezeigt;
      var i = aktiv.indexOf(alt); if (i > -1) aktiv.splice(i, 1);
      alt.flug = null;
    }
    if (schluessel) ERBE[schluessel] = s;
    leiste.__goldTropfen = s;
    var plan = 0, los = function () { if (!plan) plan = requestAnimationFrame(function () { plan = 0; setze(s); }); };
    new MutationObserver(los).observe(leiste, { attributes: true, attributeFilter: ['class', 'hidden'], subtree: true, childList: true });
    if (window.ResizeObserver) new ResizeObserver(los).observe(leiste);
    setze(s);
    if (s.flug) { schritt(s, 0); if (s.flug) an(s); }   // übernommener Flug: gleich im ersten Bild an der richtigen Stelle
    else if (s.z && s.gezeigt) ruhe(s);
    return s;
  };
})();
