(function () {
  'use strict';

  /* ---------- helpers ---------- */
  var $ = function (id) { return document.getElementById(id); };
  var state = { name: '', door: null, msgIndex: null, sending: false, sent: false, key: '' };
  var DOORS = [];
  var ORN = ['⭐', '💌', '🎄', '🌷', '🦋', '🎁'];

  function store(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } }
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
  }
  function show(id) {
    document.querySelectorAll('.screen').forEach(function (s) { s.classList.remove('active'); });
    $('screen-' + id).classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---------- sound (Web Audio, no files) ---------- */
  var ctx = null, muted = store('minnieMuted') === '1';
  function audio() {
    if (muted) return null;
    try {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    } catch (e) { return null; }
  }
  function tone(freq, start, dur, vol, type) {
    var c = audio(); if (!c) return;
    var o = c.createOscillator(), g = c.createGain(), t = c.currentTime + start;
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.08, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  var sfx = {
    tap: function () { tone(880, 0, 0.15, 0.05); },
    chime: function () { [1046, 1318, 1568, 2093].forEach(function (f, i) { tone(f, i * 0.09, 0.6, 0.06); }); },
    door: function () { tone(196, 0, 0.5, 0.07, 'triangle'); [784, 988, 1175].forEach(function (f, i) { tone(f, 0.25 + i * 0.1, 0.7, 0.05); }); },
    reveal: function () { [659, 784, 988, 1318, 1568].forEach(function (f, i) { tone(f, i * 0.12, 0.8, 0.055); }); },
    success: function () { [523, 659, 784, 1046, 1318, 1568].forEach(function (f, i) { tone(f, i * 0.1, 0.9, 0.06); }); },
    error: function () { tone(220, 0, 0.3, 0.06, 'triangle'); }
  };
  function syncMute() {
    var b = $('muteBtn');
    b.textContent = muted ? '🔇' : '🔊';
    b.setAttribute('aria-pressed', muted ? 'true' : 'false');
  }
  $('muteBtn').addEventListener('click', function () {
    muted = !muted; store('minnieMuted', muted ? '1' : '0'); syncMute(); if (!muted) sfx.tap();
  });
  syncMute();

  /* ---------- snow ---------- */
  (function snow() {
    var cv = $('snow'), c = cv.getContext('2d'), flakes = [], W, H, dpr = Math.min(window.devicePixelRatio || 1, 2);
    function size() {
      W = window.innerWidth; H = window.innerHeight;
      cv.width = W * dpr; cv.height = H * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(Math.min(110, W / 9));
      while (flakes.length < n) flakes.push(make(true));
      flakes.length = n;
    }
    function make(rand) {
      return { x: Math.random() * W, y: rand ? Math.random() * H : -10, r: 1.5 + Math.random() * 3.5, s: 0.4 + Math.random() * 1.1, d: Math.random() * Math.PI * 2, w: 0.3 + Math.random() * 0.8 };
    }
    function tick() {
      c.clearRect(0, 0, W, H);
      c.fillStyle = 'rgba(255,255,255,.88)';
      flakes.forEach(function (f, i) {
        f.d += 0.012; f.y += f.s; f.x += Math.sin(f.d) * f.w;
        if (f.y > H + 10) flakes[i] = make(false);
        c.beginPath(); c.arc(f.x, f.y, f.r, 0, 6.283); c.fill();
      });
      requestAnimationFrame(tick);
    }
    window.addEventListener('resize', size); size(); tick();
  })();

  /* ---------- sparkles ---------- */
  setInterval(function () {
    if (document.hidden) return;
    var s = document.createElement('span');
    s.className = 'spark'; s.textContent = ['✨', '⭐', '❄️', '💖'][Math.floor(Math.random() * 4)];
    s.style.left = Math.random() * 100 + '%'; s.style.top = Math.random() * 100 + '%';
    $('sparkles').appendChild(s); setTimeout(function () { s.remove(); }, 3700);
  }, 450);

  /* ---------- character image fallback ---------- */
  (function img() {
    var el = $('minnieImg'), tries = ['assets/minnie.png', 'assets/minnie.jpeg', 'assets/minnie.webp'], i = 0;
    el.addEventListener('error', function () {
      if (i < tries.length) { el.src = tries[i++]; return; }
      el.hidden = true; $('minnieFallback').hidden = false;
    });
  })();

  /* ---------- data ---------- */
  fetch('data/messages.json').then(function (r) { return r.json(); }).then(function (d) {
    DOORS = d.doors; buildDoors();
  }).catch(function () {
    $('doorGrid').textContent = 'Could not load the doors. Please refresh the page 💗';
  });

  function buildDoors() {
    var grid = $('doorGrid'); grid.innerHTML = '';
    DOORS.forEach(function (d, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'door d' + d.id; b.dataset.id = d.id;
      b.setAttribute('aria-label', 'Door ' + d.id + ': ' + d.title);
      b.innerHTML =
        '<div class="door-frame"><div class="door-inner">' +
        '<div class="door-glow">' + ORN[i] + '</div>' +
        '<div class="leaf"><span class="orn">' + ORN[i] + '</span><span class="num">' + d.id + '</span></div>' +
        '</div></div><span class="door-title"></span>';
      b.querySelector('.door-title').textContent = d.title;
      b.addEventListener('click', function () { openDoor(d, b); });
      grid.appendChild(b);
    });
  }

  /* ---------- flow ---------- */
  $('startBtn').addEventListener('click', function () { sfx.chime(); show('name'); setTimeout(function () { $('nameInput').focus({ preventScroll: true }); }, 700); });

  $('nameForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = $('nameInput').value.replace(/\s+/g, ' ').trim();
    if (!v) {
      $('nameHint').textContent = 'Please tell me your name first 🎀';
      var inp = $('nameInput'); inp.classList.remove('shake'); void inp.offsetWidth; inp.classList.add('shake'); sfx.error(); return;
    }
    state.name = v; store('minnieName', v); $('nameHint').textContent = '';
    $('greet').textContent = 'Hi ' + v + ' 💗';
    sfx.chime(); show('doors');
  });

  var openBtn = null;
  function openDoor(d, btn) {
    if (openBtn) return;
    openBtn = btn; btn.classList.add('open'); sfx.door();
    setTimeout(function () {
      state.door = d;
      $('modalNum').textContent = 'Door ' + d.id;
      $('modalTitle').textContent = d.title;
      var box = $('msgChoices'); box.innerHTML = '';
      d.messages.forEach(function (_, i) {
        var m = document.createElement('button');
        m.type = 'button'; m.className = 'msg-btn'; m.textContent = 'Message ' + (i + 1);
        m.addEventListener('click', function () { chooseMessage(i); });
        box.appendChild(m);
      });
      $('chooser').hidden = false; $('reveal').hidden = true;
      $('modal').hidden = false;
    }, 850);
  }
  function closeModal() {
    $('modal').hidden = true;
    if (openBtn) { openBtn.classList.remove('open'); openBtn = null; }
  }
  $('modalClose').addEventListener('click', function () { if (state.msgIndex === null) { sfx.tap(); closeModal(); } });
  document.querySelector('.modal-backdrop').addEventListener('click', function () { if (state.msgIndex === null) closeModal(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('modal').hidden && state.msgIndex === null) closeModal(); });

  function chooseMessage(i) {
    state.msgIndex = i; sfx.reveal();
    $('revealTag').textContent = state.door.title + ' · Message ' + (i + 1);
    $('msgText').textContent = state.door.messages[i];
    $('chooser').hidden = true; $('reveal').hidden = false;
    $('modal').querySelector('.modal-panel').scrollTop = 0;
  }

  $('afterMsgBtn').addEventListener('click', function () {
    sfx.chime(); closeModal(); show('final');
  });

  /* NO: intentionally has no handler — it does nothing. */

  /* ---------- YES → email ---------- */
  $('yesBtn').addEventListener('click', function () {
    if (state.sending || state.sent) return;      // prevents duplicate submissions
    if (!state.name || !state.door || state.msgIndex === null) return;
    if (!state.key) state.key = uuid();            // same key on retries => server never double-sends
    state.sending = true;
    var btn = $('yesBtn'), st = $('sendStatus');
    btn.disabled = true; btn.textContent = 'Sending… 💌'; st.textContent = '';
    sfx.tap();

    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 20000);

    fetch('/api/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: state.name, doorId: state.door.id, messageNumber: state.msgIndex + 1, key: state.key }),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.ok) throw new Error(j.error || 'failed'); });
    }).then(function () {
      state.sent = true; btn.textContent = 'Sent 💖'; successAnim();
    }).catch(function () {
      state.sending = false; btn.disabled = false; btn.textContent = 'Try again ❤️';
      st.textContent = 'Oops, Minnie’s little postman got lost 🙈 Please tap again to retry.';
      sfx.error();
    }).then(function () { clearTimeout(timer); state.sending = false; });
  });

  function successAnim() {
    sfx.success();
    $('success').querySelector('h2').textContent = 'Thank you, ' + state.name + '! 💖';
    $('success').hidden = false;
    var em = ['❤️', '🎀', '⭐', '❄️', '🎄', '💖', '🎁'];
    for (var i = 0; i < 44; i++) {
      (function (i) {
        setTimeout(function () {
          var s = document.createElement('span');
          s.className = 'confetti'; s.textContent = em[i % em.length];
          s.style.left = Math.random() * 100 + '%';
          s.style.animationDuration = 2.6 + Math.random() * 2.4 + 's';
          s.style.fontSize = 18 + Math.random() * 20 + 'px';
          document.body.appendChild(s); setTimeout(function () { s.remove(); }, 5200);
        }, i * 70);
      })(i);
    }
  }
})();
