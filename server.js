/* Оила — локальный сервер для разработки и проверки (без зависимостей).
   Запуск:  node server.js  (или npm run dev)
   Он отдаёт статику из public/ и вызывает те же обработчики, что и Vercel-функции в api/. */
'use strict';

var http = require('http');
var fs = require('fs');
var path = require('path');
var handlers = require('./lib/handlers');

var ROOT = __dirname;
var PUBLIC_DIR = path.join(ROOT, 'public');
var PORT = Number(process.env.PORT) || 3000;
var HOST = process.env.HOST || '127.0.0.1';
var MAX_BODY = require('./lib/http').DEFAULT_LIMIT;

/* ---------- Минимальная загрузка .env (без зависимостей) ---------- */
function loadEnvFile(file) {
  var text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (err) {
    return false;
  }
  text.split(/\r?\n/).forEach(function (line) {
    var trimmed = line.trim();
    if (!trimmed || trimmed.charAt(0) === '#') return;
    if (trimmed.indexOf('export ') === 0) trimmed = trimmed.slice(7).trim();
    var eq = trimmed.indexOf('=');
    if (eq <= 0) return;
    var key = trimmed.slice(0, eq).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) return;
    var value = trimmed.slice(eq + 1).trim();
    if ((value.charAt(0) === '"' && value.charAt(value.length - 1) === '"') ||
        (value.charAt(0) === "'" && value.charAt(value.length - 1) === "'")) {
      value = value.slice(1, -1);
    } else {
      var hash = value.indexOf(' #');
      if (hash >= 0) value = value.slice(0, hash).trim();
    }
    if (process.env[key] === undefined) process.env[key] = value;
  });
  return true;
}

loadEnvFile(path.join(ROOT, '.env'));

var MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8'
};

function sendText(res, status, text, extraHeaders) {
  var body = Buffer.from(text, 'utf8');
  res.writeHead(status, Object.assign({
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Length': body.length,
    'X-Content-Type-Options': 'nosniff'
  }, extraHeaders || {}));
  res.end(body);
}

function serveStatic(req, res, pathname) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    sendText(res, 405, 'Method Not Allowed', { Allow: 'GET, HEAD' });
    return;
  }
  var decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch (err) {
    sendText(res, 400, 'Bad Request');
    return;
  }
  if (decoded.indexOf('\0') >= 0) {
    sendText(res, 400, 'Bad Request');
    return;
  }
  if (decoded === '/' || decoded === '') decoded = '/index.html';
  var filePath = path.resolve(PUBLIC_DIR, '.' + decoded);
  if (filePath !== PUBLIC_DIR && filePath.indexOf(PUBLIC_DIR + path.sep) !== 0) {
    sendText(res, 403, 'Forbidden');
    return;
  }
  fs.stat(filePath, function (err, stat) {
    if (err || !stat.isFile()) {
      sendText(res, 404, 'Не найдено');
      return;
    }
    var ext = path.extname(filePath).toLowerCase();
    var type = MIME[ext] || 'application/octet-stream';
    var cache = ext === '.html' ? 'no-cache' : 'public, max-age=300';
    var headers = {
      'Content-Type': type,
      'Content-Length': stat.size,
      'Cache-Control': cache,
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'SAMEORIGIN'
    };
    res.writeHead(200, headers);
    if (req.method === 'HEAD') { res.end(); return; }
    var stream = fs.createReadStream(filePath);
    stream.on('error', function () {
      if (!res.headersSent) sendText(res, 500, 'Ошибка чтения файла');
      else res.end();
    });
    stream.pipe(res);
  });
}

function apiHandler(pathname) {
  var clean = pathname.replace(/\/+$/, '');
  if (clean === '/api/data') return handlers.data;
  if (clean === '/api/auth') return handlers.auth;
  if (clean === '/api/health') return handlers.health;
  if (clean.indexOf('/api/') === 0) return handlers.notFound;
  return null;
}

var server = http.createServer(function (req, res) {
  var rawUrl = req.url || '/';
  var pathname;
  try {
    pathname = new URL(rawUrl, 'http://localhost').pathname;
  } catch (err) {
    sendText(res, 400, 'Bad Request');
    return;
  }
  var api = apiHandler(pathname);
  if (api) {
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    Promise.resolve()
      .then(function () { return api(req, res); })
      .catch(function (err) {
        console.error('[oila] необработанная ошибка API:', err);
        if (!res.headersSent && !res.writableEnded) {
          var body = JSON.stringify({ ok: false, error: 'Внутренняя ошибка сервера', code: 'internal_error' });
          res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(body) });
          res.end(body);
        } else if (!res.writableEnded) {
          res.end();
        }
      });
    return;
  }
  serveStatic(req, res, pathname);
});

server.on('error', function (err) {
  if (err && err.code === 'EADDRINUSE') {
    console.error('Порт ' + PORT + ' уже занят. Запустите с другим портом: $env:PORT=3001; npm run dev');
  } else {
    console.error('Не удалось запустить сервер:', err);
  }
  process.exit(1);
});

server.listen(PORT, HOST, function () {
  var auth = require('./lib/auth');
  var store = require('./lib/store');
  var config = auth.authConfig();
  var info = store.storageInfo();
  console.log('');
  console.log('  Оила — семейная книга (локальный сервер)');
  console.log('  Откройте:  http://' + (HOST === '0.0.0.0' ? 'localhost' : HOST) + ':' + PORT + '/');
  console.log('  API:       /api/data · /api/auth · /api/health');
  console.log('  Доступ:    ' + (config.mode === 'password' ? 'по паролю ADMIN_PASSWORD' : config.mode === 'open' ? 'открыт (локальный режим, без пароля)' : 'редактирование не настроено (задайте ADMIN_PASSWORD)'));
  console.log('  Хранилище: ' + info.label + (info.persistent ? '' : ' — ВНИМАНИЕ: данные не переживут перезапуск'));
  console.log('  Лимит:     ' + Math.round(MAX_BODY / (1024 * 1024) * 10) / 10 + ' МБ на сохранение');
  console.log('');
});
