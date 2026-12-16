/* PAGINA «MENU»: renderizza categorie e piatti da data.js (nessun testo del menu nel markup), indice con scroll-spy, ricerca live,
   Solo consultazione: nessun acquisto, nessuna foto, nessun prezzo (scelta del cliente: restano in data.js). */
(function () {
  var E = window.Eduardo || {}, D = E.data;
  var liste = document.getElementById('mnListe');
  if (!D || !liste) return;
  var $ = function (id) { return document.getElementById(id); };
  var navL = $('mnNavLista'), cerca = $('mnCerca'), azzera = $('mnAzzera'), vuoto = $('mnVuoto');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var norm = function (s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };

  /* ---- render ---- */
  var cats = D.categorie.map(function (c) { return { c: c, p: D.piatti.filter(function (p) { return p.categoria === c.slug; }) }; }).filter(function (x) { return x.p.length; });
  liste.innerHTML = cats.map(function (x) {
    return '<section class="mn-cat" id="cat-' + x.c.slug + '" data-cat="' + x.c.slug + '" aria-labelledby="t-' + x.c.slug + '">' +
      '<div class="mn-cat__testa"><h2 class="mn-cat__titolo" id="t-' + x.c.slug + '">' + esc(x.c.nome) + '</h2><span class="mn-cat__conta" data-conta>' + x.p.length + (x.p.length === 1 ? ' piatto' : ' piatti') + '</span></div>' +
      '<ol class="mn-lista">' + x.p.map(function (p, i) {
        return '<li class="mn-piatto" data-id="' + esc(p.titolo) + '" data-testo="' + esc(norm(p.titolo + ' ' + p.ingredienti)) + '">' +
          '<div class="mn-piatto__btn">' +
          '<span class="mn-piatto__n" aria-hidden="true">' + pad(i + 1) + '</span>' +
          '<span><span class="mn-piatto__nome">' + esc(p.titolo) + '</span>' + (p.evidenza ? '<span class="mn-piatto__ev">In evidenza</span>' : '') + '<span class="mn-piatto__ingr">' + esc(p.ingredienti) + '</span></span>' +
          '</div></li>';
      }).join('') + '</ol></section>';
  }).join('');

  navL.innerHTML = cats.map(function (x, i) {
    return '<li><button class="mn-nav__voce" type="button" data-vai="' + x.c.slug + '"><span class="mn-nav__n">' + pad(i + 1) + '</span><span>' + esc(x.c.nome) + '</span><span class="mn-nav__conta" data-nconta>' + x.p.length + '</span></button></li>';
  }).join('');
  var conta = $('mnConta');
  if (conta) conta.textContent = cats.length + ' categorie · ' + D.piatti.length + ' piatti';

  var righe = [].slice.call(liste.querySelectorAll('.mn-piatto'));
  var sezioni = [].slice.call(liste.querySelectorAll('.mn-cat'));
  var voci = [].slice.call(navL.querySelectorAll('.mn-nav__voce'));

  righe.forEach(function(r){r.classList.add("is-in");});

  /* ---- indice: salto e scroll-spy ---- */
  function vai(slug) {
    var t = $('cat-' + slug); if (!t) return;
    if (E.smooth && E.smooth.attivo()) E.smooth.scrollA(t, { offset: -(innerWidth > 900 ? 90 : 130), duration: 1.2 });
    else t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }
  navL.addEventListener('click', function (e) { var b = e.target.closest('[data-vai]'); if (b) vai(b.getAttribute('data-vai')); });
  function attiva(slug) {
    voci.forEach(function (v) {
      var on = v.getAttribute('data-vai') === slug; var changed = on && !v.classList.contains('is-attiva');
      v.classList.toggle('is-attiva', on);
      if (on) v.setAttribute('aria-current', 'true'); else v.removeAttribute('aria-current');
      if (changed && innerWidth <= 900) { var nav = $('mnNav'); nav.scrollTo({ left: v.offsetLeft - 20, behavior: reduce ? 'auto' : 'smooth' }); }
    });
  }
  function spy() {
    var linea = innerHeight * .35, cur = null;
    sezioni.forEach(function (s) { if (!s.hidden && s.getBoundingClientRect().top <= linea) cur = s; });
    if (!cur) cur = sezioni.filter(function (s) { return !s.hidden; })[0];
    if (cur) attiva(cur.getAttribute('data-cat'));
  }
  addEventListener('scroll', spy, { passive: true }); addEventListener('resize', spy);

  /* ---- ricerca live ---- */
  function filtra() {
    var q = norm(cerca.value.trim()), tot = 0;
    sezioni.forEach(function (s, i) {
      var n = 0;
      [].forEach.call(s.querySelectorAll('.mn-piatto'), function (r) {
        var ok = !q || q.split(/\s+/).every(function(term){return r.getAttribute('data-testo').indexOf(term)>-1;});
        r.hidden = !ok;
        if (ok) { n++; r.classList.add('is-in'); }
        var nome = r.querySelector('.mn-piatto__nome'), ingr = r.querySelector('.mn-piatto__ingr');
        [nome, ingr].forEach(function (el) {
          var orig = el.getAttribute('data-orig') || el.textContent; el.setAttribute('data-orig', orig);
          el.innerHTML = q && ok ? evidenzia(orig, q) : esc(orig);
        });
      });
      s.hidden = n === 0; tot += n;
      s.querySelector('[data-conta]').textContent = n + (n === 1 ? ' piatto' : ' piatti');
      var v = voci[i]; v.querySelector('[data-nconta]').textContent = n; v.classList.toggle('is-vuota', n === 0); v.disabled = n === 0;
    });
    azzera.hidden = !q; $('mnRisultati').textContent = q ? tot + (tot === 1 ? ' risultato' : ' risultati') : ''; if (!tot) attiva(null);
    vuoto.hidden = tot > 0 || !q;
    if (!vuoto.hidden) vuoto.innerHTML = 'Nessun piatto con «' + esc(cerca.value.trim()) + '».<small>Prova con un ingrediente: pomodoro, mozzarella, salsiccia…</small>';
    spy();
  }
  function evidenzia(testo, q) {
    var n = norm(testo), i = n.indexOf(q);
    if (i < 0) return esc(testo);
    return esc(testo.slice(0, i)) + '<mark>' + esc(testo.slice(i, i + q.length)) + '</mark>' + esc(testo.slice(i + q.length));
  }
  var sugg = $('mnSugg');
  if (sugg) {
    sugg.innerHTML = ['pomodoro', 'mozzarella', 'salsiccia', 'formaggi', 'fritti', 'dolci'].filter(function (t) { return righe.some(function (r) { return r.getAttribute('data-testo').indexOf(norm(t)) > -1; }); })
      .map(function (t) { return '<button type="button" data-q="' + t + '">' + t.charAt(0).toUpperCase() + t.slice(1) + '</button>'; }).join('');
    sugg.addEventListener('click', function (e) {
      var b = e.target.closest('[data-q]'); if (!b) return;
      cerca.value = b.getAttribute('data-q'); filtra(); vai(sezioni.filter(function (s) { return !s.hidden; })[0].getAttribute('data-cat'));
    });
  }
  cerca.addEventListener('input', filtra);
  azzera.addEventListener('click', function () { cerca.value = ''; filtra(); cerca.focus(); });

  spy();
  if (E.avviaSezioni) E.avviaSezioni();   /* nessun pin: le animazioni di ingresso partono subito */
})();
