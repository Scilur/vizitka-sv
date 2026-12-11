/* Interactions: header state, scroll progress, reveal, active nav,
   card spotlight, tool ticker, hero particle mesh, portrait parallax. */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var raf = window.requestAnimationFrame || function (fn) { return setTimeout(fn, 16); };

  /* ---------- header + scroll progress ---------- */
  var header = document.getElementById('site-header');
  var progressBar = document.getElementById('progress-bar');
  var scrollQueued = false;

  function onScrollFrame() {
    scrollQueued = false;
    var y = window.pageYOffset || document.documentElement.scrollTop;
    if (header) header.classList.toggle('is-scrolled', y > 12);
    if (progressBar) {
      var doc = document.documentElement;
      var max = (doc.scrollHeight || 0) - window.innerHeight;
      var ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      progressBar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
    }
    parallax(y);
    updateActive();
    updateHeaderTone();
  }

  function requestScroll() {
    if (!scrollQueued) {
      scrollQueued = true;
      raf(onScrollFrame);
    }
  }

  window.addEventListener('scroll', requestScroll, { passive: true });
  window.addEventListener('resize', requestScroll, { passive: true });

  /* ---------- portrait parallax ---------- */
  var portrait = document.querySelector('.portrait');
  function parallax(y) {
    if (!portrait) return;
    if (reduceMotion.matches || window.innerWidth < 860) {
      portrait.style.transform = '';
      return;
    }
    var shift = Math.min(28, y * 0.055);
    portrait.style.transform = 'translate3d(0,' + shift.toFixed(1) + 'px,0)';
  }

  /* ---------- reveal on scroll ---------- */
  var revealItems = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
  function revealAll() {
    revealItems.forEach(function (el) { el.classList.add('is-in'); });
  }
  if (!('IntersectionObserver' in window) || reduceMotion.matches) {
    revealAll();
  } else {
    var revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          revealIO.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealItems.forEach(function (el) { revealIO.observe(el); });
  }

  /* ---------- active nav link ---------- */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('[data-nav]'));
  var sections = navLinks.map(function (link) {
    return document.getElementById(link.getAttribute('data-nav'));
  }).filter(Boolean);

  function setActive(id) {
    navLinks.forEach(function (link) {
      var isActive = id !== null && link.getAttribute('data-nav') === id;
      link.classList.toggle('is-active', isActive);
      if (isActive) {
        link.setAttribute('aria-current', 'true');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  function updateActive() {
    if (!sections.length) return;
    var offset = (header ? header.offsetHeight : 0) + window.innerHeight * 0.3;
    var current = null;
    sections.forEach(function (section) {
      if (section.getBoundingClientRect().top <= offset) current = section.id;
    });
    setActive(current);
  }

  /* header tint follows the section that sits right under it */
  var sectionBlocks = Array.prototype.slice.call(document.querySelectorAll('section.section'));
  function updateHeaderTone() {
    if (!header) return;
    var line = header.getBoundingClientRect().bottom + 1;
    var tone = 'green';
    for (var i = 0; i < sectionBlocks.length; i++) {
      var rect = sectionBlocks[i].getBoundingClientRect();
      if (rect.top <= line && rect.bottom > line) {
        tone = sectionBlocks[i].classList.contains('section--rose') ? 'rose' : 'green';
        break;
      }
    }
    if (header.getAttribute('data-tone') !== tone) header.setAttribute('data-tone', tone);
  }

  /* ---------- card spotlight ---------- */
  document.querySelectorAll('.card').forEach(function (card) {
    card.addEventListener('pointermove', function (event) {
      if (reduceMotion.matches) return;
      var rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', ((event.clientX - rect.left) / rect.width * 100).toFixed(1) + '%');
      card.style.setProperty('--my', ((event.clientY - rect.top) / rect.height * 100).toFixed(1) + '%');
    });
  });

  /* ---------- tool ticker ---------- */
  var tickerTrack = document.getElementById('ticker');
  var tickerGroup = tickerTrack && tickerTrack.querySelector('.ticker-group');
  if (tickerTrack && tickerGroup) {
    var viewport = document.documentElement.clientWidth || 1024;
    var groups = 1;
    while (groups < 2 || tickerTrack.scrollWidth < viewport * 2) {
      var clone = tickerGroup.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      tickerTrack.appendChild(clone);
      groups += 1;
      if (groups > 8) break;
    }
    if (groups % 2 === 1) {
      var extra = tickerGroup.cloneNode(true);
      extra.setAttribute('aria-hidden', 'true');
      tickerTrack.appendChild(extra);
    }
  }

  /* ---------- hero particle mesh ---------- */
  (function heroMesh() {
    var canvas = document.getElementById('hero-net');
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var hero = canvas.parentNode;
    var nodes = [];
    var width = 0;
    var height = 0;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var running = false;
    var frameId = null;
    var lastTime = 0;
    var pointer = { x: -9999, y: -9999, active: false };

    function build() {
      var count = Math.round(Math.min(76, Math.max(22, width / 16)));
      nodes = [];
      for (var i = 0; i < count; i++) {
        nodes.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.24,
          vy: (Math.random() - 0.5) * 0.24,
          r: Math.random() * 1.3 + 0.7,
          a: Math.random() * 0.42 + 0.22,
          accent: Math.random() < 0.16
        });
      }
    }

    function resize() {
      var rect = hero.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      if (!width || !height) return;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
      if (reduceMotion.matches) draw(0);
    }

    function draw(dt) {
      ctx.clearRect(0, 0, width, height);
      var linkDist = Math.min(170, Math.max(110, width / 8));
      var link2 = linkDist * linkDist;

      for (var i = 0; i < nodes.length; i++) {
        var a = nodes[i];
        for (var j = i + 1; j < nodes.length; j++) {
          var b = nodes[j];
          var dx = b.x - a.x;
          var dy = b.y - a.y;
          var d2 = dx * dx + dy * dy;
          if (d2 < link2) {
            var t = 1 - Math.sqrt(d2) / linkDist;
            ctx.strokeStyle = 'rgba(233,201,209,' + (t * 0.15).toFixed(3) + ')';
            ctx.lineWidth = 0.7;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      if (pointer.active) {
        for (var k = 0; k < nodes.length; k++) {
          var n = nodes[k];
          var pdx = n.x - pointer.x;
          var pdy = n.y - pointer.y;
          var pd = Math.sqrt(pdx * pdx + pdy * pdy);
          if (pd < 150 && pd > 0.5) {
            var falloff = 1 - pd / 150;
            ctx.strokeStyle = 'rgba(127,240,176,' + (falloff * 0.28).toFixed(3) + ')';
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
          }
        }
      }

      for (var m = 0; m < nodes.length; m++) {
        var node = nodes[m];
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.r, 0, Math.PI * 2);
        ctx.fillStyle = node.accent
          ? 'rgba(196,98,122,' + (node.a + 0.25).toFixed(2) + ')'
          : 'rgba(226,241,233,' + node.a.toFixed(2) + ')';
        ctx.fill();
      }
    }

    function step(time) {
      if (!running) return;
      var dt = lastTime ? Math.min(time - lastTime, 48) : 16;
      lastTime = time;
      var f = dt / 16;

      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        if (pointer.active && !reduceMotion.matches) {
          var dx = pointer.x - n.x;
          var dy = pointer.y - n.y;
          var d = Math.sqrt(dx * dx + dy * dy);
          if (d < 190 && d > 1) {
            n.vx += (dx / d) * 0.006 * f;
            n.vy += (dy / d) * 0.006 * f;
          }
        }
        n.vx *= 0.995;
        n.vy *= 0.995;
        n.x += n.vx * f;
        n.y += n.vy * f;
        if (n.x < -20) n.x = width + 20;
        if (n.x > width + 20) n.x = -20;
        if (n.y < -20) n.y = height + 20;
        if (n.y > height + 20) n.y = -20;
      }

      draw(dt);
      frameId = raf(step);
    }

    function start() {
      if (running || reduceMotion.matches) return;
      running = true;
      lastTime = 0;
      frameId = raf(step);
    }

    function stop() {
      running = false;
      if (frameId) {
        window.cancelAnimationFrame ? window.cancelAnimationFrame(frameId) : clearTimeout(frameId);
        frameId = null;
      }
    }

    hero.addEventListener('pointermove', function (event) {
      var rect = hero.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
      pointer.active = true;
    });
    hero.addEventListener('pointerleave', function () {
      pointer.active = false;
    });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) start(); else stop();
        });
      }, { threshold: 0 }).observe(hero);
    } else {
      start();
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else start();
    });
    reduceMotion.addEventListener && reduceMotion.addEventListener('change', function () {
      if (reduceMotion.matches) { stop(); draw(0); } else { start(); }
    });

    window.addEventListener('resize', function () {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      resize();
    }, { passive: true });

    resize();
    if (reduceMotion.matches) draw(0); else start();
  })();

  requestScroll();
})();
