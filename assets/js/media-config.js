/* CONFIGURAZIONE MEDIA: unica fonte di percorsi e parametri di foto, video e sequenze.
   Per sostituire gli asset provvisori basta cambiare questo file (e i file in assets/media/):
   la logica delle animazioni non contiene percorsi ne' numeri di frame.
   In WordPress diventa un oggetto stampato dal tema (campi ACF) prima degli script. */
window.Eduardo = window.Eduardo || {};
window.Eduardo.media = {

  /* ---------- HERO V9 (generato da tools/pipeline-hero-v9/install9.py: non modificare a mano i numeri dei fotogrammi) ----------
     Sequenze WebP (gesto, deposito, zenitale: con trasparenza, alpha senza perdita; forno: ripresa opaca dell'interno) in tre livelli:
     hd, md, sm. Unita' U = pixel del fotogramma sorgente 1916x1080. Forno: tre riprese generate dai fotogrammi chiave dello storyboard V7, nello stesso spazio U (la pizza e' sempre nello stesso punto). */
  hero5: {
    base: 'assets/media/hero9/',
    fermo: 'fermo.webp',
    motore: 'B',
    clip: {"A": {"n": 34, "box": [624.0, 0.0, 1916.0, 1068.0]}, "B": {"n": 55, "box": [564.0, 0.0, 1916.0, 1026.0]}, "C": {"n": 24, "box": [706.0, 0.0, 1916.0, 998.0]}, "H": {"n": 25, "box": [586.0, 106.0, 1916.0, 1080.0]}, "O1": {"n": 20, "op": true, "dim": {"hd": [2874, 1617], "md": [1916, 1078], "sm": [1150, 647]}}, "O2": {"n": 18, "op": true, "dim": {"hd": [2874, 1617], "md": [1916, 1078], "sm": [1150, 647]}}, "O3": {"n": 26, "op": true, "dim": {"hd": [2874, 1617], "md": [1916, 1078], "sm": [1150, 647]}}, "E": {"n": 26, "box": [614.0, 34.0, 1916.0, 1080.0]}, "G": {"n": 20, "box": [520.0, 78.0, 1812.0, 1072.0]}},
    /* V10: nitidezza per fotogramma (varianza del Laplaciano sul soggetto): da fermi si mostra il fotogramma piu' nitido fra i vicini */
    nitidezza: {"A":[400.0,39.0,11.0,13.0,12.0,14.0,27.0,22.0,28.0,34.0,30.0,36.0,32.0,21.0,26.0,20.0,20.0,22.0,20.0,29.0,27.0,31.0,32.0,25.0,32.0,31.0,32.0,40.0,41.0,31.0,22.0,20.0,23.0,26.0],"B":[26,25,24,34,31,33,32,25,35,43,42,39,62,88,88,113,135,130,58,71,77,86,66,67,59,69,67,74,81,77,98,96,104,120,118,115,140,134,142,154,182,158,152,149,145,125,151,162,189,196,209,211,281,292,296],"H":[237.0,210.0,210.0,200.0,199.0,213.0,204.0,212.0,223.0,214.0,206.0,190.0,199.0,223.0,280.0,295.0],"E":[348.0,334.0,277.0,249.0,232.0,224.0,247.0,249.0,258.0,279.0,279.0,254.0,262.0,248.0,179.0,185.0,181.0,214.0,219.0,248.0,272.0,273.0,280.0,267.0,269.0,325.0],"G":[259.0,278.0,259.0,271.0,287.0,284.0,275.0,285.0,324.0,307.0,300.0,310.0,330.0,313.0,316.0,334.0,305.0,310.0,358.0,332.0]},
    /* V13: film pre-composto (tools/film/rendi-film.py): un fotogramma opaco per istante, 24 fps come le clip sorgente */
    film: { base: 'assets/media/film/', fps: 24, n: 166, d: [2560, 1440], m: [780, 1688] },
    /* V14: posa della pizza cruda (ultimo fotogramma del condimento) sulla clip di cottura: x' = .991 x - 25,3; y' = .991 y - 50,1 (U) */
    ingresso: { clip: 'B', i: 54, z: .991, cx: 1240, cy: 560, dx: -36.5, dy: -55.1 },
    sprites: { cotta: {"box": [644.18, 239.93, 1931.5, 1071.64], "pivot": [590.1, 296.1]}, piatto: {"box": [665.64, 111.8, 1816.36, 1007.58]}, vuoto: true, uscita: true },
    /* timeline: secondi di storia (24 fps) e svh di scroll per secondo (w) */
    timeline: [
      /* V14 - regia sintetica, ~7 s: impasto 1,2 | pomodoro e condimento 1,5 | forno 1,8 | tavola e finale 2 */
      { id: 'A0', clip: 'A', fisso: 0, dur: .1, w: .25 },          /* la fotografia nitida */
      { id: 'A', clip: 'A', da: 6, w: .25 },                       /* stesura (senza i primi fotogrammi mossi) */
      { id: 'B', clip: 'B', da: 2, a: 15, w: .25 },                /* il pomodoro: versato e steso a spirale */
      { id: 'B2', clip: 'B', da: 33, a: 54, w: .25 },              /* stacco: fiordilatte e basilico a mano */
      { id: 'H', clip: 'B', da: 54, a: 54, w: .25 },               /* la pizza condita, ferma (1 fotogramma) */
      { id: 'ing', dur: .28, w: .25 },                             /* il forno sale sotto la pizza */
      { id: 'O1', clip: 'O2', da: 0, a: 15, w: .25 },              /* cottura (clip O2): cruda -> cotta */
      { id: 'O3', clip: 'O3', da: 2, w: .25 },                     /* la pala la tira fuori */
      { id: 'usc', dur: .25, w: .25 },
      { id: 'E', clip: 'E', w: .25 },                              /* la pala si sfila, la pizza si posa */
      { id: 'G', clip: 'G', a: 12, w: .25 },                       /* zenitale */
      { id: 'Z', dur: .22, w: .25 },
      { id: 'R', dur: .05, w: .25 }
    ],
    /* motore B: scroll nativo + un solo filtro (costante di tempo tau, s). A e C solo per confronto (?motore=A|C) */
    velocita: { tau: .075, tauTocco: .05, max: 2.4, rigidezza: 9 },   /* V9: morbido ma immediato: nessuna rincorsa, nessun passo a scatti per ogni tacca */
    layout: {
      finestra: { l: .9, x: .63, y: .56, lMobile: 1.45, xMobile: .27, yMobile: .64 },
      pizzaForno: [1262, 660, 1164],
      centroMobile: [1254, 568], larghezzaMobile: .90, pizzaU: 1045, yMobile: .70,
      centroZenit: [993.5, 546.5], spostaZenit: [248.5, -6.5], raccordoG: [33.9, -9.9], zoomFinale: 1.06,
      forno: { larghezza: .53, x: .715, y: .55, larghezzaMobile: 1.12, xMobile: .5, yMobile: .62 }
    }
  },

  /* ---------- Sezioni successive (fasi 2 e 3): stessi principi ---------- */
  menu: { cartella: 'assets/media/menu/' },
  fuoco: {
    video: null,   /* V9: il video mostrava fiamme a legna; il forno di Eduardo e' elettrico */   /* webm facoltativo: aggiungere webm: '...' se disponibile */
    poster: 'assets/media/shooting/forno-elettrico.webp',
    /* una fotografia per scena: sono la scena stessa su mobile e il ripiego su dispositivi deboli / reduced motion.
       macro-cottura.webp e macro-cornicione.webp non sono piu' usate */
    foto: [
      'assets/media/fuoco/macro-impasto.webp',   /* scena 01: farina, acqua e tempo (mani e impasto) */
      'assets/media/shooting/forno-elettrico.webp'      /* scena 02: il forno e le fiamme (ripiego del video) */
    ],
    /* il video e' guidato dallo scroll: la scena 02 mostra i secondi da `da` alla fine (la prima parte del file e' l'impasto) */
    cottura: { da: 4.1 },
    /* durata dello scroll del pin (% altezza schermo): crescita del riquadro + due scene + transizione */
    scroll: { desktop: 180 }
  },
  storia: { cartella: 'assets/media/storia/' },
  esperienza: { cartella: 'assets/media/esperienza/' }
};
