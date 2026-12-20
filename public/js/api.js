/* Оила — клиент API: загрузка и сохранение книги, вход в редактор, диагностика.
   Если сайт открыт как file:// или статический сервер без /api, приложение автоматически
   переходит в локальный режим (localStorage). */
(function () {
  'use strict';

  var state = {
    mode: 'local',   // 'local' | 'server'
    reason: 'file',  // 'file' | 'http' | 'offline'
    data: null,
    meta: null,
    error: null
  };

  function apiError(message, status, code, headers) {
    var err = new Error(message || 'Ошибка запроса');
    err.name = 'ApiError';
    err.status = status || 0;
    err.code = code || 'error';
    if (headers) err.headers = headers;
    return err;
  }

  function request(path, options) {
    options = options || {};
    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timeout = options.timeout || 15000;
    var timer = controller ? setTimeout(function () { controller.abort(); }, timeout) : null;
    var headers = Object.assign({ 'Accept': 'application/json' }, options.headers || {});
    var init = {
      method: options.method || 'GET',
      headers: headers,
      credentials: 'same-origin',
      cache: 'no-store'
    };
    if (controller) init.signal = controller.signal;
    if (options.body !== undefined) init.body = options.body;

    return fetch(path, init).then(function (res) {
      return res.text().then(function (text) {
        var payload = null;
        try { payload = text ? JSON.parse(text) : null; } catch (e) { payload = null; }
        if (!res.ok) {
          var code = (payload && payload.code) || (res.status === 413 ? 'payload_too_large' : 'http_' + res.status);
          var message = (payload && payload.error) || (res.status === 413
            ? 'Слишком большой объём данных: уменьшите или удалите часть фото.'
            : 'Ошибка сервера (' + res.status + ')');
          throw apiError(message, res.status, code);
        }
        if (!payload || payload.ok !== true) throw apiError('Сервер вернул неожиданный ответ', res.status, 'bad_response');
        return payload;
      });
    }).catch(function (err) {
      if (err && err.name === 'ApiError') throw err;
      if (err && err.name === 'AbortError') throw apiError('Сервер не ответил вовремя. Проверьте соединение и попробуйте ещё раз.', 0, 'timeout');
      throw apiError('Не удалось связаться с сервером. Проверьте соединение и попробуйте ещё раз.', 0, 'network');
    }).finally(function () {
      if (timer) clearTimeout(timer);
    });
  }

  function localAuth() {
    return { mode: 'local', passwordRequired: false, authenticated: true, canEdit: true, setupRequired: false };
  }

  function snapshot() {
    var auth = state.meta && state.meta.auth ? Object.assign({}, state.meta.auth) : localAuth();
    return {
      mode: state.mode,
      reason: state.reason,
      ready: true,
      data: state.data,
      meta: state.meta,
      auth: auth,
      error: state.error
    };
  }

  function init() {
    state.mode = 'local';
    state.reason = location.protocol === 'file:' ? 'file' : 'offline';
    state.data = null;
    state.meta = null;
    state.error = null;
    if (location.protocol === 'file:') return Promise.resolve(snapshot());

    return request('api/data', { method: 'GET', timeout: 12000 }).then(function (payload) {
      if (!payload.data || typeof payload.data !== 'object') throw apiError('Сервер вернул пустые данные', 200, 'bad_response');
      state.mode = 'server';
      state.reason = 'http';
      state.data = payload.data;
      state.meta = payload.meta || null;
      state.error = null;
      return snapshot();
    }).catch(function (err) {
      state.mode = 'local';
      state.reason = location.protocol === 'file:' ? 'file' : 'offline';
      state.data = null;
      state.meta = null;
      state.error = err || null;
      return snapshot();
    });
  }

  function save(data) {
    if (state.mode !== 'server') {
      return Promise.reject(apiError('Сервер семейной книги недоступен', 0, 'offline'));
    }
    return request('api/data', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: data }),
      timeout: 25000
    }).then(function (payload) {
      if (payload.data) state.data = payload.data;
      if (payload.meta) state.meta = payload.meta;
      return { data: payload.data, meta: payload.meta };
    });
  }

  function login(password) {
    return request('api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: String(password == null ? '' : password) }),
      timeout: 15000
    }).then(function (payload) {
      if (!state.meta) state.meta = {};
      state.meta.auth = payload.auth;
      return payload.auth;
    });
  }

  function logout() {
    return request('api/auth', { method: 'DELETE', timeout: 12000 }).then(function (payload) {
      if (!state.meta) state.meta = {};
      state.meta.auth = payload.auth;
      return payload.auth;
    });
  }

  function health() {
    return request('api/health', { method: 'GET', timeout: 10000 });
  }

  window.OilaApi = {
    init: init,
    save: save,
    login: login,
    logout: logout,
    health: health,
    getState: snapshot,
    getData: function () { return state.data; },
    getAuth: function () { return snapshot().auth; },
    isServer: function () { return state.mode === 'server'; }
  };
})();
