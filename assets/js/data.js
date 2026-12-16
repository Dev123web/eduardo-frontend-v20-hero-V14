/* Contenuti del sito. Nomi dei campi = campi ACF del futuro tema.
   ATTENZIONE: prezzi, orari e storia sono SEGNAPOSTO inventati, da confermare col cliente. */
window.Eduardo = window.Eduardo || {};
(function (E) {
  E.data = {
    /* pagina opzioni ACF */
    impostazioni: {
      telefono: '099 739 9139',
      telefono_link: 'tel:+390997399139',
      indirizzo: 'Via Japigia, 40 · 74121 Taranto',
      maps_link: 'https://www.google.com/maps/search/?api=1&query=Via+Japigia+40+Taranto',
      orari: 'Orari in aggiornamento'
    },

    /* post type "piatto" */
    categorie: [
      { slug: 'rosse', nome: 'Pizze rosse' },
      { slug: 'bianche', nome: 'Pizze bianche' },
      { slug: 'fritti', nome: 'Fritti' },
      { slug: 'dolci', nome: 'Dolci' },
      { slug: 'bevande', nome: 'Bevande' }
    ],
    piatti: [
      { titolo: 'Margherita', categoria: 'rosse', ingredienti: 'Pomodoro, fior di latte, basilico, olio extravergine', prezzo: '6,00', foto: 'assets/media/menu/margherita.webp', evidenza: true },
      { titolo: 'Marinara', categoria: 'rosse', ingredienti: 'Pomodoro, aglio, origano, olio extravergine', prezzo: '5,00', foto: 'assets/media/menu/marinara.webp' },
      { titolo: 'Napoli', categoria: 'rosse', ingredienti: 'Pomodoro, mozzarella, acciughe, origano', prezzo: '7,00', foto: 'assets/media/menu/napoli.webp' },
      { titolo: 'Diavola', categoria: 'rosse', ingredienti: 'Pomodoro, mozzarella, salame piccante', prezzo: '7,50', foto: 'assets/media/menu/diavola.webp' },
      { titolo: 'Capricciosa', categoria: 'rosse', ingredienti: 'Pomodoro, mozzarella, prosciutto cotto, funghi, carciofi, olive', prezzo: '8,50', foto: 'assets/media/menu/capricciosa.webp' },

      { titolo: 'Martinese', categoria: 'bianche', ingredienti: 'Mozzarella, capocollo di Martina Franca, scaglie di pecorino', prezzo: '9,00', foto: 'assets/media/menu/martinese.webp', evidenza: true },
      { titolo: 'Quattro formaggi', categoria: 'bianche', ingredienti: 'Mozzarella, gorgonzola, fontina, parmigiano', prezzo: '8,50', foto: 'assets/media/menu/quattro-formaggi.webp' },
      { titolo: 'Ortolana', categoria: 'bianche', ingredienti: 'Mozzarella, verdure di stagione grigliate', prezzo: '8,00', foto: 'assets/media/menu/ortolana.webp' },
      { titolo: 'Salsiccia e friarielli', categoria: 'bianche', ingredienti: 'Mozzarella, salsiccia, friarielli', prezzo: '9,00', foto: 'assets/media/menu/salsiccia-e-friarielli.webp' },

      { titolo: 'Panzerotto', categoria: 'fritti', ingredienti: 'Pomodoro e mozzarella, fritto al momento', prezzo: '3,00', foto: 'assets/media/menu/panzerotto.webp' },
      { titolo: 'Crocchè di patate', categoria: 'fritti', ingredienti: 'Patate, prezzemolo, impanatura croccante', prezzo: '1,50', foto: 'assets/media/menu/crocche-di-patate.webp' },
      { titolo: 'Frittatina di pasta', categoria: 'fritti', ingredienti: 'Pasta, besciamella, piselli, prosciutto', prezzo: '3,50', foto: 'assets/media/menu/frittatina-di-pasta.webp' },

      { titolo: 'Tiramisù', categoria: 'dolci', ingredienti: 'Mascarpone, savoiardi, caffè, cacao', prezzo: '5,00', foto: 'assets/media/menu/tiramisu.webp' },
      { titolo: 'Pasticciotto', categoria: 'dolci', ingredienti: 'Frolla e crema pasticcera', prezzo: '2,50', foto: 'assets/media/menu/pasticciotto.webp' },

      { titolo: 'Birra alla spina', categoria: 'bevande', ingredienti: 'Media 0,4 l', prezzo: '4,00', foto: 'assets/media/menu/bevande.webp' },
      { titolo: 'Vino della casa', categoria: 'bevande', ingredienti: 'Rosso o bianco, quarto di litro', prezzo: '4,00', foto: 'assets/media/menu/bevande.webp' },
      { titolo: 'Acqua', categoria: 'bevande', ingredienti: 'Naturale o frizzante, 0,5 l', prezzo: '1,50', foto: 'assets/media/menu/bevande.webp' }
    ],

    /* strati della pizza nell'hero (nome, descrizione) */
    strati: [
      { nome: 'Impasto', testo: 'Lievitazione lenta, mani e tempo. Cornicione alto, cuore morbido.' },
      { nome: 'Pomodoro', testo: 'Scelto, schiacciato a mano e appena salato.' },
      { nome: 'Mozzarella', testo: 'Fior di latte filante, spezzettato a crudo.' },
      { nome: 'Basilico', testo: 'Foglie fresche, strappate e non tagliate.' },
      { nome: 'Olio extravergine', testo: 'Un filo, a crudo. L’ultimo gesto prima di servire.' }
    ],

    /* sezione «Le cose belle si condividono»: fotografie provvisorie, nell'ordine in cui compaiono nella composizione */
    esperienza: [
      { foto: 'assets/media/shooting/sala-tavolo.webp', alt: 'Un tavolo apparecchiato con piatti in maiolica e poltroncine verdi' },
      { foto: 'assets/media/shooting/birra.webp', alt: 'Una birra versata al tavolo' },
      { foto: 'assets/media/esperienza/fetta.webp', alt: 'Una fetta sollevata, con la mozzarella che fila (foto provvisoria)' },
      { foto: 'assets/media/esperienza/asporto.webp', alt: 'Scatola della pizza e sacchetto sul bancone, per l’asporto (foto provvisoria)' },
      { foto: 'assets/media/esperienza/tagliere.webp', alt: 'Pizza tagliata su un tagliere con basilico e olio (foto provvisoria)' }
    ],

    /* sezione finale: foto dei due blocchi (le stesse di «Le cose belle», provvisorie) */
    prenota: {
      tavolo: { foto: 'assets/media/shooting/sala-tavolo.webp' },
      asporto: { foto: 'assets/media/esperienza/asporto.webp' }
    },

    /* repeater "storia" */
    storia: [
      { anno: '1969', titolo: 'L’apertura', testo: 'Via Japigia 40: un forno, pochi tavoli e una promessa. Impasto lento, pomodoro vero.', foto: '', alt: 'Sala semplice con tavoli in legno e arco in mattoni (foto provvisoria)' },
      { anno: '1978', titolo: 'Il sabato sera', testo: 'Le prime code davanti al banco: il quartiere impara la strada.', foto: '', alt: '' },
      { anno: '1987', titolo: 'La famiglia cresce', testo: 'Un secondo salone, nuove mani in cucina. Il metodo resta identico.', foto: '', alt: 'Sala lunga con i tavoli apparecchiati per la cena (foto provvisoria)' },
      { anno: '2005', titolo: 'Il passaggio di testimone', testo: 'La seconda generazione prende il comando. Cambia il grembiule, non la ricetta.', foto: '', alt: 'Mani di due generazioni che si passano un panetto (foto provvisoria)' },
      { anno: '2019', titolo: 'Cinquant’anni', testo: 'Mezzo secolo di pizza, celebrato con chi ci ha scelto ogni settimana.', foto: '', alt: 'Tavolata vista dall’alto, pizze da dividere (foto provvisoria)' },
      { anno: '2026', titolo: 'Una nuova veste', testo: 'Stesso forno, stesso sapore. Oggi anche online: prenoti in un attimo.', foto: 'assets/media/shooting/sala-verde.webp', alt: 'La sala rinnovata, con le poltroncine verdi' }
    ]
  };
})(window.Eduardo);
