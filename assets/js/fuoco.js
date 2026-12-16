/* «FARINA, ACQUA E TEMPO» / «IL RESTO LO FA IL FUOCO» — due scene cinematografiche.
   Desktop: scena fissata (pin, scrub) di circa 180% di scroll. Scena 01 (impasto): il riquadro si allarga fino a coprire lo schermo, il titolo sale
   riga per riga. Transizione: crossfade dei media (con leggero zoom) e titoli coordinati (esce il primo, entra il secondo). Scena 02 (cottura): il video
   del forno e' guidato dallo scroll (scrub). La sezione successiva (storia) non entra prima della fine del pin; all'indietro tutto si riavvolge.
   Video: preparato quando la sezione sta per entrare (preload differito). Senza video, con reduced-motion o su dispositivi deboli subentrano le
   fotografie macro. Mobile: niente pin, niente video: due blocchi (foto + titolo) che si rivelano mentre si scorre. Percorsi e tempi: media-config.js. */
(function (E) {
  var scena = document.getElementById('fuocoScena'), sc1 = document.getElementById('fuocoSc1'), sc2 = document.getElementById('fuocoSc2'), boxVideo = document.getElementById('fuocoVideo');
  if (!scena || !sc1 || !sc2) return;
  var cfg = (E.media && E.media.fuoco) || {}, foto = cfg.foto || [];
  var ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* le fotografie (sempre presenti: sono la scena su mobile e il ripiego del video) */
  [sc1, sc2].forEach(function (sc, i) {
    var ph = sc.querySelector('.fuoco__ph'), im = document.createElement('img');
    im.src = foto[i] || ''; im.alt = ''; im.decoding = 'async'; im.draggable = false; if (i) im.loading = 'lazy';
    ph.insertBefore(im, ph.firstChild);
  });
  var titoli = [].slice.call(scena.querySelectorAll('.fuoco__titolo'));
  if (ridotto || !window.gsap || !E.sezione) return;

  /* ---------- video della cottura (solo desktop, solo dispositivi in grado): guidato dallo scroll ---------- */
  var video = null, pronto = false, daFare = -1, tlRef = null, T0 = 0;
  var inizio = (cfg.cottura && cfg.cottura.da) || 4.1;
  function cerca(t) {
    if (!video || !pronto) return;
    if (video.seeking) { daFare = t; return; }
    if (Math.abs(video.currentTime - t) > .02) video.currentTime = t;
  }
  function tempoDa(p) {   /* p: avanzamento della sola scena 02 (0..1) */
    var fine = Math.max(inizio, ((video && video.duration) || 15.3) - .06);
    return inizio + (fine - inizio) * Math.max(0, Math.min(1, p));
  }
  function creaVideo() {
    if (video || !cfg.video || E.potenza() === 'bassa') return;
    var v = document.createElement('video'); v.muted = true; v.loop = false; v.playsInline = true; v.preload = 'auto';
    v.setAttribute('aria-hidden', 'true'); v.setAttribute('disablepictureinpicture', '');
    if (cfg.poster) v.poster = cfg.poster;
    var fonti = [];
    if (cfg.video.webm && v.canPlayType('video/webm; codecs="vp9"')) fonti.push(cfg.video.webm);
    if (cfg.video.mp4) fonti.push(cfg.video.mp4);
    if (!fonti.length) return;
    var k = 0;
    v.addEventListener('error', function () { if (++k < fonti.length) { v.src = fonti[k]; v.load(); } else { pronto = false; boxVideo.classList.remove('con-video'); v.remove(); video = null; } });
    v.addEventListener('loadeddata', function () { pronto = true; boxVideo.classList.add('con-video'); aggiorna(); }, { once: true });
    v.addEventListener('seeked', function () { if (daFare >= 0) { var t = daFare; daFare = -1; cerca(t); } });
    v.src = fonti[0]; boxVideo.insertBefore(v, boxVideo.firstChild); video = v;
  }
  function aggiorna() {
    if (!tlRef || !pronto) return;
    var p = (tlRef.time() - T0) / (tlRef.duration() - T0);
    cerca(tempoDa(p));
  }

  E.sezione(function (mm) {
    /* ---------- DESKTOP: pin + scrub ---------- */
    mm.add('(min-width: 901px)', function () {
      var U = 10, parole = titoli.map(function (t) { return E.reveal.spezza(t); });
      var fig1 = sc1.querySelector('.fuoco__fig'), img1 = sc1.querySelector('img'), fig2 = sc2.querySelector('.fuoco__fig'), img2 = sc2.querySelector('img');
      var da = 'inset(24% 7% 20% 46%)', tutto = 'inset(0% 0% 0% 0%)';
      T0 = 5.2;   /* da qui in poi la scena 02 e' sullo schermo e il video scorre */
      gsap.set(fig1, { clipPath: da }); gsap.set(img1, { scale: 1.3 });
      gsap.set(sc2, { opacity: 0 }); gsap.set(img2, { scale: 1.12 });
      parole.forEach(function (p) { gsap.set(p, { yPercent: 118 }); });

      var fine = '+=' + ((cfg.scroll && cfg.scroll.desktop) || 180) + '%';
      var tl = gsap.timeline({ defaults: { ease: 'none' }, onUpdate: aggiorna,
        scrollTrigger: { trigger: scena, start: 'top top', end: fine, pin: true, scrub: .8, anticipatePin: 1, invalidateOnRefresh: true } });
      tlRef = tl;
      /* SCENA 01: il riquadro cresce, il titolo sale, la foto "respira" lentamente */
      tl.to(fig1, { clipPath: tutto, duration: 2.2, ease: 'power3.inOut' }, 0)
        .to(img1, { scale: 1, duration: 2.6, ease: 'power2.out' }, 0)
        .to(parole[0], { yPercent: 0, duration: 1.2, ease: 'power3.out', stagger: .12 }, 1.2)
        .to(img1, { scale: 1.07, duration: 2.6, ease: 'none' }, 2.6)
        /* TRANSIZIONE (4.2-5.6): esce il titolo 1, crossfade dei media, entra il titolo 2 */
        .to(parole[0], { yPercent: -118, duration: .8, ease: 'power2.in', stagger: .06 }, 4.2)
        .to(sc2, { opacity: 1, duration: 1.4, ease: 'power1.inOut' }, 4.4)
        .to(img2, { scale: 1, duration: 3.6, ease: 'power2.out' }, 4.4)
        .to(fig1, { opacity: 0, duration: 1, ease: 'power1.inOut' }, 5.2)
        .to(parole[1], { yPercent: 0, duration: 1.2, ease: 'power3.out', stagger: .12 }, 5.2)
        /* SCENA 02: il video scorre con lo scroll; il titolo resta fino alla fine del pin */
        .to({}, { duration: .1 }, U - .1);

      /* il video si prepara quando la sezione e' a due schermi di distanza */
      var presenza = ScrollTrigger.create({ trigger: document.getElementById('fuoco'), start: 'top 220%', end: function () { return tl.scrollTrigger.end + innerHeight; },
        onEnter: creaVideo, onEnterBack: creaVideo });
      return function () { presenza.kill(); tlRef = null; gsap.set([sc2, fig1, fig2, img1, img2].concat(parole), { clearProps: 'all' }); };
    });

    /* ---------- MOBILE: scorrimento naturale, rivelazioni leggere ---------- */
    mm.add('(max-width: 900px)', function () {
      var st = [], anim = [];
      [sc1, sc2].forEach(function (sc, i) {
        var fig = sc.querySelector('.fuoco__fig'), im = sc.querySelector('img'), p = E.reveal.spezza(titoli[i]);
        gsap.set(fig, { clipPath: i % 2 ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)' }); gsap.set(im, { scale: 1.1 }); gsap.set(p, { yPercent: 118 });
        st.push(ScrollTrigger.create({ trigger: sc, start: 'top 80%', once: true, onEnter: function () {
          gsap.to(fig, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'power3.inOut' });
          gsap.to(im, { scale: 1, duration: 1.5, ease: 'power2.out' });
          gsap.to(p, { yPercent: 0, duration: .9, ease: 'power3.out', stagger: .1, delay: .35 });
        } }));
        anim.push(fig, im, p);
      });
      return function () { st.forEach(function (s) { s.kill(); }); gsap.set([].concat.apply([], anim), { clearProps: 'all' }); };
    });
  });

  E.fuoco = { distruggi: function () { if (video) { video.removeAttribute('src'); video.load(); video.remove(); video = null; } } };
  addEventListener('pagehide', function (e) { if (!e.persisted) E.fuoco.distruggi(); });
})(window.Eduardo);
