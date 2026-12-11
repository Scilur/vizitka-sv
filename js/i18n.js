(function () {
  'use strict';

  var STORAGE_KEY = 'lang';
  var DEFAULT_LANG = 'uk';

  var dict = {
    uk: {
      'doc.title': 'Олена Квітка — QA Automation & AI',
      'doc.desc': 'Олена Квітка — QA-автоматизатор, консультант з AI-автоматизації бізнесу. Туризм і фінанси.',
      'name': 'Олена Квітка', 'brand.mark': 'ОК',
      'skip': 'Перейти до змісту', 'photo.label': 'Місце для фото', 'photo.cap': 'Місце для фото',
      'nav.label': 'Основна навігація', 'lang.label': 'Мова',
      'nav.about': 'Про мене', 'nav.services': 'Послуги', 'nav.projects': 'Проєкти', 'nav.contacts': 'Контакти',
      'hero.status': 'Відкрита до нових проєктів',
      'hero.eyebrow': 'QA Automation · AI-консалтинг',
      'hero.lead': 'Роблю софт надійним, а бізнес — швидшим: автоматичне тестування та AI-автоматизація для туризму й фінансів.',
      'hero.cta1': 'Зв’язатися', 'hero.cta2': 'Мої проєкти',
      'kicker.about': 'Профіль', 'kicker.services': 'Послуги', 'kicker.projects': 'Кейси', 'kicker.contacts': 'Зв’язок',
      'about.title': 'Про мене',
      'about.p1': 'Мені 40. Сім років тому я прийшла в IT як тестувальниця веб- і мобільних застосунків, потім виросла до QA-автоматизаторки. Сьогодні я будую автотести та допомагаю компаніям впроваджувати AI-автоматизацію у процеси.',
      'about.p2': 'Моя основна експертиза — туристичний і фінансовий сектори: бронювання, платежі, інтеграції з партнерами, комплаєнс.',
      'about.floral.title': 'Поза роботою: флористика',
      'about.floral.text': 'Створюю інсталяції з живих квітів — від весільних арок до сезонних вітрин. Це мій спосіб бачити красу в деталях, так само як і в коді.',
      'stack.label': 'Інструменти та стек',
      'stack.title': 'Стек',
      'stack.1.k': 'UI/API', 'stack.1.v': 'Playwright · Selenium · Appium',
      'stack.2.k': 'Код', 'stack.2.v': 'Python · TypeScript · SQL',
      'stack.3.k': 'Дані', 'stack.3.v': 'REST · GraphQL · Postman',
      'stack.4.k': 'Процес', 'stack.4.v': 'Git · Actions · Docker',
      'stack.5.k': 'AI', 'stack.5.v': 'LLM API · RAG · агенти',
      'services.title': 'Послуги',
      'services.1.t': 'Автоматизація тестування', 'services.1.d': 'UI та API автотести (Playwright, Selenium, Appium), інтеграція в CI/CD.',
      'services.2.t': 'QA-аудит і стратегія', 'services.2.d': 'Оцінка процесів якості, план тестування, метрики та дорожня карта.',
      'services.2.c1': 'Метрики', 'services.2.c2': 'Roadmap',
      'services.3.t': 'AI-автоматизація бізнесу', 'services.3.d': 'Чат-боти, обробка документів та рутинних запитів за допомогою LLM.',
      'services.4.t': 'Консультації та навчання', 'services.4.d': 'Менторство для команд і воркшопи з автоматизації та AI-інструментів.',
      'services.4.c1': 'Воркшопи', 'services.4.c2': 'Менторство',
      'projects.title': 'Проєкти', 'projects.note': 'Назви та дані вигадані — це макет.',
      'p.industry.travel': 'Туризм', 'p.industry.fin': 'Фінанси', 'p.industry.both': 'Туризм · Фінанси',
      'status.done': 'Завершено', 'status.active': 'Поточний',
      'result.label': 'Результат',
      'p1.dur': '18 місяців',
      'p1.d': 'Автотести мобільного застосунку бронювання авіаквитків (iOS/Android).',
      'p1.r': 'Час регресії скорочено з 3 днів до 3 годин.',
      'p2.dur': '2 роки',
      'p2.d': 'Фреймворк API-тестів для платіжного шлюзу.',
      'p2.r': 'Покриття критичних сценаріїв 92%, на 40% менше дефектів у продакшені.',
      'p3.dur': '10 місяців',
      'p3.d': 'Автоматизація тестування інтеграцій з готельними партнерами.',
      'p3.r': 'Стабільні нічні прогони та швидкий пошук збоїв на боці партнерів.',
      'p4.dur': '6 місяців',
      'p4.d': 'Тестування мобільного банкінгу та e2e-автоматизація переказів.',
      'p4.r': 'Два релізи поспіль без критичних дефектів.',
      'p5.dur': 'з 2024, триває',
      'p5.d': 'AI-асистент, що автоматизує обробку заявок і відшкодувань турагенції.',
      'p5.r': '60% запитів закриваються без участі оператора.',
      'contacts.title': 'Контакти',
      'contacts.text': 'Розкажіть про задачу — відповім протягом дня.',
      'contacts.cta': 'Написати лист',
      'contacts.email': 'Email', 'contacts.phone': 'Телефон',
      'footer': 'Усі права захищено'
    },
    en: {
      'doc.title': 'Olena Kvitka — QA Automation & AI',
      'doc.desc': 'Olena Kvitka — QA automation engineer and AI business automation consultant. Travel and finance.',
      'name': 'Olena Kvitka', 'brand.mark': 'OK',
      'skip': 'Skip to content', 'photo.label': 'Photo placeholder', 'photo.cap': 'Photo placeholder',
      'nav.label': 'Main navigation', 'lang.label': 'Language',
      'nav.about': 'About', 'nav.services': 'Services', 'nav.projects': 'Projects', 'nav.contacts': 'Contact',
      'hero.status': 'Open to new projects',
      'hero.eyebrow': 'QA Automation · AI Consulting',
      'hero.lead': 'I make software reliable and businesses faster: test automation and AI automation for travel and finance.',
      'hero.cta1': 'Get in touch', 'hero.cta2': 'My projects',
      'kicker.about': 'Profile', 'kicker.services': 'Services', 'kicker.projects': 'Casework', 'kicker.contacts': 'Contact',
      'about.title': 'About me',
      'about.p1': 'I’m 40. Seven years ago I started in IT as a web and mobile app tester, then grew into a QA automation engineer. Today I build automated tests and help companies adopt AI automation in their processes.',
      'about.p2': 'My core expertise is the travel and finance sectors: bookings, payments, partner integrations, compliance.',
      'about.floral.title': 'Off the clock: floristry',
      'about.floral.text': 'I create installations from fresh flowers — from wedding arches to seasonal window displays. It’s my way of seeing beauty in details, just like in code.',
      'stack.label': 'Tools and stack',
      'stack.title': 'Stack',
      'stack.1.k': 'UI/API', 'stack.1.v': 'Playwright · Selenium · Appium',
      'stack.2.k': 'Code', 'stack.2.v': 'Python · TypeScript · SQL',
      'stack.3.k': 'Data', 'stack.3.v': 'REST · GraphQL · Postman',
      'stack.4.k': 'Process', 'stack.4.v': 'Git · Actions · Docker',
      'stack.5.k': 'AI', 'stack.5.v': 'LLM API · RAG · agents',
      'services.title': 'Services',
      'services.1.t': 'Test automation', 'services.1.d': 'UI and API automated tests (Playwright, Selenium, Appium), CI/CD integration.',
      'services.2.t': 'QA audit & strategy', 'services.2.d': 'Quality process assessment, test plan, metrics and roadmap.',
      'services.2.c1': 'Metrics', 'services.2.c2': 'Roadmap',
      'services.3.t': 'AI business automation', 'services.3.d': 'Chatbots, document and routine request processing with LLMs.',
      'services.4.t': 'Consulting & training', 'services.4.d': 'Team mentoring and workshops on automation and AI tools.',
      'services.4.c1': 'Workshops', 'services.4.c2': 'Mentoring',
      'projects.title': 'Projects', 'projects.note': 'Names and data are fictional — this is a mockup.',
      'p.industry.travel': 'Travel', 'p.industry.fin': 'Finance', 'p.industry.both': 'Travel · Finance',
      'status.done': 'Completed', 'status.active': 'Current',
      'result.label': 'Result',
      'p1.dur': '18 months',
      'p1.d': 'Automated tests for a flight booking mobile app (iOS/Android).',
      'p1.r': 'Regression time cut from 3 days to 3 hours.',
      'p2.dur': '2 years',
      'p2.d': 'API test framework for a payment gateway.',
      'p2.r': '92% critical scenario coverage, 40% fewer production defects.',
      'p3.dur': '10 months',
      'p3.d': 'Test automation for hotel partner integrations.',
      'p3.r': 'Stable nightly runs and fast detection of partner-side failures.',
      'p4.dur': '6 months',
      'p4.d': 'Mobile banking testing and e2e automation of transfers.',
      'p4.r': 'Two consecutive releases with no critical defects.',
      'p5.dur': 'since 2024, ongoing',
      'p5.d': 'AI assistant automating a travel agency’s requests and refunds handling.',
      'p5.r': '60% of requests resolved without an operator.',
      'contacts.title': 'Contact',
      'contacts.text': 'Tell me about your task — I’ll reply within a day.',
      'contacts.cta': 'Send an email',
      'contacts.email': 'Email', 'contacts.phone': 'Phone',
      'footer': 'All rights reserved'
    }
  };

  function stored() {
    try { return localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
  }

  function apply(lang) {
    var d = dict[lang];
    document.documentElement.lang = lang;
    document.title = d['doc.title'];
    document.querySelector('meta[name="description"]').setAttribute('content', d['doc.desc']);

    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var v = d[el.getAttribute('data-i18n')];
      if (v !== undefined) el.textContent = v;
    });
    document.querySelectorAll('[data-i18n-attr]').forEach(function (el) {
      var parts = el.getAttribute('data-i18n-attr').split(':');
      if (d[parts[1]] !== undefined) el.setAttribute(parts[0], d[parts[1]]);
    });
    var year = document.getElementById('year');
    if (year) year.textContent = new Date().getFullYear();
    document.querySelectorAll('[data-lang]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === lang));
    });
    var langBox = document.getElementById('lang');
    if (langBox) langBox.setAttribute('data-active', lang);
  }

  function setLang(lang) {
    if (!dict[lang]) lang = DEFAULT_LANG;
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* storage unavailable */ }
    apply(lang);
  }

  document.querySelectorAll('[data-lang]').forEach(function (b) {
    b.addEventListener('click', function () { setLang(b.getAttribute('data-lang')); });
  });

  var initial = stored();
  apply(dict[initial] ? initial : DEFAULT_LANG);
})();
