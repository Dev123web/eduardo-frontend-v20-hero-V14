/* BORDI DI SALSA: le onde rosse (.onda) cambiano forma con lo scroll, come nel sito di riferimento: il bordo e' quasi regolare (ampiezza di pochi pixel)
   ma due onde sovrapposte, una che avanza e una che torna indietro con lo scroll, lo fanno scorrere e deformare; piu' una deriva lentissima.
   Come: ogni <path> viene ridisegnato a ogni frame (solo mentre l'onda e' visibile) da una funzione y(x), poi ammorbidito.
   Le colate che scendono dal bordo sono nel codice ma spente (COLATE = 0): erano troppo marcate.
   Il disegno nel markup resta il ripiego (senza JS e con prefers-reduced-motion le onde restano esattamente quelle). Nessuna dipendenza da GSAP. */
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var els = [].slice.call(document.querySelectorAll('.onda[data-colata]'));
  if (!els.length) return;

  var COLATE = 0;   /* colate verso il basso: 0 = spente (come nel sito di riferimento, solo bordo che ondeggia); 4-6 per riaccenderle */
  var W = 1440, STEP = 4, TWO_PI = Math.PI * 2;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }   /* easeOutCubic: la colata parte decisa e rallenta in fondo */
  function rnd(n, i, k) { var s = Math.sin(n * 12.9898 + i * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); }

  var onde = [];
  els.forEach(function (el, n) {
    var svg = el.querySelector('svg'), path = svg && svg.querySelector('path'); if (!path) return;
    var giu = el.getAttribute('data-colata') === 'giu';
    var o = { el: el, svg: svg, path: path, n: n, giu: giu, H: 90, p: 0, visibile: false, drips: [] };
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + o.H);
    if (giu) {
      var quante = COLATE;
      for (var i = 0; i < quante; i++) {
        o.drips.push({
          x: (i + .5) / quante * W + (rnd(n, i, 1) - .5) * 90,            /* posizione */
          w: 30 + rnd(n, i, 2) * 42,                                        /* mezza larghezza: da colata sottile a lingua larga */
          L: .3 + rnd(n, i, 3) * .7,                                      /* lunghezza relativa */
          t: i * .1 + rnd(n, i, 4) * .12                                    /* ritardo di partenza */
        });
      }
    }
    onde.push(o);
  });
  if (!onde.length) return;

  function disegna(o, scroll, tempo) {
    var H = o.H, base = 44, a1 = 19, a2 = 7.5;   /* ampiezza media: bordo morbido ma ben visibile, la forma cambia con lo scroll */
    var ph1 = scroll * .0048 + tempo * .09 + o.n * 1.7, ph2 = -scroll * .0071 + tempo * .06 + o.n * 2.9;
    var stretto = innerWidth < 700, mw = stretto ? 2.1 : 1, maxLen = H - base - a1 - a2 - 6;
    var ys = [], i, k, x, n = Math.round(W / STEP) + 1;
    for (k = 0; k < n; k++) {
      x = k * STEP;
      var u = x / W * TWO_PI;
      var y = base + a1 * Math.sin(u * 1.5 + ph1) + a2 * Math.sin(u * 3.4 + ph2);
      if (o.giu) {
        for (i = 0; i < o.drips.length; i++) {
          var c = o.drips[i];
          if (stretto && i % 3 === 2) continue;                             /* su mobile meno colate, piu' larghe */
          var cx = c.x + Math.sin(tempo * .5 + i * 2.1 + o.n) * 7,           /* la colata dondola appena di lato */
              dx = Math.abs(x - cx) / (c.w * mw);
          if (dx < 1) {
            var len = maxLen * 1.12 * c.L * ease((o.p - c.t) * 1.5) * (1 + .07 * Math.sin(tempo * .8 + i * 1.7 + o.n));   /* e respira in lunghezza */
            y += len * Math.pow(1 - dx * dx, .8);                           /* lingua arrotondata, senza spigoli */
          }
        }
      }
      ys.push(y);
    }
    /* raccordi morbidi: tre passate di media mobile arrotondano le punte e le giunture tra colata e onda (effetto "goccia densa") */
    for (var pass = 0; pass < 3; pass++) {
      var tmp = ys.slice(), R = 5;
      for (k = 0; k < n; k++) {
        var sum = 0, cnt = 0;
        for (var j = -R; j <= R; j++) { var q = k + j; if (q < 0 || q >= n) continue; sum += ys[q]; cnt++; }
        tmp[k] = sum / cnt;
      }
      ys = tmp;
    }
    var pt = [];
    for (k = 0; k < n; k++) pt.push(k * STEP + ',' + Math.round(ys[k] * 10) / 10);
    var d;
    if (o.giu) d = 'M0,0 L' + W + ',0 L' + pt.slice().reverse().join(' L') + 'Z';   /* rosso sopra: si scende lungo il bordo da destra a sinistra */
    else d = 'M0,' + H + ' L' + pt.join(' L') + ' L' + W + ',' + H + 'Z';           /* rosso sotto */
    o.path.setAttribute('d', d);
  }

  var attivo = 0, raf = 0, t0 = performance.now();
  function frame(now) {
    raf = 0;
    var vh = innerHeight, sy = window.scrollY || window.pageYOffset, tempo = (now - t0) / 1000, altri = false;
    onde.forEach(function (o) {
      if (!o.visibile) return;
      var r = o.el.getBoundingClientRect();
      var target = clamp((vh - r.top) / (vh * .85), 0, 1.2);                /* 0 = bordo appena entrato dal basso · 1 = quasi in cima */
      o.p += (target - o.p) * .12;                                          /* inseguimento morbido: la salsa ha un po' di inerzia */
      disegna(o, sy, tempo);
      altri = true;
    });
    if (altri) raf = requestAnimationFrame(frame);
  }
  function avvia() { if (!raf) raf = requestAnimationFrame(frame); }

  if (!('IntersectionObserver' in window)) { onde.forEach(function (o) { o.visibile = true; o.p = 1; }); avvia(); return; }
  var io = new IntersectionObserver(function (voci) {
    voci.forEach(function (v) {
      var o = onde.filter(function (x) { return x.el === v.target; })[0]; if (!o) return;
      if (v.isIntersecting && !o.visibile) {
        var r = o.el.getBoundingClientRect();
        o.p = clamp((innerHeight - r.top) / (innerHeight * .85), 0, 1.2);   /* nessun salto all'ingresso */
      }
      o.visibile = v.isIntersecting;
    });
    if (onde.some(function (o) { return o.visibile; })) avvia();
  }, { rootMargin: '120px 0px 120px 0px' });
  onde.forEach(function (o) { io.observe(o.el); });
  addEventListener('pagehide', function () { io.disconnect(); if (raf) cancelAnimationFrame(raf); });
})();
