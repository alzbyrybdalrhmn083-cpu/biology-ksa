/**
 * محرك الكتاب ثلاثي الأبعاد العائم للواجهة الرئيسية — biology-ksa
 * يعتمد على Three.js (r128) ويعرض أغلفة الكتب الحقيقية بإضاءة استوديو هادئة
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
  const FONT = '"IBM Plex Sans Arabic","Cairo",system-ui,sans-serif';

  /* -------------------------------------------------------------------
   * 1) خامات إجرائية عالية الدقة (حواف الورق + غلاف بديل راقٍ للكتب القادمة)
   * ----------------------------------------------------------------- */
  function makePageEdgeTexture(vertical) {
    const cv = document.createElement('canvas');
    cv.width = vertical ? 128 : 512;
    cv.height = vertical ? 512 : 128;
    const x = cv.getContext('2d');

    const base = vertical
      ? x.createLinearGradient(0, 0, cv.width, 0)
      : x.createLinearGradient(0, 0, 0, cv.height);
    base.addColorStop(0, '#dcd5c3');
    base.addColorStop(0.14, '#f5f2e8');
    base.addColorStop(0.86, '#f2eee2');
    base.addColorStop(1, '#d5cebc');
    x.fillStyle = base;
    x.fillRect(0, 0, cv.width, cv.height);

    // خطوط طبقات الأوراق الدقيقة
    const span = vertical ? cv.width : cv.height;
    for (let i = 4; i < span - 4; i += 4) {
      x.fillStyle = i % 8 === 0 ? 'rgba(90, 78, 58, 0.14)' : 'rgba(90, 78, 58, 0.06)';
      if (vertical) x.fillRect(i, 0, 1.2, cv.height);
      else x.fillRect(0, i, cv.width, 1.2);
    }

    const tex = new THREE.CanvasTexture(cv);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function makeFallbackCover(book) {
    const cv = document.createElement('canvas');
    cv.width = 720;
    cv.height = 940;
    const x = cv.getContext('2d');
    const accent = book.spineColor || '#0F6E65';
    const warm = book.accentColor || '#B87425';

    // خلفية بيضاء مطفأة مشابهة لأغلفة الوزارة
    x.fillStyle = '#fbfaf6';
    x.fillRect(0, 0, 720, 940);

    // موجة علوية متناسقة مع غلاف أحياء ١
    x.fillStyle = accent;
    x.beginPath();
    x.moveTo(0, 155);
    x.quadraticCurveTo(360, 88, 720, 215);
    x.lineTo(720, 260);
    x.quadraticCurveTo(360, 145, 0, 205);
    x.closePath();
    x.fill();

    // إطار داخلي خفيف
    x.strokeStyle = 'rgba(20, 32, 29, 0.08)';
    x.lineWidth = 3;
    x.strokeRect(24, 24, 672, 892);

    // نص المقرر
    x.direction = 'rtl';
    x.textAlign = 'center';
    x.fillStyle = '#4B5D58';
    x.font = '600 24px ' + FONT;
    x.fillText('التعليم الثانوي · نظام المسارات', 360, 92);

    x.fillStyle = '#14201D';
    x.font = '700 76px ' + FONT;
    x.fillText(book.title || 'الأحياء', 360, 345);

    x.fillStyle = '#4B5D58';
    x.font = '500 28px ' + FONT;
    x.fillText(book.subtitle || 'النسخة التفاعلية ثلاثية الأبعاد', 360, 415);

    // ميدالية دائرية وسط الغلاف
    const grad = x.createRadialGradient(360, 610, 20, 360, 610, 140);
    grad.addColorStop(0, warm);
    grad.addColorStop(1, accent);
    x.globalAlpha = 0.16;
    x.fillStyle = grad;
    x.beginPath();
    x.arc(360, 610, 138, 0, PI * 2);
    x.fill();
    x.globalAlpha = 1;

    x.strokeStyle = accent;
    x.lineWidth = 3;
    x.beginPath();
    x.arc(360, 610, 138, 0, PI * 2);
    x.stroke();

    // رمز كتابي نظيف داخل الدائرة
    x.fillStyle = accent;
    x.font = '700 42px ' + FONT;
    x.fillText(book.code || 'BIO', 360, 624);

    x.fillStyle = '#7A8B86';
    x.font = '600 22px ' + FONT;
    x.fillText(book.available ? 'الطبعة التفاعلية' : 'قيد الإعداد — قريباً', 360, 865);

    const tex = new THREE.CanvasTexture(cv);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function makeShadowTexture() {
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

  /* -------------------------------------------------------------------
   * 2) دالة تركيب مسرح الكتاب العائم داخل أي عنصر
   * ----------------------------------------------------------------- */
  function mount(container, initialBook) {
    if (!container) return null;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;

    const dom = renderer.domElement;
    dom.style.cssText = 'width:100%;height:100%;display:block;cursor:grab;touch-action:pan-y;outline:none;';
    container.innerHTML = '';
    container.appendChild(dom);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    camera.position.set(0, 0.18, 7.6);
    camera.lookAt(0, -0.05, 0);

    // إضاءة استوديو ناعمة متناغمة مع الهوية الورقية الدافئة
    const hemi = new THREE.HemisphereLight(0xfffdf8, 0xd9d4c7, 0.92);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfffaf0, 0.85);
    key.position.set(4.2, 6.2, 6.5);
    scene.add(key);

    const fill = new THREE.DirectionalLight(0xdff4f0, 0.42);
    fill.position.set(-5.5, 2.5, 4.0);
    scene.add(fill);

    const rim = new THREE.DirectionalLight(0xf6e6cc, 0.35);
    rim.position.set(0, 3.5, -6.5);
    scene.add(rim);

    // أبعاد مطابقة لنسبة غلاف كتاب الوزارة (637 × 822 ≈ 0.775)
    const W = 2.18;
    const H = 2.82;
    const T = 0.34;
    const BT = 0.032; // سماكة لوح الغلاف المقوّى

    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    const bookGroup = new THREE.Group();
    stageGroup.add(bookGroup);

    // خامات قابلة للتحديث عند تبديل الكتاب
    const frontMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.48,
      metalness: 0.03
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xf4f2ec,
      roughness: 0.6,
      metalness: 0.02
    });
    const spineMat = new THREE.MeshStandardMaterial({
      color: 0x0f6e65,
      roughness: 0.52,
      metalness: 0.05
    });
    const backMat = new THREE.MeshStandardMaterial({
      color: 0xf4f2ec,
      roughness: 0.58,
      metalness: 0.02
    });

    // 1) الغلاف الأمامي (+Z يحمل صورة الغلاف الحقيقية)
    const frontBoard = new THREE.Mesh(
      new THREE.BoxGeometry(W, H, BT),
      [spineMat, trimMat, trimMat, trimMat, frontMat, trimMat]
    );
    frontBoard.position.set(0, 0, (T - BT) / 2);
    bookGroup.add(frontBoard);

    // 2) الغلاف الخلفي
    const backBoard = new THREE.Mesh(
      new THREE.BoxGeometry(W, H, BT),
      [spineMat, trimMat, trimMat, trimMat, trimMat, backMat]
    );
    backBoard.position.set(0, 0, -(T - BT) / 2);
    bookGroup.add(backBoard);

    // 3) الكعب المنحني على اليمين (+X للكتاب العربي)
    const spineGeo = new THREE.CylinderGeometry(T / 2, T / 2, H, 24, 1, false, 0, PI);
    const spineMesh = new THREE.Mesh(spineGeo, spineMat);
    spineMesh.scale.set(0.42, 1, 1);
    spineMesh.position.set(W / 2 - 0.01, 0, 0);
    bookGroup.add(spineMesh);

    // حزّ طي الغلاف الدقيق بجانب الكعب لإحساس التجليد الحقيقي
    const creaseMat = new THREE.MeshBasicMaterial({ color: 0x0b1f1c, transparent: true, opacity: 0.14 });
    const crease = new THREE.Mesh(new THREE.PlaneGeometry(0.018, H - 0.02), creaseMat);
    crease.position.set(W / 2 - 0.11, 0, T / 2 + 0.002);
    bookGroup.add(crease);

    // 4) حزمة الصفحات الورقية الداخلية (تظهر من اليسار والأعلى والأسفل)
    const edgeV = makePageEdgeTexture(true);
    const edgeH = makePageEdgeTexture(false);
    edgeV.anisotropy = maxAniso;
    edgeH.anisotropy = maxAniso;

    const pagesEdgeVMat = new THREE.MeshStandardMaterial({ map: edgeV, roughness: 0.88, metalness: 0 });
    const pagesEdgeHMat = new THREE.MeshStandardMaterial({ map: edgeH, roughness: 0.88, metalness: 0 });
    const pagesSolidMat = new THREE.MeshStandardMaterial({ color: 0xf4f0e4, roughness: 0.9 });

    const pageBlock = new THREE.Mesh(
      new THREE.BoxGeometry(W - 0.075, H - 0.085, T - BT * 2),
      [pagesSolidMat, pagesEdgeVMat, pagesEdgeHMat, pagesEdgeHMat, pagesSolidMat, pagesSolidMat]
    );
    pageBlock.position.set(-0.022, 0, 0);
    bookGroup.add(pageBlock);

    // 5) ظل عائم ناعم أسفل الكتاب يتنفس مع ارتفاعه
    const shadowTex = makeShadowTexture();
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.9, 1.35),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.9, depthWrite: false })
    );
    shadowPlane.rotation.x = -PI / 2;
    shadowPlane.position.set(0, -1.78, 0);
    scene.add(shadowPlane);

    // تحميل الأغلفة مع ذاكرة تخزين مؤقت لمنع إعادة التحميل
    const loader = new THREE.TextureLoader();
    const texCache = new Map();
    let currentReqId = 0;

    function applyCoverTexture(tex) {
      tex.encoding = THREE.sRGBEncoding;
      tex.anisotropy = maxAniso;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.generateMipmaps = true;
      frontMat.map = tex;
      frontMat.needsUpdate = true;
    }

    function setBook(book, animateSpin) {
      if (!book) return;
      const reqId = ++currentReqId;

      const spCol = new THREE.Color(book.spineColor || '#0F6E65');
      spineMat.color.copy(spCol);
      backMat.color.set(book.backColor || '#f2efe7');

      // اعرض الغلاف البديل فوراً، ثم استبدله بالصورة الحقيقية عند اكتمال التحميل
      const fbKey = 'fb:' + book.id;
      let fbTex = texCache.get(fbKey);
      if (!fbTex) {
        fbTex = makeFallbackCover(book);
        texCache.set(fbKey, fbTex);
      }
      applyCoverTexture(fbTex);

      if (book.coverUrl) {
        if (texCache.has(book.coverUrl)) {
          applyCoverTexture(texCache.get(book.coverUrl));
        } else {
          loader.load(
            book.coverUrl,
            tex => {
              texCache.set(book.coverUrl, tex);
              if (reqId === currentReqId) applyCoverTexture(tex);
            },
            undefined,
            () => { /* تبقى الصورة البديلة الراقية في حال لم تُضف الصورة بعد */ }
          );
        }
      }

      if (animateSpin) {
        anim.spinImpulse += PI * 2;
      }
    }

    // حالة الحركة والتفاعل (زاوية عرض أنيقة تبرز الغلاف وحافة الصفحات اليسرى)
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
      // عودة ناعمة لزاوية العرض المثالية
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

    function frame() {
      if (paused || destroyed) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min(clock.getDelta(), 0.05);
      elapsed += dt;

      const damp = 1 - Math.exp(-dt * 6.5);

      // امتصاص نبضة الدوران عند تبديل الكتاب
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

      // طفو هادئ وواقعي
      const floatY = Math.sin(elapsed * 1.35) * 0.095;
      bookGroup.position.y = floatY;
      bookGroup.rotation.y = anim.ry;
      bookGroup.rotation.x = anim.rx;
      bookGroup.rotation.z = Math.sin(elapsed * 0.85) * 0.018;

      // تزامن الظل مع ارتفاع الكتاب
      const shScale = 1 - floatY * 0.45;
      shadowPlane.scale.set(shScale, shScale, 1);
      shadowPlane.material.opacity = 0.88 - floatY * 0.9;

      camera.position.z = anim.zoomZ;
      renderer.render(scene, camera);
    }

    setBook(initialBook || { id: 'bio1', title: 'الأحياء ١', coverUrl: 'assets/covers/bio1.png', spineColor: '#0F6E65' }, false);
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
        destroyed = true;
        cancelAnimationFrame(raf);
        if (ro) ro.disconnect();
        window.removeEventListener('resize', resize);
        dom.removeEventListener('pointerdown', onPointerDown);
        dom.removeEventListener('pointermove', onPointerMove);
        dom.removeEventListener('pointerup', onPointerUp);
        dom.removeEventListener('pointercancel', onPointerUp);
        dom.removeEventListener('pointerleave', onPointerLeave);
        texCache.forEach(t => t.dispose());
        edgeV.dispose();
        edgeH.dispose();
        shadowTex.dispose();
        renderer.dispose();
        if (dom.parentNode) dom.parentNode.removeChild(dom);
      }
    };
  }

  window.HeroBook3D = { mount };
})();