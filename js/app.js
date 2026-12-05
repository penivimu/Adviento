(() => {
  'use strict';

  const C = window.ADV;
  const KEY = 'adv26_opened';
  const INTRO_KEY = 'adv26_intro';

  const MESES = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre',
    'diciembre'
  ];

  const $ = (s) => document.querySelector(s);

  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };

  const pad = (n) => String(n).padStart(2, '0');

  const norm = (s) => String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  const fmt = (s) => (
    isFinite(s)
      ? Math.floor(s / 60) + ':' + pad(Math.floor(s % 60))
      : '0:00'
  );

  /* ---------- Modo prueba ---------- */

  const params = new URLSearchParams(location.search);

  if (params.has('reset')) {
    try {
      localStorage.removeItem(KEY);
      localStorage.removeItem(INTRO_KEY);
    } catch (e) {}
  }

  const sim = parseInt(params.get('dia'), 10);
  const simulando = !isNaN(sim);

  /* ---------- Días abiertos ---------- */

  let opened = (() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY));
      return Array.isArray(v) ? v : [];
    } catch (e) {
      return [];
    }
  })();

  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(opened));
    } catch (e) {}
  };

  /* ---------- Fechas ---------- */

  const startDate = new Date(
    C.start.year,
    C.start.month - 1,
    C.start.day
  );

  function todayNumber() {
    if (simulando) return sim;

    const n = new Date();
    const t = new Date(
      n.getFullYear(),
      n.getMonth(),
      n.getDate()
    );

    return Math.round((t - startDate) / 864e5) + 1;
  }

  function dateOf(n) {
    const d = new Date(startDate);
    d.setDate(d.getDate() + n - 1);
    return d;
  }

  /* ---------- Aviso ---------- */

  let toastTimer;

  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
      t.classList.remove('show');
    }, 2200);
  }

  /* ---------- Calendario ---------- */

  const grid = $('#grid');

  for (let n = 1; n <= 24; n++) {
    const b = el('button', 'door');
    b.type = 'button';
    b.dataset.n = n;
    b.setAttribute('aria-label', 'Day ' + n);
    b.appendChild(el('span', '', n));
    grid.appendChild(b);
  }

  function paint() {
    const t = todayNumber();

    grid.querySelectorAll('.door').forEach((b) => {
      const n = Number(b.dataset.n);
      const isOpen = opened.includes(n);

      b.classList.toggle('locked', n > t);
      b.classList.toggle('ready', n <= t && !isOpen);
      b.classList.toggle('today', n === t && !isOpen);
      b.classList.toggle('done', isOpen);
    });
  }

  grid.addEventListener('click', (e) => {
    const b = e.target.closest('.door');
    if (!b) return;

    const n = Number(b.dataset.n);

    if (n > todayNumber()) {
      const d = dateOf(n);
      toast(
        'Not yet. Wait until the ' +
        d.getDate() + ' of ' + MESES[d.getMonth()]
      );
      return;
    }

    openDay(n, b);
  });

  /* ---------- Contador ---------- */

  let lastT = null;

  function tick() {
    const t = todayNumber();

    if (t !== lastT) {
      lastT = t;
      paint();
    }

    const out = $('#countdown');

    if (simulando || t >= 24) {
      out.textContent = '';
      return;
    }

    let target;
    let label;

    if (t < 1) {
      target = startDate;
      label = 'Starts in ';
    } else {
      const n = new Date();

      target = new Date(
        n.getFullYear(),
        n.getMonth(),
        n.getDate() + 1
      );

      label = 'Next in ';
    }

    const s = Math.max(
      0,
      Math.floor((target - new Date()) / 1000)
    );

    const d = Math.floor(s / 86400);
    const h = Math.floor((s % 86400) / 3600);
    const m = Math.floor((s % 3600) / 60);

    out.textContent =
      label +
      (d > 0 ? d + (d === 1 ? ' día y ' : ' días y ') : '') +
      pad(h) + ':' + pad(m) + ':' + pad(s % 60);
  }

  /* ---------- Visor ---------- */

  const viewer = $('#viewer');
  const body = $('#viewerBody');

  let timers = [];
  let cleanups = [];
  let activeLightboxClose = null;

  const later = (fn, ms) => {
    const id = setTimeout(fn, ms);
    timers.push(id);
    return id;
  };

  const stopTimers = () => {
    timers.forEach(clearTimeout);
    timers = [];
  };

  const onClose = (fn) => cleanups.push(fn);

  function openDay(n, origin) {
    const r = origin.getBoundingClientRect();

    viewer.style.setProperty(
      '--cx',
      (r.left + r.width / 2) + 'px'
    );

    viewer.style.setProperty(
      '--cy',
      (r.top + r.height / 2) + 'px'
    );

    $('#viewerNum').textContent = n;
    body.innerHTML = '';
    body.scrollTop = 0;

    const day = C.days[n] || { type: 'pending' };

    (R[day.type] || R.pending)(body, day, n);

    viewer.classList.add('open');
    viewer.setAttribute('aria-hidden', 'false');
    document.body.classList.add('noscroll');

    history.pushState({ day: n }, '');

    if (!opened.includes(n)) {
      opened.push(n);
      save();
      paint();
    }
  }

  function closeView() {
    if (!viewer.classList.contains('open')) return;

    stopTimers();

    cleanups.forEach((f) => {
      try {
        f();
      } catch (e) {}
    });

    cleanups = [];

    viewer.classList.remove('open');
    viewer.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('noscroll');

    setTimeout(() => {
      if (!viewer.classList.contains('open')) {
        body.innerHTML = '';
      }
    }, 900);
  }

  $('#close').addEventListener('click', () => {
    if (history.state && history.state.day) {
      history.back();
    } else {
      closeView();
    }
  });

  window.addEventListener('popstate', closeView);

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;

    if (activeLightboxClose) {
      activeLightboxClose();
      return;
    }

    closeView();
  });

  /* ---------- Piezas reutilizables ---------- */

  function player(parent, d, label) {
    const box = el('div', 'player');

    if (d.title) {
      box.appendChild(el('h2', 'title', d.title));
    }

    if (d.artist) {
      box.appendChild(el('p', 'sub', d.artist));
    }

    const a = new Audio();
    a.preload = 'metadata';
    a.src = d.file;

    const btn = el('button', 'btn', label || 'Play');
    btn.type = 'button';

    const bar = el('input', 'seek');
    bar.type = 'range';
    bar.min = 0;
    bar.max = 1000;
    bar.value = 0;
    bar.setAttribute('aria-label', 'Position');

    const time = el('div', 'time', '0:00');
    const err = el('p', 'dev');

    const update = () => {
      if (a.duration) {
        bar.value = (a.currentTime / a.duration) * 1000;
      }

      time.textContent =
        fmt(a.currentTime) + ' / ' + fmt(a.duration);
    };

    btn.onclick = () => {
      if (a.paused) {
        a.play().catch(() => {
          err.textContent = 'Error cannot play ' + d.file;
        });
      } else {
        a.pause();
      }
    };

    a.onplay = () => {
      btn.textContent = 'Pause';
    };

    a.onpause = () => {
      btn.textContent = label || 'Play';
    };

    a.onended = () => {
      btn.textContent = label || 'Play';
      bar.value = 0;
    };

    a.ontimeupdate = update;
    a.onloadedmetadata = update;

    a.onerror = () => {
      err.textContent = 'Not found ' + d.file;
    };

    bar.oninput = () => {
      if (a.duration) {
        a.currentTime = (bar.value / 1000) * a.duration;
      }
    };

    onClose(() => {
      a.pause();
      a.removeAttribute('src');
      a.load();
    });

    box.append(btn, bar, time, err);

    if (d.note) {
      box.appendChild(el('p', 'note', d.note));
    }

    parent.appendChild(box);
  }

  function answerBox(parent, d, onSolve) {
    const box = el('div', 'answer');

    const input = el('input', 'field');
    input.type = 'text';
    input.autocomplete = 'off';
    input.autocapitalize = 'none';
    input.spellcheck = false;
    input.setAttribute('enterkeyhint', 'done');

    if (d.placeholder) {
      input.placeholder = d.placeholder;
    }

    const btn = el('button', 'btn', 'Check');
    btn.type = 'button';

    const msg = el('p', 'feedback');
    const hint = el('p', 'sub');

    box.append(input, btn, msg, hint);
    parent.appendChild(box);

    const ok = (d.answer || []).map(norm);
    let fails = 0;

    const check = () => {
      const v = norm(input.value);
      if (!v) return;

      if (ok.includes(v)) {
        input.disabled = true;
        btn.disabled = true;

        msg.textContent = d.success || '';
        msg.classList.add('good');
        hint.textContent = '';

        if (onSolve) onSolve();
        return;
      }

      fails++;

      msg.textContent = d.wrong || 'Not that.';

      input.classList.remove('shake');
      void input.offsetWidth;
      input.classList.add('shake');

      if (d.hint && fails >= (d.hintAfter || 2)) {
        hint.textContent = d.hint;
      }
    };

    btn.onclick = check;

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') check();
    });
  }

  /* ---------- Tipos de día ---------- */

  const R = {};

  R.message = (b, d) => {
    const w = el('div', 'msg');
    b.appendChild(w);

    if (d.title) {
      w.appendChild(el('h2', 'title', d.title));
    }

    const paras = [].concat(d.text || []);
    const ps = paras.map(() => w.appendChild(el('p', 'p')));
    const mode = d.mode || 'lines';

    if (mode === 'plain') {
      ps.forEach((p, i) => {
        p.textContent = paras[i];
      });
      return;
    }

    let skip;

    if (mode === 'lines') {
      ps.forEach((p, i) => {
        p.textContent = paras[i];
        p.classList.add('hide');
      });

      let i = 0;

      const next = () => {
        if (i >= ps.length) return;

        ps[i++].classList.remove('hide');

        if (i < ps.length) {
          later(next, d.gap || 1700);
        }
      };

      later(next, 600);

      skip = () => {
        stopTimers();
        ps.forEach((p) => p.classList.remove('hide'));
      };
    } else {
      let pi = 0;
      let ci = 0;

      const step = () => {
        if (pi >= ps.length) return;

        ci++;
        ps[pi].textContent = paras[pi].slice(0, ci);

        if (ci >= paras[pi].length) {
          pi++;
          ci = 0;
          later(step, 700);
        } else {
          later(step, d.speed || 34);
        }
      };

      later(step, 600);

      skip = () => {
        stopTimers();
        ps.forEach((p, i) => {
          p.textContent = paras[i];
        });
      };
    }

    b.addEventListener('click', skip, { once: true });
  };

  R.song = (b, d) => {
    const quiz = el('section', 'song-quiz');
    const card = el('div', 'song-quiz__card');

    const play = el('button', 'song-quiz__play');
    play.type = 'button';
    play.setAttribute('aria-label', 'listen');
    play.innerHTML = '<span aria-hidden="true">▶</span>';

    const prompt = el(
      'p',
      'song-quiz__prompt',
      d.prompt || 'Guess the song'
    );

    const input = el('input', 'field song-quiz__input');
    input.type = 'text';
    input.autocomplete = 'off';
    input.autocapitalize = 'none';
    input.spellcheck = false;
    input.placeholder =
      d.placeholder || 'Write the song name';
    input.setAttribute('aria-label', 'Song name');

    const check = el('button', 'btn song-quiz__check', 'Check');
    check.type = 'button';

    const feedback = el('p', 'feedback song-quiz__feedback');

    card.append(play, prompt, input, check, feedback);
    quiz.appendChild(card);
    b.appendChild(quiz);

    const preview = new Audio();
    preview.preload = 'auto';
    preview.src = d.file;

    const startAt = Math.max(0, Number(d.start) || 0);
    const clipLength = Math.max(0.1, Number(d.duration) || 1);

    let previewStopTimer = null;
    let unlocked = false;

    const stopPreview = () => {
      if (previewStopTimer) {
        clearTimeout(previewStopTimer);
        previewStopTimer = null;
      }

      preview.pause();
    };

    play.addEventListener('click', () => {
      if (unlocked) return;

      stopPreview();

      const begin = () => {
        preview.currentTime = startAt;

        const result = preview.play();

        if (result && typeof result.catch === 'function') {
          result.catch(() => {
            feedback.textContent =
              'Error. cannot play sound';
          });
        }

        previewStopTimer = setTimeout(() => {
          preview.pause();
          previewStopTimer = null;
          play.classList.remove('is-playing');
        }, clipLength * 1000);

        play.classList.add('is-playing');
      };

      if (preview.readyState >= 1) {
        begin();
      } else {
        preview.addEventListener('loadedmetadata', begin, {
          once: true
        });
      }
    });

    preview.addEventListener('pause', () => {
      play.classList.remove('is-playing');
    });

    preview.addEventListener('ended', () => {
      play.classList.remove('is-playing');
    });

    const accepted = (d.answer || [d.title || ''])
      .map(norm)
      .filter(Boolean);

    const reveal = () => {
      unlocked = true;
      stopPreview();
      preview.pause();

      input.disabled = true;
      check.disabled = true;

      card.classList.add('is-solved');
      quiz.classList.add('is-solved');

      const revealBox = el('div', 'song-quiz__reveal');
      const image = new Image();

      image.className = 'song-quiz__artwork';
      image.alt = d.title
        ? 'Portada de ' + d.title
        : 'Portada de la canción';

      image.src = d.cover || '';

      image.onerror = () => {
        image.remove();
        revealBox.classList.add('no-artwork');

        revealBox.appendChild(
          el('span', 'song-quiz__artwork-fallback', '♪')
        );
      };

      const shade = el('div', 'song-quiz__shade');
      const details = el('div', 'song-quiz__details');
      const heading = el('div', 'song-quiz__heading');
      const trackInfo = el('div', 'song-quiz__track-info');

      if (d.title) {
        trackInfo.appendChild(
          el('h2', 'song-quiz__title', d.title)
        );
      }

      if (d.artist) {
        trackInfo.appendChild(
          el('p', 'song-quiz__artist', d.artist)
        );
      }

      const audio = new Audio(d.file);
      audio.preload = 'auto';

      const controls = el('div', 'song-quiz__controls');

      const toggle = el('button', 'song-quiz__toggle', 'Ⅱ');
      toggle.type = 'button';
      toggle.setAttribute('aria-label', 'Pause Song');

      const timeline = el('input', 'song-quiz__timeline');
      timeline.type = 'range';
      timeline.min = 0;
      timeline.max = 1000;
      timeline.value = 0;
      timeline.setAttribute('aria-label', 'Song length');

      const clock = el('span', 'song-quiz__clock', '0:00');

      const updateAudio = () => {
        if (audio.duration) {
          timeline.value =
            String((audio.currentTime / audio.duration) * 1000);
        }

        clock.textContent = fmt(audio.currentTime);
      };

      const setPlaying = (playing) => {
        toggle.textContent = playing ? 'Ⅱ' : '▶';
        toggle.setAttribute(
          'aria-label',
          playing ? 'Pausar canción' : 'play song'
        );
      };

      toggle.addEventListener('click', () => {
        if (audio.paused) {
          audio.play().catch(() => {});
        } else {
          audio.pause();
        }
      });

      audio.addEventListener('play', () => setPlaying(true));
      audio.addEventListener('pause', () => setPlaying(false));

      audio.addEventListener('ended', () => {
        setPlaying(false);
        timeline.value = '0';
      });

      audio.addEventListener('timeupdate', updateAudio);
      audio.addEventListener('loadedmetadata', updateAudio);

      timeline.addEventListener('input', () => {
        if (audio.duration) {
          audio.currentTime =
            (Number(timeline.value) / 1000) * audio.duration;
        }
      });

      controls.append(toggle, timeline, clock);
      heading.append(trackInfo);
      details.append(heading, controls);
      shade.appendChild(details);
      revealBox.append(image, shade);

      card.replaceChildren(revealBox);
      card.classList.add('song-quiz__card--revealed');

      audio.play().then(() => {
        setPlaying(true);
      }).catch(() => {
        setPlaying(false);
        toggle.classList.add('needs-tap');
      });

      onClose(() => {
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
      });
    };

    const validate = () => {
      if (unlocked) return;

      const value = norm(input.value);
      if (!value) return;

      if (accepted.includes(value)) {
        reveal();
      } else {
        feedback.textContent =
          d.wrong || 'Incorrect';

        input.classList.remove('shake');
        void input.offsetWidth;
        input.classList.add('shake');
      }
    };

    check.addEventListener('click', validate);

    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') validate();
    });

    onClose(() => {
      stopPreview();
      preview.removeAttribute('src');
      preview.load();
    });
  };

  R.voice = (b, d) => player(b, d, 'Listen');

  R.photo = (b, d) => {
    const files = Array.isArray(d.photos) && d.photos.length
      ? d.photos
      : (
          Array.isArray(d.files) && d.files.length
            ? d.files
            : [d.file]
        );

    if (files.length === 1) {
      const fig = el('figure', 'photo');
      const trigger = el('button', 'photo-trigger');

      trigger.type = 'button';
      trigger.setAttribute('aria-label', 'Zoom photo');

      const img = new Image();
      img.alt = d.alt || d.caption || 'Image calendar';

      img.onload = () => fig.classList.add('in');

      img.onerror = () => {
        fig.appendChild(
          el('p', 'dev', 'Falta ' + files[0])
        );
      };

      img.src = files[0];
      trigger.appendChild(img);
      fig.appendChild(trigger);

      const lightbox = el('div', 'photo-lightbox');
      lightbox.setAttribute('role', 'dialog');
      lightbox.setAttribute('aria-modal', 'true');
      lightbox.setAttribute('aria-label', ' photo');

      const panel = el('div', 'photo-lightbox__panel');

      const close = el('button', 'photo-lightbox__close', 'Close');
      close.type = 'button';
      close.setAttribute('aria-label', 'Close photo');

      const largeImg = new Image();
      largeImg.className = 'photo-lightbox__image';
      largeImg.alt = img.alt;

      const actions = el('div', 'photo-lightbox__actions');

      const isGif = /\.gif(?:$|[?#])/i.test(files[0]);

      const download = el(
        'a',
        'photo-lightbox__download',
        'Download ' + (isGif ? 'GIF' : 'image')
      );

      download.href = files[0];

      download.setAttribute(
        'download',
        (files[0].split('/').pop() || 'image').split(/[?#]/)[0]
      );

      const closeLightbox = () => {
        lightbox.classList.remove('open');

        if (activeLightboxClose === closeLightbox) {
          activeLightboxClose = null;
        }

        document.removeEventListener(
          'keydown',
          onLightboxKeydown,
          true
        );

        setTimeout(() => lightbox.remove(), 220);
      };

      const onLightboxKeydown = (e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          closeLightbox();
        }
      };

      close.addEventListener('click', closeLightbox);

      lightbox.addEventListener('click', (e) => {
        if (e.target === lightbox) {
          closeLightbox();
        }
      });

      document.addEventListener(
        'keydown',
        onLightboxKeydown,
        true
      );

      actions.appendChild(download);
      panel.append(close, largeImg, actions);
      lightbox.appendChild(panel);

      trigger.addEventListener('click', () => {
        largeImg.src = img.currentSrc || img.src;
        document.body.appendChild(lightbox);

        requestAnimationFrame(() => {
          lightbox.classList.add('open');
        });

        activeLightboxClose = closeLightbox;
        close.focus();
      });

      onClose(() => {
        if (activeLightboxClose === closeLightbox) {
          activeLightboxClose = null;
        }

        document.removeEventListener(
          'keydown',
          onLightboxKeydown,
          true
        );

        lightbox.remove();
      });

      if (d.caption) {
        fig.appendChild(el('figcaption', '', d.caption));
      }

      fig.appendChild(
        el('p', 'photo-hint', 'Touch to zoom')
      );

      b.appendChild(fig);
      return;
    }

    /* ---------- Varias fotos: mazo apilado ---------- */

    const section = el('section', 'photo-stack');
    const stage = el('div', 'photo-stack__stage');
    const deck = el('div', 'photo-stack__deck');

    const cards = [];

    let activeIndex = 0;
    let moving = false;

    files.forEach((file, index) => {
      const card = el('button', 'photo-stack__card');

      card.type = 'button';

      card.setAttribute(
        'aria-label',
        'Mostrar foto ' + (index + 1) + ' de ' + files.length
      );

      const image = new Image();

      image.alt = (d.alt || 'Foto') + ' ' + (index + 1);
      image.loading = index > 1 ? 'lazy' : 'eager';

      image.onerror = () => {
        card.classList.add('photo-stack__card--error');
        card.textContent = 'Not found ' + file;
      };

      image.src = file;
      card.appendChild(image);

      card.addEventListener('click', () => {
        if (moving || index !== activeIndex) return;

        moving = true;
        card.classList.add('is-leaving');

        window.setTimeout(() => {
          activeIndex = (activeIndex + 1) % cards.length;

          cards.forEach((item, i) => {
            item.classList.remove(
              'is-leaving',
              'is-top',
              'is-hidden'
            );

            const depth =
              (i - activeIndex + cards.length) % cards.length;

            item.style.setProperty(
              '--stack-depth',
              Math.min(depth, 4)
            );

            item.style.zIndex = String(cards.length - depth);

            if (depth === 0) {
              item.classList.add('is-top');
            } else if (depth > 4) {
              item.classList.add('is-hidden');
            }
          });

          counter.textContent =
            (activeIndex + 1) + ' / ' + files.length;

          moving = false;
        }, 520);
      });

      cards.push(card);
      deck.appendChild(card);
    });

    cards.forEach((card, i) => {
      const depth = i;

      card.style.setProperty(
        '--stack-depth',
        Math.min(depth, 4)
      );

      card.style.zIndex = String(cards.length - depth);

      if (depth === 0) {
        card.classList.add('is-top');
      } else if (depth > 4) {
        card.classList.add('is-hidden');
      }
    });

    const instruction = el(
      'p',
      'photo-stack__hint',
      d.stackHint || 'Click'
    );

    const footer = el('div', 'photo-stack__footer');

    const counter = el(
      'span',
      'photo-stack__counter',
      '1 / ' + files.length
    );

    footer.appendChild(counter);
    stage.appendChild(deck);

    section.append(stage, instruction, footer);

    if (d.caption) {
      section.appendChild(
        el('p', 'photo-stack__caption', d.caption)
      );
    }

    b.appendChild(section);
  };

  /* ---------- Puzzle ---------- */

  R.puzzle = (b, d) => {
    const rows = Math.max(2, Number(d.rows) || 4);
    const cols = Math.max(2, Number(d.cols) || 6);
    const total = rows * cols;

    const w = el('section', 'tile-puzzle');
    const board = el('div', 'tile-puzzle__board');

    board.style.setProperty('--puzzle-cols', cols);
    board.style.setProperty('--puzzle-rows', rows);

    board.setAttribute('role', 'group');
    board.setAttribute(
      'aria-label',
      'Puzzle of ' + rows + ' by ' + cols + ' pieces'
    );

    const status = el(
      'p',
      'tile-puzzle__status',
      d.instruction || 'Touch to complete'
    );

    const count = el(
      'p',
      'tile-puzzle__count',
      '0 movements'
    );

    const tiles = Array.from(
      { length: total },
      (_, i) => i
    );

    let moves = 0;
    let finished = false;
    let lastBlank = -1;

    const isAdjacent = (a, blank) => {
      const ar = Math.floor(a / cols);
      const ac = a % cols;
      const br = Math.floor(blank / cols);
      const bc = blank % cols;

      return Math.abs(ar - br) + Math.abs(ac - bc) === 1;
    };

    /* Mezcla mediante movimientos legales */

    for (
      let k = 0;
      k < Math.max(100, Number(d.shuffleMoves) || 180);
      k++
    ) {
      const blank = tiles.indexOf(total - 1);
      const candidates = [];

      const r = Math.floor(blank / cols);
      const c = blank % cols;

      if (r > 0) candidates.push(blank - cols);
      if (r < rows - 1) candidates.push(blank + cols);
      if (c > 0) candidates.push(blank - 1);
      if (c < cols - 1) candidates.push(blank + 1);

      const filtered = candidates.filter(
        (x) => x !== lastBlank
      );

      const chosen =
        filtered[Math.floor(Math.random() * filtered.length)] ??
        candidates[0];

      [tiles[blank], tiles[chosen]] =
        [tiles[chosen], tiles[blank]];

      lastBlank = blank;
    }

    const buttons = [];

    const draw = () => {
      const blankAt = tiles.indexOf(total - 1);

      buttons.forEach((button, pos) => {
        const piece = tiles[pos];
        const empty = piece === total - 1;

        button.classList.toggle('is-empty', empty);

        button.disabled =
          finished || empty || !isAdjacent(pos, blankAt);

        if (!empty) {
          const sourceRow = Math.floor(piece / cols);
          const sourceCol = piece % cols;

          button.style.backgroundImage = 'url("' + d.file + '")';

          const pieceWidth = button.clientWidth;
          const pieceHeight = button.clientHeight;

          button.style.backgroundSize =
            (pieceWidth * cols) + 'px ' + (pieceHeight * rows) + 'px';

          button.style.backgroundPosition =
            (-sourceCol * pieceWidth) + 'px ' +
            (-sourceRow * pieceHeight) + 'px';

          button.setAttribute(
            'aria-label',
            'Pieza ' + (piece + 1)
          );
        } else {
          button.removeAttribute('style');
          button.setAttribute('aria-label', 'gap');
        }

        button.textContent = '';
      });

      count.textContent =
        moves + (moves === 1 ? ' movement' : ' movements');
    };

    const solved = () => {
      return tiles.every((piece, index) => piece === index);
    };

    const finish = () => {
      finished = true;
      draw();

      board.classList.add('is-complete');
      status.textContent = d.success || 'Well done, was difficult';

      const reveal = el('div', 'tile-puzzle__success');
      reveal.textContent = d.successText || '❤️';

      w.appendChild(reveal);
    };

    tiles.forEach((_, pos) => {
      const button = el('button', 'tile-puzzle__piece');
      button.type = 'button';

      button.addEventListener('click', () => {
        if (finished) return;

        const blank = tiles.indexOf(total - 1);

        if (!isAdjacent(pos, blank)) return;

        [tiles[pos], tiles[blank]] =
          [tiles[blank], tiles[pos]];

        moves++;
        draw();

        if (solved()) finish();
      });

      buttons.push(button);
      board.appendChild(button);
    });

    /* Comprobar que la imagen existe */

    const image = new Image();

    image.onload = () => {
      board.style.aspectRatio = '16 / 9';
      board.classList.add('is-ready');
      draw();
    };

    image.onerror = () => {
      status.textContent =
        'cannot show the photo: ' + d.file;
    };

    image.src = d.file;

    draw();

    w.append(board, status, count);
    b.appendChild(w);
  };

  // ---------- Tipos de día que faltaban ----------

  R.pending = (b, d) => {
    const box = el('div', 'msg center');

    box.appendChild(
      el('h2', 'title', d.title || 'Future')
    );

    box.appendChild(
      el('p', 'p', d.nota || 'doesnt load')
    );

    b.appendChild(box);
  };

  R.video = (b, d) => {
    const box = el('div', 'video');
    const video = document.createElement('video');

    video.src = d.file;
    video.controls = true;
    video.playsInline = true;
    video.preload = 'metadata';

    if (d.poster) video.poster = d.poster;

    box.appendChild(video);

    if (d.note) {
      box.appendChild(el('p', 'note', d.note));
    }

    b.appendChild(box);

    onClose(() => {
      video.pause();
      video.removeAttribute('src');
      video.load();
    });
  };

    
  R.cropped = (b, d) => {
    const w = el('div', 'center');
    const box = el('div', 'crop');
    const img = new Image();

    img.alt = 'Photo misteriosa';
    img.src = d.file;

    img.style.transformOrigin =
      (d.x ?? 50) + '% ' + (d.y ?? 50) + '%';

    img.style.transform = 'scale(' + (d.zoom || 5) + ')';

    box.appendChild(img);
    w.appendChild(box);

    if (d.question) {
      w.appendChild(el('p', 'q', d.question));
    }

    const reveal = () => {
      box.innerHTML = '';

      const real = new Image();
      real.className = 'cropped-reveal';
      real.alt = 'photo complete';

      real.onerror = () => {
        box.appendChild(el('p', 'dev', 'not found ' + d.revealFile));
      };

      real.src = d.revealFile;

      box.appendChild(real);
      box.classList.add('is-revealed');
    };

    answerBox(w, d, reveal);

    b.appendChild(w);
  };


  R.ragebait = (b, d) => {
    const box = el('div', 'msg center');
    const fake = el('div', 'fake');
    const content = el('div', '');

    const bar = el('div', 'bar');
    const progress = el('span', '');

    bar.appendChild(progress);

    const label = el('p', 'sub', 'Loading...');

    content.append(label, bar);
    fake.appendChild(content);
    box.appendChild(fake);
    b.appendChild(box);

    const duration = Math.max(1, Number(d.carga) || 3);
    const wait = Math.max(0, Number(d.espera) || 0);

    const start = Date.now();

    const update = () => {
      const elapsed = (Date.now() - start) / 1000;
      const percentage = Math.min(99, elapsed / duration * 99);

      progress.style.width = percentage + '%';

      if (elapsed < duration) {
        later(update, 100);
      } else {
        label.textContent = '99%';
        later(() => {
          label.textContent = d.final || 'Nothing today.';
        }, wait * 1000);
      }
    };

    later(update, 100);
  };

  // ---------- Inicialización ----------

  function init() {
    const title = $('#titulo');
    const intro = $('#intro');
    const introTitle = $('#introTitle');
    const introText = $('#introText');
    const introBtn = $('#introBtn');

    if (title) {
      title.textContent = C.titulo || 'Calendario de Adviento';
    }

    const welcome = C.intro || {};

    introTitle.textContent = welcome.titulo || '';
    introText.textContent = welcome.texto || '';
    introBtn.textContent = welcome.boton || 'Enter';

    let alreadyVisited = false;

    try {
      alreadyVisited = localStorage.getItem(INTRO_KEY) === '1';
    } catch (e) {}

    if (alreadyVisited) {
      intro.classList.add('out');
    }

    introBtn.addEventListener('click', () => {
      intro.classList.add('out');

      try {
        localStorage.setItem(INTRO_KEY, '1');
      } catch (e) {}
    });

    paint();
    tick();

    setInterval(tick, 1000);
  }

  init();


R.film = (b, d) => {
  const files = d.photos || [];
  if (!files.length) return;

  const section = el('section', 'film');
  const frame = el('div', 'film__frame');
  const img = new Image();
  const counter = el('p', 'film__counter');
  const controls = el('div', 'film__controls');

  let index = 0;
  let playing = true;
  let timer = null;

  img.alt = 'Fotografía de la película';
  img.src = files[0];

  const previous = el('button', 'film__button', '‹');
  const toggle = el('button', 'film__button', 'Ⅱ');
  const next = el('button', 'film__button', '›');

  previous.type = toggle.type = next.type = 'button';

  const update = () => {
    img.classList.add('film__changing');

    setTimeout(() => {
      img.src = files[index];
      img.onload = () => img.classList.remove('film__changing');
    }, 120);

    counter.textContent =
      String(index + 1).padStart(2, '0') +
      ' / ' + String(files.length).padStart(2, '0');
  };

  const advance = (amount) => {
    index = (index + amount + files.length) % files.length;
    update();
  };

  const stop = () => {
    clearInterval(timer);
    timer = null;
  };

  const start = () => {
    stop();
    timer = setInterval(() => advance(1), d.interval || 1500);
    playing = true;
    toggle.textContent = 'Ⅱ';
  };

  previous.onclick = () => advance(-1);
  next.onclick = () => advance(1);

  toggle.onclick = () => {
    if (playing) {
      stop();
      playing = false;
      toggle.textContent = '▶';
    } else {
      start();
    }
  };

  img.onclick = () => advance(1);

  frame.appendChild(img);
  controls.append(previous, toggle, next);

  section.append(
    frame,
    counter,
    controls
  );

  if (d.title) {
    section.prepend(el('h2', 'film__title', d.title));
  }

  b.appendChild(section);

  start();
  onClose(stop);
};

R.mapPhoto = (b, d) => {
  const section = el('section', 'map-photo');

  const img = new Image();
  img.src = d.file;
  img.alt = 'Mapa';

  img.onerror = () => {
    img.alt = 'Cannot show: ' + d.file;
  };

  const label = el('p', 'map-photo__label', d.label || 'Coordinates');
  const coords = el('p', 'map-photo__coords', d.coordinates || '');

  section.append(img, label, coords);
  b.appendChild(section);
};
R.postit = (b, d) => {
  const container = el('div', 'postit-container');
  const note = el('div', 'postit');

  note.textContent = d.message || '';

  container.appendChild(note);
  b.appendChild(container);
};

R.download = (b, d) => {
  const section = el('div', 'download-content');

  const message = el('p', 'download-message', d.text);
  const link = el('a', 'download-button');

  link.href = d.file;
  link.download = d.filename || d.file.split('/').pop();

  const icon = el('span', 'download-icon', '↓');
  icon.setAttribute('aria-hidden', 'true');

  const label = el('span', '', 'Download PDF');

  link.append(icon, label);
  section.append(message, link);
  b.appendChild(section);
};

})();
