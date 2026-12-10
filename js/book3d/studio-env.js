/* ==========================================================================
 * studio-env.js  —  biology-ksa
 * بيئة عرض سينمائية محيطة بالكتاب ثلاثي الأبعاد.
 *
 * - متوافق مع Three.js r128 (نسخة global: window.THREE) بدون ES Modules.
 * - يصدّر: window.BookStudioEnv.attach(scene, renderer, camera, options)
 * - لا يعدّل مجسم الكتاب ولا تقليب الصفحات.
 *
 * الاستخدام:
 *   const env = BookStudioEnv.attach(scene, renderer, camera, {
 *     bookSize:  { width: 2.2, height: 3.0, depth: 0.45 },
 *     bookCenter:{ x: 0, y: 0, z: 0 },
 *     floorY: -1.95,
 *     floatRange: 0.12,           // أقصى إزاحة متوقعة لطفو الكتاب (±)
 *     bookRoot: bookGroup         // اختياري: لتفعيل castShadow على مجسم الكتاب
 *   });
 *   // داخل حلقة الرسم:
 *   env.update(dt, elapsed, bookFloatY);
 *   // عند الإنهاء:
 *   env.dispose();
 * ========================================================================== */
(function (global) {
  'use strict';

  var THREE = global.THREE;

  /* ------------------------------------------------------------------------
   * إعدادات المظهرين
   * ---------------------------------------------------------------------- */
  var THEMES = {
    dark: {
      bg: 0x04130f,
      fogDensity: 0.052,
      exposure: 1.05,

      key:   { color: 0xfff1d6, intensity: 1.9 },
      hemi:  { sky: 0x7fe9c4, ground: 0x04130f, intensity: 0.55 },
      rim:   { color: 0x34d399, intensity: 2.3 },
      kick:  { color: 0xe9c979, intensity: 1.1 },

      shadowOpacity: 0.55,            // ظل المصدر الرئيسي على الأرضية
      contact: { color: 0x000000, opacity: 0.78 },

      halo: { color: 0x34d399, opacity: 0.30, additive: true, scale: 15 },
      halo2: { color: 0xe9c979, opacity: 0.07, additive: true, scale: 9 },

      particles: {
        palette: [0x34d399, 0xe9c979, 0x67e8f9],
        opacity: 0.55, size: 0.055, additive: true
      },

      // خريطة البيئة (ألوان × شدة HDR)
      env: {
        room:   [0x020a08, 1.0],
        floor:  [0x04130f, 1.0],
        top:    [0xfff4e0, 4.0],
        key:    [0xfff1d6, 6.5],
        stripL: [0x34d399, 3.2],
        stripR: [0xe9c979, 2.4],
        back:   [0x67e8f9, 2.6]
      }
    },

    light: {
      bg: 0xf6f5f0,
      fogDensity: 0.022,
      exposure: 1.0,

      key:   { color: 0xfff4e0, intensity: 2.2 },
      hemi:  { sky: 0xffffff, ground: 0xe8dcc4, intensity: 0.95 },
      rim:   { color: 0xffffff, intensity: 1.3 },
      kick:  { color: 0xffd9a0, intensity: 0.8 },

      shadowOpacity: 0.22,
      contact: { color: 0x2a2014, opacity: 0.42 },

      halo: { color: 0xffffff, opacity: 0.85, additive: false, scale: 15 },
      halo2: { color: 0xb87425, opacity: 0.08, additive: false, scale: 9 },

      particles: {
        palette: [0x0f6e65, 0xb87425, 0x0e7490],
        opacity: 0.40, size: 0.05, additive: false
      },

      env: {
        room:   [0xe9e4d6, 0.7],
        floor:  [0xd8cdb5, 0.55],
        top:    [0xffffff, 5.0],
        key:    [0xfff4e0, 6.0],
        stripL: [0xffffff, 3.0],
        stripR: [0xffe7bf, 2.4],
        back:   [0xffffff, 3.0]
      }
    }
  };

  /* ------------------------------------------------------------------------
   * أدوات مساعدة
   * ---------------------------------------------------------------------- */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function normalizeTheme(t) {
    return t === 'light' ? 'light' : 'dark';
  }

  function currentDocTheme() {
    try { return normalizeTheme(document.documentElement.dataset.theme); }
    catch (e) { return 'dark'; }
  }

  // نسيج شعاعي ناعم (أبيض بقناة ألفا) — يُلوَّن عبر material.color
  function makeRadialTexture(size, stops) {
    var c = document.createElement('canvas');
    c.width = c.height = size;
    var ctx = c.getContext('2d');
    var g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    for (var i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    var tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  function disposeObject(obj) {
    if (!obj) return;
    if (obj.geometry) obj.geometry.dispose();
    var m = obj.material;
    if (m) {
      (Array.isArray(m) ? m : [m]).forEach(function (mat) {
        if (mat.map) mat.map.dispose();
        mat.dispose();
      });
    }
  }

  /* ------------------------------------------------------------------------
   * attach
   * ---------------------------------------------------------------------- */
  function attach(scene, renderer, camera, options) {
    if (!THREE) throw new Error('[BookStudioEnv] THREE غير محمّل (r128 مطلوب).');
    if (!scene || !renderer) throw new Error('[BookStudioEnv] scene و renderer مطلوبان.');

    options = options || {};
    var bs = options.bookSize || {};
    var BW = bs.width  != null ? bs.width  : 2.2;
    var BH = bs.height != null ? bs.height : 3.0;
    var BD = bs.depth  != null ? bs.depth  : 0.45;

    var bc = options.bookCenter || {};
    var center = new THREE.Vector3(bc.x || 0, bc.y || 0, bc.z || 0);

    var floorY       = options.floorY != null ? options.floorY : center.y - BH / 2 - 0.35;
    var floatRange   = options.floatRange != null ? options.floatRange : 0.12;
    var particleN    = options.particleCount != null ? options.particleCount : 160;
    var setBackground = options.setBackground !== false;
    var shadowRes    = options.shadowMapSize || 1024;
    var observeTheme = options.observeTheme !== false;

    var contactSize = options.contactSize || {};
    var CS_X = contactSize.x != null ? contactSize.x : BW * 1.7;
    var CS_Z = contactSize.z != null ? contactSize.z : Math.max(BW * 1.1, BD * 4);

    /* ---- حفظ الحالة الأصلية للاستعادة عند dispose ---- */
    var saved = {
      toneMapping: renderer.toneMapping,
      exposure: renderer.toneMappingExposure,
      outputEncoding: renderer.outputEncoding,
      shadowEnabled: renderer.shadowMap.enabled,
      shadowType: renderer.shadowMap.type,
      background: scene.background,
      fog: scene.fog,
      environment: scene.environment
    };

    /* ======================================================================
     * 1) ضبط الـ Renderer
     * ==================================================================== */
    var needsRecompile =
      renderer.toneMapping !== THREE.ACESFilmicToneMapping ||
      renderer.outputEncoding !== THREE.sRGBEncoding ||
      renderer.shadowMap.type !== THREE.PCFSoftShadowMap ||
      !renderer.shadowMap.enabled;

    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    if (needsRecompile) {
      // تغيير هذه الخصائص بعد أول رسم يتطلب إعادة تجميع الـ shaders
      scene.traverse(function (o) {
        if (!o.material) return;
        (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) {
          m.needsUpdate = true;
        });
      });
    }

    /* ======================================================================
     * جذر كل ما نضيفه للمشهد (لسهولة الإزالة)
     * ==================================================================== */
    var root = new THREE.Group();
    root.name = 'BookStudioEnv';
    scene.add(root);

    /* ======================================================================
     * 3) الإضاءة الثلاثية
     * ==================================================================== */
    // --- Key Light ---
    var key = new THREE.DirectionalLight(0xffffff, 1.0);
    key.name = 'studio-key';
    key.position.set(center.x + 3.4, center.y + 5.2, center.z + 4.6);
    key.castShadow = true;

    var r = 0.5 * Math.sqrt(BW * BW + BH * BH + BD * BD) + floatRange + 0.25; // نصف قطر الكرة المحيطة
    var ext = r * 1.12;
    var L = key.position.distanceTo(center);
    var floorDist = Math.max(0, center.y - floorY);

    key.shadow.mapSize.set(shadowRes, shadowRes);
    key.shadow.camera.left = -ext;
    key.shadow.camera.right = ext;
    key.shadow.camera.top = ext;
    key.shadow.camera.bottom = -ext;
    key.shadow.camera.near = Math.max(0.3, L - r * 1.6);
    key.shadow.camera.far = L + r * 1.6 + floorDist * 1.6 + 1.5;
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -0.0004;        // يمنع Shadow Acne
    key.shadow.normalBias = 0.02;     // يعالج الأسطح المائلة (حواف الغلاف)
    key.target.position.copy(center);
    root.add(key);
    root.add(key.target);

    // --- Fill Light ---
    var hemi = new THREE.HemisphereLight(0xffffff, 0x222222, 0.6);
    hemi.name = 'studio-fill';
    root.add(hemi);

    // --- Rim Light (خلفي يسار) + Kicker ذهبي خفيف (خلفي يمين) ---
    var rim = new THREE.DirectionalLight(0xffffff, 1.0);
    rim.name = 'studio-rim';
    rim.position.set(center.x - 3.6, center.y + 3.2, center.z - 5.5);
    rim.target.position.copy(center);
    root.add(rim);
    root.add(rim.target);

    var kick = new THREE.DirectionalLight(0xffffff, 0.8);
    kick.name = 'studio-kick';
    kick.position.set(center.x + 4.2, center.y + 1.2, center.z - 4.8);
    kick.target.position.copy(center);
    root.add(kick);
    root.add(kick.target);

    /* ======================================================================
     * 2) خريطة بيئة الاستوديو الإجرائية (PMREM) من Softboxes
     * ==================================================================== */
    var pmrem = new THREE.PMREMGenerator(renderer);
    var envScene = new THREE.Scene();
    var envMats = {};
    var envMeshes = [];

    function envMat(name) {
      var m = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false });
      envMats[name] = m;
      return m;
    }

    // غرفة الاستوديو (جدران داكنة/فاتحة حسب المظهر)
    var roomMesh = new THREE.Mesh(new THREE.BoxGeometry(40, 26, 40), envMat('room'));
    roomMesh.material.side = THREE.BackSide;
    envScene.add(roomMesh);
    envMeshes.push(roomMesh);

    // أرضية عاكسة (ارتداد الضوء من الأسفل)
    var envFloor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), envMat('floor'));
    envFloor.rotation.x = -Math.PI / 2;
    envFloor.position.y = -9;
    envScene.add(envFloor);
    envMeshes.push(envFloor);

    function addSoftbox(name, w, h, x, y, z) {
      var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), envMat(name));
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      envScene.add(m);
      envMeshes.push(m);
      return m;
    }

    addSoftbox('top',    12, 12,   0, 11,  0);     // سقف كبير
    addSoftbox('key',     8,  8,   7,  6,  8);     // Softbox أمامي يمين (يعطي انعكاس الغلاف)
    addSoftbox('stripL',  2.2, 14, -12, 2,  3);    // شريط طولي يسار
    addSoftbox('stripR',  2.2, 12,  12, 1, -2);    // شريط طولي يمين
    addSoftbox('back',   14,  3,    0, 5, -13);    // شريط خلفي عريض

    var envRT = null;

    function rebuildEnvironment(cfg) {
      var e = cfg.env;
      Object.keys(envMats).forEach(function (k) {
        var pair = e[k];
        if (!pair) return;
        envMats[k].color.setHex(pair[0]).multiplyScalar(pair[1]); // قيم HDR > 1
      });

      var rt = pmrem.fromScene(envScene, 0.03);
      scene.environment = rt.texture;
      if (envRT) envRT.dispose();
      envRT = rt;
    }

    /* ======================================================================
     * 4) الأرضية + ظل التلامس + الهالة + الجزيئات
     * ==================================================================== */
    // --- أرضية تستقبل ظل المصدر الرئيسي فقط (شفافة بدون ظل) ---
    var floorMat = new THREE.ShadowMaterial({ opacity: 0.4 });
    floorMat.color.setHex(0x000000);
    var floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(center.x, floorY, center.z);
    floor.receiveShadow = true;
    floor.renderOrder = -2;
    floor.name = 'studio-floor';
    root.add(floor);

    // --- ظل تلامس شعاعي ناعم يتنفس مع الطفو ---
    var contactTex = makeRadialTexture(256, [
      [0.00, 'rgba(255,255,255,1.00)'],
      [0.22, 'rgba(255,255,255,0.72)'],
      [0.50, 'rgba(255,255,255,0.26)'],
      [0.78, 'rgba(255,255,255,0.05)'],
      [1.00, 'rgba(255,255,255,0.00)']
    ]);
    var contactMat = new THREE.MeshBasicMaterial({
      map: contactTex, color: 0x000000, transparent: true, opacity: 0.7,
      depthWrite: false, toneMapped: false, fog: false
    });
    var contact = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), contactMat);
    contact.rotation.x = -Math.PI / 2;
    contact.position.set(center.x, floorY + 0.003, center.z);
    contact.scale.set(CS_X, CS_Z, 1);
    contact.renderOrder = -1;
    contact.name = 'studio-contact-shadow';
    root.add(contact);

    // --- هالة ضوئية خلفية (تواجه الكاميرا دائماً) ---
    var haloTex = makeRadialTexture(512, [
      [0.00, 'rgba(255,255,255,1.00)'],
      [0.18, 'rgba(255,255,255,0.55)'],
      [0.45, 'rgba(255,255,255,0.16)'],
      [0.75, 'rgba(255,255,255,0.04)'],
      [1.00, 'rgba(255,255,255,0.00)']
    ]);

    function makeHalo(name, z) {
      var mat = new THREE.MeshBasicMaterial({
        map: haloTex, transparent: true, depthWrite: false, depthTest: false,
        toneMapped: false, fog: false, color: 0xffffff, opacity: 0.3
      });
      var mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
      mesh.position.set(center.x, center.y + 0.15, center.z + z);
      mesh.renderOrder = -10;
      mesh.name = name;
      root.add(mesh);
      return mesh;
    }
    var halo  = makeHalo('studio-halo',  -6.5);
    var halo2 = makeHalo('studio-halo-core', -5.8);

    // --- جزيئات حيوية دقيقة ---
    var P = Math.max(0, particleN | 0);
    var pPos = new Float32Array(P * 3);
    var pCol = new Float32Array(P * 3);
    var pSeed = new Float32Array(P * 3); // [سرعة، طور، تذبذب]
    var SPREAD_X = 7.5, Y_MIN = floorY + 0.2, Y_MAX = center.y + 5.0;

    for (var i = 0; i < P; i++) {
      pPos[i * 3]     = center.x + (Math.random() * 2 - 1) * SPREAD_X;
      pPos[i * 3 + 1] = Y_MIN + Math.random() * (Y_MAX - Y_MIN);
      pPos[i * 3 + 2] = center.z - 0.5 - Math.random() * 9;   // في العمق خلف الكتاب وحوله
      pSeed[i * 3]     = 0.03 + Math.random() * 0.07;
      pSeed[i * 3 + 1] = Math.random() * Math.PI * 2;
      pSeed[i * 3 + 2] = 0.2 + Math.random() * 0.5;
    }
    var pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));

    var dotTex = makeRadialTexture(64, [
      [0.0, 'rgba(255,255,255,1)'],
      [0.35, 'rgba(255,255,255,0.55)'],
      [1.0, 'rgba(255,255,255,0)']
    ]);
    var pMat = new THREE.PointsMaterial({
      map: dotTex, size: 0.05, sizeAttenuation: true, vertexColors: true,
      transparent: true, opacity: 0.5, depthWrite: false
    });
    var points = new THREE.Points(pGeo, pMat);
    points.frustumCulled = false;
    points.name = 'studio-particles';
    root.add(points);

    /* ======================================================================
     * 5) تطبيق المظهر
     * ==================================================================== */
    var fog = new THREE.FogExp2(0x000000, 0.04);
    var bgColor = new THREE.Color(0x000000);
    var themeName = null;
    var cfg = null;

    function applyTheme(name) {
      themeName = normalizeTheme(name);
      cfg = THEMES[themeName];

      // الخلفية والضباب (نفس اللون ليذوب العمق في الخلفية)
      bgColor.setHex(cfg.bg);
      fog.color.setHex(cfg.bg);
      fog.density = cfg.fogDensity;
      scene.fog = fog;
      if (setBackground) scene.background = bgColor;

      renderer.toneMappingExposure = cfg.exposure;

      // الأضواء
      key.color.setHex(cfg.key.color);   key.intensity = cfg.key.intensity;
      hemi.color.setHex(cfg.hemi.sky);
      hemi.groundColor.setHex(cfg.hemi.ground);
      hemi.intensity = cfg.hemi.intensity;
      rim.color.setHex(cfg.rim.color);   rim.intensity = cfg.rim.intensity;
      kick.color.setHex(cfg.kick.color); kick.intensity = cfg.kick.intensity;

      // الأرضية والظل
      floorMat.opacity = cfg.shadowOpacity;
      contactMat.color.setHex(cfg.contact.color);

      // الهالة
      [[halo, cfg.halo], [halo2, cfg.halo2]].forEach(function (p) {
        var m = p[0].material, c = p[1];
        m.color.setHex(c.color);
        m.blending = c.additive ? THREE.AdditiveBlending : THREE.NormalBlending;
        m.needsUpdate = true;
        p[0].userData.baseOpacity = c.opacity;
        p[0].userData.baseScale = c.scale;
      });

      // الجزيئات
      var pal = cfg.particles.palette.map(function (h) { return new THREE.Color(h); });
      for (var i = 0; i < P; i++) {
        var c = pal[i % pal.length];
        var k = 0.6 + ((i * 37) % 10) / 25; // تباين خفيف في السطوع
        pCol[i * 3]     = c.r * k;
        pCol[i * 3 + 1] = c.g * k;
        pCol[i * 3 + 2] = c.b * k;
      }
      pGeo.attributes.color.needsUpdate = true;
      pMat.size = cfg.particles.size;
      pMat.opacity = cfg.particles.opacity;
      pMat.blending = cfg.particles.additive ? THREE.AdditiveBlending : THREE.NormalBlending;
      pMat.needsUpdate = true;

      // خريطة البيئة (تُعاد توليدها لمرة واحدة عند كل تبديل)
      rebuildEnvironment(cfg);
    }

    /* ---- مراقبة data-theme ---- */
    var observer = null;
    if (observeTheme && typeof MutationObserver !== 'undefined') {
      observer = new MutationObserver(function () {
        var t = currentDocTheme();
        if (t !== themeName) applyTheme(t);
      });
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    }

    /* ---- تفعيل الظلال على الكتاب (اختياري، لا يمس الهندسة) ---- */
    function enableBookShadows(obj) {
      if (!obj) return;
      obj.traverse(function (o) {
        if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
      });
    }
    if (options.bookRoot) enableBookShadows(options.bookRoot);

    // البدء
    applyTheme(options.theme ? options.theme : currentDocTheme());

    /* ======================================================================
     * 6) الحلقة والتنظيف
     * ==================================================================== */
    var smoothF = 0;
    var disposed = false;
    var tmpQuat = new THREE.Quaternion();

    function update(dt, elapsed, bookFloatY) {
      if (disposed) return;
      dt = clamp(dt || 0.016, 0, 0.1);
      elapsed = elapsed || 0;

      // ---- ظل التلامس: يكبر ويخفّ كلما ارتفع الكتاب ----
      var f = clamp((bookFloatY || 0) / Math.max(floatRange, 1e-4), -1.5, 1.5);
      smoothF += (f - smoothF) * Math.min(1, dt * 7);

      var s = 1 + 0.32 * smoothF;
      contact.scale.set(CS_X * s, CS_Z * s, 1);
      contactMat.opacity = clamp(cfg.contact.opacity * (1 - 0.38 * smoothF), 0, 1);

      // ---- الهالة: تواجه الكاميرا + نبض بطيء ----
      var pulse = 1 + Math.sin(elapsed * 0.45) * 0.035;
      if (camera) {
        camera.getWorldQuaternion(tmpQuat);
        halo.quaternion.copy(tmpQuat);
        halo2.quaternion.copy(tmpQuat);
      }
      halo.scale.setScalar(halo.userData.baseScale * pulse);
      halo2.scale.setScalar(halo2.userData.baseScale * (2 - pulse));
      halo.material.opacity  = halo.userData.baseOpacity  * (0.94 + Math.sin(elapsed * 0.45) * 0.06);
      halo2.material.opacity = halo2.userData.baseOpacity * (0.94 + Math.cos(elapsed * 0.6) * 0.06);

      // ---- الجزيئات: طفو بطيء جداً مع التفاف ----
      for (var i = 0; i < P; i++) {
        var i3 = i * 3;
        pPos[i3 + 1] += pSeed[i3] * dt;
        pPos[i3]     += Math.sin(elapsed * 0.25 + pSeed[i3 + 1]) * pSeed[i3 + 2] * 0.06 * dt * 8;
        if (pPos[i3 + 1] > Y_MAX) {
          pPos[i3 + 1] = Y_MIN;
          pPos[i3] = center.x + (Math.random() * 2 - 1) * SPREAD_X;
        }
      }
      pGeo.attributes.position.needsUpdate = true;
    }

    function setTheme(theme) {
      if (disposed) return;
      var t = normalizeTheme(theme);
      if (t !== themeName) applyTheme(t);
    }

    function dispose() {
      if (disposed) return;
      disposed = true;

      if (observer) { observer.disconnect(); observer = null; }

      scene.remove(root);
      root.traverse(disposeObject);

      envScene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); });
      Object.keys(envMats).forEach(function (k) { envMats[k].dispose(); });
      if (envRT) { envRT.dispose(); envRT = null; }
      pmrem.dispose();

      contactTex.dispose();
      haloTex.dispose();
      dotTex.dispose();

      // استعادة حالة المشهد والـ Renderer
      scene.environment = saved.environment;
      scene.background = saved.background;
      scene.fog = saved.fog;
      renderer.toneMapping = saved.toneMapping;
      renderer.toneMappingExposure = saved.exposure;
      renderer.outputEncoding = saved.outputEncoding;
      renderer.shadowMap.enabled = saved.shadowEnabled;
      renderer.shadowMap.type = saved.shadowType;
    }

    return {
      update: update,
      setTheme: setTheme,
      dispose: dispose,
      // إضافات اختيارية
      enableBookShadows: enableBookShadows,
      get theme() { return themeName; },
      lights: { key: key, hemi: hemi, rim: rim, kick: kick }
    };
  }

  global.BookStudioEnv = { attach: attach, version: '1.0.0' };
})(window);
