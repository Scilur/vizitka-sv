/* Data-driven renderer.
   The page is a template: every string, number, icon and contact link
   comes from content.json. Nothing site-specific lives in this file. */
(function () {
  'use strict';

  var CONTENT_URL = 'content.json';

  var state = {
    content: null,
    lang: 'uk',
    app: document.getElementById('app')
  };

  /* ---------- data helpers ---------- */

  function resolveRef(path) {
    var node = state.content;
    var parts = path.split('.');
    for (var i = 0; i < parts.length; i++) {
      if (node == null) return undefined;
      node = node[parts[i]];
    }
    return node;
  }

  function text(value) {
    if (value == null || value === false) return '';
    if (typeof value === 'string') return value;
    if (typeof value === 'number') return String(value);
    if (Array.isArray(value)) return value.map(text).join('');
    if (typeof value === 'object') {
      if (value.$ref) return text(resolveRef(value.$ref));
      if (value[state.lang] !== undefined) return text(value[state.lang]);
      var fallback = state.content.site.meta.defaultLanguage;
      if (value[fallback] !== undefined) return text(value[fallback]);
    }
    return '';
  }

  function esc(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function num(value, digits) {
    var width = digits || 0;
    var out = String(value);
    while (out.length < width) out = '0' + out;
    return out;
  }

  function setting(path, fallback) {
    var node = state.content.settings;
    var parts = path.split('.');
    for (var i = 0; i < parts.length; i++) {
      if (node == null) return fallback;
      node = node[parts[i]];
    }
    return node == null ? fallback : node;
  }

  function icon(name, className) {
    var def = state.content.assets.icons[name];
    if (!def) return '';
    var attrs = 'viewBox="' + esc(def.viewBox || '0 0 24 24') + '"' +
      ' fill="none" stroke="currentColor"' +
      ' stroke-width="' + esc(def.strokeWidth == null ? 1.6 : def.strokeWidth) + '"' +
      ' stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
    var shapes = (def.shapes || []).map(function (shape) {
      var tag = shape.tag || 'path';
      var collected = '';
      Object.keys(shape).forEach(function (key) {
        if (key === 'tag') return;
        var attr = key.replace(/[A-Z]/g, function (letter) { return '-' + letter.toLowerCase(); });
        collected += ' ' + attr + '="' + esc(shape[key]) + '"';
      });
      return '<' + tag + collected + '/>';
    }).join('');
    return '<svg' + (className ? ' class="' + esc(className) + '"' : '') + ' ' + attrs + '>' + shapes + '</svg>';
  }

  function toolList(tools) {
    return tools.map(function (tool) { return esc(text(tool)); })
      .join(esc(setting('formatting.toolSeparator', ' · ')));
  }

  function channelHref(channel) {
    if (!channel) return '#';
    if (channel.href) return channel.href;
    if (channel.kind === 'email') return 'mailto:' + String(channel.value).trim();
    if (channel.kind === 'phone') return 'tel:' + String(channel.value).replace(/[^+\d]/g, '');
    return String(channel.value);
  }

  function reveal(extra) {
    return ' data-reveal' + (extra ? ' ' + extra : '');
  }

  /* ---------- section renderers ---------- */

  function renderHeader(site) {
    var navItems = site.sections.filter(function (section) { return section.nav; })
      .map(function (section) {
        return '<li><a href="#' + esc(section.id) + '" data-nav="' + esc(section.id) + '">' +
          esc(text(section.nav)) + '</a></li>';
      }).join('');

    var langButtons = site.meta.languages.map(function (language) {
      return '<button type="button" data-lang="' + esc(language.code) + '" aria-pressed="' +
        (language.code === state.lang) + '">' + esc(language.label) + '</button>';
    }).join('');

    return '' +
      '<header class="site-header" id="site-header">' +
        '<div class="container bar">' +
          '<a class="brand" href="' + esc(site.brand.href) + '">' +
            '<span class="brand-mark" aria-hidden="true">' + esc(text(site.brand.mark)) + '</span>' +
            '<span class="brand-name">' + esc(text(site.brand.name)) + '</span>' +
          '</a>' +
          '<nav aria-label="' + esc(text(site.meta.a11y.navLabel)) + '">' +
            '<ul class="nav" id="nav">' + navItems + '</ul>' +
          '</nav>' +
          '<div class="lang" id="lang" role="group" aria-label="' +
            esc(text(site.meta.a11y.languageGroupLabel)) + '" data-active="' + esc(state.lang) + '">' +
            langButtons +
          '</div>' +
        '</div>' +
      '</header>';
  }

  function renderHero(section) {
    var titleId = section.titleId || 'hero-title';
    var rings = '';
    for (var ring = 1; ring <= (section.portrait.rings || 0); ring++) {
      rings += '<span class="ring ring-' + ring + '" aria-hidden="true"></span>';
    }

    var chips = section.portrait.chips.map(function (chip) {
      return '<span class="float-chip chip-' + esc(chip.slot) + '" aria-hidden="true">' +
        (chip.dot ? '<i></i>' : '') + esc(text(chip.label)) + '</span>';
    }).join('');

    var quickStack = section.quickStack.map(function (item) {
      return '<li>' + esc(text(item)) + '</li>';
    }).join('');

    var actions = section.actions.map(function (action) {
      return '<a class="btn ' + esc(action.variant || 'primary') + '" href="' + esc(action.href) + '">' +
        esc(text(action.label)) + '</a>';
    }).join('');

    var tickerItems = section.ticker.items.map(function (item) {
      return '<span>' + esc(text(item)) + '</span>';
    }).join('');

    return '' +
      '<section class="hero" id="' + esc(section.id) + '" aria-labelledby="' + esc(titleId) + '">' +
        '<canvas class="hero-net" id="hero-net" aria-hidden="true"></canvas>' +
        '<span class="hero-glow glow-1" aria-hidden="true"></span>' +
        '<span class="hero-glow glow-2" aria-hidden="true"></span>' +
        '<div class="container hero-grid">' +
          '<div class="hero-copy">' +
            '<p class="hero-status">' + (section.status.live ? '<span class="dot" aria-hidden="true"></span>' : '') +
              '<span>' + esc(text(section.status.label)) + '</span></p>' +
            '<p class="eyebrow">' + esc(text(section.eyebrow)) + '</p>' +
            '<h1 id="' + esc(titleId) + '">' + esc(text(section.title)) + '</h1>' +
            '<p class="lead">' + esc(text(section.lead)) + '</p>' +
            '<ul class="stack-chips" aria-hidden="true">' + quickStack + '</ul>' +
            '<div class="cta">' + actions + '</div>' +
          '</div>' +
          '<div class="hero-art" id="hero-art">' +
            '<div class="portrait">' +
              rings +
              '<figure class="photo" role="img" aria-label="' + esc(text(section.portrait.ariaLabel)) + '">' +
                '<span class="photo-inner">' +
                  icon(section.portrait.placeholderIcon) +
                  '<span class="photo-cap">' + esc(text(section.portrait.caption)) + '</span>' +
                '</span>' +
              '</figure>' +
              chips +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="hero-ticker" aria-hidden="true">' +
          '<div class="ticker-track" id="ticker" style="animation-duration:' +
            esc(section.ticker.durationSeconds) + 's">' +
            '<div class="ticker-group">' + tickerItems + '</div>' +
          '</div>' +
        '</div>' +
      '</section>';
  }

  function renderSectionHead(section, titleId) {
    return '' +
      '<div class="section-head" data-reveal>' +
        '<p class="kicker"><span class="kicker-num">' +
          esc(num(section.kicker.num, setting('formatting.numberPad', 2))) + '</span>' +
          '<span>' + esc(text(section.kicker.label)) + '</span>' +
          '<span class="kicker-line" aria-hidden="true"></span></p>' +
        '<h2 id="' + esc(titleId) + '">' + esc(text(section.title)) + '</h2>' +
      '</div>';
  }

  function renderAbout(section) {
    var titleId = section.id + '-title';
    var paragraphs = section.body.paragraphs.map(function (paragraph) {
      return '<p>' + esc(text(paragraph)) + '</p>';
    }).join('');
    var floralSize = section.floral.imageSize || {};
    var groups = section.aside.groups.map(function (group) {
      return '<li><span class="stack-k">' + esc(text(group.key)) + '</span>' +
        '<span class="stack-v">' + toolList(group.tools) + '</span></li>';
    }).join('');

    return '' +
      '<section id="' + esc(section.id) + '" class="section" data-tone="green" aria-labelledby="' + esc(titleId) + '">' +
        '<div class="container">' +
          renderSectionHead(section, titleId) +
          '<div class="about-grid">' +
            '<div class="about-text" data-reveal>' +
              '<p class="intro">' + esc(text(section.body.lead)) + '</p>' +
              paragraphs +
              '<div class="floral">' +
                '<img class="floral-ico" src="' + esc(section.floral.image) + '" alt="" width="' +
                  esc(floralSize.width || 46) + '" height="' + esc(floralSize.height || 46) + '">' +
                '<h3>' + esc(text(section.floral.title)) + '</h3>' +
                '<p>' + esc(text(section.floral.text)) + '</p>' +
              '</div>' +
            '</div>' +
            '<aside class="panel" data-reveal style="--i:1" aria-label="' +
              esc(text(section.aside.ariaLabel || state.content.site.meta.a11y.stackPanelLabel)) + '">' +
              '<p class="panel-title"><span class="panel-dot" aria-hidden="true"></span>' +
                '<span>' + esc(text(section.aside.title)) + '</span></p>' +
              '<ul class="stack-list">' + groups + '</ul>' +
            '</aside>' +
          '</div>' +
        '</div>' +
      '</section>';
  }

  function renderServices(section) {
    var titleId = section.id + '-title';
    var cards = section.items.map(function (item, index) {
      var tags = item.tags.map(function (tag) {
        return '<li>' + esc(text(tag)) + '</li>';
      }).join('');
      return '' +
        '<li class="card" data-reveal style="--i:' + index + '">' +
          '<span class="card-num" aria-hidden="true">' +
            esc(num(item.num, setting('formatting.numberPad', 2))) + '</span>' +
          icon(item.icon, 'ico') +
          '<h3>' + esc(text(item.title)) + '</h3>' +
          '<p>' + esc(text(item.text)) + '</p>' +
          '<ul class="chips" aria-hidden="true">' + tags + '</ul>' +
        '</li>';
    }).join('');

    return '' +
      '<section id="' + esc(section.id) + '" class="section' +
        (section.tone === 'rose' ? ' section--rose' : '') + '" data-tone="' + esc(section.tone || 'green') +
        '" aria-labelledby="' + esc(titleId) + '">' +
        '<div class="container">' +
          renderSectionHead(section, titleId) +
          '<ul class="cards">' + cards + '</ul>' +
        '</div>' +
      '</section>';
  }

  function renderProjects(section) {
    var titleId = section.id + '-title';
    var items = section.items.map(function (item, index) {
      var status = section.statuses[item.status] || {};
      var industry = section.industries[item.industry];
      var tags = item.tags.map(function (tag) {
        return '<li>' + esc(text(tag)) + '</li>';
      }).join('');
      var isCurrent = status.live === true;
      return '' +
        '<li class="project' + (isCurrent ? ' is-current' : '') + '" data-reveal style="--i:' + index + '">' +
          '<div class="project-info">' +
            '<span class="num" aria-hidden="true">' +
              esc(num(item.num, setting('formatting.numberPad', 2))) + '</span>' +
            '<span class="tag">' + esc(text(industry)) + '</span>' +
            '<h3>' + esc(text(item.title)) + '</h3>' +
            '<p class="meta"><span>' + esc(text(item.duration)) + '</span>' +
              '<span class="sep" aria-hidden="true"></span>' +
              '<span class="status ' + esc(status.tone || 'done') + '">' +
                (status.live ? '<span class="dot" aria-hidden="true"></span>' : '') +
                '<span>' + esc(text(status.label)) + '</span></span></p>' +
          '</div>' +
          '<div class="project-body">' +
            '<p class="desc">' + esc(text(item.text)) + '</p>' +
            '<ul class="chips" aria-hidden="true">' + tags + '</ul>' +
            '<p class="result"><span class="result-label">' + esc(text(section.labels.result)) + '</span>' +
              '<span>' + esc(text(item.result)) + '</span></p>' +
          '</div>' +
        '</li>';
    }).join('');

    return '' +
      '<section id="' + esc(section.id) + '" class="section" data-tone="' + esc(section.tone || 'green') +
        '" aria-labelledby="' + esc(titleId) + '">' +
        '<div class="container">' +
          renderSectionHead(section, titleId) +
          '<p class="note" data-reveal>' + esc(text(section.note)) + '</p>' +
          '<ol class="projects">' + items + '</ol>' +
        '</div>' +
      '</section>';
  }

  function renderContacts(section) {
    var titleId = section.id + '-title';
    var primary = null;
    for (var i = 0; i < section.channels.length; i++) {
      if (section.channels[i].id === section.action.channel) primary = section.channels[i];
    }
    var rows = section.channels.map(function (channel) {
      return '<li><span class="contact-k">' + esc(text(channel.label)) + '</span>' +
        '<a href="' + esc(channelHref(channel)) + '">' + esc(text(channel.value)) + '</a></li>';
    }).join('');

    return '' +
      '<section id="' + esc(section.id) + '" class="section' +
        (section.tone === 'rose' ? ' section--rose' : '') + '" data-tone="' + esc(section.tone || 'green') +
        '" aria-labelledby="' + esc(titleId) + '">' +
        '<div class="container">' +
          renderSectionHead(section, titleId) +
          '<div class="contact-grid">' +
            '<div class="contact-copy" data-reveal>' +
              '<p class="contact-lead">' + esc(text(section.lead)) + '</p>' +
              '<a class="btn primary" href="' + esc(channelHref(primary)) + '">' +
                esc(text(section.action.label)) + '</a>' +
            '</div>' +
            '<ul class="contact-list" data-reveal style="--i:1">' + rows + '</ul>' +
          '</div>' +
        '</div>' +
      '</section>';
  }

  function renderFooter(site) {
    var year = site.footer.year && site.footer.year.mode === 'current'
      ? new Date().getFullYear()
      : text(site.footer.year);
    return '' +
      '<footer class="footer">' +
        '<div class="container footer-inner">' +
          '<span>© <span id="year">' + esc(year) + '</span> ' +
            '<span>' + esc(text(site.footer.holder)) + '</span></span>' +
          '<span class="footer-note">' + esc(text(site.footer.note)) + '</span>' +
        '</div>' +
      '</footer>';
  }

  var RENDERERS = {
    hero: renderHero,
    about: renderAbout,
    services: renderServices,
    projects: renderProjects,
    contacts: renderContacts
  };

  /* ---------- page assembly ---------- */

  function render() {
    var site = state.content.site;
    var language = null;
    for (var i = 0; i < site.meta.languages.length; i++) {
      if (site.meta.languages[i].code === state.lang) language = site.meta.languages[i];
    }
    language = language || site.meta.languages[0];

    var sections = site.sections.map(function (section) {
      var renderer = RENDERERS[section.type];
      return renderer ? renderer(section) : '';
    }).join('');

    var chrome = site.chrome || {};
    var skip = chrome.skipLink
      ? '<a class="skip" href="' + esc(chrome.skipLink.href) + '">' + esc(text(chrome.skipLink.label)) + '</a>'
      : '';
    var progress = !chrome.progress || chrome.progress.enabled !== false
      ? '<div class="progress" aria-hidden="true"><span id="progress-bar"></span></div>'
      : '';

    state.app.innerHTML = skip + progress + renderHeader(site) +
      '<main id="main">' + sections + '</main>' + renderFooter(site);

    document.documentElement.lang = language.htmlLang || language.code;
    document.title = text(site.meta.seo.title);

    var description = document.querySelector('meta[name="description"]');
    if (description) description.setAttribute('content', text(site.meta.seo.description));

    var themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor && site.meta.seo.themeColor) themeColor.setAttribute('content', site.meta.seo.themeColor);

    var favicon = document.querySelector('link[rel="icon"]');
    if (favicon && site.meta.seo.favicon) favicon.setAttribute('href', site.meta.seo.favicon);

    if (window.SiteUI && window.SiteUI.init) window.SiteUI.init(state.content.settings);
  }

  function setLang(code) {
    var languages = state.content.site.meta.languages;
    var known = languages.some(function (language) { return language.code === code; });
    if (!known) return;
    if (code === state.lang) return;
    state.lang = code;
    try { localStorage.setItem(state.content.site.meta.languageStorageKey, code); } catch (e) { /* storage unavailable */ }
    render();
  }

  function storedLang(site) {
    var stored = null;
    try { stored = localStorage.getItem(site.meta.languageStorageKey); } catch (e) { /* storage unavailable */ }
    var known = site.meta.languages.some(function (language) { return language.code === stored; });
    return known ? stored : site.meta.defaultLanguage;
  }

  /* ---------- boot ---------- */

  function showError(detail) {
    var isServed = window.location.protocol === 'http:' || window.location.protocol === 'https:';
    var title = isServed ? 'Не вдалося завантажити content.json' : 'Сторінка потребує локального сервера';
    var body = isServed
      ? 'Перевірте, що файл <code>content.json</code> лежить поруч зі сторінкою і містить валідний JSON.'
      : 'Дані лежать у <code>content.json</code>, а браузер не дозволяє читати файли з диска напряму. Запустіть у теці проєкту <code>python -m http.server 8000</code> і відкрийте <code>http://localhost:8000</code>.';

    state.app.innerHTML = '' +
      '<div style="max-width:44rem;margin:12vh auto;padding:0 1.5rem;font:400 1rem/1.6 system-ui,sans-serif;color:#1f4a36">' +
        '<h1 style="font-size:1.6rem;margin:0 0 .75rem">' + title + '</h1>' +
        '<p style="margin:0 0 1rem">' + body + '</p>' +
        '<p style="margin:0;opacity:.65;font-size:.85rem">' + esc(detail) + '</p>' +
      '</div>';
    document.title = title;
  }

  function boot() {
    fetch(CONTENT_URL, { cache: 'no-store' })
      .then(function (response) {
        if (!response.ok) throw new Error(CONTENT_URL + ': HTTP ' + response.status);
        return response.json();
      })
      .then(function (content) {
        state.content = content;
        state.lang = storedLang(content.site);
        render();

        state.app.addEventListener('click', function (event) {
          var button = event.target.closest ? event.target.closest('[data-lang]') : null;
          if (!button) return;
          setLang(button.getAttribute('data-lang'));
        });
      })
      .catch(function (error) {
        showError(error && error.message ? error.message : String(error));
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  window.SiteContent = {
    setLang: setLang,
    get lang() { return state.lang; },
    get data() { return state.content; }
  };
})();
