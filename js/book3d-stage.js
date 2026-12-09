/**
 * محرك الكتاب التفاعلي ثلاثي الأبعاد (3D Pop-Up Book Stage)
 * - كتاب 3D مفتوح فوق شبكة منظورية + مجسمات الدروس تطفو فوق الصفحة اليسرى
 * - شريط أدوات علوي (الفصول، رابط الصفحة، وضع القراءة، سبورة رسم حية، وضع العرض، تصوير، ملء الشاشة)
 * - لوحة تحكم عائمة للتفكيك والأشعة والأجزاء والاختبار السريع + مساعد البحث الفوري «أين أجد...؟»
 */
(() => {
  const STYLE_ID = "bio-book3d-stage-css";
  const ROOT_ID = "bioBook3DStage";

  const state = {
    isOpen: false,
    pages: [],
    chapters: [],
    pageIndex: 0,
    activeModelKey: "cell",
    modelKeys: ["cell"],
    hudTab: "controls",
    exploded: false,
    xray: false,
    autoRotate: true,
    presentationMode: false,
    wbActive: false,
    wbColor: "#34d399",
    wbTool: "pen",
    // Three.js objects
    renderer: null,
    scene: null,
    camera: null,
    bookGroup: null,
    modelHolder: null,
    rightPageMesh: null,
    flipSheet: null,
    flipAnim: null,
    animId: null,
    parts: [],
    allParts: [],
    selectedPart: "all",
    explodeFactor: 0,
    rotY: -0.08,
    rotX: 0.44,
    camZ: 7.4,
    resizeHandler: null,
    keyHandler: null
  };

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const s = document.createElement("style");
    s.id = STYLE_ID;
    s.textContent = `
      /* زر التشغيل العائم على الموقع */
      .b3d-launch-btn {
        position: fixed;
        bottom: 22px;
        left: 22px;
        z-index: 95;
        display: inline-flex;
        align-items: center;
        gap: 9px;
        padding: 12px 20px;
        border-radius: 999px;
        border: 1px solid rgba(52, 211, 153, 0.55);
        background: linear-gradient(135deg, #059669 0%, #0d9488 100%);
        color: #ffffff;
        font-family: inherit;
        font-size: 14.5px;
        font-weight: 800;
        cursor: pointer;
        box-shadow: 0 12px 32px rgba(5, 150, 105, 0.42);
        transition: transform 0.2s ease, box-shadow 0.2s ease;
      }
      .b3d-launch-btn:hover {
        transform: translateY(-3px) scale(1.02);
        box-shadow: 0 16px 40px rgba(16, 185, 129, 0.55);
      }

      /* المسرح الرئيسي للكتاب 3D */
      #${ROOT_ID} {
        position: fixed;
        inset: 0;
        z-index: 200;
        background: radial-gradient(ellipse at 50% 35%, #0a2534 0%, #05121d 60%, #020810 100%);
        color: #ecfdf5;
        font-family: inherit;
        direction: rtl;
        overflow: hidden;
        user-select: none;
      }
      #${ROOT_ID}.hidden { display: none !important; }
      #b3dCanvasHost {
        position: absolute;
        inset: 0;
        cursor: grab;
        touch-action: none;
      }
      #b3dCanvasHost:active { cursor: grabbing; }
      #b3dCanvasHost canvas { display: block; width: 100% !important; height: 100% !important; }

      /* الشريط العلوي الزجاجي */
      .b3d-topbar {
        position: absolute;
        top: 14px;
        right: 16px;
        left: 16px;
        z-index: 215;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        pointer-events: none;
      }
      .b3d-topbar > * { pointer-events: auto; }
      .b3d-title-pill {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        padding: 9px 18px;
        border-radius: 999px;
        background: rgba(6, 20, 32, 0.82);
        backdrop-filter: blur(12px);
        border: 1px solid rgba(52, 211, 153, 0.32);
        font-size: 13.5px;
        font-weight: 800;
        color: #ecfdf5;
        box-shadow: 0 8px 24px rgba(0,0,0,0.35);
      }
      .b3d-title-dot {
        width: 10px;
        height: 10px;
        border-radius: 50%;
        background: #10b981;
        box-shadow: 0 0 10px #10b981;
      }
      .b3d-title-sub { color: #6ee7b7; font-weight: 600; font-size: 12.5px; }
      .b3d-tools {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }
      .b3d-pill-btn {
        appearance: none;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 8px 13px;
        border-radius: 999px;
        background: rgba(6, 20, 32, 0.82);
        backdrop-filter: blur(12px);
        border: 1px solid rgba(148, 163, 184, 0.25);
        color: #e2e8f0;
        font-family: inherit;
        font-size: 12.5px;
        font-weight: 700;
        cursor: pointer;
        transition: all 0.2s ease;
      }
      .b3d-pill-btn:hover {
        border-color: #34d399;
        color: #ffffff;
        background: rgba(16, 185, 129, 0.2);
      }
      .b3d-pill-btn.active {
        background: linear-gradient(135deg, #10b981, #059669);
        border-color: #6ee7b7;
        color: #ffffff;
        box-shadow: 0 0 18px rgba(16, 185, 129, 0.45);
      }

      /* لوحة التحكم والتجربة العائمة (يسار الشاشة كما في التصميم) */
      .b3d-hud {
        position: absolute;
        top: 76px;
        left: 16px;
        bottom: 84px;
        width: 345px;
        max-width: calc(100vw - 32px);
        z-index: 210;
        display: flex;
        flex-direction: column;
        background: rgba(6, 18, 29, 0.84);
        backdrop-filter: blur(16px);
        border: 1px solid rgba(52, 211, 153, 0.28);
        border-radius: 20px;
        box-shadow: 0 20px 50px rgba(0, 0, 0, 0.45);
        overflow: hidden;
        transition: transform 0.3s ease, opacity 0.3s ease;
      }
      #${ROOT_ID}.presentation .b3d-hud {
        transform: translateX(-115%);
        opacity: 0;
        pointer-events: none;
      }
      .b3d-hud-head {
        padding: 14px 16px 10px;
        border-bottom: 1px solid rgba(52, 211, 153, 0.16);
      }
      .b3d-hud-tag {
        display: inline-block;
        font-size: 11px;
        font-weight: 800;
        padding: 3px 10px;
        border-radius: 999px;
        background: rgba(16, 185, 129, 0.18);
        color: #6ee7b7;
        margin-bottom: 5px;
      }
      .b3d-hud-head h4 {
        margin: 0;
        font-size: 15.5px;
        color: #ffffff;
        line-height: 1.45;
      }
      .b3d-hud-tabs {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 6px;
        padding: 10px 14px 0;
      }
      .b3d-htab {
        appearance: none;
        padding: 7px 6px;
        border-radius: 10px;
        border: 1px solid rgba(148, 163, 184, 0.22);
        background: rgba(255, 255, 255, 0.04);
        color: #cbd5e1;
        font-family: inherit;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        transition: 0.2s;
      }
      .b3d-htab.active {
        background: rgba(16, 185, 129, 0.22);
        border-color: #34d399;
        color: #6ee7b7;
      }
      .b3d-hud-body {
        flex: 1;
        overflow-y: auto;
        padding: 14px;
        display: flex;
        flex-direction: column;
        gap: 10px;
        user-select: text;
      }
      .b3d-btn-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 7px;
      }
      .b3d-ctrl {
        appearance: none;
        padding: 9px 10px;
        border-radius: 11px;
        border: 1px solid rgba(52, 211, 153, 0.24);
        background: rgba(255, 255, 255, 0.05);
        color: #ecfdf5;
        font-family: inherit;
        font-size: 12.5px;
        font-weight: 700;
        cursor: pointer;
        transition: 0.2s;
      }
      .b3d-ctrl:hover { background: rgba(16, 185, 129, 0.2); border-color: #34d399; }
      .b3d-ctrl.active { background: #10b981; color: #031510; border-color: #6ee7b7; }
      .b3d-chips { display: flex; flex-wrap: wrap; gap: 6px; }
      .b3d-chip {
        appearance: none;
        padding: 6px 11px;
        border-radius: 999px;
        border: 1px solid rgba(52, 211, 153, 0.25);
        background: rgba(16, 185, 129, 0.08);
        color: #d1fae5;
        font-family: inherit;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
      }
      .b3d-chip.active { background: #10b981; color: #ffffff; border-color: #6ee7b7; }
      .b3d-info-box {
        padding: 11px 13px;
        border-radius: 12px;
        background: rgba(16, 185, 129, 0.1);
        border-right: 3px solid #10b981;
        font-size: 13px;
        line-height: 1.7;
        color: #e6fffa;
      }
      .b3d-quiz-opt {
        width: 100%;
        text-align: right;
        padding: 9px 12px;
        border-radius: 10px;
        border: 1px solid rgba(148, 163, 184, 0.25);
        background: rgba(255,255,255,0.04);
        color: #f1f5f9;
        font-family: inherit;
        font-size: 12.8px;
        font-weight: 600;
        cursor: pointer;
        margin-bottom: 6px;
      }
      .b3d-quiz-opt.ok { background: rgba(16,185,129,0.25); border-color: #10b981; color: #6ee7b7; }
      .b3d-quiz-opt.bad { background: rgba(239,68,68,0.2); border-color: #ef4444; color: #fca5a5; }

      /* شريط التنقل السفلي للكتاب */
      .b3d-bottombar {
        position: absolute;
        bottom: 16px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 215;
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 8px 14px;
        width: min(680px, calc(100vw - 28px));
        border-radius: 999px;
        background: rgba(6, 20, 32, 0.88);
        backdrop-filter: blur(14px);
        border: 1px solid rgba(52, 211, 153, 0.3);
        box-shadow: 0 12px 34px rgba(0, 0, 0, 0.45);
      }
      .b3d-nav-arrow {
        width: 36px;
        height: 36px;
        border-radius: 50%;
        border: 1px solid rgba(52, 211, 153, 0.35);
        background: rgba(16, 185, 129, 0.14);
        color: #ecfdf5;
        font-size: 16px;
        font-weight: 800;
        cursor: pointer;
        flex-shrink: 0;
      }
      .b3d-nav-arrow:hover { background: #10b981; color: #031510; }
      .b3d-page-select {
        flex: 1;
        min-width: 0;
        background: rgba(255, 255, 255, 0.06);
        color: #ecfdf5;
        border: 1px solid rgba(148, 163, 184, 0.22);
        border-radius: 999px;
        padding: 7px 14px;
        font-family: inherit;
        font-size: 13px;
        font-weight: 700;
        outline: none;
        cursor: pointer;
      }
      .b3d-page-select option { background: #071926; color: #ecfdf5; }
      .b3d-progress-wrap {
        width: 110px;
        height: 6px;
        background: rgba(255,255,255,0.12);
        border-radius: 99px;
        overflow: hidden;
        flex-shrink: 0;
      }
      .b3d-progress-fill {
        height: 100%;
        background: linear-gradient(90deg, #10b981, #38bdf8);
        transition: width 0.3s ease;
      }
      .b3d-counter {
        font-size: 12.5px;
        font-weight: 800;
        color: #6ee7b7;
        white-space: nowrap;
      }

      /* زر المساعد أسفل اليمين */
      .b3d-assist-btn {
        position: absolute;
        bottom: 82px;
        right: 18px;
        z-index: 215;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 10px 16px;
        border-radius: 999px;
        background: rgba(6, 20, 32, 0.88);
        backdrop-filter: blur(12px);
        border: 1px solid rgba(56, 189, 248, 0.45);
        color: #e0f2fe;
        font-family: inherit;
        font-size: 13px;
        font-weight: 800;
        cursor: pointer;
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.4);
      }
      .b3d-assist-btn:hover { background: rgba(14, 165, 233, 0.22); border-color: #38bdf8; }

      /* درج الفصول (يمين) */
      .b3d-drawer {
        position: absolute;
        top: 74px;
        right: 16px;
        bottom: 84px;
        width: 310px;
        max-width: calc(100vw - 32px);
        z-index: 225;
        background: rgba(5, 16, 26, 0.94);
        backdrop-filter: blur(16px);
        border: 1px solid rgba(52, 211, 153, 0.32);
        border-radius: 20px;
        padding: 14px;
        overflow-y: auto;
        box-shadow: 0 20px 50px rgba(0, 0, 0, 0.55);
      }
      .b3d-drawer.hidden { display: none !important; }
      .b3d-ch-title {
        font-size: 13px;
        font-weight: 800;
        color: #34d399;
        margin: 10px 0 6px;
        padding-bottom: 4px;
        border-bottom: 1px solid rgba(52, 211, 153, 0.18);
      }
      .b3d-ch-item {
        width: 100%;
        text-align: right;
        padding: 8px 11px;
        border-radius: 10px;
        border: none;
        background: transparent;
        color: #e2e8f0;
        font-family: inherit;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        margin-bottom: 3px;
      }
      .b3d-ch-item:hover { background: rgba(16, 185, 129, 0.14); }
      .b3d-ch-item.active { background: #10b981; color: #031510; font-weight: 800; }

      /* طبقة السبورة الحية */
      #b3dWbCanvas {
        position: absolute;
        inset: 0;
        z-index: 212;
        pointer-events: none;
      }
      #b3dWbCanvas.active { pointer-events: auto; cursor: crosshair; }
      .b3d-wb-bar {
        position: absolute;
        top: 68px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 226;
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 7px 14px;
        border-radius: 999px;
        background: rgba(6, 20, 32, 0.92);
        border: 1px solid rgba(250, 204, 21, 0.45);
      }
      .b3d-wb-bar.hidden { display: none !important; }
      .b3d-swatch {
        width: 22px;
        height: 22px;
        border-radius: 50%;
        border: 2px solid #fff;
        cursor: pointer;
      }

      /* نافذة وضع القراءة والبحث */
      .b3d-modal {
        position: absolute;
        inset: 0;
        z-index: 240;
        background: rgba(2, 10, 18, 0.78);
        backdrop-filter: blur(8px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 18px;
      }
      .b3d-modal.hidden { display: none !important; }
      .b3d-modal-card {
        width: 100%;
        max-width: 780px;
        max-height: 86vh;
        overflow-y: auto;
        background: #071926;
        border: 1px solid rgba(52, 211, 153, 0.35);
        border-radius: 22px;
        padding: 22px;
        color: #ecfdf5;
        user-select: text;
      }
      .b3d-search-input {
        width: 100%;
        padding: 12px 16px;
        border-radius: 12px;
        border: 1px solid rgba(52, 211, 153, 0.35);
        background: rgba(255,255,255,0.06);
        color: #fff;
        font-family: inherit;
        font-size: 15px;
        margin-bottom: 14px;
        outline: none;
      }
      .b3d-search-res {
        padding: 10px 14px;
        border-radius: 12px;
        background: rgba(16,185,129,0.08);
        border: 1px solid rgba(52,211,153,0.18);
        margin-bottom: 8px;
        cursor: pointer;
      }
      .b3d-search-res:hover { border-color: #10b981; background: rgba(16,185,129,0.18); }

      @media (max-width: 860px) {
        .b3d-hud {
          top: auto;
          bottom: 72px;
          left: 12px;
          right: 12px;
          width: auto;
          height: 230px;
        }
        .b3d-progress-wrap { display: none; }
        .b3d-assist-btn { bottom: 312px; right: 12px; padding: 8px 12px; font-size: 12px; }
      }
    `;
    document.head.appendChild(s);
  }

  /* ==================== تحميل بيانات الكتاب الكامل ==================== */
  async function loadBookData() {
    if (state.pages.length) return;
    const res = await fetch("data/bio1.json", { cache: "no-cache" });
    const data = await res.json();
    state.chapters = data.chapters || [];
    state.pages = [];
    state.chapters.forEach((ch) => {
      (ch.lessons || []).forEach((lesson) => {
        state.pages.push({ chapterTitle: ch.title, lesson });
      });
    });
  }

  /* ==================== رسم محتوى الصفحة اليمنى بدقة عالية على نسيج 3D ==================== */
  function wrapArabicText(ctx, text, maxW) {
    const words = String(text || "").replace(/\[\[(.*?)\]\]/g, "$1").split(/\s+/);
    const lines = [];
    let cur = "";
    words.forEach((w) => {
      const test = cur ? cur + " " + w : w;
      if (ctx.measureText(test).width > maxW && cur) {
        lines.push(cur);
        cur = w;
      } else {
        cur = test;
      }
    });
    if (cur) lines.push(cur);
    return lines;
  }

  function createRightPageTexture(pageObj, pageNum, totalPages) {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 1320;
    const ctx = canvas.getContext("2d");

    // خلفية الصفحة الزجاجية الداكنة كما في التصميم
    const grad = ctx.createLinearGradient(0, 0, 1024, 1320);
    grad.addColorStop(0, "#0b2236");
    grad.addColorStop(1, "#071625");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 1320);

    // إطار الصفحة ولمعة خفيفة
    ctx.strokeStyle = "rgba(52, 211, 153, 0.32)";
    ctx.lineWidth = 4;
    ctx.strokeRect(26, 26, 972, 1268);

    ctx.direction = "rtl";
    ctx.textAlign = "right";
    const rightX = 952;
    const maxW = 875;

    // ترويسة الفصل
    ctx.fillStyle = "#6ee7b7";
    ctx.font = "700 26px Tahoma, Arial, sans-serif";
    ctx.fillText(pageObj.chapterTitle, rightX, 82);

    // عنوان الدرس
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 44px Tahoma, Arial, sans-serif";
    const titleLines = wrapArabicText(ctx, pageObj.lesson.title, maxW);
    let y = 148;
    titleLines.slice(0, 2).forEach((ln) => {
      ctx.fillText(ln, rightX, y);
      y += 54;
    });

    // خط فاصل متوهج
    const lineGrad = ctx.createLinearGradient(75, y, 950, y);
    lineGrad.addColorStop(0, "rgba(16,185,129,0.05)");
    lineGrad.addColorStop(1, "#10b981");
    ctx.fillStyle = lineGrad;
    ctx.fillRect(75, y - 16, 877, 4);
    y += 28;

    // صندوق الفكرة الرئيسة
    const ideaLines = wrapArabicText(ctx, "الفكرة الرئيسة: " + (pageObj.lesson.mainIdea || ""), maxW - 36);
    const ideaH = Math.min(ideaLines.length, 4) * 38 + 34;
    ctx.fillStyle = "rgba(16, 185, 129, 0.14)";
    ctx.fillRect(70, y - 28, 886, ideaH);
    ctx.fillStyle = "#10b981";
    ctx.fillRect(948, y - 28, 8, ideaH);
    ctx.fillStyle = "#d1fae5";
    ctx.font = "700 27px Tahoma, Arial, sans-serif";
    ideaLines.slice(0, 4).forEach((ln) => {
      ctx.fillText(ln, rightX - 18, y + 8);
      y += 38;
    });
    y += 42;

    // أبرز النقاط والأقسام
    const secs = pageObj.lesson.sections || [];
    secs.slice(0, 2).forEach((sec) => {
      if (y > 970) return;
      ctx.fillStyle = "#38bdf8";
      ctx.font = "800 30px Tahoma, Arial, sans-serif";
      ctx.fillText(String(sec.heading || "").replace(/[^\u0600-\u06FF0-9A-Za-z\s:()-]/g, "").trim(), rightX, y);
      y += 40;

      ctx.fillStyle = "#e2e8f0";
      ctx.font = "500 25px Tahoma, Arial, sans-serif";
      const para = (sec.paragraphs && sec.paragraphs[0]) || "";
      wrapArabicText(ctx, para, maxW).slice(0, 4).forEach((ln) => {
        if (y > 990) return;
        ctx.fillText(ln, rightX, y);
        y += 35;
      });
      y += 20;
    });

    // تنبيه الاختبار والتحصيلي بالأسفل
    if (pageObj.lesson.examTip) {
      const tipLines = wrapArabicText(ctx, "خلاصة للاختبار: " + pageObj.lesson.examTip, maxW - 32).slice(0, 3);
      const tipY = 1045;
      ctx.fillStyle = "rgba(56, 189, 248, 0.14)";
      ctx.fillRect(70, tipY, 886, 155);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(948, tipY, 8, 155);
      ctx.fillStyle = "#bae6fd";
      ctx.font = "700 24px Tahoma, Arial, sans-serif";
      tipLines.forEach((ln, idx) => {
        ctx.fillText(ln, rightX - 18, tipY + 42 + idx * 36);
      });
    }

    // تذييل الصفحة ورقمها
    ctx.fillStyle = "#64748b";
    ctx.font = "700 23px Tahoma, Arial, sans-serif";
    ctx.fillText("اسحب لتدوير المشهد · استخدم الأسهم لقلب الصفحات", rightX, 1256);
    ctx.textAlign = "left";
    ctx.fillStyle = "#6ee7b7";
    ctx.fillText(`صفحة ${pageNum} من ${totalPages}`, 74, 1256);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace || undefined;
    if (state.renderer) {
      tex.anisotropy = Math.min(8, state.renderer.capabilities.getMaxAnisotropy());
    }
    return tex;
  }

  function createLeftPageTexture(modelName) {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 1320;
    const ctx = canvas.getContext("2d");

    const grad = ctx.createLinearGradient(0, 0, 1024, 1320);
    grad.addColorStop(0, "#071828");
    grad.addColorStop(1, "#04111d");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 1320);

    // دوائر منصة الهولوجرام على الصفحة اليسرى
    ctx.strokeStyle = "rgba(16, 185, 129, 0.25)";
    ctx.lineWidth = 3;
    [160, 260, 355].forEach((r) => {
      ctx.beginPath();
      ctx.arc(512, 690, r, 0, Math.PI * 2);
      ctx.stroke();
    });

    // شبكة هندسية خفيفة
    ctx.strokeStyle = "rgba(56, 189, 248, 0.08)";
    ctx.lineWidth = 1.5;
    for (let x = 60; x < 980; x += 64) {
      ctx.beginPath(); ctx.moveTo(x, 60); ctx.lineTo(x, 1260); ctx.stroke();
    }
    for (let y = 60; y < 1260; y += 64) {
      ctx.beginPath(); ctx.moveTo(60, y); ctx.lineTo(964, y); ctx.stroke();
    }

    ctx.direction = "rtl";
    ctx.textAlign = "center";
    ctx.fillStyle = "#6ee7b7";
    ctx.font = "800 34px Tahoma, Arial, sans-serif";
    ctx.fillText(modelName || "مجسم تفاعلي ثلاثي الأبعاد", 512, 118);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 24px Tahoma, Arial, sans-serif";
    ctx.fillText("منصة العرض الثلاثي الأبعاد · أحياء ١", 512, 1235);

    const tex = new THREE.CanvasTexture(canvas);
    if (state.renderer) {
      tex.anisotropy = Math.min(8, state.renderer.capabilities.getMaxAnisotropy());
    }
    return tex;
  }

  function clearGroup(grp) {
    if (!grp) return;
    while (grp.children.length > 0) {
      const obj = grp.children[0];
      grp.remove(obj);
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
        else obj.material.dispose();
      }
    }
  }

  /* ==================== بناء المشهد ثلاثي الأبعاد للكتاب ==================== */
  function initThreeStage() {
    const host = document.getElementById("b3dCanvasHost");
    if (!host || typeof THREE === "undefined") return;
    host.innerHTML = "";

    const w = host.clientWidth || window.innerWidth;
    const h = host.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x04101b, 0.042);

    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
    camera.position.set(0.2, 2.2, state.camZ);
    camera.lookAt(0, 0.35, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    host.appendChild(renderer.domElement);

    state.scene = scene;
    state.camera = camera;
    state.renderer = renderer;

    // إضاءة سينمائية متوازنة
    scene.add(new THREE.AmbientLight(0xd1fae5, 0.85));
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.15);
    dirLight.position.set(5, 10, 8);
    scene.add(dirLight);
    const emeraldLight = new THREE.PointLight(0x10b981, 1.4, 24);
    emeraldLight.position.set(-4, 4, 4);
    scene.add(emeraldLight);
    const cyanLight = new THREE.PointLight(0x38bdf8, 1.0, 24);
    cyanLight.position.set(5, 3, -4);
    scene.add(cyanLight);

    // الأرضية الشبكية المنظورية كما في الصورة
    const grid = new THREE.GridHelper(32, 36, 0x10b981, 0x0f2d40);
    grid.position.y = -0.35;
    grid.material.opacity = 0.55;
    grid.material.transparent = true;
    scene.add(grid);

    // مجموعة الكتاب المفتوح ثلاثي الأبعاد
    const bookGroup = new THREE.Group();
    bookGroup.position.set(0.55, 0.1, 0);
    scene.add(bookGroup);
    state.bookGroup = bookGroup;

    // الغلاف السفلي الصلب (يمين ويسار وكعب)
    const coverMat = new THREE.MeshPhongMaterial({ color: 0x064e3b, shininess: 60, emissive: 0x022c22, emissiveIntensity: 0.35 });
    const leftCover = new THREE.Mesh(new THREE.BoxGeometry(3.38, 0.12, 4.35), coverMat);
    leftCover.position.set(-1.74, -0.14, 0);
    leftCover.rotation.z = -0.04;
    bookGroup.add(leftCover);

    const rightCover = new THREE.Mesh(new THREE.BoxGeometry(3.38, 0.12, 4.35), coverMat);
    rightCover.position.set(1.74, -0.14, 0);
    rightCover.rotation.z = 0.04;
    bookGroup.add(rightCover);

    const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 4.36, 16), coverMat);
    spine.rotation.x = Math.PI / 2;
    spine.position.set(0, -0.16, 0);
    bookGroup.add(spine);

    // حزمة الصفحات البيضاء المائلة
    const stackMat = new THREE.MeshPhongMaterial({ color: 0x1e3a4c, emissive: 0x0b1f2e, emissiveIntensity: 0.3 });
    const leftStack = new THREE.Mesh(new THREE.BoxGeometry(3.22, 0.16, 4.18), stackMat);
    leftStack.position.set(-1.66, -0.02, 0);
    leftStack.rotation.z = -0.04;
    bookGroup.add(leftStack);

    const rightStack = new THREE.Mesh(new THREE.BoxGeometry(3.22, 0.16, 4.18), stackMat);
    rightStack.position.set(1.66, -0.02, 0);
    rightStack.rotation.z = 0.04;
    bookGroup.add(rightStack);

    // سطح الصفحة اليسرى (منصة المجسم)
    const leftPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 4.15),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    leftPlane.rotation.x = -Math.PI / 2;
    leftPlane.rotation.y = -0.04;
    leftPlane.position.set(-1.66, 0.075, 0);
    bookGroup.add(leftPlane);
    state.leftPageMesh = leftPlane;

    // سطح الصفحة اليمنى (نص الدرس)
    const rightPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 4.15),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    rightPlane.rotation.x = -Math.PI / 2;
    rightPlane.rotation.y = 0.04;
    rightPlane.position.set(1.66, 0.075, 0);
    bookGroup.add(rightPlane);
    state.rightPageMesh = rightPlane;

    // ورقة التقليب المتحركة عند تغيير الصفحة
    const flipPivot = new THREE.Group();
    flipPivot.position.set(0, 0.1, 0);
    const flipGeo = new THREE.PlaneGeometry(3.18, 4.12);
    flipGeo.translate(1.59, 0, 0);
    const flipMesh = new THREE.Mesh(
      flipGeo,
      new THREE.MeshPhongMaterial({ color: 0x0f2f44, side: THREE.DoubleSide, transparent: true, opacity: 0.92, emissive: 0x0a2538, emissiveIntensity: 0.4 })
    );
    flipMesh.rotation.x = -Math.PI / 2;
    flipPivot.add(flipMesh);
    flipPivot.visible = false;
    bookGroup.add(flipPivot);
    state.flipSheet = flipPivot;

    // حلقة هولوجرام متوهجة أسفل المجسم على الصفحة اليسرى
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.08, 36),
      new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide, transparent: true, opacity: 0.6 })
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.set(-1.66, 0.11, 0);
    bookGroup.add(halo);

    // حامل المجسم الـ 3D المنبثق من الصفحة اليسرى
    const holder = new THREE.Group();
    holder.position.set(-1.66, 1.45, 0);
    holder.scale.setScalar(0.56);
    bookGroup.add(holder);
    state.modelHolder = holder;

    // التفاعل بالماوس واللمس (سحب للتدوير + عجلة للتقريب)
    let dragging = false, px = 0, py = 0;
    renderer.domElement.addEventListener("pointerdown", (e) => {
      if (state.wbActive) return;
      dragging = true; px = e.clientX; py = e.clientY;
      renderer.domElement.setPointerCapture(e.pointerId);
    });
    renderer.domElement.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      state.rotY += (e.clientX - px) * 0.008;
      state.rotX = Math.max(-0.15, Math.min(1.15, state.rotX + (e.clientY - py) * 0.008));
      px = e.clientX; py = e.clientY;
    });
    const up = () => { dragging = false; };
    renderer.domElement.addEventListener("pointerup", up);
    renderer.domElement.addEventListener("pointercancel", up);
    renderer.domElement.addEventListener("wheel", (e) => {
      e.preventDefault();
      state.camZ = Math.max(4.6, Math.min(11.5, state.camZ + e.deltaY * 0.004));
    }, { passive: false });

    state.resizeHandler = () => {
      if (!state.isOpen || !host.clientWidth) return;
      camera.aspect = host.clientWidth / host.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(host.clientWidth, host.clientHeight);
      syncWhiteboardSize();
    };
    window.addEventListener("resize", state.resizeHandler);

    // حلقة التحريك السلسة
    function animate() {
      state.animId = requestAnimationFrame(animate);
      if (!state.isOpen) return;

      camera.position.z += (state.camZ - camera.position.z) * 0.1;
      bookGroup.rotation.y += (state.rotY - bookGroup.rotation.y) * 0.1;
      bookGroup.rotation.x += (state.rotX - bookGroup.rotation.x) * 0.1;

      if (state.autoRotate && state.modelHolder) {
        state.modelHolder.rotation.y += 0.008;
      }

      // تحريك التفكيك للأجزاء
      const targetExp = state.exploded ? 1 : 0;
      state.explodeFactor += (targetExp - state.explodeFactor) * 0.1;
      state.parts.forEach((p) => {
        p.meshes.forEach((m) => {
          if (m.userData.origPos && m.userData.explodeVec) {
            m.position.copy(m.userData.origPos).addScaledVector(m.userData.explodeVec, state.explodeFactor);
          }
        });
      });

      // تحريك تقليب الصفحة
      if (state.flipAnim) {
        state.flipAnim.t += 0.055;
        const p = Math.min(1, state.flipAnim.t);
        const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        state.flipSheet.rotation.z = state.flipAnim.dir > 0 ? eased * Math.PI : (1 - eased) * Math.PI;
        if (p >= 1) {
          state.flipSheet.visible = false;
          state.flipAnim = null;
        }
      }

      renderer.render(scene, camera);
    }
    animate();
  }

  /* ==================== تركيب المجسم الخاص بالصفحة الحالية ==================== */
  function mountPopupModel(modelKey) {
    if (typeof MODEL_CATALOG === "undefined" || !state.modelHolder) return;
    const key = MODEL_CATALOG[modelKey] ? modelKey : "cell";
    state.activeModelKey = key;
    const entry = MODEL_CATALOG[key];

    clearGroup(state.modelHolder);
    state.parts = entry.builder(state.modelHolder) || [];
    state.parts.forEach((p) => {
      p.meshes.forEach((m) => {
        m.userData.origPos = m.position.clone();
        if (!m.userData.explodeVec) {
          const d = m.position.clone();
          m.userData.explodeVec = d.length() > 0.05 ? d.normalize().multiplyScalar(0.85) : new THREE.Vector3(0, 0, 0);
        }
      });
    });

    state.allParts = [
      { key: "all", label: "المجسم كاملاً", desc: entry.title },
      ...state.parts
    ];
    state.selectedPart = "all";
    state.exploded = false;
    state.xray = false;
    state.explodeFactor = 0;

    if (state.leftPageMesh) {
      if (state.leftPageMesh.material.map) state.leftPageMesh.material.map.dispose();
      state.leftPageMesh.material.map = createLeftPageTexture(entry.name);
      state.leftPageMesh.material.needsUpdate = true;
    }

    applyModelVisuals();
    renderHudBody();
  }

  function applyModelVisuals() {
    state.parts.forEach((part) => {
      const isSel = state.selectedPart === "all" || part.key === state.selectedPart;
      part.meshes.forEach((m) => {
        const baseOp = m.userData.baseOpacity ?? 1;
        if (state.xray) {
          m.material.wireframe = true;
          m.material.opacity = isSel ? Math.max(0.45, baseOp) : 0.1;
        } else {
          m.material.wireframe = Boolean(m.userData.isWireframe);
          m.material.opacity = isSel ? baseOp : Math.max(0.06, baseOp * 0.18);
        }
        if (m.material.emissive) {
          m.material.emissiveIntensity = (state.selectedPart !== "all" && isSel) ? 0.72 : (m.userData.baseEmissive ?? 0.22);
        }
      });
    });
  }

  /* ==================== عرض صفحة الدرس داخل الكتاب ==================== */
  function goToPage(index, animateDir = 0) {
    if (!state.pages.length) return;
    const clamped = Math.max(0, Math.min(state.pages.length - 1, index));
    state.pageIndex = clamped;
    const pageObj = state.pages[clamped];
    const lesson = pageObj.lesson;

    if (animateDir !== 0 && state.flipSheet) {
      state.flipSheet.visible = true;
      state.flipAnim = { t: 0, dir: animateDir };
    }

    // تحديث العنوان العلوي
    document.getElementById("b3dChapterTitle").textContent = pageObj.chapterTitle;
    document.getElementById("b3dLessonTitle").textContent = lesson.title;
    document.getElementById("b3dHudTitle").textContent = lesson.title;

    // تحديث شريط التنقل السفلي
    document.getElementById("b3dCounter").textContent = `${clamped + 1} / ${state.pages.length}`;
    document.getElementById("b3dProgressFill").style.width = `${((clamped + 1) / state.pages.length) * 100}%`;
    const sel = document.getElementById("b3dPageSelect");
    if (sel) sel.value = String(clamped);

    // تحديث درج الفصول
    document.querySelectorAll(".b3d-ch-item").forEach((el) => {
      el.classList.toggle("active", Number(el.dataset.pidx) === clamped);
    });

    // تحديث الصفحة اليمنى ثلاثية الأبعاد
    if (state.rightPageMesh) {
      if (state.rightPageMesh.material.map) state.rightPageMesh.material.map.dispose();
      state.rightPageMesh.material.map = createRightPageTexture(pageObj, clamped + 1, state.pages.length);
      state.rightPageMesh.material.needsUpdate = true;
    }

    // تحديث المجسمات المتاحة لهذا الدرس
    const raw = String(lesson.model3d || "cell").split(",").map(s => s.trim());
    state.modelKeys = raw.filter(k => typeof MODEL_CATALOG !== "undefined" && MODEL_CATALOG[k]);
    if (!state.modelKeys.length) state.modelKeys = ["cell"];
    mountPopupModel(state.modelKeys[0]);
  }

  /* ==================== رسم محتوى لوحة التحكم اليسرى ==================== */
  function renderHudBody() {
    const body = document.getElementById("b3dHudBody");
    if (!body || !state.pages.length) return;
    const lesson = state.pages[state.pageIndex].lesson;

    document.querySelectorAll(".b3d-htab").forEach((b) => {
      b.classList.toggle("active", b.dataset.htab === state.hudTab);
    });

    if (state.hudTab === "controls") {
      const switcherHtml = state.modelKeys.length > 1 ? `
        <div style="font-size:12px;color:#6ee7b7;font-weight:800;">مجسمات هذه الصفحة:</div>
        <div class="b3d-chips">
          ${state.modelKeys.map(k => `
            <button type="button" class="b3d-chip ${k === state.activeModelKey ? "active" : ""}" data-swm="${k}">
              ${MODEL_CATALOG[k].name}
            </button>
          `).join("")}
        </div>
      ` : "";

      const chosen = state.allParts.find(p => p.key === state.selectedPart) || state.allParts[0];
      body.innerHTML = `
        ${switcherHtml}
        <div class="b3d-btn-grid">
          <button type="button" class="b3d-ctrl ${state.exploded ? "active" : ""}" id="b3dExpBtn">🧩 تفكيك الأجزاء</button>
          <button type="button" class="b3d-ctrl ${state.xray ? "active" : ""}" id="b3dXrayBtn">🩻 وضع الأشعة</button>
          <button type="button" class="b3d-ctrl ${state.autoRotate ? "active" : ""}" id="b3dRotBtn">${state.autoRotate ? "⏸ إيقاف الدوران" : "▶ تدوير المجسم"}</button>
          <button type="button" class="b3d-ctrl" id="b3dResetBtn">↺ إعادة المشهد</button>
        </div>
        <div style="font-size:12px;color:#6ee7b7;font-weight:800;margin-top:4px;">اضغط على أي تركيب لتسليط الضوء عليه:</div>
        <div class="b3d-chips">
          ${state.allParts.map(p => `
            <button type="button" class="b3d-chip ${p.key === state.selectedPart ? "active" : ""}" data-pk="${p.key}">${p.label}</button>
          `).join("")}
        </div>
        <div class="b3d-info-box"><strong>${chosen ? chosen.label : ""}:</strong> ${chosen ? chosen.desc : ""}</div>
      `;

      body.querySelectorAll("[data-swm]").forEach(b => { b.onclick = () => mountPopupModel(b.dataset.swm); });
      body.querySelector("#b3dExpBtn").onclick = () => { state.exploded = !state.exploded; renderHudBody(); };
      body.querySelector("#b3dXrayBtn").onclick = () => { state.xray = !state.xray; applyModelVisuals(); renderHudBody(); };
      body.querySelector("#b3dRotBtn").onclick = () => { state.autoRotate = !state.autoRotate; renderHudBody(); };
      body.querySelector("#b3dResetBtn").onclick = () => {
        state.rotY = -0.08; state.rotX = 0.44; state.camZ = 7.4;
        state.exploded = false; state.xray = false; state.selectedPart = "all";
        applyModelVisuals(); renderHudBody();
      };
      body.querySelectorAll("[data-pk]").forEach(b => {
        b.onclick = () => { state.selectedPart = b.dataset.pk; applyModelVisuals(); renderHudBody(); };
      });
    } else if (state.hudTab === "quiz") {
      const qs = lesson.quiz || [];
      if (!qs.length) {
        body.innerHTML = `<div class="b3d-info-box">لا توجد أسئلة اختيار من متعدد في هذه الصفحة.</div>`;
        return;
      }
      body.innerHTML = qs.map((q, qi) => `
        <div style="padding:10px;border-radius:12px;background:rgba(255,255,255,0.03);border:1px solid rgba(52,211,153,0.16);">
          <div style="font-size:13px;font-weight:800;margin-bottom:8px;line-height:1.6;">${qi + 1}. ${q.question}</div>
          ${(q.options || []).map((op, oi) => `
            <button type="button" class="b3d-quiz-opt" data-qi="${qi}" data-oi="${oi}">${op.text}</button>
          `).join("")}
          <div id="b3dqExp${qi}" style="font-size:12px;color:#6ee7b7;display:none;margin-top:6px;line-height:1.6;"></div>
        </div>
      `).join("");

      body.querySelectorAll(".b3d-quiz-opt").forEach(btn => {
        btn.onclick = () => {
          const qi = Number(btn.dataset.qi), oi = Number(btn.dataset.oi);
          const q = qs[qi];
          const chosen = q.options[oi];
          body.querySelectorAll(`[data-qi="${qi}"]`).forEach((x, idx) => {
            x.classList.remove("ok", "bad");
            if (q.options[idx].correct) x.classList.add("ok");
            else if (idx === oi && !chosen.correct) x.classList.add("bad");
          });
          const exp = document.getElementById(`b3dqExp${qi}`);
          if (exp) { exp.style.display = "block"; exp.textContent = "التعليل: " + (q.explain || ""); }
        };
      });
    } else {
      const terms = Object.entries(lesson.terms || {});
      if (!terms.length) {
        body.innerHTML = `<div class="b3d-info-box">تصفح «وضع القراءة» لعرض كامل تفاصيل هذه الصفحة.</div>`;
        return;
      }
      body.innerHTML = terms.map(([k, v]) => `
        <div class="b3d-info-box" style="margin-bottom:2px;">
          <strong style="color:#6ee7b7;">${k}:</strong> ${v}
        </div>
      `).join("");
    }
  }

  /* ==================== السبورة الحية ==================== */
  let wbCtx = null, wbDrawing = false;
  function syncWhiteboardSize() {
    const c = document.getElementById("b3dWbCanvas");
    if (!c) return;
    c.width = window.innerWidth;
    c.height = window.innerHeight;
    wbCtx = c.getContext("2d");
  }

  function setupWhiteboard() {
    const c = document.getElementById("b3dWbCanvas");
    syncWhiteboardSize();
    c.addEventListener("pointerdown", (e) => {
      if (!state.wbActive || !wbCtx) return;
      wbDrawing = true;
      wbCtx.beginPath();
      wbCtx.moveTo(e.clientX, e.clientY);
    });
    c.addEventListener("pointermove", (e) => {
      if (!wbDrawing || !wbCtx) return;
      wbCtx.lineCap = "round";
      wbCtx.lineJoin = "round";
      if (state.wbTool === "eraser") {
        wbCtx.globalCompositeOperation = "destination-out";
        wbCtx.lineWidth = 24;
      } else {
        wbCtx.globalCompositeOperation = "source-over";
        wbCtx.strokeStyle = state.wbColor;
        wbCtx.lineWidth = 4;
      }
      wbCtx.lineTo(e.clientX, e.clientY);
      wbCtx.stroke();
    });
    const end = () => { wbDrawing = false; };
    c.addEventListener("pointerup", end);
    c.addEventListener("pointercancel", end);
  }

  /* ==================== نافذة وضع القراءة الكامل + المساعد (البحث) ==================== */
  function openReadingModal() {
    const pageObj = state.pages[state.pageIndex];
    if (!pageObj) return;
    const l = pageObj.lesson;
    const modal = document.getElementById("b3dModal");
    const card = document.getElementById("b3dModalCard");

    const clean = (t) => String(t || "").replace(/\[\[(.*?)\]\]/g, '<strong style="color:#6ee7b7;">$1</strong>');
    const secHtml = (l.sections || []).map(sec => `
      <h4 style="color:#38bdf8;margin:16px 0 8px;">${sec.heading}</h4>
      ${(sec.paragraphs || []).map(p => `<p style="line-height:1.85;margin:0 0 10px;">${clean(p)}</p>`).join("")}
      ${(sec.cards || []).length ? `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin:10px 0;">
        ${sec.cards.map(c => `<div style="padding:12px;border-radius:12px;background:rgba(16,185,129,0.08);border:1px solid rgba(52,211,153,0.2);"><strong>${c.icon || ""} ${c.title}</strong><p style="margin:6px 0 0;font-size:13.5px;line-height:1.65;">${clean(c.desc)}</p></div>`).join("")}
      </div>` : ""}
    `).join("");

    const cmpHtml = l.comparison ? `
      <h4 style="color:#fbbf24;margin:18px 0 8px;">📊 ${l.comparison.title}</h4>
      <div style="overflow-x:auto;"><table style="width:100%;border-collapse:collapse;font-size:13.5px;">
        <thead><tr>${l.comparison.headers.map(h => `<th style="border:1px solid rgba(52,211,153,0.25);padding:8px;background:rgba(16,185,129,0.16);">${h}</th>`).join("")}</tr></thead>
        <tbody>${l.comparison.rows.map(r => `<tr>${r.map(c => `<td style="border:1px solid rgba(52,211,153,0.18);padding:8px;">${c}</td>`).join("")}</tr>`).join("")}</tbody>
      </table></div>
    ` : "";

    const qaHtml = (l.qa || []).length ? `
      <h4 style="color:#34d399;margin:18px 0 8px;">✅ حلول أسئلة التقويم</h4>
      ${l.qa.map(item => `<div class="b3d-info-box" style="margin-bottom:8px;"><strong>${item.q}</strong><br>${item.a}</div>`).join("")}
    ` : "";

    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;border-bottom:1px solid rgba(52,211,153,0.2);padding-bottom:12px;">
        <div>
          <span class="b3d-hud-tag">${pageObj.chapterTitle}</span>
          <h3 style="margin:4px 0 0;font-size:20px;color:#fff;">${l.title}</h3>
        </div>
        <button type="button" id="b3dModalClose" class="b3d-pill-btn">✕ إغلاق</button>
      </div>
      <div class="b3d-info-box" style="margin-top:14px;"><strong>الفكرة الرئيسة:</strong> ${l.mainIdea || ""}</div>
      ${secHtml}${cmpHtml}${qaHtml}
    `;
    modal.classList.remove("hidden");
    card.querySelector("#b3dModalClose").onclick = () => modal.classList.add("hidden");
  }

  function openSearchAssistant() {
    const modal = document.getElementById("b3dModal");
    const card = document.getElementById("b3dModalCard");
    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <h3 style="margin:0;color:#38bdf8;">🤖 المساعد · أين أجد...؟</h3>
        <button type="button" id="b3dModalClose" class="b3d-pill-btn">✕ إغلاق</button>
      </div>
      <input type="text" id="b3dSearchIn" class="b3d-search-input" placeholder="ابحث عن أي درس أو مصطلح (مثلاً: ملبيجي، البلازموديوم، القانصة، البريون)...">
      <div id="b3dSearchOut"></div>
    `;
    modal.classList.remove("hidden");
    card.querySelector("#b3dModalClose").onclick = () => modal.classList.add("hidden");

    const input = card.querySelector("#b3dSearchIn");
    const out = card.querySelector("#b3dSearchOut");

    const run = () => {
      const q = input.value.trim().toLowerCase();
      const hits = [];
      state.pages.forEach((p, idx) => {
        const hay = [
          p.chapterTitle, p.lesson.title, p.lesson.mainIdea, p.lesson.examTip,
          ...Object.keys(p.lesson.terms || {}),
          ...Object.values(p.lesson.terms || {})
        ].join(" ").toLowerCase();
        if (!q || hay.includes(q)) hits.push({ p, idx });
      });

      out.innerHTML = hits.slice(0, 12).map(({ p, idx }) => `
        <div class="b3d-search-res" data-jump="${idx}">
          <div style="font-size:11.5px;color:#6ee7b7;font-weight:800;">${p.chapterTitle} · صفحة ${idx + 1}</div>
          <strong style="font-size:14.5px;">${p.lesson.title}</strong>
          <div style="font-size:12.5px;color:#cbd5e1;margin-top:3px;">${(p.lesson.mainIdea || "").slice(0, 115)}...</div>
        </div>
      `).join("") || `<div class="b3d-info-box">لا توجد نتائج مطابقة لـ «${input.value}».</div>`;

      out.querySelectorAll("[data-jump]").forEach(el => {
        el.onclick = () => {
          modal.classList.add("hidden");
          goToPage(Number(el.dataset.jump), 1);
        };
      });
    };
    input.addEventListener("input", run);
    run();
    setTimeout(() => input.focus(), 50);
  }

  /* ==================== بناء واجهة المسرح وربط الأزرار ==================== */
  function buildStageDOM() {
    if (document.getElementById(ROOT_ID)) return;
    const root = document.createElement("div");
    root.id = ROOT_ID;
    root.className = "hidden";
    root.innerHTML = `
      <div id="b3dCanvasHost"></div>
      <canvas id="b3dWbCanvas"></canvas>

      <div class="b3d-topbar">
        <div class="b3d-title-pill">
          <span class="b3d-title-dot"></span>
          <span id="b3dChapterTitle">الفصل الأول</span>
          <span class="b3d-title-sub" id="b3dLessonTitle">جاري التحميل...</span>
        </div>
        <div class="b3d-tools">
          <button type="button" class="b3d-pill-btn" id="b3dHomeBtn">🏠 الرئيسية</button>
          <button type="button" class="b3d-pill-btn" id="b3dChaptersBtn">☰ الفصول</button>
          <button type="button" class="b3d-pill-btn" id="b3dCopyLinkBtn">🔗 رابط الصفحة</button>
          <button type="button" class="b3d-pill-btn" id="b3dReadBtn">📖 وضع القراءة</button>
          <button type="button" class="b3d-pill-btn" id="b3dWbBtn">✏️ سبورة</button>
          <button type="button" class="b3d-pill-btn" id="b3dPresentBtn">🎯 وضع العرض</button>
          <button type="button" class="b3d-pill-btn" id="b3dSnapBtn">📸 وضع التصوير</button>
          <button type="button" class="b3d-pill-btn" id="b3dFullBtn">⛶ ملء الشاشة</button>
        </div>
      </div>

      <div class="b3d-wb-bar hidden" id="b3dWbBar">
        <span style="font-size:12px;font-weight:800;color:#fde047;">السبورة:</span>
        <button type="button" class="b3d-swatch" style="background:#34d399;" data-col="#34d399"></button>
        <button type="button" class="b3d-swatch" style="background:#facc15;" data-col="#facc15"></button>
        <button type="button" class="b3d-swatch" style="background:#f43f5e;" data-col="#f43f5e"></button>
        <button type="button" class="b3d-swatch" style="background:#38bdf8;" data-col="#38bdf8"></button>
        <button type="button" class="b3d-pill-btn" id="b3dWbErase">ممحاة</button>
        <button type="button" class="b3d-pill-btn" id="b3dWbClear">مسح الكل</button>
      </div>

      <aside class="b3d-hud" id="b3dHud">
        <div class="b3d-hud-head">
          <span class="b3d-hud-tag">تجربة ومجسم تفاعلي 3D</span>
          <h4 id="b3dHudTitle">...</h4>
        </div>
        <div class="b3d-hud-tabs">
          <button type="button" class="b3d-htab active" data-htab="controls">المجسم 3D</button>
          <button type="button" class="b3d-htab" data-htab="quiz">اختبر فهمك</button>
          <button type="button" class="b3d-htab" data-htab="terms">المصطلحات</button>
        </div>
        <div class="b3d-hud-body" id="b3dHudBody"></div>
      </aside>

      <aside class="b3d-drawer hidden" id="b3dDrawer"></aside>

      <button type="button" class="b3d-assist-btn" id="b3dAssistBtn">
        <span>🤖</span><span>المساعد · أين أجد...؟</span>
      </button>

      <div class="b3d-bottombar">
        <button type="button" class="b3d-nav-arrow" id="b3dPrevBtn" title="الصفحة السابقة">→</button>
        <select class="b3d-page-select" id="b3dPageSelect"></select>
        <div class="b3d-progress-wrap"><div class="b3d-progress-fill" id="b3dProgressFill"></div></div>
        <span class="b3d-counter" id="b3dCounter">1 / 1</span>
        <button type="button" class="b3d-nav-arrow" id="b3dNextBtn" title="الصفحة التالية">←</button>
      </div>

      <div class="b3d-modal hidden" id="b3dModal">
        <div class="b3d-modal-card" id="b3dModalCard"></div>
      </div>
    `;
    document.body.appendChild(root);
    setupWhiteboard();

    // ربط الأزرار
    document.getElementById("b3dHomeBtn").onclick = closeBookStage;
    document.getElementById("b3dChaptersBtn").onclick = () => {
      document.getElementById("b3dDrawer").classList.toggle("hidden");
    };
    document.getElementById("b3dCopyLinkBtn").onclick = (e) => {
      const l = state.pages[state.pageIndex]?.lesson;
      if (!l) return;
      const url = `${location.origin}${location.pathname}#book/${l.id}`;
      navigator.clipboard?.writeText(url);
      const btn = e.currentTarget;
      const old = btn.textContent;
      btn.textContent = "✓ تم نسخ الرابط";
      setTimeout(() => { btn.textContent = old; }, 1600);
    };
    document.getElementById("b3dReadBtn").onclick = openReadingModal;
    document.getElementById("b3dAssistBtn").onclick = openSearchAssistant;
    document.getElementById("b3dPresentBtn").onclick = (e) => {
      state.presentationMode = !state.presentationMode;
      root.classList.toggle("presentation", state.presentationMode);
      e.currentTarget.classList.toggle("active", state.presentationMode);
    };
    document.getElementById("b3dWbBtn").onclick = (e) => {
      state.wbActive = !state.wbActive;
      e.currentTarget.classList.toggle("active", state.wbActive);
      document.getElementById("b3dWbCanvas").classList.toggle("active", state.wbActive);
      document.getElementById("b3dWbBar").classList.toggle("hidden", !state.wbActive);
    };
    document.querySelectorAll(".b3d-swatch").forEach(sw => {
      sw.onclick = () => { state.wbTool = "pen"; state.wbColor = sw.dataset.col; };
    });
    document.getElementById("b3dWbErase").onclick = () => { state.wbTool = "eraser"; };
    document.getElementById("b3dWbClear").onclick = () => {
      const c = document.getElementById("b3dWbCanvas");
      if (wbCtx) wbCtx.clearRect(0, 0, c.width, c.height);
    };
    document.getElementById("b3dSnapBtn").onclick = () => {
      if (!state.renderer) return;
      state.renderer.render(state.scene, state.camera);
      const a = document.createElement("a");
      a.download = `biology-ksa-book-p${state.pageIndex + 1}.png`;
      a.href = state.renderer.domElement.toDataURL("image/png");
      a.click();
    };
    document.getElementById("b3dFullBtn").onclick = () => {
      if (!document.fullscreenElement) root.requestFullscreen?.();
      else document.exitFullscreen?.();
    };
    document.getElementById("b3dPrevBtn").onclick = () => {
      if (state.pageIndex > 0) goToPage(state.pageIndex - 1, -1);
    };
    document.getElementById("b3dNextBtn").onclick = () => {
      if (state.pageIndex < state.pages.length - 1) goToPage(state.pageIndex + 1, 1);
    };
    document.getElementById("b3dPageSelect").onchange = (e) => {
      const next = Number(e.target.value);
      goToPage(next, next >= state.pageIndex ? 1 : -1);
    };
    document.querySelectorAll(".b3d-htab").forEach(b => {
      b.onclick = () => { state.hudTab = b.dataset.htab; renderHudBody(); };
    });
    document.getElementById("b3dModal").onclick = (e) => {
      if (e.target.id === "b3dModal") e.target.classList.add("hidden");
    };

    state.keyHandler = (e) => {
      if (!state.isOpen) return;
      if (e.key === "ArrowLeft" && state.pageIndex < state.pages.length - 1) goToPage(state.pageIndex + 1, 1);
      if (e.key === "ArrowRight" && state.pageIndex > 0) goToPage(state.pageIndex - 1, -1);
      if (e.key === "Escape") {
        const m = document.getElementById("b3dModal");
        if (m && !m.classList.contains("hidden")) m.classList.add("hidden");
        else closeBookStage();
      }
    };
    window.addEventListener("keydown", state.keyHandler);
  }

  function populateMenus() {
    const sel = document.getElementById("b3dPageSelect");
    const drawer = document.getElementById("b3dDrawer");
    sel.innerHTML = state.pages.map((p, i) => `<option value="${i}">${p.lesson.title} — (${p.chapterTitle})</option>`).join("");

    let globalIdx = 0;
    drawer.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <strong style="color:#fff;">فهرس كتاب أحياء ١</strong>
        <button type="button" id="b3dCloseDrawer" class="b3d-pill-btn" style="padding:4px 10px;">✕</button>
      </div>
      ${state.chapters.map(ch => `
        <div class="b3d-ch-title">${ch.title}</div>
        ${(ch.lessons || []).map(l => {
          const idx = globalIdx++;
          return `<button type="button" class="b3d-ch-item" data-pidx="${idx}">${l.title}</button>`;
        }).join("")}
      `).join("")}
    `;
    drawer.querySelector("#b3dCloseDrawer").onclick = () => drawer.classList.add("hidden");
    drawer.querySelectorAll(".b3d-ch-item").forEach(btn => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.pidx);
        drawer.classList.add("hidden");
        goToPage(idx, idx >= state.pageIndex ? 1 : -1);
      };
    });
  }

  async function openBookStage(lessonId) {
    injectStyles();
    buildStageDOM();
    await loadBookData();
    populateMenus();

    const root = document.getElementById(ROOT_ID);
    root.classList.remove("hidden");
    state.isOpen = true;

    if (!state.renderer) initThreeStage();
    else state.resizeHandler?.();

    let startIdx = 0;
    if (lessonId) {
      const found = state.pages.findIndex(p => p.lesson.id === lessonId);
      if (found >= 0) startIdx = found;
    } else {
      const m = (location.hash || "").match(/lesson\/[^/]+\/([^/?#]+)/i);
      if (m) {
        const found = state.pages.findIndex(p => p.lesson.id === decodeURIComponent(m[1]));
        if (found >= 0) startIdx = found;
      }
    }
    goToPage(startIdx, 0);
  }

  function closeBookStage() {
    const root = document.getElementById(ROOT_ID);
    if (root) root.classList.add("hidden");
    state.isOpen = false;
    if (document.fullscreenElement) document.exitFullscreen?.();
  }

  function mountLauncher() {
    injectStyles();
    if (!document.getElementById("b3dLauncherBtn")) {
      const btn = document.createElement("button");
      btn.id = "b3dLauncherBtn";
      btn.type = "button";
      btn.className = "b3d-launch-btn";
      btn.innerHTML = `<span>📖</span><span>الكتاب التفاعلي 3D</span>`;
      btn.onclick = () => openBookStage();
      document.body.appendChild(btn);
    }
    const hm = (location.hash || "").match(/^#book\/([^/?#]+)/i);
    if (hm) openBookStage(decodeURIComponent(hm[1]));
  }

  window.openBioBook3D = openBookStage;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountLauncher);
  else mountLauncher();
})();