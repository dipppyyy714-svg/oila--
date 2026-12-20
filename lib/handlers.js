/* Оила — обработчики API (используются и serverless-функциями Vercel, и локальным server.js). */
'use strict';

var http = require('./http');
var store = require('./store');
var validate = require('./validate');
var auth = require('./auth');

var HttpError = http.HttpError;
var LOGIN_BODY_LIMIT = 16 * 1024;

function sendError(res, err) {
  http.sendError(res, err);
}

function discardBody(req) {
  try {
    if (req && typeof req.resume === 'function' && req.readable && !req.readableEnded) req.resume();
  } catch (e) { /* ignore */ }
}

function buildMeta(req, record, info) {
  return {
    storage: info,
    updatedAt: record && record.updatedAt ? record.updatedAt : null,
    source: record ? 'stored' : 'defaults',
    auth: auth.getAuthStatus(req),
    limits: { maxBodyBytes: http.DEFAULT_LIMIT, photoMaxLength: validate.LIMITS.photoLength },
    now: new Date().toISOString()
  };
}

function assertEditable(req) {
  var status = auth.getAuthStatus(req);
  if (status.canEdit) return status;
  if (status.setupRequired) {
    throw HttpError(403, 'unconfigured', 'Редактирование на сервере не настроено: добавьте переменную окружения ADMIN_PASSWORD в настройках проекта и перезапустите деплой.');
  }
  throw HttpError(401, 'login_required', 'Нужно войти в редактор, чтобы сохранить изменения.');
}

function loadNormalized(record) {
  if (record && record.data) {
    try {
      return validate.normalizeData(record.data);
    } catch (err) {
      console.error('[oila] сохранённые данные не прошли проверку, показываем демо-данные:', err && err.message);
      return null;
    }
  }
  return null;
}

/* ---------- /api/data ---------- */
async function handleData(req, res) {
  var method = String(req.method || 'GET').toUpperCase();
  try {
    if (method === 'GET' || method === 'HEAD') {
      var record = await store.readContent();
      var data = loadNormalized(record);
      if (!data) {
        record = null;
        data = validate.defaultData();
      }
      var info = store.storageInfo();
      http.sendJson(res, 200, { ok: true, data: data, meta: buildMeta(req, record, info) });
      return;
    }

    if (method === 'PUT') {
      var authStatus = assertEditable(req);
      var body = await http.readJsonBody(req, http.DEFAULT_LIMIT);
      if (body === undefined || body === null) throw HttpError(400, 'empty_body', 'Пустое тело запроса');
      var payload = (typeof body === 'object' && !Array.isArray(body) && Object.prototype.hasOwnProperty.call(body, 'data')) ? body.data : body;
      var normalized = validate.normalizeData(payload);
      var saved = await store.writeContent(normalized);
      var currentAuth = authStatus;
      currentAuth.authenticated = true;
      currentAuth.canEdit = true;
      var meta = buildMeta(req, saved, store.storageInfo());
      meta.auth = currentAuth;
      http.sendJson(res, 200, { ok: true, data: normalized, meta: meta });
      return;
    }

    if (method === 'DELETE') {
      var delAuth = assertEditable(req);
      discardBody(req);
      await store.deleteContent();
      var defaults = validate.defaultData();
      var delMeta = buildMeta(req, null, store.storageInfo());
      delAuth.authenticated = true;
      delAuth.canEdit = true;
      delMeta.auth = delAuth;
      http.sendJson(res, 200, { ok: true, data: defaults, meta: delMeta });
      return;
    }

    http.methodNotAllowed(res, ['GET', 'PUT', 'DELETE']);
  } catch (err) {
    discardBody(req);
    sendError(res, err);
  }
}

/* ---------- /api/auth ---------- */
async function handleAuth(req, res) {
  var method = String(req.method || 'GET').toUpperCase();
  try {
    var config = auth.authConfig();

    if (method === 'GET' || method === 'HEAD') {
      http.sendJson(res, 200, { ok: true, auth: auth.getAuthStatus(req), setup: { passwordConfigured: !!config.password, sessionSecretConfigured: !!process.env.SESSION_SECRET } });
      return;
    }

    if (method === 'POST') {
      if (config.mode === 'open') {
        discardBody(req);
        http.sendJson(res, 200, { ok: true, auth: auth.getAuthStatus(req) });
        return;
      }
      if (config.mode === 'unconfigured') {
        discardBody(req);
        throw HttpError(403, 'unconfigured', 'Редактирование на сервере не настроено: добавьте переменную окружения ADMIN_PASSWORD и перезапустите деплой.');
      }
      var rate = auth.loginRateCheck(req);
      if (!rate.allowed) {
        discardBody(req);
        throw HttpError(429, 'too_many_attempts', 'Слишком много попыток входа. Попробуйте снова через ' + Math.max(1, Math.ceil(rate.retryAfter / 60)) + ' мин.', { 'Retry-After': String(rate.retryAfter) });
      }
      var body = await http.readJsonBody(req, LOGIN_BODY_LIMIT);
      var password = body && typeof body.password === 'string' ? body.password : '';
      if (!auth.verifyPassword(password, config.password)) {
        auth.loginRecordFailure(rate.ip);
        throw HttpError(401, 'invalid_password', 'Неверный пароль. Проверьте раскладку и попробуйте ещё раз.');
      }
      auth.loginClearFailures(rate.ip);
      var token = auth.createSessionToken(config);
      var status = auth.getAuthStatus(req);
      status.authenticated = true;
      status.canEdit = true;
      status.expiresAt = new Date(Date.now() + auth.SESSION_TTL * 1000).toISOString();
      http.sendJson(res, 200, { ok: true, auth: status }, { 'Set-Cookie': auth.sessionCookie(token, req, config) });
      return;
    }

    if (method === 'DELETE') {
      discardBody(req);
      var loggedOut = auth.getAuthStatus(req);
      if (config.mode === 'password') {
        loggedOut.authenticated = false;
        loggedOut.canEdit = false;
        delete loggedOut.expiresAt;
      }
      http.sendJson(res, 200, { ok: true, auth: loggedOut }, { 'Set-Cookie': auth.clearCookie(req, config) });
      return;
    }

    http.methodNotAllowed(res, ['GET', 'POST', 'DELETE']);
  } catch (err) {
    discardBody(req);
    sendError(res, err);
  }
}

/* ---------- /api/health ---------- */
async function handleHealth(req, res) {
  var method = String(req.method || 'GET').toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') {
    discardBody(req);
    http.methodNotAllowed(res, ['GET']);
    return;
  }
  try {
    var config = auth.authConfig();
    var info = store.storageInfo();
    var record = await store.readContent();
    http.sendJson(res, 200, {
      ok: true,
      service: 'oila-family-book',
      time: new Date().toISOString(),
      storage: info,
      hasSavedData: !!record,
      updatedAt: record ? record.updatedAt : null,
      auth: {
        mode: config.mode,
        passwordConfigured: !!config.password,
        sessionSecretConfigured: !!process.env.SESSION_SECRET,
        allowOpenEdit: config.allowOpen
      },
      vercel: auth.isVercel(),
      node: process.version
    });
  } catch (err) {
    sendError(res, err);
  }
}

/* ---------- 404 для неизвестных /api/* ---------- */
async function handleNotFound(req, res) {
  discardBody(req);
  http.sendJson(res, 404, { ok: false, error: 'API-метод не найден', code: 'not_found' });
}

module.exports = {
  data: handleData,
  auth: handleAuth,
  health: handleHealth,
  notFound: handleNotFound
};
