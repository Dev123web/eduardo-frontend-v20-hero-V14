/* HERO V5 — il prodotto attraversa la pagina.
   Un solo cursore di «tempo di storia» (secondi) guida tutto: pannelli HTML/CSS, forno, prodotto, testi.
   - Lo scroll nativo (Lenis lo addolcisce) decide il TARGET; il cursore lo insegue con un tetto di velocita':
     anche con una rotellata o un colpo di trackpad violento l'azione non corre piu' di `vMax` volte il tempo reale.
   - Ogni azione dura quanto la clip generata (24 fps, nessuna accelerazione): la sensibilita' e' in svh di scroll per secondo di storia.
   - Il prodotto e' una sequenza di fotogrammi trasparenti (WebP RGBA) disegnati su canvas a risoluzione nativa del dispositivo.
   - Il forno e' in due livelli (fondo + facciata con la bocca trasparente): la pizza passa in mezzo e viene coperta davvero.
   - Tutto il testo e' HTML. Configurazione: media-config.js (sezione hero5). Nessun modulo: funziona anche da file://. */
(function (E) {
  var hero = document.getElementById('hero');
  if (!hero) return;
  var cfg = (E.media && E.media.hero5) || {};
  var ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = !!window.gsap;
  /* V6 - motore dello scroll (confronto diagnostico): A = mappatura diretta scroll->fotogramma, nessuno smoothing;
     B = scroll nativo + un solo smorzamento leggero del cursore (costante di tempo ~45 ms), niente tetto di velocita';
     C = motore V5 (Lenis + inseguimento con rigidezza 9 + tetto 2,4x + fusione tra fotogrammi). */
  var qs = /[?&]motore=([ABC])/.exec(location.search), MOT = qs ? qs[1] : ((E.media && E.media.hero5 && E.media.hero5.motore) || 'B');
  var MISURA = /[?&](misura|debug)=1/.test(location.search), LOG = [], DEC = [];
  if (MOT !== 'C') E.senzaLenis = true;
  var $ = function (id) { return document.getElementById(id); };
  var corsa = $('heroCorsa'), scena = $('heroScena');
  var pn = { g: $('pnGesto'), f: $('pnFuoco'), t: $('pnTavola') };
  var forno = $('forno'), fornoFondo = $('fornoFondo'), fornoFronte = $('fornoFronte'), brace = $('brace');
  var cvF = $('heroProd'), cvD = $('heroProdDentro');
  var tx = { uno: $('testoUno'), gesto: $('testoGesto'), fuoco: $('testoFuoco'), tavola: $('testoTavola'), finale: $('testoFinale') };
  var scorri = $('scorri'), sigillo = $('sigillo');
  /* V6: il forno e' una ripresa ravvicinata dell'interno (cottura reale), vista da una finestra a bordi sfumati nel pannello scuro */
  var vista = document.createElement('canvas'); vista.className = 'hero__vista'; vista.setAttribute('aria-hidden', 'true');
  if (pn.f) pn.f.insertBefore(vista, pn.f.firstChild);
  var cxV = vista.getContext('2d'); cxV.imageSmoothingQuality = 'high';

  function cl(v, a, b) { a = a === undefined ? 0 : a; b = b === undefined ? 1 : b; return Math.max(a, Math.min(b, v)); }
  function sm(t) { t = cl(t); return t * t * (3 - 2 * t); }
  function io(t) { t = cl(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rg(v, a, b) { return cl((v - a) / (b - a)); }
  function pad(n) { n = String(n); while (n.length < 3) n = '0' + n; return n; }
  function mobile() { return innerWidth <= 900; }

  /* ---------- alternativa statica: reduced motion o senza GSAP -> composizione ferma ---------- */
  if (ridotto || !hasGsap || !cfg.clip) {
    hero.classList.add('hero--statico');
    corsa.style.height = 'auto'; scena.style.position = 'relative'; scena.style.height = '100svh';
    pn.g.style.display = 'none'; pn.f.style.display = 'none'; pn.t.style.display = 'none'; scena.style.background = 'var(--farina)';
    [tx.gesto, tx.fuoco, tx.tavola, tx.finale].forEach(function (e) { e.style.display = 'none'; });
    scorri.style.display = 'none'; cvF.style.display = 'none'; cvD.style.display = 'none'; forno.style.display = 'none';
    var st = new Image(); st.alt = ''; st.className = 'hero__fermo';
    st.src = (cfg.base || '') + (cfg.fermo || 'fermo.webp'); scena.insertBefore(st, tx.uno);
    E.hero = { distruggi: function () {} };
    if (E.tema) E.tema.hero('chiaro');
    if (E.avviaSezioni) E.avviaSezioni();
    return;
  }
  hero.classList.add('hero--cinema');

  /* ---------- timeline: segmenti in secondi di storia ---------- */
  var FPS = 24, SEG = cfg.timeline, segs = [], tot = 0, scrollTot = 0, i;
  SEG.forEach(function (s) {
    var cp = s.clip ? cfg.clip[s.clip] : null;
    var d = cp && s.fisso === undefined ? ((s.a !== undefined ? s.a + 1 : cp.n) - (s.da || 0)) / FPS : s.dur;   /* V10: sottointervallo di una clip (da..a), montaggio senza accelerare */
    var o = { id: s.id, clip: s.clip || null, fisso: s.fisso, da: s.da, a: s.a, t0: tot, dur: d, t1: tot + d, w: s.w, s0: scrollTot };
    tot += d; scrollTot += d * s.w; o.s1 = scrollTot; segs.push(o);
  });
  var S = {}; segs.forEach(function (s) { S[s.id] = s; });
  segs.forEach(function (s) { if (s.clip && !S[s.clip]) S[s.clip] = s; });   /* V9: la clip C vive nel segmento fermo Ct */
  var LAST = segs[segs.length - 1];
  function scrollToStory(sv) {   /* svh di scroll -> secondi di storia */
    if (sv <= 0) return 0; if (sv >= scrollTot) return tot;
    for (var k = 0; k < segs.length; k++) if (sv <= segs[k].s1) return segs[k].t0 + (sv - segs[k].s0) / segs[k].w;
    return tot;
  }
  function altezzaCorsa() { return Math.round(innerHeight * (scrollTot + 1)); }   /* +1 schermata: la pagina scorre fino al fermo */

  /* ---------- livelli di qualita': px per unita' U (fotogramma 1916x1080) ---------- */
  var dpr = 1, W = 0, H = 0, K = 1, OX = 0, OY = 0, tier = 'md', PXU = 1;
  var debole = (E.potenza && E.potenza() === 'bassa');
  var tiers = { hd: 1.5, md: 1.0, sm: 0.6 };
  function scegliTier() {
    var need = K * dpr, t = need <= .62 ? "sm" : need <= 1.05 ? "md" : "hd";
    if (debole && t === 'hd') t = 'md';
    if (t !== tier) { tier = t; resetCache(); }
    PXU = tiers[tier];
  }

  /* ---------- cache dei fotogrammi: decodifica a finestra, memoria in byte ---------- */
  var cache = new Map(), usati = 0, cap = 0, tick = 0, ridisegna = null;
  function url(nome, i) { return cfg.base + tier + '/' + nome + '/' + pad(i) + '.webp'; }
  function urlSpr(nome) { return cfg.base + tier + '/sprites/' + nome + '.webp'; }
  var blobs = new Map();   /* V8: fotogrammi compressi gia' scaricati (tutta la hero, in sottofondo): la decodifica non aspetta la rete */
  function carica(u) {
    if (blobs.has(u) && window.createImageBitmap) return createImageBitmap(blobs.get(u));
    /* da file:// fetch e createImageBitmap sono bloccati: si usa <img>, che funziona ovunque */
    if (window.createImageBitmap && location.protocol !== 'file:')
      return fetch(u).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { return createImageBitmap(b); });
    return new Promise(function (ok, no) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = no; im.src = u; });
  }
  var attive = 0, coda = [], fissi = new Set();
  function pompa() {
    while (attive < 6 && coda.length) {
      var e = coda.shift(); if (e.stato !== 'coda' || cache.get(e.u) !== e) continue;
      e.stato = 'vivo'; attive++;
      (function (e) {
        var tq = performance.now(); carica(e.u).then(function (b) { e.b = b; e.stato = 'ok'; if (MISURA) DEC.push(performance.now() - tq); }, function () { e.stato = 'err'; })
          .then(function () { attive--; if (ridisegna) ridisegna(); pompa(); });
      })(e);
    }
  }
  function voce(u, byte, prio) {
    var e = cache.get(u);
    if (!e) { e = { u: u, b: null, stato: 'coda', byte: byte, t: 0 }; cache.set(u, e); usati += byte; coda.push(e); }
    e.t = ++tick; e.p = passo;
    if (prio && e.stato === 'coda') { var qi = coda.indexOf(e); if (qi > 0) { coda.splice(qi, 1); coda.unshift(e); } }
    pompa(); return e;
  }
  function bitmapDi(u, byte) { var e = voce(u, byte, false); return e.stato === 'ok' ? e.b : null; }
  function chiudi(e) { if (e.b && e.b.close && !fissi.has(e.b)) { try { e.b.close(); } catch (x) {} } }
  function pulisci() {
    if (usati <= cap) return;
    var arr = []; cache.forEach(function (e) { if ((e.p || 0) < passo && !(e.b && inUso(e.b))) arr.push(e); });
    arr.sort(function (x, y) { return x.t - y.t; });
    for (var k = 0; k < arr.length && usati > cap * .8; k++) { var e = arr[k]; chiudi(e); e.stato = 'morto'; cache.delete(e.u); usati -= e.byte; }
  }
  var inUsoSet = new Set();
  function inUso(b) { return inUsoSet.has(b); }
  function resetCache() {
    cache.forEach(function (e) { chiudi(e); }); cache.clear(); coda.length = 0; usati = 0; spr = {}; if (typeof blobs !== 'undefined') blobs.clear();
    cap = (tier === 'hd' ? 260 : tier === 'md' ? 170 : 110) * 1048576;
    if (FILM) cap = (mobile() ? 170 : 520) * 1048576;   /* V14: film desktop 2560x1440 (retina) */ else
    caricaSprite(); if (ridisegna) ridisegna();
  }

  /* ---------- sprite statici (forno, piatto, pala, pizza cruda) ---------- */
  var spr = {};
  function caricaSprite() {
    (cfg.sprites.crudo ? ['crudo-disco', 'crudo-manico'] : []).concat(cfg.sprites.cotta ? ['piatto', 'cotta-disco', 'cotta-manico'] : []).concat(cfg.sprites.uscita ? ['cotta-forno-disco', 'cotta-forno-manico', 'forno-uscita', 'cotta-tavola-disco', 'cotta-tavola-manico', 'piatto-tavola', 'ombra-piatto', 'ombra-cruda'] : []).forEach(function (n) {
      var e = { b: null }; spr[n] = e;
      carica(urlSpr(n)).then(function (b) { e.b = b; fissi.add(b); if (ridisegna) ridisegna(); }, function () {});
    });
    if (cfg.sprites.vuoto) { var ev = { b: null }; spr['forno-vuoto'] = ev; carica(urlSpr('forno-vuoto')).then(function (b) { ev.b = b; fissi.add(b); if (ridisegna) ridisegna(); }, function () {}); }
    if (cfg.sprites.forno) { fornoFondo.src = urlSpr('forno-fondo'); fornoFronte.src = urlSpr('forno-fronte'); }
  }

  /* ---------- geometria della scena ---------- */
  var L = {};   /* layout corrente (px CSS) */
  function dimensiona() {
    var dpr0 = Math.min(window.devicePixelRatio || 1, 2.5);
    W = scena.clientWidth; H = scena.clientHeight; dpr = dpr0;
    var mob = mobile();
    if (!mob) { K = Math.max(W / 1916, H / 1080); OX = (W - 1916 * K) / 2 + Math.min(W * .035, Math.max(0, 1916 * K - W) + W * .035); OY = (H - 1080 * K) / 2; }
    else {
      var c = cfg.layout.centroMobile;   /* il prodotto sta nella meta' bassa: i testi in alto */
      K = (W * cfg.layout.larghezzaMobile) / cfg.layout.pizzaU; OX = W / 2 - c[0] * K; OY = H * cfg.layout.yMobile - c[1] * K;
    }
    [cvF, cvD].forEach(function (cv) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); });
    cvD.style.width = W + 'px'; cvD.style.height = H + 'px';
    /* forno */
    if (cfg.sprites.forno) {
    var fo = cfg.layout.forno, ow = W * (mob ? fo.larghezzaMobile : fo.larghezza), sp = cfg.sprites.forno, oh = ow * sp.h / sp.w;
    var cx = W * (mob ? fo.xMobile : fo.x), cy = H * (mob ? fo.yMobile : fo.y);
    L.fx = cx - ow / 2; L.fy = cy - oh / 2; L.fw = ow; L.fh = oh;
    forno.style.width = ow + 'px'; forno.style.left = L.fx + 'px'; forno.style.top = L.fy + 'px';
    var b = sp.bocca; L.hx = L.fx + (b[0] + b[2]) / 2 / sp.w * ow; L.hy = L.fy + (b[1] + b[3]) / 2 / sp.h * oh; L.hw = (b[2] - b[0]) / sp.w * ow; L.hh = (b[3] - b[1]) / sp.h * oh;
    /* la tela "dentro" e' ancorata alla scena (non al forno): si compensa la posizione del forno */
    cvD.style.left = (-L.fx) + 'px'; cvD.style.top = (-L.fy) + 'px';
    }
    /* V7: la ripresa del forno usa la stessa mappatura U del prodotto (stessa posizione della pizza su ogni schermo) */
    var vw = 1916 * K, vh = 1080 * K; L.vx = OX; L.vy = OY; L.vw = vw; L.vh = vh;
    vista.style.left = L.vx + 'px'; vista.style.top = L.vy + 'px'; vista.style.width = vw + 'px'; vista.style.height = vh + 'px';
    vista.width = Math.round(vw * dpr); vista.height = Math.round(vh * dpr);
    forno.style.display = 'none'; cvD.style.display = 'none';
    [pD, pF].forEach(function (cv) { if (cv) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); } });
    if (typeof posizionaNote === 'function') posizionaNote();
    corsa.style.height = altezzaCorsa() + 'px';
    scegliTier();
    if (spr && !Object.keys(spr).length) resetCache();
  }
  function mp(u, v) { return [OX + u * K, OY + v * K]; }
  /* V9: spostamento orizzontale (px) che porta il piatto zenitale al centro dello schermo durante Z */
  function centraZenit(cc) {
    if (!S.Z) return 0;
    var d = W / 2 - (OX + (cfg.layout.centroZenit[0] + cfg.layout.spostaZenit[0]) * K);
    return d * io(rg(cc, S.Z.t0 - .25, S.Z.t1));
  }

  /* ---------- disegno ---------- */
  var cxF = cvF.getContext('2d'), cxD = cvD.getContext('2d');
  /* ridimensionamento di qualita' (conta sugli schermi non Retina, dove il fotogramma viene ridotto) */
  [cxF, cxD].forEach(function (x) { x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; });
  var c = 0, bersaglio = 0, vel = 0, ultimoDisegno = -1, ultimoTier = '';
  var ZOOM = { z: 1 };

  function seg(id) { return S[id]; }
  var fermo = false, quietoMs = 0;
  function indiceFrame(sg, cc) {
    var da = sg.da || 0, a = sg.a !== undefined ? sg.a : cfg.clip[sg.clip].n - 1, i = cl(da + Math.floor((cc - sg.t0) * FPS + 1e-6), da, a);
    /* V10: da fermi (cursore quasi immobile) mai un fotogramma mosso: il piu' nitido fra i due vicini. In movimento l'ordine resta esatto. */
    var nt = cfg.nitidezza && (sg.clip === 'A' || sg.clip === 'B') && cfg.nitidezza[sg.clip];
    if (nt && fermo && !/[?&]regia=1/.test(location.search)) { var best = i;   /* V14: mai nel render del film (sempre in sequenza) */ for (var k = Math.max(da, i - 2); k <= Math.min(a, i + 2); k++) if (nt[k] > nt[best] * 1.25) best = k; i = best; }
    return i;
  }
  function clipBitmap(nome, i) {
    var cp = cfg.clip[nome], u = url(nome, i + 1);
    var b = bitmapDi(u, frameBytes(nome));
    if (b) { inUsoSet.add(b); frameMostrato = nome + i; return b; }
    mancanti++;
    /* mai un buco: l'ultimo fotogramma noto piu' vicino */
    for (var d = 1; d < 40; d++) {
      var j = i - d, k2 = i + d, e;
      if (j >= 0 && (e = cache.get(url(nome, j + 1))) && e.stato === 'ok') { inUsoSet.add(e.b); return e.b; }
      if (k2 < cp.n && (e = cache.get(url(nome, k2 + 1))) && e.stato === 'ok') { inUsoSet.add(e.b); return e.b; }
    }
    return null;
  }
  function disegnaClip(cx, nome, i, alpha, zoom) {
    var b = clipBitmap(nome, i); if (!b) return false;
    var bx = cfg.clip[nome].box, p = mp(bx[0], bx[1]), w = (bx[2] - bx[0]) * K, h = (bx[3] - bx[1]) * K;
    cx.globalAlpha = alpha;
    if (zoom) { p[0] += zoom.dx || 0; p[1] += zoom.dy || 0; }
    if (zoom && zoom.z && zoom.z !== 1) {
      var zc = mp(zoom.cx, zoom.cy), z = zoom.z; zc[0] += zoom.dx || 0; zc[1] += zoom.dy || 0;
      cx.save(); cx.translate(zc[0], zc[1]); cx.scale(z, z); cx.translate(-zc[0], -zc[1]); cx.drawImage(b, p[0], p[1], w, h); cx.restore();
    } else cx.drawImage(b, p[0], p[1], w, h);
    cx.globalAlpha = 1; return true;
  }
  /* un fotogramma con il passaggio morbido (3 frame) dalla clip precedente: stessa posa, nessun salto */
  function clipConPassaggio(cx, sg, cc, prev, zoom, zoomPrev) {
    var i = indiceFrame(sg, cc), f = (cc - sg.t0) * FPS, a = prev ? sm(f / 4) : 1;
    if (prev && a < 1) disegnaClip(cx, prev.clip, cfg.clip[prev.clip].n - 1, 1, zoomPrev || null);
    var fr = f - Math.floor(f), ok = disegnaClip(cx, sg.clip, i, a, zoom);
    /* interpolazione temporale: solo a velocita' bassa, per un movimento continuo anche con scroll lento */
    if (MOT === 'C' && Math.abs(vel) < 1.1 && i < cfg.clip[sg.clip].n - 1 && fr > .02 && cc < sg.t1 - 1 / FPS)
      disegnaClip(cx, sg.clip, i + 1, a * fr, zoom);
    return ok;
  }
  function sprite(nome) { var e = spr[nome]; return e && e.b ? e.b : null; }
  /* disegna uno sprite del prodotto: (pivot in U dello sprite) portato in P (px) con larghezza disco wd (px) */
  function disegnaSprite(cx, nomi, def, P, wd, rot, alpha) {
    var s = wd / (def.disco[0] * K);   /* moltiplicatore rispetto a U*K */
    var k = K * s, bx = def.box;
    cx.save(); cx.globalAlpha = alpha === undefined ? 1 : alpha;
    cx.translate(P[0], P[1]); if (rot) cx.rotate(rot * Math.PI / 180); cx.scale(k, k);
    nomi.forEach(function (n) { var b = sprite(n); if (b) cx.drawImage(b, bx[0] - (bx[0] + def.pivot[0]), bx[1] - (bx[1] + def.pivot[1]), bx[2] - bx[0], bx[3] - bx[1]); });
    cx.restore();
  }
  function ombra(cx, P, wd, a) {
    if (a <= .01) return;
    cx.save(); cx.translate(P[0], P[1] + wd * .36); cx.scale(1, .17);
    var g = cx.createRadialGradient(0, 0, 0, 0, 0, wd * .56);
    g.addColorStop(0, 'rgba(18,8,4,' + (.5 * a) + ')'); g.addColorStop(.6, 'rgba(18,8,4,' + (.2 * a) + ')'); g.addColorStop(1, 'rgba(18,8,4,0)');
    cx.fillStyle = g; cx.beginPath(); cx.arc(0, 0, wd * .56, 0, 6.2832); cx.fill(); cx.restore();
  }

  function pannelli(cc) {
    var t1 = S.ing, t5 = S.usc;
    var u1 = io(rg(cc, t1.t0, t1.t1)), u5 = io(rg(cc, t5.t0, t5.t1));
    var h = scena.clientHeight;
    /* esattamente 100% (con 1 px di sovrapposizione): con 101% nella fessura si vedeva il pannello rosso dietro */
    var yg = -u1 * h, yf = (1 - u1) * h - u5 * h, yt = (1 - u5) * h;
    pn.g.style.transform = 'translate3d(0,' + yg.toFixed(2) + 'px,0)';
    pn.f.style.transform = 'translate3d(0,' + (yf - (u1 > 0 && u1 < 1 ? 1 : 0)).toFixed(2) + 'px,0)';
    pn.t.style.transform = 'translate3d(0,' + (yt - (u5 > 0 && u5 < 1 ? 1 : 0)).toFixed(2) + 'px,0)';
    return { u1: u1, u5: u5, fy: yf };   /* spostamento verticale del forno (px) */
  }

  var sprCruda = cfg.sprites.crudo, sprCotta = cfg.sprites.cotta;
  function posaForno(fy) {   /* punti notevoli del forno, in px di scena, con lo spostamento del pannello */
    return { x: L.hx, y: L.hy + fy, hw: L.hw };
  }

  /* ===== V13 - FILM: la hero e' un film pre-composto offline (tools/film/rendi-film.py), un fotogramma opaco per istante.
     Nel browser non si compone nulla: un solo livello possiede pizza, pala, piatto e fondali. ?regia=1 = motore di composizione (solo per il rendering). */
  var FILM = cfg.film && !/[?&]regia=1/.test(location.search) ? cfg.film : null;
  function filmVar() { return mobile() ? 'm' : 'd'; }
  function urlFilm(i) { return FILM.base + filmVar() + '/' + ('000' + (i + 1)).slice(-4) + '.jpg'; }
  function bytesFilm() { var d = FILM[filmVar()]; return d[0] * d[1] * 4; }
  function indiceFilm(cc) { return cl(Math.round(cc * FILM.fps), 0, FILM.n - 1); }
  var dbg = { chiesto: -1, mostrato: -1, saltati: 0, ultimo: -1 };
  function disegnaFilm(cc) {
    var i = indiceFilm(cc), b = bitmapDi(urlFilm(i), bytesFilm()), j = i;
    if (!b) { for (var d = 1; d < 60 && !b; d++) { if (i - d >= 0 && (b = bitmapDi(urlFilm(i - d), bytesFilm()))) j = i - d; else if (i + d < FILM.n && (b = bitmapDi(urlFilm(i + d), bytesFilm()))) j = i + d; } mancanti++; }
    if (dbg.ultimo >= 0 && Math.abs(j - dbg.ultimo) > 1) dbg.saltati += Math.abs(j - dbg.ultimo) - 1;
    dbg.chiesto = i; dbg.mostrato = b ? j : -1; dbg.ultimo = b ? j : dbg.ultimo;
    cxF.setTransform(dpr, 0, 0, dpr, 0, 0); cxF.clearRect(0, 0, W, H);
    if (b) { inUsoSet.clear(); inUsoSet.add(b); var s = Math.max(W / b.width, H / b.height), w = b.width * s, h = b.height * s; cxF.drawImage(b, (W - w) / 2, (H - h) / 2, w, h); }
  }
  function disegna(cc) {
    if (FILM) { disegnaFilm(cc); testi(cc); var pf = pannelli(cc); if (E.tema) E.tema.hero(!(pf.u1 > .5 && pf.u5 < .5) ? 'chiaro' : 'scuro'); return; }
    var pa = pannelli(cc);
    var fy = pa.fy;
    forno.style.transform = 'translate3d(0,0,0)';   /* il forno vive dentro il pannello: si muove con lui */
    cxF.setTransform(dpr, 0, 0, dpr, 0, 0); cxF.clearRect(0, 0, W, H);
    cxD.setTransform(dpr, 0, 0, dpr, 0, 0); cxD.clearRect(0, 0, W, H);
    inUsoSet.clear();
    if (cc < S.ing.t0 || cc > S.usc.t1) { cxV.setTransform(1, 0, 0, 1, 0, 0); cxV.clearRect(0, 0, vista.width, vista.height); }
    var m = posaForno(fy);
    var gesto = !!(cc < S.H.t1 + 1e-6);
    var finito = false;

    if (cc < S.H.t1) {
      /* V9: foto nitida -> stesura -> salsa -> raccordo in asse sotto la fascia del pomodoro -> pizza condita -> pala */
      var sg;
      if (cc < S.A.t0) { sg = S.A0; disegnaClip(cxF, 'A', 0, 1); }
      else if (cc < S.B.t0) { sg = S.A; clipConPassaggio(cxF, S.A, cc, null); }
      /* V11: preparazione continua, un solo livello per la pizza: stesura -> pomodoro -> condimento -> pala.
         Tagli netti in asse fra fotogrammi allineati (contorno del disco entro 1%), nessuna dissolvenza, nessuna fascia. */
      else if (cc < S.B2.t0) { sg = S.B; clipConPassaggio(cxF, S.B, cc, null); }
      else if (cc < S.H.t0) { sg = S.B2; clipConPassaggio(cxF, S.B2, cc, null); }   /* V14: stacco netto sul condimento */
      else {
        sg = S.H;
        /* V12: l'ombra a terra della pizza cruda resta sotto finche' la pala la solleva, poi svanisce */
        clipConPassaggio(cxF, S.H, cc, null);
      }
      if (mobile() && sg !== S.H && OY > -2) {
        /* su schermo stretto il bordo alto della clip e' dentro la pagina: le braccia sfumano invece di tagliarsi di netto */
        var hb = 130 * K, g = cxF.createLinearGradient(0, OY, 0, OY + hb);
        g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        cxF.globalCompositeOperation = 'destination-out'; cxF.fillStyle = g; cxF.fillRect(0, OY, W, hb); cxF.globalCompositeOperation = 'source-over';
      }
    } else if (cc < S.E.t0) {
      finestraForno(cc, pa);
    } else if (cc < S.G.t0) {
      clipConPassaggio(cxF, S.E, cc, null);
    } else {
      var pg = S.G, ug = rg(cc, pg.t0, pg.t1), rc = cfg.layout.raccordoG, dec = 1 - sm((cc - pg.t0) / .55);
      /* la camera sale e il piatto va al centro: lo si riporta sulla colonna destra; all'inizio si raccorda alla posa finale di E */
      var z = { z: 1, cx: cfg.layout.centroZenit[0], cy: cfg.layout.centroZenit[1], dx: (cfg.layout.spostaZenit[0] * sm(ug) + rc[0] * dec) * K, dy: (cfg.layout.spostaZenit[1] * sm(ug) + rc[1] * dec) * K };
      if (cc >= S.Z.t0) { var uz = io(rg(cc, S.Z.t0, S.Z.t1)); z.z = lerp(1, cfg.layout.zoomFinale, uz); }
      if (cc >= S.G.t1 - 1e-6) { z.dx = cfg.layout.spostaZenit[0] * K; z.dy = cfg.layout.spostaZenit[1] * K; }

      clipConPassaggio(cxF, pg, Math.min(cc, pg.t1 - .5 / FPS), null, z);   /* V11: nessuna dissolvenza E -> G (era la doppia pizza sul piatto): taglio netto allineato */
    }
    if (mobile() && cc < S.G.t0 && (cc < S.H.t1 || cc >= S.E.t0)) bordiMobile();
    testi(cc);
    var chiaro = !(pa.u1 > .5 && pa.u5 < .5);
    if (E.tema) E.tema.hero(chiaro ? 'chiaro' : 'scuro');
  }
  var ricerca = null, frameMostrato = '', mancanti = 0;

  /* ---------- V7: il forno - la pizza e' la costante, il mondo cambia sotto di lei ----------
     Le clip del forno (O1 infornata, O2 cottura, O3 sfornata) sono nello stesso spazio U delle clip del gesto e del deposito:
     la pizza e' nello stesso punto dello schermo. Nei due cambi di pannello la pizza resta FERMA (livello sopra) mentre
     sotto scorre il forno vuoto; a pannello arrivato, sotto c'e' il fotogramma con la stessa pizza e il livello sopra
     si dissolve in 4 fotogrammi: cambia solo la luce. */
  function vistaImg(b, z, zc) {
    if (!b) return;
    cxV.setTransform(dpr, 0, 0, dpr, 0, 0); cxV.clearRect(0, 0, L.vw, L.vh);
    if (z && z !== 1) { cxV.translate(zc[0] * L.vw, zc[1] * L.vh); cxV.scale(z, z); cxV.translate(-zc[0] * L.vw, -zc[1] * L.vh); }
    cxV.drawImage(b, 0, 0, L.vw, L.vh); cxV.setTransform(dpr, 0, 0, dpr, 0, 0);
    veloBrace();
  }
  /* V10: nelle riprese del forno in fondo a sinistra si vedevano braci e fiamme (forno a legna). Il forno di Eduardo e' elettrico:
     la zona viene velata col buio della volta (gradiente radiale), la luce calda sul piano resta (le resistenze). */
  function veloBrace() {
    var k = L.vw / 1916, cxu = 520 * k, cyu = 110 * k, r = 420 * k, g = cxV.createRadialGradient(cxu, cyu, 0, cxu, cyu, r);
    g.addColorStop(0, 'rgba(22,16,12,.97)'); g.addColorStop(.55, 'rgba(22,16,12,.9)'); g.addColorStop(1, 'rgba(22,16,12,0)');
    cxV.fillStyle = g; cxV.fillRect(0, 0, L.vw, Math.min(L.vh, cyu + r));
  }
  function vistaFrame(nome, i) { vistaImg(clipBitmap(nome, i)); }
  function sprU(nome, box, dy, alpha, filtro) {   /* sprite disegnato nella sua posizione U */
    var b = sprite(nome); if (!b || alpha <= .001) return;
    var p = mp(box[0], box[1]);
    if (filtro && cxF.filter !== undefined) cxF.filter = filtro;
    cxF.globalAlpha = alpha; cxF.drawImage(b, p[0], p[1] + (dy || 0), (box[2] - box[0]) * K, (box[3] - box[1]) * K); cxF.globalAlpha = 1;
    if (filtro && cxF.filter !== undefined) cxF.filter = 'none';
  }
  function caldo(k) { return 'sepia(' + (.16 * k).toFixed(3) + ') saturate(' + (1 + .08 * k).toFixed(3) + ') brightness(' + (1 - .08 * k).toFixed(3) + ')'; }
  function finestraForno(cc, pa) {
    var vuoto = sprite('forno-vuoto'), fN = 4 / FPS, n;
    /* V14: la pizza cruda condita entra nel forno SENZA pala (montaggio): resta ferma mentre il forno sale, poi si posa
       esattamente dove la riprende la clip di cottura (trasformazione misurata con ECC), luce che si scalda; un solo livello. */
    var ING = cfg.ingresso, zi = function (u) { return { z: 1 + (ING.z - 1) * u, cx: ING.cx, cy: ING.cy, dx: ING.dx * u * K, dy: ING.dy * u * K }; };
    if (cc < S.O1.t0) {
      vistaImg(pa.u1 >= .999 ? clipBitmap(S.O1.clip, S.O1.da || 0) : vuoto);
      if (cxF.filter !== undefined) cxF.filter = caldo(pa.u1);
      disegnaClip(cxF, ING.clip, ING.i, 1, zi(sm(pa.u1)));
      if (cxF.filter !== undefined) cxF.filter = 'none';
    } else if (cc < S.O3.t0) {
      vistaFrame(S.O1.clip, indiceFrame(S.O1, cc));
      var a1 = 1 - rg(cc, S.O1.t0, S.O1.t0 + fN);      /* 4 fotogrammi: stessa pizza, cambia solo la luce */
      if (a1 > .001) { if (cxF.filter !== undefined) cxF.filter = caldo(1); disegnaClip(cxF, ING.clip, ING.i, a1, zi(1)); if (cxF.filter !== undefined) cxF.filter = 'none'; }
    } else if (cc < S.usc.t0) {
      vistaFrame('O3', indiceFrame(S.O3, cc));
    } else {
      /* USCITA (V9, senza sdoppiamento): al taglio O3 -> uscita l'immagine e' identica.
         La pizza e' UNA sola sprite ferma sullo schermo, ritagliata con i pixel esatti dell'ultimo fotogramma di O3
         ('cotta-forno'); sotto, lo stesso fotogramma senza pizza ne' pala ('forno-uscita') che in 4 fotogrammi lascia
         il posto al forno vuoto (solo sfondo, nessuna pizza). Poi, mentre il forno esce, sulla stessa sprite cambia
         soltanto la luce: 'cotta-forno' -> 'cotta', stessa geometria al decimo di pixel. Nessuna dissolvenza tra due pizze. */
      var f = (cc - S.usc.t0) * FPS, co = cfg.sprites.cotta, pu = sprite('forno-uscita'), cfd = sprite('cotta-forno-disco');
      if (pu && cfd) {
        var bu = rg(f, 0, 4);
        if (bu < .999) { vistaImg(pu); if (bu > .001 && vuoto) { cxV.globalAlpha = bu; cxV.drawImage(vuoto, 0, 0, L.vw, L.vh); cxV.globalAlpha = 1; veloBrace(); } }
        else vistaImg(vuoto);
        var nP = sprite('piatto-tavola') ? 'piatto-tavola' : 'piatto', nC = sprite('cotta-tavola-disco') ? 'cotta-tavola-' : 'cotta-';
        if (pa.u5 > .001) {
          sprU(nP, cfg.sprites.piatto.box, (1 - pa.u5) * scena.clientHeight, 1);
          /* V12: l'ombra della pala e della pizza e' ferma (come loro) e cade solo sul piatto mentre arriva: source-atop */
          if (sprite('ombra-piatto')) { cxF.globalCompositeOperation = 'source-atop'; sprU('ombra-piatto', cfg.sprites.piatto.box, 0, 1); cxF.globalCompositeOperation = 'source-over'; }
        }
        /* arrivo: 'cotta-tavola' e' la pizza con i pixel esatti del primo fotogramma di E -> il passaggio a E e' invisibile */
        var lu = sm(pa.u5);
        if (lu < .999) { sprU('cotta-forno-disco', co.box, 0, 1); sprU('cotta-forno-manico', co.box, 0, 1); }
        if (lu > .001) { sprU(nC + 'disco', co.box, 0, lu); sprU(nC + 'manico', co.box, 0, lu); }
      } else {
        /* ripiego (sprite V9 non ancora caricate): taglio netto sulla sprite cotta, senza dissolvenza */
        vistaImg(vuoto || clipBitmap('O3', cfg.clip.O3.n - 1));
        if (pa.u5 > .001) sprU('piatto', cfg.sprites.piatto.box, (1 - pa.u5) * scena.clientHeight, 1);
        sprU('cotta-disco', co.box, 0, 1); sprU('cotta-manico', co.box, 0, 1);
      }
    }
  }

  /* su schermo stretto i bordi destro e basso della clip sono dentro la pagina: sfumano invece di tagliarsi di netto */
  function bordiMobile() {
    var xr = OX + 1916 * K, yb = OY + 1080 * K, w = 120 * K, g;
    cxF.globalCompositeOperation = 'destination-out';
    if (xr < W + 1) { g = cxF.createLinearGradient(xr - w, 0, xr, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); cxF.fillStyle = g; cxF.fillRect(xr - w, 0, w + 2, H); }
    if (yb < H + 1) { g = cxF.createLinearGradient(0, yb - w, 0, yb); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); cxF.fillStyle = g; cxF.fillRect(0, yb - w, W, w + 2); }
    cxF.globalCompositeOperation = 'source-over';
  }

  /* fasi del prodotto fuori dalle clip: pizza cruda sulla pala -> forno -> cotta -> piatto */
  function pizzaUscita(P, wd, rot, aCruda, aCotta, dentro, manico) {
    /* disco: sul livello "dentro" (dietro la facciata) o "fuori"; il manico sta sempre davanti */
    var cx = dentro ? cxD : cxF;
    if (aCruda > .001) disegnaSprite(cx, ['crudo-disco'], sprCruda, P, wd, rot, aCruda);
    if (aCotta > .001) disegnaSprite(cx, ['cotta-disco'], sprCotta, P, wd, rot, aCotta);
    if (manico) {
      if (aCruda > .001) disegnaSprite(cxF, ['crudo-manico'], sprCruda, P, wd, rot, aCruda);
      if (aCotta > .001) disegnaSprite(cxF, ['cotta-manico'], sprCotta, P, wd, rot, aCotta);
    }
  }
  var P0 = null;
  function prodottoInTransito(ph, cc, m, pa) {
    var disc0 = sprCruda.disco[0] * K;                       /* larghezza disco a scala 1 (px) */
    var Pst = mp(sprCruda.box[0] + sprCruda.pivot[0], sprCruda.box[1] + sprCruda.pivot[1]);
    var wF = m.hw * cfg.layout.fronte, wI = m.hw * cfg.layout.dentro, wD = m.hw * cfg.layout.fondo;
    var yF = m.y + m.hw * cfg.layout.dyFronte, yI = m.y + m.hw * cfg.layout.dyDentro, yD = m.y + m.hw * cfg.layout.dyFondo;
    var pend = mp(sprCotta.box[0] + sprCotta.pivot[0], sprCotta.box[1] + sprCotta.pivot[1]);
    var wEnd = sprCotta.disco[0] * K * (cfg.layout.fineCotta || 1);
    var wCr = sprCruda.disco[0] / sprCotta.disco[0];
    if (ph === 'ap') {
      var u = io(rg(cc, S.ap.t0, S.ap.t1));
      var x = lerp(Pst[0], m.x, u), y = lerp(Pst[1], yF, u), wd = lerp(disc0, wF, sm(u));
      var rot = Math.sin(u * Math.PI) * -3;
      ombra(cxF, [x, y], wd, (1 - u * .6) * .9);
      pizzaUscita([x, y], wd, rot, 1, 0, false, true);
    } else if (ph === 'in') {
      var u2 = io(rg(cc, S.in.t0, S.in.t1));
      var x2 = m.x, y2 = lerp(yF, yI, u2), wd2 = lerp(wF, wI, u2);
      ombra(cxF, [x2, y2], wd2, (1 - u2) * .35);
      pizzaUscita([x2, y2], wd2, 0, 1, 0, true, true);
    } else if (ph === 'cu') {
      var u3 = rg(cc, S.cu.t0, S.cu.t1), a = sm(rg(u3, .3, .7));
      var wd3 = lerp(wI, wD, io(u3)) * (1 + .035 * sm(u3)), y3 = lerp(yI, yD, io(u3));
      pizzaUscita([m.x, y3], wd3, 0, 1 - a, a, true, true);
    } else if (ph === 'out') {
      var u4 = io(rg(cc, S.out.t0, S.out.t1));
      var wd4 = lerp(wD, wF, u4) * (1 + .035 * (1 - u4)), y4 = lerp(yD, yF, u4);
      pizzaUscita([m.x, y4], wd4, 0, 0, 1, u4 < .98, true);
    } else {
      var u5 = io(rg(cc, S.ca.t0, S.ca.t1));
      var x5 = lerp(m.x, pend[0], u5), y5 = lerp(yF, pend[1], u5), wd5 = lerp(wF, wEnd, sm(u5));
      var rot5 = Math.sin(u5 * Math.PI) * 3;
      ombra(cxF, [x5, y5], wd5, sm(rg(u5, .05, .5)) * (1 - sm(rg(u5, .8, 1))) * .8);
      /* durante il trasporto il piatto e' gia' li', fermo, sul pannello tavola che sale */
      piattoStatico(cxF, pa.u5);
      pizzaUscita([x5, y5], wd5, rot5, 0, 1, false, true);
    }
  }
  function piattoStatico(cx, u5) {
    var b = sprite('piatto'); if (!b) return;
    var bx = cfg.sprites.piatto.box, p = mp(bx[0], bx[1]), w = (bx[2] - bx[0]) * K, h = (bx[3] - bx[1]) * K;
    var dy = (1 - u5) * scena.clientHeight * 1.01;
    cx.drawImage(b, p[0], p[1] + dy, w, h);
  }
  function prodottoCarryFine(cx, a) {   /* primi fotogrammi del deposito: gli sprite (piatto + pala) sotto la clip che sale */
    piattoStatico(cx, 1);
    var pend = mp(sprCotta.box[0] + sprCotta.pivot[0], sprCotta.box[1] + sprCotta.pivot[1]);
    var wEnd = sprCotta.disco[0] * K * (cfg.layout.fineCotta || 1);
    cx.globalAlpha = a;
    disegnaSprite(cx, ['cotta-disco', 'cotta-manico'], sprCotta, pend, wEnd, 0, 1);
    cx.globalAlpha = 1;
  }

  /* ---------- il bagliore della brace ---------- */
  function brage(cc, pa) {
    var cu = rg(cc, S.in.t0 + .3, S.cu.t0 + .4) * (1 - rg(cc, S.out.t0 + .2, S.out.t1));
    var fl = .5 + .5 * Math.sin(cc * 11.3) * Math.sin(cc * 5.1 + 1.3);
    brace.style.opacity = (.35 + .65 * cu * (.85 + .15 * fl)).toFixed(3);
    brace.style.transform = 'scale(' + (1 + .04 * cu * fl).toFixed(3) + ')';
  }

  /* ---------- testi ---------- */
  function op(el, o, y) {
    o = cl(o);
    el.style.opacity = o.toFixed(3);
    el.style.transform = 'translate3d(0,' + ((1 - o) * (y === undefined ? 18 : y)).toFixed(1) + 'px,0)';
    var vis = o > .05; el.style.visibility = vis ? 'visible' : 'hidden';
    if (vis) el.removeAttribute('inert'); else el.setAttribute('inert', '');
  }
  var introFatta = false;
  /* ---------- V9: decorazioni che partecipano alla narrazione (tutte guidate dal tempo di storia) ---------- */
  var deco = { introK: 0 };
  var testoIngr = $('testoIngr'), ingr = testoIngr ? [].slice.call(testoIngr.querySelectorAll('span')) : [];
  var note = $('note'), fascia = $('fascia'), numero = $('numero'), fasi = $('fasi'), tovaglietta = $('tovaglietta');
  var notaEl = {}; if (note) [].forEach.call(note.querySelectorAll('.nota'), function (g) {
    var p = g.querySelector('path'), l = p.getTotalLength ? p.getTotalLength() : 400; p.style.setProperty('--l', l);
    notaEl[g.getAttribute('data-nota')] = { g: g, p: p, t: g.querySelector('text'), l: l };
  });
  if (notaEl.cornicione) notaEl.cornicione.g.classList.add('nota--chiara');
  function nota(k, v) { var n = notaEl[k]; if (!n) return; v = cl(v); n.p.style.strokeDashoffset = (n.l * (1 - io(v))).toFixed(1); n.t.style.opacity = sm(rg(v, .55, 1)).toFixed(3); }
  function posizionaNote() { if (!note) return; note.style.left = OX + 'px'; note.style.top = OY + 'px'; note.style.width = 1916 * K + 'px'; note.style.height = 1080 * K + 'px'; }
  var numeri = numero ? numero.children : [];
  var fasiLi = fasi ? fasi.children : [];
  function testi(cc) {
    var Hh = S.H, ik = deco.introK, pa1 = rg(cc, S.ing.t0, S.ing.t1), pa5 = rg(cc, S.usc.t0, S.usc.t1);
    var uno = introFatta ? 1 - rg(cc, S.A.t0 + .55, S.A.t0 + .95) : 0;   /* V10: il titolo lascia la scena quando il disco si allarga sotto di lui */
    if (introFatta) { tx.uno.style.opacity = uno.toFixed(3); tx.uno.style.transform = 'translate3d(0,' + (-(1 - uno) * 28).toFixed(1) + 'px,0)'; tx.uno.style.visibility = uno > .02 ? 'visible' : 'hidden'; tx.uno.style.pointerEvents = uno > .5 ? '' : 'none'; }
    op(tx.fuoco, rg(cc, S.O1.t0 - .1, S.O1.t0 + .3) * (1 - rg(cc, S.O3.t1 - .4, S.usc.t0 + .15)));
    op(tx.tavola, rg(cc, S.E.t0 + .1, S.E.t0 + .45) * (1 - rg(cc, S.G.t0, S.G.t0 + .3)));   /* V11: esce prima che entri il finale (stessa colonna) */
    /* finale: titolo centrale sulla pizza, CTA nel prodotto */
    var fin = rg(cc, S.G.t0 + .35, S.Z.t0 + .2); op(tx.finale, fin, 24);
    var pz = mp(cfg.layout.centroZenit[0] + cfg.layout.spostaZenit[0], cfg.layout.centroZenit[1] + cfg.layout.spostaZenit[1]); 
    /* V11: il titolo finale non copre la pizza: colonna sinistra (desktop) o sopra il piatto (mobile) */
    if (!mobile()) { tx.finale.style.left = (W * .06).toFixed(1) + 'px'; tx.finale.style.top = pz[1] + 'px'; tx.finale.style.transform = 'translate(0,-50%) translate3d(0,' + ((1 - fin) * 24).toFixed(1) + 'px,0)'; }
    else { tx.finale.style.left = ''; tx.finale.style.top = ''; tx.finale.style.transform = 'translate3d(0,' + ((1 - fin) * 24).toFixed(1) + 'px,0)'; }
    scorri.style.opacity = ((1 - rg(cc, 0, .25)) * ik).toFixed(3);
    if (sigillo) sigillo.style.opacity = ((1 - rg(cc, .1, .9)) * ik).toFixed(3);
    /* annotazioni a mano */
    nota('mano', ik * rg(cc, -1, 0) * (1 - rg(cc, S.A.t0 + .35, S.A.t0 + .7)) + (1 - ik) * 0);
    var fuori = 1 - rg(cc, S.H.t0 + .1, S.H.t0 + .35);
    /* V10: annotazioni degli ingredienti tolte (doppione del testo della fascia) */
    nota('cornicione', rg(cc, S.O1.t0 + .3, S.O1.t0 + .7) * (1 - rg(cc, S.O3.t0, S.O3.t0 + .3)));
    /* V11: niente schermata di solo testo. Gli ingredienti entrano nella scena accanto alla pizza, ognuno quando compare davvero:
       il pomodoro mentre cade, il fiordilatte quando la mano lo posa, il basilico alla fine; poi escono insieme quando arriva la pala. */
    if (ingr.length === 3) {
      var tC = S.B2.t0, dC = S.B2.t1 - tC, fuoriI = 1 - rg(cc, S.H.t1 + .05, S.ing.t0 + .25);
      var on = [rg(cc, S.B.t0 + .05, S.B.t0 + .3), rg(cc, tC + .05, tC + .3), rg(cc, tC + dC * .5, tC + dC * .5 + .25)];
      ingr.forEach(function (e, k) { var u = sm(on[k]) * fuoriI; e.style.opacity = u.toFixed(3); e.style.transform = 'translate3d(0,' + ((1 - sm(on[k])) * 38).toFixed(1) + 'px,0)'; });
      testoIngr.style.visibility = cc > S.B.t0 && cc < S.ing.t0 + .3 ? 'visible' : 'hidden';
    }
    /* numerazione delle fasi */
    if (numeri.length === 3) {
      var n1 = ik * (1 - pa1), n2 = sm(rg(cc, S.ing.t1 - .1, S.O1.t0 + .3)) * (1 - pa5), n3 = sm(rg(cc, S.usc.t1 - .1, S.E.t0 + .35)) * (1 - rg(cc, S.Z.t0 - .1, S.Z.t0 + .3));
      [n1, n2, n3].forEach(function (v, i) { numeri[i].style.opacity = v.toFixed(3); numeri[i].style.transform = 'translate3d(' + ((1 - v) * (i === 0 ? 60 : -60)).toFixed(1) + 'px,calc(-50% + ' + (-cc * 10).toFixed(1) + 'px),0)'; });
    }
    /* indice delle fasi */
    if (fasiLi.length === 3) {
      var att = cc < S.ing.t0 + .25 ? 0 : cc < S.usc.t0 + .25 ? 1 : 2;
      for (var f = 0; f < 3; f++) fasiLi[f].classList.toggle('attiva', f === att);
      fasi.style.setProperty('--fase-col', att === 1 ? 'var(--farina)' : 'var(--forno)'); fasi.style.opacity = ik.toFixed(3);
    }
    /* fasce ambra nel forno */
    var am = sm(rg(cc, S.ing.t0 + .1, S.O1.t0 + .4));
    [].forEach.call(document.querySelectorAll('.hero__ambra i'), function (e, i) { e.style.setProperty('--ty', ((1 - sm(rg(am, i * .15, .7 + i * .15))) * 100).toFixed(1) + '%'); });
    /* tovaglietta terracotta: arriva con la tavola, si fa tonda con la camera zenitale */
    if (tovaglietta) {
      var tv = sm(rg(cc, S.usc.t0 + .15, S.E.t0 + .3)), gz = sm(rg(cc, S.G.t0, S.G.t1)), cz = mp(cfg.layout.centroZenit[0] + cfg.layout.spostaZenit[0] * gz, 560 - 20 * gz), tw = 1180 * K, th = tw * lerp(.56, .9, gz);
      tovaglietta.style.left = (cz[0] - tw / 2) + 'px'; tovaglietta.style.top = (cz[1] - th / 2 + (1 - pa5) * 0) + 'px'; tovaglietta.style.width = tw + 'px'; tovaglietta.style.height = th + 'px';
      tovaglietta.style.opacity = tv.toFixed(3); tovaglietta.style.transform = 'scale(' + lerp(.82, 1, tv).toFixed(3) + ')';
    }
  }

  /* farina in sospensione (due profondita'); nel forno diventa scintille. Moto ambientale anche a pagina ferma. */
  var pD = $('polvereDietro'), pF = $('polvereDavanti'), cxPD = pD && pD.getContext('2d'), cxPF = pF && pF.getContext('2d'), part = [], tPart = 0;
  (function () { var r = 7; function rnd() { r = (r * 16807) % 2147483647; return r / 2147483647; }
    for (var i = 0; i < 95; i++) part.push({ x: rnd(), y: rnd(), s: rnd(), v: .15 + rnd() * .5, dav: i >= 78, ph: rnd() * 6.28 }); })();
  function polvere(cc, dtS) {
    if (!cxPD) return; tPart += dtS;
    var pa = { u1: io(rg(cc, S.ing.t0, S.ing.t1)), u5: io(rg(cc, S.usc.t0, S.usc.t1)) };
    var m1 = (1 - pa.u1) * deco.introK, m2 = 0 /* V10: niente scintille di brace: il forno di Eduardo e' elettrico */, m3 = pa.u5 * (1 - rg(cc, S.G.t0, S.Z.t0)) * .5;
    [cxPD, cxPF].forEach(function (x) { x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H); });
    if (m1 + m2 + m3 < .01) return;
    part.forEach(function (p) {
      var x = ((p.x + Math.sin(tPart * .3 + p.ph) * .01) % 1) * W, y = (((p.y - tPart * p.v * .02 - cc * (p.dav ? .09 : .04)) % 1) + 1) % 1 * H;
      var cx = p.dav ? cxPF : cxPD, rr = p.dav ? 6 + p.s * 16 : 1 + p.s * 2.6;
      if (m1 + m3 > .01) {   /* farina */
        var a = (m1 + m3) * (p.dav ? .22 : .75) * (.4 + .6 * p.s), g = cx.createRadialGradient(x, y, 0, x, y, rr);
        g.addColorStop(0, 'rgba(255,252,244,' + a.toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,252,244,0)'); cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, rr, 0, 6.283); cx.fill();
      }
      if (m2 > .01 && !p.dav) { /* scintille calde */
        var yb = (((p.y - tPart * p.v * .09) % 1) + 1) % 1 * H, a2 = m2 * (.5 + .5 * Math.sin(tPart * 3 + p.ph)) * .8, r2 = .8 + p.s * 1.8;
        cx.globalCompositeOperation = 'lighter'; cx.fillStyle = 'rgba(255,170,70,' + a2.toFixed(3) + ')'; cx.beginPath(); cx.arc(x, yb, r2, 0, 6.283); cx.fill(); cx.globalCompositeOperation = 'source-over';
      }
    });
  }

  /* ---------- precarico a finestra ---------- */
  var passo = 0, ordine = cfg.timeline.filter(function (s) { return s.clip && s.fisso === undefined; }).map(function (s) { return s.id; });
  function frameBytes(nome) { var cp = cfg.clip[nome]; if (cp.op) { var d = cp.dim[tier]; return d[0] * d[1] * 4; } var bx = cp.box; return (bx[2] - bx[0]) * (bx[3] - bx[1]) * PXU * PXU * 4; }
  function finestra(cc, dir) {
    if (FILM) {
      var i0 = indiceFilm(cc), av = dir < 0 ? 14 : 40, di = dir < 0 ? 40 : 14, fb = bytesFilm(), k, tot3 = 0; passo++;
      var lista = [i0]; for (k = 1; k <= Math.max(av, di); k++) { if (k <= av && i0 + k < FILM.n) lista.push(i0 + k); if (k <= di && i0 - k >= 0) lista.push(i0 - k); }
      for (k = 0; k < lista.length; k++) { if (tot3 + fb > cap * .85) break; tot3 += fb; voce(urlFilm(lista[k]), fb, k < 6); }
      coda = coda.filter(function (e) { if (e.p === passo) return true; cache.delete(e.u); usati -= e.byte; e.stato = 'morto'; return false; });
      return;
    }
    /* elenco dei fotogrammi che servono, in ordine di priorita': quelli sotto il cursore e davanti (nel verso di marcia),
       poi quelli dietro, poi l'inizio (o la fine) della clip vicina. Il totale resta dentro il budget di memoria. */
    var lista = [], k, corr = null;
    /* V14: i segmenti possono usare sotto-intervalli (da..a) della stessa clip: la finestra lavora sugli indici reali della clip */
    function ck(id) { return S[id].clip; }
    function pr0(id) { return S[id].da || 0; }
    function ult(id) { return S[id].a !== undefined ? S[id].a : cfg.clip[ck(id)].n - 1; }
    function primi(id, m) { for (var q = pr0(id); q <= Math.min(ult(id), pr0(id) + m - 1); q++) lista.push([ck(id), q]); }
    function ultimi(id, m) { for (var q = ult(id); q >= Math.max(pr0(id), ult(id) - m + 1); q--) lista.push([ck(id), q]); }
    ordine.forEach(function (id, n) { var sg = S[id]; if (cc >= sg.t0 - 1e-6 && cc < sg.t1 + 1e-6) corr = n; });
    if (corr === null) {   /* nei tratti senza clip: le due clip confinanti */
      var n2 = ordine.length - 1; for (k = 0; k < ordine.length; k++) if (S[ordine[k]].t0 > cc) { n2 = k; break; }
      if (cc < S.A.t0) n2 = 0;
      if (dir > 0 || n2 === 0) { primi(ordine[n2], 24); if (n2 > 0) ultimi(ordine[n2 - 1], 10); }
      else { ultimi(ordine[Math.max(0, n2 - 1)], 10); primi(ordine[n2], 24); }
    } else {
      var id = ordine[corr], sg = S[id], cn = sg.clip, lo = pr0(id), hi = ult(id), i0 = indiceFrame(sg, cl(cc, sg.t0, sg.t1 - 1e-3));
      var maxFr = Math.max(12, Math.floor(cap * .72 / frameBytes(cn)));
      var av = Math.round(maxFr * .58), di = maxFr - av - 14; if (dir < 0) { var tt = av; av = di; di = tt; }
      lista.push([cn, i0]);
      for (k = 1; k <= Math.max(av, di); k++) { if (k <= av && i0 + k <= hi) lista.push([cn, i0 + k]); if (k <= di && i0 - k >= lo) lista.push([cn, i0 - k]); }
      var nx = ordine[corr + 1], pv = ordine[corr - 1];
      if (dir >= 0) { if (nx) primi(nx, 14); if (pv) ultimi(pv, 6); }
      else { if (pv) ultimi(pv, 14); if (nx) primi(nx, 6); }
    }
    passo++;
    var tot2 = 0;
    for (k = 0; k < lista.length; k++) {
      var nm = lista[k][0], fb = frameBytes(nm);
      if (tot2 + fb > cap * .85) break; tot2 += fb;
      voce(url(nm, lista[k][1] + 1), fb, k < 8);
    }
    /* le richieste non ancora partite e ormai fuori finestra vengono scartate (scroll veloce: niente coda arretrata) */
    coda = coda.filter(function (e) { if (e.p === passo) return true; cache.delete(e.u); usati -= e.byte; e.stato = 'morto'; return false; });
  }

  /* ---------- ciclo: il cursore insegue lo scroll ---------- */
  var vMax = cfg.velocita && cfg.velocita.max || 2.4, kSeg = cfg.velocita && cfg.velocita.rigidezza || 9;
  var corsaTop = 0, vivo = true, pronto = false, ultimoDir = 1, scrollY0 = 0;
  function leggiBersaglio() {
    var r = corsa.getBoundingClientRect(), sv = (-r.top) / innerHeight;   /* svh scorsi dentro la corsa */
    bersaglio = scrollToStory(sv);
  }
  var tocco = matchMedia('(pointer: coarse)').matches;
  var tauB = tocco ? ((cfg.velocita && cfg.velocita.tauTocco) || .045) : ((cfg.velocita && cfg.velocita.tau) || .02), ultimoT = 0, disegnati = 0;
  function ciclo(tm, dt) {
    if (!vivo || !pronto) return;
    dt = Math.min(.05, (dt || 16.7) / 1000);
    leggiBersaglio();
    var c0 = c;
    if (MOT === 'A') { c = bersaglio; }
    else if (MOT === 'B') {
      var err = bersaglio - c;
      c += err * (1 - Math.exp(-dt / tauB));          /* un solo filtro esponenziale: risposta immediata, coda brevissima */
      if (Math.abs(bersaglio - c) < .002) c = bersaglio;
    } else {
      var err2 = bersaglio - c, want = cl(err2 * kSeg, -vMax, vMax);
      vel = lerp(vel, want, 1 - Math.exp(-dt * 28));
      if (Math.abs(err2) < .0004) { vel = 0; c = bersaglio; } else c += vel * dt;
    }
    c = cl(c, 0, tot);
    if (MOT !== 'C') vel = dt > 0 ? (c - c0) / dt : 0;
    if (vel !== 0) ultimoDir = vel > 0 ? 1 : -1;
    /* V10: "fermo" dopo ~120 ms senza movimento: un solo ridisegno che sceglie il fotogramma nitido */
    if (Math.abs(vel) < .02 && c === bersaglio) { quietoMs += dt * 1000; if (!fermo && quietoMs > 120) { fermo = true; forzare = true; } } else { quietoMs = 0; if (fermo) { fermo = false; } }
    var dis = false;
    if (Math.abs(c - ultimoDisegno) > 1e-5 || ultimoTier !== tier || forzare) {
      ultimoDisegno = c; ultimoTier = tier; forzare = false;
      var t0 = performance.now(); mancanti = 0; disegna(c); finestra(c, ultimoDir); dis = true; disegnati++;
      if (MISURA) LOG.push([+performance.now().toFixed(2), +scrollY.toFixed(1), +bersaglio.toFixed(4), +c.toFixed(4), frameMostrato, mancanti, +(performance.now() - t0).toFixed(2)]);
    } else if (MISURA) LOG.push([+performance.now().toFixed(2), +scrollY.toFixed(1), +bersaglio.toFixed(4), +c.toFixed(4), frameMostrato, -1, 0]);
    if (typeof polvere === 'function') polvere(c, dt);
    pulisci();
  }
  var forzare = true;
  ridisegna = function () { forzare = true; };

  /* ---------- ingresso ---------- */
  function riga1() {   /* i primi fotogrammi e gli sprite: bastano a far partire l'ingresso */
    var l = [], k;
    if (FILM) { for (k = 0; k < 8; k++) l.push(voce(urlFilm(k), bytesFilm(), true)); }   /* V13: i primi fotogrammi del film */
    else { var by = frameBytes('A'); for (k = 0; k < 8; k++) l.push(voce(url('A', k + 1), by, true)); }
    return new Promise(function (ok) {
      var n = 0, t0 = performance.now();
      (function att() { var pronti = l.filter(function (e) { return e.stato === 'ok' || e.stato === 'err'; }).length; if (pronti >= 4 || performance.now() - t0 > 6000) ok(); else setTimeout(att, 50); })();
    });
  }

  if (FILM) {   /* un solo livello: i fondali e gli sprite sono dentro il film */
    [].forEach.call(document.querySelectorAll('.hero__pannello, .hero__polvere, #heroProdDentro'), function (e) { e.style.visibility = 'hidden'; });
    vista.style.visibility = 'hidden';
  }
  /* ?debug=1: pannello diagnostico (mai visibile nel sito normale). Tasti , e . = fotogramma precedente/successivo */
  if (/[?&]debug=1/.test(location.search)) {
    var pd = document.createElement('pre'); pd.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99999;margin:0;padding:8px 10px;background:rgba(20,16,12,.82);color:#f3e9d7;font:11px/1.35 ui-monospace,monospace;pointer-events:none;white-space:pre';
    document.body.appendChild(pd);
    var tDec = [], tq0 = 0;
    setInterval(function () {
      var sgA = segs.filter(function (s) { return c >= s.t0 && c < s.t1; })[0];
      var st = {}; cache.forEach(function (e) { st[e.stato] = (st[e.stato] || 0) + 1; });
      pd.textContent = 'scroll ' + (scrollY / Math.max(1, scrollTot) * 100).toFixed(1) + '%  storia ' + c.toFixed(3) + ' / ' + tot.toFixed(2) + ' s\n' +
        'scena ' + (sgA ? sgA.id : '-') + (FILM ? '  film fotogramma chiesto ' + dbg.chiesto + '  mostrato ' + dbg.mostrato + '  saltati ' + dbg.saltati : '  livello ' + frameMostrato) + '\n' +
        'livelli: ' + (FILM ? 'film (1)' : 'composizione') + '  cache ' + JSON.stringify(st) + '  ' + Math.round(usati / 1048576) + ' MB\n' +
        'decodifica media ' + (DEC.length ? (DEC.slice(-30).reduce(function (a, b) { return a + b; }, 0) / Math.min(30, DEC.length)).toFixed(0) : '-') + ' ms  mancanti ' + mancanti;
    }, 150);
    addEventListener('keydown', function (ev) {
      if (ev.key !== ',' && ev.key !== '.') return;
      var f = FILM ? FILM.fps : FPS, i = Math.round(c * f) + (ev.key === '.' ? 1 : -1); E.hero.vai(Math.max(0, i) / f);
    });
  }
  dimensiona();
  var prima = riga1();
  var rt; addEventListener('resize', function () {
    clearTimeout(rt); rt = setTimeout(function () { dimensiona(); forzare = true; if (window.ScrollTrigger) ScrollTrigger.refresh(); }, 90);
  });
  /* all'ingresso il testo uno e' nascosto: lo anima l'intro GSAP */
  tx.uno.style.opacity = 0;
  [tx.gesto, tx.fuoco, tx.tavola, tx.finale].forEach(function (e) { e.style.opacity = 0; e.style.visibility = 'hidden'; });
  if (E.smooth && E.smooth.ferma) E.smooth.ferma();
  document.documentElement.style.overflow = 'hidden';
  gsap.set('.hero__titolo .parola>span', { yPercent: 115 });
  gsap.set('#testoUno .hero__sotto, #testoUno .hero__azione', { opacity: 0, y: 14 });
  /* V7 - ingresso coordinato con la salsa del loader che si ritira dal basso (1,2-1,8 s):
     il soggetto si assesta (scala 1,035 -> 1, lieve risalita) mentre viene scoperto; titolo, testo, CTA, testata e sigillo
     entrano quando la salsa libera la loro zona. Nessuna sfocatura. Lo scroll si sblocca subito (0,2 s):
     se l'utente scorre durante l'ingresso, l'ingresso si completa in un attimo. */
  /* V9 - ingresso (~0,9 s), coordinato con la salsa del loader che si ritira e scopre il fondo farina:
     soggetto che entra dal basso e si assesta, numerazione "01" che scorre dietro, titolo rivelato parola per parola,
     annotazione tracciata a mano, farina che compare, testata, CTA, sigillo e indice delle fasi. Nessuna sfocatura. */
  /* V9b - coreografia (Emil Kowalski "choreograph" + MotionSites): un solo momento orchestrato, ~1,3 s, che parte quando la salsa
     ha gia' scoperto meta' schermo (prima l'ingresso avveniva sotto la salsa e non si vedeva).
     Protagonista: il panetto (sale e si assesta, la mossa piu' ampia). Titolo: righe mascherate che salgono con ritardi decrescenti.
     Supporto: testo e CTA, movimento piu' corto. Decorazioni (annotazione, numerale, farina, sigillo): si disegnano o dissolvono.
     Nessuna sfocatura; interrompibile (rotella/tocco -> si completa in un attimo); lo scroll si sblocca subito. */
  gsap.set(cvF, { scale: .94, yPercent: 6, transformOrigin: '62% 72%' });
  gsap.set('#testoUno .hero__occhiello', { opacity: 0, y: 10 });
  var intro = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' }, onUpdate: function () { forzare = true; }, onComplete: function () { gsap.set(cvF, { clearProps: 'transform' }); deco.introK = 1; forzare = true; } });
  intro.add(avviaScroll, 0)
       .to(cvF, { scale: 1, yPercent: 0, duration: 1.15 }, 0)
       .set('#testoUno', { opacity: 1 }, 0)
       .to('.hero__titolo .parola>span', { yPercent: 0, duration: .85, stagger: { amount: .34, ease: 'power2.out' } }, .12)
       .to('#testoUno .hero__sotto, #testoUno .hero__azione', { opacity: 1, y: 0, duration: .6, stagger: .08, ease: 'power3.out' }, .5)
       .from('.testata', { yPercent: -100, opacity: 0, duration: .7 }, .22)
       .to(deco, { introK: 1, duration: .9, ease: 'power2.out' }, .4)
       .from('#sigillo', { opacity: 0, scale: .9, rotation: -24, duration: .8 }, .62)
       .from('#fasi', { opacity: 0, duration: .5, ease: 'power2.out' }, .8);
  var accelera = function () { if (intro.isActive()) intro.timeScale(4); };
  addEventListener('wheel', accelera, { passive: true }); addEventListener('touchmove', accelera, { passive: true }); addEventListener('keydown', accelera);
  pronto = true; disegna(0); gsap.ticker.add(ciclo);
  if (E.loader) { E.loader.richiedi(prima); E.loader.alVia(function () { if (vivo) gsap.delayedCall(.32, function () { if (vivo) intro.play(); }); }); } else prima.then(function () { intro.play(); });

  function precaricaTutto() {
    if (location.protocol === 'file:' || !window.fetch) return;
    var lista = [], t = tier;
    if (FILM) { for (var q = 0; q < FILM.n; q++) lista.push(urlFilm(q)); }
    else ordine.forEach(function (id) { for (var i = 1; i <= cfg.clip[id].n; i++) lista.push(url(id, i)); });
    var k = 0, attivi = 0;
    (function avanti() {
      while (attivi < 3 && k < lista.length) {
        var u = lista[k++]; if (blobs.has(u)) continue; attivi++;
        fetch(u).then(function (r) { return r.ok ? r.blob() : null; }).then((function (u) { return function (b) { if (b && t === tier) blobs.set(u, b); }; })(u), function () {})
          .then(function () { attivi--; if (vivo && t === tier) avanti(); });
      }
    })();
  }
  function avviaScroll() {
    if (introFatta) return;
    introFatta = true;
    setTimeout(precaricaTutto, 900); gsap.set('#testoUno', { opacity: '' });
    gsap.set('#testoUno .hero__sotto, #testoUno .hero__azione', { clearProps: 'transform' });
    document.documentElement.style.overflow = '';
    if (E.smooth && E.smooth.avvia) E.smooth.avvia();
    if (window.ScrollTrigger) ScrollTrigger.refresh();
    forzare = true;
    if (E.avviaSezioni) E.avviaSezioni();
  }

  E.hero = {
    /* verifiche: porta lo scroll al secondo di storia `s` (e il cursore con lui) */
    vai: function (s) {
      var sv = 0, k; s = cl(s, 0, tot);
      for (k = 0; k < segs.length; k++) if (s <= segs[k].t1) { sv = segs[k].s0 + (s - segs[k].t0) * segs[k].w; break; }
      var r = corsa.getBoundingClientRect(); scrollTo(0, scrollY + r.top + sv * innerHeight);
      c = s; vel = 0; forzare = true; leggiBersaglio(); c = s; disegna(s);
    },
    stato: function () { return { film: FILM ? [dbg.chiesto, dbg.mostrato, dbg.saltati] : null, mancanti: mancanti, OX: OX, OY: OY, c: c, target: bersaglio, vel: vel, tot: tot, scrollTot: scrollTot, tier: tier, K: K, dpr: dpr, attive: attive, coda: coda.length, cache: cache.size, stati: (function () { var o = {}; cache.forEach(function (e) { o[e.stato] = (o[e.stato] || 0) + 1; }); return o; })(), MB: Math.round(usati / 1048576), segs: segs.map(function (s) { return [s.id, +s.t0.toFixed(2), +s.t1.toFixed(2), +s.s0.toFixed(2)]; }) }; },
    segmenti: segs,
    motore: MOT,
    storiaDaScroll: function (px) { var r = corsa.getBoundingClientRect(); return scrollToStory((px - (scrollY + r.top)) / innerHeight); },
    misure: function () { var l = LOG, d = DEC; LOG = []; DEC = []; return { log: l, decod: d }; },
    distruggi: function () {
      vivo = false; gsap.ticker.remove(ciclo); if (intro) intro.kill();
      cache.forEach(function (e) { chiudi(e); }); cache.clear();
      document.documentElement.style.overflow = '';
    }
  };
  addEventListener('pagehide', function (e) { if (!e.persisted && E.hero) E.hero.distruggi(); });
})(window.Eduardo);
