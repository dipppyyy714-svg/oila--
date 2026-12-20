/* Оила — общие HTTP-утилиты для serverless-функций Vercel и локального сервера. */
'use strict';

var DEFAULT_LIMIT = 4 * 1024 * 1024; // 4 МБ — ниже лимита Vercel (~4,5 МБ на тело запроса)

function HttpError(status, code, message, headers) {
  var err = new Error(message || 'Ошибка запроса');
  err.name = 'HttpError';
  err.status = status;
  err.code = code || 'error';
  err.expose = true;
  if (headers) err.headers = headers;
  return err;
}

function sendJson(res, status, payload, extraHeaders) {
  var body = JSON.stringify(payload);
  res.statusCode = status;
  var headers = Object.assign({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, max-age=0',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'same-origin'
  }, extraHeaders || {});
  Object.keys(headers).forEach(function (key) {
    if (headers[key] !== undefined && headers[key] !== null) res.setHeader(key, headers[key]);
  });
  res.setHeader('Content-Length', Buffer.byteLength(body, 'utf8'));
  res.end(body);
}

function sendError(res, err) {
  var status = (err && (err.status || err.statusCode)) || 500;
  var code = (err && err.code) || (status === 500 ? 'internal_error' : 'error');
  var message = (err && err.expose && err.message) ? err.message : (status >= 500 ? 'Внутренняя ошибка сервера' : (err && err.message) || 'Ошибка запроса');
  if (!err || !err.expose) {
    if (status >= 500) console.error('[oila] server error:', err);
  }
  var headers = Object.assign({}, (err && err.headers) || {});
  // Если заголовки уже отправлены — просто завершаем ответ.
  if (res.headersSent || res.writableEnded) {
    try { res.end(); } catch (e) { /* ignore */ }
    return;
  }
  sendJson(res, status, { ok: false, error: message, code: code }, headers);
}

function methodNotAllowed(res, allowed) {
  sendJson(res, 405, {
    ok: false,
    error: 'Метод не поддерживается',
    code: 'method_not_allowed'
  }, { Allow: allowed.join(', ') });
}

function parseJsonBuffer(buffer, limit) {
  if (buffer.length > limit) {
    throw HttpError(413, 'payload_too_large', 'Слишком большой объём данных: допустимо не более ' + Math.round(limit / (1024 * 1024) * 10) / 10 + ' МБ');
  }
  var text = buffer.toString('utf8');
  if (!text.trim()) throw HttpError(400, 'empty_body', 'Пустое тело запроса');
  try {
    return JSON.parse(text);
  } catch (e) {
    throw HttpError(400, 'invalid_json', 'Некорректный JSON в теле запроса');
  }
}

function readJsonBody(req, limit) {
  limit = limit || DEFAULT_LIMIT;
  return new Promise(function (resolve, reject) {
    // На Vercel тело может быть уже разобрано платформой.
    if (req.body !== undefined) {
      try {
        if (req.body === null) throw HttpError(400, 'empty_body', 'Пустое тело запроса');
        if (Buffer.isBuffer(req.body)) {
          resolve(parseJsonBuffer(req.body, limit));
          return;
        }
        if (typeof req.body === 'string') {
          resolve(parseJsonBuffer(Buffer.from(req.body, 'utf8'), limit));
          return;
        }
        if (typeof req.body === 'object') {
          var reencoded = Buffer.from(JSON.stringify(req.body), 'utf8');
          if (reencoded.length > limit) {
            throw HttpError(413, 'payload_too_large', 'Слишком большой объём данных: допустимо не более ' + Math.round(limit / (1024 * 1024) * 10) / 10 + ' МБ');
          }
          resolve(req.body);
          return;
        }
        throw HttpError(400, 'invalid_json', 'Некорректное тело запроса');
      } catch (err) {
        reject(err);
        return;
      }
    }

    var contentType = String(req.headers['content-type'] || '').toLowerCase();
    if (contentType && contentType.indexOf('application/json') !== 0) {
      reject(HttpError(415, 'unsupported_media_type', 'Ожидается Content-Type: application/json'));
      return;
    }

    var declared = Number(req.headers['content-length'] || 0);
    if (declared && declared > limit) {
      if (typeof req.resume === 'function') req.resume();
      reject(HttpError(413, 'payload_too_large', 'Слишком большой объём данных: допустимо не более ' + Math.round(limit / (1024 * 1024) * 10) / 10 + ' МБ'));
      return;
    }

    var chunks = [];
    var total = 0;
    var settled = false;

    function fail(err) {
      if (settled) return;
      settled = true;
      cleanup();
      if (typeof req.resume === 'function') req.resume();
      reject(err);
    }
    function cleanup() {
      req.removeListener('data', onData);
      req.removeListener('end', onEnd);
      req.removeListener('error', onError);
      req.removeListener('aborted', onAborted);
    }
    function onData(chunk) {
      if (settled) return;
      var buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += buf.length;
      if (total > limit) {
        fail(HttpError(413, 'payload_too_large', 'Слишком большой объём данных: допустимо не более ' + Math.round(limit / (1024 * 1024) * 10) / 10 + ' МБ'));
        return;
      }
      chunks.push(buf);
    }
    function onEnd() {
      if (settled) return;
      settled = true;
      cleanup();
      try {
        resolve(parseJsonBuffer(Buffer.concat(chunks, total), limit));
      } catch (err) {
        reject(err);
      }
    }
    function onError(err) {
      fail(HttpError(400, 'body_read_error', 'Не удалось прочитать тело запроса: ' + (err && err.message ? err.message : 'ошибка')));
    }
    function onAborted() {
      fail(HttpError(400, 'request_aborted', 'Запрос был прерван'));
    }

    req.on('data', onData);
    req.on('end', onEnd);
    req.on('error', onError);
    req.on('aborted', onAborted);
  });
}

function clientIp(req) {
  var fwd = req.headers && req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) return fwd.split(',')[0].trim();
  if (req.headers && typeof req.headers['x-real-ip'] === 'string') return req.headers['x-real-ip'].trim();
  return (req.socket && req.socket.remoteAddress) || 'unknown';
}

module.exports = {
  DEFAULT_LIMIT: DEFAULT_LIMIT,
  HttpError: HttpError,
  sendJson: sendJson,
  sendError: sendError,
  methodNotAllowed: methodNotAllowed,
  readJsonBody: readJsonBody,
  clientIp: clientIp
};
