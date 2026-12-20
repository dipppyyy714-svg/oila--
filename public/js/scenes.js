/* Оила — 3D-сцены на Three.js (без внешних модулей, работает даже с file://) */
(function () {
  'use strict';

  if (!window.THREE) {
    window.OilaScenes = { home: function () { return { ok: false, dispose: function () {} }; }, branch: function () { return { ok: false, dispose: function () {} }; } };
    return;
  }

  var THREE = window.THREE;

  var THEMES = {
    amber: {
      roofA: '#bd5a3a', roofB: '#d69243', plinth: '#e9cba6', plinthDark: '#caa178', rock: '#8d6650',
      arch: '#d9a14a', leaves: ['#c8673e', '#dd9a45', '#8fa277', '#e7b15d', '#a95a36'], lantern: '#ffd27a', glow: '#ffd58a', rim: '#ffb37a'
    },
    teal: {
      roofA: '#226f6a', roofB: '#1e625d', plinth: '#d3e4de', plinthDark: '#aac8c1', rock: '#4f716f',
      arch: '#d5a44f', leaves: ['#2c7d77', '#4a9c94', '#8ab59d', '#d7a24a', '#1f6a66'], lantern: '#ffe0a0', glow: '#ffd994', rim: '#8fd8cc'
    }
  };

  function rng(seed) {
    var s = seed || 7;
    return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  }

  function std(color, opts) {
    return new THREE.MeshStandardMaterial(Object.assign({ color: color, roughness: 0.86, metalness: 0.02 }, opts || {}));
  }

  function put(parent, geo, material, x, y, z, o) {
    o = o || {};
    var m = new THREE.Mesh(geo, material);
    m.position.set(x || 0, y || 0, z || 0);
    if (o.rx) m.rotation.x = o.rx;
    if (o.ry) m.rotation.y = o.ry;
    if (o.rz) m.rotation.z = o.rz;
    if (o.scale) m.scale.set(o.scale[0], o.scale[1], o.scale[2]);
    m.castShadow = o.cast !== false;
    m.receiveShadow = o.receive !== false;
    parent.add(m);
    return m;
  }

  function makeGlowTexture(inner, outer) {
    var c = document.createElement('canvas');
    c.width = c.height = 128;
    var g = c.getContext('2d');
    var grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, inner || 'rgba(255,235,190,1)');
    grad.addColorStop(0.28, outer || 'rgba(255,190,100,.65)');
    grad.addColorStop(1, 'rgba(255,170,70,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    var tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeSmokeTexture() {
    var c = document.createElement('canvas');
    c.width = c.height = 64;
    var g = c.getContext('2d');
    var grad = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,248,238,.9)');
    grad.addColorStop(0.55, 'rgba(244,228,212,.45)');
    grad.addColorStop(1, 'rgba(240,220,200,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    var tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function glowSprite(parent, texture, color, x, y, z, scale, opacity) {
    var mat = new THREE.SpriteMaterial({ map: texture, color: color, transparent: true, opacity: opacity == null ? 0.55 : opacity, depthWrite: false, blending: THREE.AdditiveBlending });
    var sp = new THREE.Sprite(mat);
    sp.position.set(x, y, z);
    sp.scale.setScalar(scale);
    parent.add(sp);
    return sp;
  }

  function cylinderBetween(parent, a, b, rTop, rBottom, material) {
    var dir = new THREE.Vector3().subVectors(b, a);
    var len = dir.length();
    var m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, len, 7), material);
    m.position.copy(a).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  function triangleGeo(w, h) {
    var s = new THREE.Shape();
    s.moveTo(-w / 2, 0);
    s.lineTo(w / 2, 0);
    s.lineTo(0, h);
    s.closePath();
    return new THREE.ShapeGeometry(s);
  }

  function roofGeo(w, h, d) {
    var s = new THREE.Shape();
    s.moveTo(-w / 2, 0);
    s.lineTo(w / 2, 0);
    s.lineTo(0, h);
    s.closePath();
    var geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, steps: 1 });
    geo.translate(0, 0, -d / 2);
    return geo;
  }

  /* ============================================================
     Общий контроллер рендера: размер, видимость, перетаскивание
     ============================================================ */
  function createStage(canvas, opts) {
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (e) {
      return null;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(opts.fov || 32, 1, 0.1, 80);
    var target = opts.target || new THREE.Vector3(0, 1, 0);
    var baseDistance = opts.distance || 16;
    var heightFactor = opts.heightFactor || 0.4;
    var aspect = 1;

    function fit() {
      var w = Math.max(1, canvas.clientWidth);
      var h = Math.max(1, canvas.clientHeight);
      aspect = w / h;
      renderer.setSize(w, h, false);
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      var dist = baseDistance * Math.max(1, Math.min(1.55, 1.02 / aspect));
      camera.position.set(0, dist * heightFactor, dist);
      camera.lookAt(target);
    }

    var drag = { active: false, id: null, lastX: 0, x: 0, velocity: 0 };
    var pointer = { x: 0, y: 0, tx: 0, ty: 0 };

    function onDown(e) {
      if (e.button != null && e.button !== 0) return;
      drag.active = true;
      drag.id = e.pointerId;
      drag.lastX = e.clientX;
      drag.velocity = 0;
      if (canvas.setPointerCapture) { try { canvas.setPointerCapture(e.pointerId); } catch (err) {} }
      canvas.classList.add('is-grabbing');
    }
    function onMove(e) {
      if (!drag.active || (drag.id != null && e.pointerId !== drag.id)) return;
      var dx = e.clientX - drag.lastX;
      drag.lastX = e.clientX;
      var delta = dx * 0.0085;
      drag.x += delta;
      drag.velocity = delta;
      if (opts.onInteract) opts.onInteract();
    }
    function onUp(e) {
      if (!drag.active) return;
      drag.active = false;
      drag.id = null;
      canvas.classList.remove('is-grabbing');
    }
    function onPointerMoveGlobal(e) {
      var w = window.innerWidth || 1;
      var h = window.innerHeight || 1;
      pointer.tx = (e.clientX / w) * 2 - 1;
      pointer.ty = (e.clientY / h) * 2 - 1;
    }
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    window.addEventListener('pointermove', onPointerMoveGlobal, { passive: true });

    var visible = true;
    var raf = 0;
    var lastTime = 0;
    var elapsed = 0;
    var paused = false;
    var update = opts.update || function () {};

    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (!running || !visible || paused) { lastTime = now; return; }
      var dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
      lastTime = now;
      elapsed += dt;

      // инерция вращения
      if (!drag.active) {
        drag.x += drag.velocity;
        drag.velocity *= Math.pow(0.012, dt);
      }
      // параллакс камеры от курсора
      pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 2.6);
      pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 2.6);
      var dist = camera.position.length();
      camera.position.x = pointer.x * (opts.parallax || 0.45);
      camera.position.y = dist * heightFactor - pointer.y * 0.28;
      camera.lookAt(target);

      update(elapsed, dt, drag.x, pointer);
      renderer.render(scene, camera);
    }

    var running = true;
    var io = null;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
      }, { threshold: 0.02 });
      io.observe(canvas);
    }
    function onVis() { paused = document.hidden; }
    document.addEventListener('visibilitychange', onVis);

    var ro = null;
    if ('ResizeObserver' in window) {
      ro = new ResizeObserver(fit);
      ro.observe(canvas);
    }
    window.addEventListener('resize', fit);

    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var userInteracted = false;
    fit();
    update(0, 0.016, 0, pointer);
    renderer.render(scene, camera);
    lastTime = performance.now();
    raf = requestAnimationFrame(frame);

    function dispose() {
      running = false;
      cancelAnimationFrame(raf);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      window.removeEventListener('pointermove', onPointerMoveGlobal);
      window.removeEventListener('resize', fit);
      document.removeEventListener('visibilitychange', onVis);
      if (ro) ro.disconnect();
      if (io) io.disconnect();
      scene.traverse(function (obj) {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          var mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach(function (m) {
            Object.keys(m).forEach(function (k) {
              var v = m[k];
              if (v && v.isTexture) v.dispose();
            });
            m.dispose();
          });
        }
      });
      renderer.dispose();
      try { renderer.forceContextLoss(); } catch (e) {}
    }

    return {
      scene: scene, camera: camera, renderer: renderer, fit: fit, dispose: dispose,
      reset: function () { drag.x = 0; drag.velocity = 0; pointer.tx = 0; pointer.ty = 0; },
      setSway: function (fn) { update = fn; }, elapsed: function () { return elapsed; }
    };
  }

  /* ============================================================
     ДОМАШНЯЯ СЦЕНА: парящий остров с двумя домами
     ============================================================ */
  function buildHome(canvas) {
    var stage = createStage(canvas, { fov: 31, distance: 17.2, heightFactor: 0.36, target: new THREE.Vector3(0, 0.85, 0), parallax: 0.5 });
    if (!stage) return null;
    var scene = stage.scene;

    var hemi = new THREE.HemisphereLight(0xfff3e0, 0x6f5a46, 1.55);
    scene.add(hemi);

    var sun = new THREE.DirectionalLight(0xffdcb0, 2.85);
    sun.position.set(6, 9, 6.5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -7.5;
    sun.shadow.camera.right = 7.5;
    sun.shadow.camera.top = 8;
    sun.shadow.camera.bottom = -6;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 28;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.03;
    sun.shadow.radius = 3;
    scene.add(sun);

    var fill = new THREE.DirectionalLight(0xffc894, 0.55);
    fill.position.set(-6, 3, -4);
    scene.add(fill);

    var warm = new THREE.PointLight(0xffb45e, 14, 7, 2);
    warm.position.set(0, 1.9, 2.1);
    scene.add(warm);

    var world = new THREE.Group();
    scene.add(world);

    var glowTex = makeGlowTexture();
    var smokeTex = makeSmokeTexture();
    var rnd = rng(21);

    // --- Остров ---
    var island = new THREE.Group();
    world.add(island);
    var grassMat = std('#94ab7e', { roughness: 1 });
    var grassEdgeMat = std('#7f976c', { roughness: 1 });
    var soilMat = std('#bb8b64', { roughness: 1 });
    var rockMat = std('#876552', { roughness: 1, flatShading: true });

    put(island, new THREE.CylinderGeometry(4.55, 4.72, 0.46, 64), grassMat, 0, -0.23, 0);
    put(island, new THREE.CylinderGeometry(4.72, 4.5, 0.5, 64), grassEdgeMat, 0, -0.68, 0);
    put(island, new THREE.CylinderGeometry(4.5, 3.7, 0.62, 48), soilMat, 0, -1.22, 0);
    var under = put(island, new THREE.SphereGeometry(3.72, 28, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), rockMat, 0, -1.5, 0);
    under.scale.set(1, 0.9, 1);
    var under2 = put(island, new THREE.ConeGeometry(1.4, 1.7, 7), rockMat, 0.7, -4.6, 0.5, { rx: Math.PI, cast: false });
    under2.rotation.z = 0.18;
    var under3 = put(island, new THREE.ConeGeometry(0.9, 1.3, 6), rockMat, -1.4, -4.1, -0.6, { rx: Math.PI, cast: false });
    under3.rotation.z = -0.2;

    // Камешки по краю острова
    var stoneMats = [std('#d9c6ac', { flatShading: true }), std('#c9b59a', { flatShading: true }), std('#e6d5bf', { flatShading: true })];
    for (var i = 0; i < 16; i++) {
      var ang = i * 0.42 + 0.2;
      if (i % 4 === 3 || (ang > 4.5 && ang < 5.6)) continue;
      var rad = 4.25 + rnd() * 0.18;
      var sc = 0.16 + rnd() * 0.13;
      put(island, new THREE.DodecahedronGeometry(1, 0), stoneMats[i % 3], Math.cos(ang) * rad, 0.02, Math.sin(ang) * rad, {
        scale: [sc * 1.35, sc * 0.8, sc], ry: rnd() * 3, cast: false
      });
    }

    // --- Домики ---
    function makeWindow(parent, x, y, z, opts) {
      opts = opts || {};
      var g = new THREE.Group();
      g.position.set(x, y, z);
      parent.add(g);
      var trim = std(opts.trim || '#8a5a3a', { roughness: 0.8 });
      put(g, new THREE.BoxGeometry(0.36, 0.42, 0.05), trim, 0, 0, 0);
      var glassMat = new THREE.MeshStandardMaterial({ color: '#ffd889', emissive: '#ffb347', emissiveIntensity: opts.glow == null ? 1.5 : opts.glow, roughness: 0.35 });
      put(g, new THREE.BoxGeometry(0.28, 0.34, 0.06), glassMat, 0, 0, 0.008, { cast: false });
      put(g, new THREE.BoxGeometry(0.035, 0.35, 0.07), trim, 0, 0, 0.012, { cast: false });
      put(g, new THREE.BoxGeometry(0.29, 0.035, 0.07), trim, 0, 0, 0.012, { cast: false });
      put(g, new THREE.BoxGeometry(0.46, 0.06, 0.12), std(opts.sill || '#f6e9d6'), 0, -0.245, 0.035, { cast: false });
      if (opts.flowers) {
        put(g, new THREE.BoxGeometry(0.38, 0.09, 0.11), std('#7a563d'), 0, -0.32, 0.11, { cast: false });
        var cols = ['#d9604a', '#f0b95a', '#e9868a'];
        for (var k = 0; k < 3; k++) {
          put(g, new THREE.IcosahedronGeometry(0.055, 0), std(cols[k], { roughness: 0.7 }), -0.11 + k * 0.11, -0.25, 0.13, { cast: false });
        }
      }
      g.userData.glassMat = glassMat;
      return g;
    }

    function makeHouse(cfg) {
      var h = new THREE.Group();
      h.position.set(cfg.x, 0, cfg.z);
      h.rotation.y = cfg.ry;
      island.add(h);

      var wallMat = std(cfg.wall, { roughness: 0.95 });
      var trimMat = std(cfg.trim, { roughness: 0.85 });
      var roofMat = std(cfg.roof, { roughness: 0.82, flatShading: true });
      var wallW = 1.9, wallH = 1.42, wallD = 1.68;

      put(h, new THREE.BoxGeometry(wallW, wallH, wallD), wallMat, 0, wallH / 2, 0);
      // цоколь
      put(h, new THREE.BoxGeometry(wallW + 0.08, 0.16, wallD + 0.08), std('#d8c4a8', { roughness: 1 }), 0, 0.08, 0);

      // крыша-домик
      put(h, roofGeo(2.32, 0.92, 2.06), roofMat, 0, wallH, 0);
      // фронтон
      put(h, triangleGeo(1.92, 0.72), wallMat, 0, wallH, wallD / 2 + 0.035, { cast: false });
      // конёк
      var ridge = put(h, new THREE.BoxGeometry(0.09, 0.09, 2.1), std(cfg.roof, { roughness: 0.75 }), 0, wallH + 0.92, 0);
      ridge.rotation.y = 0;
      // труба
      put(h, new THREE.BoxGeometry(0.25, 0.78, 0.25), std('#dcc7aa', { roughness: 1 }), 0.58, wallH + 0.66, -0.28);
      put(h, new THREE.BoxGeometry(0.33, 0.09, 0.33), std('#b98b67', { roughness: 1 }), 0.58, wallH + 1.08, -0.28);

      // дверь с арочным верхом
      var doorZ = wallD / 2 + 0.035;
      put(h, new THREE.BoxGeometry(0.52, 0.82, 0.05), trimMat, 0, 0.4, doorZ - 0.01, { cast: false });
      var doorMat = std(cfg.door || '#7a4c31', { roughness: 0.8 });
      put(h, new THREE.BoxGeometry(0.42, 0.72, 0.06), doorMat, 0, 0.36, doorZ + 0.012, { cast: false });
      put(h, new THREE.CircleGeometry(0.21, 20, 0, Math.PI), doorMat, 0, 0.72, doorZ + 0.013, { cast: false });
      put(h, new THREE.SphereGeometry(0.035, 10, 8), std('#f0c15c', { metalness: 0.6, roughness: 0.3 }), 0.12, 0.4, doorZ + 0.06, { cast: false });
      put(h, new THREE.BoxGeometry(0.72, 0.08, 0.34), std('#e2cfb6', { roughness: 1 }), 0, 0.04, wallD / 2 + 0.2);
      put(h, new THREE.BoxGeometry(0.86, 0.07, 0.3), std('#d8c2a6', { roughness: 1 }), 0, -0.01, wallD / 2 + 0.48);

      // окна
      var glassMats = [];
      var w1 = makeWindow(h, -0.56, 0.94, wallD / 2 + 0.028, { trim: cfg.trim, flowers: true });
      glassMats.push(w1.userData.glassMat);
      var w2 = makeWindow(h, 0.56, 0.94, wallD / 2 + 0.028, { trim: cfg.trim, flowers: false });
      glassMats.push(w2.userData.glassMat);

      // боковое окно справа
      var sw = makeWindow(h, wallW / 2 + 0.028, 0.94, 0.08, { trim: cfg.trim });
      sw.rotation.y = Math.PI / 2;
      glassMats.push(sw.userData.glassMat);

      // чердачное окошко
      var attic = new THREE.Group();
      attic.position.set(0, wallH + 0.24, wallD / 2 + 0.045);
      h.add(attic);
      put(attic, new THREE.CircleGeometry(0.115, 20), new THREE.MeshStandardMaterial({ color: '#ffd889', emissive: '#ffb347', emissiveIntensity: 1.45, roughness: 0.3 }), 0, 0, 0.004, { cast: false });
      put(attic, new THREE.TorusGeometry(0.12, 0.026, 8, 22), trimMat, 0, 0, 0.012, { cast: false });
      put(attic, new THREE.BoxGeometry(0.022, 0.23, 0.03), trimMat, 0, 0, 0.02, { cast: false });
      put(attic, new THREE.BoxGeometry(0.23, 0.022, 0.03), trimMat, 0, 0, 0.02, { cast: false });

      // тёплое свечение окон
      var glows = [];
      glows.push(glowSprite(h, glowTex, cfg.glowColor || '#ffc46b', -0.56, 0.94, wallD / 2 + 0.13, 1.05, 0.38));
      glows.push(glowSprite(h, glowTex, cfg.glowColor || '#ffc46b', 0.56, 0.94, wallD / 2 + 0.13, 1.05, 0.38));
      glows.push(glowSprite(h, glowTex, cfg.glowColor || '#ffc46b', wallW / 2 + 0.12, 0.94, 0.08, 1.0, 0.3));
      glows.push(glowSprite(attic, glowTex, cfg.glowColor || '#ffc46b', 0, 0, 0.1, 0.62, 0.4));

      return { group: h, glassMats: glassMats, glows: glows, cfg: cfg };
    }

    var houseA = makeHouse({ x: -1.82, z: -0.35, ry: 0.2, wall: '#f5e4cc', roof: '#bd5a3a', trim: '#84543a', door: '#7f4a2e' });
    var houseB = makeHouse({ x: 1.82, z: -0.48, ry: -0.2, wall: '#f2e9da', roof: '#2c7a75', trim: '#5a4335', door: '#5b3b2c' });

    // --- Дерево в центре ---
    var tree = new THREE.Group();
    tree.position.set(-0.08, -0.02, -1.62);
    island.add(tree);
    var trunkMat = std('#775338', { roughness: 1, flatShading: true });
    put(tree, new THREE.CylinderGeometry(0.17, 0.3, 1.7, 7), trunkMat, 0, 0.85, 0);
    cylinderBetween(tree, new THREE.Vector3(0.02, 1.2, 0), new THREE.Vector3(-0.62, 1.85, 0.12), 0.07, 0.13, trunkMat);
    cylinderBetween(tree, new THREE.Vector3(-0.02, 1.3, 0), new THREE.Vector3(0.64, 1.92, 0.02), 0.07, 0.13, trunkMat);
    var leafMats = [std('#6f9067', { roughness: 0.95, flatShading: true }), std('#87a678', { roughness: 0.95, flatShading: true }), std('#5e805d', { roughness: 0.95, flatShading: true }), std('#a7b67e', { roughness: 0.95, flatShading: true })];
    var foliage = [
      [0, 2.3, 0, 0.86, 0], [-0.62, 1.92, 0.12, 0.62, 1], [0.64, 1.98, 0.05, 0.66, 2],
      [0.1, 2.88, -0.05, 0.6, 3], [-0.22, 1.86, 0.42, 0.48, 1], [0.36, 2.2, 0.5, 0.44, 0]
    ];
    foliage.forEach(function (f) {
      put(tree, new THREE.IcosahedronGeometry(f[3], 1), leafMats[f[4]], f[0], f[1], f[2], { cast: true });
    });
    // яблоки
    var appleMat = std('#d95d3f', { roughness: 0.55 });
    [[-0.3, 2.6, 0.68], [0.5, 2.5, 0.64], [0.9, 2.0, 0.52], [-0.9, 2.05, 0.4], [-0.1, 2.42, 0.82], [0.22, 3.0, 0.48]].forEach(function (p) {
      put(tree, new THREE.SphereGeometry(0.075, 10, 8), appleMat, p[0], p[1], p[2], { cast: false });
    });

    // --- Дорожка и площадь ---
    var pathMat = std('#ecd9bf', { roughness: 1, flatShading: true });
    put(island, new THREE.CylinderGeometry(0.74, 0.78, 0.07, 30), std('#e3cdb0', { roughness: 1 }), 0, 0.035, 1.35, { cast: false });
    put(island, new THREE.CylinderGeometry(0.43, 0.46, 0.085, 26), std('#d5b893', { roughness: 1 }), 0, 0.045, 1.35, { cast: false });
    var stones = [[-1.25, 0.12, 1.02], [-0.78, 0.12, 1.22], [-0.28, 0.12, 2.02], [0.22, 0.12, 2.3], [0.02, 0.12, 2.95], [0.26, 0.12, 0.9], [0.88, 0.12, 1.06], [1.36, 0.12, 0.9], [-0.1, 0.12, 3.55]];
    stones.forEach(function (p, idx) {
      put(island, new THREE.CylinderGeometry(0.2 + (idx % 2) * 0.03, 0.22, 0.08, 9), pathMat, p[0], 0.04, p[2], { ry: idx * 0.7, cast: false });
    });

    // --- Пруд слева впереди ---
    var pond = new THREE.Group();
    pond.position.set(-2.72, 0, 2.25);
    island.add(pond);
    var water = put(pond, new THREE.CircleGeometry(0.62, 30), new THREE.MeshStandardMaterial({ color: '#7db8b6', roughness: 0.22, metalness: 0.15, emissive: '#316d70', emissiveIntensity: 0.18 }), 0, 0.027, 0, { rx: -Math.PI / 2, cast: false });
    water.scale.set(1.25, 0.88, 1);
    for (var s = 0; s < 9; s++) {
      var pa = s / 9 * Math.PI * 2 + 0.3;
      put(pond, new THREE.DodecahedronGeometry(0.14 + (s % 3) * 0.03, 0), stoneMats[s % 3], Math.cos(pa) * 0.78, 0.06, Math.sin(pa) * 0.58, { rx: 0.88, ry: s, cast: false });
    }
    put(pond, new THREE.CylinderGeometry(0.16, 0.16, 0.02, 12), std('#86a56f', { roughness: 0.8 }), 0.18, 0.045, 0.12, { cast: false });
    put(pond, new THREE.CylinderGeometry(0.11, 0.11, 0.02, 12), std('#9bb77f', { roughness: 0.8 }), -0.2, 0.045, -0.15, { cast: false });
    put(pond, new THREE.SphereGeometry(0.05, 8, 6), std('#f3b6bd', { roughness: 0.6 }), 0.2, 0.085, 0.12, { cast: false });

    // --- Жители острова ---
    function makePerson(x, z, dress, height, ry, skin, hair) {
      var p = new THREE.Group();
      p.position.set(x, 0.02, z);
      p.rotation.y = ry || 0;
      p.scale.setScalar(height || 1);
      island.add(p);
      put(p, new THREE.CylinderGeometry(0.105, 0.235, 0.62, 10), std(dress, { roughness: 0.9 }), 0, 0.34, 0);
      put(p, new THREE.SphereGeometry(0.125, 14, 12), std(skin || '#e6b38b', { roughness: 0.8 }), 0, 0.79, 0);
      var hairMesh = put(p, new THREE.SphereGeometry(0.132, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), std(hair || '#3a281e', { roughness: 0.9 }), 0, 0.8, -0.008, { rx: -0.12 });
      hairMesh.castShadow = false;
      // ручки
      var armMat = std(dress, { roughness: 0.9 });
      put(p, new THREE.CylinderGeometry(0.035, 0.045, 0.36, 6), armMat, -0.2, 0.45, 0, { rz: -0.22 });
      put(p, new THREE.CylinderGeometry(0.035, 0.045, 0.36, 6), armMat, 0.2, 0.45, 0, { rz: 0.22 });
      return p;
    }
    makePerson(-2.7, 1.38, '#b95432', 1.02, 0.5, '#dfa980', '#8c857c');
    makePerson(-2.26, 1.62, '#e6c39a', 0.94, 0.25, '#e6b58e', '#d8cfc4');
    makePerson(2.68, 1.25, '#236f6a', 1.06, -0.4, '#dca982', '#33241c');
    makePerson(2.22, 1.6, '#d59a3f', 0.94, -0.2, '#e6b58e', '#3b281d');
    makePerson(0.82, 2.12, '#d8a03f', 0.66, 0.2, '#e3ae85', '#33231b');
    makePerson(1.2, 1.92, '#4d918c', 0.6, -0.3, '#e7b58d', '#2f211a');
    makePerson(-0.2, 3.05, '#7e9a7d', 0.7, 0.1, '#e3ae85', '#3a281e');

    // --- Гирлянда огоньков между домами ---
    var garlandPts = [new THREE.Vector3(-0.95, 2.28, 1.05), new THREE.Vector3(-0.5, 2.02, 1.55), new THREE.Vector3(0, 1.9, 1.82), new THREE.Vector3(0.5, 2.02, 1.55), new THREE.Vector3(0.95, 2.3, 1.0)];
    var curve = new THREE.CatmullRomCurve3(garlandPts);
    var wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.018, 6, false), std('#6b4a33', { roughness: 0.8 }));
    wire.castShadow = false;
    island.add(wire);
    var bulbMat = new THREE.MeshStandardMaterial({ color: '#ffe2a8', emissive: '#ffb347', emissiveIntensity: 2.2, roughness: 0.3 });
    var bulbs = [];
    for (var b = 1; b <= 8; b++) {
      var pt = curve.getPoint(b / 9);
      var bulb = put(island, new THREE.SphereGeometry(0.06, 10, 8), bulbMat, pt.x, pt.y - 0.08, pt.z, { cast: false });
      var bglow = glowSprite(island, glowTex, '#ffc46b', pt.x, pt.y - 0.08, pt.z + 0.03, 0.5, 0.55);
      bulbs.push({ bulb: bulb, glow: bglow, phase: b * 0.8 });
    }

    // --- Облака ---
    var cloudMat = new THREE.MeshStandardMaterial({ color: '#fff7ec', roughness: 1, transparent: true, opacity: 0.94 });
    var clouds = [];
    function makeCloud(x, y, z, s, seed) {
      var g = new THREE.Group();
      var cr = rng(seed);
      var parts = [[0, 0, 0, 0.62], [-0.62, -0.08, 0.05, 0.45], [0.64, -0.1, 0, 0.48], [0.2, 0.2, -0.08, 0.42], [-0.25, 0.16, 0.06, 0.38]];
      parts.forEach(function (p) {
        var m = new THREE.Mesh(new THREE.IcosahedronGeometry(p[3], 1), cloudMat);
        m.position.set(p[0], p[1], p[2]);
        m.scale.set(1.2, 0.82, 1);
        m.userData.phase = cr() * 6;
        g.add(m);
      });
      g.position.set(x, y, z);
      g.scale.setScalar(s);
      world.add(g);
      clouds.push({ group: g, baseX: x, baseY: y, baseZ: z, phase: seed });
      return g;
    }
    makeCloud(-4.7, 5.35, -1.8, 0.95, 3);
    makeCloud(4.9, 5.0, -0.8, 0.8, 8);
    makeCloud(2.9, 6.05, -3.4, 0.6, 15);
    makeCloud(-2.2, 6.25, -4.2, 0.5, 22);

    // --- Птицы ---
    var birds = [];
    var birdMat = std('#5b4738', { roughness: 1 });
    for (var bi = 0; bi < 3; bi++) {
      var bg = new THREE.Group();
      var wingGeo = new THREE.BoxGeometry(0.34, 0.035, 0.1);
      var wl = new THREE.Mesh(wingGeo, birdMat); wl.position.x = -0.17; bg.add(wl);
      var wr = new THREE.Mesh(wingGeo, birdMat); wr.position.x = 0.17; bg.add(wr);
      bg.userData = { wl: wl, wr: wr, radius: 5.1 + bi * 0.55, speed: 0.16 + bi * 0.035, phase: bi * 2.1, y: 4.2 + bi * 0.42 };
      world.add(bg);
      birds.push(bg);
    }

    // --- Дым из труб ---
    function localSmoke(house, local) {
      return local.clone().applyMatrix4(house.group.matrixWorld);
    }
    var smokeLocal = new THREE.Vector3(0.58, 2.68, -0.3);
    var smoke = [];
    for (var si = 0; si < 18; si++) {
      var h = si % 2 === 0 ? houseA : houseB;
      var sm = new THREE.SpriteMaterial({ map: smokeTex, transparent: true, opacity: 0, depthWrite: false, color: '#fff3e2' });
      var sp = new THREE.Sprite(sm);
      world.add(sp);
      smoke.push({ sprite: sp, house: h, phase: si / 18, speed: 0.11 + (si % 3) * 0.012, drift: (si % 5 - 2) * 0.08 });
    }

    // --- Светлячки ---
    function makeFireflies(count, radius, height, color, seed) {
      var fr = rng(seed);
      var pos = new Float32Array(count * 3);
      for (var k = 0; k < count; k++) {
        var a = fr() * Math.PI * 2;
        var r = radius * (0.55 + fr() * 0.65);
        pos[k * 3] = Math.cos(a) * r;
        pos[k * 3 + 1] = 0.7 + fr() * height;
        pos[k * 3 + 2] = Math.sin(a) * r;
      }
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      var mat = new THREE.PointsMaterial({ size: 0.2, map: glowTex, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, color: color, sizeAttenuation: true });
      var pts = new THREE.Points(geo, mat);
      world.add(pts);
      return pts;
    }
    var fliesA = makeFireflies(36, 4.1, 2.4, '#ffd27a', 5);
    var fliesB = makeFireflies(22, 5.2, 3.2, '#ffe4ad', 12);

    var temp = new THREE.Vector3();
    var slow = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    stage.setSway(function (t, dt, dragX) {
      var speed = slow ? 0.25 : 1;
      island.position.y = Math.sin(t * 0.6 * speed) * 0.09;
      world.rotation.y = dragX + Math.sin(t * 0.16 * speed) * 0.1;
      world.rotation.x = 0.012 + Math.sin(t * 0.22 * speed) * 0.01;

      // мерцание окон и гирлянды
      var flick = 1.45 + Math.sin(t * 2.1) * 0.12 + Math.sin(t * 5.3) * 0.05;
      houseA.glassMats.concat(houseB.glassMats).forEach(function (m) { m.emissiveIntensity = flick; });
      bulbs.forEach(function (b, idx) {
        var k = 0.75 + Math.sin(t * 2.4 + b.phase) * 0.25;
        b.glow.material.opacity = 0.36 + k * 0.3;
        b.bulb.scale.setScalar(0.9 + k * 0.18);
      });
      houseA.glows.concat(houseB.glows).forEach(function (g, idx) {
        g.material.opacity = (idx % 4 === 3 ? 0.34 : 0.32) + Math.sin(t * 1.8 + idx) * 0.045;
      });
      warm.intensity = 12 + Math.sin(t * 2.2) * 2.5;

      // облака
      clouds.forEach(function (c, idx) {
        c.group.position.x = c.baseX + Math.sin(t * 0.09 + c.phase) * (slow ? 0.1 : 0.55);
        c.group.position.y = c.baseY + Math.sin(t * 0.35 + c.phase) * 0.09;
      });

      // птицы
      birds.forEach(function (bird) {
        var u = bird.userData;
        var a = t * u.speed * (slow ? 0.2 : 1) + u.phase;
        bird.position.set(Math.cos(a) * u.radius, u.y + Math.sin(a * 2.3) * 0.22, Math.sin(a) * u.radius - 0.6);
        bird.rotation.y = -a;
        var flap = Math.sin(t * 5.2 + u.phase) * 0.45;
        u.wl.rotation.z = flap;
        u.wr.rotation.z = -flap;
      });

      // дым
      scene.updateMatrixWorld();
      smoke.forEach(function (s) {
        s.phase += dt * s.speed * speed;
        if (s.phase > 1) s.phase -= 1;
        var p = s.phase;
        temp.copy(smokeLocal);
        s.house.group.localToWorld(temp);
        s.sprite.position.set(
          temp.x + Math.sin(p * 5 + s.drift * 40) * 0.16 + s.drift * p,
          temp.y + p * 1.45,
          temp.z + p * s.drift * 0.6
        );
        var sc = 0.22 + p * 0.65;
        s.sprite.scale.set(sc, sc, 1);
        s.sprite.material.opacity = Math.sin(Math.min(1, p * 1.15) * Math.PI) * 0.34;
      });

      // светлячки
      fliesA.rotation.y = t * 0.045 * speed;
      fliesA.position.y = Math.sin(t * 0.7) * 0.18;
      fliesB.rotation.y = -t * 0.033 * speed;
      fliesB.position.y = Math.cos(t * 0.55) * 0.22;
      fliesA.material.opacity = 0.62 + Math.sin(t * 1.6) * 0.22;
      fliesB.material.opacity = 0.55 + Math.sin(t * 1.2 + 1) * 0.22;
    });

    return { ok: true, dispose: stage.dispose, reset: stage.reset };
  }

  /* ============================================================
     СЦЕНА ВЕТВИ: семейное древо под аркой
     ============================================================ */
  function buildBranch(canvas, themeName) {
    var theme = THEMES[themeName] || THEMES.amber;
    var stage = createStage(canvas, { fov: 32, distance: 15.1, heightFactor: 0.21, target: new THREE.Vector3(0, 1.02, 0), parallax: 0.38 });
    if (!stage) return null;
    var scene = stage.scene;

    var hemi = new THREE.HemisphereLight(0xfff5e6, 0x5a4b40, 1.55);
    scene.add(hemi);
    var key = new THREE.DirectionalLight(0xffe0b8, 2.9);
    key.position.set(5, 8.5, 6.5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -6.5;
    key.shadow.camera.right = 6.5;
    key.shadow.camera.top = 8;
    key.shadow.camera.bottom = -5;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 28;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.03;
    key.shadow.radius = 3;
    scene.add(key);
    var rim = new THREE.DirectionalLight(theme.rim, 1.25);
    rim.position.set(-6, 4, -4);
    scene.add(rim);
    var warm = new THREE.PointLight(theme.glow, 10, 8, 2);
    warm.position.set(0, 2.4, 1.8);
    scene.add(warm);

    var world = new THREE.Group();
    scene.add(world);

    var glowTex = makeGlowTexture();
    var rnd = rng(themeName === 'teal' ? 41 : 17);

    // --- Подиум ---
    var plinth = new THREE.Group();
    world.add(plinth);
    var plinthMat = std(theme.plinth, { roughness: 0.95 });
    var plinthDarkMat = std(theme.plinthDark, { roughness: 1 });
    var rockMat = std(theme.rock, { roughness: 1, flatShading: true });
    put(plinth, new THREE.CylinderGeometry(3.05, 2.84, 0.36, 64), plinthMat, 0, -0.94, 0);
    put(plinth, new THREE.CylinderGeometry(3.28, 3.12, 2.04 - 1.84, 64), plinthDarkMat, 0, -1.18, 0);
    var underGeo = new THREE.SphereGeometry(3.1, 30, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    var under = put(plinth, underGeo, rockMat, 0, -1.3, 0);
    under.scale.set(1, 0.95, 1);
    var underTip = put(plinth, new THREE.ConeGeometry(1.0, 1.4, 7), rockMat, 0.35, -4.3, 0.2, { rx: Math.PI, cast: false });
    underTip.rotation.z = 0.16;

    var goldMat = std(theme.arch, { roughness: 0.42, metalness: 0.55 });
    put(plinth, new THREE.TorusGeometry(2.62, 0.075, 12, 100), goldMat, 0, -0.74, 0, { rx: Math.PI / 2, cast: false });
    put(plinth, new THREE.TorusGeometry(2.92, 0.045, 10, 104), std(theme.arch, { roughness: 0.5, metalness: 0.45 }), 0, -0.75, 0, { rx: Math.PI / 2, cast: false });

    // камешки по краю
    var pebbleMats = [std(theme.plinthDark, { flatShading: true }), std(theme.plinth, { flatShading: true }), std('#f3e3cc', { flatShading: true })];
    for (var i = 0; i < 12; i++) {
      var a = i / 12 * Math.PI * 2 + 0.35;
      var rr = 3.12 + rnd() * 0.08;
      put(plinth, new THREE.DodecahedronGeometry(1, 0), pebbleMats[i % 3], Math.cos(a) * rr, -0.76, Math.sin(a) * rr, {
        scale: [0.15 + rnd() * 0.06, 0.09, 0.13 + rnd() * 0.05], ry: rnd() * 3, cast: false
      });
    }

    // --- Холм и трава ---
    put(plinth, new THREE.CylinderGeometry(1.42, 1.62, 0.24, 48), std('#8ea67d', { roughness: 1 }), 0, -0.66, 0);
    put(plinth, new THREE.TorusGeometry(1.5, 0.06, 10, 70), std(theme.arch, { roughness: 0.48, metalness: 0.5 }), 0, -0.56, 0, { rx: Math.PI / 2, cast: false });

    // кустики и цветы у подножия
    var bushMats = [std('#6f9067', { roughness: 1, flatShading: true }), std('#87a678', { roughness: 1, flatShading: true }), std('#5d805d', { roughness: 1, flatShading: true })];
    [[-2.05, -0.1, 0.42], [2.08, -0.2, 0.36], [-1.75, 0.7, 0.3], [1.82, 0.62, 0.32], [0.7, 0.92, 0.24], [-0.55, 1.02, 0.22]].forEach(function (b, idx) {
      var bush = put(plinth, new THREE.IcosahedronGeometry(b[2], 1), bushMats[idx % 3], b[0], -0.48 + b[2] * 0.35, b[1], { scale: [1.15, 0.78, 1.05] });
      bush.rotation.y = idx;
    });
    var flowerCols = themeName === 'teal' ? ['#f2c46a', '#f5e1c0', '#e9a45e'] : ['#d9604a', '#f0b95a', '#f3d9b0'];
    for (var f = 0; f < 9; f++) {
      var fa = f * 2.2 + 0.4;
      var fr = 2.25 + (f % 3) * 0.24;
      put(plinth, new THREE.IcosahedronGeometry(0.075, 0), std(flowerCols[f % 3], { roughness: 0.7 }), Math.cos(fa) * fr, -0.52, Math.sin(fa) * fr, { cast: false });
    }

    // --- Арка ---
    var arch = new THREE.Group();
    arch.position.set(0, 0, -1.35);
    plinth.add(arch);
    var archMat = std(theme.arch, { roughness: 0.44, metalness: 0.48 });
    put(arch, new THREE.TorusGeometry(2.86, 0.095, 14, 96, Math.PI), archMat, 0, 1.34, 0, { cast: false });
    put(arch, new THREE.CylinderGeometry(0.095, 0.105, 2.12, 14), archMat, -2.86, 0.28, 0, { cast: false });
    put(arch, new THREE.CylinderGeometry(0.095, 0.105, 2.12, 14), archMat, 2.86, 0.28, 0, { cast: false });
    put(arch, new THREE.BoxGeometry(0.44, 0.16, 0.44), archMat, -2.86, -0.72, 0, { cast: false });
    put(arch, new THREE.BoxGeometry(0.44, 0.16, 0.44), archMat, 2.86, -0.72, 0, { cast: false });
    put(arch, new THREE.BoxGeometry(0.36, 0.1, 0.36), archMat, -2.86, 1.34, 0, { cast: false });
    put(arch, new THREE.BoxGeometry(0.36, 0.1, 0.36), archMat, 2.86, 1.34, 0, { cast: false });
    // звезда на вершине арки
    var starMat = new THREE.MeshStandardMaterial({ color: '#ffe4a8', emissive: theme.glow, emissiveIntensity: 1.8, roughness: 0.35 });
    var star = put(arch, new THREE.OctahedronGeometry(0.2, 0), starMat, 0, 4.35, 0.02, { cast: false });
    glowSprite(arch, glowTex, theme.glow, 0, 4.35, 0.06, 1.7, 0.45);

    // --- Солнечный диск за деревом ---
    var discMat = new THREE.MeshBasicMaterial({ color: themeName === 'teal' ? '#fff3d6' : '#fff0cd', transparent: true, opacity: 0.62 });
    put(plinth, new THREE.CircleGeometry(2.02, 64), discMat, 0, 2.15, -1.12, { cast: false, receive: false });
    put(plinth, new THREE.TorusGeometry(2.2, 0.038, 8, 90), archMat, 0, 2.15, -1.1, { cast: false });
    var discGlow = glowSprite(plinth, glowTex, theme.glow, 0, 2.3, -0.95, 5.2, 0.36);

    // --- Дерево ---
    var tree = new THREE.Group();
    tree.position.set(0, -0.55, 0);
    plinth.add(tree);
    var trunkMat = std('#74513a', { roughness: 1, flatShading: true });
    var trunkD = std('#5f412f', { roughness: 1, flatShading: true });
    put(tree, new THREE.CylinderGeometry(0.28, 0.52, 2.65, 8), trunkD, 0, 1.32, 0);
    // изгиб ствола
    cylinderBetween(tree, new THREE.Vector3(0.04, 2.2, 0), new THREE.Vector3(-0.18, 3.0, 0.03), 0.16, 0.25, trunkD);
    var tops = [
      new THREE.Vector3(0.04, 2.7, 0.05),
      new THREE.Vector3(-0.18, 3.24, 0.03)
    ];
    // крупные ветви
    var branches = [
      [new THREE.Vector3(0, 1.95, 0), new THREE.Vector3(-1.42, 2.92, 0.18), 0.11, 0.2],
      [new THREE.Vector3(0, 2.1, 0), new THREE.Vector3(1.5, 1.62, 0.1), 0.1, 0.19],
      [new THREE.Vector3(0, 2.05, 0), new THREE.Vector3(1.52, 3.08, -0.12), 0.1, 0.19],
      [new THREE.Vector3(0, 2.2, 0), new THREE.Vector3(-1.08, 1.42, -0.02), 0.085, 0.16],
      [new THREE.Vector3(-0.1, 2.85, 0.02), new THREE.Vector3(-0.48, 3.62, 0.0), 0.085, 0.15],
      [new THREE.Vector3(-0.1, 2.8, 0.02), new THREE.Vector3(0.55, 3.6, 0.08), 0.08, 0.15],
      [new THREE.Vector3(-1.05, 2.72, 0.14), new THREE.Vector3(-1.95, 3.34, 0.0), 0.055, 0.1],
      [new THREE.Vector3(1.1, 2.82, -0.06), new THREE.Vector3(1.98, 3.35, 0.02), 0.055, 0.1]
    ];
    branches.forEach(function (b) { cylinderBetween(tree, b[0], b[1], b[2], b[3], trunkMat); });

    // листва
    var leafMats = theme.leaves.map(function (c) { return std(c, { roughness: 0.93, flatShading: true }); });
    var clusters = [
      [-1.55, 3.05, 0.15, 0.82, 0], [-1.9, 2.5, 0.12, 0.55, 2], [-1.05, 2.4, 0.55, 0.62, 1],
      [1.52, 3.12, -0.05, 0.86, 0], [1.88, 2.55, 0.05, 0.56, 1], [1.2, 2.2, 0.5, 0.62, 2],
      [1.58, 1.78, 0.16, 0.58, 3], [-1.1, 1.62, 0.1, 0.52, 3], [0.12, 3.82, 0.02, 0.9, 1],
      [-0.72, 3.55, 0.08, 0.74, 4], [0.8, 3.52, 0.06, 0.76, 0], [0.1, 3.15, 0.62, 0.66, 2],
      [-0.55, 3.05, 0.52, 0.56, 0], [0.72, 2.86, 0.42, 0.6, 1], [0.0, 2.35, -0.38, 0.66, 4]
    ];
    clusters.forEach(function (c, idx) {
      var m = put(tree, new THREE.IcosahedronGeometry(c[3], 1), leafMats[c[4] % leafMats.length], c[0], c[1], c[2], { cast: true });
      m.rotation.set(idx * 0.7, idx * 1.1, idx * 0.3);
    });

    // тёплые плоды-фонарики
    var lanternMat = new THREE.MeshStandardMaterial({ color: '#ffe8b8', emissive: theme.lantern, emissiveIntensity: 2.2, roughness: 0.3 });
    var lanternPos = [
      [-1.9, 2.72, 0.62], [-0.95, 2.52, 0.95], [0.2, 3.6, 0.75], [1.15, 2.48, 0.9], [1.92, 2.85, 0.5],
      [1.55, 1.55, 0.62], [-1.35, 1.38, 0.48], [0.65, 3.0, 0.88], [-0.5, 3.9, 0.45], [1.35, 3.5, 0.5], [-1.45, 3.3, 0.5], [0.0, 2.82, 0.82]
    ];
    var lanterns = [];
    lanternPos.forEach(function (p, idx) {
      var size = 0.095 + (idx % 3) * 0.02;
      var m = put(tree, new THREE.SphereGeometry(size, 12, 10), lanternMat, p[0], p[1], p[2], { cast: false });
      var g = glowSprite(tree, glowTex, theme.glow, p[0], p[1], p[2] + 0.04, size * 6.2, 0.5);
      lanterns.push({ mesh: m, glow: g, baseY: p[1], phase: idx * 0.9, baseX: p[0], baseZ: p[2] });
    });

    // --- Парящие листья ---
    var floating = [];
    var leafGeo = new THREE.OctahedronGeometry(0.12, 0);
    leafGeo.scale(0.62, 1.25, 0.22);
    for (var lf = 0; lf < 22; lf++) {
      var lm = std(theme.leaves[lf % theme.leaves.length], { roughness: 0.85, flatShading: true, side: THREE.DoubleSide });
      var leaf = new THREE.Mesh(leafGeo, lm);
      leaf.castShadow = false;
      var lr = 2.3 + rnd() * 1.55;
      var la = rnd() * Math.PI * 2;
      var ly = 0.2 + rnd() * 3.5;
      leaf.position.set(Math.cos(la) * lr, ly, Math.sin(la) * lr);
      plinth.add(leaf);
      floating.push({ mesh: leaf, radius: lr, angle: la, baseY: ly, speed: 0.12 + rnd() * 0.2, phase: rnd() * 6.3, spin: 0.5 + rnd() * 1.2 });
    }

    // --- Светлячки / искры ---
    function makeSparks(count, radius, minY, maxY, seed, color) {
      var sr = rng(seed);
      var pos = new Float32Array(count * 3);
      for (var k = 0; k < count; k++) {
        var ang = sr() * Math.PI * 2;
        var r = radius * (0.45 + sr() * 0.65);
        pos[k * 3] = Math.cos(ang) * r;
        pos[k * 3 + 1] = minY + sr() * (maxY - minY);
        pos[k * 3 + 2] = Math.sin(ang) * r;
      }
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      var mat = new THREE.PointsMaterial({ size: 0.19, map: glowTex, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, color: color, sizeAttenuation: true });
      var pts = new THREE.Points(geo, mat);
      world.add(pts);
      return pts;
    }
    var sparksA = makeSparks(46, 4.0, -0.2, 4.8, 9, theme.glow);
    var sparksB = makeSparks(24, 3.3, 0.3, 4.4, 27, '#fff1d4');

    var slow = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    stage.setSway(function (t, dt, dragX) {
      var speed = slow ? 0.25 : 1;
      plinth.position.y = Math.sin(t * 0.62 * speed) * 0.075;
      world.rotation.y = dragX + Math.sin(t * 0.15 * speed) * 0.14;
      world.rotation.x = 0.012 + Math.sin(t * 0.21 * speed) * 0.008;

      // мягкое покачивание фонариков
      lanterns.forEach(function (l, idx) {
        var sw = Math.sin(t * 1.1 + l.phase) * 0.035;
        l.mesh.position.y = l.baseY + sw;
        l.glow.position.y = l.baseY + sw;
        var k = 0.72 + Math.sin(t * 2.0 + l.phase * 1.3) * 0.28;
        l.glow.material.opacity = 0.3 + k * 0.3;
        l.mesh.scale.setScalar(0.9 + k * 0.16);
      });
      warm.intensity = 9 + Math.sin(t * 2.1) * 2.2;
      star.rotation.y = t * 0.6 * speed;
      discGlow.material.opacity = 0.32 + Math.sin(t * 0.8) * 0.05;

      // парящие листья
      floating.forEach(function (f) {
        var ang = f.angle + t * f.speed * speed * 0.55;
        f.mesh.position.x = Math.cos(ang) * f.radius;
        f.mesh.position.z = Math.sin(ang) * f.radius;
        f.mesh.position.y = f.baseY + Math.sin(t * 0.75 * speed + f.phase) * 0.36;
        f.mesh.rotation.y = t * f.spin * speed + f.phase;
        f.mesh.rotation.z = Math.sin(t * 0.9 + f.phase) * 0.6;
      });

      sparksA.rotation.y = t * 0.04 * speed;
      sparksA.position.y = Math.sin(t * 0.7) * 0.16;
      sparksB.rotation.y = -t * 0.03 * speed;
      sparksB.position.y = Math.cos(t * 0.6) * 0.2;
      sparksA.material.opacity = 0.6 + Math.sin(t * 1.5) * 0.22;
      sparksB.material.opacity = 0.52 + Math.sin(t * 1.2 + 1) * 0.22;
    });

    return { ok: true, dispose: stage.dispose, reset: stage.reset };
  }

  window.OilaScenes = {
    home: function (canvas) {
      var ctrl = buildHome(canvas);
      return ctrl || { ok: false, dispose: function () {} };
    },
    branch: function (canvas, theme) {
      var ctrl = buildBranch(canvas, theme);
      return ctrl || { ok: false, dispose: function () {} };
    }
  };
})();
