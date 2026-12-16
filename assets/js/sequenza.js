/* MOTORE DELLA SEQUENZA: disegna la pizza dell'hero in uno di tre modi, tutti con la stessa interfaccia.
     E.potenza()                      -> 'alta' | 'media' | 'bassa'
     E.creaRenderer(cfg, opzioni)     -> { modo, intro, pronto, aggiorna(s), ridimensiona(), distruggi(), alFallire(cb) }
   s = { rx, rz, sp }  (inclinazione, rotazione, apertura degli strati: gli stessi numeri del modello 3D provvisorio)
   'strati' usa rx, rz, sp. 'frame' e 'video' li riducono a un solo avanzamento t (0 = pizza intera, 1 = aperta).
   La logica dello scroll (hero.js) non sa quale modo sta girando. */
window.Eduardo = window.Eduardo || {};
(function (E) {
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function pad(n, c) { n = String(n); while (n.length < c) n = '0' + n; return n; }

  /* quanto e' potente il dispositivo: decide risoluzione, numero di frame, Lenis */
  E.potenza = function () {
    var c = navigator.connection || {}, mem = navigator.deviceMemory || 8, core = navigator.hardwareConcurrency || 8;
    if (c.saveData || mem <= 2 || core <= 2) return 'bassa';
    if (matchMedia('(max-width: 900px)').matches || mem <= 4 || core <= 4) return 'media';
    return 'alta';
  };

  /* riduzione (rx, sp) -> avanzamento unico: la prima parte e' l'inclinazione, la seconda l'apertura */
  function avanzamento(s) { return clamp(.4 * (s.rx / 58) + .6 * s.sp, 0, 1); }

  /* ---------- 'strati': disegni SVG provvisori ---------- */
  function strati(o) {
    var els = [];
    E.ordineStrati.forEach(function (k) {
      var d = document.createElement('div'); d.className = 'strato';
      d.innerHTML = '<svg viewBox="-250 -250 500 500" aria-hidden="true">' + E.strati[k]() + '</svg>';
      o.host.appendChild(d); els.push(d);
    });
    return {
      modo: 'strati', intro: els, pronto: Promise.resolve(true),
      aggiorna: function (s) {
        o.host.style.transform = 'rotateX(' + s.rx + 'deg) rotateZ(' + s.rz + 'deg)';
        var passo = o.spaziatura() * s.sp;
        for (var i = 0; i < els.length; i++) els[i].style.transform = 'translateZ(' + ((i - 2) * passo) + 'px)';
      },
      ridimensiona: function () {},
      distruggi: function () { els.forEach(function (e) { e.remove(); }); els = []; o.host.style.transform = ''; },
      alFallire: function () {}
    };
  }

  /* poster: immagine fissa sotto il canvas/video; resta finche' il primo frame non e' pronto */
  function poster(o, src) {
    if (!src) return null;
    var im = new Image(); im.className = 'hero__poster'; im.alt = ''; im.decoding = 'async'; im.setAttribute('fetchpriority', 'high');
    im.onerror = function () { im.remove(); }; im.src = src;
    o.host.parentNode.insertBefore(im, o.host);
    return im;
  }

  /* ---------- 'frame': sequenza WebP su canvas ---------- */
  function frame(o, cfg) {
    var f = cfg.frame, pot = o.potenza, mob = pot !== 'alta' && f.mobile;
    var cartella = mob ? f.mobile.cartella : f.cartella,
        larg = mob ? f.mobile.larghezza : f.larghezza, alt = mob ? f.mobile.altezza : f.altezza,
        passo = pot === 'alta' ? 1 : Math.max(1, f.passoMobile || 2) * (pot === 'bassa' ? 2 : 1);
    var idx = [];
    for (var n = f.da; n <= f.a; n += passo) idx.push(n);
    if (idx[idx.length - 1] !== f.a) idx.push(f.a);
    var N = idx.length, imgs = new Array(N), ok = new Array(N), corrente = -1, richiesto = 0,
        morto = false, falliscono = [], px = 0;

    var canvas = document.createElement('canvas'); canvas.className = 'hero__frame'; canvas.setAttribute('aria-hidden', 'true');
    var ctx = canvas.getContext('2d');
    o.host.style.transform = '';
    o.host.appendChild(canvas);
    var post = poster(o, cfg.poster);

    function url(i) { return cartella + f.nome.replace('{n}', pad(idx[i], f.cifre)); }

    /* il canvas ha la risoluzione che serve davvero: dimensione a schermo x DPR (max 2, 1 se debole), mai oltre il file */
    function misura() {
      var dpr = Math.min(devicePixelRatio || 1, pot === 'alta' ? 2 : 1);
      var v = Math.min(Math.round(o.pizza.offsetWidth * (o.scalaMax() || 1) * dpr), Math.max(larg, alt));
      if (v < 2) v = 2;
      if (v !== px) { px = canvas.width = canvas.height = v; corrente = -1; }
    }
    function disegna(i) {
      var j = i, d = 0;   /* il frame piu' vicino gia' caricato */
      while (!ok[j]) { d++; if (i - d >= 0 && ok[i - d]) { j = i - d; break; } if (i + d < N && ok[i + d]) { j = i + d; break; } if (d > N) return; }
      if (j === corrente) return;
      corrente = j;
      var k = Math.min(px / larg, px / alt), w = larg * k, h = alt * k;
      ctx.clearRect(0, 0, px, px);
      ctx.drawImage(imgs[j], (px - w) / 2, (px - h) / 2, w, h);
    }
    function carica(i) {
      return new Promise(function (res) {
        if (morto || ok[i] || imgs[i]) return res(ok[i]);
        var im = new Image(); im.decoding = 'async'; imgs[i] = im;
        im.onload = function () {
          var fine = function () { ok[i] = true; if (!morto && Math.abs(i - richiesto) <= 2) disegna(richiesto); res(true); };
          if (im.decode) im.decode().then(fine, fine); else fine();
        };
        im.onerror = function () { falliscono.push(i); res(false); };
        im.src = url(i);
      });
    }

    /* ordine di caricamento: dal grossolano al fine (primo, ultimo, metà, quarti...) */
    function ordine() {
      var out = [], vis = {};
      function aggiungi(i) { if (!vis[i]) { vis[i] = 1; out.push(i); } }
      aggiungi(0); aggiungi(N - 1);
      var k = Math.max(2, f.chiavi || 10);
      for (var q = 1; q < k - 1; q++) aggiungi(Math.round(q * (N - 1) / (k - 1)));
      var chiavi = out.length;
      for (var salto = Math.floor(N / 2); salto >= 1; salto = Math.floor(salto / 2)) for (var i = 0; i < N; i += salto) aggiungi(i);
      for (var r = 0; r < N; r++) aggiungi(r);
      return { lista: out, chiavi: chiavi };
    }

    var cb = null, fallito = false;
    function cadi() { if (!fallito) { fallito = true; if (cb) cb(); } }

    var pronto = new Promise(function (res) {
      misura();
      if (o.soloPrimo) {   /* alternativa statica: basta il primo frame */
        carica(0).then(function (b) { if (b) disegna(0); else cadi(); res(b); });
        return;
      }
      var ord = ordine(), pos = 0, attivi = 0, max = pot === 'alta' ? 6 : 3, chiaviOk = 0, risolto = false;
      function esito(b) {
        if (risolto) return;
        if (!b && falliscono.length > 1) { risolto = true; cadi(); res(false); return; }   /* piu' di un frame manca: sequenza inutilizzabile */
        if (b && ++chiaviOk >= ord.chiavi) { risolto = true; if (post) post.classList.add('is-via'); res(true); }
      }
      function prossimo() {
        if (morto) return;
        while (attivi < max && pos < ord.lista.length) {
          (function (i, chiave) {
            attivi++;
            carica(i).then(function (b) { attivi--; if (chiave) esito(b); prossimo(); });
          })(ord.lista[pos], pos < ord.chiavi); pos++;
        }
      }
      /* i frame chiave partono subito, il resto aspetta un momento di calma del browser */
      var avvio = function () { prossimo(); };
      if (window.requestIdleCallback) requestIdleCallback(avvio, { timeout: 600 }); else setTimeout(avvio, 200);
    });

    return {
      modo: 'frame', intro: [canvas], pronto: pronto,
      aggiorna: function (s) { richiesto = Math.round(avanzamento(s) * (N - 1)); disegna(richiesto); },
      ridimensiona: function () { misura(); disegna(richiesto); },
      distruggi: function () {
        morto = true;
        imgs.forEach(function (im) { if (im) { im.onload = im.onerror = null; im.src = ''; } });
        imgs = []; ok = []; canvas.width = canvas.height = 0; canvas.remove(); if (post) post.remove();
      },
      alFallire: function (fn) { cb = fn; if (fallito) fn(); }
    };
  }

  /* ---------- 'video': video controllato dallo scroll ---------- */
  function video(o, cfg) {
    var v = document.createElement('video'), vc = cfg.video || {}, cb = null, fallito = false, morto = false, bersaglio = 0, raf = 0;
    v.className = 'hero__video'; v.muted = true; v.playsInline = true; v.preload = 'auto'; v.loop = false;
    v.setAttribute('aria-hidden', 'true'); v.setAttribute('disablepictureinpicture', '');
    /* prima WebM (se il browser lo regge), poi MP4: se uno manca o non parte si prova l'altro */
    var fonti = [];
    if (vc.webm && v.canPlayType && v.canPlayType('video/webm; codecs="vp9"')) fonti.push(vc.webm);
    if (vc.mp4) fonti.push(vc.mp4);
    var src = fonti[0];
    if (!src) { fallito = true; }
    o.host.style.transform = '';
    o.host.appendChild(v);
    var post = poster(o, cfg.poster);
    function cadi() { if (!fallito) { fallito = true; if (cb) cb(); } }
    var pronto = new Promise(function (res) {
      if (!src) { res(false); return; }
      var k = 0;
      v.addEventListener('loadeddata', function () { if (post) post.classList.add('is-via'); res(true); }, { once: true });
      v.addEventListener('error', function () {
        if (morto) return;
        if (++k < fonti.length) { v.src = fonti[k]; v.load(); } else { cadi(); res(false); }
      });
      v.src = src; v.load();
    });
    /* un solo seek alla volta: se il browser sta ancora cercando, si aggiorna al prossimo giro */
    function giro() {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      if (morto || !v.duration) return;
      if (!v.seeking && Math.abs(v.currentTime - bersaglio) > 1 / 90) v.currentTime = bersaglio;
      if (v.seeking || Math.abs(v.currentTime - bersaglio) > 1 / 90) raf = requestAnimationFrame(giro);
    }
    return {
      modo: 'video', intro: [v], pronto: pronto,
      aggiorna: function (s) {
        bersaglio = avanzamento(s) * (v.duration || 0);
        giro();
      },
      ridimensiona: function () {},
      distruggi: function () { morto = true; cancelAnimationFrame(raf); v.pause(); v.removeAttribute('src'); v.load(); v.remove(); if (post) post.remove(); },
      alFallire: function (fn) { cb = fn; if (fallito) fn(); }
    };
  }

  /* crea il renderer richiesto dalla configurazione; se qualcosa non va, strati */
  E.creaRenderer = function (cfg, o) {
    cfg = cfg || {};
    var modo = cfg.modo || 'strati';
    if (o.potenza === 'bassa' && modo === 'video') modo = (cfg.frame ? 'frame' : 'strati');   /* il video a scrub pesa: sui dispositivi deboli no */
    if (modo === 'frame' && cfg.frame) return frame(o, cfg);
    if (modo === 'video' && cfg.video) return video(o, cfg);
    return strati(o);
  };
})(window.Eduardo);
