/* Interactions: header state, scroll progress, reveal, active nav,
   card spotlight, tool ticker, hero particle mesh, portrait parallax.
   All numeric parameters come from design.json -> motion. */
(function (global) {
  'use strict';

  var cleanups = [];
  var reduceMotion = null;
  var startMesh = null;
  var stopMesh = null;

  function cfg(tokens, path, fallback) {
    var node = tokens;
    var parts = path.split('.');
    for (var i = 0; i < parts.length; i++) {
      if (node == null) return fallback;
      node = node[parts[i]];
    }
    return node == null ? fallback : node;
  }

  function add(target, type, handler, options) {
    if (!target) return;
    target.addEventListener(type, handler, options);
    cleanups.push(function () { target.removeEventListener(type, handler, options); });
  }

  function destroy() {
    cleanups.forEach(function (fn) { fn(); });
    cleanups = [];
    startMesh = null;
    stopMesh = null;
  }

  function init(tokens) {
    destroy();

    var s = tokens || {};
    var raf = window.requestAnimationFrame || function (fn) { return setTimeout(fn, 16); };
    var caf = window.cancelAnimationFrame || function (id) { return clearTimeout(id); };
    var reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    reduceMotion = reduceMotionQuery;

    /* ---------- header + scroll progress ---------- */
    var header = document.getElementById('site-header');
    var progressBar = document.getElementById('progress-bar');
    var scrolledAfter = cfg(s, 'motion.header.scrolledAfterPx', 12);
    var scrollQueued = false;

    function onScrollFrame() {
      scrollQueued = false;
      var y = window.pageYOffset || document.documentElement.scrollTop;
      if (header) header.classList.toggle('is-scrolled', y > scrolledAfter);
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

    add(window, 'scroll', requestScroll, { passive: true });
    add(window, 'resize', requestScroll, { passive: true });

    /* ---------- portrait parallax ---------- */
    var portrait = document.querySelector('.portrait');
    var parallaxMax = cfg(s, 'motion.parallax.maxShiftPx', 28);
    var parallaxFactor = cfg(s, 'motion.parallax.factor', 0.055);
    var parallaxMinViewport = cfg(s, 'motion.parallax.minViewportPx', 860);

    function parallax(y) {
      if (!portrait) return;
      if (reduceMotion.matches || window.innerWidth < parallaxMinViewport) {
        portrait.style.transform = '';
        return;
      }
      var shift = Math.min(parallaxMax, y * parallaxFactor);
      portrait.style.transform = 'translate3d(0,' + shift.toFixed(1) + 'px,0)';
    }

    /* ---------- reveal on scroll ---------- */
    var revealItems = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
    function revealAll() {
      revealItems.forEach(function (el) { el.classList.add('is-in'); });
    }
    function revealVisible() {
      revealItems.forEach(function (el) {
        if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('is-in');
      });
    }
    if (!('IntersectionObserver' in window) || reduceMotion.matches) {
      revealAll();
    } else {
      if (window.pageYOffset > 0) revealVisible();
      var revealIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            revealIO.unobserve(entry.target);
          }
        });
      }, {
        threshold: cfg(s, 'motion.reveal.threshold', 0.12),
        rootMargin: cfg(s, 'motion.reveal.rootMargin', '0px 0px -6% 0px')
      });
      revealItems.forEach(function (el) { revealIO.observe(el); });
      cleanups.push(function () { revealIO.disconnect(); });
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
          tone = sectionBlocks[i].getAttribute('data-tone') === 'rose' ? 'rose' : 'green';
          break;
        }
      }
      if (header.getAttribute('data-tone') !== tone) header.setAttribute('data-tone', tone);
    }

    /* ---------- card spotlight ---------- */
    if (cfg(s, 'motion.spotlight.enabled', true)) {
      document.querySelectorAll('.card').forEach(function (card) {
        add(card, 'pointermove', function (event) {
          if (reduceMotion.matches) return;
          var rect = card.getBoundingClientRect();
          card.style.setProperty('--mx', ((event.clientX - rect.left) / rect.width * 100).toFixed(1) + '%');
          card.style.setProperty('--my', ((event.clientY - rect.top) / rect.height * 100).toFixed(1) + '%');
        }, { passive: true });
      });
    }

    /* ---------- tool ticker ---------- */
    var tickerTrack = document.getElementById('ticker');
    var tickerGroup = tickerTrack && tickerTrack.querySelector('.ticker-group');
    if (tickerTrack && tickerGroup) {
      var minGroups = cfg(s, 'motion.ticker.minGroups', 2);
      var maxGroups = cfg(s, 'motion.ticker.maxGroups', 8);
      var viewport = document.documentElement.clientWidth || 1024;
      var groups = 1;
      while (groups < minGroups || tickerTrack.scrollWidth < viewport * 2) {
        var clone = tickerGroup.cloneNode(true);
        clone.setAttribute('aria-hidden', 'true');
        tickerTrack.appendChild(clone);
        groups += 1;
        if (groups > maxGroups) break;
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

      var mesh = cfg(s, 'motion.heroMesh', {});
      /* Цвета частиц: необязательные токены colors.* (RGB "r, g, b"); иначе — палитра по умолчанию. */
      var meshColors = cfg(mesh, 'colors', {});
      var colorLink = cfg(meshColors, 'link', '233,201,209');
      var colorPointer = cfg(meshColors, 'pointerLink', '127,240,176');
      var colorAccent = cfg(meshColors, 'accentNode', '196,98,122');
      var colorNode = cfg(meshColors, 'node', '226,241,233');
      var hero = canvas.parentNode;
      var nodes = [];
      var width = 0;
      var height = 0;
      var dpr = Math.min(window.devicePixelRatio || 1, cfg(mesh, 'maxDevicePixelRatio', 2));
      var running = false;
      var frameId = null;
      var lastTime = 0;
      var pointer = { x: -9999, y: -9999, active: false };

      function build() {
        var count = Math.round(Math.min(
          cfg(mesh, 'nodeCount.max', 76),
          Math.max(cfg(mesh, 'nodeCount.min', 22), width / cfg(mesh, 'nodeCount.pxPerNode', 16))
        ));
        nodes = [];
        for (var i = 0; i < count; i++) {
          var spread = cfg(mesh, 'velocitySpread', 0.24);
          nodes.push({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * spread,
            vy: (Math.random() - 0.5) * spread,
            r: Math.random() * (cfg(mesh, 'nodeRadius.max', 2) - cfg(mesh, 'nodeRadius.min', 0.7)) +
              cfg(mesh, 'nodeRadius.min', 0.7),
            a: Math.random() * (cfg(mesh, 'nodeAlpha.max', 0.64) - cfg(mesh, 'nodeAlpha.min', 0.22)) +
              cfg(mesh, 'nodeAlpha.min', 0.22),
            accent: Math.random() < cfg(mesh, 'accentRatio', 0.16)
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

      function draw() {
        ctx.clearRect(0, 0, width, height);
        var linkDist = Math.min(
          cfg(mesh, 'linkDistance.maxPx', 170),
          Math.max(cfg(mesh, 'linkDistance.minPx', 110), width / cfg(mesh, 'linkDistance.viewportDivisor', 8))
        );
        var link2 = linkDist * linkDist;
        var linkAlpha = cfg(mesh, 'linkAlpha', 0.15);
        var linkWidth = cfg(mesh, 'linkWidth', 0.7);

        for (var i = 0; i < nodes.length; i++) {
          var a = nodes[i];
          for (var j = i + 1; j < nodes.length; j++) {
            var b = nodes[j];
            var dx = b.x - a.x;
            var dy = b.y - a.y;
            var d2 = dx * dx + dy * dy;
            if (d2 < link2) {
              var t = 1 - Math.sqrt(d2) / linkDist;
              ctx.strokeStyle = 'rgba(' + colorLink + ',' + (t * linkAlpha).toFixed(3) + ')';
              ctx.lineWidth = linkWidth;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            }
          }
        }

        if (pointer.active) {
          var pointerRadius = cfg(mesh, 'pointerLink.radiusPx', 150);
          var pointerAlpha = cfg(mesh, 'pointerLink.alpha', 0.28);
          for (var k = 0; k < nodes.length; k++) {
            var n = nodes[k];
            var pdx = n.x - pointer.x;
            var pdy = n.y - pointer.y;
            var pd = Math.sqrt(pdx * pdx + pdy * pdy);
            if (pd < pointerRadius && pd > 0.5) {
              var falloff = 1 - pd / pointerRadius;
              ctx.strokeStyle = 'rgba(' + colorPointer + ',' + (falloff * pointerAlpha).toFixed(3) + ')';
              ctx.lineWidth = cfg(mesh, 'pointerLink.width', 0.8);
              ctx.beginPath();
              ctx.moveTo(n.x, n.y);
              ctx.lineTo(pointer.x, pointer.y);
              ctx.stroke();
            }
          }
        }

        var accentBonus = cfg(mesh, 'accentAlphaBonus', 0.25);
        for (var m = 0; m < nodes.length; m++) {
          var node = nodes[m];
          ctx.beginPath();
          ctx.arc(node.x, node.y, node.r, 0, Math.PI * 2);
          ctx.fillStyle = node.accent
            ? 'rgba(' + colorAccent + ',' + (node.a + accentBonus).toFixed(2) + ')'
            : 'rgba(' + colorNode + ',' + node.a.toFixed(2) + ')';
          ctx.fill();
        }
      }

      function step(time) {
        if (!running) return;
        var dt = lastTime ? Math.min(time - lastTime, cfg(mesh, 'frameStep.maxMs', 48))
          : cfg(mesh, 'frameStep.defaultMs', 16);
        lastTime = time;
        var f = dt / cfg(mesh, 'frameStep.defaultMs', 16);
        var force = cfg(mesh, 'pointerForce.strength', 0.006);
        var forceRadius = cfg(mesh, 'pointerForce.radiusPx', 190);
        var damping = cfg(mesh, 'damping', 0.995);
        var wrap = cfg(mesh, 'wrapMarginPx', 20);

        for (var i = 0; i < nodes.length; i++) {
          var n = nodes[i];
          if (pointer.active && !reduceMotion.matches) {
            var dx = pointer.x - n.x;
            var dy = pointer.y - n.y;
            var d = Math.sqrt(dx * dx + dy * dy);
            if (d < forceRadius && d > 1) {
              n.vx += (dx / d) * force * f;
              n.vy += (dy / d) * force * f;
            }
          }
          n.vx *= damping;
          n.vy *= damping;
          n.x += n.vx * f;
          n.y += n.vy * f;
          if (n.x < -wrap) n.x = width + wrap;
          if (n.x > width + wrap) n.x = -wrap;
          if (n.y < -wrap) n.y = height + wrap;
          if (n.y > height + wrap) n.y = -wrap;
        }

        draw();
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
          caf(frameId);
          frameId = null;
        }
      }

      add(hero, 'pointermove', function (event) {
        var rect = hero.getBoundingClientRect();
        pointer.x = event.clientX - rect.left;
        pointer.y = event.clientY - rect.top;
        pointer.active = true;
      }, { passive: true });
      add(hero, 'pointerleave', function () {
        pointer.active = false;
      });

      var heroObserver = null;
      if ('IntersectionObserver' in window) {
        heroObserver = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) start(); else stop();
          });
        }, { threshold: 0 });
        heroObserver.observe(hero);
      } else {
        start();
      }

      function onVisibility() {
        if (document.hidden) stop(); else start();
      }
      function onMotionChange() {
        if (reduceMotion.matches) { stop(); draw(); } else { start(); }
      }
      function onResize() {
        dpr = Math.min(window.devicePixelRatio || 1, cfg(mesh, 'maxDevicePixelRatio', 2));
        resize();
      }

      add(document, 'visibilitychange', onVisibility);
      if (reduceMotionQuery.addEventListener) add(reduceMotionQuery, 'change', onMotionChange);
      add(window, 'resize', onResize, { passive: true });

      startMesh = start;
      stopMesh = stop;

      cleanups.push(function () {
        stop();
        if (heroObserver) heroObserver.disconnect();
      });

      resize();
      if (reduceMotion.matches) draw(); else start();
    })();

    requestScroll();
    updateHeaderTone();
    updateActive();
  }

  global.SiteUI = { init: init, destroy: destroy };
})(window);
