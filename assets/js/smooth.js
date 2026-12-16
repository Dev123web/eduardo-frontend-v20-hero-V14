/* SMOOTH SCROLL (Lenis) + TEMA DELLA NAVBAR.
   Lenis: leggero (lerp .1), niente scroll hijacking, spento con reduced-motion, su touch e sui dispositivi deboli.
   Sincronizzato col ticker di GSAP: un solo requestAnimationFrame per tutta la pagina.
   Navbar adattiva: ogni sezione dichiara il proprio fondo con data-tema="chiaro|rosso|scuro";
   la testata prende il tema della sezione che le passa sotto. L'hero e' pinnata e cambia fondo mentre scorre:
   hero.js comunica il suo tema con E.tema.hero('chiaro'|'rosso'); le altre sezioni con pin con E.tema.forza(id, tema). */
window.Eduardo = window.Eduardo || {};
(function (E) {
  var lenis = null, tick = null, fermo = 0;

  function voluto() {
    return !!(window.Lenis && window.gsap &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches &&
      !matchMedia('(pointer: coarse)').matches &&
      E.potenza() !== 'bassa' && !E.senzaLenis);   /* la hero V6 puo' chiedere lo scroll nativo (un solo smoothing) */
  }

  E.smooth = {
    attivo: function () { return !!lenis; },
    ferma: function () { fermo++; if (lenis) lenis.stop(); },
    avvia: function () { fermo = Math.max(0, fermo - 1); if (lenis && !fermo) lenis.start(); },
    scrollA: function (dove, opz) {
      if (lenis) lenis.scrollTo(dove, opz || { duration: 1.2 });
      else { var el = typeof dove === 'string' ? document.querySelector(dove) : dove; if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth' }); }
    },
    distruggi: function () {
      if (tick && window.gsap) gsap.ticker.remove(tick);
      if (lenis) { lenis.destroy(); lenis = null; }
      tick = null;
    }
  };

  function inizia() {
    if (!voluto()) return;
    lenis = new Lenis({ lerp: .1, wheelMultiplier: 1, smoothWheel: true, syncTouch: false });
    if (window.ScrollTrigger) lenis.on('scroll', ScrollTrigger.update);
    tick = function (t) { lenis.raf(t * 1000); };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    if (fermo) lenis.stop();
    /* i link interni scorrono con Lenis, con un piccolo margine per la testata */
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || a.getAttribute('href') === '#') return;
      var t = document.querySelector(a.getAttribute('href'));
      if (!t || !lenis) return;
      e.preventDefault(); lenis.scrollTo(t, { offset: -10, duration: 1.4 });
    });
  }

  /* ---------- tema della navbar ---------- */
  var testata = null, sezioni = [], visibili = new Set(), io = null, forzati = { hero: 'chiaro' }, altezzaIO = 0;
  function applicaTema() {
    if (!testata) return;
    var t = 'chiaro', ultimo = null;
    sezioni.forEach(function (s) { if (visibili.has(s)) ultimo = s; });
    if (ultimo) t = forzati[ultimo.id] || ultimo.getAttribute('data-tema') || 'chiaro';
    if (testata.getAttribute('data-tema') !== t) testata.setAttribute('data-tema', t);
  }
  function osserva() {
    if (io) io.disconnect();
    altezzaIO = innerHeight;
    visibili.clear();
    /* una fascia sottile all'altezza della testata */
    io = new IntersectionObserver(function (voci) {
      voci.forEach(function (v) { if (v.isIntersecting) visibili.add(v.target); else visibili.delete(v.target); });
      applicaTema();
    }, { rootMargin: '-34px 0px -' + Math.max(0, innerHeight - 64) + 'px 0px', threshold: 0 });
    sezioni.forEach(function (s) { io.observe(s); });
  }
  E.tema = {
    /* una sezione fissata (pin) cambia fondo mentre scorre: dichiara il tema del momento (null = torna a data-tema) */
    forza: function (id, t) { if ((forzati[id] || null) !== (t || null)) { if (t) forzati[id] = t; else delete forzati[id]; applicaTema(); } },
    hero: function (t) { E.tema.forza('hero', t); },
    distruggi: function () { if (io) io.disconnect(); io = null; }
  };

  function avviaTema() {
    testata = document.querySelector('.testata');
    sezioni = [].slice.call(document.querySelectorAll('[data-tema]')).filter(function (e) { return e !== testata; });
    if (!testata || !sezioni.length || !('IntersectionObserver' in window)) return;
    osserva();
    var t; addEventListener('resize', function () { clearTimeout(t); t = setTimeout(function () { if (innerHeight !== altezzaIO) osserva(); }, 150); });
  }

  /* pulizia quando la pagina viene scartata (bfcache, navigazione) */
  addEventListener('pagehide', function (e) { if (e.persisted) return; E.smooth.distruggi(); E.tema.distruggi(); });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { inizia(); avviaTema(); });
  else { inizia(); avviaTema(); }
})(window.Eduardo);
