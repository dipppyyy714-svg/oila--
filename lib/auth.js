/* Оила — авторизация редактора: пароль из ADMIN_PASSWORD и подписанная HttpOnly-сессия. */
'use strict';

var crypto = require('crypto');

var COOKIE_NAME = 'oila_session';
var SESSION_TTL = 60 * 60 * 24 * 30; // 30 дней
var MAX_FAILURES = 8;
var FAILURE_WINDOW_MS = 10 * 60 * 1000;

function attemptsStore() {
  var g = globalThis;
  if (!g.__OILA_LOGIN_ATTEMPTS__) g.__OILA_LOGIN_ATTEMPTS__ = new Map();
  return g.__OILA_LOGIN_ATTEMPTS__;
}

function rawEnv(name) {
  var value = process.env[name];
  return typeof value === 'string' ? value : '';
}

function isVercel() {
  return process.env.VERCEL === '1' || !!process.env.VERCEL_ENV || !!process.env.NOW_REGION || !!process.env.VERCEL_URL;
}

function authConfig() {
  var password = rawEnv('ADMIN_PASSWORD');
  var allowOpen = /^(1|true|yes|on)$/i.test(rawEnv('ALLOW_OPEN_EDIT').trim());
  var vercel = isVercel();
  var mode;
  if (allowOpen) mode = 'open';
  else if (password) mode = 'password';
  else if (!vercel) mode = 'open'; // локальная разработка без пароля — открытый режим
  else mode = 'unconfigured';      // на Vercel без ADMIN_PASSWORD запись запрещена
  var secret = rawEnv('SESSION_SECRET') || (password ? 'oila-session:' + password : 'oila-local-session');
  return {
    mode: mode,
    password: password,
    secret: secret,
    vercel: vercel,
    allowOpen: allowOpen
  };
}

function base64url(input) {
  return Buffer.from(input).toString('base64url');
}

function safeEqual(a, b) {
  var ha = crypto.createHash('sha256').update(String(a), 'utf8').digest();
  var hb = crypto.createHash('sha256').update(String(b), 'utf8').digest();
  return crypto.timingSafeEqual(ha, hb);
}

function sign(value, secret) {
  return crypto.createHmac('sha256', secret).update(value).digest('base64url');
}

function verifyPassword(input, expected) {
  if (typeof input !== 'string' || typeof expected !== 'string' || !expected) return false;
  if (input.length > 512 || expected.length > 512) return false;
  return safeEqual(input, expected);
}

function createSessionToken(config, nowSec) {
  var now = nowSec || Math.floor(Date.now() / 1000);
  var payload = base64url(JSON.stringify({ sub: 'admin', iat: now, exp: now + SESSION_TTL }));
  return payload + '.' + sign(payload, config.secret);
}

function verifySessionToken(token, config, nowSec) {
  if (typeof token !== 'string' || token.length > 2048) return null;
  var parts = token.split('.');
  if (parts.length !== 2) return null;
  var payload = parts[0];
  var signature = parts[1];
  if (!/^[A-Za-z0-9_-]+$/.test(payload) || !/^[A-Za-z0-9_-]+$/.test(signature)) return null;
  var expected = sign(payload, config.secret);
  if (!safeEqual(signature, expected)) return null;
  var data;
  try {
    data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch (e) {
    return null;
  }
  if (!data || data.sub !== 'admin' || typeof data.exp !== 'number') return null;
  var now = nowSec || Math.floor(Date.now() / 1000);
  if (data.exp <= now) return null;
  if (typeof data.iat !== 'number' || data.iat > now + 300) return null;
  return { sub: 'admin', iat: data.iat, exp: data.exp };
}

function parseCookies(header) {
  var out = {};
  if (typeof header !== 'string' || !header) return out;
  header.split(';').forEach(function (part) {
    var idx = part.indexOf('=');
    if (idx < 0) return;
    var key = part.slice(0, idx).trim();
    var value = part.slice(idx + 1).trim();
    if (!key) return;
    try { out[key] = decodeURIComponent(value); } catch (e) { out[key] = value; }
  });
  return out;
}

function readSession(req, config) {
  var cookies = parseCookies(req && req.headers ? req.headers.cookie : '');
  var token = cookies[COOKIE_NAME];
  if (!token) return null;
  return verifySessionToken(token, config);
}

function isSecureRequest(req, config) {
  if (config.vercel) return true;
  var proto = String((req && req.headers && req.headers['x-forwarded-proto']) || '').split(',')[0].trim().toLowerCase();
  if (proto === 'https') return true;
  return !!(req && req.socket && req.socket.encrypted);
}

function sessionCookie(token, req, config) {
  var parts = [
    COOKIE_NAME + '=' + encodeURIComponent(token),
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=' + SESSION_TTL
  ];
  if (isSecureRequest(req, config)) parts.push('Secure');
  return parts.join('; ');
}

function clearCookie(req, config) {
  var parts = [
    COOKIE_NAME + '=',
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
    'Expires=Thu, 01 Jan 1970 00:00:00 GMT'
  ];
  if (isSecureRequest(req, config)) parts.push('Secure');
  return parts.join('; ');
}

function getAuthStatus(req) {
  var config = authConfig();
  var status = {
    mode: config.mode,
    passwordRequired: config.mode === 'password',
    authenticated: false,
    canEdit: false,
    setupRequired: config.mode === 'unconfigured'
  };
  if (config.mode === 'open') {
    status.authenticated = true;
    status.canEdit = true;
    return status;
  }
  if (config.mode === 'password') {
    var session = readSession(req, config);
    if (session) {
      status.authenticated = true;
      status.canEdit = true;
      status.expiresAt = new Date(session.exp * 1000).toISOString();
    }
  }
  return status;
}

function loginRateCheck(req) {
  var store = attemptsStore();
  var ip = (req && req.headers && String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()) ||
    (req && req.headers && req.headers['x-real-ip']) ||
    (req && req.socket && req.socket.remoteAddress) || 'unknown';
  var now = Date.now();
  var entry = store.get(ip);
  if (!entry) return { allowed: true, ip: ip };
  if (entry.blockedUntil && entry.blockedUntil > now) {
    return { allowed: false, ip: ip, retryAfter: Math.ceil((entry.blockedUntil - now) / 1000) };
  }
  if (entry.firstAt + FAILURE_WINDOW_MS < now) {
    store.delete(ip);
    return { allowed: true, ip: ip };
  }
  return { allowed: true, ip: ip };
}

function loginRecordFailure(ip) {
  var store = attemptsStore();
  var now = Date.now();
  var entry = store.get(ip);
  if (!entry || entry.firstAt + FAILURE_WINDOW_MS < now) {
    entry = { firstAt: now, count: 0, blockedUntil: 0 };
  }
  entry.count += 1;
  if (entry.count >= MAX_FAILURES) entry.blockedUntil = now + FAILURE_WINDOW_MS;
  store.set(ip, entry);
  // не даём карте расти бесконечно
  if (store.size > 5000) {
    var firstKey = store.keys().next().value;
    store.delete(firstKey);
  }
}

function loginClearFailures(ip) {
  attemptsStore().delete(ip);
}

module.exports = {
  COOKIE_NAME: COOKIE_NAME,
  SESSION_TTL: SESSION_TTL,
  authConfig: authConfig,
  isVercel: isVercel,
  verifyPassword: verifyPassword,
  createSessionToken: createSessionToken,
  verifySessionToken: verifySessionToken,
  sessionCookie: sessionCookie,
  clearCookie: clearCookie,
  getAuthStatus: getAuthStatus,
  loginRateCheck: loginRateCheck,
  loginRecordFailure: loginRecordFailure,
  loginClearFailures: loginClearFailures
};
