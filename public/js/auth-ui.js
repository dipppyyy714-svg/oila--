/* Оила — диалоги входа в редактор и подсказки по настройке Vercel. */
(function () {
  'use strict';

  var current = null; // { resolve, mode, opener, busy, el }
  var toastFn = null;

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function closeIcon() {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  }

  function lockIcon() {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="3" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="12" cy="15.5" r="1.5" fill="currentColor"/></svg>';
  }

  function keyIcon() {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="15" r="4" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="m11 12 8-8m-3 3 2.5 2.5M14.5 8.5 17 11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }

  function loginTemplate(reason) {
    var lead = reason === 'expired'
      ? 'Сессия редактора закончилась. Введите пароль ещё раз — несохранённые изменения останутся в редакторе.'
      : 'Чтобы дополнить семейную книгу, войдите с паролем редактора. Гостям вход не нужен — они просто смотрят сайт.';
    return '<button type="button" class="overlay__backdrop" data-auth-action="cancel" aria-label="Закрыть окно входа" tabindex="-1"></button>' +
      '<div class="auth-dialog" role="dialog" aria-modal="true" aria-labelledby="auth-title" tabindex="-1">' +
        '<button type="button" class="modal-close auth-dialog__close" data-auth-action="cancel" aria-label="Закрыть">' + closeIcon() + '</button>' +
        '<span class="auth-dialog__icon" aria-hidden="true">' + keyIcon() + '</span>' +
        '<span class="eyebrow">Редактор семейной книги</span>' +
        '<h2 id="auth-title">Вход для редактора</h2>' +
        '<p class="auth-dialog__lead">' + esc(lead) + '</p>' +
        '<form class="auth-dialog__form" id="auth-form" autocomplete="off" novalidate>' +
          '<input type="text" name="username" autocomplete="username" value="editor" class="visually-hidden" tabindex="-1" aria-hidden="true">' +
          '<label for="auth-password">Пароль редактора</label>' +
          '<div class="auth-dialog__field">' +
            '<input id="auth-password" name="password" type="password" autocomplete="current-password" maxlength="512" placeholder="Введите пароль" aria-describedby="auth-error">' +
            '<button type="button" class="auth-dialog__eye" data-auth-action="toggle" aria-label="Показать пароль" aria-pressed="false">Показать</button>' +
          '</div>' +
          '<p class="auth-dialog__error" id="auth-error" role="alert" hidden></p>' +
          '<div class="auth-dialog__actions">' +
            '<button type="button" class="btn btn--ghost btn--small" data-auth-action="cancel">Отмена</button>' +
            '<button type="submit" class="btn btn--accent btn--small" id="auth-submit">' + lockIcon() + '<span>Войти в редактор</span></button>' +
          '</div>' +
        '</form>' +
      '</div>';
  }

  function setupTemplate() {
    return '<button type="button" class="overlay__backdrop" data-auth-action="cancel" aria-label="Закрыть подсказку" tabindex="-1"></button>' +
      '<div class="auth-dialog auth-dialog--setup" role="dialog" aria-modal="true" aria-labelledby="auth-title" tabindex="-1">' +
        '<button type="button" class="modal-close auth-dialog__close" data-auth-action="cancel" aria-label="Закрыть">' + closeIcon() + '</button>' +
        '<span class="auth-dialog__icon auth-dialog__icon--warm" aria-hidden="true">' + keyIcon() + '</span>' +
        '<span class="eyebrow">Настройка Vercel</span>' +
        '<h2 id="auth-title">Редактирование ещё не включено</h2>' +
        '<p class="auth-dialog__lead">Сайт уже работает и показывает семейную книгу. Чтобы открыть редактор на Vercel, добавьте переменные окружения:</p>' +
        '<ul class="auth-dialog__steps">' +
          '<li><code>ADMIN_PASSWORD</code><span>пароль для входа в редактор — обязателен.</span></li>' +
          '<li><code>SESSION_SECRET</code><span>длинная случайная строка для подписи сессии — рекомендуется.</span></li>' +
          '<li><span class="auth-dialog__codes"><code>UPSTASH_REDIS_REST_URL</code><span>и</span><code>UPSTASH_REDIS_REST_TOKEN</code></span><span>хранилище Upstash Redis из Vercel Marketplace, чтобы изменения не пропадали после перезапуска.</span></li>' +
        '</ul>' +
        '<p class="auth-dialog__where">Где задать: <strong>Vercel → проект → Settings → Environment Variables</strong>, затем нажмите <strong>Redeploy</strong>. После этого обновите страницу.</p>' +
        '<div class="auth-dialog__actions">' +
          '<button type="button" class="btn btn--accent btn--small" data-auth-action="cancel">Понятно</button>' +
        '</div>' +
      '</div>';
  }

  function focusables(root) {
    return Array.prototype.slice.call(root.querySelectorAll('button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')).filter(function (el) {
      return el.offsetParent !== null;
    });
  }

  function removeDialog() {
    if (!current) return;
    var c = current;
    var el = c.el;
    current = null;
    if (el && el.parentNode) el.remove();
    if (c.opener && document.contains(c.opener) && typeof c.opener.focus === 'function') {
      try { c.opener.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    }
  }

  function finish(value) {
    if (!current) return;
    var resolve = current.resolve;
    removeDialog();
    resolve(!!value);
  }

  function setError(message) {
    if (!current) return;
    var box = current.el.querySelector('#auth-error');
    if (!box) return;
    if (!message) { box.hidden = true; box.textContent = ''; return; }
    box.hidden = false;
    box.textContent = message;
  }

  function setBusy(busy) {
    if (!current) return;
    current.busy = !!busy;
    var el = current.el;
    var submit = el.querySelector('#auth-submit');
    var input = el.querySelector('#auth-password');
    var cancelButtons = el.querySelectorAll('[data-auth-action="cancel"]');
    if (submit) {
      submit.disabled = !!busy;
      var span = submit.querySelector('span');
      if (span) span.textContent = busy ? 'Проверяем…' : 'Войти в редактор';
    }
    if (input) input.readOnly = !!busy;
    Array.prototype.forEach.call(cancelButtons, function (b) { if (b.tagName === 'BUTTON') b.disabled = !!busy; });
  }

  function submitLogin() {
    if (!current || current.busy || current.mode !== 'login') return;
    var input = current.el.querySelector('#auth-password');
    var password = input ? input.value : '';
    if (!password) {
      setError('Введите пароль редактора');
      if (input) input.focus();
      return;
    }
    setError('');
    setBusy(true);
    window.OilaApi.login(password).then(function (auth) {
      if (!current || current.mode !== 'login') return;
      setBusy(false);
      if (toastFn) toastFn('Вход выполнен — можно редактировать');
      finish(true);
    }).catch(function (err) {
      if (!current || current.mode !== 'login') return;
      setBusy(false);
      var message = (err && err.message) || 'Не удалось войти';
      if (err && err.code === 'invalid_password') message = 'Неверный пароль. Проверьте раскладку и попробуйте ещё раз.';
      if (err && err.code === 'unconfigured') message = 'Редактирование не настроено: добавьте ADMIN_PASSWORD в переменные окружения Vercel.';
      setError(message);
      var inp = current.el.querySelector('#auth-password');
      if (inp) { inp.focus(); if (inp.select) inp.select(); }
    });
  }

  function open(mode, reason) {
    if (current) finish(false);
    return new Promise(function (resolve) {
      var opener = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;
      var el = document.createElement('div');
      el.className = 'overlay auth-overlay' + (mode === 'setup' ? ' auth-overlay--setup' : '');
      el.id = 'auth-overlay';
      el.innerHTML = mode === 'setup' ? setupTemplate() : loginTemplate(reason);
      document.body.appendChild(el);
      current = { resolve: resolve, mode: mode, opener: opener, busy: false, el: el };

      var dialog = el.querySelector('.auth-dialog');
      if (mode === 'login') {
        var input = el.querySelector('#auth-password');
        if (input) input.focus({ preventScroll: true });
        else if (dialog) dialog.focus({ preventScroll: true });
      } else if (dialog) {
        dialog.focus({ preventScroll: true });
      }

      el.addEventListener('click', function (e) {
        var t = e.target.closest ? e.target.closest('[data-auth-action]') : null;
        if (!t) return;
        var action = t.getAttribute('data-auth-action');
        if (action === 'cancel') { if (!current.busy) finish(false); return; }
        if (action === 'toggle') {
          var inp = el.querySelector('#auth-password');
          if (!inp) return;
          var show = inp.type === 'password';
          inp.type = show ? 'text' : 'password';
          t.textContent = show ? 'Скрыть' : 'Показать';
          t.setAttribute('aria-label', show ? 'Скрыть пароль' : 'Показать пароль');
          t.setAttribute('aria-pressed', show ? 'true' : 'false');
          inp.focus();
        }
      });

      el.addEventListener('submit', function (e) {
        e.preventDefault();
        submitLogin();
      });
    });
  }

  function onKeydown(e) {
    if (!current) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (!current.busy) finish(false);
      return;
    }
    if (e.key === 'Tab') {
      var dialog = current.el.querySelector('.auth-dialog');
      if (!dialog) return;
      var items = focusables(dialog);
      if (!items.length) { e.preventDefault(); dialog.focus(); return; }
      var first = items[0];
      var last = items[items.length - 1];
      if (!dialog.contains(document.activeElement)) { e.preventDefault(); (current.mode === 'login' ? (dialog.querySelector('#auth-password') || first) : first).focus(); return; }
      if (e.shiftKey && (document.activeElement === first || document.activeElement === dialog)) { e.preventDefault(); last.focus(); e.stopPropagation(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); e.stopPropagation(); }
      else if (!current.el.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    }
  }

  function init(opts) {
    opts = opts || {};
    toastFn = opts.toast || null;
    document.addEventListener('keydown', onKeydown, true);
  }

  window.OilaAuthUI = {
    init: init,
    isOpen: function () { return !!current; },
    promptLogin: function (reason) {
      if (!window.OilaApi || !window.OilaApi.isServer()) return Promise.resolve(true);
      return open('login', reason || 'editor');
    },
    showSetup: function () { return open('setup', 'setup'); },
    close: function () { finish(false); }
  };
})();
