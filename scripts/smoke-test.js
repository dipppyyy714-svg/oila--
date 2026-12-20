/* Оила — быстрая проверка API и статики: запускает server.js на временном порту
   с временным файлом данных и проверяет основные сценарии. Запуск: npm run check */
'use strict';

var spawn = require('child_process').spawn;
var fs = require('fs');
var os = require('os');
var path = require('path');

var ROOT = path.resolve(__dirname, '..');
var PORT = Number(process.env.OILA_CHECK_PORT) || (3600 + Math.floor(Math.random() * 300));
var BASE = 'http://127.0.0.1:' + PORT;
var DATA_FILE = path.join(os.tmpdir(), 'oila-smoke-' + process.pid + '-' + Date.now() + '.json');
var child = null;
var failures = 0;

function check(name, condition, details) {
  if (condition) {
    console.log('  ok   ' + name);
  } else {
    failures += 1;
    console.error('  FAIL ' + name + (details ? ' — ' + details : ''));
  }
}

function api(method, urlPath, body, headers) {
  var init = { method: method, headers: Object.assign({}, headers || {}) };
  if (body !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }
  return fetch(BASE + urlPath, init).then(function (res) {
    return res.text().then(function (text) {
      var payload = null;
      try { payload = text ? JSON.parse(text) : null; } catch (e) { payload = null; }
      return { status: res.status, body: payload, headers: res.headers, text: text };
    });
  });
}

function waitForServer(attempts) {
  return api('GET', '/api/health').catch(function () { return null; }).then(function (res) {
    if (res && res.status === 200) return true;
    if (attempts <= 0) return false;
    return new Promise(function (resolve) { setTimeout(resolve, 150); }).then(function () { return waitForServer(attempts - 1); });
  });
}

function run() {
  var env = {};
  Object.keys(process.env).forEach(function (key) {
    if (['ADMIN_PASSWORD', 'SESSION_SECRET', 'ALLOW_OPEN_EDIT', 'VERCEL', 'VERCEL_ENV', 'VERCEL_URL', 'NOW_REGION', 'OILA_STORAGE'].indexOf(key) < 0) env[key] = process.env[key];
  });
  env.PORT = String(PORT);
  env.OILA_DATA_FILE = DATA_FILE;
  env.OILA_STORAGE = 'file';
  child = spawn(process.execPath, [path.join(ROOT, 'server.js')], { cwd: ROOT, env: env, stdio: ['ignore', 'pipe', 'pipe'] });
  var stderr = '';
  child.stderr.on('data', function (chunk) { stderr += String(chunk); });

  return waitForServer(60).then(function (up) {
    if (!up) throw new Error('сервер не запустился: ' + stderr.slice(0, 300));
    console.log('Проверка Оила на ' + BASE);
    return Promise.all([
      fetch(BASE + '/').then(function (r) { return { status: r.status, type: r.headers.get('content-type') }; }),
      api('GET', '/api/health'),
      api('GET', '/api/data')
    ]);
  }).then(function (results) {
    var home = results[0], health = results[1], data = results[2];
    check('главная страница отдаётся как HTML', home.status === 200 && /text\/html/.test(home.type || ''), 'status ' + home.status);
    check('/api/health отвечает 200', health.status === 200 && health.body && health.body.ok === true);
    check('хранилище — локальный файл', !!(health.body && health.body.storage && health.body.storage.driver === 'file'));
    check('режим без пароля открыт локально', !!(health.body && health.body.auth && health.body.auth.mode === 'open'));
    check('/api/data возвращает обе ветви', data.status === 200 && data.body && data.body.data && data.body.data.branches &&
      Array.isArray(data.body.data.branches.yaqubovlar.members) && Array.isArray(data.body.data.branches.yusupovlar.members));
    var d = data.body.data;
    check('в ветвях есть члены семьи', d.branches.yaqubovlar.members.length > 0 && d.branches.yusupovlar.members.length > 0);
    var photos = d.branches.yaqubovlar.members.concat(d.branches.yusupovlar.members).filter(function (m) { return m.photo; });
    var firstAsset = photos.filter(function (m) { return /^assets\/img\/members\//.test(m.photo); })[0];
    var assetCheck = firstAsset
      ? fetch(BASE + '/' + firstAsset.photo).then(function (r) { return { path: firstAsset.photo, status: r.status, type: r.headers.get('content-type') }; })
      : Promise.resolve(null);
    return assetCheck.then(function (asset) {
      if (firstAsset) check('фотография из public/ доступна', asset.status === 200 && /^image\//.test(asset.type || ''), firstAsset.photo + ' → ' + asset.status);
      else console.log('  --   фотографий-файлов в стартовых данных нет, проверка ассета пропущена');

      var next = JSON.parse(JSON.stringify(d));
      next.branches.yaqubovlar.tagline = 'Проверка сохранения';
      return api('PUT', '/api/data', { data: next }).then(function (put) {
        check('PUT /api/data сохраняет изменения', put.status === 200 && put.body && put.body.meta && put.body.meta.source === 'stored');
        return api('GET', '/api/data').then(function (again) {
          check('GET /api/data возвращает сохранённое', again.body && again.body.data.branches.yaqubovlar.tagline === 'Проверка сохранения');
        });
      }).then(function () {
        var bad = JSON.parse(JSON.stringify(d));
        bad.branches.yaqubovlar.members[0].photo = 'assets/img/members/../../secret.jpg';
        return api('PUT', '/api/data', { data: bad });
      }).then(function (badRes) {
        check('некорректный путь к фото отклоняется', badRes.status === 400 && badRes.body && badRes.body.code === 'invalid_data', 'status ' + badRes.status);
        return api('DELETE', '/api/data');
      }).then(function (del) {
        check('DELETE /api/data сбрасывает к стартовым данным', del.status === 200 && del.body && del.body.meta && del.body.meta.source === 'defaults');
        return api('GET', '/api/nope');
      }).then(function (nf) {
        check('неизвестный метод API отвечает 404 JSON', nf.status === 404 && nf.body && nf.body.code === 'not_found');
      });
    });
  });
}

run().then(function () {
  return finish();
}).catch(function (err) {
  failures += 1;
  console.error('Ошибка проверки: ' + (err && err.stack ? err.stack : err));
  return finish();
});

function finish() {
  var clean = function () {
    try { fs.unlinkSync(DATA_FILE); } catch (e) { /* файла нет */ }
  };
  var done = function () {
    clean();
    if (failures) {
      console.error('\nПроверка не пройдена: ошибок ' + failures);
      process.exit(1);
    } else {
      console.log('\nВсе проверки пройдены.');
      process.exit(0);
    }
  };
  if (child && !child.killed) {
    child.once('exit', done);
    try { child.kill(); } catch (e) { done(); }
    setTimeout(done, 2500);
  } else {
    done();
  }
}
