/* Оила — ядро приложения: маршруты, главная, ветви, карточка члена семьи */
(function () {
  'use strict';

  var DEFAULTS = window.OILA_DEFAULT_DATA;
  var P = window.OilaPortraits;
  var STORAGE_KEY = 'oila-family-book-v1';

  var app = document.getElementById('app');
  var overlayRoot = document.getElementById('overlay-root');
  var toastStack = document.getElementById('toast-stack');
  var header = document.getElementById('site-header');
  var nav = document.getElementById('primary-nav');
  var navToggle = document.getElementById('nav-toggle');

  var state = {
    data: null,
    currentView: null,
    currentBranch: null,
    currentFilter: 'all',
    memberModalId: null,
    memberClosing: false,
    modalTrigger: null,
    homeScene: null,
    branchScene: null,
    scrollLocked: false,
    savedScrollY: 0,
    revealIO: null,
    reduced: !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  };

  /* ---------- Утилиты ---------- */
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

  function plural(n, one, few, many) {
    var a = Math.abs(Number(n) || 0) % 100;
    var b = a % 10;
    if (a > 10 && a < 20) return many;
    if (b > 1 && b < 5) return few;
    if (b === 1) return one;
    return many;
  }

  function icon(name, cls) {
    return '<svg class="icon' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><use href="#' + name + '"/></svg>';
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function cssEscape(value) {
    if (window.CSS && CSS.escape) return CSS.escape(value);
    return String(value).replace(/["\\]/g, '\\$&');
  }

  function toast(message, type) {
    if (!toastStack) return;
    var el = document.createElement('div');
    el.className = 'toast' + (type === 'error' ? ' toast--error' : '');
    el.innerHTML = icon(type === 'error' ? 'i-close' : 'i-check') + '<span>' + esc(message) + '</span>';
    toastStack.appendChild(el);
    setTimeout(function () {
      el.classList.add('is-leaving');
      setTimeout(function () { if (el.parentNode) el.remove(); }, 320);
    }, 3400);
  }

  /* ---------- Данные и хранилище ---------- */
  function normalizeMember(raw, branchId) {
    var theme = branchId === 'yusupovlar' ? 'teal' : 'amber';
    var m = Object.assign({
      id: '', name: 'Без имени', fullName: '', role: 'Член семьи', relation: 'родной человек',
      generation: 3, years: '', born: '', city: '', bio: '', quote: '', facts: [], tags: [],
      favorite: false, photo: '', preset: '', look: null
    }, raw || {});
    m.id = String(m.id || ('member-' + Math.random().toString(36).slice(2, 8)));
    m.generation = Number(m.generation) || 3;
    m.favorite = !!m.favorite;
    m.photo = typeof m.photo === 'string' ? m.photo : '';
    m.tags = Array.isArray(m.tags) ? m.tags.map(String) : String(m.tags || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    var facts = Array.isArray(m.facts) ? m.facts.slice(0, 3) : [];
    while (facts.length < 3) facts.push({ label: '', value: '' });
    m.facts = facts.map(function (f) { return { label: String((f && f.label) || ''), value: String((f && f.value) || '') }; });
    if (!m.look || typeof m.look !== 'object') {
      var preset = m.preset || (m.generation === 3 ? 'boy' : 'man');
      m.look = P.look(preset, { palette: theme });
    }
    return m;
  }

  function normalizeData(raw) {
    var base = clone(DEFAULTS);
    if (!raw || typeof raw !== 'object' || !raw.branches) return normalizeData(base);
    var out = {
      version: 1,
      generations: Object.assign({}, base.generations, raw.generations || {}),
      branches: {}
    };
    ['yaqubovlar', 'yusupovlar'].forEach(function (id) {
      var def = base.branches[id];
      var src = raw.branches[id] && typeof raw.branches[id] === 'object' ? raw.branches[id] : {};
      var b = Object.assign({}, def, src);
      b.id = id;
      b.theme = def.theme;
      b.name = def.name;
      b.ruName = def.ruName || def.name;
      b.traditions = (Array.isArray(src.traditions) ? src.traditions : def.traditions).slice(0, 3).map(function (t) {
        return { title: String((t && t.title) || ''), text: String((t && t.text) || '') };
      });
      var members = Array.isArray(src.members) ? src.members : (raw.branches[id] ? [] : def.members);
      b.members = members.filter(function (m) { return m && typeof m === 'object'; }).map(function (m) { return normalizeMember(m, id); });
      out.branches[id] = b;
    });
    return out;
  }

  function apiState() {
    return window.OilaApi
      ? window.OilaApi.getState()
      : { mode: 'local', reason: 'file', meta: null, auth: { canEdit: true } };
  }

  function payloadLimit() {
    var st = apiState();
    var max = st.meta && st.meta.limits && st.meta.limits.maxBodyBytes;
    return max ? Math.floor(max * 0.97) : Math.floor(3.9 * 1024 * 1024);
  }

  function payloadBytes(data) {
    var json = JSON.stringify({ data: data });
    try { return new Blob([json]).size; } catch (e) { return json.length * 2; }
  }

  function updateFooterNote() {
    var note = document.getElementById('footer-storage-note');
    var st = apiState();
    if (note) {
      if (st.mode === 'server') {
        note.textContent = 'Изменения сохраняются на сервере и сразу видны всем гостям. Чтобы дополнить книгу, нажмите «Редактировать».';
      } else if (st.reason === 'offline') {
        note.textContent = 'Сервер недоступен — открыта локальная версия: изменения сохраняются только в вашем браузере. Резервную копию можно скачать в редакторе.';
      } else {
        note.textContent = 'Локальный режим: изменения сохраняются в вашем браузере. Резервную копию можно скачать в редакторе, чтобы перенести её на другое устройство.';
      }
    }
    document.body.dataset.api = st.mode;
    document.body.dataset.storage = (st.mode === 'server' && st.meta && st.meta.storage) ? st.meta.storage.driver : 'local';
  }

  function loadData() {
    var st = apiState();
    if (st.mode === 'server' && st.data) {
      return { data: normalizeData(st.data), source: 'server' };
    }
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.branches && parsed.branches.yaqubovlar && parsed.branches.yusupovlar) {
          return { data: normalizeData(parsed), source: 'local' };
        }
      }
    } catch (e) { /* приватный режим или повреждённые данные — используем демо */ }
    return { data: normalizeData(clone(DEFAULTS)), source: 'local' };
  }

  function persistData(data) {
    var st = apiState();
    if (st.mode === 'server') {
      return window.OilaApi.save(data).catch(function (err) {
        if (err && err.code === 'login_required') {
          return window.OilaAuthUI.promptLogin('expired').then(function (ok) {
            if (!ok) {
              var cancelled = new Error('Вход отменён — изменения не сохранены');
              cancelled.code = 'login_cancelled';
              throw cancelled;
            }
            return window.OilaApi.save(data).catch(function (secondErr) {
              if (secondErr && secondErr.code === 'login_required') {
                secondErr.message = 'Не удалось подтвердить вход. Попробуйте сохранить ещё раз.';
              }
              throw secondErr;
            });
          });
        }
        if (err && err.code === 'unconfigured' && window.OilaAuthUI) window.OilaAuthUI.showSetup();
        throw err;
      });
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      var full = new Error('В локальном хранилище закончилось место');
      full.code = 'local_storage_full';
      throw full;
    }
    return Promise.resolve({ mode: 'local' });
  }

  function persistLogout() {
    if (!window.OilaApi || apiState().mode !== 'server') return Promise.resolve();
    return window.OilaApi.logout();
  }

  /* ---------- Блокировка прокрутки ---------- */
  function lockScroll() {
    if (state.scrollLocked) return;
    state.scrollLocked = true;
    state.savedScrollY = window.scrollY || window.pageYOffset || 0;
    document.documentElement.classList.add('is-locked');
  }
  function unlockScroll(restore) {
    if (!state.scrollLocked) return;
    state.scrollLocked = false;
    document.documentElement.classList.remove('is-locked');
    if (restore !== false) window.scrollTo(0, state.savedScrollY || 0);
  }

  /* ---------- Портреты ---------- */
  function portraitFor(member, branch) {
    var m = member;
    if (!member.photo && member.look) {
      var palette = branch && branch.theme === 'teal' ? 'teal' : 'amber';
      m = Object.assign({}, member, { look: Object.assign({}, member.look, { palette: palette }) });
    }
    return P.markup(m);
  }

  /* ---------- 3D-сцены ---------- */
  function disposeScenes() {
    if (state.homeScene && state.homeScene.dispose) state.homeScene.dispose();
    if (state.branchScene && state.branchScene.dispose) state.branchScene.dispose();
    state.homeScene = null;
    state.branchScene = null;
  }

  function mountScene(kind, canvasId, stageId, theme) {
    var canvas = document.getElementById(canvasId);
    var stage = document.getElementById(stageId);
    if (!canvas || !stage) return;
    var ctrl = { ok: false };
    try {
      if (kind === 'home' && window.OilaScenes) ctrl = window.OilaScenes.home(canvas);
      if (kind === 'branch' && window.OilaScenes) ctrl = window.OilaScenes.branch(canvas, theme);
    } catch (e) {
      console.warn('3D-сцена недоступна:', e);
      ctrl = { ok: false };
    }
    if (ctrl && ctrl.ok) {
      stage.classList.remove('is-fallback');
      if (kind === 'home') state.homeScene = ctrl; else state.branchScene = ctrl;
    } else {
      stage.classList.add('is-fallback');
    }
  }

  /* ---------- Шапка и навигация ---------- */
  function setActiveNav(key) {
    if (!nav) return;
    nav.querySelectorAll('.nav__link').forEach(function (link) {
      var active = link.getAttribute('data-nav') === key;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
    });
  }
  function closeNav() {
    if (!nav || !navToggle) return;
    nav.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Открыть меню');
  }
  function onScroll() {
    if (header) header.classList.toggle('is-scrolled', (window.scrollY || 0) > 18);
  }

  /* ---------- Появление блоков и 3D-наклон карточек ---------- */
  function initReveal(root) {
    if (state.revealIO) { state.revealIO.disconnect(); state.revealIO = null; }
    var els = Array.prototype.slice.call(root.querySelectorAll('.reveal'));
    if (!els.length) return;
    if (state.reduced || !('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('in-view'); });
      return;
    }
    state.revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          state.revealIO.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
    els.forEach(function (el) { state.revealIO.observe(el); });
  }

  function initTilt(root) {
    if (state.reduced || !window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    root.querySelectorAll('[data-tilt]').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = 'perspective(1300px) rotateX(' + (-y * 5).toFixed(2) + 'deg) rotateY(' + (x * 6.5).toFixed(2) + 'deg) translateY(-4px)';
      });
      card.addEventListener('pointerleave', function () { card.style.transform = ''; });
    });
  }

  /* ---------- Заглушки, если WebGL недоступен ---------- */
  function fallbackHomeSvg() {
    return '<svg viewBox="0 0 520 420" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Уютный домик на холме">' +
      '<circle cx="390" cy="98" r="76" fill="#fff2d8" opacity=".55"/>' +
      '<g fill="#fff7ea" opacity=".85"><ellipse cx="118" cy="94" rx="52" ry="20"/><ellipse cx="152" cy="82" rx="34" ry="22"/><ellipse cx="84" cy="86" rx="30" ry="17"/></g>' +
      '<ellipse cx="260" cy="382" rx="228" ry="26" fill="#6f5238" opacity=".22"/>' +
      '<path d="M16 344c84-56 166-58 250-28 82 30 160 28 238-10v78H16Z" fill="#8fa678"/>' +
      '<path d="M16 362c92-36 184-34 256-8 76 28 152 24 232-8v52H16Z" fill="#7d966a"/>' +
      '<g><rect x="104" y="266" width="116" height="90" rx="5" fill="#f5e4cc"/><path d="M90 270 162 214l72 56Z" fill="#bd5a3a"/><rect x="150" y="302" width="24" height="54" rx="3" fill="#7f4a2e"/><rect x="118" y="286" width="22" height="24" rx="3" fill="#ffd889"/><rect x="184" y="286" width="22" height="24" rx="3" fill="#ffd889"/><rect x="168" y="228" width="12" height="34" fill="#d9c2a5"/></g>' +
      '<g><rect x="300" y="272" width="116" height="86" rx="5" fill="#f1e8d9"/><path d="M286 276 358 220l72 56Z" fill="#2c7a75"/><rect x="346" y="306" width="24" height="52" rx="3" fill="#5b3b2c"/><rect x="314" y="290" width="22" height="24" rx="3" fill="#ffd889"/><rect x="380" y="290" width="22" height="24" rx="3" fill="#ffd889"/><rect x="364" y="232" width="12" height="34" fill="#d9c2a5"/></g>' +
      '<g><rect x="258" y="262" width="12" height="70" rx="4" fill="#775338"/><circle cx="264" cy="244" r="38" fill="#6f9067"/><circle cx="236" cy="264" r="27" fill="#87a678"/><circle cx="292" cy="260" r="28" fill="#5e805d"/><circle cx="246" cy="252" r="6" fill="#d95d3f"/><circle cx="284" cy="240" r="6" fill="#d95d3f"/><circle cx="270" cy="272" r="5" fill="#d95d3f"/></g>' +
      '<path d="M230 362c10-16 36-16 48 0s34 14 46 0" fill="none" stroke="#ecd9bf" stroke-width="10" stroke-linecap="round"/>' +
      '<g fill="#ffd27a"><circle cx="258" cy="210" r="3"/><circle cx="318" cy="200" r="2.5"/><circle cx="88" cy="246" r="2.5"/><circle cx="438" cy="240" r="3"/></g>' +
      '</svg>';
  }

  function fallbackBranchSvg(theme) {
    var leaf = theme === 'teal' ? ['#2c7d77', '#4a9c94', '#8ab59d'] : ['#c8673e', '#dd9a45', '#8fa277'];
    return '<svg viewBox="0 0 520 420" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Семейное древо">' +
      '<circle cx="260" cy="200" r="142" fill="#fff6e5" opacity=".55"/>' +
      '<circle cx="260" cy="205" r="164" fill="none" stroke="#d9a14a" stroke-width="7" stroke-dasharray="4 2"/>' +
      '<rect x="122" y="130" width="276" height="150" fill="none" stroke="none"/>' +
      '<path d="M88 260V194a172 172 0 0 1 344 0v66" fill="none" stroke="#d9a14a" stroke-width="9" stroke-linecap="round"/>' +
      '<ellipse cx="260" cy="360" rx="154" ry="28" fill="#f2dfc7"/><ellipse cx="260" cy="372" rx="112" ry="16" fill="#c9a57e" opacity=".7"/>' +
      '<ellipse cx="260" cy="344" rx="70" ry="14" fill="#8ea67d"/>' +
      '<path d="M254 344c-6-40-8-84-4-128 2-20 10-38 28-48" fill="none" stroke="#74513a" stroke-width="20" stroke-linecap="round"/>' +
      '<path d="M250 252c-26-24-48-28-74-24M262 214c26-20 48-24 74-28M258 292c24-18 46-18 66-10M256 196c4-24 2-42-14-58" fill="none" stroke="#74513a" stroke-width="10" stroke-linecap="round"/>' +
      '<g><circle cx="172" cy="212" r="46" fill="' + leaf[0] + '"/><circle cx="342" cy="180" r="50" fill="' + leaf[1] + '"/><circle cx="332" cy="272" r="38" fill="' + leaf[2] + '"/><circle cx="244" cy="138" r="48" fill="' + leaf[2] + '"/><circle cx="270" cy="184" r="54" fill="' + leaf[0] + '"/><circle cx="206" cy="256" r="34" fill="' + leaf[1] + '"/></g>' +
      '<g fill="#ffe2a6"><circle cx="164" cy="206" r="8"/><circle cx="228" cy="156" r="7"/><circle cx="348" cy="204" r="8"/><circle cx="308" cy="256" r="7"/><circle cx="276" cy="204" r="6"/></g>' +
      '<g fill="' + leaf[1] + '"><path d="M90 320c14-8 24-4 30 8-14 6-24 2-30-8Z"/><path d="M416 310c-12-10-24-8-32 2 12 8 24 6 32-2Z"/><path d="M440 170c12-10 24-8 32 2-12 8-24 6-32-2Z"/></g>' +
      '<g fill="#ffe4a8"><circle cx="256" cy="46" r="7"/><circle cx="116" cy="168" r="5"/><circle cx="404" cy="152" r="5"/><circle cx="92" cy="230" r="4"/><circle cx="430" cy="238" r="4"/></g>' +
      '</svg>';
  }

  /* ---------- ГЛАВНАЯ: шаблоны ---------- */
  function branchStats(branch) {
    var count = branch.members.length;
    var gens = {};
    branch.members.forEach(function (m) { gens[String(m.generation)] = true; });
    return { count: count, gens: Object.keys(gens).length || 1 };
  }

  function branchCardTemplate(branch, index) {
    var st = branchStats(branch);
    var shown = branch.members.slice(0, 4);
    var stack = '';
    if (shown.length) {
      stack = '<span class="avatar-stack" aria-hidden="true">' + shown.map(function (m) {
        return '<span class="avatar-stack__item">' + portraitFor(m, branch) + '</span>';
      }).join('') + (st.count > 4 ? '<span class="avatar-stack__more">+' + (st.count - 4) + '</span>' : '') + '</span>';
    }
    return '<a class="branch-card theme-' + branch.theme + ' reveal" href="#/branch/' + branch.id + '" data-tilt style="--reveal-delay:' + (index * 120) + 'ms">' +
      '<div class="branch-card__top">' +
        '<span class="branch-card__order">' + esc(branch.order || 'Ветвь семьи') + (branch.since ? ' · с ' + esc(branch.since) : '') + '</span>' +
        '<span class="branch-card__monogram" aria-hidden="true">' + esc(branch.name.charAt(0)) + '</span>' +
      '</div>' +
      '<h3 class="branch-card__name"><span>' + esc(branch.name.charAt(0)) + '</span>' + esc(branch.name.slice(1)) + '</h3>' +
      '<p class="branch-card__tagline">' + esc(branch.tagline) + '</p>' +
      '<p class="branch-card__desc">' + esc(branch.description) + '</p>' +
      '<div class="branch-card__foot">' +
        '<div class="branch-card__people">' + stack +
          '<span class="branch-card__people-text"><strong>' + st.count + ' ' + plural(st.count, 'человек', 'человека', 'человек') + '</strong>' +
          '<span>' + st.gens + ' ' + plural(st.gens, 'поколение', 'поколения', 'поколений') + (branch.location ? ' · ' + esc(branch.location) : '') + '</span></span>' +
        '</div>' +
        '<span class="branch-card__cta">Войти в ветвь <span class="branch-card__cta-circle">' + icon('i-arrow') + '</span></span>' +
      '</div>' +
    '</a>';
  }

  function homeTemplate() {
    var b1 = state.data.branches.yaqubovlar;
    var b2 = state.data.branches.yusupovlar;
    var all = b1.members.concat(b2.members);
    var total = all.length;
    var gens = {};
    all.forEach(function (m) { gens[String(m.generation)] = true; });
    var genCount = Object.keys(gens).length || 1;
    var branchCount = 2;

    var words = ['Оила', 'Тепло', 'Забота', 'Традиции', 'Дом', 'Память', 'Любовь', 'Вместе'];
    var marqueeGroup = '<div class="marquee__group">' + words.map(function (w) {
      return '<span class="marquee__item">' + w + icon('i-star8') + '</span>';
    }).join('') + '</div>';

    var values = [
      {
        cls: 'flip-card--1', ic: 'i-house', title: 'Дом', front: 'Место, где нас всегда ждут',
        tag: 'Наша главная ценность',
        back: 'Дом — это не стены, а люди, которые встречают тебя у порога и не спрашивают, почему ты так долго.',
        hand: '— из разговоров на кухне'
      },
      {
        cls: 'flip-card--2', ic: 'i-heart', title: 'Забота', front: 'Маленькие жесты с большим сердцем',
        tag: 'То, что мы делаем каждый день',
        back: 'Позвонить просто так, налить чай без повода, оставить свет, если кто-то ещё не вернулся.',
        hand: '— так это устроено у нас'
      },
      {
        cls: 'flip-card--3', ic: 'i-book', title: 'Память', front: 'Истории, которые мы передаём дальше',
        tag: 'То, что остаётся с нами',
        back: 'Альбомы, рецепты, семейные легенды и привычка собираться за одним столом — так род становится историей.',
        hand: '— из нашей семейной книги'
      }
    ];

    return '<div class="home-page">' +
      '<section class="hero">' +
        '<div class="container hero__grid">' +
          '<div class="hero__copy">' +
            '<span class="eyebrow">' + icon('i-star8', 'eyebrow__star') + 'Семейная книга • Оила</span>' +
            '<h1 class="hero__title"><span class="line">Одна семья.</span><span class="line line--indent"><em>Два дома.</em></span><span class="line">Тысяча тёплых историй.</span></h1>' +
            '<p class="hero__lead">Это наша общая семейная книга. Здесь живут имена, лица и истории самых близких — тех, кто делает любой дом уютным, а любой повод — праздником.</p>' +
            '<div class="hero__actions">' +
              '<a class="btn btn--primary" href="#/branch/' + b1.id + '">В гости к Yaqubovlar ' + icon('i-arrow') + '</a>' +
              '<a class="btn btn--ghost" href="#/branch/' + b2.id + '">В гости к Yusupovlar ' + icon('i-arrow') + '</a>' +
            '</div>' +
            '<div class="hero__meta">' +
              '<div class="hero__meta-item"><strong>' + total + '</strong><span>' + plural(total, 'родной человек', 'родных человека', 'родных человек') + '</span></div>' +
              '<div class="hero__meta-item"><strong>' + branchCount + '</strong><span>' + plural(branchCount, 'большая ветвь', 'большие ветви', 'больших ветвей') + '</span></div>' +
              '<div class="hero__meta-item"><strong>' + genCount + '</strong><span>' + plural(genCount, 'поколение', 'поколения', 'поколений') + ' под одной крышей</span></div>' +
            '</div>' +
          '</div>' +
          '<div class="hero__stage">' +
            '<div class="stage-card" id="home-stage">' +
              '<canvas id="home-scene" aria-label="3D-сцена: парящий остров с двумя уютными домами. Потяните, чтобы повернуть;"></canvas>' +
              '<div class="scene-fallback" aria-hidden="true">' + fallbackHomeSvg() + '</div>' +
              '<span class="stage-card__label"><span class="dot"></span>Наш общий дом</span>' +
              '<button class="stage-card__reset" type="button" data-action="reset-scene" aria-label="Сбросить ракурс 3D-сцены" title="Сбросить ракурс">' + icon('i-rotate') + '</button>' +
              '<span class="stage-card__hint">' + icon('i-drag') + 'Потяните, чтобы повернуть</span>' +
              '<span class="stage-card__caption">два дома,<br>одно тепло</span>' +
            '</div>' +
            '<div class="float-note float-note--top">' + icon('i-heart') + 'Дом там, где ждут</div>' +
            '<div class="float-note float-note--bottom">' + icon('i-sparkle') + 'Собраны вместе</div>' +
          '</div>' +
        '</div>' +
      '</section>' +

      '<div class="marquee-wrap" aria-hidden="true"><div class="marquee"><div class="marquee__track">' + marqueeGroup + marqueeGroup + '</div></div></div>' +

      '<section class="section branches" id="branches">' +
        '<div class="container">' +
          '<div class="section-head reveal">' +
            '<div class="section-head__main">' +
              '<span class="eyebrow">' + icon('i-star8', 'eyebrow__star') + 'Два крыла одного древа</span>' +
              '<h2>У каждой семьи —<br>свой <em>тёплый почерк</em></h2>' +
            '</div>' +
            '<p class="section-head__aside">Мы разные: в одном доме любят яблоневый сад и шумные застолья, в другом — розы, шахматы и долгие разговоры. Но когда собираемся вместе, это всегда один большой праздник.</p>' +
          '</div>' +
          '<div class="branches-grid">' + branchCardTemplate(b1, 0) + branchCardTemplate(b2, 1) + '</div>' +
        '</div>' +
      '</section>' +

      '<section class="section values-section" id="values">' +
        '<div class="container">' +
          '<div class="values-panel reveal">' +
            '<div class="values-panel__head">' +
              '<div>' +
                '<span class="eyebrow">' + icon('i-star8', 'eyebrow__star') + 'Наши опоры</span>' +
                '<h2>Что греет нас <em>каждый день</em></h2>' +
              '</div>' +
              '<span class="values-panel__hint">' + icon('i-rotate') + 'Наведите или нажмите на карточку</span>' +
            '</div>' +
            '<div class="flip-grid">' +
              values.map(function (v, i) {
                return '<button type="button" class="flip-card ' + v.cls + '" aria-pressed="false" aria-label="' + esc(v.title + ': ' + v.front + '. Нажмите, чтобы перевернуть.') + '">' +
                  '<span class="flip-card__inner">' +
                    '<span class="flip-card__face flip-card__front">' +
                      '<span class="flip-card__num">' + pad2(i + 1) + '</span>' +
                      '<span class="flip-card__icon">' + icon(v.ic) + '</span>' +
                      '<h3>' + esc(v.title) + '</h3>' +
                      '<p>' + esc(v.front) + '</p>' +
                      '<span class="flip-card__turn">' + icon('i-rotate') + 'Перевернуть</span>' +
                    '</span>' +
                    '<span class="flip-card__face flip-card__back">' +
                      '<span class="eyebrow">' + esc(v.tag) + '</span>' +
                      '<p>«' + esc(v.back) + '»</p>' +
                      '<small>' + esc(v.hand) + '</small>' +
                    '</span>' +
                  '</span>' +
                '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</div>' +
      '</section>' +

      '<section class="home-cta">' +
        '<div class="container">' +
          '<div class="home-cta__box reveal">' +
            icon('i-star8', 'home-cta__ornament') +
            '<p class="home-cta__hand">«Семья — это место, где начинается всё самое тёплое»</p>' +
            '<h2>Заходите в гости.<br><em>У нас всегда накрыто</em> на одного больше.</h2>' +
            '<div class="home-cta__links">' +
              '<a class="cta-branch cta-branch--amber" href="#/branch/' + b1.id + '"><span class="cta-branch__dot"></span>Yaqubovlar<span class="cta-branch__circle">' + icon('i-arrow') + '</span></a>' +
              '<a class="cta-branch cta-branch--teal" href="#/branch/' + b2.id + '"><span class="cta-branch__dot"></span>Yusupovlar<span class="cta-branch__circle">' + icon('i-arrow') + '</span></a>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</section>' +
    '</div>';
  }

  /* ---------- СТРАНИЦА ВЕТВИ: шаблоны ---------- */
  function generationLabel(gen) {
    return (state.data.generations && state.data.generations[String(gen)]) || 'Семья';
  }

  function memberCardTemplate(member, branch, index) {
    var gen = generationLabel(member.generation);
    var metaParts = [];
    if (member.years) metaParts.push(esc(member.years));
    if (member.role) metaParts.push(esc(member.role));
    return '<button type="button" class="member-card" data-member="' + esc(member.id) + '" style="--card-delay:' + (index * 55) + 'ms" aria-label="Открыть историю: ' + esc(member.name) + '">' +
      '<span class="member-card__photo">' +
        portraitFor(member, branch) +
        '<span class="member-card__gen">' + esc(gen) + '</span>' +
        (member.favorite ? '<span class="member-card__fav" title="Особенный человек в семье">' + icon('i-heart') + '</span>' : '') +
        '<span class="member-card__overlay">Открыть историю ' + icon('i-arrow') + '</span>' +
      '</span>' +
      '<span class="member-card__info">' +
        '<span class="member-card__text">' +
          '<span class="member-card__relation">' + esc(member.relation || 'родной человек') + '</span>' +
          '<span class="member-card__name">' + esc(member.name) + '</span>' +
          '<span class="member-card__meta">' + metaParts.join(' · ') + '</span>' +
        '</span>' +
        '<span class="member-card__arrow" aria-hidden="true">' + icon('i-arrow-up') + '</span>' +
      '</span>' +
    '</button>';
  }

  function branchTemplate(branch) {
    var st = branchStats(branch);
    var counts = {};
    branch.members.forEach(function (m) { var g = String(m.generation); counts[g] = (counts[g] || 0) + 1; });
    var gens = Object.keys(counts).sort(function (a, b) { return Number(a) - Number(b); });
    var filters = '<button type="button" class="filter-chip is-active" data-filter="all" aria-pressed="true">Все <span class="filter-chip__count">' + branch.members.length + '</span></button>' +
      gens.map(function (g) {
        return '<button type="button" class="filter-chip" data-filter="' + esc(g) + '" aria-pressed="false">' + esc(generationLabel(g)) + ' <span class="filter-chip__count">' + counts[g] + '</span></button>';
      }).join('');
    var traditions = (branch.traditions || []).filter(function (t) {
      return t && ((t.title && String(t.title).trim()) || (t.text && String(t.text).trim()));
    });
    var hasTraditions = traditions.length > 0;
    var stageClass = branch.theme === 'teal' ? 'theme-teal' : 'theme-amber';

    return '<div class="branch-page theme-' + branch.theme + '" data-branch="' + branch.id + '">' +
      '<section class="branch-hero">' +
        '<div class="branch-hero__watermark" aria-hidden="true">' + esc(branch.name.charAt(0)) + '</div>' +
        '<div class="container branch-hero__grid">' +
          '<div class="branch-hero__copy">' +
            '<div class="branch-hero__top">' +
              '<a class="back-link" href="#/">' + icon('i-back') + 'Все ветви</a>' +
              '<span class="branch-hero__order">' + esc(branch.order || 'Ветвь семьи') + (branch.since ? ' • с ' + esc(branch.since) + ' года' : '') + '</span>' +
            '</div>' +
            '<h1 class="branch-hero__title">' + esc(branch.name) + '<span class="branch-hero__title-dot">.</span></h1>' +
            '<p class="branch-hero__tagline">' + esc(branch.tagline) + '</p>' +
            '<p class="branch-hero__desc">' + esc(branch.description) + '</p>' +
            '<div class="branch-stats">' +
              '<div class="branch-stats__item"><strong>' + st.count + '</strong><span>' + plural(st.count, 'человек в ветви', 'человека в ветви', 'человек в ветви') + '</span></div>' +
              '<div class="branch-stats__item"><strong>' + st.gens + '</strong><span>' + plural(st.gens, 'поколение', 'поколения', 'поколений') + '</span></div>' +
              (branch.since ? '<div class="branch-stats__item"><strong>' + esc(branch.since) + '</strong><span>год основания ветви</span></div>' : '') +
            '</div>' +
            '<div class="branch-hero__actions">' +
              '<button type="button" class="btn btn--accent" data-scroll="members">Познакомиться с семьёй ' + icon('i-arrow', 'icon--down') + '</button>' +
              (hasTraditions ? '<button type="button" class="btn btn--ghost" data-scroll="traditions">Традиции ветви</button>' : '') +
            '</div>' +
          '</div>' +
          '<div class="branch-hero__stage">' +
            '<div class="stage-card branch-stage ' + stageClass + '" id="branch-stage" style="--stage-1:' + (branch.theme === 'teal' ? '#e3f0eb' : '#f9e4cb') + ';--stage-2:' + (branch.theme === 'teal' ? '#bad9d1' : '#efc49d') + ';--stage-3:' + (branch.theme === 'teal' ? '#92c0b6' : '#e2a678') + '">' +
              '<canvas id="branch-scene" aria-label="3D-семейное древо ветви ' + esc(branch.name) + '. Потяните, чтобы повернуть;"></canvas>' +
              '<div class="scene-fallback" aria-hidden="true">' + fallbackBranchSvg(branch.theme) + '</div>' +
              '<span class="stage-card__label"><span class="dot" style="background:' + (branch.theme === 'teal' ? '#2b8780' : '#d97b3f') + '"></span>3D-древо ветви</span>' +
              '<button class="stage-card__reset" type="button" data-action="reset-scene" aria-label="Сбросить ракурс 3D-сцены" title="Сбросить ракурс">' + icon('i-rotate') + '</button>' +
              '<span class="stage-card__hint">' + icon('i-drag') + 'Потяните, чтобы повернуть</span>' +
              '<span class="stage-card__caption">корни — одни,<br>ветви — наши</span>' +
            '</div>' +
            '<div class="float-note float-note--branch">' + icon('i-heart') + esc(branch.heroNote || 'Дом, где всегда рады гостям') + '</div>' +
          '</div>' +
        '</div>' +
      '</section>' +

      '<section class="members-section" id="members">' +
        '<div class="container">' +
          '<div class="section-head members-head reveal">' +
            '<div class="section-head__main">' +
              '<span class="eyebrow">' + icon('i-star8', 'eyebrow__star') + 'Лица ветви</span>' +
              '<h2>Близкие, которые<br><em>делают нас нами</em></h2>' +
            '</div>' +
            '<p class="section-head__aside">У каждого здесь своя роль, свои привычки и своя история. Нажмите на имя или портрет — и карточка оживёт.</p>' +
          '</div>' +
          '<div class="members-toolbar reveal">' +
            '<div class="filter-chips" role="group" aria-label="Показать по поколениям">' + filters + '</div>' +
            '<p class="members-tip"><span class="members-tip__dot"></span>Нажмите на имя или портрет — откроется история</p>' +
          '</div>' +
          '<div class="members-grid" id="members-grid">' +
            branch.members.map(function (m, i) { return memberCardTemplate(m, branch, i); }).join('') +
          '</div>' +
        '</div>' +
      '</section>' +

      (hasTraditions ? '<section class="traditions" id="traditions">' +
        '<div class="container">' +
          '<div class="traditions-panel reveal">' +
            '<div class="traditions-intro">' +
              '<span class="eyebrow">' + icon('i-star8', 'eyebrow__star') + 'Только у нас</span>' +
              '<h2>Наши маленькие<br><em>традиции</em></h2>' +
              '<div class="traditions-motto"><p>' + esc(branch.motto || '«Там, где нас ждут, всегда тепло»') + '</p></div>' +
            '</div>' +
            '<ol class="traditions-list">' +
              traditions.map(function (t, i) {
                return '<li class="tradition"><span class="tradition__num">' + pad2(i + 1) + '</span><div><h3>' + esc(t.title) + '</h3><p>' + esc(t.text) + '</p></div></li>';
              }).join('') +
            '</ol>' +
          '</div>' +
        '</div>' +
      '</section>' : '') +
    '</div>';
  }

  /* ---------- Карточка члена семьи (модальное окно) ---------- */
  function isFemaleMember(member) {
    var r = String(member.relation || '').toLowerCase();
    if (/(бабушк|бабул|мам|мать|матер|доч|сестр|тёт|тет[яи]|женщ|девочк|девушк|девчат|невест|племянниц|внучк|свекров|тёщ|тещ|вдова|жен[аы]|супруга|крёстн|крестн|кузин)/.test(r)) return true;
    if (/(дедушк|дедул|пап|отец|отц|мужчин|муж|сын|брат|дяд|внук|племянник|жених|мальчик|юнош|зять|свёкор|свекор|тесть|кузен|парень)/.test(r)) return false;
    return !!(member.look && member.look.female);
  }

  function memberModalTemplate(branch, member, index, total) {
    var prev = total > 1 ? branch.members[(index - 1 + total) % total] : null;
    var next = total > 1 ? branch.members[(index + 1) % total] : null;
    var bioText = String(member.bio || '').trim();
    var paragraphs = bioText ? bioText.split(/\n\s*\n/).map(function (p) { return p.trim(); }).filter(Boolean) : [];
    if (!paragraphs.length) paragraphs = ['История этого человека ещё пишется — но она уже часть нашей семьи.'];
    var facts = (member.facts || []).filter(function (f) { return (f.label && f.label.trim()) || (f.value && f.value.trim()); });
    var tags = member.tags || [];
    var meta = [];
    if (member.born) meta.push('<span class="meta-pill">' + icon('i-sparkle') + 'Родил' + (isFemaleMember(member) ? 'ась' : 'ся') + ' в ' + esc(member.born) + '</span>');
    if (member.years) meta.push('<span class="meta-pill">' + esc(member.years) + '</span>');
    if (member.city) meta.push('<span class="meta-pill">' + icon('i-house') + esc(member.city) + '</span>');

    return '<article class="member-modal theme-' + branch.theme + '" role="dialog" aria-modal="true" aria-labelledby="member-modal-title" tabindex="-1" data-member-id="' + esc(member.id) + '">' +
      '<button type="button" class="modal-close" data-action="close-member" aria-label="Закрыть историю">' + icon('i-close') + '</button>' +
      '<div class="member-modal__visual">' +
        '<span class="member-modal__ribbon">' + esc(branch.name) + '</span>' +
        '<div class="member-modal__portrait">' + portraitFor(member, branch) + '</div>' +
        '<div class="member-modal__visual-foot"><span>' + esc(branch.name) + (branch.since ? ' • с ' + esc(branch.since) : '') + '</span>' + icon('i-star8') + '</div>' +
      '</div>' +
      '<div class="member-modal__content">' +
        '<div class="member-modal__scroll">' +
          '<div class="member-modal__topline"><span class="chip chip--accent">' + esc(member.relation || 'родной человек') + '</span><span class="member-modal__gen">' + esc(generationLabel(member.generation)) + '</span></div>' +
          '<h2 id="member-modal-title">' + esc(member.name) + '</h2>' +
          (member.fullName && member.fullName !== member.name ? '<p class="member-modal__fullname">' + esc(member.fullName) + '</p>' : '') +
          (meta.length ? '<div class="member-modal__meta">' + meta.join('') + '</div>' : '') +
          (member.quote ? '<blockquote class="member-quote">' + esc(member.quote) + '</blockquote>' : '') +
          '<div class="member-bio">' + paragraphs.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div>' +
          (facts.length ? '<div class="member-facts">' + facts.map(function (f) {
            return '<div class="member-fact"><small>' + esc(f.label || 'Факт') + '</small><strong>' + esc(f.value || '—') + '</strong></div>';
          }).join('') + '</div>' : '') +
          (tags.length ? '<div class="member-tags">' + tags.map(function (t) { return '<span class="member-tag">' + esc(t) + '</span>'; }).join('') + '</div>' : '') +
          '<div class="member-modal__nav">' +
            '<button type="button" class="member-nav member-nav--prev" data-action="prev-member"' + (prev ? '' : ' disabled') + '>' +
              '<small>Предыдущий</small><strong>' + icon('i-back') + (prev ? esc(prev.name) : '—') + '</strong></button>' +
            '<span class="member-nav__count">' + (index + 1) + ' / ' + total + '</span>' +
            '<button type="button" class="member-nav member-nav--next" data-action="next-member"' + (next ? '' : ' disabled') + '>' +
              '<small>Следующий</small><strong>' + (next ? esc(next.name) : '—') + icon('i-arrow') + '</strong></button>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function overlayTemplate(branch, member, index, total) {
    return '<div class="overlay overlay--member" id="member-overlay">' +
      '<button type="button" class="overlay__backdrop" data-action="close-member" aria-label="Закрыть историю" tabindex="-1"></button>' +
      memberModalTemplate(branch, member, index, total) +
    '</div>';
  }

  function updateModal(memberId, opts) {
    opts = opts || {};
    var branch = state.data.branches[state.currentBranch];
    if (!branch) return;
    var overlay = document.getElementById('member-overlay');
    if (!memberId) {
      if (overlay) finishMemberOverlay(overlay, false, null);
      return;
    }
    var index = -1;
    for (var i = 0; i < branch.members.length; i++) if (branch.members[i].id === memberId) { index = i; break; }
    if (index === -1) {
      if (overlay) finishMemberOverlay(overlay, false, null);
      history.replaceState(null, '', '#/branch/' + branch.id);
      return;
    }
    var member = branch.members[index];
    if (overlay && state.memberModalId === memberId && overlay.querySelector('.member-modal')) return;

    if (!overlay) {
      state.modalTrigger = document.activeElement && document.activeElement.classList && document.activeElement.classList.contains('member-card') ? document.activeElement : null;
      overlayRoot.insertAdjacentHTML('beforeend', overlayTemplate(branch, member, index, branch.members.length));
      state.memberModalId = memberId;
      state.memberClosing = false;
      lockScroll();
      var modal = overlayRoot.querySelector('#member-overlay .member-modal');
      if (modal) modal.focus({ preventScroll: true });
    } else {
      state.memberModalId = memberId;
      var old = overlay.querySelector('.member-modal');
      if (old) old.outerHTML = memberModalTemplate(branch, member, index, branch.members.length);
      var newModal = overlay.querySelector('.member-modal');
      if (opts.focusAction) {
        var btn = overlay.querySelector('[data-action="' + opts.focusAction + '"]');
        if (btn && !btn.disabled) btn.focus({ preventScroll: true });
        else if (newModal) newModal.focus({ preventScroll: true });
      } else if (newModal) {
        newModal.focus({ preventScroll: true });
      }
    }
  }

  function finishMemberOverlay(overlay, pushUrl, memberId) {
    if (!overlay || overlay.dataset.closed === '1') return;
    overlay.dataset.closed = '1';
    if (pushUrl && state.currentBranch) {
      var branchHash = '#/branch/' + state.currentBranch;
      if (location.hash !== branchHash) history.pushState(null, '', branchHash);
    }
    if (overlay.parentNode) overlay.remove();
    state.memberClosing = false;
    state.memberModalId = null;
    unlockScroll();
    var trigger = state.modalTrigger;
    state.modalTrigger = null;
    if (trigger && document.contains(trigger)) {
      trigger.focus({ preventScroll: true });
    } else if (memberId) {
      var card = app.querySelector('.member-card[data-member="' + cssEscape(memberId) + '"]');
      if (card) card.focus({ preventScroll: true });
    }
  }

  function closeMemberModal(immediate) {
    var overlay = document.getElementById('member-overlay');
    if (!overlay) { unlockScroll(); return; }
    if (immediate) {
      finishMemberOverlay(overlay, false, state.memberModalId);
      return;
    }
    if (state.memberClosing) return;
    state.memberClosing = true;
    overlay.classList.add('is-closing');
    var closedId = state.memberModalId;
    setTimeout(function () {
      finishMemberOverlay(overlay, true, closedId);
    }, 240);
  }

  function stepMember(direction, focusAction) {
    var branch = state.data.branches[state.currentBranch];
    if (!branch || branch.members.length < 2) return;
    var idx = -1;
    for (var i = 0; i < branch.members.length; i++) if (branch.members[i].id === state.memberModalId) { idx = i; break; }
    if (idx === -1) return;
    var next = branch.members[(idx + direction + branch.members.length) % branch.members.length];
    history.replaceState(null, '', '#/branch/' + branch.id + '/' + next.id);
    updateModal(next.id, { focusAction: focusAction });
  }

  /* ---------- Фильтр членов семьи ---------- */
  function applyFilter(gen) {
    var branch = state.data.branches[state.currentBranch];
    if (!branch) return;
    state.currentFilter = gen;
    var grid = document.getElementById('members-grid');
    if (!grid) return;
    var list = gen === 'all' ? branch.members : branch.members.filter(function (m) { return String(m.generation) === String(gen); });
    if (list.length) {
      grid.innerHTML = list.map(function (m, i) { return memberCardTemplate(m, branch, i); }).join('');
    } else {
      grid.innerHTML = '<div class="members-empty"><strong>Здесь пока никого нет</strong><p>Но это легко исправить — добавьте членов семьи в редакторе.</p>' +
        '<button type="button" class="btn btn--accent btn--small" data-action="open-editor">' + icon('i-edit') + 'Открыть редактор</button></div>';
    }
    app.querySelectorAll('.filter-chip').forEach(function (chip) {
      var active = chip.getAttribute('data-filter') === gen;
      chip.classList.toggle('is-active', active);
      chip.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  /* ---------- Маршрутизация ---------- */
  function parseHash() {
    var raw = String(location.hash || '').replace(/^#\/?/, '');
    var parts = raw.split('/').filter(Boolean).map(function (p) { try { return decodeURIComponent(p); } catch (e) { return p; } });
    if (parts[0] === 'branch' && parts[1] && state.data.branches[parts[1]]) {
      return { name: 'branch', branchId: parts[1], memberId: parts[2] || null };
    }
    return { name: 'home' };
  }

  function renderHome() {
    disposeScenes();
    var existing = document.getElementById('member-overlay');
    if (existing) finishMemberOverlay(existing, false, null);
    state.currentView = 'home';
    state.currentBranch = null;
    state.currentFilter = 'all';
    state.memberModalId = null;
    document.body.dataset.route = 'home';
    document.body.dataset.theme = 'home';
    setActiveNav('home');
    app.dataset.view = 'home';
    app.innerHTML = homeTemplate();
    document.title = 'Оила — наша семейная книга';
    initReveal(app);
    initTilt(app);
    mountScene('home', 'home-scene', 'home-stage');
    closeNav();
  }

  function renderBranch(branchId) {
    var branch = state.data.branches[branchId];
    if (!branch) { location.hash = '#/'; return; }
    disposeScenes();
    var existing = document.getElementById('member-overlay');
    if (existing) finishMemberOverlay(existing, false, null);
    state.currentView = 'branch';
    state.currentBranch = branchId;
    state.currentFilter = 'all';
    state.memberModalId = null;
    document.body.dataset.route = 'branch';
    document.body.dataset.theme = branch.theme;
    setActiveNav(branchId);
    app.dataset.view = 'branch';
    app.innerHTML = branchTemplate(branch);
    document.title = branch.name + ' — Оила';
    initReveal(app);
    mountScene('branch', 'branch-scene', 'branch-stage', branch.theme);
    closeNav();
    window.scrollTo(0, 0);
  }

  function renderRoute() {
    var route = parseHash();
    if (route.name === 'home') {
      var sameHome = state.currentView === 'home';
      if (!sameHome) renderHome();
      else window.scrollTo({ top: 0, behavior: state.reduced ? 'auto' : 'smooth' });
      return;
    }
    var sameBranch = state.currentView === 'branch' && state.currentBranch === route.branchId;
    if (!sameBranch) renderBranch(route.branchId);
    updateModal(route.memberId || null);
  }

  /* ---------- Действия ---------- */
  function openEditorFlow(focus) {
    if (!window.OilaEditor) return;
    var focusTab = focus === 'branch' ? 'branch' : 'members';
    var st = apiState();
    if (st.mode !== 'server') { window.OilaEditor.open(focusTab); return; }
    var auth = st.auth || {};
    if (auth.canEdit) { window.OilaEditor.open(focusTab); return; }
    if (auth.setupRequired) {
      if (window.OilaAuthUI) window.OilaAuthUI.showSetup();
      return;
    }
    if (!window.OilaAuthUI) return;
    window.OilaAuthUI.promptLogin('editor').then(function (ok) {
      var fresh = apiState();
      if (ok && fresh.auth && fresh.auth.canEdit) window.OilaEditor.open(focusTab);
    });
  }

  function handleAction(el) {
    var action = el.getAttribute('data-action');
    if (!action) return;
    if (action === 'open-editor') {
      openEditorFlow(el.getAttribute('data-editor-focus') || 'members');
      return;
    }
    if (action === 'reset-scene') {
      var ctrl = state.currentView === 'branch' ? state.branchScene : state.homeScene;
      if (ctrl && ctrl.reset) { ctrl.reset(); toast('Ракурс сброшен'); }
      return;
    }
    if (action === 'close-member') { closeMemberModal(false); return; }
    if (action === 'prev-member') { stepMember(-1, 'prev-member'); return; }
    if (action === 'next-member') { stepMember(1, 'next-member'); return; }
  }

  /* ---------- Глобальные события ---------- */
  function onDocumentClick(e) {
    var actionEl = e.target.closest ? e.target.closest('[data-action]') : null;
    if (actionEl) { handleAction(actionEl); return; }

    if (window.OilaEditor && window.OilaEditor.isOpen()) return;

    var filterEl = e.target.closest ? e.target.closest('[data-filter]') : null;
    if (filterEl) { applyFilter(filterEl.getAttribute('data-filter')); return; }

    var scrollEl = e.target.closest ? e.target.closest('[data-scroll]') : null;
    if (scrollEl) {
      var target = document.getElementById(scrollEl.getAttribute('data-scroll'));
      if (target) target.scrollIntoView({ behavior: state.reduced ? 'auto' : 'smooth', block: 'start' });
      return;
    }

    var card = e.target.closest ? e.target.closest('.member-card') : null;
    if (card && state.currentBranch) {
      var memberId = card.getAttribute('data-member');
      if (memberId) {
        state.modalTrigger = card;
        location.hash = '#/branch/' + state.currentBranch + '/' + memberId;
      }
      return;
    }

    var flip = e.target.closest ? e.target.closest('.flip-card') : null;
    if (flip) {
      var on = flip.classList.toggle('is-flipped');
      flip.setAttribute('aria-pressed', on ? 'true' : 'false');
      return;
    }

    var stage = e.target.closest ? e.target.closest('.stage-card canvas') : null;
    if (stage) return;

    if (nav && nav.classList.contains('is-open') && !e.target.closest('#primary-nav') && !e.target.closest('#nav-toggle')) closeNav();
  }

  function onKeydown(e) {
    if (window.OilaAuthUI && window.OilaAuthUI.isOpen()) return;
    if (window.OilaEditor && window.OilaEditor.isOpen()) return; // редактор обрабатывает клавиши сам
    var overlay = document.getElementById('member-overlay');
    if (overlay) {
      if (e.key === 'Escape') { e.preventDefault(); closeMemberModal(false); return; }
      if (e.key === 'ArrowLeft') { e.preventDefault(); stepMember(-1, 'prev-member'); return; }
      if (e.key === 'ArrowRight') { e.preventDefault(); stepMember(1, 'next-member'); return; }
      if (e.key === 'Tab') {
        var modal = overlay.querySelector('.member-modal');
        if (!modal) return;
        var focusables = Array.prototype.slice.call(modal.querySelectorAll('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')).filter(function (el) {
          return el.offsetParent !== null;
        });
        if (!focusables.length) { e.preventDefault(); modal.focus(); return; }
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === modal)) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        return;
      }
    }
    if (e.key === 'Escape' && nav && nav.classList.contains('is-open')) { closeNav(); if (navToggle) navToggle.focus(); }
  }

  function onNavToggle() {
    if (!nav || !navToggle) return;
    var open = nav.classList.toggle('is-open');
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    navToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  }

  /* ---------- Запуск ---------- */
  function initEditor() {
    if (!window.OilaEditor) return;
    window.OilaEditor.init({
      getData: function () { return state.data; },
      setData: function (data) { state.data = data; },
      getCurrentBranch: function () { return state.currentBranch; },
      rerenderAfterSave: function () {
        if (state.currentView === 'branch' && state.currentBranch) renderBranch(state.currentBranch);
        else renderHome();
      },
      persist: persistData,
      persistLogout: persistLogout,
      apiInfo: apiState,
      isServer: function () { return apiState().mode === 'server'; },
      payloadBytes: payloadBytes,
      payloadLimit: payloadLimit,
      storageKey: STORAGE_KEY,
      defaults: DEFAULTS,
      deepClone: clone,
      normalizeData: normalizeData,
      toast: toast,
      lockScroll: lockScroll,
      unlockScroll: unlockScroll,
      icon: icon,
      portraitFor: portraitFor,
      closeMemberModalNow: function () {
        var overlay = document.getElementById('member-overlay');
        if (overlay) finishMemberOverlay(overlay, false, null);
      }
    });
  }

  function init() {
    var yearEl = document.getElementById('footer-year');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());

    if (navToggle) navToggle.addEventListener('click', onNavToggle);
    if (nav) nav.addEventListener('click', function (e) { if (e.target.closest('.nav__link')) closeNav(); });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('hashchange', function () { renderRoute(); });
    document.addEventListener('click', onDocumentClick);
    document.addEventListener('keydown', onKeydown);
    onScroll();
    if (window.OilaAuthUI) window.OilaAuthUI.init({ toast: toast });

    var boot = window.OilaApi
      ? window.OilaApi.init()
      : Promise.resolve({ mode: 'local', reason: 'file', meta: null, auth: { canEdit: true }, error: null });

    function start(apiBootState) {
      state.api = apiBootState || apiState();
      var loaded = loadData();
      state.data = loaded.data;
      updateFooterNote();
      initEditor();
      if (apiBootState && apiBootState.error && apiBootState.error.status >= 500) {
        toast('Сервер семейной книги временно недоступен — открыта локальная версия', 'error');
      }
      renderRoute();
    }

    boot.then(start).catch(function (err) {
      console.error('[Оила] Не удалось запустить приложение:', err);
      start({ mode: 'local', reason: 'offline', meta: null, auth: { canEdit: true }, error: null });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
