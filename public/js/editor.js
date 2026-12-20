/* Оила — редактор семейной книги: люди, фото, описания ветвей, резервные копии */
(function () {
  'use strict';

  var P = window.OilaPortraits;
  var ctx = null;
  var ed = null; // { draft, branchId, tab, memberId, dirty, confirmDelete, opener }

  var PRESETS = [
    ['elderMan', 'Пожилой мужчина'],
    ['elderWoman', 'Пожилая женщина'],
    ['man', 'Мужчина'],
    ['woman', 'Женщина'],
    ['boy', 'Мальчик / парень'],
    ['girl', 'Девочка / девушка']
  ];

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function $(id) { return document.getElementById(id); }
  function overlay() { return $('editor-overlay'); }
  function modal() { return $('editor-modal'); }
  function branch() { return ed ? ed.draft.branches[ed.branchId] : null; }
  function currentMember() {
    var b = branch();
    if (!b || ed.tab !== 'members' || !ed.memberId) return null;
    for (var i = 0; i < b.members.length; i++) if (b.members[i].id === ed.memberId) return b.members[i];
    return null;
  }
  function currentTarget() { return ed.tab === 'branch' ? branch() : currentMember(); }

  function setPath(obj, path, value) {
    var parts = path.split('.');
    var cur = obj;
    for (var i = 0; i < parts.length - 1; i++) {
      if (cur[parts[i]] == null) cur[parts[i]] = {};
      cur = cur[parts[i]];
    }
    cur[parts[parts.length - 1]] = value;
  }

  function presetOf(m) {
    if (m.preset) {
      for (var i = 0; i < PRESETS.length; i++) if (PRESETS[i][0] === m.preset) return m.preset;
    }
    var l = m.look || {};
    if (l.elder) return l.female ? 'elderWoman' : 'elderMan';
    if (Number(m.generation) === 3) return l.female ? 'girl' : 'boy';
    return l.female ? 'woman' : 'man';
  }

  /* ============================================================
     Оболочка редактора
     ============================================================ */
  function asideFootTemplate() {
    var info = ctx.apiInfo ? ctx.apiInfo() : { mode: 'local', reason: 'file' };
    if (info.mode === 'server') {
      var storage = (info.meta && info.meta.storage) || {};
      var html = '';
      if (storage.persistent) {
        html += '<p>Изменения сохраняются на сервере и сразу видны всем гостям. Резервная копия — кнопка «Экспорт».</p>';
      } else {
        html += '<p class="editor-foot-warning">Внимание: постоянное хранилище не подключено. Изменения могут пропасть после перезапуска сервера — подключите Upstash Redis в Vercel (Storage → Marketplace).</p>';
      }
      if (info.auth && info.auth.passwordRequired) {
        html += '<button type="button" class="editor-foot-link" data-editor-action="logout">Выйти из редактора</button>';
      }
      return html;
    }
    if (info.reason === 'offline') {
      return '<p>Сервер семейной книги сейчас недоступен, поэтому изменения сохраняются только в этом браузере. Скачайте резервную копию через «Экспорт».</p>';
    }
    return '<p>Локальный режим: изменения сохраняются только в этом браузере. Скачайте резервную копию через «Экспорт», чтобы перенести книгу на другое устройство.</p>';
  }

  function shellTemplate() {
    return '<div class="overlay overlay--editor" id="editor-overlay">' +
      '<button type="button" class="overlay__backdrop" data-editor-action="backdrop" aria-label="Закрыть редактор" tabindex="-1"></button>' +
      '<div class="editor-modal" id="editor-modal" role="dialog" aria-modal="true" aria-labelledby="editor-title" tabindex="-1">' +
        '<header class="editor__top">' +
          '<div class="editor__title-wrap">' +
            '<span class="editor__title-icon">' + ctx.icon('i-edit') + '</span>' +
            '<div class="editor__title"><h2 id="editor-title">Редактор семейной книги</h2><p>Заполните карточки, загрузите настоящие фото и сохраните изменения.</p></div>' +
          '</div>' +
          '<div class="editor__top-actions">' +
            '<button type="button" class="editor-btn" data-editor-action="export" title="Скачать резервную копию" aria-label="Скачать резервную копию">' + ctx.icon('i-download') + '<span class="editor-btn__label">Экспорт</span></button>' +
            '<button type="button" class="editor-btn" data-editor-action="import" title="Загрузить данные из файла" aria-label="Загрузить данные из файла">' + ctx.icon('i-upload') + '<span class="editor-btn__label">Импорт</span></button>' +
            '<button type="button" class="editor-btn" data-editor-action="reset" title="Вернуть демонстрационные данные" aria-label="Вернуть демонстрационные данные">' + ctx.icon('i-rotate') + '<span class="editor-btn__label">Сброс</span></button>' +
            '<button type="button" class="editor-btn editor-btn--accent" id="editor-save" data-editor-action="save" title="Сохранить изменения" aria-label="Сохранить изменения"><span class="editor-dirty-dot"></span>' + ctx.icon('i-check') + '<span class="editor-btn__label" data-editor-save-label>Сохранить</span></button>' +
            '<button type="button" class="editor-btn editor-btn--close" data-editor-action="close" title="Закрыть редактор" aria-label="Закрыть редактор">' + ctx.icon('i-close') + '</button>' +
          '</div>' +
        '</header>' +
        '<div class="editor__body">' +
          '<aside class="editor__aside">' +
            '<div class="editor-tabs" role="tablist" aria-label="Разделы редактора">' +
              '<button type="button" class="editor-tab" role="tab" data-editor-tab="members">Члены семьи</button>' +
              '<button type="button" class="editor-tab" role="tab" data-editor-tab="branch">О ветви</button>' +
            '</div>' +
            '<div class="editor-branch-switch" role="group" aria-label="Выбор ветви">' +
              '<button type="button" class="editor-branch-btn" data-editor-branch="yaqubovlar">Yaqubovlar</button>' +
              '<button type="button" class="editor-branch-btn" data-editor-branch="yusupovlar">Yusupovlar</button>' +
            '</div>' +
            '<div class="editor-list" id="editor-list"></div>' +
            '<button type="button" class="editor-btn editor-add" id="editor-add" data-editor-action="add-member">+ Добавить члена семьи</button>' +
            '<div class="editor__aside-foot" id="editor-aside-foot">' + asideFootTemplate() + '</div>' +
          '</aside>' +
          '<section class="editor__main" id="editor-main" aria-live="polite"></section>' +
        '</div>' +
        '<input type="file" id="editor-import-input" class="visually-hidden" accept="application/json,.json" aria-hidden="true" tabindex="-1">' +
      '</div>' +
    '</div>';
  }

  /* ============================================================
     Боковой список
     ============================================================ */
  function asideListTemplate() {
    var b = branch();
    if (!b) return '';
    if (ed.tab === 'branch') {
      return '<div class="editor-aside-note">Здесь вы редактируете шапку страницы <strong>' + esc(b.name) + '</strong>: подзаголовок, описание, девиз и три семейные традиции. Изменения появятся на сайте после нажатия «Сохранить».</div>';
    }
    if (!b.members.length) {
      return '<div class="editor-aside-note">В этой ветви пока нет людей. Нажмите «Добавить члена семьи», чтобы создать первую карточку.</div>';
    }
    return b.members.map(function (m) {
      var active = m.id === ed.memberId;
      return '<button type="button" class="editor-item' + (active ? ' is-active' : '') + '" data-editor-member="' + esc(m.id) + '">' +
        '<span class="editor-item__thumb">' + ctx.portraitFor(m, b) + '</span>' +
        '<span class="editor-item__text"><strong>' + esc(m.name || 'Без имени') + '</strong><small>' + esc(m.role || 'Член семьи') + '</small></span>' +
      '</button>';
    }).join('');
  }

  /* ============================================================
     Форма члена семьи
     ============================================================ */
  function photoEditorTemplate(m, b) {
    var preset = presetOf(m);
    var options = PRESETS.map(function (p) {
      return '<option value="' + p[0] + '"' + (p[0] === preset ? ' selected' : '') + '>' + p[1] + '</option>';
    }).join('');
    var status = m.photo ?
      '<strong>Ваше фото</strong> <span>· оно показывается вместо иллюстрации</span>' :
      '<strong>Иллюстрация-заглушка</strong> <span>· загрузите настоящее фото, чтобы заменить её</span>';
    return '<div class="photo-editor" id="photo-editor-live">' +
      '<div class="photo-editor__preview">' + ctx.portraitFor(m, b) + '</div>' +
      '<div class="photo-editor__controls">' +
        '<div class="photo-editor__status">' + status + '</div>' +
        '<div class="photo-editor__buttons">' +
          '<label class="editor-btn" for="editor-photo-input">' + ctx.icon('i-upload') + (m.photo ? 'Заменить фото' : 'Загрузить фото') + '</label>' +
          (m.photo ? '<button type="button" class="editor-btn editor-btn--danger" data-editor-action="remove-photo">' + ctx.icon('i-trash') + 'Убрать фото</button>' : '') +
        '</div>' +
        '<div class="form-field photo-editor__preset"><label for="editor-preset">Иллюстрация-заглушка (если нет фото)</label>' +
          '<select id="editor-preset">' + options + '</select></div>' +
        '<p class="form-hint">Фото автоматически обрежется до формата 4:5 и сохранится вместе с книгой. Лучше всего подходит вертикальный портрет.</p>' +
        '<input type="file" id="editor-photo-input" class="visually-hidden" accept="image/jpeg,image/png,image/webp,image/*">' +
      '</div>' +
    '</div>';
  }

  function memberFormTemplate(m, b) {
    var genOptions = ['1', '2', '3'].map(function (g) {
      var label = (ed.draft.generations && ed.draft.generations[g]) || ('Поколение ' + g);
      return '<option value="' + g + '"' + (String(m.generation) === g ? ' selected' : '') + '>' + esc(label) + '</option>';
    }).join('');
    var facts = (m.facts || []).slice(0, 3);
    while (facts.length < 3) facts.push({ label: '', value: '' });

    return '<div class="editor-form" id="editor-form">' +
      '<div class="editor-form__head"><div><h3>' + esc(m.name || 'Новый член семьи') + '</h3><p>Карточка появится на странице ветви ' + esc(b.name) + '. Нажмите на неё на сайте — и откроется эта история.</p></div></div>' +
      '<form autocomplete="off" onsubmit="return false">' +

        '<div class="form-section">' +
          '<div class="form-section__title">Портрет</div>' +
          photoEditorTemplate(m, b) +
        '</div>' +

        '<div class="form-section">' +
          '<div class="form-section__title">Главное</div>' +
          '<div class="form-grid">' +
            '<div class="form-field"><label for="f-name">Имя на сайте *</label><input id="f-name" type="text" data-field="name" value="' + esc(m.name) + '" placeholder="Например, Азиз" maxlength="60"></div>' +
            '<div class="form-field"><label for="f-full">Полное имя</label><input id="f-full" type="text" data-field="fullName" value="' + esc(m.fullName) + '" placeholder="Азиз Тимурович" maxlength="100"></div>' +
            '<div class="form-field"><label for="f-role">Роль в семье</label><input id="f-role" type="text" data-field="role" value="' + esc(m.role) + '" placeholder="Художник и заводила" maxlength="80"></div>' +
            '<div class="form-field"><label for="f-relation">Кем приходится</label><input id="f-relation" type="text" data-field="relation" value="' + esc(m.relation) + '" placeholder="сын, бабушка, дядя…" maxlength="50"></div>' +
            '<div class="form-field"><label for="f-gen">Поколение</label><select id="f-gen" data-field="generation">' + genOptions + '</select></div>' +
            '<div class="form-field"><label for="f-years">Возраст или годы</label><input id="f-years" type="text" data-field="years" value="' + esc(m.years) + '" placeholder="17 лет" maxlength="40"></div>' +
            '<div class="form-field"><label for="f-born">Год рождения</label><input id="f-born" type="text" data-field="born" value="' + esc(m.born) + '" placeholder="2009" maxlength="20"></div>' +
            '<div class="form-field"><label for="f-city">Город</label><input id="f-city" type="text" data-field="city" value="' + esc(m.city) + '" placeholder="Ташкент" maxlength="60"></div>' +
            '<div class="form-field form-field--full"><label class="form-check"><input type="checkbox" data-field="favorite"' + (m.favorite ? ' checked' : '') + '><span>Отметить сердечком как особенного человека</span></label></div>' +
          '</div>' +
        '</div>' +

        '<div class="form-section">' +
          '<div class="form-section__title">История</div>' +
          '<div class="form-grid">' +
            '<div class="form-field form-field--full"><label for="f-quote">Цитата или любимая фраза</label><input id="f-quote" type="text" data-field="quote" value="' + esc(m.quote) + '" placeholder="Дерево держится корнями, а семья — памятью." maxlength="220"></div>' +
            '<div class="form-field form-field--full"><label for="f-bio">О человеке</label><textarea id="f-bio" data-field="bio" placeholder="Расскажите историю: чем занимается, что любит, что важно для семьи…">' + esc(m.bio) + '</textarea><span class="form-hint">Разделите текст на абзацы пустой строкой — в карточке они оформятся красиво.</span></div>' +
            '<div class="form-field form-field--full"><label for="f-tags">Теги</label><input id="f-tags" type="text" data-field="tags" value="' + esc((m.tags || []).join(', ')) + '" placeholder="Сад, Плов, Наставник"><span class="form-hint">Перечислите через запятую — они появятся внизу карточки.</span></div>' +
          '</div>' +
        '</div>' +

        '<div class="form-section">' +
          '<div class="form-section__title">Три факта</div>' +
          '<div class="form-grid form-grid--facts">' +
            facts.map(function (f, i) {
              return '<div class="fact-edit">' +
                '<span class="fact-edit__num" aria-hidden="true">' + (i + 1) + '</span>' +
                '<div class="form-field"><label for="f-fact-' + i + '-l">Подпись</label><input id="f-fact-' + i + '-l" type="text" data-field="facts.' + i + '.label" value="' + esc(f.label) + '" placeholder="' + ['Любимое дело', 'Хобби', 'Суперсила'][i] + '" maxlength="40"></div>' +
                '<div class="form-field"><label for="f-fact-' + i + '-v">Значение</label><input id="f-fact-' + i + '-v" type="text" data-field="facts.' + i + '.value" value="' + esc(f.value) + '" placeholder="Например, яблоневый сад" maxlength="80"></div>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</div>' +

        '<div class="edu-actions">' +
          '<button type="button" class="editor-btn editor-btn--danger" id="editor-delete" data-editor-action="delete-member">' + ctx.icon('i-trash') + 'Удалить члена семьи</button>' +
          '<span class="edu-actions__note">* обязательное поле</span>' +
          '<div class="edu-actions__right">' +
            '<button type="button" class="btn btn--ghost btn--small" data-editor-action="close">Отмена</button>' +
            '<button type="button" class="btn btn--accent btn--small" data-editor-action="save">' + ctx.icon('i-check') + 'Сохранить</button>' +
          '</div>' +
        '</div>' +
      '</form>' +
    '</div>';
  }

  /* ============================================================
     Форма ветви
     ============================================================ */
  function branchFormTemplate(b) {
    var traditions = (b.traditions || []).slice(0, 3);
    while (traditions.length < 3) traditions.push({ title: '', text: '' });
    return '<div class="editor-form" id="editor-form">' +
      '<div class="editor-form__head"><div><h3>О ветви «' + esc(b.name) + '»</h3><p>Эти тексты видят гости в шапке страницы и в блоке семейных традиций. Название ветви остаётся неизменным.</p></div></div>' +
      '<form autocomplete="off" onsubmit="return false">' +
        '<div class="form-section">' +
          '<div class="form-section__title">Характер ветви</div>' +
          '<div class="form-grid">' +
            '<div class="form-field form-field--full"><label for="b-tagline">Подзаголовок</label><input id="b-tagline" type="text" data-field="tagline" value="' + esc(b.tagline) + '" placeholder="Ветвь, где пахнет яблоками и тёплым хлебом" maxlength="140"></div>' +
            '<div class="form-field form-field--full"><label for="b-desc">Описание</label><textarea id="b-desc" data-field="description" placeholder="Несколько тёплых слов о вашей семье…">' + esc(b.description) + '</textarea></div>' +
            '<div class="form-field"><label for="b-note">Заметка на облачке</label><input id="b-note" type="text" data-field="heroNote" value="' + esc(b.heroNote) + '" placeholder="Дом, открытый для гостей" maxlength="80"></div>' +
            '<div class="form-field"><label for="b-motto">Девиз ветви</label><input id="b-motto" type="text" data-field="motto" value="' + esc(b.motto) + '" placeholder="«Где яблоня цветёт — там и дом ждёт»" maxlength="160"></div>' +
          '</div>' +
        '</div>' +
        '<div class="form-section">' +
          '<div class="form-section__title">Детали</div>' +
          '<div class="form-grid">' +
            '<div class="form-field"><label for="b-order">Порядковый номер ветви</label><input id="b-order" type="text" data-field="order" value="' + esc(b.order) + '" placeholder="Ветвь первая" maxlength="40"></div>' +
            '<div class="form-field"><label for="b-since">Год основания</label><input id="b-since" type="text" data-field="since" value="' + esc(b.since) + '" placeholder="1979" maxlength="10"></div>' +
            '<div class="form-field"><label for="b-location">Город</label><input id="b-location" type="text" data-field="location" value="' + esc(b.location) + '" placeholder="Ташкент" maxlength="60"></div>' +
          '</div>' +
        '</div>' +
        '<div class="form-section">' +
          '<div class="form-section__title">Три семейные традиции</div>' +
          '<div class="form-grid form-grid--facts">' +
            traditions.map(function (t, i) {
              return '<div class="tradition-edit">' +
                '<span class="fact-edit__num" aria-hidden="true">' + (i + 1) + '</span>' +
                '<div class="form-field"><label for="b-tr-' + i + '-t">Название</label><input id="b-tr-' + i + '-t" type="text" data-field="traditions.' + i + '.title" value="' + esc(t.title) + '" placeholder="Например, пятничный плов" maxlength="70"></div>' +
                '<div class="form-field"><label for="b-tr-' + i + '-x">Описание</label><textarea id="b-tr-' + i + '-x" class="textarea-short" data-field="traditions.' + i + '.text" placeholder="Как это происходит в вашей семье?">' + esc(t.text) + '</textarea></div>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</div>' +
        '<div class="edu-actions">' +
          '<span class="edu-actions__note">Изменения появятся на сайте после сохранения</span>' +
          '<div class="edu-actions__right">' +
            '<button type="button" class="btn btn--ghost btn--small" data-editor-action="close">Отмена</button>' +
            '<button type="button" class="btn btn--accent btn--small" data-editor-action="save">' + ctx.icon('i-check') + 'Сохранить</button>' +
          '</div>' +
        '</div>' +
      '</form>' +
    '</div>';
  }

  function emptyMembersTemplate() {
    return '<div class="editor-empty"><h3>В этой ветви пока никого нет</h3><p>Добавьте первого человека — загрузите фото, имя и короткую историю.</p>' +
      '<button type="button" class="btn btn--accent btn--small" data-editor-action="add-member">+ Добавить члена семьи</button></div>';
  }

  /* ============================================================
     Обновление интерфейса
     ============================================================ */
  function syncDirty() {
    var btn = $('editor-save');
    if (!btn) return;
    btn.classList.toggle('is-dirty', !!ed.dirty);
    btn.disabled = !!ed.saving || !ed.dirty;
  }

  function setSaving(saving) {
    if (!ed) return;
    ed.saving = !!saving;
    var top = $('editor-save');
    if (top) {
      top.classList.toggle('is-saving', ed.saving);
      var label = top.querySelector('[data-editor-save-label]');
      if (label) label.textContent = ed.saving ? 'Сохраняю…' : 'Сохранить';
    }
    var overlayEl = overlay();
    if (overlayEl) {
      overlayEl.querySelectorAll('[data-editor-action="save"]').forEach(function (btn) {
        btn.disabled = ed.saving || (btn.id === 'editor-save' && !ed.dirty);
      });
    }
    syncDirty();
  }

  function updateAsideList() {
    var list = $('editor-list');
    if (list && ed) list.innerHTML = asideListTemplate();
  }

  function refreshPhoto() {
    var live = $('photo-editor-live');
    var m = currentMember();
    var b = branch();
    if (!live || !m || !b) return;
    live.outerHTML = photoEditorTemplate(m, b);
    updateAsideList();
    syncDirty();
  }

  function refreshEditor(opts) {
    opts = opts || {};
    var m = modal();
    if (!m || !ed) return;
    var b = branch();
    m.dataset.theme = b.theme;
    m.querySelectorAll('[data-editor-tab]').forEach(function (t) {
      var active = t.getAttribute('data-editor-tab') === ed.tab;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    m.querySelectorAll('[data-editor-branch]').forEach(function (t) {
      var active = t.getAttribute('data-editor-branch') === ed.branchId;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    updateAsideList();
    var addBtn = $('editor-add');
    if (addBtn) addBtn.style.display = ed.tab === 'members' ? '' : 'none';
    var main = $('editor-main');
    if (main) {
      if (ed.tab === 'branch') {
        main.innerHTML = branchFormTemplate(b);
      } else {
        var member = currentMember();
        main.innerHTML = member ? memberFormTemplate(member, b) : emptyMembersTemplate();
      }
      if (opts.resetScroll !== false) main.scrollTop = 0;
    }
    syncDirty();
    if (opts.focusSelector) {
      var el = m.querySelector(opts.focusSelector);
      if (el) { el.focus({ preventScroll: true }); if (el.select) el.select(); }
    }
  }

  function markDirty() {
    if (!ed) return;
    ed.dirty = true;
    syncDirty();
  }

  /* ============================================================
     Действия с полями
     ============================================================ */
  function applyField(el) {
    if (!ed) return;
    var target = currentTarget();
    if (!target) return;
    var field = el.getAttribute('data-field');
    if (!field) return;
    var value = el.type === 'checkbox' ? el.checked : el.value;
    if (field === 'tags') {
      target.tags = String(el.value || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    } else if (field === 'generation') {
      target.generation = Number(value) || 3;
    } else {
      setPath(target, field, value);
    }
    markDirty();
    if (ed.tab === 'members' && (field === 'name' || field === 'role')) {
      updateAsideList();
      var headTitle = document.querySelector('#editor-form .editor-form__head h3');
      if (headTitle && field === 'name') headTitle.textContent = target.name || 'Новый член семьи';
      if (field === 'name') {
        var addBtn = $('editor-add');
        if (addBtn) addBtn.style.display = '';
      }
    }
  }

  function presetOverrides(preset, theme) {
    var teal = theme === 'teal';
    var o = { palette: teal ? 'teal' : 'amber' };
    if (preset === 'elderWoman') {
      o.headwear = 'scarf';
      o.headwearColor = teal ? '#2f7d77' : '#f0e2cc';
      o.headwearDark = teal ? '#1e5d58' : '#d5be9e';
      o.headwearLight = teal ? '#58a39d' : '#fcf4e8';
      o.outfit = teal ? '#1f6f6a' : '#b95432';
      o.outfitShade = teal ? '#164f4b' : '#934023';
      o.accent = '#e0ad5c';
    } else if (preset === 'elderMan') {
      o.headwear = 'doppa';
      o.headwearColor = teal ? '#1f6f6a' : '#b95432';
      o.headwearDark = teal ? '#15534f' : '#8b3a20';
      o.headwearLight = teal ? '#4c9791' : '#d97b57';
      o.glasses = true;
      o.accent = '#d9a14a';
    } else if (preset === 'girl') {
      o.hairStyle = 'braids';
      o.outfit = teal ? '#3a8a84' : '#d89b3f';
      o.outfitShade = teal ? '#25625e' : '#b47b2b';
      o.accent = teal ? '#e8bf78' : '#b95432';
    } else if (preset === 'woman') {
      o.hairStyle = 'long';
      o.outfit = teal ? '#3c8a84' : '#bf5d3c';
      o.outfitShade = teal ? '#28635e' : '#9a4428';
      o.accent = '#e2b05c';
    } else if (preset === 'man') {
      o.facialHair = 'moustache';
      o.outfit = teal ? '#246c67' : '#768e6e';
      o.outfitShade = teal ? '#174b47' : '#576c50';
      o.accent = '#d9a14a';
    } else if (preset === 'boy') {
      o.hairStyle = 'wavy';
      o.outfit = teal ? '#2f7d77' : '#c9a47a';
      o.outfitShade = teal ? '#205853' : '#a58058';
    }
    return o;
  }

  function applyPreset(preset) {
    var m = currentMember();
    var b = branch();
    if (!m || !b) return;
    m.preset = preset;
    m.look = P.look(preset, presetOverrides(preset, b.theme));
    if (preset === 'girl' || preset === 'woman') m.look.female = true;
    markDirty();
    refreshPhoto();
  }

  function processPhoto(file) {
    if (!file) return;
    if (file.type && file.type.indexOf('image/') !== 0) {
      ctx.toast('Выберите файл изображения: JPG, PNG или WebP', 'error');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      ctx.toast('Фото больше 15 МБ — выберите файл поменьше', 'error');
      return;
    }
    var reader = new FileReader();
    reader.onerror = function () { ctx.toast('Не удалось прочитать файл', 'error'); };
    reader.onload = function () {
      var img = new Image();
      img.onerror = function () { ctx.toast('Не удалось открыть фото. Попробуйте JPG или PNG.', 'error'); };
      img.onload = function () {
        try {
          var W = 600, H = 750;
          var canvas = document.createElement('canvas');
          canvas.width = W; canvas.height = H;
          var g = canvas.getContext('2d');
          var sw = img.naturalWidth || img.width;
          var sh = img.naturalHeight || img.height;
          var ratio = W / H;
          var sx = 0, sy = 0, cw = sw, ch = sh;
          if (sw / sh > ratio) { cw = sh * ratio; sx = (sw - cw) / 2; }
          else { ch = sw / ratio; sy = (sh - ch) / 2; }
          g.fillStyle = '#f6eee2';
          g.fillRect(0, 0, W, H);
          g.drawImage(img, sx, sy, cw, ch, 0, 0, W, H);
          // Сжимаем так, чтобы фото занимало мало места в книге и проходило лимит запроса Vercel.
          var data = canvas.toDataURL('image/jpeg', 0.82);
          if (data.length > 170000) data = canvas.toDataURL('image/jpeg', 0.7);
          if (data.length > 230000) data = canvas.toDataURL('image/jpeg', 0.58);
          var m = currentMember();
          if (!m) return;
          m.photo = data;
          markDirty();
          refreshPhoto();
          ctx.toast('Фото добавлено — не забудьте сохранить изменения');
        } catch (err) {
          ctx.toast('Не удалось обработать фото', 'error');
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  /* ============================================================
     Действия редактора
     ============================================================ */
  function addMember() {
    var b = branch();
    if (!b) return;
    var id = 'member-' + Date.now().toString(36) + Math.floor(Math.random() * 1000).toString(36);
    var m = ctx.normalizeData({
      branches: (function () {
        var o = {};
        o[ed.branchId] = { members: [{}] };
        return o;
      })()
    }).branches[ed.branchId].members[0];
    m.id = id;
    m.name = '';
    m.role = 'Член семьи';
    m.relation = 'родной человек';
    m.generation = 3;
    m.city = b.location || '';
    m.preset = 'woman';
    m.look = P.look('woman', presetOverrides('woman', b.theme));
    m.facts = [{ label: 'Любимое дело', value: '' }, { label: 'Хобби', value: '' }, { label: 'Суперсила', value: '' }];
    b.members.push(m);
    ed.tab = 'members';
    ed.memberId = id;
    ed.confirmDelete = false;
    markDirty();
    refreshEditor({ resetScroll: true, focusSelector: '#f-name' });
  }

  function deleteMember() {
    var b = branch();
    var m = currentMember();
    if (!b || !m) return;
    if (!ed.confirmDelete) {
      ed.confirmDelete = true;
      var btn = $('editor-delete');
      if (btn) {
        btn.classList.add('editor-btn--danger-confirm');
        btn.innerHTML = ctx.icon('i-trash') + 'Нажмите ещё раз, чтобы удалить';
        btn.focus();
      }
      return;
    }
    var idx = b.members.indexOf(m);
    b.members.splice(idx, 1);
    ed.confirmDelete = false;
    ed.memberId = b.members.length ? b.members[Math.min(idx, b.members.length - 1)].id : null;
    markDirty();
    refreshEditor({ resetScroll: true });
  }

  function saveErrorMessage(err) {
    if (!err) return 'Не удалось сохранить изменения. Попробуйте ещё раз.';
    if (err.code === 'login_cancelled') return err.message || 'Вход отменён — изменения не сохранены';
    if (err.code === 'payload_too_large' || err.status === 413) return 'Слишком большой объём данных: уменьшите или удалите часть фото и попробуйте снова.';
    if (err.code === 'unconfigured') return 'Редактирование не настроено: добавьте ADMIN_PASSWORD в переменные окружения Vercel.';
    if (err.code === 'local_storage_full' || err.name === 'QuotaExceededError') return 'Не удалось сохранить: в браузере закончилось место. Удалите лишние фото или уменьшите их размер.';
    if (err.code === 'network' || err.code === 'timeout' || err.code === 'offline') return err.message || 'Сервер недоступен. Проверьте соединение и попробуйте ещё раз.';
    if (err.code === 'invalid_data' || err.status === 400) return 'Сервер не принял данные: ' + (err.message || 'проверьте заполнение полей');
    if (err.code === 'login_required') return 'Нужно войти в редактор. Обновите страницу и попробуйте снова.';
    if (err.status >= 500 || err.code === 'storage_error') return 'Сервер не смог сохранить изменения. Попробуйте ещё раз чуть позже.';
    return err.message || 'Не удалось сохранить изменения. Попробуйте ещё раз.';
  }

  function saveEditor() {
    if (!ed || ed.saving) return;
    var cleaned = ctx.normalizeData(ctx.deepClone(ed.draft));
    var ids = ['yaqubovlar', 'yusupovlar'];
    for (var i = 0; i < ids.length; i++) {
      var b = cleaned.branches[ids[i]];
      for (var j = 0; j < b.members.length; j++) {
        var m = b.members[j];
        if (!String(m.name || '').trim()) {
          ed.branchId = ids[i];
          ed.tab = 'members';
          ed.memberId = m.id;
          refreshEditor({ resetScroll: true, focusSelector: '#f-name' });
          ctx.toast('Укажите имя члена семьи — это обязательное поле', 'error');
          return;
        }
        if (!String(m.fullName || '').trim()) m.fullName = m.name;
      }
      b.traditions.forEach(function (t) {
        if (!String(t.title || '').trim() && String(t.text || '').trim()) t.title = 'Семейная традиция';
      });
    }
    if (ctx.isServer && ctx.isServer()) {
      var bytes = ctx.payloadBytes ? ctx.payloadBytes(cleaned) : JSON.stringify({ data: cleaned }).length * 2;
      var limit = ctx.payloadLimit ? ctx.payloadLimit() : 3.9 * 1024 * 1024;
      if (bytes > limit) {
        ctx.toast('Слишком большой объём данных для сохранения (' + (bytes / 1048576).toFixed(1) + ' МБ). Уменьшите или удалите часть фото.', 'error');
        return;
      }
    }
    setSaving(true);
    Promise.resolve().then(function () {
      return ctx.persist(cleaned);
    }).then(function (result) {
      if (!ed) return;
      setSaving(false);
      var info = ctx.apiInfo ? ctx.apiInfo() : { mode: 'local' };
      ctx.setData(cleaned);
      closeEditor(true);
      ctx.rerenderAfterSave();
      var storage = (result && result.meta && result.meta.storage) || (info.meta && info.meta.storage) || null;
      if (info.mode === 'server' && storage && !storage.persistent) {
        ctx.toast('Сохранено временно: подключите постоянное хранилище, иначе данные могут пропасть после перезапуска сервера');
      } else if (info.mode === 'server') {
        ctx.toast('Изменения сохранены на сервере');
      } else {
        ctx.toast('Изменения сохранены в браузере');
      }
    }).catch(function (err) {
      if (!ed) return;
      setSaving(false);
      ed.dirty = true;
      syncDirty();
      ctx.toast(saveErrorMessage(err), 'error');
    });
  }

  function logoutEditor() {
    if (!ed || ed.saving) return;
    if (ed.dirty && !window.confirm('Выйти из редактора? Несохранённые изменения будут потеряны.')) return;
    ctx.persistLogout().then(function () {
      closeEditor(true);
      ctx.toast('Вы вышли из редактора');
    }).catch(function (err) {
      ctx.toast((err && err.message) || 'Не удалось выйти из редактора', 'error');
    });
  }

  function exportBackup() {
    if (!ed) return;
    try {
      var blob = new Blob([JSON.stringify(ed.draft, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'oila-family-backup.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
      ctx.toast('Резервная копия скачана');
    } catch (err) {
      ctx.toast('Не удалось скачать резервную копию', 'error');
    }
  }

  function importBackup(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onerror = function () { ctx.toast('Не удалось прочитать файл', 'error'); };
    reader.onload = function () {
      try {
        var parsed = JSON.parse(String(reader.result || ''));
        if (!parsed || typeof parsed !== 'object' || !parsed.branches || !parsed.branches.yaqubovlar || !parsed.branches.yusupovlar ||
            !Array.isArray(parsed.branches.yaqubovlar.members) || !Array.isArray(parsed.branches.yusupovlar.members)) {
          throw new Error('bad format');
        }
        ed.draft = ctx.normalizeData(parsed);
        ed.branchId = ed.draft.branches[ed.branchId] ? ed.branchId : 'yaqubovlar';
        ed.tab = 'members';
        ed.memberId = ed.draft.branches[ed.branchId].members[0] ? ed.draft.branches[ed.branchId].members[0].id : null;
        ed.dirty = true;
        ed.confirmDelete = false;
        refreshEditor({ resetScroll: true });
        ctx.toast('Файл загружен в редактор. Проверьте данные и нажмите «Сохранить».');
      } catch (err) {
        ctx.toast('Не удалось загрузить файл: это не резервная копия сайта «Оила»', 'error');
      }
    };
    reader.readAsText(file);
  }

  function resetToDemo() {
    if (!ed) return;
    ed.draft = ctx.normalizeData(ctx.deepClone(ctx.defaults));
    if (!ed.draft.branches[ed.branchId]) ed.branchId = 'yaqubovlar';
    ed.tab = 'members';
    ed.memberId = ed.draft.branches[ed.branchId].members[0] ? ed.draft.branches[ed.branchId].members[0].id : null;
    ed.dirty = true;
    ed.confirmDelete = false;
    refreshEditor({ resetScroll: true });
    ctx.toast('Демо-данные восстановлены в редакторе. Нажмите «Сохранить», чтобы применить.');
  }

  function requestClose() {
    if (!ed) return;
    if (ed.saving) {
      ctx.toast('Дождитесь окончания сохранения…');
      return;
    }
    if (ed.dirty) {
      if (!window.confirm('Закрыть редактор без сохранения? Несохранённые изменения будут потеряны.')) return;
    }
    closeEditor(true);
  }

  function closeEditor(force) {
    if (!ed) return;
    var opener = ed.opener;
    if (overlay()) overlay().remove();
    ed = null;
    ctx.unlockScroll();
    if (opener && document.contains(opener) && typeof opener.focus === 'function') {
      try { opener.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  /* ============================================================
     События
     ============================================================ */
  function onOverlayClick(e) {
    if (!ed) return;
    var t = e.target.closest ? e.target.closest('[data-editor-action],[data-editor-member],[data-editor-tab],[data-editor-branch]') : null;
    if (!t || !overlay() || !overlay().contains(t)) return;
    if (t.hasAttribute('data-editor-member')) {
      ed.memberId = t.getAttribute('data-editor-member');
      ed.confirmDelete = false;
      refreshEditor({ resetScroll: true });
      return;
    }
    if (t.hasAttribute('data-editor-tab')) {
      var tab = t.getAttribute('data-editor-tab');
      if (tab !== 'members' && tab !== 'branch') return;
      ed.tab = tab;
      ed.confirmDelete = false;
      refreshEditor({ resetScroll: true });
      return;
    }
    if (t.hasAttribute('data-editor-branch')) {
      var bid = t.getAttribute('data-editor-branch');
      if (!ed.draft.branches[bid] || bid === ed.branchId) return;
      ed.branchId = bid;
      ed.confirmDelete = false;
      if (ed.tab === 'members') {
        var b = branch();
        ed.memberId = b.members[0] ? b.members[0].id : null;
      }
      refreshEditor({ resetScroll: true });
      return;
    }
    var action = t.getAttribute('data-editor-action');
    if (action === 'backdrop' || action === 'close') { requestClose(); return; }
    if (action === 'save') { saveEditor(); return; }
    if (action === 'add-member') { addMember(); return; }
    if (action === 'delete-member') { deleteMember(); return; }
    if (action === 'remove-photo') {
      var m = currentMember();
      if (!m) return;
      m.photo = '';
      markDirty();
      refreshPhoto();
      return;
    }
    if (action === 'export') { exportBackup(); return; }
    if (action === 'import') { var inp = $('editor-import-input'); if (inp) { inp.value = ''; inp.click(); } return; }
    if (action === 'reset') { resetToDemo(); return; }
    if (action === 'logout') { logoutEditor(); return; }
  }

  function onDocumentInput(e) {
    if (!ed) return;
    var t = e.target;
    if (!t || !overlay() || !overlay().contains(t)) return;
    if (t.id === 'editor-preset' || t.id === 'editor-photo-input' || t.id === 'editor-import-input') return;
    if (t.hasAttribute && t.hasAttribute('data-field')) applyField(t);
  }

  function onDocumentChange(e) {
    if (!ed) return;
    var t = e.target;
    if (!t || !overlay() || !overlay().contains(t)) return;
    if (t.id === 'editor-preset') { applyPreset(t.value); return; }
    if (t.id === 'editor-photo-input') {
      var file = t.files && t.files[0];
      t.value = '';
      if (file) processPhoto(file);
      return;
    }
    if (t.id === 'editor-import-input') {
      var f = t.files && t.files[0];
      if (f) importBackup(f);
      return;
    }
    if (t.hasAttribute && t.hasAttribute('data-field') && (t.type === 'checkbox' || t.tagName === 'SELECT')) applyField(t);
  }

  function onKeydown(e) {
    if (!ed) return;
    if (window.OilaAuthUI && window.OilaAuthUI.isOpen()) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); requestClose(); return; }
    if (e.key === 'Tab') {
      var m = modal();
      if (!m) return;
      var focusables = Array.prototype.slice.call(m.querySelectorAll('button:not([disabled]), input:not([disabled]):not([tabindex="-1"]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')).filter(function (el) {
        return el.offsetParent !== null && !el.classList.contains('visually-hidden');
      });
      if (!focusables.length) { e.preventDefault(); m.focus(); return; }
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (!m.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && (document.activeElement === first || document.activeElement === m)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }

  /* ============================================================
     Публичный API
     ============================================================ */
  function open(focus) {
    if (ed || !ctx) return;
    ctx.closeMemberModalNow();
    var branchId = ctx.getCurrentBranch() || 'yaqubovlar';
    var draft = ctx.normalizeData(ctx.deepClone(ctx.getData()));
    if (!draft.branches[branchId]) branchId = 'yaqubovlar';
    ed = {
      draft: draft,
      branchId: branchId,
      tab: focus === 'branch' ? 'branch' : 'members',
      memberId: null,
      dirty: false,
      saving: false,
      confirmDelete: false,
      opener: document.activeElement
    };
    var b = draft.branches[branchId];
    ed.memberId = b.members[0] ? b.members[0].id : null;
    document.getElementById('overlay-root').insertAdjacentHTML('beforeend', shellTemplate());
    ctx.lockScroll();
    refreshEditor({ resetScroll: true });
    var m = modal();
    if (m) m.focus({ preventScroll: true });
  }

  function init(context) {
    ctx = context;
    document.addEventListener('click', onOverlayClick);
    document.addEventListener('input', onDocumentInput);
    document.addEventListener('change', onDocumentChange);
    document.addEventListener('keydown', onKeydown, true);
  }

  window.OilaEditor = {
    init: init,
    open: open,
    isOpen: function () { return !!ed; },
    close: function () { if (ed) requestClose(); }
  };
})();
