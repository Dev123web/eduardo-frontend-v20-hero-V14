/* Collegamenti generali: telefono/indirizzo dai dati, farina nell'aria, barra fissa mobile. */
(function (E) {
  var imp = E.data.impostazioni;

  document.querySelectorAll('a[data-tel]').forEach(function (a) { a.setAttribute('href', imp.telefono_link); });
  document.querySelectorAll('[data-tel-testo]').forEach(function (n) { n.textContent = imp.telefono; });
  var dove = document.getElementById('infoDove'); if (dove) dove.setAttribute('href', imp.maps_link);
  var orari = document.getElementById('infoOrari'); if (orari) orari.textContent = imp.orari;

  document.querySelectorAll('img[data-prenota]').forEach(function (im) { var f = imp && E.data.prenota[im.getAttribute('data-prenota')]; if (f) im.src = f.foto; });

  /* header: in cima trasparente, scorrendo diventa barra piena (classe is-scrolled) */
  var barra = document.querySelector('.testata');
  if (barra) {
    var scorriBarra = function () {
      var y = window.pageYOffset || 0;
      barra.classList.toggle('is-scrolled', y > 12);
      barra.style.setProperty('--sheen', (((y * .05) % 150) - 10).toFixed(1) + '%');   /* la lucentezza scorre piano con lo scroll */
    };
    addEventListener('scroll', scorriBarra, { passive: true }); scorriBarra();
  }

  /* navigazione: su mobile il pulsante apre/chiude il pannello dei link; si chiude con la scelta di una voce, Esc o un tocco fuori */
  var apri = document.getElementById('testataApri'), nav = document.getElementById('testataNav');
  if (apri && nav) {
    var chiudi = function () { nav.classList.remove('is-aperto'); apri.setAttribute('aria-expanded', 'false'); apri.setAttribute('aria-label', 'Apri il menu di navigazione'); };
    apri.addEventListener('click', function () {
      var ap = !nav.classList.contains('is-aperto');
      nav.classList.toggle('is-aperto', ap); apri.setAttribute('aria-expanded', String(ap)); apri.setAttribute('aria-label', ap ? 'Chiudi il menu di navigazione' : 'Apri il menu di navigazione');
    });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) chiudi(); });
    addEventListener('keydown', function (e) { if (e.key === 'Escape') chiudi(); });
    document.addEventListener('click', function (e) { if (!e.target.closest('.testata')) chiudi(); });
    addEventListener('resize', function () { if (innerWidth > 900) chiudi(); });
  }

  /* barra fissa mobile: compare dopo l'hero, sparisce quando si vede la sezione prenota */
  var dock = document.getElementById('dock'), menu = document.getElementById('menu'), pren = document.getElementById('prenota');
  function dockAggiorna() {
    if (!dock || !menu || !pren) return;
    var dopoHero = menu.getBoundingClientRect().top < innerHeight * .6;
    var inPrenota = pren.getBoundingClientRect().top < innerHeight * .55;
    dock.classList.toggle('is-visibile', dopoHero && !inPrenota);
  }
  addEventListener('scroll', dockAggiorna, { passive: true });
  addEventListener('resize', dockAggiorna);
  dockAggiorna();

  /* farina che cade, solo nell'hero e solo se visibile */
  var c = document.getElementById('farina');
  if (!c || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var x = c.getContext('2d'), W, H, P = [], vivo = true, dpr = Math.min(devicePixelRatio || 1, 2);
  function rs() { W = c.width = c.offsetWidth * dpr; H = c.height = c.offsetHeight * dpr; }
  rs(); addEventListener('resize', rs);
  for (var i = 0; i < 80; i++) P.push({ x: Math.random(), y: Math.random(), r: .6 + Math.random() * 2.3, vx: (Math.random() - .5) * .00006, vy: .00004 + Math.random() * .00018, ph: Math.random() * 6.28, a: .25 + Math.random() * .55 });
  function giro(t) {
    if (vivo) {
      x.clearRect(0, 0, W, H);
      for (var i = 0; i < P.length; i++) {
        var p = P[i]; p.x += p.vx + Math.sin(t * .0004 + p.ph) * .00008; p.y += p.vy;
        if (p.y > 1.02) { p.y = -.02; p.x = Math.random(); }
        x.globalAlpha = p.a * (.6 + .4 * Math.sin(t * .002 + p.ph)); x.fillStyle = '#fffaf0';
        x.beginPath(); x.arc(p.x * W, p.y * H, p.r * dpr, 0, 6.283); x.fill();
        x.globalAlpha = p.a * .25; x.fillStyle = '#b88a52';
        x.beginPath(); x.arc(p.x * W + dpr, p.y * H + dpr, p.r * dpr, 0, 6.283); x.fill();
      }
    }
    requestAnimationFrame(giro);
  }
  requestAnimationFrame(giro);
  new IntersectionObserver(function (e) { vivo = e[0].isIntersecting; }, { threshold: 0 }).observe(c);
})(window.Eduardo);
