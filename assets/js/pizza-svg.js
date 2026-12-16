/* Strati della pizza disegnati in SVG (segnaposto vettoriale).
   Quando arriveranno i fotogrammi veri (sequenza WebP), questo file viene sostituito da frames.js. */
window.Eduardo = window.Eduardo || {};
(function (E) {
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function f(n) { return n.toFixed(1); }

  E.strati = {
    impasto: function () {
      var r = rng(11), s = '<circle r="244" fill="url(#gDough)"/>';
      s += '<circle r="214" fill="none" stroke="#fbe8bd" stroke-width="3" opacity=".55"/>';
      for (var i = 0; i < 90; i++) { var a = r() * 6.283, d = 198 + r() * 44, x = Math.cos(a) * d, y = Math.sin(a) * d;
        s += '<ellipse cx="' + f(x) + '" cy="' + f(y) + '" rx="' + f(3 + r() * 8) + '" ry="' + f(2 + r() * 4) + '" transform="rotate(' + f(a * 57.3 + 90) + ' ' + f(x) + ' ' + f(y) + ')" fill="#6b3410" opacity="' + f(.12 + r() * .28) + '"/>'; }
      for (i = 0; i < 60; i++) { var a2 = r() * 6.283, d2 = r() * 196;
        s += '<circle cx="' + f(Math.cos(a2) * d2) + '" cy="' + f(Math.sin(a2) * d2) + '" r="' + f(1 + r() * 2.2) + '" fill="#fff8e6" opacity=".55"/>'; }
      return s;
    },
    pomodoro: function () {
      var r = rng(23), s = '<circle r="208" fill="url(#gSauce)"/>', p = '';
      for (var t = 0; t <= 5.2; t += .12) { var rad = 8 + t * 36; p += (t ? 'L' : 'M') + f(Math.cos(t * 2.4) * rad) + ',' + f(Math.sin(t * 2.4) * rad); }
      s += '<path d="' + p + '" fill="none" stroke="#ffc8a8" stroke-width="7" stroke-linecap="round" opacity=".2"/>';
      for (var i = 0; i < 46; i++) { var a = r() * 6.283, d = r() * 200;
        s += '<circle cx="' + f(Math.cos(a) * d) + '" cy="' + f(Math.sin(a) * d) + '" r="' + f(1.5 + r() * 2.8) + '" fill="#6e0d05" opacity="' + f(.25 + r() * .35) + '"/>'; }
      return s;
    },
    mozzarella: function () {
      var r = rng(37), s = '';
      for (var k = 0; k < 11; k++) {
        var a = r() * 6.283, d = 20 + r() * 150, cx = Math.cos(a) * d, cy = Math.sin(a) * d, n = 3 + Math.floor(r() * 3);
        for (var j = 0; j < n; j++) s += '<circle cx="' + f(cx + (r() - .5) * 44) + '" cy="' + f(cy + (r() - .5) * 44) + '" r="' + f(24 + r() * 24) + '" fill="url(#gCheese)" stroke="#e4cb92" stroke-width="1"/>';
        if (r() > .45) s += '<circle cx="' + f(cx + (r() - .5) * 30) + '" cy="' + f(cy + (r() - .5) * 30) + '" r="' + f(5 + r() * 7) + '" fill="#d39b45" opacity=".5"/>';
      }
      return s;
    },
    basilico: function () {
      var r = rng(53), s = '';
      for (var i = 0; i < 10; i++) {
        var a = r() * 6.283, d = 30 + r() * 135, x = Math.cos(a) * d, y = Math.sin(a) * d, rot = r() * 360, sc = .75 + r() * .55;
        s += '<g transform="translate(' + f(x) + ' ' + f(y) + ') rotate(' + f(rot) + ') scale(' + f(sc) + ')"><path d="M0,0 C18,-32 56,-32 76,0 C56,32 18,32 0,0Z" fill="url(#gLeaf)" stroke="#27561b" stroke-width="1.5"/><path d="M4,0 L68,0" stroke="#a7d27d" stroke-width="2" opacity=".6"/><path d="M26,0 L40,-12 M26,0 L40,12 M44,0 L54,-8 M44,0 L54,8" stroke="#a7d27d" stroke-width="1.2" opacity=".45" fill="none"/></g>';
      }
      return s;
    },
    olio: function () {
      var r = rng(71), s = '<circle r="204" fill="url(#gOil)"/>';
      for (var i = 0; i < 30; i++) { var a = r() * 6.283, d = r() * 190, x = Math.cos(a) * d, y = Math.sin(a) * d;
        s += '<ellipse cx="' + f(x) + '" cy="' + f(y) + '" rx="' + f(6 + r() * 14) + '" ry="' + f(4 + r() * 8) + '" fill="#ffe27a" opacity="' + f(.3 + r() * .3) + '"/><ellipse cx="' + f(x - 2) + '" cy="' + f(y - 2) + '" rx="2.4" ry="1.6" fill="#fff" opacity=".8"/>'; }
      return s;
    }
  };
  E.ordineStrati = ['impasto', 'pomodoro', 'mozzarella', 'basilico', 'olio'];

  /* pizza completa piatta, per decorazioni (es. sezione prenota) */
  E.pizzaPiatta = function () {
    return '<svg viewBox="-260 -260 520 520" aria-hidden="true">' + E.ordineStrati.map(function (k) { return '<g>' + E.strati[k]() + '</g>'; }).join('') + '</svg>';
  };
})(window.Eduardo);
