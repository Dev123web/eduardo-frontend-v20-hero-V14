/* «Le cose belle si condividono»: costruisce le foto da Eduardo.data.esperienza e le marca per animazioni.js:
   data-reveal="image" (si aprono con clip-path) e data-parallax (velocita' diverse per ciascuna). Nessuna logica di scroll qui. */
(function (E) {
  var g = document.getElementById('espGriglia'); if (!g || !E.data || !E.data.esperienza) return;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  /* direzione dell'apertura e velocita' del parallax, una per foto (valori diversi = profondita') */
  var clip = ['sinistra', 'alto', 'destra', 'basso', 'sinistra'], para = [0.25, 0.8, -0.4, 0.55, -0.7];
  E.data.esperienza.forEach(function (f, i) {
    var el = document.createElement('figure'); el.className = 'esp__f esp__f--' + (i + 1);
    el.setAttribute('data-reveal', 'image'); el.setAttribute('data-from', clip[i % clip.length]); el.setAttribute('data-parallax', para[i % para.length]);
    el.innerHTML = '<img src="' + esc(f.foto) + '" alt="' + esc(f.alt) + '" loading="lazy" decoding="async" draggable="false">';
    g.appendChild(el);
  });
})(window.Eduardo);
