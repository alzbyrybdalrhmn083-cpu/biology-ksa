/**
 * محرك الكتاب ثلاثي الأبعاد العائم — منصة biology-ksa
 * يدمج هندسة الكتاب المقوّى وخاماته (book-materials.js)
 * مع بيئة الإضاءة السينمائية (studio-env.js) مع معايرة شدة الإضاءة لـ r128
 * يصدّر: window.HeroBook3D.mount(containerEl, initialBook)
 */
(() => {
  'use strict';

  const THREE = window.THREE;
  if (!THREE) {
    console.error('[hero-book3d] Three.js غير محمّلة');
    return;
  }

  const PI = Math.PI;

  function makeFallbackShadowTexture() {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 256;
    const x = cv.getContext('2d');
    const g = x.createRadialGradient(128, 128, 12, 128, 128, 122);
    g.addColorStop(0, 'rgba(18, 30, 26, 0.28)');
    g.addColorStop(0.5, 'rgba(18, 30, 26, 0.11)');
    g.addColorStop(1, 'rgba(18, 30, 26, 0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(cv);
  }

  /* ضبط خامات الكتاب لمنع اللمعان الأبيض الزائد فوق الغلاف */
  function refineBookMaterials(group) {
    if (!group) return;
    group.traverse(obj => {
      if (!obj.isMesh || !obj.material) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach(m => {
        if ('envMapIntensity' in m) m.envMapIntensity = 0.12;
        if ('clearcoat' in m) m.clearcoat = 0.03;
        if ('clearcoatRoughness' in m) m.clearcoatRoughness = 0.55;
        if ('roughness' in m && m.roughness < 0.65) m.roughness = 0.72;
        m.needsUpdate = true;
      });
    });
  }

  /* معايرة شدة إضاءة الاستوديو لتناسب Three.js r128 دون حرق ألوان الغلاف */
  function calibrateStudioLighting(scene, renderer, theme) {
    const isLight = theme === 'light';
    const scale = isLight ? 0.32 : 0.45;
    scene.traverse(obj => {
      if (!obj.isLight) return;
      if (obj.userData.__calTheme === theme) return;
      obj.intensity = Math.min(obj.intensity * scale, isLight ? 0.72 : 0.95);
      obj.userData.__calTheme = theme;
    });
    scene.fog = null;
    renderer.toneMappingExposure = isLight ? 0.85 : 0.95;
  }

  function mount(container, initialBook) {
    if (!container) return null;

    const BM = window.BookMaterials;
    if (!BM || typeof BM.buildHardcoverBook !== 'function') {
      console.error('[hero-book3d] BookMaterials غير محمّلة — حمّل js/book3d/book-materials.js قبل هذا الملف');
      return null;
    }

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    /* سقف دقة البكسل: ١٫٥ للجوال و٢ كحد أقصى */
    const coarsePtr = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    const dprCap = () => Math.min(window.devicePixelRatio || 1, (coarsePtr || window.innerWidth < 900) ? 1.5 : 2);
    renderer.setPixelRatio(dprCap());
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.88;

    const dom = renderer.domElement;
    dom.style.cssText = 'width:100%;height:100%;display:block;cursor:grab;touch-action:pan-y;outline:none;';
    container.innerHTML = '';
    container.appendChild(dom);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    camera.position.set(0, 0.18, 7.6);
    camera.lookAt(0, -0.05, 0);

    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    const bookGroup = new THREE.Group();
    stageGroup.add(bookGroup);

    const EnvAPI = window.BookStudioEnv;
    const studioEnv = EnvAPI && typeof EnvAPI.attach === 'function'
      ? EnvAPI.attach(scene, renderer, camera, {
          bookSize: { width: 2.15, height: 2.95, depth: 0.42 },
          bookCenter: { x: 0, y: 0, z: 0 },
          floorY: -1.82,
          floatRange: 0.11,
          setBackground: false,
          bookRoot: bookGroup
        })
      : null;

    const currentTheme = () => document.documentElement.dataset.theme || 'dark';
    if (studioEnv) {
      calibrateStudioLighting(scene, renderer, currentTheme());
    }

    let fallbackShadow = null;
    let fallbackShadowTex = null;
    if (!studioEnv) {
      scene.add(new THREE.HemisphereLight(0xfffdf8, 0xd9d4c7, 0.72));
      const key = new THREE.DirectionalLight(0xfffaf0, 0.75);
      key.position.set(4.2, 6.2, 6.5);
      scene.add(key);
      const fill = new THREE.DirectionalLight(0xdff4f0, 0.32);
      fill.position.set(-5.5, 2.5, 4.0);
      scene.add(fill);

      fallbackShadowTex = makeFallbackShadowTexture();
      fallbackShadow = new THREE.Mesh(
        new THREE.PlaneGeometry(2.9, 1.35),
        new THREE.MeshBasicMaterial({ map: fallbackShadowTex, transparent: true, opacity: 0.9, depthWrite: false })
      );
      fallbackShadow.rotation.x = -PI / 2;
      fallbackShadow.position.set(0, -1.78, 0);
      scene.add(fallbackShadow);
    }

    BM.retainShared();
    const loader = new THREE.TextureLoader();
    const coverCache = new Map();
    const buildOpts = { cache: coverCache, anisotropy: maxAniso };

    let book = null;

    function setBook(cfg, animateSpin) {
      if (!cfg) return;

      const next = BM.buildHardcoverBook(cfg, loader, buildOpts);
      refineBookMaterials(next);
      const prev = book;
      book = next;
      bookGroup.add(next);

      if (studioEnv && typeof studioEnv.enableBookShadows === 'function') {
        studioEnv.enableBookShadows(next);
      }

      if (prev) {
        bookGroup.remove(prev);
        if (prev.userData && prev.userData.dispose) prev.userData.dispose();
      }

      if (animateSpin) {
        anim.spinImpulse += PI * 2;
      }
    }

    const BASE_RY = 0.28;
    const BASE_RX = -0.05;
    const anim = {
      ry: BASE_RY,
      rx: BASE_RX,
      targetRy: BASE_RY,
      targetRx: BASE_RX,
      hoverRy: 0,
      hoverRx: 0,
      spinImpulse: 0,
      dragging: false,
      lastX: 0,
      lastY: 0,
      zoomZ: 7.6,
      targetZoomZ: 7.6
    };

    const onPointerDown = e => {
      anim.dragging = true;
      anim.lastX = e.clientX;
      anim.lastY = e.clientY;
      dom.style.cursor = 'grabbing';
      try { dom.setPointerCapture(e.pointerId); } catch (_) {}
    };
    const onPointerMove = e => {
      const rect = dom.getBoundingClientRect();
      if (anim.dragging) {
        const dx = e.clientX - anim.lastX;
        const dy = e.clientY - anim.lastY;
        anim.lastX = e.clientX;
        anim.lastY = e.clientY;
        anim.targetRy += dx * 0.009;
        anim.targetRx = Math.max(-0.55, Math.min(0.55, anim.targetRx + dy * 0.007));
      } else if (rect.width > 0 && rect.height > 0) {
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        anim.hoverRy = nx * 0.22;
        anim.hoverRx = ny * 0.12;
      }
    };
    const onPointerUp = e => {
      if (!anim.dragging) return;
      anim.dragging = false;
      dom.style.cursor = 'grab';
      try { dom.releasePointerCapture(e.pointerId); } catch (_) {}
      anim.targetRy = BASE_RY;
      anim.targetRx = BASE_RX;
    };
    const onPointerLeave = () => {
      if (!anim.dragging) {
        anim.hoverRy = 0;
        anim.hoverRx = 0;
      }
    };

    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('pointercancel', onPointerUp);
    dom.addEventListener('pointerleave', onPointerLeave);

    function resize() {
      const w = Math.max(container.clientWidth, 10);
      const h = Math.max(container.clientHeight, 10);
      renderer.setPixelRatio(dprCap());
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    resize();
    const ro = window.ResizeObserver ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(container);
    window.addEventListener('resize', resize);

    let raf = 0;
    let paused = false;
    let destroyed = false;
    const clock = new THREE.Clock();
    let elapsed = 0;

    /* إيقاف التحديث عند إخفاء التبويب واستئنافه عند العودة (دون المساس بإيقاف البوابة) */
    let tabHidden = document.hidden;
    const onVisibility = () => {
      tabHidden = document.hidden;
      if (tabHidden) { cancelAnimationFrame(raf); raf = 0; }
      else if (!paused && !destroyed && !raf) { clock.getDelta(); raf = requestAnimationFrame(frame); }
    };
    document.addEventListener('visibilitychange', onVisibility);

    function frame() {
      if (paused || destroyed) return;
      if (tabHidden) { raf = 0; return; }
      raf = requestAnimationFrame(frame);
      const dt = Math.min(clock.getDelta(), 0.05);
      elapsed += dt;

      const damp = 1 - Math.exp(-dt * 6.5);

      if (Math.abs(anim.spinImpulse) > 0.001) {
        const step = anim.spinImpulse * (1 - Math.exp(-dt * 5.2));
        anim.ry += step;
        anim.spinImpulse -= step;
      }

      const goalRy = anim.targetRy + (anim.dragging ? 0 : anim.hoverRy + Math.sin(elapsed * 0.7) * 0.05);
      const goalRx = anim.targetRx + (anim.dragging ? 0 : anim.hoverRx);

      anim.ry += (goalRy - anim.ry) * damp;
      anim.rx += (goalRx - anim.rx) * damp;
      anim.zoomZ += (anim.targetZoomZ - anim.zoomZ) * damp;

      const floatY = Math.sin(elapsed * 1.35) * 0.095;
      bookGroup.position.y = floatY;
      bookGroup.rotation.y = anim.ry;
      bookGroup.rotation.x = anim.rx;
      bookGroup.rotation.z = Math.sin(elapsed * 0.85) * 0.018;

      if (book && book.userData.update) book.userData.update(elapsed);

      if (studioEnv) {
        studioEnv.update(dt, elapsed, floatY);
        calibrateStudioLighting(scene, renderer, currentTheme());
      } else if (fallbackShadow) {
        const shScale = 1 - floatY * 0.45;
        fallbackShadow.scale.set(shScale, shScale, 1);
        fallbackShadow.material.opacity = 0.88 - floatY * 0.9;
      }

      camera.position.z = anim.zoomZ;
      renderer.render(scene, camera);
    }

    setBook(initialBook || { id: 'bio1', title: 'أحياء ١', coverUrl: 'assets/covers/bio1.png', spineColor: '#0F6E65' }, false);
    frame();

    return {
      setBook,
      playEnterAnimation() {
        anim.targetZoomZ = 5.6;
        anim.targetRy = 0.02;
      },
      resetCamera() {
        anim.targetZoomZ = 7.6;
        anim.targetRy = BASE_RY;
        anim.targetRx = BASE_RX;
      },
      pause() {
        paused = true;
        cancelAnimationFrame(raf);
      },
      resume() {
        if (destroyed || !paused) return;
        paused = false;
        clock.getDelta();
        resize();
        frame();
      },
      destroy() {
        if (destroyed) return;
        destroyed = true;
        cancelAnimationFrame(raf);
        document.removeEventListener('visibilitychange', onVisibility);
        if (ro) ro.disconnect();
        window.removeEventListener('resize', resize);
        dom.removeEventListener('pointerdown', onPointerDown);
        dom.removeEventListener('pointermove', onPointerMove);
        dom.removeEventListener('pointerup', onPointerUp);
        dom.removeEventListener('pointercancel', onPointerUp);
        dom.removeEventListener('pointerleave', onPointerLeave);

        if (book) {
          bookGroup.remove(book);
          if (book.userData && book.userData.dispose) book.userData.dispose();
          book = null;
        }
        coverCache.forEach(t => t.dispose());
        coverCache.clear();
        BM.releaseShared();

        if (studioEnv) studioEnv.dispose();
        if (fallbackShadow) {
          fallbackShadow.geometry.dispose();
          fallbackShadow.material.dispose();
        }
        if (fallbackShadowTex) fallbackShadowTex.dispose();

        renderer.dispose();
        if (dom.parentNode) dom.parentNode.removeChild(dom);
      }
    };
  }

  window.HeroBook3D = { mount };
})();