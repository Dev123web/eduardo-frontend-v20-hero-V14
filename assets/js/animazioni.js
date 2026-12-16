/* MOTION DELLE SEZIONI: modulo unico per gli ingressi nella viewport (tutte le sezioni tranne le scene pinnate).
   Attributi dichiarativi nel markup, nessun codice GSAP per sezione:
     data-reveal="heading"   titolo: ogni riga sale da una maschera (stagger per riga, power3.out)
     data-reveal="text"      paragrafo: fade + 16px dal basso (power2.out)
     data-reveal="label"     etichetta: solo fade
     data-reveal="image"     immagine: apertura con clip-path (data-from="alto|basso|sinistra|destra") oppure data-from="zoom" (fade + zoom 1.04 -> 1)
     data-reveal="cta"       pulsante/link: fade delicato (resta sempre cliccabile)
     data-reveal-group       wrapper: i suoi data-reveal si muovono in UNA coreografia sovrapposta: label, titolo, testo, immagine, cta
     data-parallax="0.2"     scorrimento piu' lento/veloce (negativo = al contrario), intensita' contenuta
   Regole: una volta sola per visita; i titoli si dividono in parole/righe SOLO dopo il caricamento dei font; il testo originale e la semantica
   dei titoli restano (aria-label); senza JS o con reduced-motion tutto e' visibile (la classe html.rv, che nasconde in attesa, la mette solo lo
   script nell'<head> quando il movimento e' consentito). Le sezioni con pin (fuoco, storia) si registrano con E.sezione(function (mm) {...}):
   vengono create DOPO il pin dell'hero, cosi' le posizioni dello scroll sono giuste. */
window.Eduardo = window.Eduardo || {};
(function (E) {
  var registro = [], fatto = false, mm = null, trigger = [], sicurezza = 0;
  var ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var radice = document.documentElement;
  E.sezione = function (fn) { registro.push(fn); if (mm) fn(mm); };

  /* se qualcosa non parte, i contenuti non devono restare nascosti */
  function mostraTutto() { radice.classList.remove('rv'); }
  if (ridotto || !window.gsap || !window.ScrollTrigger) mostraTutto();
  else sicurezza = setTimeout(mostraTutto, 18000);

  /* ---------- titoli: parole dentro maschere, mantenendo <br> ed <em> ---------- */
  function spezza(el) {
    if (el.__parole) return el.__parole; if(E.legaTesti) E.legaTesti(el); var out = [];
    (function visita(n) {
      Array.prototype.slice.call(n.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var frag = document.createDocumentFragment();
          c.textContent.split(/([ \t\r\n]+)/).forEach(function (p) {
            if (!p) return;
            if (/^[ \t\r\n]+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
            var m = document.createElement('span'), i = document.createElement('span');
            m.className = 'r-p'; i.textContent = p; m.appendChild(i); frag.appendChild(m); out.push(i);
          });
          n.replaceChild(frag, c);
        } else if (c.nodeType === 1 && c.nodeName !== 'BR') visita(c);
      });
    })(el);
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    out.forEach(function (p) { p.setAttribute('aria-hidden', 'true'); });
    el.__parole = out; return out;
  }
  /* quante righe, e a quale riga appartiene ogni parola: letto al momento dell'ingresso (il layout e' quello definitivo) */
  function righe(parole) {
    var idx = [], top = null, r = -1;
    parole.forEach(function (p) {
      var y = Math.round(p.parentNode.getBoundingClientRect().top);
      if (top === null || Math.abs(y - top) > 4) { r++; top = y; }
      idx.push(r);
    });
    return idx;
  }

  /* ---------- le singole animazioni: preparano lo stato iniziale e restituiscono una funzione che costruisce la tween ---------- */
  var DA = { alto: 'inset(0% 0% 100% 0%)', basso: 'inset(100% 0% 0% 0%)', sinistra: 'inset(0% 100% 0% 0%)', destra: 'inset(0% 0% 0% 100%)' };
  var TIPI = {
    heading: function (el) {
      var parole = spezza(el); gsap.set(parole, { yPercent: 118 });
      return function () {
        var r = righe(parole), tl = gsap.timeline();
        parole.forEach(function (p, i) { tl.to(p, { yPercent: 0, duration: .9, ease: 'power3.out' }, r[i] * .1 + (i % 7) * .012); });
        return tl;
      };
    },
    text: function (el) { gsap.set(el, { autoAlpha: 0, y: 16 }); return function () { return gsap.to(el, { autoAlpha: 1, y: 0, duration: .7, ease: 'power2.out' }); }; },
    label: function (el) { gsap.set(el, { autoAlpha: 0, y: 6 }); return function () { return gsap.to(el, { autoAlpha: 1, y: 0, duration: .5, ease: 'power1.out' }); }; },
    cta: function (el) { gsap.set(el, { opacity: 0, y: 8 }); return function () { return gsap.to(el, { opacity: 1, y: 0, duration: .6, ease: 'power2.out', clearProps: 'transform' }); }; },
    image: function (el) {
      var dir = el.getAttribute('data-from') || 'basso', img = el.querySelector('img,video');
      if (dir === 'zoom' || !DA[dir]) {
        gsap.set(el, { autoAlpha: 0 }); if (img) gsap.set(img, { scale: 1.04 });
        return function () { var tl = gsap.timeline(); tl.to(el, { autoAlpha: 1, duration: .8, ease: 'power2.out' }, 0); if (img) tl.to(img, { scale: 1, duration: 1.4, ease: 'power2.out' }, 0); return tl; };
      }
      gsap.set(el, { clipPath: DA[dir] }); if (img) gsap.set(img, { scale: 1.04 });
      return function () { var tl = gsap.timeline(); tl.to(el, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'power3.inOut' }, 0); if (img) tl.to(img, { scale: 1, duration: 1.5, ease: 'power2.out' }, 0); return tl; };
    }
  };
  /* ordine e sfasamento nella coreografia di un gruppo: si sovrappongono, nessuna attesa */
  var ORDINE = { label: 0, heading: .08, text: .34, image: .46, cta: .56 };

  function unita(el, inGruppo) {
    var tipo = el.getAttribute('data-reveal'); if (!TIPI[tipo]) return null;
    var costruisci = TIPI[tipo](el); el.classList.add('rv-ok');
    return { el: el, tipo: tipo, costruisci: costruisci };
  }

  function singolo(el) {
    var u = unita(el); if (!u) return;
    trigger.push(ScrollTrigger.create({ trigger: el, start: u.tipo === 'image' ? 'top 90%' : 'top 88%', once: true, onEnter: function () { u.costruisci(); } }));
  }

  function gruppo(w) {
    var figli = [].slice.call(w.querySelectorAll('[data-reveal]')).filter(function (e) { return e.closest('[data-reveal-group]') === w; });
    var us = figli.map(function (e) { return unita(e); }).filter(Boolean); w.classList.add('rv-ok');
    var partenza = w.getAttribute('data-reveal-start') || 'top 86%';
    trigger.push(ScrollTrigger.create({ trigger: w, start: partenza, once: true, onEnter: function () {
      var tl = gsap.timeline(), n = {};
      us.forEach(function (u) { var k = n[u.tipo] = (n[u.tipo] === undefined ? 0 : n[u.tipo] + 1); tl.add(u.costruisci(), (ORDINE[u.tipo] || 0) + k * .09); });
    } }));
  }

  function parallasse(el) {
    var v = parseFloat(el.getAttribute('data-parallax')) || 0; if (!v) return;
    var k = (innerWidth <= 900 ? .5 : 1) * v;
    gsap.fromTo(el, { y: function () { return -k * innerHeight * .13; } }, {
      y: function () { return k * innerHeight * .13; }, ease: 'none',
      scrollTrigger: { trigger: el.parentNode, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true }
    });

  }

  function avvia() {
    document.querySelectorAll('[data-reveal-group]').forEach(gruppo);
    document.querySelectorAll('[data-reveal]').forEach(function (e) { if (!e.closest('[data-reveal-group]') && !e.classList.contains('rv-ok')) singolo(e); });
    document.querySelectorAll('[data-parallax]').forEach(parallasse);
    clearTimeout(sicurezza);
    ScrollTrigger.refresh();
  }

  /* da chiamare quando il pin dell'hero esiste (o subito, se l'hero e' statico).
     Aspetta i font veri (Zodiak e Satoshi, con un tetto di attesa) PRIMA di creare le sezioni: righe e posizioni sono quelle definitive. */
  E.avviaSezioni = function () {
    if (fatto || !window.gsap || !window.ScrollTrigger || ridotto) return; fatto = true;
    gsap.registerPlugin(ScrollTrigger);
    var font = [];
    if (document.fonts && document.fonts.load) font.push(document.fonts.load('500 1em Zodiak'), document.fonts.load('400 1em Satoshi'), document.fonts.load('700 1em Satoshi'));
    var tetto = new Promise(function (r) { setTimeout(r, 3000); });
    function parti() {
      if (!fatto) return;
      mm = gsap.matchMedia();
      mm.add('(min-width: 1px)', function () {
        document.querySelectorAll('[data-cta-parallax]').forEach(function (media) {
          var frame = media.closest('.cs-cta,.mn-cta,.ct-close,.journal-end,.blocco');
          if (!frame) return;
          var travel = function () { return innerWidth <= 900 ? 3 : 5; };
          gsap.fromTo(media, { yPercent: function () { return -travel(); } }, { yPercent: travel, ease: 'none', scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: .6, invalidateOnRefresh: true } });
        });
      });
      registro.forEach(function (fn) { fn(mm); });
      avvia();
    }
    Promise.race([Promise.all(font.map(function (p) { return Promise.resolve(p).catch(function () {}); })), tetto]).then(parti, parti);
  };
  E.reveal = { spezza: spezza, righe: righe };

  E.distruggiSezioni = function () {
    trigger.forEach(function (t) { t.kill(); }); trigger = [];
    if (mm) { mm.revert(); mm = null; } fatto = false;
  };
  addEventListener('pagehide', function (e) { if (!e.persisted) E.distruggiSezioni(); });
})(window.Eduardo);
