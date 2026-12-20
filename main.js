/* Kasper Jelaiskis — Signal edition
   Smooth scroll (Lenis), text scramble, line draws, live Riga clock,
   cursor-follow images, marquee, theme toggle, mobile menu, protected pages. */

(function () {
  'use strict';

  var doc = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------------- Smooth scroll ---------------- */
  var lenis = null;
  if (window.Lenis && !reduceMotion) {
    lenis = new window.Lenis({
      lerp: 0.12,
      wheelMultiplier: 1.2,
      easing: function (t) { return (--t) * t * t + 1; }
    });
    (function raf(time) { lenis.raf(time); requestAnimationFrame(raf); })(0);
  }

  function scrollToTarget(target) {
    if (lenis) lenis.scrollTo(target, { offset: -60, duration: 1.6 });
    else {
      var el = typeof target === 'string' ? document.querySelector(target) : target;
      if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 60, behavior: reduceMotion ? 'auto' : 'smooth' });
      else if (target === 0) window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href*="#"]');
    if (!a) return;
    var url = new URL(a.href, location.href);
    if (url.pathname !== location.pathname || !url.hash) return;
    var target = url.hash === '#top' ? 0 : document.querySelector(url.hash);
    if (target === null) return;
    e.preventDefault();
    closeMenu();
    scrollToTarget(target);
  });

  /* ---------------- Text scramble ---------------- */
  var CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!#$%&*+-=<>/?_';
  function rand() { return CHARS.charAt(Math.floor(Math.random() * CHARS.length)); }

  function scramble(el, opts) {
    if (!el) return;
    opts = opts || {};
    var original = el.getAttribute('data-text');
    if (original === null) { original = el.textContent; el.setAttribute('data-text', original); }
    var finalText = opts.to != null ? opts.to : original;
    if (reduceMotion) { el.textContent = finalText; return; }
    var duration = opts.duration || 420;
    var start = performance.now();
    var len = finalText.length;
    if (el._scr) cancelAnimationFrame(el._scr);
    if (!opts.keepWidth) el.style.whiteSpace = el.style.whiteSpace || '';
    (function frame(now) {
      var p = Math.min(1, (now - start) / duration);
      var revealed = Math.floor(p * len);
      var out = '';
      for (var i = 0; i < len; i++) {
        var c = finalText.charAt(i);
        if (i < revealed || c === ' ' || c === '\n') out += c;
        else if (opts.reveal && i > revealed + 6) out += '';
        else out += rand();
      }
      el.textContent = out;
      if (p < 1) el._scr = requestAnimationFrame(frame);
      else { el.textContent = finalText; el._scr = null; }
    })(start);
  }
  window.__scramble = scramble;

  /* ---------------- In-view: lines + scramble reveal ---------------- */
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var el = entry.target;
      el.classList.add('in-view');
      if (el.hasAttribute('data-scramble')) scramble(el, { reveal: true, duration: 500 + Math.random() * 300 });
      io.unobserve(el);
    });
  }, { rootMargin: '0px 0px -8% 0px' });

  function observeAll(root) {
    (root || document).querySelectorAll('.rule, .line-top, .line-bottom, [data-scramble], .case-page section h2').forEach(function (el) {
      if (el.hasAttribute('data-scramble') && !reduceMotion) {
        el.setAttribute('data-text', el.textContent);
        el.style.visibility = 'hidden';
        var orig = el;
        // Become visible only when the reveal starts
        var show = new IntersectionObserver(function (en) {
          if (en[0].isIntersecting) { orig.style.visibility = ''; show.disconnect(); }
        }, { rootMargin: '0px 0px -8% 0px' });
        show.observe(el);
      }
      io.observe(el);
    });
  }

  /* Hover rescramble on nav + anything marked */
  function bindHoverScramble(scope) {
    if (!finePointer) return;
    (scope || document).querySelectorAll('[data-hover-scramble]').forEach(function (host) {
      host.addEventListener('mouseenter', function () {
        host.querySelectorAll('[data-scramble-target]').forEach(function (t) { scramble(t, { duration: 380 }); });
      });
    });
  }

  /* ---------------- Live clock (Riga) ---------------- */
  function initClock() {
    var timeEls = document.querySelectorAll('[data-clock]');
    var zoneEls = document.querySelectorAll('[data-zone]');
    var offEls = document.querySelectorAll('[data-offset]');
    if (!timeEls.length) return;
    var tz = 'Europe/Riga';
    var fmt = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false });
    var zone = 'EET', offset = 'UTC/GMT +2';
    try {
      var z = new Intl.DateTimeFormat('en-GB', { timeZone: tz, timeZoneName: 'short' }).formatToParts(new Date()).find(function (p) { return p.type === 'timeZoneName'; });
      if (z && /^[A-Z]{3,4}$/.test(z.value)) zone = z.value;
      var o = new Intl.DateTimeFormat('en-GB', { timeZone: tz, timeZoneName: 'shortOffset' }).formatToParts(new Date()).find(function (p) { return p.type === 'timeZoneName'; });
      if (o) { var m = o.value.match(/([+-]\d+)/); if (m) offset = 'UTC/GMT ' + m[1].replace('+', '+'); if (zone === 'EET' && m && m[1] === '+3') zone = 'EEST'; }
    } catch (e) {}
    zoneEls.forEach(function (el) { el.textContent = zone; });
    offEls.forEach(function (el) { el.textContent = offset.replace(/([+-])/, ' $1'); });
    var colon = true;
    function tick() {
      var parts = fmt.format(new Date()).split(':');
      var s = parts[0] + (colon ? ':' : ' ') + parts[1];
      timeEls.forEach(function (el) { el.textContent = s; });
      colon = !colon;
    }
    tick();
    setInterval(tick, 1000);
  }

  /* ---------------- Rotating headline phrase ---------------- */
  function initCycle() {
    var el = document.querySelector('[data-cycle]');
    var counter = document.querySelector('[data-cycle-count]');
    if (!el) return;
    var phrases = JSON.parse(el.getAttribute('data-cycle'));
    var i = 0;
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    if (counter) counter.textContent = '( ' + pad(1) + ' / ' + pad(phrases.length) + ' )';
    if (reduceMotion) return;
    setInterval(function () {
      i = (i + 1) % phrases.length;
      scramble(el, { to: phrases[i], duration: 700 });
      el.setAttribute('data-text', phrases[i]);
      if (counter) scramble(counter, { to: '( ' + pad(i + 1) + ' / ' + pad(phrases.length) + ' )', duration: 400 });
    }, 3600);
  }

  /* ---------------- Cursor-follow media on work rows ---------------- */
  function initWorkCursor() {
    var rows = document.querySelectorAll('.work-row');
    if (!rows.length || !finePointer) return;

    var media = document.createElement('div');
    media.className = 'cursor-media';
    media.setAttribute('aria-hidden', 'true');
    var img = document.createElement('img');
    img.alt = '';
    media.appendChild(img);
    document.body.appendChild(media);

    var label = document.createElement('div');
    label.className = 'cursor-label mono';
    label.textContent = '[ view ]';
    document.body.appendChild(label);

    // preload
    rows.forEach(function (r) { var s = r.getAttribute('data-image'); if (s) { var p = new Image(); p.src = s; } });

    var mx = -1000, my = -1000, x = mx, y = my, active = null;
    var w = 0, h = 0;

    document.addEventListener('mousemove', function (e) { mx = e.clientX; my = e.clientY; }, { passive: true });

    function loop() {
      x += (mx - x) * 0.14;
      y += (my - y) * 0.14;
      if (!w) { w = media.offsetWidth; h = media.offsetHeight; }
      media.style.transform = 'translate3d(' + (x - w / 2) + 'px,' + (y - h / 2) + 'px,0)';
      label.style.transform = 'translate3d(' + (mx + 14) + 'px,' + (my + 14) + 'px,0)';

      // Keep state correct while smooth-scrolling under a static cursor
      var hit = document.elementFromPoint(mx, my);
      var row = hit && hit.closest ? hit.closest('.work-row') : null;
      if (row !== active) setActive(row);
      requestAnimationFrame(loop);
    }

    function setActive(row) {
      if (active) active.classList.remove('is-hover');
      active = row;
      if (row) {
        row.classList.add('is-hover');
        var src = row.getAttribute('data-image');
        if (img.getAttribute('src') !== src) img.src = src;
        if (!media.classList.contains('is-visible')) { x = mx; y = my; }
        media.classList.add('is-visible');
        label.classList.add('is-visible');
        label.textContent = row.hasAttribute('data-locked') ? '[ locked ]' : '[ view ]';
        row.querySelectorAll('[data-scramble-target]').forEach(function (t) { scramble(t, { duration: 380 }); });
      } else {
        media.classList.remove('is-visible');
        label.classList.remove('is-visible');
      }
    }

    window.addEventListener('resize', function () { w = 0; });
    loop();
  }

  /* ---------------- Marquee ---------------- */
  function initMarquee() {
    document.querySelectorAll('[data-marquee]').forEach(function (m) {
      var list = m.querySelector('.marquee-list');
      if (!list) return;
      var clone = list.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      m.appendChild(clone);
      function speed() {
        var vw = window.innerWidth;
        var pps = vw <= 480 ? 80 : vw <= 768 ? 120 : vw <= 1024 ? 200 : 220;
        var d = list.offsetWidth / pps;
        [list, clone].forEach(function (l) { l.style.animationDuration = d + 's'; });
      }
      speed();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(speed);
      window.addEventListener('resize', speed);
      new IntersectionObserver(function (en) {
        m.classList.toggle('is-running', en[0].isIntersecting);
      }).observe(m);
    });
  }

  /* ---------------- Crosshair under the cursor ----------------
     Full-screen hairlines crossing at the pointer plus a thin "+".
     Holding the mouse button stretches the plus arms until release.
     The native pointer stays visible on top. */
  function initCrosshair() {
    if (!finePointer) return;
    var wrap = document.createElement('div');
    wrap.className = 'crosshair';
    wrap.setAttribute('aria-hidden', 'true');
    wrap.innerHTML =
      '<span class="ch-line ch-v"></span><span class="ch-line ch-h"></span>' +
      '<span class="ch-plus"><svg viewBox="0 0 100 100" fill="none">' +
      '<path class="ch-pv" d="M50 20 V80"/><path class="ch-ph" d="M20 50 H80"/></svg></span>';
    document.body.appendChild(wrap);
    var v = wrap.querySelector('.ch-v'), h = wrap.querySelector('.ch-h'), plus = wrap.querySelector('.ch-plus');
    var pv = wrap.querySelector('.ch-pv'), ph = wrap.querySelector('.ch-ph');

    var x = 0, y = 0, queued = false;
    function place() {
      queued = false;
      v.style.transform = 'translate3d(' + x + 'px,0,0)';
      h.style.transform = 'translate3d(0,' + y + 'px,0)';
      plus.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) translate(-50%,-50%)';
    }
    document.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      x = e.clientX; y = e.clientY;
      // the grab cursor takes over on draggable image strips
      var overStrip = e.target.closest && e.target.closest('.horizontal-scroll-container');
      wrap.classList.toggle('is-on', !overStrip && !document.querySelector('.horizontal-scroll-container.is-dragging'));
      if (!queued) { queued = true; requestAnimationFrame(place); }
    }, { passive: true });
    document.documentElement.addEventListener('mouseleave', function () { wrap.classList.remove('is-on'); release(); });

    // plus arms: rest at 30 units from centre; press jumps out, holding keeps stretching
    var REST = 30, JUMP = 70, MAX = 100, STEP = 0.4, arm = REST, timer = null;
    function draw() {
      pv.setAttribute('d', 'M50 ' + (50 - arm) + ' V' + (50 + arm));
      ph.setAttribute('d', 'M' + (50 - arm) + ' 50 H' + (50 + arm));
    }
    function release() { clearInterval(timer); timer = null; arm = REST; draw(); }
    document.addEventListener('mousedown', function () {
      arm = REST + JUMP; draw();
      clearInterval(timer);
      if (!reduceMotion) timer = setInterval(function () { if (arm < REST + JUMP + MAX) { arm += STEP; draw(); } }, 16);
    });
    document.addEventListener('mouseup', release);
    window.addEventListener('blur', release);
  }

  /* ---------------- Horizontal image strips (case pages) ----------------
     Sideways wheel/trackpad gestures stay native (kept away from Lenis);
     with a mouse the strip can be grabbed and flung, with momentum. */
  function initHScroll() {
    var strips = document.querySelectorAll('.horizontal-scroll-container');
    Array.prototype.forEach.call(strips, function (el) {
      el.addEventListener('wheel', function (e) {
        if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) e.stopPropagation();
      }, { passive: true });

      Array.prototype.forEach.call(el.querySelectorAll('img'), function (img) {
        img.setAttribute('draggable', 'false');
      });

      var down = false, moved = false, startX = 0, startScroll = 0;
      var lastX = 0, lastT = 0, vel = 0, raf = null;

      function stopGlide() { if (raf) cancelAnimationFrame(raf); raf = null; }
      function glide() {
        var last = performance.now();
        (function step(now) {
          var dt = Math.min(now - last, 32); last = now;
          el.scrollLeft -= vel * dt;
          vel *= Math.pow(0.94, dt / 16);
          var max = el.scrollWidth - el.clientWidth;
          if (Math.abs(vel) > 0.02 && el.scrollLeft > 0 && el.scrollLeft < max) raf = requestAnimationFrame(step);
          else raf = null;
        })(last);
      }

      el.addEventListener('pointerdown', function (e) {
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        stopGlide();
        down = true; moved = false;
        startX = lastX = e.clientX; lastT = performance.now();
        startScroll = el.scrollLeft; vel = 0;
      });
      window.addEventListener('pointermove', function (e) {
        if (!down) return;
        var dx = e.clientX - startX;
        if (!moved && Math.abs(dx) > 3) { moved = true; el.classList.add('is-dragging'); }
        if (!moved) return;
        el.scrollLeft = startScroll - dx;
        var now = performance.now(), dt = now - lastT;
        if (dt > 0) vel = 0.8 * ((e.clientX - lastX) / dt) + 0.2 * vel;
        lastX = e.clientX; lastT = now;
      });
      function end() {
        if (!down) return;
        down = false;
        el.classList.remove('is-dragging');
        if (moved && !reduceMotion && performance.now() - lastT < 80) glide();
      }
      window.addEventListener('pointerup', end);
      window.addEventListener('blur', end);
      el.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    });
  }

  /* ---------------- Theme toggle ---------------- */
  function initTheme() {
    var btns = document.querySelectorAll('[data-theme-toggle]');
    function sync() {
      var dark = doc.getAttribute('data-theme') === 'dark';
      var text = dark ? 'Dark' : 'Light';
      btns.forEach(function (b) {
        b.setAttribute('aria-checked', dark ? 'true' : 'false');
        b.setAttribute('aria-label', 'Dark mode');
        var l = b.querySelector('[data-scramble-target]') || b.querySelector('span:not(.ts-track):not(.ts-knob):not(.dot)');
        if (!l || l.getAttribute('data-text') === text) return;
        var first = !l.hasAttribute('data-text');
        l.setAttribute('data-text', text);
        if (first) l.textContent = text;
        else scramble(l, { to: text, duration: 380 });
      });
    }
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var next = doc.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        doc.setAttribute('data-theme', next);
        try { sessionStorage.setItem('theme', next); } catch (e) {}
        sync();
      });
    });
    // Follow the OS setting until the visitor picks one themselves
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var onOS = function (e) {
      var saved = null; try { saved = sessionStorage.getItem('theme'); } catch (err) {}
      if (saved) return;
      doc.setAttribute('data-theme', e.matches ? 'dark' : 'light'); sync();
    };
    if (mq.addEventListener) mq.addEventListener('change', onOS);
    sync();
  }

  /* ---------------- Mobile menu ---------------- */
  var menu, menuBtn;
  function closeMenu() {
    if (!menu || !menu.classList.contains('is-open')) return;
    menu.classList.remove('is-open');
    menuBtn.textContent = '[menu]';
    menuBtn.setAttribute('aria-expanded', 'false');
    if (lenis) lenis.start();
  }
  function initMenu() {
    menu = document.querySelector('.menu');
    menuBtn = document.querySelector('[data-menu-toggle]');
    if (!menu || !menuBtn) return;
    menuBtn.addEventListener('click', function () {
      var open = !menu.classList.contains('is-open');
      if (!open) return closeMenu();
      menu.classList.add('is-open');
      menuBtn.textContent = '[close]';
      menuBtn.setAttribute('aria-expanded', 'true');
      if (lenis) lenis.stop();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });
  }

  /* ---------------- Active nav cell on scroll (index) ---------------- */
  function initActiveNav() {
    var cells = document.querySelectorAll('.nav-cell[data-section]');
    if (!cells.length) return;
    var map = {};
    cells.forEach(function (c) { map[c.getAttribute('data-section')] = c; });
    var sections = Object.keys(map).map(function (id) { return document.getElementById(id); }).filter(Boolean);
    function update() {
      var y = window.scrollY + window.innerHeight * 0.35;
      var current = sections[0];
      sections.forEach(function (s) { if (s.offsetTop <= y) current = s; });
      if ((window.innerHeight + window.scrollY) >= document.body.scrollHeight - 4) current = sections[sections.length - 1];
      cells.forEach(function (c) { c.classList.toggle('is-active', c.getAttribute('data-section') === current.id); });
    }
    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  /* ---------------- Split case-study titles into words ---------------- */
  function splitCaseTitle() {
    var h1 = document.querySelector('#project-hero h1');
    if (!h1) return;
    var words = h1.textContent.trim().split(/\s+/);
    h1.setAttribute('aria-label', h1.textContent.trim());
    h1.innerHTML = words.map(function (w, i) {
      return '<span class="w" aria-hidden="true"><span style="transition-delay:' + (i * 0.06) + 's">' + w + '</span></span>';
    }).join(' ');
  }

  /* ---------------- Protected pages ---------------- */
  function initProtected() {
    var protectedPages = ['printify1.html', 'printify2.html'];
    var PASSWORD = '1619';
    var COOKIE = 'printify_auth';

    function getCookie(n) {
      return document.cookie.split(';').map(function (c) { return c.trim(); })
        .filter(function (c) { return c.indexOf(n + '=') === 0; })
        .map(function (c) { return c.slice(n.length + 1); })[0] || '';
    }
    function setCookie(n, v, d) {
      var dt = new Date(); dt.setTime(dt.getTime() + d * 864e5);
      document.cookie = n + '=' + v + ';expires=' + dt.toUTCString() + ';path=/';
    }

    var links = Array.prototype.filter.call(document.querySelectorAll('a[href]'), function (a) {
      return protectedPages.indexOf(a.getAttribute('href')) !== -1;
    });
    if (!links.length) return;

    document.body.insertAdjacentHTML('beforeend',
      '<div class="modal" id="pw-modal" role="dialog" aria-modal="true" aria-labelledby="pw-title">' +
        '<button class="modal-close mono" type="button">[close]</button>' +
        '<div class="modal-inner">' +
          '<div class="mono">( Protected case study )</div>' +
          '<h2 class="serif" id="pw-title">Enter the password to continue.</h2>' +
          '<form><input type="password" placeholder="Password" autocomplete="current-password" aria-label="Password">' +
          '<button type="submit">Submit →</button></form>' +
          '<p class="hint mono">Hint: the last 4 digits of my phone number.</p>' +
          '<p class="error mono" aria-live="polite"></p>' +
        '</div>' +
      '</div>');

    var modal = document.getElementById('pw-modal');
    var form = modal.querySelector('form');
    var input = modal.querySelector('input');
    var err = modal.querySelector('.error');
    var requested = '';

    function open() { modal.classList.add('is-open'); if (lenis) lenis.stop(); setTimeout(function () { input.focus(); }, 500); }
    function close() { modal.classList.remove('is-open'); form.reset(); err.textContent = ''; if (lenis) lenis.start(); }

    links.forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        requested = a.getAttribute('href');
        if (getCookie(COOKIE) === 'true') location.href = requested;
        else open();
      });
    });
    modal.querySelector('.modal-close').addEventListener('click', close);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal.classList.contains('is-open')) close(); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (input.value === PASSWORD) { setCookie(COOKIE, 'true', 10); location.href = requested; }
      else { err.textContent = ''; scramble(err, { to: 'Incorrect password. Please try again.', duration: 500 }); }
    });
  }

  /* ---------------- Boot ---------------- */
  function boot() {
    splitCaseTitle();
    observeAll();
    bindHoverScramble();
    initClock();
    initCycle();
    initWorkCursor();
    initMarquee();
    initCrosshair();
    initHScroll();
    initTheme();
    initMenu();
    initActiveNav();
    initProtected();

    var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    Promise.race([ready, new Promise(function (r) { setTimeout(r, 1200); })]).then(function () {
      requestAnimationFrame(function () { doc.classList.add('is-loaded'); });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
