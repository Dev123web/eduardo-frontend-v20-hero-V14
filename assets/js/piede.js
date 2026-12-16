/* FOOTER: luce che segue il cursore sopra il marchio. Tre regole:
   - solo sopra il marchio (non in tutto il footer), solo con mouse (su touch il marchio e' statico)
   - nessuna animazione automatica o legata allo scroll: la luce esiste solo mentre il cursore e' li' sopra
   - posizione e raggio interpolati (gsap.quickTo); all'uscita il raggio si richiude e il rosso pieno si dissolve */
window.Eduardo = window.Eduardo || {};
(function (E) {
  var box = document.getElementById('piedeMarchio');
  if (!box) return;
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  var ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches, g = window.gsap;
  var P = { x: 0, y: 0, r: 0 }, R = function () { return Math.max(150, box.clientWidth * .17); };
  function scrivi() {
    box.style.setProperty('--x', P.x.toFixed(1) + 'px');
    box.style.setProperty('--y', P.y.toFixed(1) + 'px');
    box.style.setProperty('--r', P.r.toFixed(1) + 'px');
  }
  scrivi();
  var qx = g && !ridotto ? g.quickTo(P, 'x', { duration: .5, ease: 'power3.out', onUpdate: scrivi }) : null;
  var qy = g && !ridotto ? g.quickTo(P, 'y', { duration: .5, ease: 'power3.out', onUpdate: scrivi }) : null;
  function posizione(e) { var r = box.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function dentro(e) {
    var p = posizione(e); P.x = p.x; P.y = p.y;
    if (g && !ridotto) g.to(P, { r: R(), duration: .6, ease: 'power3.out', overwrite: 'auto', onUpdate: scrivi });
    else { P.r = R(); scrivi(); }
  }
  function muovi(e) {
    var p = posizione(e);
    if (qx) { qx(p.x); qy(p.y); } else { P.x = p.x; P.y = p.y; scrivi(); }
  }
  function fuori() {
    if (g && !ridotto) g.to(P, { r: 0, duration: .8, ease: 'power2.inOut', overwrite: 'auto', onUpdate: scrivi });
    else { P.r = 0; scrivi(); }
  }
  box.addEventListener('pointerenter', dentro);
  box.addEventListener('pointermove', muovi);
  box.addEventListener('pointerleave', fuori);
  E.piede = { distruggi: function () { box.removeEventListener('pointerenter', dentro); box.removeEventListener('pointermove', muovi); box.removeEventListener('pointerleave', fuori); } };
  addEventListener('pagehide', function (e) { if (!e.persisted) E.piede.distruggi(); });
})(window.Eduardo);
