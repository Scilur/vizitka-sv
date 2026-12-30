/* Редактор content.json для сайта-визитки.
   Сценарий: пользователь выбирает файл кнопкой (или перетаскивает его),
   правит тексты и коллекции на макете, повторяющем структуру визитки,
   затем скачивает обновлённый JSON. Всё происходит в браузере, без сети. */
(function () {
  'use strict';

  /* Шаблон может указать свои файлы: <html data-content="…" data-design="…" data-page="…" data-icon="…"> */
  var ROOT = document.documentElement;
  var CONTENT_FILE = ROOT.getAttribute('data-content') || 'content.json';
  var DESIGN_FILE = ROOT.getAttribute('data-design') || 'design.json';
  var PAGE_FILE = ROOT.getAttribute('data-page') || 'index.html';
  var ICON_FILE = ROOT.getAttribute('data-icon') || 'assets/flower.svg';

  /* ---------- запасные токены оформления (если design.json недоступен, напр. file://) ---------- */
  var FALLBACK_DESIGN = {
    formatting: { numberPad: 2, toolSeparator: ' · ' },
    sectionTone: { about: 'green', services: 'rose', projects: 'green', contacts: 'rose' },
    statusStyles: {
      done: { tone: 'done', dot: false },
      active: { tone: 'active', dot: true }
    },
    hero: {
      statusDot: true,
      actionVariants: ['primary', 'ghost'],
      defaultActionVariant: 'ghost',
      portrait: { rings: 2 },
      chips: { dot: true }
    },
    images: {
      petals: { src: 'assets/petals.svg', width: 46, height: 46 },
      chip: { src: 'assets/chip.svg', width: 46, height: 46 }
    },
    icons: {
      beaker: {
        viewBox: '0 0 24 24', strokeWidth: 1.6,
        shapes: [
          { tag: 'path', d: 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3' },
          { tag: 'path', d: 'M8 15h8' }
        ]
      },
      checkFrame: {
        viewBox: '0 0 24 24', strokeWidth: 1.6,
        shapes: [
          { tag: 'path', d: 'M4 4h16v16H4z' },
          { tag: 'path', d: 'M8 12l3 3 5-6' }
        ]
      },
      bot: {
        viewBox: '0 0 24 24', strokeWidth: 1.6,
        shapes: [
          { tag: 'rect', x: 5, y: 8, width: 14, height: 11, rx: 2 },
          { tag: 'path', d: 'M12 4v4M9 13h.01M15 13h.01M9 16h6' }
        ]
      },
      cap: {
        viewBox: '0 0 24 24', strokeWidth: 1.6,
        shapes: [
          { tag: 'path', d: 'M12 3l9 5-9 5-9-5z' },
          { tag: 'path', d: 'M7 11v5c3 2.5 7 2.5 10 0v-5' }
        ]
      },
      portrait: {
        viewBox: '0 0 24 24', strokeWidth: 1.4,
        shapes: [
          { tag: 'circle', cx: 12, cy: 8, r: 3.6 },
          { tag: 'path', d: 'M4.5 20.5c0-4.1 3.4-6.6 7.5-6.6s7.5 2.5 7.5 6.6' }
        ]
      },
      layers: {
        viewBox: '0 0 24 24', strokeWidth: 1.6,
        shapes: [
          { tag: 'path', d: 'M12 3l9 5-9 5-9-5z' },
          { tag: 'path', d: 'M3 12.5l9 5 9-5' },
          { tag: 'path', d: 'M3 17l9 5 9-5' }
        ]
      },
      users: {
        viewBox: '0 0 24 24', strokeWidth: 1.6,
        shapes: [
          { tag: 'circle', cx: 9, cy: 8, r: 3 },
          { tag: 'path', d: 'M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5' },
          { tag: 'path', d: 'M16 5.3a3 3 0 0 1 0 5.4M17.6 14.8c2 .7 3.4 2.5 3.4 5.2' }
        ]
      },
      server: {
        viewBox: '0 0 24 24', strokeWidth: 1.6,
        shapes: [
          { tag: 'rect', x: 4, y: 4, width: 16, height: 7, rx: 2 },
          { tag: 'rect', x: 4, y: 13, width: 16, height: 7, rx: 2 },
          { tag: 'path', d: 'M8 7.5h.01M8 16.5h.01M12 7.5h4M12 16.5h4' }
        ]
      },
      code: {
        viewBox: '0 0 24 24', strokeWidth: 1.6,
        shapes: [
          { tag: 'path', d: 'M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14' }
        ]
      },
      database: {
        viewBox: '0 0 24 24', strokeWidth: 1.6,
        shapes: [
          { tag: 'ellipse', cx: 12, cy: 5, rx: 7, ry: 3 },
          { tag: 'path', d: 'M5 5v6c0 1.7 3.1 3 7 3s7-1.3 7-3V5' },
          { tag: 'path', d: 'M5 11v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6' }
        ]
      }
    }
  };

  var state = {
    data: null,
    loadedJson: '',
    fileName: CONTENT_FILE,
    lang: 'ua',
    design: clone(FALLBACK_DESIGN),
    undo: [],
    redo: [],
    editBase: null,
    editPushed: false,
    loadError: '',
    metaOpen: false
  };

  var app = document.getElementById('editor-app');
  var fileInput = null;
  var toastEl = null;
  var toastTimer = null;
  var measureCtx = null;

  /* ---------- базовые утилиты ---------- */

  function clone(value) { return JSON.parse(JSON.stringify(value)); }

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function design(path, fallback) {
    var node = state.design;
    var parts = path.split('.');
    for (var i = 0; i < parts.length; i++) {
      if (node == null) return fallback;
      node = node[parts[i]];
    }
    return node == null ? fallback : node;
  }

  function getPath(obj, parts) {
    var node = obj;
    for (var i = 0; i < parts.length; i++) {
      if (node == null) return undefined;
      node = node[parts[i]];
    }
    return node;
  }

  function ensureParent(parts) {
    var node = state.data;
    for (var i = 0; i < parts.length; i++) {
      var key = parts[i];
      if (node[key] == null || typeof node[key] !== 'object') node[key] = {};
      node = node[key];
    }
    return node;
  }

  function pstr(parts) {
    var out = '';
    parts.forEach(function (part) {
      if (typeof part === 'number') out += '[' + part + ']';
      else out += (out ? '.' : '') + part;
    });
    return out;
  }

  function langCodes() {
    if (!state.data || !state.data.meta || !Array.isArray(state.data.meta.languages)) return [];
    return state.data.meta.languages.map(function (l) { return l.code; });
  }

  function locEmpty() {
    var out = {};
    langCodes().forEach(function (code) { out[code] = ''; });
    return out;
  }

  function isRef(value) { return !!value && typeof value === 'object' && typeof value.$ref === 'string'; }
  function isLocVal(value) { return !!value && typeof value === 'object' && !Array.isArray(value) && !isRef(value); }

  function deref(value, lang, depth) {
    depth = depth || 0;
    if (depth > 10 || value == null) return '';
    if (typeof value === 'string') return value;
    if (typeof value === 'number') return String(value);
    if (typeof value === 'object') {
      if (typeof value.$ref === 'string') {
        return deref(getPath(state.data, value.$ref.split('.')), lang, depth + 1);
      }
      if (value[lang] != null) return deref(value[lang], lang, depth + 1);
      var def = state.data && state.data.meta ? state.data.meta.defaultLanguage : null;
      if (def && value[def] != null) return deref(value[def], lang, depth + 1);
      var keys = Object.keys(value);
      for (var i = 0; i < keys.length; i++) {
        if (typeof value[keys[i]] === 'string') return value[keys[i]];
      }
    }
    return '';
  }

  function isDirty() {
    return !!state.data && JSON.stringify(state.data) !== state.loadedJson;
  }

  /* ---------- построители полей ---------- */

  function bindAttr(path, extra) {
    return ' data-path="' + esc(JSON.stringify(path)) + '"' + (extra ? ' ' + extra : '');
  }

  function inp(path, value, o) {
    o = o || {};
    var cls = 'ed-inp' + (o.cls ? ' ' + o.cls : '');
    var extra = [];
    if (o.lang) extra.push('data-lang="' + esc(o.lang) + '"');
    if (o.type === 'number') extra.push('data-type="number"');
    if (o.optional) extra.push('data-optional="1"');
    if (o.rerender) extra.push('data-rerender="1"');
    if (o.autow) extra.push('data-autow="1"');
    if (o.refresh === 'header') extra.push('data-refresh="header"');
    if (o.color) extra.push('data-color-preview="1"');
    if (o.attrs) extra.push(o.attrs);
    return '<input type="' + (o.type === 'number' ? 'number' : 'text') + '" class="' + cls + '"' +
      bindAttr(path, extra.join(' ')) +
      ' value="' + esc(value == null ? '' : value) + '"' +
      (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') +
      (o.aria ? ' aria-label="' + esc(o.aria) + '"' : '') +
      (o.min != null ? ' min="' + esc(o.min) + '"' : '') + '>';
  }

  function ta(path, value, o) {
    o = o || {};
    var cls = 'ed-inp ed-ta ed-auto' + (o.cls ? ' ' + o.cls : '');
    var extra = [];
    if (o.lang) extra.push('data-lang="' + esc(o.lang) + '"');
    return '<textarea class="' + cls + '" rows="1" spellcheck="true"' +
      bindAttr(path, extra.join(' ')) +
      (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') +
      (o.aria ? ' aria-label="' + esc(o.aria) + '"' : '') + '>' + esc(value == null ? '' : value) + '</textarea>';
  }

  function sel(path, value, options, o) {
    o = o || {};
    var opts = options.map(function (opt) {
      var v = (opt && typeof opt === 'object') ? opt.value : opt;
      var label = (opt && typeof opt === 'object') ? opt.label : opt;
      return '<option value="' + esc(v) + '"' + (String(v) === String(value) ? ' selected' : '') + '>' + esc(label) + '</option>';
    }).join('');
    var extra = [];
    if (o.type === 'number') extra.push('data-type="number"');
    if (o.rerender) extra.push('data-rerender="1"');
    var cls = 'ed-inp ed-sel' + (o.cls ? ' ' + o.cls : '');
    return '<select class="' + cls + '"' + bindAttr(path, extra.join(' ')) +
      (o.aria ? ' aria-label="' + esc(o.aria) + '"' : '') + '>' + opts + '</select>';
  }

  function refField(path, ref, o) {
    o = o || {};
    var resolved = deref({ $ref: ref }, state.lang);
    return '<div class="ed-ref' + (o.dark ? ' ed-ref--dark' : '') + (o.cls ? ' ' + o.cls : '') + '">' +
      '<span class="ed-ref-text">' + esc(resolved || '—') + '</span>' +
      '<span class="ed-ref-meta"><code>$ref → ' + esc(ref) + '</code>' +
        '<button type="button" class="ed-ref-btn" data-action="detach-ref" data-path="' + esc(JSON.stringify(path)) + '" title="Заменить ссылку обычным текстом, чтобы править его отдельно">Отвязать</button>' +
      '</span>' +
      '</div>';
  }

  /* Текстовое поле: само определяет, строка это, перевод или $ref */
  function textField(path, value, o) {
    o = o || {};
    if (isRef(value)) return refField(path, value.$ref, o);
    if (typeof value === 'string') {
      return o.multi ? ta(path, value, o) : inp(path, value, o);
    }
    var cur = value && typeof value === 'object' ? value[state.lang] : undefined;
    var missing = cur === undefined || cur === null;
    var oo = {};
    for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) oo[k] = o[k];
    oo.lang = state.lang;
    if (missing) {
      oo.cls = (oo.cls ? oo.cls + ' ' : '') + 'is-missing';
      if (!oo.placeholder) oo.placeholder = 'нет текста для ' + String(state.lang).toUpperCase() + ' — введите перевод';
    }
    return o.multi ? ta(path, missing ? '' : cur, oo) : inp(path, missing ? '' : cur, oo);
  }

  function field(label, control, pathText, extra) {
    return '<div class="ed-field">' +
      '<div class="ed-label"><span>' + esc(label) + '</span>' + (extra || '') +
      (pathText ? '<code>' + esc(pathText) + '</code>' : '') + '</div>' +
      control + '</div>';
  }

  function badge(text, title) {
    return '<span class="ed-badge" title="' + esc(title || text) + '">' + esc(text) + '</span>';
  }

  function iconSvg(name, className) {
    var icons = design('icons', {}) || {};
    var def = icons[name];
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

  function iconSelect(path, value) {
    var icons = design('icons', {}) || {};
    var keys = Object.keys(icons);
    var options = keys.map(function (k) { return { value: k, label: k }; });
    if (!value || keys.indexOf(value) === -1) {
      options.unshift({ value: value == null ? '' : value, label: value == null ? '— не выбрано —' : value + ' (нет в design.json)' });
    }
    return '<div class="ed-icon-pick"><span class="ed-icon-preview">' + iconSvg(value) + '</span>' +
      sel(path, value, options, { rerender: true, aria: 'Иконка из design.json' }) + '</div>';
  }

  /* Редактор массива строк/переводов (теги, чипы, тикер) */
  function editableChips(items, arrayPath, opts) {
    opts = opts || {};
    var html = items.map(function (item, i) {
      var p = arrayPath.concat([i]);
      var loc = isLocVal(item);
      var val = loc ? item[state.lang] : item;
      var missing = loc && (val === undefined || val === null);
      var extra = (loc ? 'data-lang="' + esc(state.lang) + '" ' : '') + 'data-autow="1"';
      return '<li class="ed-chip">' +
        '<span class="ed-mark' + (loc ? ' ed-mark--loc' : '') + '" title="' + (loc ? 'Переводится: у каждого языка своё значение' : 'Одинаково для всех языков') + '">' + (loc ? 'A/Я' : 'A') + '</span>' +
        '<input type="text" class="ed-chip-inp"' + bindAttr(p, extra) +
          ' value="' + esc(missing ? '' : (val == null ? '' : val)) + '"' +
          ' placeholder="' + esc(missing ? 'нет текста для ' + String(state.lang).toUpperCase() : (opts.placeholder || '')) + '" aria-label="' + esc(opts.placeholder || 'значение') + '">' +
        '<button type="button" class="ed-x" data-action="remove" data-path="' + esc(JSON.stringify(arrayPath)) + '" data-index="' + i + '" title="Удалить" aria-label="Удалить">×</button>' +
        '</li>';
    }).join('');
    return '<ul class="ed-chips ' + (opts.listClass || '') + '">' + html + '</ul>' +
      '<button type="button" class="ed-add ed-add--sm' + (opts.dark ? ' ed-add--dark' : '') + '" data-action="add" data-path="' + esc(JSON.stringify(arrayPath)) + '" data-template="plain">+ ' + esc(opts.addLabel || 'Добавить') + '</button>';
  }

  function moveDel(path, i, total, delLabel) {
    var p = esc(JSON.stringify(path));
    return '<span class="ed-tools">' +
      '<button type="button" class="ed-iconbtn" data-action="move" data-path="' + p + '" data-index="' + i + '" data-dir="-1"' + (i <= 0 ? ' disabled' : '') + ' title="Переместить выше" aria-label="Переместить выше">↑</button>' +
      '<button type="button" class="ed-iconbtn" data-action="move" data-path="' + p + '" data-index="' + i + '" data-dir="1"' + (i >= total - 1 ? ' disabled' : '') + ' title="Переместить ниже" aria-label="Переместить ниже">↓</button>' +
      '<button type="button" class="ed-del" data-action="remove" data-path="' + p + '" data-index="' + i + '" title="Удалить">× ' + esc(delLabel || 'Удалить') + '</button>' +
      '</span>';
  }

  /* ---------- общие части секций ---------- */

  function secBar(s, i, dark) {
    var total = state.data.sections.length;
    var p = esc(JSON.stringify(['sections']));
    var settings = field('ID секции (якорь для ссылок)',
        '<input type="text" class="ed-inp ed-inp--mono" data-sec-id="' + i + '" value="' + esc(s.id || '') + '" aria-label="ID секции">',
        'sections[' + i + '].id') +
      (s.type === 'hero'
        ? field('titleId — id заголовка H1', inp(['sections', i, 'titleId'], s.titleId || '', { cls: 'ed-inp--mono', placeholder: 'hero-title', aria: 'titleId заголовка' }), 'sections[' + i + '].titleId')
        : '') +
      '<p class="ed-hint">ID используется в ссылках-якорях (например, #' + esc(s.id || '') + '). Лучше латиница, цифры, «-» и «_».</p>';
    return '<div class="ed-sec-bar' + (dark ? ' ed-sec-bar--dark' : '') + '">' +
      '<span class="ed-type" title="Тип секции в JSON">' + esc(s.type || '—') + '</span>' +
      '<span class="ed-sec-id">#' + esc(s.id || '') + '</span>' +
      '<details class="ed-sec-settings"><summary>Параметры секции</summary><div class="ed-sec-settings-body">' + settings + '</div></details>' +
      '<span class="ed-grow"></span>' +
      '<button type="button" class="ed-iconbtn" data-action="move" data-path="' + p + '" data-index="' + i + '" data-dir="-1"' + (i <= 0 ? ' disabled' : '') + ' title="Переместить секцию выше" aria-label="Переместить секцию выше">↑</button>' +
      '<button type="button" class="ed-iconbtn" data-action="move" data-path="' + p + '" data-index="' + i + '" data-dir="1"' + (i >= total - 1 ? ' disabled' : '') + ' title="Переместить секцию ниже" aria-label="Переместить секцию ниже">↓</button>' +
      '<button type="button" class="ed-del" data-action="remove" data-path="' + p + '" data-index="' + i + '" title="Удалить секцию">× Удалить секцию</button>' +
      '</div>';
  }

  function navField(s, i) {
    var base = ['sections', i];
    if (s.nav === undefined) {
      if (s.type === 'hero') return '';
      return '<div class="ed-nav-field">' +
        '<span class="ed-label"><span>Пункт меню</span><span class="ed-badge">секция не показывается в шапке</span></span>' +
        '<button type="button" class="ed-add ed-add--sm" data-action="add-nav" data-index="' + i + '">+ Показать в меню</button>' +
        '</div>';
    }
    return '<div class="ed-nav-field">' +
      '<div class="ed-label"><span>Пункт меню в шапке</span><code>' + esc(pstr(base.concat(['nav']))) + '</code></div>' +
      '<div class="ed-row ed-row--tight">' +
        textField(base.concat(['nav']), s.nav, { cls: 'ed-inp--menu', autow: true, refresh: 'header', placeholder: 'Название пункта меню', aria: 'Пункт меню' }) +
        '<button type="button" class="ed-x ed-x--bordered" data-action="remove-nav" data-index="' + i + '" title="Убрать пункт из меню (удалить поле nav)" aria-label="Убрать из меню">×</button>' +
      '</div></div>';
  }

  function kickerHead(s, i) {
    var base = ['sections', i];
    var k = s.kicker || { num: '', label: {} };
    var kick = '<div class="ed-kick-row">' +
      '<div class="ed-mini-field ed-mini-field--num"><span>№</span>' +
        '<input type="number" class="ed-inp ed-kick-num" data-path="' + esc(JSON.stringify(base.concat(['kicker', 'num']))) + '" data-type="number" min="0" value="' + esc(k.num == null ? '' : k.num) + '" aria-label="Номер секции">' +
      '</div>' +
      '<div class="ed-mini-field ed-mini-field--grow"><span>Надпись кикера</span>' +
        textField(base.concat(['kicker', 'label']), k.label, { cls: 'ed-inp--kicker', placeholder: 'Например: Профиль', aria: 'Надпись кикера' }) +
      '</div>' +
      '</div>';
    return '<div class="ed-section-head">' +
      field('Кикер секции — номер и надпись', kick, pstr(base) + '.kicker') +
      field('Заголовок секции (H2)', textField(base.concat(['title']), s.title, { multi: true, cls: 'ed-h2', placeholder: 'Заголовок секции', aria: 'Заголовок секции' }), pstr(base) + '.title') +
      '</div>';
  }

  /* ---------- секция HERO ---------- */

  function renderHero(s, i) {
    var base = ['sections', i];
    var titleId = s.titleId || 'hero-title';
    var rings = '';
    var ringCount = design('hero.portrait.rings', 0);
    for (var r = 1; r <= ringCount; r++) rings += '<span class="ring ring-' + r + '" aria-hidden="true"></span>';

    var chips = (s.portrait.chips || []).map(function (chip, ci) {
      var cpath = base.concat(['portrait', 'chips', ci]);
      var slot = Number(chip.slot) || 1;
      var slots = [1, 2, 3];
      if (slots.indexOf(slot) === -1) slots.push(slot);
      var opts = slots.map(function (n) {
        return '<option value="' + n + '"' + (n === slot ? ' selected' : '') + '>' + n + '</option>';
      }).join('');
      var loc = isLocVal(chip.label);
      var labelVal = loc ? chip.label[state.lang] : chip.label;
      return '<span class="float-chip chip-' + esc(slot) + ' ed-float-chip">' +
        '<select class="ed-chip-slot" title="Позиция чипа возле фото" aria-label="Позиция чипа" data-path="' + esc(JSON.stringify(cpath.concat(['slot']))) + '" data-type="number" data-rerender="1">' + opts + '</select>' +
        '<input type="text" class="ed-chip-inp" data-path="' + esc(JSON.stringify(cpath.concat(['label']))) + '"' + (loc ? ' data-lang="' + esc(state.lang) + '"' : '') + ' data-autow="1" value="' + esc(labelVal == null ? '' : labelVal) + '" placeholder="чип" aria-label="Текст чипа">' +
        '<button type="button" class="ed-x" data-action="remove" data-path="' + esc(JSON.stringify(base.concat(['portrait', 'chips']))) + '" data-index="' + ci + '" title="Удалить чип" aria-label="Удалить чип">×</button>' +
        '</span>';
    }).join('');

    var variants = design('hero.actionVariants', []);
    var fallbackVariant = design('hero.defaultActionVariant', 'ghost');
    var actions = (s.actions || []).map(function (action, ai) {
      var ap = base.concat(['actions', ai]);
      var variant = variants[ai] || fallbackVariant;
      return '<div class="ed-action">' +
        '<div class="btn ' + esc(variant) + ' ed-btn">' +
          textField(ap.concat(['label']), action.label, { cls: 'ed-btn-inp', autow: true, placeholder: 'Текст кнопки', aria: 'Текст кнопки' }) +
        '</div>' +
        '<div class="ed-action-side">' +
          '<span class="ed-inline-lbl">ссылка</span>' +
          inp(ap.concat(['href']), action.href == null ? '' : action.href, { cls: 'ed-inp--mono ed-inp--href', placeholder: '#contacts', aria: 'Ссылка кнопки' }) +
          '<button type="button" class="ed-x ed-x--bordered" data-action="remove" data-path="' + esc(JSON.stringify(base.concat(['actions']))) + '" data-index="' + ai + '" title="Удалить кнопку" aria-label="Удалить кнопку">×</button>' +
        '</div></div>';
    }).join('');

    var tickerItems = (s.ticker && s.ticker.items) || [];

    return '' +
      '<section class="hero ed-section" id="' + esc(s.id) + '" aria-labelledby="' + esc(titleId) + '">' +
        '<div class="container ed-hero-bar">' + secBar(s, i, true) + '</div>' +
        '<div class="container hero-grid">' +
          '<div class="hero-copy">' +
            field('Статусная плашка над заголовком',
              '<div class="hero-status ed-hero-status">' +
                (design('hero.statusDot', false) ? '<span class="dot" aria-hidden="true"></span>' : '') +
                textField(base.concat(['status', 'label']), s.status.label, { cls: 'ed-inp--status', autow: true, placeholder: 'Открыта к проектам', aria: 'Текст статуса' }) +
              '</div>', pstr(base) + '.status.label') +
            field('Надзаголовок (eyebrow)',
              '<div class="eyebrow ed-eyebrow-wrap">' +
                textField(base.concat(['eyebrow']), s.eyebrow, { cls: 'ed-inp--eyebrow', autow: true, placeholder: 'QA Automation · AI', aria: 'Надзаголовок' }) +
              '</div>', pstr(base) + '.eyebrow') +
            field('Заголовок H1',
              textField(base.concat(['title']), s.title, { multi: true, cls: 'ed-h1', placeholder: 'Имя и специализация', aria: 'Заголовок H1' }),
              pstr(base) + '.title') +
            field('Лид-абзац под заголовком',
              textField(base.concat(['lead']), s.lead, { multi: true, cls: 'ed-lead', placeholder: 'Короткое описание', aria: 'Лид-абзац' }),
              pstr(base) + '.lead') +
            field('Быстрые чипы стека',
              editableChips(s.quickStack || [], base.concat(['quickStack']), { addLabel: 'Добавить чип', placeholder: 'технология', listClass: 'ed-chips--hero' }),
              pstr(base) + '.quickStack', badge('общее для языков', 'Названия технологий одинаковы для всех языков')) +
            field('Кнопки-действия (CTA)',
              '<div class="ed-actions">' + actions + '</div>' +
              '<button type="button" class="ed-add ed-add--sm ed-add--dark" data-action="add" data-path="' + esc(JSON.stringify(base.concat(['actions']))) + '" data-template="action">+ Добавить кнопку</button>',
              pstr(base) + '.actions') +
          '</div>' +
          '<div class="hero-art">' +
            '<div class="portrait">' + rings +
              '<figure class="photo">' +
                '<span class="photo-inner">' + iconSvg(s.portrait.glyph) +
                  '<span class="photo-cap ed-photo-cap">' +
                    textField(base.concat(['portrait', 'caption']), s.portrait.caption, { cls: 'ed-inp--cap', autow: true, placeholder: 'Подпись фото', aria: 'Подпись вместо фото' }) +
                  '</span>' +
                '</span>' +
              '</figure>' + chips +
            '</div>' +
            '<button type="button" class="ed-add ed-add--sm ed-add--dark ed-chip-add" data-action="add" data-path="' + esc(JSON.stringify(base.concat(['portrait', 'chips']))) + '" data-template="chip">+ Добавить чип к фото</button>' +
          '</div>' +
        '</div>' +
        '<div class="container ed-hero-settings">' +
          '<div class="ed-grid-2">' +
            field('Иконка внутри круга фото (glyph)', iconSelect(base.concat(['portrait', 'glyph']), s.portrait.glyph), pstr(base) + '.portrait.glyph') +
            field('aria-label фото (для скринридеров)', textField(base.concat(['portrait', 'ariaLabel']), s.portrait.ariaLabel, { cls: 'ed-inp--mono', placeholder: 'Місце для фото', aria: 'aria-label фото' }), pstr(base) + '.portrait.ariaLabel') +
          '</div>' +
        '</div>' +
        '<div class="hero-ticker ed-ticker"><div class="container">' +
          field('Бегущая строка (тикер) — список технологий',
            editableChips(tickerItems, base.concat(['ticker', 'items']), { addLabel: 'Добавить в тикер', placeholder: 'технология', listClass: 'ed-chips--ticker', dark: true }),
            pstr(base) + '.ticker.items', badge('общее для языков')) +
        '</div></div>' +
      '</section>';
  }

  /* ---------- секция ABOUT ---------- */

  function renderAbout(s, i) {
    var base = ['sections', i];
    var tone = design('sectionTone.' + s.id, 'green');
    var paragraphsArr = (s.body && s.body.paragraphs) || [];
    var paragraphs = paragraphsArr.map(function (p, pi) {
      var pp = base.concat(['body', 'paragraphs', pi]);
      return '<div class="ed-list-item">' +
        field('Абзац ' + (pi + 1), textField(pp, p, { multi: true, cls: 'ed-p', placeholder: 'Текст абзаца', aria: 'Текст абзаца' }), pstr(pp)) +
        '<div class="ed-item-tools">' + moveDel(base.concat(['body', 'paragraphs']), pi, paragraphsArr.length, 'Удалить абзац') + '</div>' +
        '</div>';
    }).join('');

    var groupsArr = (s.aside && s.aside.groups) || [];
    var groups = groupsArr.map(function (g, gi) {
      var gp = base.concat(['aside', 'groups', gi]);
      var tools = (g.tools || []).map(function (t, ti) {
        var tp = gp.concat(['tools', ti]);
        var loc = isLocVal(t);
        var tv = loc ? t[state.lang] : t;
        var missing = loc && (tv === undefined || tv === null);
        return '<li class="ed-chip">' +
          '<span class="ed-mark' + (loc ? ' ed-mark--loc' : '') + '" title="' + (loc ? 'Переводится' : 'Одинаково для всех языков') + '">' + (loc ? 'A/Я' : 'A') + '</span>' +
          '<input type="text" class="ed-chip-inp"' + bindAttr(tp, (loc ? 'data-lang="' + esc(state.lang) + '" ' : '') + 'data-autow="1"') +
            ' value="' + esc(missing ? '' : (tv == null ? '' : tv)) + '" placeholder="' + esc(missing ? 'нет текста' : 'инструмент') + '" aria-label="Инструмент">' +
          '<button type="button" class="ed-x" data-action="remove" data-path="' + esc(JSON.stringify(gp.concat(['tools']))) + '" data-index="' + ti + '" title="Удалить инструмент" aria-label="Удалить инструмент">×</button>' +
          '</li>';
      }).join('');
      return '<li class="ed-group">' +
        '<div class="ed-group-head">' +
          field('Категория (key)', textField(gp.concat(['key']), g.key, { cls: 'ed-inp--groupkey', placeholder: 'UI/API', aria: 'Название категории' }), pstr(gp) + '.key') +
          '<span class="ed-grow"></span>' +
          moveDel(base.concat(['aside', 'groups']), gi, groupsArr.length, 'Удалить группу') +
        '</div>' +
        '<div class="ed-field ed-field--tight">' +
          '<div class="ed-label"><span>Инструменты</span><code>' + esc(pstr(gp) + '.tools') + '</code></div>' +
          '<ul class="ed-chips ed-chips--stack">' + tools + '</ul>' +
          '<button type="button" class="ed-add ed-add--sm" data-action="add" data-path="' + esc(JSON.stringify(gp.concat(['tools']))) + '" data-template="plain">+ Добавить инструмент</button>' +
        '</div>' +
        '</li>';
    }).join('');

    var floral = s.floral || {};
    var motifKey = floral.motif != null ? floral.motif : '';
    var images = design('images', {}) || {};
    var motifPreview = motifKey && images[motifKey]
      ? '<img class="floral-ico" src="' + esc(images[motifKey].src) + '" alt="" width="' + esc(images[motifKey].width) + '" height="' + esc(images[motifKey].height) + '">'
      : '';
    var motifOptions = [{ value: '', label: '— без картинки —' }].concat(Object.keys(images).map(function (k) {
      return { value: k, label: k + ' · ' + images[k].src };
    }));
    if (motifKey && !images[motifKey]) motifOptions.push({ value: motifKey, label: motifKey + ' (нет в design.json)' });

    return '' +
      '<section id="' + esc(s.id) + '" class="section' + (tone === 'rose' ? ' section--rose' : '') + ' ed-section" data-tone="' + esc(tone) + '" aria-labelledby="' + esc(s.id) + '-title">' +
        '<div class="container">' +
          secBar(s, i, false) +
          navField(s, i) +
          kickerHead(s, i) +
          '<div class="about-grid">' +
            '<div class="about-text">' +
              field('Вступительный абзац (intro)',
                textField(base.concat(['body', 'lead']), s.body.lead, { multi: true, cls: 'ed-intro-p', placeholder: 'Первый абзац о себе', aria: 'Вступительный абзац' }),
                pstr(base) + '.body.lead') +
              '<div class="ed-field">' +
                '<div class="ed-label"><span>Абзацы</span><code>' + esc(pstr(base) + '.body.paragraphs') + '</code></div>' +
                paragraphs +
                '<button type="button" class="ed-add ed-add--sm" data-action="add" data-path="' + esc(JSON.stringify(base.concat(['body', 'paragraphs']))) + '" data-template="loc">+ Добавить абзац</button>' +
              '</div>' +
              '<div class="floral ed-floral">' +
                (motifPreview ? '<span class="ed-floral-preview">' + motifPreview + '</span>' : '') +
                '<div class="ed-floral-fields">' +
                  field('Картинка блока флористики (motif)',
                    sel(base.concat(['floral', 'motif']), motifKey, motifOptions, { rerender: true, cls: 'ed-inp--mono', aria: 'Картинка блока о флористике' }),
                    pstr(base) + '.floral.motif') +
                  field('Заголовок блока',
                    textField(base.concat(['floral', 'title']), floral.title, { cls: 'ed-inp--floral-h', autow: true, placeholder: 'Например: Поза роботою: флористика', aria: 'Заголовок блока о флористике' }),
                    pstr(base) + '.floral.title') +
                  field('Текст блока',
                    textField(base.concat(['floral', 'text']), floral.text, { multi: true, cls: 'ed-p', placeholder: 'Текст о флористике', aria: 'Текст блока о флористике' }),
                    pstr(base) + '.floral.text') +
                '</div>' +
              '</div>' +
            '</div>' +
            '<aside class="panel ed-panel">' +
              field('Заголовок панели стека',
                textField(base.concat(['aside', 'title']), s.aside.title, { cls: 'ed-inp--panel-title', placeholder: 'Стек', aria: 'Заголовок панели стека' }),
                pstr(base) + '.aside.title') +
              '<div class="ed-field">' +
                '<div class="ed-label"><span>Группы инструментов</span><code>' + esc(pstr(base) + '.aside.groups') + '</code></div>' +
                '<ul class="ed-groups">' + groups + '</ul>' +
                '<button type="button" class="ed-add ed-add--sm" data-action="add" data-path="' + esc(JSON.stringify(base.concat(['aside', 'groups']))) + '" data-template="group">+ Добавить группу</button>' +
              '</div>' +
            '</aside>' +
          '</div>' +
        '</div>' +
      '</section>';
  }

  /* ---------- секция SERVICES ---------- */

  function renderServices(s, i) {
    var base = ['sections', i];
    var tone = design('sectionTone.' + s.id, 'green');
    var items = s.items || [];
    var cards = items.map(function (item, ii) {
      var ip = base.concat(['items', ii]);
      var tags = (item.tags || []).map(function (tag, ti) {
        var tp = ip.concat(['tags', ti]);
        var loc = isLocVal(tag);
        var tv = loc ? tag[state.lang] : tag;
        var missing = loc && (tv === undefined || tv === null);
        return '<li class="ed-chip">' +
          '<span class="ed-mark' + (loc ? ' ed-mark--loc' : '') + '" title="' + (loc ? 'Переводится' : 'Одинаково для всех языков') + '">' + (loc ? 'A/Я' : 'A') + '</span>' +
          '<input type="text" class="ed-chip-inp"' + bindAttr(tp, (loc ? 'data-lang="' + esc(state.lang) + '" ' : '') + 'data-autow="1"') +
            ' value="' + esc(missing ? '' : (tv == null ? '' : tv)) + '" placeholder="' + esc(missing ? 'нет текста' : 'тег') + '" aria-label="Тег">' +
          '<button type="button" class="ed-x" data-action="remove" data-path="' + esc(JSON.stringify(ip.concat(['tags']))) + '" data-index="' + ti + '" title="Удалить тег" aria-label="Удалить тег">×</button>' +
          '</li>';
      }).join('');
      return '<li class="card ed-card">' +
        '<input type="number" class="card-num ed-card-num" data-path="' + esc(JSON.stringify(ip.concat(['num']))) + '" data-type="number" min="0" value="' + esc(item.num == null ? '' : item.num) + '" title="Номер карточки (num)" aria-label="Номер карточки">' +
        '<div class="ed-field ed-field--tight">' +
          '<div class="ed-label"><span>Иконка</span><code>' + esc(pstr(ip) + '.icon') + '</code></div>' +
          iconSelect(ip.concat(['icon']), item.icon) +
        '</div>' +
        '<div class="ed-field ed-field--tight">' +
          '<div class="ed-label"><span>Заголовок карточки (H3)</span><code>' + esc(pstr(ip) + '.title') + '</code></div>' +
          textField(ip.concat(['title']), item.title, { multi: true, cls: 'ed-h3', placeholder: 'Название услуги', aria: 'Заголовок услуги' }) +
        '</div>' +
        '<div class="ed-field ed-field--tight">' +
          '<div class="ed-label"><span>Описание</span><code>' + esc(pstr(ip) + '.text') + '</code></div>' +
          textField(ip.concat(['text']), item.text, { multi: true, cls: 'ed-p ed-p--sm', placeholder: 'Что входит в услугу', aria: 'Описание услуги' }) +
        '</div>' +
        '<div class="ed-field ed-field--tight">' +
          '<div class="ed-label"><span>Теги</span><code>' + esc(pstr(ip) + '.tags') + '</code></div>' +
          '<ul class="ed-chips">' + tags + '</ul>' +
          '<button type="button" class="ed-add ed-add--sm" data-action="add" data-path="' + esc(JSON.stringify(ip.concat(['tags']))) + '" data-template="plain">+ Добавить тег</button>' +
        '</div>' +
        '<div class="ed-item-tools">' + moveDel(base.concat(['items']), ii, items.length, 'Удалить карточку') + '</div>' +
        '</li>';
    }).join('');

    return '' +
      '<section id="' + esc(s.id) + '" class="section' + (tone === 'rose' ? ' section--rose' : '') + ' ed-section" data-tone="' + esc(tone) + '" aria-labelledby="' + esc(s.id) + '-title">' +
        '<div class="container">' +
          secBar(s, i, false) + navField(s, i) + kickerHead(s, i) +
          '<ul class="cards ed-cards">' + cards + '</ul>' +
          '<div class="ed-collection-foot">' +
            '<button type="button" class="ed-add" data-action="add" data-path="' + esc(JSON.stringify(base.concat(['items']))) + '" data-template="service">+ Добавить карточку услуги</button>' +
          '</div>' +
        '</div>' +
      '</section>';
  }

  /* ---------- секция PROJECTS ---------- */

  function renderProjects(s, i) {
    var base = ['sections', i];
    var tone = design('sectionTone.' + s.id, 'green');
    var statuses = s.statuses || {};
    var industries = s.industries || {};
    var statusKeys = Object.keys(statuses);
    var industryKeys = Object.keys(industries);
    var items = s.items || [];

    var statusRows = statusKeys.map(function (key) {
      var labelVal = statuses[key] ? statuses[key].label : {};
      return '<div class="ed-dict-row">' +
        '<input type="text" class="ed-inp ed-inp--mono ed-key" data-key-rename="1" data-dict-path="' + esc(JSON.stringify(base.concat(['statuses']))) + '" data-old-key="' + esc(key) + '" value="' + esc(key) + '" placeholder="ключ" title="Ключ статуса (латиница)" aria-label="Ключ статуса">' +
        textField(base.concat(['statuses', key, 'label']), labelVal, { placeholder: 'Название статуса', aria: 'Название статуса' }) +
        '<button type="button" class="ed-x ed-x--bordered" data-action="dict-remove" data-dict="statuses" data-section="' + i + '" data-key="' + esc(key) + '" title="Удалить статус" aria-label="Удалить статус">×</button>' +
        '</div>';
    }).join('');

    var industryRows = industryKeys.map(function (key) {
      return '<div class="ed-dict-row">' +
        '<input type="text" class="ed-inp ed-inp--mono ed-key" data-key-rename="1" data-dict-path="' + esc(JSON.stringify(base.concat(['industries']))) + '" data-old-key="' + esc(key) + '" value="' + esc(key) + '" placeholder="ключ" title="Ключ отрасли (латиница)" aria-label="Ключ отрасли">' +
        textField(base.concat(['industries', key]), industries[key], { placeholder: 'Название отрасли', aria: 'Название отрасли' }) +
        '<button type="button" class="ed-x ed-x--bordered" data-action="dict-remove" data-dict="industries" data-section="' + i + '" data-key="' + esc(key) + '" title="Удалить отрасль" aria-label="Удалить отрасль">×</button>' +
        '</div>';
    }).join('');

    var projectsHtml = items.map(function (item, ii) {
      var ip = base.concat(['items', ii]);
      var style = design('statusStyles.' + item.status, {}) || {};
      var statusOptions = statusKeys.map(function (k) {
        var lbl = statuses[k] && statuses[k].label ? deref(statuses[k].label, state.lang) : '';
        return { value: k, label: (lbl || k) + ' · ' + k };
      });
      if (statusOptions.every(function (o) { return o.value !== item.status; })) {
        statusOptions.unshift({ value: item.status == null ? '' : item.status, label: (item.status || '—') + ' (нет в справочнике)' });
      }
      var industryOptions = industryKeys.map(function (k) {
        var lbl = deref(industries[k], state.lang);
        return { value: k, label: (lbl || k) + ' · ' + k };
      });
      if (industryOptions.every(function (o) { return o.value !== item.industry; })) {
        industryOptions.unshift({ value: item.industry == null ? '' : item.industry, label: (item.industry || '—') + ' (нет в справочнике)' });
      }
      var tags = (item.tags || []).map(function (tag, ti) {
        var tp = ip.concat(['tags', ti]);
        var loc = isLocVal(tag);
        var tv = loc ? tag[state.lang] : tag;
        var missing = loc && (tv === undefined || tv === null);
        return '<li class="ed-chip">' +
          '<span class="ed-mark' + (loc ? ' ed-mark--loc' : '') + '" title="' + (loc ? 'Переводится' : 'Одинаково для всех языков') + '">' + (loc ? 'A/Я' : 'A') + '</span>' +
          '<input type="text" class="ed-chip-inp"' + bindAttr(tp, (loc ? 'data-lang="' + esc(state.lang) + '" ' : '') + 'data-autow="1"') +
            ' value="' + esc(missing ? '' : (tv == null ? '' : tv)) + '" placeholder="' + esc(missing ? 'нет текста' : 'технология') + '" aria-label="Тег технологии">' +
          '<button type="button" class="ed-x" data-action="remove" data-path="' + esc(JSON.stringify(ip.concat(['tags']))) + '" data-index="' + ti + '" title="Удалить тег" aria-label="Удалить тег">×</button>' +
          '</li>';
      }).join('');

      return '<li class="project ed-project' + (style.dot === true ? ' is-current' : '') + '">' +
        '<div class="project-info">' +
          '<div class="ed-project-head">' +
            '<div class="ed-mini-field ed-mini-field--num"><span>№</span>' +
              '<input type="number" class="ed-inp ed-kick-num" data-path="' + esc(JSON.stringify(ip.concat(['num']))) + '" data-type="number" min="0" value="' + esc(item.num == null ? '' : item.num) + '" aria-label="Номер проекта">' +
            '</div>' +
            '<div class="ed-mini-field ed-mini-field--grow"><span>Отрасль (тег над названием)</span>' +
              sel(ip.concat(['industry']), item.industry, industryOptions, { cls: 'ed-inp--tag', rerender: true, aria: 'Отрасль проекта' }) +
            '</div>' +
          '</div>' +
          field('Название проекта (H3)',
            inp(ip.concat(['title']), item.title == null ? '' : item.title, { cls: 'ed-inp--proj-title ed-autow', autow: true, placeholder: 'Название проекта', aria: 'Название проекта' }),
            pstr(ip) + '.title') +
          field('Длительность (строка рядом со статусом)',
            textField(ip.concat(['duration']), item.duration, { cls: 'ed-inp--meta ed-autow', autow: true, placeholder: 'напр. 6 місяців', aria: 'Длительность проекта' }),
            pstr(ip) + '.duration') +
          field('Статус',
            '<div class="ed-status-pick ed-status-pick--' + esc(style.tone || 'done') + '">' +
              (style.dot === true ? '<span class="dot" aria-hidden="true"></span>' : '') +
              sel(ip.concat(['status']), item.status, statusOptions, { cls: 'ed-inp--status-sel', rerender: true, aria: 'Статус проекта' }) +
            '</div>',
            pstr(ip) + '.status') +
        '</div>' +
        '<div class="project-body">' +
          field('Описание проекта',
            textField(ip.concat(['text']), item.text, { multi: true, cls: 'ed-p ed-p--sm', placeholder: 'Что делалось в проекте', aria: 'Описание проекта' }),
            pstr(ip) + '.text') +
          '<div class="ed-field ed-field--tight">' +
            '<div class="ed-label"><span>Технологии (теги)</span><code>' + esc(pstr(ip) + '.tags') + '</code></div>' +
            '<ul class="ed-chips ed-chips--green">' + tags + '</ul>' +
            '<button type="button" class="ed-add ed-add--sm" data-action="add" data-path="' + esc(JSON.stringify(ip.concat(['tags']))) + '" data-template="plain">+ Добавить тег</button>' +
          '</div>' +
          field('Результат проекта',
            textField(ip.concat(['result']), item.result, { multi: true, cls: 'ed-p ed-p--sm', placeholder: 'Что изменилось благодаря работе', aria: 'Результат проекта' }),
            pstr(ip) + '.result') +
          '<div class="ed-item-tools">' + moveDel(base.concat(['items']), ii, items.length, 'Удалить проект') + '</div>' +
        '</div>' +
        '</li>';
    }).join('');

    return '' +
      '<section id="' + esc(s.id) + '" class="section' + (tone === 'rose' ? ' section--rose' : '') + ' ed-section" data-tone="' + esc(tone) + '" aria-labelledby="' + esc(s.id) + '-title">' +
        '<div class="container">' +
          secBar(s, i, false) + navField(s, i) + kickerHead(s, i) +
          field('Примечание под заголовком (note)',
            textField(base.concat(['note']), s.note, { multi: true, cls: 'ed-p ed-p--sm', placeholder: 'Например: названия и данные вымышлены', aria: 'Примечание секции' }),
            pstr(base) + '.note') +
          field('Подпись слова «Результат» у проектов',
            textField(base.concat(['labels', 'result']), s.labels && s.labels.result, { cls: 'ed-inp--menu', autow: true, placeholder: 'Результат', aria: 'Подпись результата' }),
            pstr(base) + '.labels.result') +
          '<details class="ed-subpanel"><summary>Справочники секции: статусы и отрасли <code>statuses · industries</code></summary>' +
            '<div class="ed-subpanel-body">' +
              '<div class="ed-dict">' +
                '<div class="ed-dict-title"><span>Статусы проектов</span><code>' + esc(pstr(base) + '.statuses') + '</code></div>' +
                statusRows +
                '<button type="button" class="ed-add ed-add--sm" data-action="dict-add" data-dict="statuses" data-section="' + i + '">+ Добавить статус</button>' +
                '<p class="ed-hint">Цвет и точка статуса берутся из design.json → statusStyles. Статус без стиля выглядит как «done».</p>' +
              '</div>' +
              '<div class="ed-dict">' +
                '<div class="ed-dict-title"><span>Отрасли проектов</span><code>' + esc(pstr(base) + '.industries') + '</code></div>' +
                industryRows +
                '<button type="button" class="ed-add ed-add--sm" data-action="dict-add" data-dict="industries" data-section="' + i + '">+ Добавить отрасль</button>' +
              '</div>' +
            '</div>' +
          '</details>' +
          '<ol class="projects ed-projects">' + projectsHtml + '</ol>' +
          '<div class="ed-collection-foot">' +
            '<button type="button" class="ed-add" data-action="add" data-path="' + esc(JSON.stringify(base.concat(['items']))) + '" data-template="project">+ Добавить проект</button>' +
          '</div>' +
        '</div>' +
      '</section>';
  }

  /* ---------- секция CONTACTS ---------- */

  function renderContacts(s, i) {
    var base = ['sections', i];
    var tone = design('sectionTone.' + s.id, 'green');
    var channels = s.channels || [];
    var action = s.action || { label: {}, channel: '' };
    var channelOptions = channels.map(function (ch) {
      var lbl = ch.label ? deref(ch.label, state.lang) : '';
      return { value: ch.id, label: (lbl || ch.id) + ' — ' + (ch.value || '') + ' [' + ch.id + ']' };
    });
    if (channelOptions.every(function (o) { return o.value !== action.channel; })) {
      channelOptions.unshift({ value: action.channel || '', label: action.channel ? action.channel + ' (нет в списке каналов)' : '— не выбран —' });
    }
    var kindOptions = [
      { value: 'email', label: 'email — mailto:' },
      { value: 'phone', label: 'phone — tel:' },
      { value: 'url', label: 'url — обычная ссылка' }
    ];

    var rows = channels.map(function (ch, ci) {
      var cp = base.concat(['channels', ci]);
      var kinds = kindOptions.slice();
      if (kinds.every(function (k) { return k.value !== ch.kind; })) {
        kinds.push({ value: ch.kind || '', label: ch.kind || '— не указан —' });
      }
      var hrefPlaceholder = ch.kind === 'email' ? 'пусто → mailto:' + (ch.value || '')
        : ch.kind === 'phone' ? 'пусто → tel:' + String(ch.value || '').replace(/[^+\d]/g, '')
        : 'https://…';
      return '<li class="ed-channel">' +
        '<div class="ed-channel-main">' +
          '<div class="ed-mini-field ed-mini-field--label"><span>Подпись слева</span>' +
            textField(cp.concat(['label']), ch.label, { cls: 'ed-inp--contact-k', placeholder: 'Email', aria: 'Подпись канала' }) +
          '</div>' +
          '<div class="ed-mini-field ed-mini-field--grow"><span>Значение (видно на странице)</span>' +
            inp(cp.concat(['value']), ch.value == null ? '' : ch.value, { cls: 'ed-inp--contact-v', placeholder: 'olena@example.com', aria: 'Значение канала' }) +
          '</div>' +
        '</div>' +
        '<div class="ed-channel-sub">' +
          '<label class="ed-mini-field"><span>id (якорь для кнопки)</span>' +
            '<input type="text" class="ed-inp ed-inp--mono ed-key" data-channel-id="1" data-section="' + i + '" data-index="' + ci + '" value="' + esc(ch.id || '') + '" aria-label="id канала">' +
          '</label>' +
          '<label class="ed-mini-field"><span>Тип (kind)</span>' +
            sel(cp.concat(['kind']), ch.kind || 'url', kinds, { rerender: true, cls: 'ed-inp--mono', aria: 'Тип канала' }) +
          '</label>' +
          '<label class="ed-mini-field ed-mini-field--grow"><span>Ссылка (href) — пусто = собрать из kind и значения</span>' +
            inp(cp.concat(['href']), ch.href == null ? '' : ch.href, { cls: 'ed-inp--mono', placeholder: hrefPlaceholder, optional: true, aria: 'Ссылка канала' }) +
          '</label>' +
          '<span class="ed-channel-tools">' + moveDel(base.concat(['channels']), ci, channels.length, 'Удалить') + '</span>' +
        '</div>' +
        '</li>';
    }).join('');

    return '' +
      '<section id="' + esc(s.id) + '" class="section' + (tone === 'rose' ? ' section--rose' : '') + ' ed-section" data-tone="' + esc(tone) + '" aria-labelledby="' + esc(s.id) + '-title">' +
        '<div class="container">' +
          secBar(s, i, false) + navField(s, i) + kickerHead(s, i) +
          '<div class="contact-grid">' +
            '<div class="contact-copy">' +
              field('Лид-текст блока контактов',
                textField(base.concat(['lead']), s.lead, { multi: true, cls: 'ed-p', placeholder: 'Например: напишите мне', aria: 'Лид-текст контактов' }),
                pstr(base) + '.lead') +
              field('Текст основной кнопки',
                '<div class="btn primary ed-btn ed-btn--static">' +
                  textField(base.concat(['action', 'label']), action.label, { cls: 'ed-btn-inp', autow: true, placeholder: 'Написать письмо', aria: 'Текст основной кнопки' }) +
                '</div>',
                pstr(base) + '.action.label') +
              field('Канал основной кнопки',
                sel(base.concat(['action', 'channel']), action.channel, channelOptions, { aria: 'Канал основной кнопки' }) +
                '<p class="ed-hint">Кнопка ведёт на канал с этим id из списка справа.</p>',
                pstr(base) + '.action.channel') +
            '</div>' +
            '<div>' +
              '<div class="ed-field">' +
                '<div class="ed-label"><span>Каналы связи</span><code>' + esc(pstr(base) + '.channels') + '</code></div>' +
                '<ul class="contact-list ed-contact-list">' + rows + '</ul>' +
                '<button type="button" class="ed-add ed-add--sm" data-action="add" data-path="' + esc(JSON.stringify(base.concat(['channels']))) + '" data-template="channel">+ Добавить канал связи</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</section>';
  }

  /* ---------- неизвестная секция ---------- */

  function renderUnknownSection(s, i) {
    return '<section id="' + esc(s.id) + '" class="section ed-section" data-tone="green">' +
      '<div class="container">' + secBar(s, i, false) +
        '<div class="panel ed-panel">' +
          '<p class="ed-hint">Неизвестный тип секции «' + esc(s.type) + '» — редактор не раскладывает его по полям. Можно поправить JSON секции вручную (применится по уходу из поля).</p>' +
          '<textarea class="ed-inp ed-ta ed-raw" rows="10" spellcheck="false" data-raw-section="' + i + '" aria-label="JSON секции">' + esc(JSON.stringify(s, null, 2)) + '</textarea>' +
        '</div>' +
      '</div></section>';
  }

  /* ---------- шапка визитки (превью + правка) ---------- */

  function siteHeaderHtml() {
    var c = state.data;
    var navItems = c.sections.filter(function (s) { return s.nav; }).map(function (s) {
      return '<li><a href="#' + esc(s.id) + '">' + esc(deref(s.nav, state.lang)) + '</a></li>';
    }).join('');
    var langButtons = c.meta.languages.map(function (l) {
      return '<button type="button" tabindex="-1" aria-pressed="' + (l.code === state.lang) + '">' + esc(l.label || l.code) + '</button>';
    }).join('');
    var sl = (c.chrome && c.chrome.skipLink) || null;

    return '' +
      '<header class="site-header ed-site-header" id="ed-site-header">' +
        '<div class="container bar">' +
          '<div class="brand ed-brand">' +
            '<span class="brand-mark ed-brand-mark">' +
              textField(['brand', 'mark'], c.brand.mark, { cls: 'ed-inp--brand-mark', placeholder: 'АБ', aria: 'Монограмма логотипа' }) +
            '</span>' +
            '<span class="brand-name ed-brand-name">' +
              textField(['brand', 'name'], c.brand.name, { cls: 'ed-inp--brand-name', autow: true, placeholder: 'Имя и фамилия', aria: 'Имя в шапке' }) +
            '</span>' +
          '</div>' +
          '<nav aria-label="' + esc(deref(c.meta.a11y.navLabel, state.lang)) + '">' +
            '<ul class="nav ed-nav">' + (navItems || '<li class="ed-nav-empty">меню пустое</li>') + '</ul>' +
          '</nav>' +
          '<div class="lang ed-lang-preview" aria-hidden="true" data-active="' + esc(state.lang) + '">' + langButtons + '</div>' +
        '</div>' +
        '<div class="container ed-header-extra">' +
          '<p class="ed-header-note">Шапка визитки. Клик по пункту меню прокрутит к нужной секции ниже. Тексты пунктов меню правятся в самих секциях — поле «Пункт меню в шапке».</p>' +
          '<div class="ed-grid-3">' +
            field('Ссылка логотипа',
              inp(['brand', 'href'], c.brand.href == null ? '' : c.brand.href, { cls: 'ed-inp--mono', placeholder: '#top', aria: 'Ссылка логотипа' }),
              'brand.href') +
            (sl ? field('Ссылка «перейти к содержимому»',
              inp(['chrome', 'skipLink', 'href'], sl.href == null ? '' : sl.href, { cls: 'ed-inp--mono', placeholder: '#main', aria: 'Ссылка skip link' }),
              'chrome.skipLink.href') : '') +
            (sl ? field('Текст «перейти к содержимому» (виден при Tab)',
              textField(['chrome', 'skipLink', 'label'], sl.label, { placeholder: 'Перейти до змісту', aria: 'Текст skip link' }),
              'chrome.skipLink.label') : '') +
          '</div>' +
        '</div>' +
      '</header>';
  }

  /* ---------- служебные данные (meta) ---------- */

  function renderMeta() {
    var c = state.data;
    var m = c.meta;
    var langRows = m.languages.map(function (l, li) {
      return '<div class="ed-langrow">' +
        '<label class="ed-mini-field"><span>Код языка</span>' +
          '<input type="text" class="ed-inp ed-inp--mono" data-lang-code="' + li + '" value="' + esc(l.code) + '" aria-label="Код языка">' +
        '</label>' +
        '<label class="ed-mini-field"><span>Подпись кнопки</span>' +
          inp(['meta', 'languages', li, 'label'], l.label == null ? '' : l.label, { placeholder: 'UA', aria: 'Подпись языка' }) +
        '</label>' +
        '<label class="ed-mini-field"><span>htmlLang для &lt;html lang&gt;</span>' +
          inp(['meta', 'languages', li, 'htmlLang'], l.htmlLang == null ? '' : l.htmlLang, { cls: 'ed-inp--mono', placeholder: 'uk', aria: 'htmlLang' }) +
        '</label>' +
        '<button type="button" class="ed-x ed-x--bordered ed-langrow-x" data-action="remove-language" data-index="' + li + '" title="Удалить язык из списка" aria-label="Удалить язык">×</button>' +
        '</div>';
    }).join('');

    var defaultOptions = m.languages.map(function (l) {
      return { value: l.code, label: (l.label || l.code) + ' (' + l.code + ')' };
    });
    if (defaultOptions.every(function (o) { return o.value !== m.defaultLanguage; })) {
      defaultOptions.unshift({ value: m.defaultLanguage || '', label: (m.defaultLanguage || '—') + ' (нет в списке)' });
    }

    var legacy = m.legacyLanguageCodes || {};
    var legacyRows = Object.keys(legacy).map(function (key) {
      return '<div class="ed-dict-row ed-dict-row--legacy">' +
        '<input type="text" class="ed-inp ed-inp--mono ed-key" data-key-rename="1" data-dict-path="' + esc(JSON.stringify(['meta', 'legacyLanguageCodes'])) + '" data-old-key="' + esc(key) + '" value="' + esc(key) + '" placeholder="старый код" aria-label="Старый код языка">' +
        '<span class="ed-arrow" aria-hidden="true">→</span>' +
        inp(['meta', 'legacyLanguageCodes', key], legacy[key], { cls: 'ed-inp--mono', placeholder: 'ua', aria: 'Новый код языка' }) +
        '<button type="button" class="ed-x ed-x--bordered" data-action="legacy-remove" data-key="' + esc(key) + '" title="Удалить соответствие" aria-label="Удалить соответствие">×</button>' +
        '</div>';
    }).join('');

    var seo = m.seo || {};
    var a11y = m.a11y || {};

    return '' +
      '<details class="ed-meta"' + (state.metaOpen ? ' open' : '') + '>' +
        '<summary>' +
          '<span class="ed-meta-ico" aria-hidden="true">i</span>' +
          '<span>Служебные данные визитки</span>' +
          '<span class="ed-meta-sub">SEO, языки, доступность · в макете ниже напрямую не видны</span>' +
          '<code>meta</code>' +
        '</summary>' +
        '<div class="ed-meta-body">' +
          '<div class="ed-meta-group">' +
            '<h3 class="ed-meta-title">Вкладка браузера и поиск (SEO)</h3>' +
            '<div class="ed-grid-2">' +
              field('Title вкладки браузера',
                textField(['meta', 'seo', 'title'], seo.title, { placeholder: 'Имя — специализация', aria: 'SEO title' }),
                'meta.seo.title') +
              field('Описание для поисковиков (description)',
                textField(['meta', 'seo', 'description'], seo.description, { multi: true, placeholder: 'Краткое описание страницы', aria: 'SEO description' }),
                'meta.seo.description') +
            '</div>' +
            '<div class="ed-grid-3">' +
              field('Цвет темы браузера (themeColor)',
                '<span class="ed-color-wrap">' + inp(['meta', 'seo', 'themeColor'], seo.themeColor == null ? '' : seo.themeColor, { cls: 'ed-inp--mono', color: true, placeholder: '#0d271c', aria: 'themeColor' }) + '<i class="ed-swatch" style="background:' + esc(seo.themeColor || 'transparent') + '"></i></span>',
                'meta.seo.themeColor') +
              field('Фавиконка (favicon)',
                inp(['meta', 'seo', 'favicon'], seo.favicon == null ? '' : seo.favicon, { cls: 'ed-inp--mono', placeholder: ICON_FILE, aria: 'favicon' }),
                'meta.seo.favicon') +
              field('Версия данных (version)',
                inp(['meta', 'version'], m.version == null ? '' : m.version, { cls: 'ed-inp--mono', placeholder: '4.0.0', aria: 'version' }),
                'meta.version') +
            '</div>' +
          '</div>' +
          '<div class="ed-meta-group">' +
            '<h3 class="ed-meta-title">Языки страницы</h3>' +
            '<p class="ed-hint">Язык, который вы сейчас правите, переключается в верхней панели. Здесь — список языков визитки.</p>' +
            '<div class="ed-langrows">' + langRows + '</div>' +
            '<div class="ed-meta-actions">' +
              '<button type="button" class="ed-add ed-add--sm" data-action="add-language">+ Добавить язык</button>' +
              '<label class="ed-mini-field ed-mini-field--inline"><span>Язык по умолчанию</span>' +
                sel(['meta', 'defaultLanguage'], m.defaultLanguage, defaultOptions, { aria: 'Язык по умолчанию' }) +
              '</label>' +
            '</div>' +
            '<div class="ed-field ed-field--tight">' +
              '<div class="ed-label"><span>Старые коды языков — перенаправление из localStorage</span><code>meta.legacyLanguageCodes</code></div>' +
              (legacyRows ? '<div class="ed-dict-rows">' + legacyRows + '</div>' : '<p class="ed-hint">Не заданы.</p>') +
              '<button type="button" class="ed-add ed-add--sm" data-action="legacy-add">+ Добавить соответствие</button>' +
            '</div>' +
          '</div>' +
          '<div class="ed-meta-group">' +
            '<h3 class="ed-meta-title">Подписи для скринридеров (aria-label)</h3>' +
            '<div class="ed-grid-2">' +
              field('Навигация в шапке',
                textField(['meta', 'a11y', 'navLabel'], a11y.navLabel, { placeholder: 'Основна навігація', aria: 'navLabel' }),
                'meta.a11y.navLabel') +
              field('Группа переключателей языка',
                textField(['meta', 'a11y', 'languageGroupLabel'], a11y.languageGroupLabel, { placeholder: 'Мова', aria: 'languageGroupLabel' }),
                'meta.a11y.languageGroupLabel') +
              field('Панель стека в секции «О себе»',
                textField(['meta', 'a11y', 'stackPanelLabel'], a11y.stackPanelLabel, { placeholder: 'Інструменти та стек', aria: 'stackPanelLabel' }),
                'meta.a11y.stackPanelLabel') +
              field('Круг с фото в hero',
                textField(['meta', 'a11y', 'photoLabel'], a11y.photoLabel, { placeholder: 'Місце для фото', aria: 'photoLabel' }),
                'meta.a11y.photoLabel') +
            '</div>' +
          '</div>' +
        '</div>' +
      '</details>';
  }

  /* ---------- футер и финальный блок скачивания ---------- */

  function footerHtml() {
    var c = state.data;
    return '' +
      '<footer class="footer ed-footer">' +
        '<div class="container">' +
          '<div class="footer-inner ed-footer-inner">' +
            field('Правообладатель (© год + имя)',
              '<div class="ed-footer-holder"><span class="ed-foot-copy">© ' + new Date().getFullYear() + '</span>' +
                textField(['footer', 'holder'], c.footer.holder, { cls: 'ed-inp--holder', autow: true, placeholder: 'Имя владельца', aria: 'Правообладатель' }) +
              '</div>',
              'footer.holder') +
            field('Примечание справа',
              textField(['footer', 'note'], c.footer.note, { cls: 'ed-inp--footnote', autow: true, placeholder: 'Все права защищены', aria: 'Примечание в футере' }),
              'footer.note') +
          '</div>' +
        '</div>' +
      '</footer>';
  }

  function doneCard() {
    return '<div class="container">' +
      '<div class="ed-done">' +
        '<div>' +
          '<h3>Готово? Заберите обновлённый JSON</h3>' +
          '<p>Кнопка «Скачать JSON» сохранит файл <code>' + esc(state.fileName) + '</code> с вашими правками. Замените им старый файл в папке проекта — визитка подхватит изменения.</p>' +
        '</div>' +
        '<div class="ed-done-actions">' +
          '<button type="button" class="btn ghost ed-done-ghost" data-action="load-json">Загрузить другой файл</button>' +
          '<button type="button" class="btn primary ed-done-primary" data-action="download-json">Скачать ' + esc(state.fileName) + '</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  /* ---------- панель добавления секций ---------- */

  function addSectionPanel() {
    var types = [
      ['about', 'О себе · about'],
      ['services', 'Услуги · services'],
      ['projects', 'Проекты · projects'],
      ['contacts', 'Контакты · contacts'],
      ['hero', 'Первый экран · hero']
    ];
    return '<div class="container">' +
      '<div class="ed-add-section">' +
        '<span class="ed-add-section-title">Добавить новую секцию в конец страницы</span>' +
        '<div class="ed-add-section-btns">' + types.map(function (t) {
          return '<button type="button" class="ed-add" data-action="add-section" data-type="' + t[0] + '">+ ' + esc(t[1]) + '</button>';
        }).join('') + '</div>' +
      '</div>' +
    '</div>';
  }

  /* ---------- сборка макета редактора ---------- */

  function renderSection(s, i) {
    switch (s.type) {
      case 'hero': return renderHero(s, i);
      case 'about': return renderAbout(s, i);
      case 'services': return renderServices(s, i);
      case 'projects': return renderProjects(s, i);
      case 'contacts': return renderContacts(s, i);
      default: return renderUnknownSection(s, i);
    }
  }

  function renderCrash(err) {
    return '<div class="container ed-crash-wrap"><div class="panel ed-crash">' +
      '<h2>Не удалось показать файл в редакторе</h2>' +
      '<p>Структура файла отличается от ожидаемой: <code>' + esc(err && err.message ? err.message : String(err)) + '</code></p>' +
      '<p>Проверьте JSON или загрузите другой файл.</p>' +
      '<button type="button" class="btn primary ed-done-primary" data-action="load-json">Загрузить другой файл</button>' +
      '</div></div>';
  }

  function canvasHtml() {
    var c = state.data;
    var sectionsHtml = c.sections.map(function (s, i) { return renderSection(s, i); }).join('');
    return '' +
      '<div id="ed-header-slot">' + siteHeaderHtml() + '</div>' +
      renderMeta() +
      '<main id="main" class="ed-main">' +
        sectionsHtml +
        addSectionPanel() +
      '</main>' +
      '<div id="ed-footer-slot">' + footerHtml() + '</div>' +
      doneCard();
  }

  function renderIntro() {
    return '' +
      '<section class="hero ed-intro">' +
        '<span class="hero-glow glow-1" aria-hidden="true"></span>' +
        '<span class="hero-glow glow-2" aria-hidden="true"></span>' +
        '<div class="container ed-intro-inner">' +
          '<p class="eyebrow">' + esc(CONTENT_FILE) + ' · редактор</p>' +
          '<h1>Редактор <span class="ed-accent">визитки</span></h1>' +
          '<p class="lead ed-intro-lead">Загрузите файл с данными, правьте тексты и коллекции прямо на макете визитки, затем скачайте обновлённый JSON.</p>' +
          '<ol class="ed-steps">' +
            '<li class="ed-step"><span class="ed-step-num">01</span><strong>Загрузите JSON</strong><span>Нажмите кнопку ниже и выберите <code>' + esc(CONTENT_FILE) + '</code> из папки проекта — или перетащите файл в окно.</span></li>' +
            '<li class="ed-step"><span class="ed-step-num">02</span><strong>Правьте на макете</strong><span>Структура повторяет визитку: видно, какой блок страницы меняется. Язык текста переключается в верхней панели.</span></li>' +
            '<li class="ed-step"><span class="ed-step-num">03</span><strong>Скачайте новый JSON</strong><span>Кнопка «Скачать JSON» появится вверху и внизу. Замените им файл <code>' + esc(CONTENT_FILE) + '</code> в проекте.</span></li>' +
          '</ol>' +
          '<div class="ed-drop" id="ed-drop">' +
            '<button type="button" class="btn primary ed-bigbtn" data-action="load-json">Загрузить JSON с данными</button>' +
            '<p class="ed-drop-hint">или перетащите <code>' + esc(CONTENT_FILE) + '</code> сюда · файл читается и сохраняется только в вашем браузере, без отправки в сеть</p>' +
          '</div>' +
          (state.loadError
            ? '<div class="ed-error" role="alert"><strong>Не удалось загрузить файл.</strong><span>' + esc(state.loadError) + '</span></div>'
            : '') +
          '<p class="ed-intro-foot">Файл данных лежит в корне проекта рядом с <code>' + esc(PAGE_FILE) + '</code>. <a href="' + esc(PAGE_FILE) + '">Открыть визитку →</a></p>' +
        '</div>' +
      '</section>';
  }

  function toolbarHtml() {
    var loaded = !!state.data;
    var dirty = loaded && isDirty();
    var status = !loaded ? 'JSON не загружен' : state.fileName + (dirty ? ' · есть правки' : ' · без изменений');
    var langBtns = '';
    if (loaded) {
      langBtns = '<div class="ed-lang" role="group" aria-label="Язык редактируемого текста" title="Какой язык текстов показывать и править">' +
        state.data.meta.languages.map(function (l) {
          return '<button type="button" data-action="set-lang" data-lang="' + esc(l.code) + '" aria-pressed="' + (l.code === state.lang) + '">' + esc(l.label || l.code) + '</button>';
        }).join('') +
        '</div>';
    }
    return '' +
      '<header class="ed-bar">' +
        '<div class="container ed-bar-inner">' +
          '<a class="ed-bar-brand" href="' + esc(PAGE_FILE) + '" title="Открыть саму визитку">' +
            '<img src="' + esc(ICON_FILE) + '" alt="" width="26" height="26">' +
            '<span class="ed-bar-title">Редактор визитки</span>' +
          '</a>' +
          '<span class="ed-status' + (dirty ? ' is-dirty' : '') + '" id="ed-status"><i aria-hidden="true"></i><span>' + esc(status) + '</span></span>' +
          '<div class="ed-bar-tools">' +
            langBtns +
            (loaded
              ? '<button type="button" class="ed-tbtn ed-tbtn--icon" data-action="undo" id="ed-undo"' + (state.undo.length ? '' : ' disabled') + ' title="Отменить (Ctrl+Z)" aria-label="Отменить">↶</button>' +
                '<button type="button" class="ed-tbtn ed-tbtn--icon" data-action="redo" id="ed-redo"' + (state.redo.length ? '' : ' disabled') + ' title="Повторить (Ctrl+Y)" aria-label="Повторить">↷</button>'
              : '') +
            '<button type="button" class="ed-tbtn ed-tbtn--load" data-action="load-json">' + (loaded ? 'Загрузить другой JSON' : 'Загрузить JSON') + '</button>' +
            '<button type="button" class="ed-tbtn ed-tbtn--save" data-action="download-json" id="ed-download"' + (loaded ? '' : ' disabled') + ' title="' + (loaded ? 'Скачать обновлённый ' + esc(state.fileName) : 'Сначала загрузите JSON') + '">Скачать JSON</button>' +
          '</div>' +
        '</div>' +
      '</header>';
  }

  function grow(el) {
    if (!el || el.tagName !== 'TEXTAREA') return;
    el.style.height = 'auto';
    el.style.height = Math.max(el.scrollHeight, 34) + 'px';
  }
  function growAll(root) {
    Array.prototype.forEach.call(root.querySelectorAll('textarea.ed-auto'), grow);
  }

  function autow(el) {
    if (!el || el.tagName !== 'INPUT') return;
    if (!measureCtx) measureCtx = document.createElement('canvas').getContext('2d');
    var cs = window.getComputedStyle(el);
    measureCtx.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
    var text = el.value || el.placeholder || '';
    var spacing = parseFloat(cs.letterSpacing) || 0;
    var w = measureCtx.measureText(text).width + spacing * text.length +
      (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0) +
      (parseFloat(cs.borderLeftWidth) || 0) + (parseFloat(cs.borderRightWidth) || 0) + 2;
    el.style.width = Math.ceil(w) + 'px';
  }
  function autowAll(root) {
    Array.prototype.forEach.call(root.querySelectorAll('[data-autow]'), autow);
  }

  function render(opts) {
    opts = opts || {};
    var scrollY = opts.keepScroll ? window.pageYOffset : 0;
    var body;
    if (!state.data) {
      body = renderIntro();
    } else {
      try {
        body = canvasHtml();
      } catch (err) {
        body = renderCrash(err);
      }
    }
    app.innerHTML = toolbarHtml() + body;
    growAll(app);
    autowAll(app);
    if (opts.keepScroll) window.scrollTo(0, scrollY);
  }

  function ensureLang() {
    if (!state.data) return;
    var codes = langCodes();
    if (codes.indexOf(state.lang) === -1) {
      var def = state.data.meta && state.data.meta.defaultLanguage;
      state.lang = def && codes.indexOf(def) !== -1 ? def : (codes[0] || 'ua');
    }
  }

  function updateToolbarStates() {
    if (!state.data) return;
    var st = document.getElementById('ed-status');
    if (st) {
      var dirty = isDirty();
      st.classList.toggle('is-dirty', dirty);
      var span = st.querySelector('span');
      if (span) span.textContent = state.fileName + (dirty ? ' · есть правки' : ' · без изменений');
    }
    var u = document.getElementById('ed-undo');
    if (u) u.disabled = !state.undo.length;
    var r = document.getElementById('ed-redo');
    if (r) r.disabled = !state.redo.length;
  }

  /* ---------- история и правки ---------- */

  function pushHistory() {
    state.undo.push(JSON.stringify(state.data));
    if (state.undo.length > 80) state.undo.shift();
    state.redo.length = 0;
    state.editBase = null;
    state.editPushed = false;
  }

  function rememberEdit() {
    if (state.editPushed) return;
    var base = state.editBase || JSON.stringify(state.data);
    state.undo.push(base);
    if (state.undo.length > 80) state.undo.shift();
    state.redo.length = 0;
    state.editPushed = true;
    state.editBase = JSON.stringify(state.data);
  }

  function applyField(el) {
    var path;
    try { path = JSON.parse(el.getAttribute('data-path')); } catch (e) { return; }
    if (!Array.isArray(path) || !path.length) return;
    var lang = el.getAttribute('data-lang');
    var isNum = el.getAttribute('data-type') === 'number';
    var val;
    if (isNum) {
      val = el.value === '' ? 0 : Number(el.value);
      if (!isFinite(val)) val = 0;
    } else {
      val = el.value;
    }
    var parent = ensureParent(path.slice(0, -1));
    var key = path[path.length - 1];
    if (lang) {
      if (parent[key] == null || typeof parent[key] !== 'object' || Array.isArray(parent[key]) || isRef(parent[key])) parent[key] = {};
      parent[key][lang] = val;
    } else if (el.hasAttribute('data-optional')) {
      if (val === '') delete parent[key]; else parent[key] = val;
    } else {
      parent[key] = val;
    }
  }

  function refreshHeader() {
    var slot = document.getElementById('ed-header-slot');
    if (!slot || !state.data) return;
    slot.innerHTML = siteHeaderHtml();
    growAll(slot);
    autowAll(slot);
  }

  function afterEdit(el) {
    updateToolbarStates();
    if (el.hasAttribute('data-color-preview')) {
      var sw = el.parentNode ? el.parentNode.querySelector('.ed-swatch') : null;
      if (sw) sw.style.background = el.value || 'transparent';
    }
    if (el.getAttribute('data-refresh') === 'header') refreshHeader();
  }

  function toast(message, opts) {
    opts = opts || {};
    if (!toastEl) return;
    toastEl.innerHTML = '<span>' + esc(message) + '</span>' +
      (opts.undo ? '<button type="button" class="ed-toast-btn" data-action="undo">Отменить</button>' : '');
    toastEl.classList.add('is-on');
    toastEl.classList.toggle('is-error', opts.type === 'error');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, opts.type === 'error' ? 4800 : 5200);
  }

  /* ---------- операции со структурой ---------- */

  function nextNum(arr) {
    var max = 0;
    arr.forEach(function (it) { if (it && typeof it.num === 'number' && it.num > max) max = it.num; });
    return max + 1;
  }

  function nextKickerNum() {
    var max = 0;
    state.data.sections.forEach(function (s) { if (s.kicker && typeof s.kicker.num === 'number' && s.kicker.num > max) max = s.kicker.num; });
    return max + 1;
  }

  function uniqueSectionId(base) {
    var ids = state.data.sections.map(function (s) { return s.id; });
    if (ids.indexOf(base) === -1) return base;
    var n = 2;
    while (ids.indexOf(base + '-' + n) !== -1) n++;
    return base + '-' + n;
  }

  function makeSectionTemplate(type) {
    var icons = Object.keys(design('icons', {}) || {});
    var images = Object.keys(design('images', {}) || {});
    var kicker = function () { return { num: nextKickerNum(), label: locEmpty() }; };
    if (type === 'hero') return {
      type: 'hero', id: 'hero', titleId: 'hero-title', status: { label: locEmpty() }, eyebrow: locEmpty(),
      title: locEmpty(), lead: locEmpty(), quickStack: [],
      actions: [{ label: locEmpty(), href: '#' }],
      portrait: { ariaLabel: locEmpty(), caption: locEmpty(), glyph: icons.indexOf('portrait') !== -1 ? 'portrait' : (icons[0] || ''), chips: [] },
      ticker: { items: [] }
    };
    if (type === 'about') return {
      type: 'about', id: 'about', nav: locEmpty(), kicker: kicker(), title: locEmpty(),
      body: { lead: locEmpty(), paragraphs: [locEmpty()] },
      floral: { motif: images[0] || '', title: locEmpty(), text: locEmpty() },
      aside: { title: locEmpty(), groups: [{ key: locEmpty(), tools: [] }] }
    };
    if (type === 'services') return {
      type: 'services', id: 'services', nav: locEmpty(), kicker: kicker(), title: locEmpty(),
      items: [{ num: 1, icon: icons.indexOf('beaker') !== -1 ? 'beaker' : (icons[0] || ''), title: locEmpty(), text: locEmpty(), tags: [] }]
    };
    if (type === 'projects') return {
      type: 'projects', id: 'projects', nav: locEmpty(), kicker: kicker(), title: locEmpty(), note: locEmpty(),
      labels: { result: locEmpty() },
      statuses: { done: { label: locEmpty() } },
      industries: { general: locEmpty() },
      items: [{ num: 1, title: '', industry: 'general', duration: locEmpty(), status: 'done', text: locEmpty(), tags: [], result: locEmpty() }]
    };
    if (type === 'contacts') return {
      type: 'contacts', id: 'contacts', nav: locEmpty(), kicker: kicker(), title: locEmpty(), lead: locEmpty(),
      action: { label: locEmpty(), channel: 'email' },
      channels: [{ id: 'email', kind: 'email', label: locEmpty(), value: '' }]
    };
    return null;
  }

  function addSection(type) {
    var tpl = makeSectionTemplate(type);
    if (!tpl) return;
    tpl.id = uniqueSectionId(tpl.id);
    if (tpl.type === 'hero') {
      var usedTitle = state.data.sections.some(function (s) { return s.titleId === tpl.titleId; });
      if (usedTitle) tpl.titleId = tpl.id + '-title';
    }
    pushHistory();
    state.data.sections.push(tpl);
    render({ keepScroll: true });
    var el = document.getElementById(tpl.id);
    if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    toast('Секция «' + tpl.id + '» добавлена в конец страницы — заполните поля');
  }

  function handleAdd(btn) {
    var path;
    try { path = JSON.parse(btn.getAttribute('data-path')); } catch (e) { return; }
    var arr = getPath(state.data, path);
    if (!Array.isArray(arr)) { toast('Коллекция не найдена в данных', { type: 'error' }); return; }
    var tpl = btn.getAttribute('data-template') || 'plain';
    var val;
    if (tpl === 'loc') {
      val = locEmpty();
    } else if (tpl === 'action') {
      val = { label: locEmpty(), href: '#' };
    } else if (tpl === 'chip') {
      var used = arr.map(function (c) { return Number(c && c.slot); });
      var slot = 1;
      for (var s = 1; s <= 3; s++) { if (used.indexOf(s) === -1) { slot = s; break; } }
      val = { slot: slot, label: '' };
    } else if (tpl === 'group') {
      val = { key: locEmpty(), tools: [] };
    } else if (tpl === 'service') {
      var icons = Object.keys(design('icons', {}) || {});
      val = { num: nextNum(arr), icon: icons[0] || '', title: locEmpty(), text: locEmpty(), tags: [] };
    } else if (tpl === 'project') {
      var sec = state.data.sections[path[1]] || {};
      var stKeys = Object.keys(sec.statuses || {});
      var inKeys = Object.keys(sec.industries || {});
      val = {
        num: nextNum(arr), title: '', industry: inKeys[0] || '', duration: locEmpty(),
        status: stKeys[0] || '', text: locEmpty(), tags: [], result: locEmpty()
      };
    } else if (tpl === 'channel') {
      var csec = state.data.sections[path[1]] || {};
      var ids = (csec.channels || []).map(function (c) { return c.id; });
      var n = 1;
      var cid = 'channel';
      while (ids.indexOf(cid) !== -1) { n++; cid = 'channel-' + n; }
      val = { id: cid, kind: 'url', label: locEmpty(), value: '' };
      if (csec.action && (!csec.action.channel || ids.indexOf(csec.action.channel) === -1)) csec.action.channel = cid;
    } else {
      val = '';
    }
    pushHistory();
    arr.push(val);
    render({ keepScroll: true });
  }

  function handleRemove(btn) {
    var path = JSON.parse(btn.getAttribute('data-path'));
    var arr = getPath(state.data, path);
    var idx = Number(btn.getAttribute('data-index'));
    if (!Array.isArray(arr) || idx < 0 || idx >= arr.length) return;
    pushHistory();
    arr.splice(idx, 1);
    render({ keepScroll: true });
    toast('Удалено', { undo: true });
  }

  function handleMove(btn) {
    var path = JSON.parse(btn.getAttribute('data-path'));
    var arr = getPath(state.data, path);
    var idx = Number(btn.getAttribute('data-index'));
    var dir = Number(btn.getAttribute('data-dir'));
    var j = idx + dir;
    if (!Array.isArray(arr) || idx < 0 || idx >= arr.length || j < 0 || j >= arr.length) return;
    pushHistory();
    var tmp = arr[idx];
    arr[idx] = arr[j];
    arr[j] = tmp;
    render({ keepScroll: true });
  }

  function handleDetachRef(btn) {
    var path = JSON.parse(btn.getAttribute('data-path'));
    var parent = getPath(state.data, path.slice(0, -1));
    var key = path[path.length - 1];
    if (!parent || !isRef(parent[key])) return;
    var refPath = parent[key].$ref;
    pushHistory();
    var loc = {};
    langCodes().forEach(function (code) { loc[code] = deref({ $ref: refPath }, code); });
    parent[key] = loc;
    render({ keepScroll: true });
    toast('Ссылка «' + refPath + '» заменена обычным текстом — теперь переводы можно править отдельно');
  }

  function changeSectionId(el) {
    var i = Number(el.getAttribute('data-sec-id'));
    var sec = state.data.sections[i];
    if (!sec) return;
    var oldId = sec.id;
    var next = String(el.value || '').trim();
    if (next === oldId) return;
    if (!/^[a-zA-Z][a-zA-Z0-9_-]*$/.test(next)) {
      toast('ID секции: латиница, цифры, «-» или «_», начинается с буквы', { type: 'error' });
      el.value = oldId;
      return;
    }
    if (state.data.sections.some(function (s, idx) { return idx !== i && s.id === next; })) {
      toast('Секция с ID «' + next + '» уже есть', { type: 'error' });
      el.value = oldId;
      return;
    }
    pushHistory();
    sec.id = next;
    render({ keepScroll: true });
    toast('ID секции изменён: «' + oldId + '» → «' + next + '»');
  }

  function renameDictKey(el) {
    var dictPath;
    try { dictPath = JSON.parse(el.getAttribute('data-dict-path')); } catch (e) { return; }
    var oldKey = el.getAttribute('data-old-key');
    var newKey = String(el.value || '').trim();
    if (newKey === oldKey) return;
    var dict = getPath(state.data, dictPath);
    if (!dict || typeof dict !== 'object') return;
    if (!/^[a-zA-Z0-9_-]+$/.test(newKey)) {
      toast('Ключ: латиница, цифры, «-» или «_», без пробелов', { type: 'error' });
      el.value = oldKey;
      return;
    }
    if (Object.prototype.hasOwnProperty.call(dict, newKey)) {
      toast('Ключ «' + newKey + '» уже занят', { type: 'error' });
      el.value = oldKey;
      return;
    }
    pushHistory();
    var rebuilt = {};
    Object.keys(dict).forEach(function (k) { rebuilt[k === oldKey ? newKey : k] = dict[k]; });
    var parent = getPath(state.data, dictPath.slice(0, -1));
    var prop = dictPath[dictPath.length - 1];
    if (parent) parent[prop] = rebuilt;
    var kind = prop;
    if (kind === 'statuses' || kind === 'industries') {
      var section = state.data.sections[dictPath[1]];
      if (section && Array.isArray(section.items)) {
        section.items.forEach(function (item) {
          if (kind === 'statuses' && item.status === oldKey) item.status = newKey;
          if (kind === 'industries' && item.industry === oldKey) item.industry = newKey;
        });
      }
    }
    render({ keepScroll: true });
    toast('Ключ «' + oldKey + '» → «' + newKey + '»' + (kind === 'statuses' || kind === 'industries' ? ' · ссылки в проектах обновлены' : ''));
  }

  function renameChannelId(el) {
    var si = Number(el.getAttribute('data-section'));
    var ci = Number(el.getAttribute('data-index'));
    var sec = state.data.sections[si];
    if (!sec || !Array.isArray(sec.channels)) return;
    var ch = sec.channels[ci];
    if (!ch) return;
    var oldId = ch.id;
    var next = String(el.value || '').trim();
    if (next === oldId) return;
    if (!/^[a-zA-Z0-9_-]+$/.test(next)) {
      toast('id канала: латиница, цифры, «-» или «_»', { type: 'error' });
      el.value = oldId;
      return;
    }
    if (sec.channels.some(function (c, idx) { return idx !== ci && c.id === next; })) {
      toast('Канал с id «' + next + '» уже есть', { type: 'error' });
      el.value = oldId;
      return;
    }
    pushHistory();
    ch.id = next;
    if (sec.action && sec.action.channel === oldId) sec.action.channel = next;
    render({ keepScroll: true });
    toast('id канала изменён: «' + oldId + '» → «' + next + '»');
  }

  function renameLocaleKeys(node, oldCode, newCode) {
    if (Array.isArray(node)) { node.forEach(function (item) { renameLocaleKeys(item, oldCode, newCode); }); return; }
    if (!node || typeof node !== 'object') return;
    if (typeof node.$ref === 'string') return;
    if (Object.prototype.hasOwnProperty.call(node, oldCode) && typeof node[oldCode] === 'string' &&
        !Object.prototype.hasOwnProperty.call(node, newCode)) {
      var keys = Object.keys(node);
      var snapshot = {};
      keys.forEach(function (k) { snapshot[k] = node[k]; });
      keys.forEach(function (k) { delete node[k]; });
      keys.forEach(function (k) { node[k === oldCode ? newCode : k] = snapshot[k]; });
    }
    Object.keys(node).forEach(function (k) {
      if (k === 'legacyLanguageCodes') return;
      if (node[k] && typeof node[k] === 'object') renameLocaleKeys(node[k], oldCode, newCode);
    });
  }

  function renameLangCode(el) {
    var idx = Number(el.getAttribute('data-lang-code'));
    var langs = state.data.meta.languages;
    var langObj = langs[idx];
    if (!langObj) return;
    var oldCode = langObj.code;
    var next = String(el.value || '').trim();
    if (next === oldCode) return;
    if (!/^[a-zA-Z][a-zA-Z0-9_-]*$/.test(next)) {
      toast('Код языка: латиница, цифры, «-» или «_», начинается с буквы', { type: 'error' });
      el.value = oldCode;
      return;
    }
    if (langs.some(function (l, i) { return i !== idx && l.code === next; })) {
      toast('Код языка «' + next + '» уже используется', { type: 'error' });
      el.value = oldCode;
      return;
    }
    pushHistory();
    renameLocaleKeys(state.data, oldCode, next);
    langObj.code = next;
    if (state.data.meta.defaultLanguage === oldCode) state.data.meta.defaultLanguage = next;
    var legacy = state.data.meta.legacyLanguageCodes;
    if (legacy && typeof legacy === 'object') {
      Object.keys(legacy).forEach(function (k) { if (legacy[k] === oldCode) legacy[k] = next; });
    }
    if (state.lang === oldCode) state.lang = next;
    render({ keepScroll: true });
    toast('Код языка изменён: «' + oldCode + '» → «' + next + '». Тексты на этом языке сохранены.');
  }

  function applyRawSection(el) {
    var i = Number(el.getAttribute('data-raw-section'));
    var parsed;
    try { parsed = JSON.parse(el.value); }
    catch (err) { toast('JSON не разобран: ' + err.message, { type: 'error' }); return; }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      toast('Секция должна быть JSON-объектом', { type: 'error' });
      return;
    }
    pushHistory();
    state.data.sections[i] = parsed;
    render({ keepScroll: true });
    toast('Секция обновлена из JSON');
  }

  function addLanguage() {
    var langs = state.data.meta.languages;
    var used = langs.map(function (l) { return l.code; });
    var code = 'xx';
    var n = 1;
    while (used.indexOf(code) !== -1) { n++; code = 'xx' + n; }
    pushHistory();
    langs.push({ code: code, label: code.toUpperCase(), htmlLang: code });
    render({ keepScroll: true });
    toast('Язык «' + code + '» добавлен. Укажите код, подпись и htmlLang; тексты для него вводятся в полях с пометкой «нет текста».');
  }

  function removeLanguage(index) {
    var langs = state.data.meta.languages;
    if (langs.length <= 1) { toast('В списке должен остаться хотя бы один язык', { type: 'error' }); return; }
    var removed = langs[index];
    if (!removed) return;
    pushHistory();
    langs.splice(index, 1);
    ensureLang();
    render({ keepScroll: true });
    toast('Язык «' + removed.code + '» убран из списка (тексты на нём остались в JSON)', { undo: true });
  }

  function dictAdd(btn) {
    var sec = state.data.sections[Number(btn.getAttribute('data-section'))];
    var kind = btn.getAttribute('data-dict');
    if (!sec) return;
    var dictKey = kind === 'statuses' ? 'statuses' : 'industries';
    if (!sec[dictKey] || typeof sec[dictKey] !== 'object') sec[dictKey] = {};
    var dict = sec[dictKey];
    var prefix = kind === 'statuses' ? 'status' : 'industry';
    var n = 2;
    var key = prefix + n;
    while (Object.prototype.hasOwnProperty.call(dict, key)) { n++; key = prefix + n; }
    pushHistory();
    dict[key] = { label: locEmpty() };
    render({ keepScroll: true });
  }

  function dictRemove(btn) {
    var sec = state.data.sections[Number(btn.getAttribute('data-section'))];
    var kind = btn.getAttribute('data-dict');
    var key = btn.getAttribute('data-key');
    var dictKey = kind === 'statuses' ? 'statuses' : 'industries';
    var dict = sec && sec[dictKey];
    if (!dict) return;
    var keys = Object.keys(dict);
    if (keys.length <= 1) { toast('В справочнике должен остаться хотя бы один элемент', { type: 'error' }); return; }
    pushHistory();
    delete dict[key];
    var fallback = Object.keys(dict)[0] || '';
    if (Array.isArray(sec.items)) {
      sec.items.forEach(function (item) {
        if (kind === 'statuses' && item.status === key) item.status = fallback;
        if (kind === 'industries' && item.industry === key) item.industry = fallback;
      });
    }
    render({ keepScroll: true });
    toast('Элемент справочника удалён · проекты с ним переведены на «' + fallback + '»', { undo: true });
  }

  function legacyAdd() {
    var m = state.data.meta;
    if (!m.legacyLanguageCodes || typeof m.legacyLanguageCodes !== 'object') m.legacyLanguageCodes = {};
    var map = m.legacyLanguageCodes;
    var key = 'old';
    var n = 1;
    while (Object.prototype.hasOwnProperty.call(map, key)) { n++; key = 'old' + n; }
    pushHistory();
    map[key] = state.data.meta.languages[0] ? state.data.meta.languages[0].code : '';
    render({ keepScroll: true });
  }

  function legacyRemove(key) {
    var map = state.data.meta.legacyLanguageCodes;
    if (!map || !Object.prototype.hasOwnProperty.call(map, key)) return;
    pushHistory();
    delete map[key];
    render({ keepScroll: true });
    toast('Соответствие удалено', { undo: true });
  }

  function undo() {
    if (!state.data || !state.undo.length) return;
    state.redo.push(JSON.stringify(state.data));
    state.data = JSON.parse(state.undo.pop());
    state.editBase = null;
    state.editPushed = false;
    ensureLang();
    render({ keepScroll: true });
    toast('Шаг отменён');
  }

  function redo() {
    if (!state.data || !state.redo.length) return;
    state.undo.push(JSON.stringify(state.data));
    state.data = JSON.parse(state.redo.pop());
    state.editBase = null;
    state.editPushed = false;
    ensureLang();
    render({ keepScroll: true });
    toast('Шаг возвращён');
  }

  /* ---------- язык, загрузка, скачивание ---------- */

  function setLang(code) {
    if (!state.data) return;
    if (langCodes().indexOf(code) === -1 || code === state.lang) return;
    state.lang = code;
    state.editBase = null;
    state.editPushed = false;
    render({ keepScroll: true });
  }

  function downloadJson() {
    if (!state.data) return;
    var out = JSON.stringify(state.data, null, 2) + '\n';
    var blob = new Blob([out], { type: 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = /\.json$/i.test(state.fileName) ? state.fileName : state.fileName + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    state.loadedJson = JSON.stringify(state.data);
    updateToolbarStates();
    toast('Файл ' + a.download + ' сформирован и скачан');
  }

  function validateContent(d) {
    var p = [];
    if (!d || typeof d !== 'object' || Array.isArray(d)) return ['в корне должен быть JSON-объект'];
    if (!d.meta || typeof d.meta !== 'object') p.push('нет объекта meta');
    if (!Array.isArray(d.sections)) p.push('нет массива sections');
    if (d.meta && typeof d.meta === 'object') {
      if (!Array.isArray(d.meta.languages) || !d.meta.languages.length) p.push('meta.languages должен быть непустым массивом');
      else if (d.meta.languages.some(function (l) { return !l || typeof l.code !== 'string' || !l.code; })) p.push('у каждого языка в meta.languages должно быть строковое поле code');
      if (!d.meta.seo || typeof d.meta.seo !== 'object') p.push('нет объекта meta.seo');
      if (!d.meta.a11y || typeof d.meta.a11y !== 'object') p.push('нет объекта meta.a11y');
    }
    if (Array.isArray(d.sections)) {
      d.sections.forEach(function (s, i) {
        if (!s || typeof s !== 'object') p.push('sections[' + i + '] должен быть объектом');
        else {
          if (typeof s.type !== 'string' || !s.type) p.push('sections[' + i + ']: нет строкового type');
          if (typeof s.id !== 'string' || !s.id) p.push('sections[' + i + ']: нет строкового id');
        }
      });
      var ids = d.sections.filter(function (s) { return s && s.id; }).map(function (s) { return s.id; });
      ids.forEach(function (id, i) { if (ids.indexOf(id) !== i) p.push('повторяется id секции «' + id + '»'); });
    }
    if (!d.brand || typeof d.brand !== 'object') p.push('нет объекта brand');
    if (!d.footer || typeof d.footer !== 'object') p.push('нет объекта footer');
    return p;
  }

  function parseLoaded(text, name) {
    text = String(text).replace(/^\uFEFF/, '');
    var parsed;
    try {
      parsed = JSON.parse(text);
    } catch (err) {
      state.loadError = 'Файл «' + name + '» не является корректным JSON: ' + err.message;
      if (state.data) toast(state.loadError, { type: 'error' }); else render();
      return;
    }
    var problems = validateContent(parsed);
    if (problems.length) {
      state.loadError = 'Файл «' + name + '» не похож на файл данных визитки (ожидается формат ' + CONTENT_FILE + '):\n— ' + problems.join('\n— ');
      if (state.data) toast('Файл не подходит: ' + problems[0], { type: 'error' }); else render();
      return;
    }
    state.data = parsed;
    state.loadedJson = JSON.stringify(parsed);
    state.fileName = name;
    state.loadError = '';
    state.undo = [];
    state.redo = [];
    state.editBase = null;
    state.editPushed = false;
    ensureLang();
    render();
    window.scrollTo(0, 0);
    toast('Загружен файл ' + name + ' · правьте тексты и коллекции');
  }

  function loadFile(file) {
    if (!file) return;
    var name = file.name || CONTENT_FILE;
    if (state.data && isDirty()) {
      if (!window.confirm('В редакторе есть несохранённые правки. Загрузить новый файл и потерять их?')) return;
    }
    var reader = new FileReader();
    reader.onload = function () { parseLoaded(reader.result || '', name); };
    reader.onerror = function () {
      state.loadError = 'Не удалось прочитать файл ' + name;
      if (state.data) toast(state.loadError, { type: 'error' }); else render();
    };
    reader.readAsText(file, 'utf-8');
  }

  /* ---------- события ---------- */

  document.addEventListener('focusin', function (e) {
    var el = e.target;
    if (!el || !el.closest || !el.closest('#editor-app') || !state.data) return;
    if (el.hasAttribute && el.hasAttribute('data-path')) {
      state.editBase = JSON.stringify(state.data);
      state.editPushed = false;
    }
  });

  document.addEventListener('input', function (e) {
    var el = e.target;
    if (!el || !el.closest || !el.closest('#editor-app') || !state.data) return;
    if (el.tagName === 'SELECT') return;
    if (el.hasAttribute && el.hasAttribute('data-path')) {
      rememberEdit();
      applyField(el);
      afterEdit(el);
    }
    if (el.tagName === 'TEXTAREA' && el.classList.contains('ed-auto')) grow(el);
    if (el.hasAttribute && el.hasAttribute('data-autow')) autow(el);
  });

  document.addEventListener('change', function (e) {
    var el = e.target;
    if (!el || !el.closest || !el.closest('#editor-app') || !state.data) return;
    if (el.tagName === 'SELECT' && el.hasAttribute('data-path')) {
      rememberEdit();
      applyField(el);
      if (el.hasAttribute('data-rerender')) render({ keepScroll: true });
      else afterEdit(el);
      return;
    }
    if (el.hasAttribute('data-sec-id')) { changeSectionId(el); return; }
    if (el.hasAttribute('data-key-rename')) { renameDictKey(el); return; }
    if (el.hasAttribute('data-channel-id')) { renameChannelId(el); return; }
    if (el.hasAttribute('data-lang-code')) { renameLangCode(el); return; }
    if (el.hasAttribute('data-raw-section')) { applyRawSection(el); return; }
  });

  document.addEventListener('toggle', function (e) {
    var t = e.target;
    if (t && t.classList && t.classList.contains('ed-meta')) state.metaOpen = t.open;
  }, true);

  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('[data-action]') : null;
    if (!btn || btn.disabled) return;
    var action = btn.getAttribute('data-action');
    if (action === 'load-json') { if (fileInput) fileInput.click(); return; }
    if (action === 'download-json') { downloadJson(); return; }
    if (!state.data) return;
    switch (action) {
      case 'undo': undo(); break;
      case 'redo': redo(); break;
      case 'set-lang': setLang(btn.getAttribute('data-lang')); break;
      case 'add': handleAdd(btn); break;
      case 'remove': handleRemove(btn); break;
      case 'move': handleMove(btn); break;
      case 'detach-ref': handleDetachRef(btn); break;
      case 'add-section': addSection(btn.getAttribute('data-type')); break;
      case 'add-nav': {
        var ai = Number(btn.getAttribute('data-index'));
        if (!state.data.sections[ai]) break;
        pushHistory();
        state.data.sections[ai].nav = locEmpty();
        render({ keepScroll: true });
        break;
      }
      case 'remove-nav': {
        var ri = Number(btn.getAttribute('data-index'));
        if (!state.data.sections[ri]) break;
        pushHistory();
        delete state.data.sections[ri].nav;
        render({ keepScroll: true });
        toast('Секция убрана из меню', { undo: true });
        break;
      }
      case 'add-language': addLanguage(); break;
      case 'remove-language': removeLanguage(Number(btn.getAttribute('data-index'))); break;
      case 'dict-add': dictAdd(btn); break;
      case 'dict-remove': dictRemove(btn); break;
      case 'legacy-add': legacyAdd(); break;
      case 'legacy-remove': legacyRemove(btn.getAttribute('data-key')); break;
      default: break;
    }
  });

  document.addEventListener('keydown', function (e) {
    var mod = e.ctrlKey || e.metaKey;
    if (!mod) return;
    var key = (e.key || '').toLowerCase();
    if (key === 's') {
      if (!state.data) return;
      e.preventDefault();
      downloadJson();
      return;
    }
    var t = e.target;
    var inField = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
    if (inField) return;
    if (key === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
    else if (key === 'y' || (key === 'z' && e.shiftKey)) { e.preventDefault(); redo(); }
  });

  window.addEventListener('beforeunload', function (e) {
    if (state.data && isDirty()) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  document.addEventListener('dragover', function (e) { e.preventDefault(); });
  document.addEventListener('dragenter', function (e) {
    var t = e.target;
    if (t && t.closest && t.closest('#ed-drop')) {
      var d = document.getElementById('ed-drop');
      if (d) d.classList.add('is-over');
    }
  });
  document.addEventListener('dragleave', function (e) {
    var d = document.getElementById('ed-drop');
    if (d && (!e.relatedTarget || !d.contains(e.relatedTarget))) d.classList.remove('is-over');
  });
  document.addEventListener('drop', function (e) {
    e.preventDefault();
    var d = document.getElementById('ed-drop');
    if (d) d.classList.remove('is-over');
    var files = e.dataTransfer && e.dataTransfer.files;
    if (files && files.length) loadFile(files[0]);
  });

  /* ---------- запуск ---------- */

  function loadDesign() {
    return new Promise(function (resolve) {
      if (typeof fetch !== 'function' || !/^https?:$/.test(window.location.protocol)) { resolve(); return; }
      fetch(DESIGN_FILE, { cache: 'no-store' })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (d) { if (d && typeof d === 'object') state.design = d; resolve(); })
        .catch(function () { resolve(); });
    });
  }

  function init() {
    fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = '.json,application/json';
    fileInput.className = 'ed-file-input';
    fileInput.tabIndex = -1;
    fileInput.setAttribute('aria-hidden', 'true');
    document.body.appendChild(fileInput);
    fileInput.addEventListener('change', function () {
      var f = fileInput.files && fileInput.files[0];
      fileInput.value = '';
      if (f) loadFile(f);
    });

    toastEl = document.createElement('div');
    toastEl.id = 'ed-toast';
    toastEl.className = 'ed-toast';
    toastEl.setAttribute('role', 'status');
    toastEl.setAttribute('aria-live', 'polite');
    document.body.appendChild(toastEl);

    loadDesign().then(function () { render(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
