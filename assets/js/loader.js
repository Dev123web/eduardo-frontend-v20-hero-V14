/* LOADER: logo + pizza che si carica + salsa che attraversa la pagina. Una sequenza sola con l'ingresso della hero.
   - parte subito (logo e pizza non dipendono da nulla); la salsa sale quando i soli asset essenziali sono pronti
     (font dei titoli + primo frame della pizza) oppure allo scadere di un timeout di sicurezza
   - E.loader.alVia(fn): hero.js ci appende l'avvio del suo ingresso (parte quando la salsa sta ancora uscendo)
   - visita successiva nella stessa sessione: stessa sequenza, piu' breve (~5 s)
   - reduced-motion / senza GSAP: nessun loader (la classe .ld non viene nemmeno messa) */
window.Eduardo = window.Eduardo || {};
(function (E) {
  var radice = document.documentElement, attivo = radice.classList.contains('ld');
  var coda = [], partito = false, chiuso = false, richieste = [];

  E.loader = {
    attivo: attivo,
    /* hero.js (e chiunque altro) chiede di partire "dietro" la salsa */
    alVia: function (fn) { if (!attivo || partito) fn(); else coda.push(fn); },
    /* asset che l'intro deve aspettare (poi vale comunque il timeout) */
    richiedi: function (p) { if (p && p.then) richieste.push(p); },
    chiudi: function () { fine(true); }
  };
  if (!attivo) return;

  var box = document.getElementById('loader');
  function fine(forza) {
    if (chiuso) return; chiuso = true;
    if (!partito) { partito = true; coda.splice(0).forEach(function (f) { f(); }); }
    radice.classList.remove('ld', 'ld-corto');
    if (box && box.parentNode) box.parentNode.removeChild(box);
    try { sessionStorage.setItem('eduardo-intro', '1'); } catch (e) {}
  }
  function parti() { if (!partito) { partito = true; coda.splice(0).forEach(function (f) { f(); }); } }

  if (!window.gsap || !box) { fine(true); return; }
  /* rete di sicurezza: qualunque cosa succeda, entro 14 s il sito e' libero */
  setTimeout(function () { fine(true); }, 14000);

  var corto = radice.classList.contains('ld-corto');
  var path = document.getElementById('salsaCorpo'), bordo = document.getElementById('salsaBordo');
  var svg = box.querySelector('.loader__salsa'), W = 1440, H = 900, kx = 1, ky = 1;
  var S = { a: 0, b: 0, t: 0 };   /* a = fronte che sale · b = coda che lo segue · t = tempo delle onde */
  /* il disegno usa le dimensioni reali del viewport: nessuna deformazione, onde e gocce proporzionate allo schermo */
  function misura() {
    W = innerWidth; H = innerHeight; svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    kx = W / 1440 * (W < 900 ? 2.2 : 1); ky = Math.max(.6, Math.min(1.2, H / 900));
  }
  misura();
  var gocce = [{ x: .12, w: .05, h: 150 }, { x: .33, w: .065, h: 210 }, { x: .57, w: .042, h: 120 }, { x: .77, w: .075, h: 240 }, { x: .92, w: .05, h: 130 }];

  function onda(x, t, amp) {
    var u = x / kx;
    return amp * ky * (34 * Math.sin(u / 210 + t * 1.6) + 19 * Math.sin(u / 91 - t * 2.4 + 1.3) + 9 * Math.sin(u / 47 + t * 3.3 + 2.1));
  }
  function yFronte(x) { return (H + 160 * ky) - S.a * (H + 340 * ky) + onda(x, S.t, 1); }
  /* la coda si trascina dietro qualche goccia densa */
  function yCoda(x) {
    var y = (H + 160 * ky) - S.b * (H + 340 * ky) + onda(x, S.t + 2.2, .8), d = 0, k = Math.sin(Math.PI * Math.min(1, S.b));
    for (var i = 0; i < gocce.length; i++) { var g = gocce[i], u = (x / W - g.x) / (g.w * (W < 900 ? 1.7 : 1)); d += g.h * ky * Math.exp(-u * u); }
    return y + d * k * .85;
  }
  function disegna() {
    var N = 64, top = '', bot = '', r = '', i, x;
    for (i = 0; i <= N; i++) { x = W * i / N; top += (i ? 'L' : 'M') + x.toFixed(1) + ',' + yFronte(x).toFixed(1); }
    for (i = N; i >= 0; i--) { x = W * i / N; bot += 'L' + x.toFixed(1) + ',' + yCoda(x).toFixed(1); }
    var dd = top + bot + 'Z'; path.setAttribute('d', dd);
    if (bianco) { var cp = "path('" + dd + "')"; bianco.style.clipPath = cp; bianco.style.webkitClipPath = cp; }
    /* bordo luminoso: la stessa linea del fronte, un filo piu' chiaro */
    for (i = 0; i <= N; i++) { x = W * i / N; r += (i ? 'L' : 'M') + x.toFixed(1) + ',' + (yFronte(x) - 7).toFixed(1); }
    for (i = N; i >= 0; i--) { x = W * i / N; r += 'L' + x.toFixed(1) + ',' + (yFronte(x) + 5).toFixed(1); }
    bordo.setAttribute('d', r + 'Z');
  }
  addEventListener('resize', function () { misura(); disegna(); });
  disegna();

  /* PIZZA CHE CARICA: icona al tratto (crosta, cerchio interno, tagli, sei capperini). Due strati identici: tenue sotto, pomodoro sopra,
     quest'ultimo rivelato in senso orario da una maschera che si "disegna" (stroke-dashoffset). */
  var NS = 'http://www.w3.org/2000/svg', pizza = box.querySelector('.loader__pizza'), logo = box.querySelector('.loader__logo');
  function el(n, a, padre) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (padre) padre.appendChild(e); return e; }
  function punto(ang, r) { var a = ang * Math.PI / 180; return [(50 + r * Math.cos(a)).toFixed(2), (50 + r * Math.sin(a)).toFixed(2)]; }
  function strato(svg, cls) {
    var g = el('g', { 'class': cls }, svg), k, p, q;
    el('circle', { cx: 50, cy: 50, r: 45 }, g);
    el('circle', { cx: 50, cy: 50, r: 35, 'class': 'lp__fino' }, g);
    for (k = 0; k < 3; k++) { p = punto(-90 + k * 60, 35); q = punto(90 + k * 60, 35); el('path', { d: 'M' + p[0] + ',' + p[1] + ' L' + q[0] + ',' + q[1], 'class': 'lp__fino' }, g); }
    for (k = 0; k < 6; k++) { p = punto(-60 + k * 60, 21); el('circle', { cx: p[0], cy: p[1], r: 3.1, 'class': 'lp__punto' }, g); }
    return g;
  }
  function costruisciPizza(svg, animata) {
    if (!animata) { strato(svg, 'lp__pieno'); return null; }
    strato(svg, 'lp__base');
    var m = el('mask', { id: 'lpMaschera' }, svg);
    var giro = el('circle', { cx: 50, cy: 50, r: 25, fill: 'none', stroke: '#fff', 'stroke-width': 52, pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1, transform: 'rotate(-90 50 50)' }, m);
    strato(svg, 'lp__pieno').setAttribute('mask', 'url(#lpMaschera)');
    return giro;
  }
  var giro = costruisciPizza(pizza, true);

  /* copia bianca: stessa struttura, stessa posizione, ritagliata dalla salsa in disegna() */
  var bianco = document.getElementById('loaderBianco');
  (function () {
    var c = document.createElement('div'); c.className = 'loader__centro';
    var l = document.createElement('img'); l.className = 'loader__logo'; l.src = logo.getAttribute('src'); l.alt = ''; c.appendChild(l);
    var s = document.createElementNS(NS, 'svg'); s.setAttribute('class', 'loader__pizza'); s.setAttribute('viewBox', '0 0 100 100'); c.appendChild(s);
    costruisciPizza(s, false); bianco.appendChild(c);
  })();

  /* SEQUENZA (V9: prima visita ~4,2 s; visite successive ~3 s — prima ~8,9 / 5,3 s): solo logo e icona di pizza.
     0 - 4,2 s    logo sempre visibile; l'icona di pizza si "disegna" in senso orario (completa a ~3,6 s, piccolo «pop»)
     4,2 - 6,8    la salsa sale piano dal basso: dove passa, logo e pizza diventano bianchi (copia bianca ritagliata dalla salsa)
     7,1 - 8,9    la salsa si ritira verso l'alto portando via logo bianco e pizza, la hero si apre (l'ingresso della hero parte con lei)
     Le visite successive nella sessione fanno la stessa cosa in versione piu' breve. */
  var tl = gsap.timeline({ paused: true, onComplete: function () { fine(); } });
  var t0 = corto ? 1.25 : 1.95, SALE = corto ? .85 : 1.15, TIENI = corto ? .05 : .1, SCARICA = corto ? .85 : .95;   /* V9: loader ~4,2 s (prima visita) / ~3 s: si arriva prima alla hero, stessa firma della salsa */   /* V8: la salsa si ritira in 1 s, insieme all'ingresso della hero */
  var tp = corto ? .2 : .35, durFette = corto ? .75 : 1.2, fineFette = tp + durFette + .05;
  tl.fromTo(logo, { opacity: 0, y: 28, scale: .96 }, { opacity: 1, y: 0, scale: 1, duration: corto ? .55 : .8, ease: 'expo.out' }, 0)
    .fromTo(pizza, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .7, ease: 'expo.out' }, tp - .2)
    .fromTo(giro, { attr: { 'stroke-dashoffset': 1 } }, { attr: { 'stroke-dashoffset': 0 }, duration: durFette, ease: 'power1.inOut' }, tp)
    .to(pizza, { scale: 1.12, duration: .22, ease: 'power2.out', yoyo: true, repeat: 1 }, fineFette);
  var tot = t0 + SALE + TIENI + SCARICA;
  tl.to(S, { t: tot * 1.1, duration: tot, ease: 'none', onUpdate: disegna }, 0)
    .to(S, { a: 1, duration: SALE, ease: 'sine.inOut', onUpdate: disegna }, t0)
    /* a salsa che copre tutto, l'originale scuro sparisce (sotto la salsa non si vede): resta solo la copia bianca, che la salsa porta via */
    .set(box.querySelector('.loader__centro'), { opacity: 0 }, t0 + SALE + .05)
    /* V7: a salsa che copre tutto, il fondo farina del loader sparisce: ritirandosi, la salsa scopre direttamente la hero (prima scopriva un fondo farina e la hero compariva di colpo) */
    .set(box, { backgroundColor: 'transparent' }, t0 + SALE + .05)
    .add(parti, t0 + SALE + TIENI + .05)
    .to(S, { b: 1, duration: SCARICA, ease: 'power2.inOut', onUpdate: disegna }, t0 + SALE + TIENI);
  E.loader.durata = tot;

  /* asset essenziali: font dei titoli e primo frame della pizza (se la sequenza e' fotografica) */
  var attese = [];
  if (document.fonts && document.fonts.load) attese.push(document.fonts.load('500 1em Zodiak'), document.fonts.load('400 1em Satoshi'));
  var logoCaricamento = document.querySelector('.loader__logo');
  if (logoCaricamento && logoCaricamento.decode) attese.push(logoCaricamento.decode());   /* il logo e' gia' decodificato quando compare: niente scatti */
  var pronte = Promise.all(attese.map(function (p) { return Promise.resolve(p).catch(function () {}); }));
  var minimo = new Promise(function (r) { setTimeout(r, 120); });
  /* il resto dei requisiti arriva da hero.js dopo la creazione del renderer: si legge una volta sola, appena tutti hanno dichiarato */
  /* l'animazione di logo/pizza parte subito; la salsa aspetta i requisiti: si mette in pausa il tratto della salsa */
  tl.play(0);
  var pausaA = t0 - .02;
  tl.add(function () {
    if (gate.fatto) return;
    tl.pause();
    gate.attesa = true;
  }, pausaA);
  var gate = { fatto: false, attesa: false };
  function sblocca() {
    if (gate.fatto) return; gate.fatto = true;
    if (gate.attesa || tl.paused()) tl.play();
  }
  Promise.all([pronte, minimo]).then(function () {
    /* i requisiti di hero.js (richiedi) si registrano in modo sincrono nello stesso tick dei defer: qui sono gia' tutti dentro */
    return Promise.all(richieste.map(function (p) { return Promise.resolve(p).catch(function () {}); }));
  }).then(sblocca, sblocca);
  setTimeout(sblocca, 2600);   /* timeout di sicurezza: l'intro non puo' trattenere il sito */
})(window.Eduardo);
