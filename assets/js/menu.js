/* MENU editoriale: una categoria alla volta, un piatto alla volta, la fotografia e' la protagonista.
   Cambio piatto: la nuova foto entra con una tendina (clip-path), il nome sale da una maschera.
   Comandi: indice, categorie, frecce da tastiera, swipe sulla foto. Dati da Eduardo.data. */
(function (E) {
  var d = E.data, tab = document.getElementById('menuTab'), indice = document.getElementById('menuIndice'),
      foto = document.getElementById('menuFoto'), scheda = document.getElementById('menuScheda');
  if (!tab || !indice || !foto || !scheda) return;
  var elNum = document.getElementById('menuNum'), elNome = document.getElementById('menuNome'),
      elIngr = document.getElementById('menuIngr');
  var ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cat = d.categorie[0].slug, lista = [], pos = 0, occupato = false;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function nomeCat(slug) { var c = d.categorie.filter(function (x) { return x.slug === slug; })[0]; return c ? c.nome : ''; }
  function ricava(slug) { return d.piatti.filter(function (p) { return p.categoria === slug; }); }
  function gsap_() { return window.gsap && !ridotto ? window.gsap : null; }

  /* ---------- categorie ---------- */
  tab.innerHTML = d.categorie.map(function (c, i) {
    return '<button type="button" role="tab" data-cat="' + c.slug + '" aria-selected="' + (i === 0) + '">' + esc(c.nome) + '<sup>' + pad(ricava(c.slug).length) + '</sup></button>';
  }).join('');
  tab.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-cat]'); if (!b || b.dataset.cat === cat) return;
    var vecchio = d.categorie.map(function (c) { return c.slug; }).indexOf(cat);
    cat = b.dataset.cat;
    tab.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-selected', x === b); });
    var nuovo = d.categorie.map(function (c) { return c.slug; }).indexOf(cat);
    carica(0, nuovo > vecchio ? 1 : -1, true);
    /* su mobile il bottone attivo resta in vista nella striscia */
    centra(tab, b);
  });

  /* centra un elemento nella striscia orizzontale (solo mobile) scorrendo SOLO il contenitore: scrollIntoView muoverebbe anche la pagina */
  function centra(cont, el) {
    if (!el || innerWidth > 900 || cont.scrollWidth <= cont.clientWidth) return;
    var c = cont.getBoundingClientRect(), r = el.getBoundingClientRect();
    cont.scrollTo({ left: cont.scrollLeft + (r.left - c.left) - (c.width - r.width) / 2, behavior: ridotto ? 'auto' : 'smooth' });
  }

  /* ---------- indice dei piatti ---------- */
  function disegnaIndice() {
    indice.innerHTML = lista.map(function (p, i) {
      return '<li><button type="button" data-i="' + i + '"><i>' + pad(i + 1) + '</i><span>' + esc(p.titolo) + '</span></button></li>';
    }).join('');
  }
  indice.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-i]'); if (!b) return;
    var i = +b.dataset.i; if (i === pos) return;
    vai(i, i > pos ? 1 : -1);
  });
  function segna() {
    indice.querySelectorAll('button').forEach(function (b, i) {
      if (i === pos) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
    var att = indice.querySelector('[aria-current]');
    centra(indice, att);
  }

  /* ---------- foto ---------- */
  function nuovoLivello(p) {
    var l = document.createElement('div'); l.className = 'menu__img';
    var im = new Image(); im.alt = p.titolo; im.decoding = 'async'; im.draggable = false; im.src = p.foto;
    l.appendChild(im); return l;
  }
  function precarica(i) {
    var p = lista[(i + lista.length) % lista.length]; if (!p) return;
    var im = new Image(); im.src = p.foto;
  }

  /* ---------- testo della scheda ---------- */
  function scriviTesto(p, dir, anima) {
    var g = gsap_();
    function scrivi() {
      elNum.textContent = pad(pos + 1) + ' / ' + pad(lista.length) + '  ·  ' + nomeCat(p.categoria);
      elNome.textContent = p.titolo;
      elIngr.textContent = p.ingredienti;
    }
    if (!g || !anima) { scrivi(); return; }
    g.killTweensOf([elNome, elNum, elIngr]);
    g.to(elNome, { yPercent: -110 * dir, duration: .32, ease: 'power2.in', onComplete: function () {
      scrivi();
      g.fromTo(elNome, { yPercent: 110 * dir }, { yPercent: 0, duration: .75, ease: 'expo.out' });
    } });
    g.to([elNum, elIngr], { autoAlpha: 0, y: 8 * dir, duration: .22, ease: 'power1.in', onComplete: function () {
      g.fromTo([elNum, elIngr], { autoAlpha: 0, y: -10 * dir }, { autoAlpha: 1, y: 0, duration: .7, ease: 'power3.out', stagger: .07, delay: .1 });
    } });
  }

  /* ---------- cambio di piatto ---------- */
  function carica(i, dir, nuovaCategoria) {
    lista = ricava(cat);
    if (nuovaCategoria) { disegnaIndice(); }
    pos = Math.max(0, Math.min(lista.length - 1, i));
    mostra(lista[pos], dir, true);
    segna();
    precarica(pos + 1); precarica(pos - 1);
  }
  function vai(i, dir) {
    i = (i + lista.length) % lista.length;
    pos = i; mostra(lista[i], dir, true); segna();
    precarica(i + 1); precarica(i - 1);
  }
  function mostra(p, dir, anima) {
    var g = gsap_(), nuovo = nuovoLivello(p), vecchi = Array.prototype.slice.call(foto.querySelectorAll('.menu__img'));
    foto.appendChild(nuovo);
    scriviTesto(p, dir, anima && vecchi.length > 0);
    if (!g || !vecchi.length || !anima) { vecchi.forEach(function (v) { v.remove(); }); return; }
    /* tendina: la nuova foto si apre dal bordo, la vecchia scivola appena nel senso opposto */
    var da = dir > 0 ? 'inset(100% 0% 0% 0%)' : 'inset(0% 0% 100% 0%)';
    var img = nuovo.querySelector('img'), imgV = vecchi[vecchi.length - 1].querySelector('img');
    g.fromTo(nuovo, { clipPath: da }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.05, ease: 'expo.inOut', onComplete: function () { vecchi.forEach(function (v) { v.remove(); }); } });
    g.fromTo(img, { scale: 1.22, yPercent: 7 * dir }, { scale: 1, yPercent: 0, duration: 1.5, ease: 'expo.out' });
    if (imgV) g.to(imgV, { yPercent: -9 * dir, scale: 1.06, duration: 1.05, ease: 'expo.inOut' });
  }

  /* ---------- tastiera e swipe ---------- */
  function tasto(e) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); vai(pos + 1, 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); vai(pos - 1, -1); }
  }
  indice.addEventListener('keydown', tasto);
  foto.tabIndex = 0; foto.setAttribute('role', 'group'); foto.setAttribute('aria-label', 'Fotografia del piatto, frecce per cambiare');
  foto.addEventListener('keydown', tasto);

  var x0 = null, y0 = 0;
  foto.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') return; x0 = e.clientX; y0 = e.clientY; });
  foto.addEventListener('pointerup', function (e) {
    if (x0 === null) return;
    var dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) vai(pos + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  });
  foto.addEventListener('pointercancel', function () { x0 = null; });
  /* clic sulla foto (mouse): piatto successivo, come sfogliare */
  foto.addEventListener('click', function (e) { if (e.detail && e.pointerType !== 'touch' && matchMedia('(hover:hover)').matches) vai(pos + 1, 1); });
  foto.style.cursor = matchMedia('(hover:hover)').matches ? 'e-resize' : '';

  carica(0, 1, true);
  E.menuApi = { vai: function (i) { vai(i, i > pos ? 1 : -1); }, categoria: function () { return cat; } };
})(window.Eduardo);
