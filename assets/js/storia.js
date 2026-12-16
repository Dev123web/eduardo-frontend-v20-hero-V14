/* STORIA. Legge Eduardo.data.storia.
   Base: racconto verticale (mobile, reduced-motion, senza GSAP).
   Desktop con GSAP: la sezione prende .storia--orizz, la scena si fissa e la pista scorre in orizzontale (scrub, 1 a 1 con lo scroll
   moltiplicato per .75). Anno, foto e testo di ogni tappa entrano quando la tappa compare (maschera, clip-path), non prima.
   Mobile: ogni tappa si rivela con clip-path mentre si scorre in modo nativo. */
(function (E) {
  var sez = document.getElementById('storia'), pista = document.getElementById('storiaPista'); if (!sez || !pista) return;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var breve = sez.classList.contains('storia--breve');
  var tappe = breve ? [].slice.call(pista.querySelectorAll('.tappa')).map(function(t) { return { anno: t.dataset.anno }; }) : E.data.storia;

  if (!breve) pista.insertAdjacentHTML('beforeend', tappe.map(function (t) {
    return '<article class="tappa' + (t.foto ? '' : ' tappa--tipo') + '" aria-label="' + esc(t.anno + ', ' + t.titolo) + '">' +
      (t.foto ? '<figure class="tappa__foto"><img src="' + esc(t.foto) + '" alt="' + esc(t.alt || '') + '" loading="lazy" decoding="async" draggable="false"></figure>'
        /* V9: anni senza fotografia d'archivio -> tavola tipografica (nessuna immagine inventata) */
        : '<figure class="tappa__foto tappa__foto--tipo" aria-hidden="true"><span class="tappa__tipo"><b>' + esc(t.titolo) + '.</b></span></figure>') +
      '<div class="tappa__colonna"><div class="tappa__anno" aria-hidden="true">' + String(t.anno).split('').map(function (c) { return '<span><i>' + esc(c) + '</i></span>'; }).join('') + '</div>' +
      '<div class="tappa__testo"><h3>' + esc(t.titolo) + '</h3><p>' + esc(t.testo) + '</p></div></div></article>';
  }).join(''));
  var els = [].slice.call(pista.querySelectorAll('.tappa'));
  var elenco = document.getElementById('storiaAnni');
  elenco.innerHTML = tappe.map(function (t, i) { return '<li><button type="button" data-i="' + i + '">' + esc(t.anno) + '</button></li>'; }).join('');
  var bottoni = [].slice.call(elenco.querySelectorAll('button')), barra = document.getElementById('storiaBarra');

  if (!window.gsap || !E.sezione || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  function preparaTappa(t) {
    var cifre = t.querySelectorAll('.tappa__anno i'), foto = t.querySelector('.tappa__foto'), img = foto.querySelector('img, .tappa__tipo'), testo = t.querySelectorAll('.tappa__testo>*');
    gsap.set(cifre, { yPercent: 112 }); gsap.set(foto, { clipPath: 'inset(100% 0% 0% 0%)' }); gsap.set(img, { scale: 1.3 }); gsap.set(testo, { opacity: 0, y: 24 });
    return function () {
      gsap.to(cifre, { yPercent: 0, duration: 1.1, ease: 'expo.out', stagger: .07 });
      gsap.to(foto, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.2, ease: 'expo.inOut', delay: .1 });
      gsap.to(img, { scale: 1, duration: 1.9, ease: 'expo.out', delay: .1 });
      gsap.to(testo, { opacity: 1, y: 0, duration: .9, ease: 'power3.out', stagger: .1, delay: .45 });
    };
  }

  E.sezione(function (mm) {
    /* ---------- DESKTOP: orizzontale con pin ---------- */
    mm.add('(min-width: 901px)', function () {
      sez.classList.add('storia--orizz');
      var scena = document.getElementById('storiaScena');
      function distanza() { return Math.max(0, pista.scrollWidth - innerWidth + (breve ? 0 : innerWidth * .04)); }
      function lunghezza() { return breve ? Math.min(distanza() * .75, innerHeight * 1.15) : distanza() * .75; }
      var corrente = -1;
      function aggiorna() {
        if (!tween) return;   /* parte gia' durante la creazione */
        if (breve) els.forEach(function(t) {
          var r = t.getBoundingClientRect(), delta = Math.max(-1, Math.min(1, (r.left + r.width / 2 - innerWidth / 2) / innerWidth));
          t.style.setProperty('--foto-x', (delta * 20).toFixed(2) + 'px');
          t.style.setProperty('--anno-x', (delta * -14).toFixed(2) + 'px');
          t.style.setProperty('--testo-x', (delta * -6).toFixed(2) + 'px');
        });
        barra.style.transform = 'scaleX(' + tween.progress() + ')';
        /* l'anno attivo e' quello della tappa piu' vicina al centro dello schermo */
        var best = 0, dmin = 1e9;
        els.forEach(function (t, i) { var r = t.getBoundingClientRect(), d = Math.abs(r.left + r.width * (breve ? .5 : .35) - innerWidth * .5); if (d < dmin) { dmin = d; best = i; } });
        if (best !== corrente) { corrente = best; bottoni.forEach(function (b, i) { if (i === best) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); }
      }
      var tween = gsap.to(pista, { x: function () { return -distanza(); }, ease: 'none', onUpdate: aggiorna, scrollTrigger: {
        trigger: scena, start: 'top top', end: function () { return '+=' + lunghezza(); }, pin: true, scrub: .7, anticipatePin: 1, invalidateOnRefresh: true } });
      var st = [];
      els.forEach(function (t) {
        if (breve) return; /* le due tappe sono sempre leggibili, anche con scroll rapido */
        var entra = preparaTappa(t);
        /* le tappe gia' in vista all'inizio (la prima) entrano subito, senza aspettare lo scroll */
        if (t.getBoundingClientRect().left < innerWidth * .8) { gsap.delayedCall(.5, entra); return; }
        st.push(ScrollTrigger.create({ trigger: t, containerAnimation: tween, start: 'left 82%', once: true, onEnter: entra }));
      });
      /* i bottoni degli anni portano alla tappa */
      function vai(e) {
        var b = e.target.closest('button[data-i]'); if (!b || !tween.scrollTrigger) return;
        var t = els[+b.dataset.i], s = tween.scrollTrigger, x = t.offsetLeft - (breve ? 0 : innerWidth * .05);
        var y = s.start + Math.min(1, Math.max(0, x / distanza())) * (s.end - s.start);
        if (E.smooth && E.smooth.scrollA) E.smooth.scrollA(y, { duration: 1.6 }); else window.scrollTo({ top: y, behavior: 'smooth' });
      }
      aggiorna();
      elenco.addEventListener('click', vai);
      return function () {
        if (breve) els.forEach(function(t) { ['--foto-x','--anno-x','--testo-x'].forEach(function(k) { t.style.removeProperty(k); }); });
        sez.classList.remove('storia--orizz'); elenco.removeEventListener('click', vai);
        st.forEach(function (s) { s.kill(); });
        gsap.set(pista, { clearProps: 'transform' });
        els.forEach(function (t) { gsap.set(t.querySelectorAll('i,.tappa__foto,.tappa__foto img,.tappa__testo>*'), { clearProps: 'all' }); });
      };
    });

    /* ---------- MOBILE: verticale nativo, rivelazioni leggere ---------- */
    mm.add('(max-width: 900px)', function () {
      var st = [];
      if (breve) return; /* mobile: contenuto statico subito accessibile */
      els.forEach(function (t) {
        var entra = preparaTappa(t);
        st.push(ScrollTrigger.create({ trigger: t, start: 'top 82%', once: true, onEnter: entra }));
      });
      return function () { st.forEach(function (s) { s.kill(); }); els.forEach(function (t) { gsap.set(t.querySelectorAll('i,.tappa__foto,.tappa__foto img,.tappa__testo>*'), { clearProps: 'all' }); }); };
    });
  });
})(window.Eduardo);
