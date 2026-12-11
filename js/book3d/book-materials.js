/**
 * خامات ومجسّم الكتاب الفاخر (Hardcover) — biology-ksa
 * Three.js r128 فقط (encoding وليس colorSpace) — بدون صور خارجية للخامات.
 *
 * يصدّر: window.BookMaterials = {
 *   buildHardcoverBook(bookConfig, textureLoader, options) -> THREE.Group,
 *   makeFallbackCover(book, anisotropy),
 *   retainShared(), releaseShared(), disposeShared(),
 *   tuning
 * }
 *
 * خيارات options (كلها اختيارية):
 *   cache       : Map مشتركة لخامات الأغلفة المحمّلة (لا تُتلف عند dispose للكتاب، والمالك يتلفها)
 *                 وإن لم تُمرَّر فالكتاب يملك خامة غلافه ويتلفها في dispose
 *   anisotropy  : renderer.capabilities.getMaxAnisotropy()
 *   dimensions  : { W, H, T, BT } لتجاوز الأبعاد الافتراضية
 *
 * حقول bookConfig المستخدمة:
 *   id, title, subtitle, code, available, coverUrl,
 *   spineColor, accentColor, backColor, ribbonColor, foilColor, coverFinish ('paper' | 'linen')
 *
 * الـ Group المُعاد يحمل userData: { dims, update(t), setCover(tex), dispose(), materials }
 *
 * ملاحظة r128: كل الخرائط في الخامة الواحدة تشترك في uv-transform خريطة واحدة (map أولاً)،
 * لذلك خرائط الحبيبات (bump/roughness) مرسومة بحجم الغلاف نفسه بلا تكرار (repeat).
 */
(() => {
  'use strict';

  const THREE = window.THREE;
  if (!THREE) {
    console.error('[book-materials] Three.js غير محمّلة');
    return;
  }

  const PI = Math.PI;
  const FONT = '"IBM Plex Sans Arabic","Cairo",system-ui,sans-serif';

  const OVERHANG = 0.04;              // بروز الغلاف عن بلوك الورق (4%)
  const SPINE_BULGE = 0.42;           // تفلطح نصف أسطوانة الكعب على محور X
  const HINGE_OFFSET = 0.12;          // بعد خط الحفر المفصلي عن حافة الكعب
  const DEFAULT_DIMS = { W: 2.18, H: 2.82, T: 0.34, BT: 0.032 };

  // قيم قابلة للضبط من الخارج قبل البناء (BookMaterials.tuning.bumpCover = ...)
  const TUNING = {
    bumpEdge: 1.2,
    bumpCover: 0.02,                  // ملمس خفيف للغلاف الخلفي فقط (0.7 كانت تسبب تحبيباً نقطياً)
    bumpSpine: 0.03,                  // كانت 0.9 وتسبب تحبيباً نقطياً على الكعب
    clearcoat: 0.18,
    paperRoughness: 0.85,
    concavity: 0.028                  // عمق تقعّر الحافة المفتوحة للورق
  };

  /* -------------------------------------------------------------------
   * أدوات صغيرة
   * ----------------------------------------------------------------- */
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  const c255 = v => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v));

  function shade(hex, k) {
    const c = new THREE.Color(hex);
    const f = v => c255(v * 255 * k);
    return 'rgb(' + f(c.r) + ',' + f(c.g) + ',' + f(c.b) + ')';
  }

  function linearColor(hex) {
    return new THREE.Color(hex).convertSRGBToLinear();
  }

  function addNoise(ctx, w, h, amp, rand) {
    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = (rand() - 0.5) * 2 * amp;
      d[i] = c255(d[i] + n);
      d[i + 1] = c255(d[i + 1] + n);
      d[i + 2] = c255(d[i + 2] + n);
    }
    ctx.putImageData(img, 0, 0);
  }

  function colorTexture(canvas, aniso) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = aniso || 4;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    return tex;
  }

  function dataTexture(canvas, aniso) {
    const tex = new THREE.CanvasTexture(canvas);   // خطي (غير sRGB) لخرائط bump/roughness
    tex.anisotropy = aniso || 4;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    return tex;
  }

  /* -------------------------------------------------------------------
   * 1) خامة حواف الأوراق (Fore-edge / Head / Tail) + Bump Map
   *    vertical=true  : الحافة الجانبية المفتوحة (طبقات الأوراق تتغير على المحور u)
   *    vertical=false : حافة الرأس والذيل (الطبقات تتغير على المحور v)
   * ----------------------------------------------------------------- */
  function makePaperEdgeSet(vertical, seed) {
    const w = vertical ? 256 : 1024;
    const h = vertical ? 1024 : 256;
    const span = vertical ? w : h;
    const len = vertical ? h : w;
    const rand = rng(seed);

    const colCv = makeCanvas(w, h);
    const bmpCv = makeCanvas(w, h);
    const c = colCv.getContext('2d');
    const b = bmpCv.getContext('2d');

    const band = (ctx, pos, size) => {
      if (vertical) ctx.fillRect(pos, 0, size, h);
      else ctx.fillRect(0, pos, w, size);
    };

    c.fillStyle = '#f1ecdd';
    c.fillRect(0, 0, w, h);
    b.fillStyle = 'rgb(140,140,140)';
    b.fillRect(0, 0, w, h);

    const LAYERS = 84;
    const step = span / LAYERS;

    for (let i = 0; i < LAYERS; i++) {
      const pos = i * step;
      const j = (rand() - 0.5) * 14;          // تفاوت ورقي بين الطبقات
      const warm = (rand() - 0.5) * 8;        // ميل دافئ/أصفر خفيف
      c.fillStyle = 'rgb(' + c255(243 + j) + ',' + c255(238 + j - warm * 0.3) + ',' + c255(222 + j - warm) + ')';
      band(c, pos, step + 0.6);

      const grouped = i % 12 === 0;           // فواصل أعمق كل مجموعة ملازم
      const gapA = grouped ? 0.46 : 0.16 + rand() * 0.2;
      c.fillStyle = 'rgba(84,70,48,' + gapA.toFixed(3) + ')';
      band(c, pos, Math.max(1, step * (grouped ? 0.26 : 0.16)));

      c.fillStyle = 'rgba(255,252,242,0.30)';
      band(c, pos + step * 0.22, Math.max(1, step * 0.12));

      const hv = c255(150 + rand() * 40);
      b.fillStyle = 'rgb(' + hv + ',' + hv + ',' + hv + ')';
      band(b, pos, step + 0.6);
      b.fillStyle = grouped ? 'rgba(0,0,0,0.95)' : 'rgba(25,25,25,0.85)';
      band(b, pos, Math.max(1, step * (grouped ? 0.26 : 0.16)));
    }

    // ألياف ورقية دقيقة بطول الحافة
    for (let i = 0; i < 260; i++) {
      const p = rand() * span;
      const s = rand() * len;
      const l = 30 + rand() * 120;
      c.fillStyle = 'rgba(110,92,64,' + (0.02 + rand() * 0.05).toFixed(3) + ')';
      if (vertical) c.fillRect(p, s, 1, l);
      else c.fillRect(s, p, l, 1);
    }

    // تظليل عند التقاء الأوراق بالأغلفة (طرفا المحور العرضي)
    const gSpan = vertical ? c.createLinearGradient(0, 0, w, 0) : c.createLinearGradient(0, 0, 0, h);
    gSpan.addColorStop(0, 'rgba(96,78,50,0.34)');
    gSpan.addColorStop(0.06, 'rgba(96,78,50,0)');
    gSpan.addColorStop(0.94, 'rgba(96,78,50,0)');
    gSpan.addColorStop(1, 'rgba(96,78,50,0.34)');
    c.fillStyle = gSpan;
    c.fillRect(0, 0, w, h);

    // اصفرار خفيف عند الأطراف الطولية
    const gLen = vertical ? c.createLinearGradient(0, 0, 0, h) : c.createLinearGradient(0, 0, w, 0);
    gLen.addColorStop(0, 'rgba(120,98,60,0.16)');
    gLen.addColorStop(0.08, 'rgba(120,98,60,0)');
    gLen.addColorStop(0.92, 'rgba(120,98,60,0)');
    gLen.addColorStop(1, 'rgba(120,98,60,0.16)');
    c.fillStyle = gLen;
    c.fillRect(0, 0, w, h);

    addNoise(c, w, h, 5, rand);
    addNoise(b, w, h, 6, rand);

    return { map: colorTexture(colCv, 4), bump: dataTexture(bmpCv, 4) };
  }

  /* -------------------------------------------------------------------
   * 2) خامة نسيج الغلاف (Linen / Matte Paper Grain) — Bump + Roughness
   *    تُرسم بحجم الغلاف كاملاً بلا تكرار (قيد r128 في uv-transform المشترك)
   * ----------------------------------------------------------------- */
  function makeGrainTexture(kind, aspect, seed) {
    const S = 1024;
    const rand = rng(seed);
    const cv = makeCanvas(S, S);
    const x = cv.getContext('2d');

    if (kind === 'linen') {
      const cx = 6;
      const cy = cx / aspect;                 // خلايا مربعة على سطح الغلاف رغم تمدد الخامة
      x.fillStyle = 'rgb(150,150,150)';
      x.fillRect(0, 0, S, S);
      const cols = Math.ceil(S / cx);
      const rows = Math.ceil(S / cy);
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          const over = (i + j) & 1;
          const tone = c255(196 + rand() * 22);
          x.fillStyle = 'rgb(' + tone + ',' + tone + ',' + tone + ')';
          if (over) x.fillRect(i * cx, j * cy + 0.5, cx, cy - 1);
          else x.fillRect(i * cx + 0.5, j * cy, cx - 1, cy);
        }
      }
      addNoise(x, S, S, 7, rand);
    } else {
      x.fillStyle = 'rgb(204,204,204)';
      x.fillRect(0, 0, S, S);
      x.lineWidth = 0.8;
      for (let i = 0; i < 7000; i++) {
        const px = rand() * S;
        const py = rand() * S;
        const a = rand() * PI;
        const l = 3 + rand() * 9;
        const light = rand() > 0.5;
        x.strokeStyle = light ? 'rgba(255,255,255,0.10)' : 'rgba(90,90,90,0.10)';
        x.beginPath();
        x.moveTo(px, py);
        x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l);
        x.stroke();
      }
      addNoise(x, S, S, 8, rand);
    }

    return dataTexture(cv, 4);
  }

  /* -------------------------------------------------------------------
   * 3) خطّ الحفر المفصلي (Hinge Groove) — شريط شفاف يوضع على الغلافين بجوار الكعب
   * ----------------------------------------------------------------- */
  function makeGrooveTexture() {
    const w = 64;
    const h = 16;
    const cv = makeCanvas(w, h);
    const x = cv.getContext('2d');

    let g = x.createLinearGradient(18, 0, 46, 0);
    g.addColorStop(0, 'rgba(8,24,20,0)');
    g.addColorStop(0.5, 'rgba(8,24,20,0.5)');
    g.addColorStop(1, 'rgba(8,24,20,0)');
    x.fillStyle = g;
    x.fillRect(18, 0, 28, h);

    g = x.createLinearGradient(4, 0, 20, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.7, 'rgba(255,255,255,0.28)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(4, 0, 16, h);

    g = x.createLinearGradient(44, 0, 60, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.3, 'rgba(255,255,255,0.16)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(44, 0, 16, h);

    return colorTexture(cv, 4);
  }

  /* خامة قماش الشريط (رمادية لتُصبغ بلون المقرر عبر material.color) */
  function makeRibbonTexture() {
    const w = 64;
    const h = 256;
    const rand = rng(77);
    const cv = makeCanvas(w, h);
    const x = cv.getContext('2d');
    const g = x.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#b4b4b4');
    g.addColorStop(0.5, '#ececec');
    g.addColorStop(1, '#b4b4b4');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i += 2) {
      x.fillStyle = 'rgba(0,0,0,' + (0.04 + rand() * 0.08).toFixed(3) + ')';
      x.fillRect(i, 0, 1, h);
    }
    return colorTexture(cv, 4);
  }

  /* خامات مشتركة بين الكتب (لا تُتلف مع كل كتاب) */
  const shared = { ready: false, refs: 0, aniso: 0 };

  function getShared(aniso) {
    if (!shared.ready) {
      shared.edgeV = makePaperEdgeSet(true, 1187);
      shared.edgeH = makePaperEdgeSet(false, 2203);
      shared.grainPaper = makeGrainTexture('paper', DEFAULT_DIMS.H / DEFAULT_DIMS.W, 311);
      shared.grainLinen = makeGrainTexture('linen', DEFAULT_DIMS.H / DEFAULT_DIMS.W, 517);
      shared.groove = makeGrooveTexture();
      shared.ribbon = makeRibbonTexture();
      shared.ready = true;
      shared.aniso = 4;
    }
    if (aniso && aniso > shared.aniso) {
      shared.aniso = aniso;
      [shared.edgeV.map, shared.edgeV.bump, shared.edgeH.map, shared.edgeH.bump,
        shared.grainPaper, shared.grainLinen, shared.groove, shared.ribbon
      ].forEach(t => { t.anisotropy = aniso; });
    }
    return shared;
  }

  function disposeShared() {
    if (!shared.ready) return;
    [shared.edgeV.map, shared.edgeV.bump, shared.edgeH.map, shared.edgeH.bump,
      shared.grainPaper, shared.grainLinen, shared.groove, shared.ribbon
    ].forEach(t => t.dispose());
    shared.ready = false;
    shared.refs = 0;
    shared.aniso = 0;
  }

  function retainShared() { shared.refs++; }
  function releaseShared() {
    shared.refs = Math.max(0, shared.refs - 1);
    if (shared.refs === 0) disposeShared();
  }

  /* -------------------------------------------------------------------
   * 4) غلاف بديل راقٍ (يظهر فوراً حتى تكتمل صورة الغلاف الحقيقية)
   * ----------------------------------------------------------------- */
  function makeFallbackCover(book, aniso) {
    book = book || {};
    const cv = makeCanvas(720, 940);
    const x = cv.getContext('2d');
    const accent = book.spineColor || '#0F6E65';
    const warm = book.accentColor || '#B87425';

    x.fillStyle = '#fbfaf6';
    x.fillRect(0, 0, 720, 940);

    x.fillStyle = accent;
    x.beginPath();
    x.moveTo(0, 155);
    x.quadraticCurveTo(360, 88, 720, 215);
    x.lineTo(720, 260);
    x.quadraticCurveTo(360, 145, 0, 205);
    x.closePath();
    x.fill();

    x.strokeStyle = 'rgba(20, 32, 29, 0.08)';
    x.lineWidth = 3;
    x.strokeRect(24, 24, 672, 892);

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

    x.fillStyle = accent;
    x.font = '700 42px ' + FONT;
    x.fillText(book.code || 'BIO', 360, 624);

    x.fillStyle = '#7A8B86';
    x.font = '600 22px ' + FONT;
    x.fillText(book.available ? 'الطبعة التفاعلية' : 'قيد الإعداد — قريباً', 360, 865);

    return colorTexture(cv, aniso || 4);
  }

  /* -------------------------------------------------------------------
   * 5) خامة تجليد الكعب المنحني (لون + Bump) مع خطّي الحفر وخطوط الذهب والعنوان
   *    الاتجاه: يسار الخامة = جهة الغلاف الأمامي، منتصفها = أبعد نقطة بارزة من الكعب
   * ----------------------------------------------------------------- */
  function drawSpineDecor(x, w, h, book, pal) {
    // خطوط الطباعة الذهبية العلوية والسفلية
    x.fillStyle = pal.foil;
    [[58, 5], [74, 2], [h - 63, 5], [h - 76, 2]].forEach(([y, t]) => {
      x.fillRect(40, y, w - 80, t);
    });

    // العنوان عمودياً (من الأعلى للأسفل)
    x.save();
    x.translate(w / 2, h / 2);
    x.rotate(PI / 2);
    x.direction = 'rtl';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillStyle = pal.text;
    x.font = '700 46px ' + FONT;
    x.fillText(book.title || 'الأحياء', 0, 0, 560);
    x.restore();

    // رمز المقرر
    x.save();
    x.translate(w / 2, h - 170);
    x.rotate(PI / 2);
    x.direction = 'ltr';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillStyle = pal.text;
    x.font = '700 24px ' + FONT;
    x.fillText(book.code || 'BIO', 0, 0, 120);
    x.restore();
  }

  function drawSpineGrooves(x, w, h, dark, light) {
    [0.06, 0.94].forEach(u => {
      const px = Math.round(u * w);
      x.fillStyle = dark;
      x.fillRect(px - 2, 0, 4, h);
      x.fillStyle = light;
      x.fillRect(px + (u < 0.5 ? 3 : -5), 0, 2, h);
    });
  }

  function makeSpineSet(book, aniso, linenCanvas) {
    const w = 256;
    const h = 1024;
    const rand = rng(97);
    const base = book.spineColor || '#0F6E65';
    const foil = book.foilColor || '#d9b56e';

    const colCv = makeCanvas(w, h);
    const c = colCv.getContext('2d');
    const g = c.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, shade(base, 0.74));
    g.addColorStop(0.14, shade(base, 0.96));
    g.addColorStop(0.5, shade(base, 1.14));
    g.addColorStop(0.86, shade(base, 0.96));
    g.addColorStop(1, shade(base, 0.74));
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    addNoise(c, w, h, 5, rand);
    drawSpineDecor(c, w, h, book, { foil: foil, text: '#fbfaf6' });
    drawSpineGrooves(c, w, h, 'rgba(0,0,0,0.42)', 'rgba(255,255,255,0.18)');

    const bmpCv = makeCanvas(w, h);
    const b = bmpCv.getContext('2d');
    b.fillStyle = 'rgb(170,170,170)';
    b.fillRect(0, 0, w, h);
    if (linenCanvas) {
      const pat = b.createPattern(linenCanvas, 'repeat');
      if (pat) {
        b.fillStyle = pat;
        b.fillRect(0, 0, w, h);
      }
    }
    drawSpineDecor(b, w, h, book, { foil: 'rgb(240,240,240)', text: 'rgb(225,225,225)' });
    drawSpineGrooves(b, w, h, 'rgb(0,0,0)', 'rgb(210,210,210)');

    return { map: colorTexture(colCv, aniso), bump: dataTexture(bmpCv, aniso) };
  }

  /* -------------------------------------------------------------------
   * 6) بلوك الورق بحافة مفتوحة مقعّرة قليلاً
   * ----------------------------------------------------------------- */
  function buildPageBlockGeometry(w, h, d, concavity) {
    const geo = new THREE.BoxGeometry(w, h, d, 6, 1, 18);
    const pos = geo.attributes.position;
    const hx = w / 2;
    const hd = d / 2;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      if (x < -hx + 1e-4) {
        const t = pos.getZ(i) / hd;
        pos.setX(i, x + concavity * (1 - t * t));   // منتصف السماكة يتراجع للداخل
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }

  /* -------------------------------------------------------------------
   * 7) شريط الفهرسة القماشي (Ribbon Bookmark) — يتدلى ويتمايل بنعومة
   * ----------------------------------------------------------------- */
  function buildRibbon(color, sh, mats, geos) {
    const SEG = 18;
    const RW = 0.078;
    const RL = 0.64;
    const NOTCH = 0.05;

    const geo = new THREE.PlaneGeometry(RW, RL, 2, SEG);
    geos.push(geo);
    const pos = geo.attributes.position;

    const mat = new THREE.MeshPhysicalMaterial({
      color: linearColor(color),
      map: sh.ribbon,
      roughness: 0.5,
      metalness: 0,
      side: THREE.DoubleSide
    });
    mats.push(mat);

    const mesh = new THREE.Mesh(geo, mat);

    function update(t) {
      for (let iy = 0; iy <= SEG; iy++) {
        const s = iy / SEG;
        const sway = Math.sin(t * 1.15 - s * 2.1) * 0.02 * s * s;
        const curl = 0.055 * s * s + Math.sin(t * 0.8 - s * 1.4) * 0.012 * s;
        const tw = Math.sin(t * 0.9 - s * 2.4) * 0.25 * s;
        const ct = Math.cos(tw);
        const st = Math.sin(tw);
        for (let ix = 0; ix < 3; ix++) {
          const x0 = (ix - 1) * RW / 2;
          let y = -s * RL;
          if (iy === SEG && ix === 1) y += NOTCH;     // قصّة V في طرف الشريط
          pos.setXYZ(iy * 3 + ix, x0 * ct + sway, y, curl + x0 * st);
        }
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    }

    update(0);
    return { mesh, update };
  }

  /* -------------------------------------------------------------------
   * 8) البناء الرئيسي للكتاب الفاخر
   * ----------------------------------------------------------------- */
  function buildHardcoverBook(book, textureLoader, options) {
    book = book || {};
    options = options || {};

    const D = Object.assign({}, DEFAULT_DIMS, options.dimensions || {});
    const W = D.W, H = D.H, T = D.T, BT = D.BT;
    const aniso = options.anisotropy || 4;
    const cache = options.cache || null;
    const sh = getShared(aniso);

    const owned = [];   // خامات يملكها هذا الكتاب وتُتلف معه
    const geos = [];
    const mats = [];
    let disposed = false;

    const group = new THREE.Group();
    group.name = 'HardcoverBook:' + (book.id || '');

    const grain = book.coverFinish === 'linen' ? sh.grainLinen : sh.grainPaper;

    /* ---- الخامات ---- */
    const fallbackTex = makeFallbackCover(book, aniso);
    owned.push(fallbackTex);

    const frontMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: fallbackTex,
      roughness: 0.55,
      // غلاف مطبوع أملس: بلا bump/roughness من خريطة الحبيبات (كانت تسبب تشويشاً نقطياً فوق النص)
      metalness: 0,
      clearcoat: TUNING.clearcoat,
      clearcoatRoughness: 0.4
    });

    const backMat = new THREE.MeshPhysicalMaterial({
      color: linearColor(book.backColor || '#f2efe7'),
      roughness: 0.6,
      roughnessMap: grain,
      bumpMap: grain,
      bumpScale: TUNING.bumpCover,
      metalness: 0,
      clearcoat: TUNING.clearcoat,
      clearcoatRoughness: 0.45
    });

    const trimMat = new THREE.MeshPhysicalMaterial({
      color: linearColor('#ece8dd'),
      roughness: TUNING.paperRoughness,
      metalness: 0
    });

    const spineSet = makeSpineSet(book, aniso, sh.grainLinen.image);
    owned.push(spineSet.map, spineSet.bump);

    const spineMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: spineSet.map,
      bumpMap: spineSet.bump,
      bumpScale: TUNING.bumpSpine,
      roughness: 0.6,
      metalness: 0.02,
      clearcoat: TUNING.clearcoat,
      clearcoatRoughness: 0.5
    });

    const capMat = new THREE.MeshPhysicalMaterial({
      color: linearColor(book.spineColor || '#0F6E65'),
      roughness: 0.7,
      metalness: 0
    });

    const edgeVMat = new THREE.MeshPhysicalMaterial({
      map: sh.edgeV.map,
      bumpMap: sh.edgeV.bump,
      bumpScale: TUNING.bumpEdge,
      roughness: TUNING.paperRoughness,
      metalness: 0
    });
    const edgeHMat = new THREE.MeshPhysicalMaterial({
      map: sh.edgeH.map,
      bumpMap: sh.edgeH.bump,
      bumpScale: TUNING.bumpEdge,
      roughness: TUNING.paperRoughness,
      metalness: 0
    });
    const pagesSolidMat = new THREE.MeshPhysicalMaterial({
      color: linearColor('#f1ecdd'),
      roughness: TUNING.paperRoughness,
      metalness: 0
    });

    mats.push(frontMat, backMat, trimMat, spineMat, capMat, edgeVMat, edgeHMat, pagesSolidMat);

    /* ---- الأغلفة (ترتيب مواد Box: +x, -x, +y, -y, +z, -z) ---- */
    const boardGeo = new THREE.BoxGeometry(W, H, BT);
    geos.push(boardGeo);

    const frontBoard = new THREE.Mesh(boardGeo, [trimMat, trimMat, trimMat, trimMat, frontMat, trimMat]);
    frontBoard.position.z = (T - BT) / 2;
    group.add(frontBoard);

    const backBoard = new THREE.Mesh(boardGeo, [trimMat, trimMat, trimMat, trimMat, trimMat, backMat]);
    backBoard.position.z = -(T - BT) / 2;
    group.add(backBoard);

    /* ---- الكعب المنحني على اليمين (كتاب عربي) ---- */
    const spineGeo = new THREE.CylinderGeometry(T / 2, T / 2, H, 28, 1, false, 0, PI);
    geos.push(spineGeo);
    const spineMesh = new THREE.Mesh(spineGeo, [spineMat, capMat, capMat]);
    spineMesh.scale.set(SPINE_BULGE, 1, 1);
    spineMesh.position.set(W / 2 - 0.01, 0, 0);
    group.add(spineMesh);

    /* ---- خطّا الحفر المفصلي على الغلافين ---- */
    const grooveGeo = new THREE.PlaneGeometry(0.05, H - 0.02);
    geos.push(grooveGeo);
    const grooveMat = new THREE.MeshBasicMaterial({
      map: sh.groove,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    });
    mats.push(grooveMat);

    const grooveFront = new THREE.Mesh(grooveGeo, grooveMat);
    grooveFront.position.set(W / 2 - HINGE_OFFSET, 0, T / 2 + 0.0015);
    group.add(grooveFront);

    const grooveBack = new THREE.Mesh(grooveGeo, grooveMat);
    grooveBack.rotation.y = PI;
    grooveBack.position.set(W / 2 - HINGE_OFFSET, 0, -T / 2 - 0.0015);
    group.add(grooveBack);

    /* ---- بلوك الورق: أصغر بـ 4% تقريباً ليظهر بروز الغلاف ---- */
    const SPINE_GAP = 0.03;
    const pagesW = W * (1 - OVERHANG) - SPINE_GAP;
    const pagesH = H / (1 + OVERHANG);
    const pagesD = T - BT * 2;
    const pagesGeo = buildPageBlockGeometry(pagesW, pagesH, pagesD, TUNING.concavity);
    geos.push(pagesGeo);

    const pageBlock = new THREE.Mesh(
      pagesGeo,
      [pagesSolidMat, edgeVMat, edgeHMat, edgeHMat, pagesSolidMat, pagesSolidMat]
    );
    pageBlock.position.x = (OVERHANG * W - SPINE_GAP) / 2;
    group.add(pageBlock);

    /* ---- شريط الفهرسة بلون المقرر ---- */
    const ribbon = buildRibbon(book.ribbonColor || book.spineColor || '#0F6E65', sh, mats, geos);
    ribbon.mesh.position.set(W / 2 - 0.32, -pagesH / 2 + 0.05, 0);
    group.add(ribbon.mesh);

    /* ---- الغلاف الحقيقي ---- */
    function dropFallback() {
      const i = owned.indexOf(fallbackTex);
      if (i >= 0) {
        owned.splice(i, 1);
        fallbackTex.dispose();
      }
    }

    function applyCover(tex) {
      frontMat.map = tex;
      frontMat.needsUpdate = true;
    }

    function prepCover(tex) {
      tex.encoding = THREE.sRGBEncoding;
      tex.anisotropy = aniso;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.generateMipmaps = true;
    }

    if (book.coverUrl && textureLoader) {
      if (cache && cache.has(book.coverUrl)) {
        applyCover(cache.get(book.coverUrl));
        dropFallback();
      } else {
        textureLoader.load(
          book.coverUrl,
          tex => {
            prepCover(tex);
            if (cache) cache.set(book.coverUrl, tex);
            if (disposed) {
              if (!cache) tex.dispose();
              return;
            }
            if (!cache) owned.push(tex);
            applyCover(tex);
            dropFallback();
          },
          undefined,
          () => { /* يبقى الغلاف البديل الراقي */ }
        );
      }
    }

    group.userData = {
      dims: { W: W, H: H, T: T, BT: BT },
      materials: { front: frontMat, back: backMat, spine: spineMat },
      update: t => { if (!disposed) ribbon.update(t); },
      setCover: tex => {
        if (disposed || !tex) return;
        prepCover(tex);
        applyCover(tex);
      },
      dispose: () => {
        if (disposed) return;
        disposed = true;
        while (group.children.length) group.remove(group.children[0]);
        geos.forEach(g => g.dispose());
        mats.forEach(m => m.dispose());
        owned.forEach(t => t.dispose());
        owned.length = 0;
      }
    };

    return group;
  }

  window.BookMaterials = {
    buildHardcoverBook: buildHardcoverBook,
    makeFallbackCover: makeFallbackCover,
    retainShared: retainShared,
    releaseShared: releaseShared,
    disposeShared: disposeShared,
    tuning: TUNING
  };
})();
