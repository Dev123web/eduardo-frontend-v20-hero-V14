/* PAGINA «CHI SIAMO»: animazioni specifiche (GSAP + ScrollTrigger, dentro E.sezione cosi' gsap.matchMedia le ripulisce da sola).
   Titoli (per riga), paragrafi (fade-up), foto (rivelazione + parallasse) e CTA: attributi data-reveal / data-parallax di animazioni.js.
   La timeline storica e' il componente della home (storia.js/css), l'unico pin della pagina.
   Qui solo cio' che non e' dichiarativo:
   - manifesto: due fasce parallele che scorrono in versi opposti, legate allo scroll (niente marquee infinito)
   - foto con parallasse interno ([data-parallax-img], wrapper .cs-px)
   - ingresso del paragrafo dell'intro (righe da maschera su desktop, fade-up su mobile)
   - CTA fotografica: la foto si espande leggermente mentre entra nella viewport.
   Senza JS o con reduced-motion tutto e' visibile e fermo. */
window.Eduardo = window.Eduardo || {};
(function (E) {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  E.sezione(function (mm) {
    mm.add('(min-width: 1px)', function () {
      var box = $('.cs-man__titolo'), made = [];
      $$('[data-banda]').forEach(function (b) {
        var dir = parseFloat(b.getAttribute('data-banda')) || 1, fila = $('.cs-banda__fila', b);
        var range = Math.min(Math.max(0, fila.scrollWidth - b.clientWidth), innerWidth * .8); if (range <= 0) return;
        var da = dir < 0 ? 0 : -range, a = dir < 0 ? -range : 0;
        made.push(gsap.fromTo(fila, { x: da }, { x: a, ease: 'none', scrollTrigger: { trigger: box, start: 'top bottom', end: 'bottom top', scrub: .5, invalidateOnRefresh: true } }));
      });
      $$('[data-parallax-img]').forEach(function (px) {
        var d = parseFloat(px.getAttribute('data-parallax-img')) || 1, k = innerWidth <= 900 ? .6 : 1;
        made.push(gsap.fromTo(px, { yPercent: -5 * d * k }, { yPercent: 5 * d * k, ease: 'none', scrollTrigger: { trigger: px.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } }));
      });
      /* hero + intro riempiono esattamente la prima schermata: la timeline compare solo scrollando */
      var heroEl = $('.cs-hero'), introEl = $('.cs-intro');
      function riempi() {
        if (!heroEl || !introEl) return;
        introEl.style.minHeight = '';
        if (innerWidth <= 900) return;
        var ondaEl = $('.onda--hero'), occ = heroEl.offsetHeight + (ondaEl ? ondaEl.offsetHeight : 0);
        introEl.style.minHeight = Math.max(0, innerHeight - occ) + 'px';
      }
      riempi();
      addEventListener('resize', riempi);
      made.push({ kill: function () { removeEventListener('resize', riempi); introEl && (introEl.style.minHeight = ''); } });

      /* manifesto: ingresso normale come nel resto del sito: su desktop ogni riga sale da una maschera (stagger leggero), su mobile fade-up del paragrafo */
      var tx = $('.cs-intro__testo');
      if (tx && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        var righe = $$('.cs-riga', tx), desk = innerWidth > 900;
        if (desk && righe.length) {
          var ins = righe.map(function (r) { var s = document.createElement('span'); s.className = 'cs-riga__in'; s.innerHTML = r.innerHTML; r.innerHTML = ''; r.appendChild(s); return s; });
          gsap.set(ins, { yPercent: 115 });
          made.push(ScrollTrigger.create({ trigger: tx, start: 'top 85%', once: true, onEnter: function () { gsap.to(ins, { yPercent: 0, duration: .9, ease: 'power3.out', stagger: .12 }); } }));
        } else {
          gsap.set(tx, { autoAlpha: 0, y: 16 });
          made.push(ScrollTrigger.create({ trigger: tx, start: 'top 88%', once: true, onEnter: function () { gsap.to(tx, { autoAlpha: 1, y: 0, duration: .7, ease: 'power2.out' }); } }));
        }
      }
      /* cartellini del metodo: entrano uno dopo l'altro e si adagiano ruotando (l'inclinazione di base e' in CSS sul figlio) */
      var carte = $$('[data-cartellino]');
      if (carte.length) {
        carte.forEach(function (c, i) { gsap.set(c, { autoAlpha: 0, y: 70, rotate: (i % 2 ? -1 : 1) * 7 }); });
        made.push(ScrollTrigger.create({ trigger: $('.cs-metodo__blocchi'), start: innerWidth > 900 ? 'top 82%' : 'top 90%', once: true, onEnter: function () {
          gsap.to(carte, { autoAlpha: 1, y: 0, rotate: 0, duration: .95, ease: 'power3.out', stagger: .14 });
        } }));
      }
      return function () { made.forEach(function (t) { t.kill(); }); gsap.set($$('.cs-banda__fila,[data-parallax-img],[data-cartellino],.cs-intro__testo,.cs-riga__in'), { clearProps: 'all' }); };
    });
  });

  if (E.avviaSezioni) E.avviaSezioni();   /* nessun pin prima: le sezioni nascono subito, dopo i font */
})(window.Eduardo);
