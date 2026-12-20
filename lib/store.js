/* Оила — хранилище контента.
   Приоритет: Upstash Redis (Vercel Marketplace / KV) → локальный файл .data/content.json →
   память процесса (только как крайний случай, данные не переживают перезапуск). */
'use strict';

var fs = require('fs');
var path = require('path');

function env(name) {
  var value = process.env[name];
  return typeof value === 'string' ? value.trim() : '';
}

function isVercel() {
  return process.env.VERCEL === '1' || !!process.env.VERCEL_ENV || !!process.env.NOW_REGION || !!process.env.VERCEL_URL;
}

function redisConfig() {
  var url = env('KV_REST_API_URL') || env('UPSTASH_REDIS_REST_URL') || env('REDIS_REST_API_URL');
  var token = env('KV_REST_API_TOKEN') || env('UPSTASH_REDIS_REST_TOKEN') || env('REDIS_REST_API_TOKEN');
  if (url && token) {
    return { url: url.replace(/\/+$/, ''), token: token, key: env('OILA_REDIS_KEY') || 'oila:family-book:content:v1' };
  }
  return null;
}

function forcedDriver() {
  var forced = env('OILA_STORAGE').toLowerCase();
  if (forced === 'memory' || forced === 'file' || forced === 'redis') return forced;
  return '';
}

function resolveDriver() {
  var forced = forcedDriver();
  var redis = redisConfig();
  if (forced === 'redis') {
    if (!redis) throw storeError('OILA_STORAGE=redis, но не заданы UPSTASH_REDIS_REST_URL/TOKEN (или KV_REST_API_URL/TOKEN)');
    return { driver: 'redis', persistent: true, redis: redis };
  }
  if (forced === 'file') return { driver: 'file', persistent: true, file: dataFile() };
  if (forced === 'memory') return { driver: 'memory', persistent: false };
  if (redis) return { driver: 'redis', persistent: true, redis: redis };
  if (!isVercel()) return { driver: 'file', persistent: true, file: dataFile() };
  return { driver: 'memory', persistent: false };
}

function dataFile() {
  return env('OILA_DATA_FILE') || path.join(process.cwd(), '.data', 'content.json');
}

function storeError(message) {
  var err = new Error(message || 'Хранилище временно недоступно');
  err.status = 502;
  err.code = 'storage_error';
  err.expose = true;
  return err;
}

function storageInfo() {
  var resolved = resolveDriver();
  var info = {
    driver: resolved.driver,
    persistent: resolved.persistent,
    label: resolved.driver === 'redis' ? 'Upstash Redis' : resolved.driver === 'file' ? 'локальный файл' : 'память процесса'
  };
  return info;
}

function memoryCell() {
  var g = globalThis;
  if (!g.__OILA_CONTENT_MEMORY__) g.__OILA_CONTENT_MEMORY__ = { record: null };
  return g.__OILA_CONTENT_MEMORY__;
}

function parseRecord(raw) {
  if (raw === null || raw === undefined || raw === '') return null;
  var parsed;
  try {
    parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch (e) {
    console.error('[oila] повреждённая запись в хранилище — игнорируем');
    return null;
  }
  if (!parsed || typeof parsed !== 'object' || !parsed.data || typeof parsed.data !== 'object') return null;
  return {
    data: parsed.data,
    updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null
  };
}

/* ---------- Upstash Redis REST ---------- */
function redisCommand(redis, command) {
  var controller = new AbortController();
  var timer = setTimeout(function () { controller.abort(); }, 8000);
  return fetch(redis.url, {
    method: 'POST',
    headers: {
      'Authorization': 'Bearer ' + redis.token,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(command),
    signal: controller.signal
  }).then(function (res) {
    return res.text().then(function (body) {
      if (!res.ok) throw storeError('Upstash Redis ответил ошибкой ' + res.status);
      var payload;
      try { payload = JSON.parse(body); } catch (e) { throw storeError('Upstash Redis вернул некорректный ответ'); }
      if (payload && payload.error) throw storeError('Upstash Redis: ' + payload.error);
      return payload ? payload.result : null;
    });
  }).catch(function (err) {
    if (err && err.code === 'storage_error') throw err;
    if (err && err.name === 'AbortError') throw storeError('Хранилище не ответило вовремя. Попробуйте ещё раз.');
    throw storeError('Не удалось связаться с хранилищем: ' + (err && err.message ? err.message : 'сетевая ошибка'));
  }).finally(function () {
    clearTimeout(timer);
  });
}

/* ---------- Файл ---------- */
function readFileRecord(file) {
  var raw;
  try {
    raw = fs.readFileSync(file, 'utf8');
  } catch (err) {
    if (err && err.code === 'ENOENT') return null;
    throw storeError('Не удалось прочитать файл хранилища: ' + (err && err.message ? err.message : 'ошибка'));
  }
  return parseRecord(raw);
}

function writeFileRecord(file, record) {
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    var tmp = file + '.tmp-' + process.pid + '-' + Date.now();
    fs.writeFileSync(tmp, JSON.stringify(record, null, 2), 'utf8');
    fs.renameSync(tmp, file);
  } catch (err) {
    throw storeError('Не удалось записать файл хранилища: ' + (err && err.message ? err.message : 'ошибка'));
  }
}

/* ---------- Публичные операции ---------- */
function readContent() {
  var resolved = resolveDriver();
  if (resolved.driver === 'redis') {
    return redisCommand(resolved.redis, ['GET', resolved.redis.key]).then(parseRecord);
  }
  if (resolved.driver === 'file') {
    try {
      return Promise.resolve(readFileRecord(resolved.file));
    } catch (err) {
      return Promise.reject(err);
    }
  }
  return Promise.resolve(memoryCell().record);
}

function writeContent(data) {
  var resolved = resolveDriver();
  var record = {
    version: 1,
    data: data,
    updatedAt: new Date().toISOString()
  };
  if (resolved.driver === 'redis') {
    return redisCommand(resolved.redis, ['SET', resolved.redis.key, JSON.stringify(record)]).then(function () {
      return { data: record.data, updatedAt: record.updatedAt };
    });
  }
  if (resolved.driver === 'file') {
    try {
      writeFileRecord(resolved.file, record);
      return Promise.resolve({ data: record.data, updatedAt: record.updatedAt });
    } catch (err) {
      return Promise.reject(err);
    }
  }
  memoryCell().record = { data: record.data, updatedAt: record.updatedAt };
  return Promise.resolve(memoryCell().record);
}

function deleteContent() {
  var resolved = resolveDriver();
  if (resolved.driver === 'redis') {
    return redisCommand(resolved.redis, ['DEL', resolved.redis.key]).then(function () { return true; });
  }
  if (resolved.driver === 'file') {
    try {
      fs.rmSync(resolved.file, { force: true });
    } catch (e) { /* файла нет — уже сброшено */ }
    return Promise.resolve(true);
  }
  memoryCell().record = null;
  return Promise.resolve(true);
}

module.exports = {
  storageInfo: storageInfo,
  readContent: readContent,
  writeContent: writeContent,
  deleteContent: deleteContent
};
