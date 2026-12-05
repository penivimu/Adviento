/* ============================================================
   CONFIGURACIÓN DEL CALENDARIO
   Aquí se rellena todo el contenido. No hace falta tocar app.js.

   Tipos de día disponibles:
     message   -> texto (modo: 'lines' | 'type' | 'plain')
     song      -> audio mp3 con reproductor minimalista
     photo     -> foto con pie opcional
     video     -> vídeo mp4
     riddle    -> acertijo con respuesta
     cropped   -> foto recortada que hay que reconocer
     voice     -> nota de voz (mp3 / m4a)
     ragebait  -> día en blanco camuflado (variant: 'video' | 'song' | 'photo')
     pending   -> pendiente (map, juegos, interactivos... se programan después)

   Archivos:  media/audio/NN.mp3 · media/img/NN.jpg · media/video/NN.mp4
   ============================================================ */

window.ADV = {
  // Primer día del calendario (día 1). Mes: 1 = enero ... 12 = diciembre.
  start: { year: 2026, month: 12, day: 1 },

  titulo: '⭒ Calendario Adviento ⭒',

  // Pantalla de bienvenida (solo se ve la primera vez que entra).
  intro: {
    titulo: 'For Emilia ⭒',
    texto: 'te quiero muchisimo  \n mi manchi mucho \n ❤️👃',

    boton: 'Enter'
  },

  days: {
    1: {
      type: 'message',
      mode: 'lines',
      title: '',
      text: ['Hallo Emilia⭒👃  I stole your idea jajaj…i have been preparing this gift because i wanted to give you something but ist ein bisschen difficile do that.. I guess this is the only way. I hope you like but dont expect too much it was dificult im not too creative jajajj. Mi manchi demasiado, te quiero mucho❤️']
    },

    2: {
      type: 'song',
      file: 'media/audio/02.mp3',
      title: 'Dai che fai',
      answer: ['Dai che fai'],
      artist: 'Bresh',
      cover: 'media/img/02.jpeg',
      start: 185,
      duration: 2.5
    },

    3: {
  type: 'photo',
  photos: [
    'media/img/03-1.JPG',
    'media/img/03-2.JPG',
    'media/img/03-3.jpeg',
    'media/img/03-4.jpeg',
    'media/img/03-5.jpg'
  ],
  caption: '',
  stackHint: 'Touch'
},

    4: {
      type: 'photo',
      file: 'media/img/04.gif',
      caption: ''
    },

    // Día en blanco camuflado: parece un vídeo, carga hasta el 99 % y se queda ahí.
    7: {
      type: 'ragebait',
      variant: 'video',
      carga: 3,      // segundos hasta llegar al 99 %
      espera: 0.5,     // segundos parado en 99 % antes de la frase final
      final: 'fanculo today nothing 👍'
    },

    5: {
      type: 'video',
      file: 'media/video/06.mp4',
      poster: 'poster',
      note: 'so reflexive video...'
    },

    15: {
      type: 'song',
      file: 'media/audio/07.mp3',
      title: 'Adan y Eva',
      answer: ['Adan y eva'],
      artist: 'Paulo Londra',
      cover: 'media/img/07.jpeg',
      start: 162,
      duration: 2
    },

    8: {
      type: 'download',
      text: "I'm sure you will enjoy it jajajajaj",
      file: 'media/pdf/documento.pdf',
      filename: 'documento.pdf'
    },

    22: {
      type: 'puzzle',
      file: 'media/img/puzzle.jpeg',
      cols: 4,
      rows: 3,
      shuffleMoves: 5,
      instruction: 'Rebuild!',
      success: 'this was difficult',
      successText: '❤️'
    },

    10: {
      type: 'film',
      photos: [
        'media/img/10-1.jpeg',
        'media/img/10-2.jpeg',
        'media/img/10-3.jpeg',
        'media/img/10-4.JPG',
        'media/img/10-5.JPG',
        'media/img/10-6.JPG',
        'media/img/10-7.JPG',
        'media/img/10-8.JPG'
      ],
      interval: 2500,
      title: 'lecco'
    },

    11: {
      type: 'mapPhoto',
      file: 'media/img/mapa.jpeg',
      label: '⭐️',
      coordinates: '51,96433° N, 7,61176° E'
    },

    18: {
    type: 'song',
    file: 'media/audio/12.mp3',
    title: 'Wonderwall',
    answer: ['Wonderwall'],
    artist: 'Oasis',
    cover: 'media/img/12.jpeg',
    start: 148,
    duration: 1.5
    },

    13: {
      type: 'video',
      file: 'media/video/13.MOV',
      poster: '',
      note: '...'
    },

    // Segundo día en blanco, con otra apariencia para que no se repita el truco.
    14: {
      type: 'ragebait',
      variant: 'song',
      title: 'TODO: título creíble',
      artist: 'TODO: artista creíble',
      duracion: '3:24',
      carga: 2,
      espera: 1,
      final: 'Te echo mucho de menos😔❤️'
    },

    // Foto recortada: zoom y punto (x, y en %) de la zona que se ve al principio.
    23: {
      type: 'cropped',
      file: 'media/img/15-1.jpg',
      revealFile: 'media/img/15.JPG',
      zoom: 1,
      x: 50,
      y: 50,
      question: 'Which city?',
      answer: ['Bellagio'],
      success: 'soo easy for you'
    },

    12: {
      type: 'cropped',
      file: 'media/img/16-1.png',
      revealFile: 'media/img/16.jpeg',
      zoom: 1,
      x: 50,
      y: 50,
      question: 'Which place?',
      answer: ['Star'],
      success: 'too smart'
    },

    17: {
      type: 'cropped',
      file: 'media/img/17-1.png',
      revealFile: 'media/img/17.jpeg',
      zoom: 1,
      x: 50,
      y: 50,
      question: 'Which city',
      answer: ['Koln','köln'],
      success: 'too smart'
    },

    16: {
      type: 'video',
      file: 'media/video/rosa vertical_compr.mp4',
      poster: '',
      note: 'Informatic boy'
    },

    19: {
      type: 'video',
      file: 'media/video/19.MP4',
      poster: '',
      note: ''
    },

    20: { 
      type: 'photo',
      file: 'media/img/20.gif',
      caption: '' 
    },

    21: {
      type: 'song',
      file: 'media/audio/21.mp3',
      title: 'Ne vale la pena',
      answer: ['Ne vale la pena'],
      artist: '22simba',
      cover: 'media/img/21.jpeg',
      start: 3,
      duration: 1.5
    },

    9: {
      type: 'postit',
      message: 'Mi manchi mucho, i want to give you abrazo und beso❤️'
    },

    6: {
      type: 'postit',
      message: 'you shall take ✈️ \n I cant waitt to plan travels with you'
    },

    24: {
      type: 'message',
      mode: 'type',
      title: '',
      text: ['TODO: despedida.']
    }
  }
};
