/**
 * استوديو الأشكال العلمية المهمة + التجارب التفاعلية المخصصة لكل درس
 * - يعمل تلقائياً مع تصميم المنصة (الوضع الليلي والنهاري) بدون تعديل app.js
 */
(() => {
  const LAB_STYLE_ID = "bio-pro-labs-css";
  const STUDIO_ID = "bioProLabStudio";
  const LIGHTBOX_ID = "bioFigureLightbox";

  function injectLabStyles() {
    if (document.getElementById(LAB_STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = LAB_STYLE_ID;
    style.textContent = `
      #${STUDIO_ID} {
        direction: rtl;
        text-align: right;
        margin-top: 20px;
        display: flex;
        flex-direction: column;
        gap: 20px;
        font-family: inherit;
      }
      .blab-card {
        background: var(--surface, rgba(10, 32, 27, 0.88));
        border: 1px solid var(--border, rgba(52, 211, 153, 0.24));
        border-radius: 20px;
        padding: 20px;
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.12);
      }
      [data-theme="light"] .blab-card {
        background: #ffffff;
        border-color: rgba(5, 150, 105, 0.2);
        box-shadow: 0 10px 28px rgba(6, 56, 42, 0.06);
      }
      .blab-head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        margin-bottom: 14px;
      }
      .blab-badge {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 12px;
        font-weight: 800;
        padding: 4px 12px;
        border-radius: 999px;
        background: rgba(16, 185, 129, 0.14);
        color: #10b981;
      }
      .blab-head h3 {
        font-size: 18px;
        margin: 4px 0 0;
        color: var(--text, #ecfdf5);
      }
      [data-theme="light"] .blab-head h3 { color: #09221b; }
      .blab-sub {
        font-size: 14px;
        color: var(--muted, #8fb4a7);
        margin: 0 0 16px;
        line-height: 1.7;
      }
      [data-theme="light"] .blab-sub { color: #4b6d62; }

      /* شبكة الأشكال العلمية */
      .blab-fig-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
        gap: 14px;
      }
      .blab-fig {
        background: rgba(16, 185, 129, 0.05);
        border: 1px solid rgba(52, 211, 153, 0.22);
        border-radius: 16px;
        overflow: hidden;
        cursor: zoom-in;
        transition: transform 0.2s ease, border-color 0.2s ease;
        display: flex;
        flex-direction: column;
      }
      .blab-fig:hover {
        transform: translateY(-3px);
        border-color: #10b981;
      }
      .blab-fig-art {
        background: radial-gradient(circle at center, #0d2f27 0%, #051612 100%);
        padding: 12px;
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 185px;
      }
      .blab-fig-art svg {
        width: 100%;
        height: auto;
        max-height: 205px;
        display: block;
      }
      .blab-fig-cap {
        padding: 12px 14px;
        flex: 1;
      }
      .blab-fig-ref {
        font-size: 11.5px;
        font-weight: 800;
        color: #10b981;
        display: block;
        margin-bottom: 3px;
      }
      .blab-fig-cap strong {
        display: block;
        font-size: 14.5px;
        margin-bottom: 4px;
        color: var(--text, #ecfdf5);
      }
      [data-theme="light"] .blab-fig-cap strong { color: #09221b; }
      .blab-fig-cap p {
        font-size: 13px;
        margin: 0;
        color: var(--muted, #8fb4a7);
        line-height: 1.6;
      }
      [data-theme="light"] .blab-fig-cap p { color: #4b6d62; }

      /* عناصر التجارب التفاعلية */
      .blab-controls {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-bottom: 14px;
      }
      .blab-btn {
        appearance: none;
        background: rgba(16, 185, 129, 0.1);
        color: var(--text, #ecfdf5);
        border: 1px solid rgba(52, 211, 153, 0.28);
        border-radius: 11px;
        padding: 8px 14px;
        font-family: inherit;
        font-size: 13.5px;
        font-weight: 700;
        cursor: pointer;
        transition: all 0.2s ease;
      }
      [data-theme="light"] .blab-btn { color: #09221b; }
      .blab-btn:hover { border-color: #10b981; background: rgba(16, 185, 129, 0.2); }
      .blab-btn.active {
        background: linear-gradient(135deg, #10b981, #059669);
        color: #ffffff !important;
        border-color: #34d399;
      }
      .blab-btn.ok { background: rgba(16, 185, 129, 0.22); border-color: #10b981; color: #10b981; }
      .blab-btn.bad { background: rgba(239, 68, 68, 0.18); border-color: #ef4444; color: #ef4444; }

      .blab-slider-row { margin-bottom: 14px; }
      .blab-slider-row label {
        display: flex;
        justify-content: space-between;
        font-size: 14.5px;
        font-weight: 700;
        margin-bottom: 6px;
        color: var(--text, #ecfdf5);
      }
      [data-theme="light"] .blab-slider-row label { color: #09221b; }
      .blab-slider { width: 100%; accent-color: #10b981; cursor: pointer; height: 8px; }

      .blab-grid-2 {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 14px;
        margin: 14px 0;
      }
      .blab-box {
        background: rgba(16, 185, 129, 0.06);
        border: 1px solid rgba(52, 211, 153, 0.2);
        border-radius: 14px;
        padding: 14px;
      }
      .blab-metrics {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(135px, 1fr));
        gap: 10px;
        margin: 12px 0;
      }
      .blab-metric {
        background: rgba(16, 185, 129, 0.07);
        border: 1px solid rgba(52, 211, 153, 0.18);
        border-radius: 12px;
        padding: 11px;
        text-align: center;
      }
      .blab-metric span { display: block; font-size: 12px; color: var(--muted, #8fb4a7); }
      [data-theme="light"] .blab-metric span { color: #4b6d62; }
      .blab-metric strong { font-size: 17.5px; color: #10b981; }

      .blab-note {
        padding: 12px 15px;
        border-radius: 12px;
        background: rgba(16, 185, 129, 0.09);
        border-right: 4px solid #10b981;
        font-size: 14.5px;
        line-height: 1.75;
        color: var(--text, #ecfdf5);
      }
      [data-theme="light"] .blab-note { color: #09221b; }

      .blab-bars { display: flex; align-items: flex-end; justify-content: space-around; height: 135px; padding: 10px 8px 0; }
      .blab-bar-col { display: flex; flex-direction: column; align-items: center; gap: 6px; width: 42%; }
      .blab-bar { width: 52px; border-radius: 10px 10px 4px 4px; transition: height 0.35s ease; }

      /* نافذة تكبير الأشكال */
      #${LIGHTBOX_ID} {
        position: fixed;
        inset: 0;
        z-index: 150;
        background: rgba(2, 12, 9, 0.82);
        backdrop-filter: blur(8px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 18px;
        direction: rtl;
      }
      #${LIGHTBOX_ID}.hidden { display: none !important; }
      .blab-lb-box {
        width: 100%;
        max-width: 720px;
        background: #081c17;
        color: #ecfdf5;
        border: 1px solid rgba(52, 211, 153, 0.35);
        border-radius: 22px;
        padding: 20px;
        box-shadow: 0 24px 60px rgba(0,0,0,0.5);
      }
      .blab-lb-art {
        background: radial-gradient(circle at center, #0e382e 0%, #04130f 100%);
        border-radius: 16px;
        padding: 16px;
        margin: 12px 0;
      }
      .blab-lb-art svg { width: 100%; height: auto; max-height: 360px; display: block; }
    `;
    document.head.appendChild(style);
  }

  /* ==================== مكتبة الأشكال العلمية المهمة (SVG دقيقة للكتاب) ==================== */
  const FIGURES = {
    adaptLeaves: {
      ref: "الشكل ١-٧ · ص 18",
      title: "تكيف الأوراق: الغابة المطيرة مقابل الصحراء",
      desc: "الورقة ذات القمة الناقطة تسرّع انزلاق الماء لمنع الفطريات، بينما تحوّرت أوراق الصبار لأشواك ويقوم ساق نبات الرتم بالبناء الضوئي لتقليل النتح.",
      svg: `<svg viewBox="0 0 420 210" xmlns="http://www.w3.org/2000/svg">
        <rect x="8" y="8" width="194" height="194" rx="14" fill="#092922" stroke="#10b981" stroke-opacity="0.35"/>
        <text x="105" y="28" fill="#6ee7b7" font-size="13" font-weight="700" text-anchor="middle">الغابة المطيرة (القمة الناقطة)</text>
        <path d="M105 45 C148 65 152 115 112 146 C108 158 105 168 105 174 C105 168 102 158 98 146 C58 115 62 65 105 45 Z" fill="#10b981" fill-opacity="0.85" stroke="#a7f3d0" stroke-width="2"/>
        <line x1="105" y1="50" x2="105" y2="162" stroke="#064e3b" stroke-width="2"/>
        <circle cx="96" cy="95" r="4" fill="#38bdf8"/>
        <circle cx="114" cy="118" r="4.5" fill="#38bdf8"/>
        <path d="M105 177 Q111 187 105 191 Q99 187 105 177 Z" fill="#38bdf8"/>
        <text x="105" y="198" fill="#a7f3d0" font-size="10.5" text-anchor="middle">ينزلق الماء سريعاً فتبقى جافة</text>

        <rect x="218" y="8" width="194" height="194" rx="14" fill="#231c0d" stroke="#f59e0b" stroke-opacity="0.4"/>
        <text x="315" y="28" fill="#fcd34d" font-size="13" font-weight="700" text-anchor="middle">البيئة الصحراوية (أشواك وجذور)</text>
        <rect x="297" y="54" width="36" height="92" rx="18" fill="#15803d" stroke="#4ade80" stroke-width="2"/>
        <path d="M297 72 L285 65 M297 92 L283 89 M297 112 L285 115 M333 75 L346 68 M333 98 L347 96 M333 118 L345 122" stroke="#fde68a" stroke-width="2.2" stroke-linecap="round"/>
        <line x1="234" y1="146" x2="396" y2="146" stroke="#d97706" stroke-width="2"/>
        <path d="M315 146 Q295 162 252 174 M315 146 Q315 166 312 184 M315 146 Q340 162 380 174" fill="none" stroke="#f59e0b" stroke-width="2.2"/>
        <text x="315" y="198" fill="#fde68a" font-size="10.5" text-anchor="middle">أشواك لتقليل النتح + جذور ممتدة</text>
      </svg>`
    },
    organization: {
      ref: "الخصائص الحيوية · ص 14",
      title: "مستويات التعضّي (التنظيم في المخلوقات الحية)",
      desc: "تنتظم تراكيب المخلوق الحي بتدرج متكامل يبدأ من الذرات والجزيئات فالخلايا المتخصصة والأنسجة والأعضاء والأجهزة.",
      svg: `<svg viewBox="0 0 420 200" xmlns="http://www.w3.org/2000/svg">
        <defs><marker id="arr" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#34d399"/></marker></defs>
        <rect x="330" y="65" width="76" height="68" rx="12" fill="#0f3f33" stroke="#34d399"/>
        <circle cx="368" cy="90" r="10" fill="#38bdf8"/><circle cx="358" cy="100" r="5" fill="#fbbf24"/>
        <text x="368" y="124" fill="#ecfdf5" font-size="11.5" font-weight="700" text-anchor="middle">ذرات وجزيئات</text>

        <line x1="328" y1="99" x2="313" y2="99" stroke="#34d399" stroke-width="2" marker-end="url(#arr)"/>
        <rect x="234" y="65" width="74" height="68" rx="12" fill="#0f3f33" stroke="#34d399"/>
        <circle cx="271" cy="92" r="15" fill="#10b981" fill-opacity="0.35" stroke="#34d399"/>
        <circle cx="271" cy="92" r="6" fill="#a855f7"/>
        <text x="271" y="124" fill="#ecfdf5" font-size="12" font-weight="700" text-anchor="middle">خلية</text>

        <line x1="232" y1="99" x2="217" y2="99" stroke="#34d399" stroke-width="2" marker-end="url(#arr)"/>
        <rect x="138" y="65" width="74" height="68" rx="12" fill="#0f3f33" stroke="#34d399"/>
        <rect x="155" y="78" width="14" height="14" rx="3" fill="#22d3ee"/><rect x="172" y="78" width="14" height="14" rx="3" fill="#22d3ee"/>
        <rect x="155" y="95" width="14" height="14" rx="3" fill="#22d3ee"/><rect x="172" y="95" width="14" height="14" rx="3" fill="#22d3ee"/>
        <text x="175" y="124" fill="#ecfdf5" font-size="12" font-weight="700" text-anchor="middle">نسيج</text>

        <line x1="136" y1="99" x2="121" y2="99" stroke="#34d399" stroke-width="2" marker-end="url(#arr)"/>
        <rect x="18" y="65" width="98" height="68" rx="12" fill="#10b981" fill-opacity="0.22" stroke="#10b981" stroke-width="2"/>
        <path d="M67 82 C61 74 50 78 52 88 C54 97 67 104 67 104 C67 104 80 97 82 88 C84 78 73 74 67 82 Z" fill="#f43f5e"/>
        <text x="67" y="124" fill="#ecfdf5" font-size="11.5" font-weight="700" text-anchor="middle">عضو ← جهاز</text>
        <text x="210" y="34" fill="#6ee7b7" font-size="13.5" font-weight="800" text-anchor="middle">تدرج التنظيم الحيوي من الأبسط إلى الأعقد</text>
        <text x="210" y="170" fill="#a7f3d0" font-size="11.5" text-anchor="middle">تعمل الأجهزة معاً بتكامل دقيق لضمان بقاء المخلوق الحي</text>
      </svg>`
    },
    batLimbs: {
      ref: "الشكل ١-٩ · ص 20",
      title: "مقارنة عظام الأطراف: الإنسان والخفاش والطائر",
      desc: "أثبت البحث التشريحي أن عظام جناح الخفاش (إبهام + 4 أصابع ممتدة) أقرب إلى ذراع الإنسان منها إلى جناح الطائر، فصُنّف الخفاش مع الثدييات.",
      svg: `<svg viewBox="0 0 420 215" xmlns="http://www.w3.org/2000/svg">
        <text x="210" y="22" fill="#6ee7b7" font-size="13" font-weight="800" text-anchor="middle">تشابه التركيب العظمي (الوردي: العضد · الأخضر: الساعد · البنفسجي: الأصابع)</text>
        <!-- ذراع الإنسان -->
        <rect x="10" y="34" width="126" height="170" rx="12" fill="#0b2922" stroke="#34d399" stroke-opacity="0.3"/>
        <text x="73" y="54" fill="#ecfdf5" font-size="12.5" font-weight="700" text-anchor="middle">ذراع الإنسان</text>
        <line x1="73" y1="68" x2="73" y2="104" stroke="#f472b6" stroke-width="8" stroke-linecap="round"/>
        <line x1="68" y1="108" x2="68" y2="142" stroke="#4ade80" stroke-width="5" stroke-linecap="round"/>
        <line x1="78" y1="108" x2="78" y2="142" stroke="#4ade80" stroke-width="5" stroke-linecap="round"/>
        <path d="M55 154 L46 144 M64 150 L62 178 M71 150 L71 182 M78 150 L79 180 M85 150 L88 174" stroke="#c084fc" stroke-width="4" stroke-linecap="round"/>
        <text x="73" y="197" fill="#c4b5fd" font-size="11" text-anchor="middle">إبهام + 4 أصابع</text>

        <!-- جناح الخفاش -->
        <rect x="147" y="34" width="126" height="170" rx="12" fill="#132530" stroke="#22d3ee" stroke-opacity="0.5"/>
        <text x="210" y="54" fill="#67e8f9" font-size="12.5" font-weight="700" text-anchor="middle">جناح الخفاش</text>
        <path d="M180 124 Q165 170 262 162 Q248 115 210 112 Z" fill="#64748b" fill-opacity="0.35"/>
        <line x1="175" y1="74" x2="195" y2="105" stroke="#f472b6" stroke-width="6" stroke-linecap="round"/>
        <line x1="195" y1="105" x2="212" y2="122" stroke="#4ade80" stroke-width="5" stroke-linecap="round"/>
        <path d="M212 122 L214 106 M212 122 L258 128 M212 122 L252 148 M212 122 L236 164 M212 122 L212 168" stroke="#c084fc" stroke-width="3.2" stroke-linecap="round"/>
        <text x="210" y="197" fill="#67e8f9" font-size="11" font-weight="700" text-anchor="middle">إبهام + 4 أصابع (ثديي)</text>

        <!-- جناح الطائر -->
        <rect x="284" y="34" width="126" height="170" rx="12" fill="#0b2922" stroke="#34d399" stroke-opacity="0.3"/>
        <text x="347" y="54" fill="#ecfdf5" font-size="12.5" font-weight="700" text-anchor="middle">جناح الطائر</text>
        <path d="M300 132 Q348 175 400 120 Q365 100 315 105 Z" fill="#94a3b8" fill-opacity="0.28"/>
        <line x1="305" y1="92" x2="332" y2="112" stroke="#f472b6" stroke-width="7" stroke-linecap="round"/>
        <line x1="332" y1="112" x2="365" y2="115" stroke="#4ade80" stroke-width="5" stroke-linecap="round"/>
        <path d="M365 115 L378 103 M365 115 L396 116 M365 115 L390 126" stroke="#c084fc" stroke-width="4" stroke-linecap="round"/>
        <text x="347" y="197" fill="#fde68a" font-size="11" text-anchor="middle">إصبع + إصبعان ملتحمان</text>
      </svg>`
    },
    sciMethod: {
      ref: "الشكل ١-١١ · ص 24",
      title: "مخطط خطوات الطرائق العلمية",
      desc: "مسار منظم يبدأ بالملاحظة وطرح الأسئلة ثم صياغة الفرضية واختبارها بالتجربة؛ فإن دُعمت تُقبل وتُكرر، وإلا تُصاغ فرضية جديدة.",
      svg: `<svg viewBox="0 0 420 205" xmlns="http://www.w3.org/2000/svg">
        <rect x="135" y="10" width="150" height="32" rx="9" fill="#0f3f33" stroke="#34d399"/>
        <text x="210" y="30" fill="#ecfdf5" font-size="12" font-weight="700" text-anchor="middle">1. ملاحظة وطرح أسئلة</text>
        <line x1="210" y1="42" x2="210" y2="56" stroke="#34d399" stroke-width="2"/>

        <rect x="135" y="56" width="150" height="32" rx="9" fill="#0e3a4a" stroke="#22d3ee"/>
        <text x="210" y="76" fill="#ecfdf5" font-size="12" font-weight="700" text-anchor="middle">2. صياغة فرضية قابلة للاختبار</text>
        <line x1="210" y1="88" x2="210" y2="102" stroke="#22d3ee" stroke-width="2"/>

        <rect x="120" y="102" width="180" height="32" rx="9" fill="#2d1e46" stroke="#a855f7"/>
        <text x="210" y="122" fill="#ecfdf5" font-size="12" font-weight="700" text-anchor="middle">3. تصميم تجربة وجمع وتحليل البيانات</text>

        <path d="M165 134 L105 154 M255 134 L315 154" stroke="#94a3b8" stroke-width="2"/>
        <rect x="16" y="154" width="174" height="40" rx="10" fill="#064e3b" stroke="#10b981"/>
        <text x="103" y="172" fill="#6ee7b7" font-size="11.5" font-weight="700" text-anchor="middle">النتائج تدعم الفرضية ✓</text>
        <text x="103" y="187" fill="#d1fae5" font-size="10.5" text-anchor="middle">إعادة التجربة ونشر التقرير</text>

        <rect x="230" y="154" width="174" height="40" rx="10" fill="#451a03" stroke="#f59e0b"/>
        <text x="317" y="172" fill="#fcd34d" font-size="11.5" font-weight="700" text-anchor="middle">النتائج لا تدعم الفرضية ↺</text>
        <text x="317" y="187" fill="#fef3c7" font-size="10.5" text-anchor="middle">تعديل واختبار فرضية جديدة</text>
      </svg>`
    },
    homeoCurve: {
      ref: "تقويم الفصل ١ · ص 33",
      title: "منحنى الاتزان الداخلي وآليات التصحيح",
      desc: "عندما يتعرض الجسم لجهد يرفعه أو يخفضه عن خط «البيئة المثلى»، تعمل آليات التصحيح تلقائياً لإعادته للاستقرار.",
      svg: `<svg viewBox="0 0 420 200" xmlns="http://www.w3.org/2000/svg">
        <line x1="35" y1="100" x2="395" y2="100" stroke="#6ee7b7" stroke-width="2" stroke-dasharray="6 5"/>
        <text x="385" y="92" fill="#6ee7b7" font-size="11.5" font-weight="700" text-anchor="end">خط البيئة المثلى (0)</text>
        <path d="M40 100 Q90 160 140 100 T250 100 T360 100" fill="none" stroke="#f43f5e" stroke-width="3.5"/>
        <circle cx="90" cy="130" r="5" fill="#fbbf24"/>
        <text x="90" y="158" fill="#fcd34d" font-size="11" font-weight="700" text-anchor="middle">آلية تصحيح (رفع)</text>
        <circle cx="195" cy="70" r="5" fill="#fbbf24"/>
        <text x="195" y="45" fill="#fcd34d" font-size="11" font-weight="700" text-anchor="middle">آلية تصحيح (خفض)</text>
        <text x="210" y="20" fill="#ecfdf5" font-size="13" font-weight="800" text-anchor="middle">سؤال التقويم س3: العنوان المناسب هو «الاتزان الداخلي»</text>
        <text x="305" y="158" fill="#a7f3d0" font-size="11" text-anchor="middle">العودة إلى البيئة المثلى</text>
      </svg>`
    },
    dnaPrint: {
      ref: "الشكل ١-١٠ · ص 23",
      title: "تحليل بصمة DNA في الطب الشرعي",
      desc: "يُقارن شريط DNA الموجود في مسرح الجريمة بعينات المشتبه بهم؛ وعدم التطابق يبرئ المتهم بشكل قاطع.",
      svg: `<svg viewBox="0 0 420 200" xmlns="http://www.w3.org/2000/svg">
        <text x="210" y="22" fill="#6ee7b7" font-size="13" font-weight="800" text-anchor="middle">مطابقة أشرطة DNA في الطب الشرعي</text>
        <g font-size="11" font-weight="700" text-anchor="middle">
          <rect x="28" y="34" width="78" height="145" rx="8" fill="#062820" stroke="#22d3ee" stroke-width="1.8"/>
          <text x="67" y="52" fill="#67e8f9">عينة الموقع</text>
          <rect x="44" y="66" width="46" height="7" rx="2" fill="#34d399"/>
          <rect x="44" y="92" width="46" height="9" rx="2" fill="#34d399"/>
          <rect x="44" y="128" width="46" height="6" rx="2" fill="#34d399"/>
          <rect x="44" y="152" width="46" height="8" rx="2" fill="#34d399"/>

          <rect x="122" y="34" width="78" height="145" rx="8" fill="#0b241d" stroke="#475569"/>
          <text x="161" y="52" fill="#cbd5e1">مشتبه 1</text>
          <rect x="138" y="76" width="46" height="7" rx="2" fill="#94a3b8"/>
          <rect x="138" y="110" width="46" height="9" rx="2" fill="#94a3b8"/>
          <rect x="138" y="148" width="46" height="6" rx="2" fill="#94a3b8"/>

          <rect x="216" y="34" width="78" height="145" rx="8" fill="#063326" stroke="#10b981" stroke-width="2"/>
          <text x="255" y="52" fill="#6ee7b7">مشتبه 2 ✓</text>
          <rect x="232" y="66" width="46" height="7" rx="2" fill="#10b981"/>
          <rect x="232" y="92" width="46" height="9" rx="2" fill="#10b981"/>
          <rect x="232" y="128" width="46" height="6" rx="2" fill="#10b981"/>
          <rect x="232" y="152" width="46" height="8" rx="2" fill="#10b981"/>

          <rect x="310" y="34" width="78" height="145" rx="8" fill="#0b241d" stroke="#475569"/>
          <text x="349" y="52" fill="#cbd5e1">مشتبه 3</text>
          <rect x="326" y="66" width="46" height="7" rx="2" fill="#94a3b8"/>
          <rect x="326" y="116" width="46" height="8" rx="2" fill="#94a3b8"/>
          <rect x="326" y="158" width="46" height="6" rx="2" fill="#94a3b8"/>
        </g>
        <text x="210" y="195" fill="#a7f3d0" font-size="11" text-anchor="middle">تطابق كامل بين عينة الموقع والمشتبه 2، وتبرئة 1 و 3</text>
      </svg>`
    },
    taxHierarchy: {
      ref: "الشكل ٢-٤ · ص 42",
      title: "هرم مستويات التصنيف الثمانية للدببة",
      desc: "يتفق الدب الأمريكي الأسود والدب الآسيوي الأسود في 7 مصنفات كاملة ويختلفان فقط في النوع.",
      svg: `<svg viewBox="0 0 420 220" xmlns="http://www.w3.org/2000/svg" font-size="11" font-weight="700" text-anchor="middle">
        <rect x="18" y="186" width="384" height="24" rx="6" fill="#ca8a04"/><text x="210" y="202" fill="#fff">1. فوق المملكة: حقيقية النوى (Eukarya)</text>
        <rect x="36" y="160" width="348" height="24" rx="6" fill="#d97706"/><text x="210" y="176" fill="#fff">2. المملكة: الحيوانية (Animalia)</text>
        <rect x="54" y="134" width="312" height="24" rx="6" fill="#ea580c"/><text x="210" y="150" fill="#fff">3. الشعبة: الحبليات (Chordata)</text>
        <rect x="72" y="108" width="276" height="24" rx="6" fill="#dc2626"/><text x="210" y="124" fill="#fff">4. الطائفة: الثدييات (Mammalia)</text>
        <rect x="90" y="82" width="240" height="24" rx="6" fill="#db2777"/><text x="210" y="98" fill="#fff">5. الرتبة: آكلات اللحوم (Carnivora)</text>
        <rect x="108" y="56" width="204" height="24" rx="6" fill="#9333ea"/><text x="210" y="72" fill="#fff">6. الفصيلة: الدبية (Ursidae)</text>
        <rect x="126" y="30" width="168" height="24" rx="6" fill="#2563eb"/><text x="210" y="46" fill="#fff">7. الجنس: دب (Ursus)</text>
        <rect x="142" y="4" width="136" height="24" rx="6" fill="#059669"/><text x="210" y="20" fill="#fff">8. النوع: americanus / thibetanus</text>
      </svg>`
    },
    aristotleVsLinnaeus: {
      ref: "الجدول ٢-١ والشكل ٢-١ · ص 39",
      title: "كيف طوّر لينيوس تصنيف أرسطو؟",
      desc: "أرسطو قسم الكائنات بأسس بسيطة (دم أحمر وبيئة)، فجاء لينيوس ووسعها لنظام علمي يعتمد الشكل والسلوك والتسمية الثنائية.",
      svg: `<svg viewBox="0 0 420 195" xmlns="http://www.w3.org/2000/svg">
        <rect x="218" y="12" width="192" height="172" rx="14" fill="#281d0b" stroke="#f59e0b" stroke-opacity="0.5"/>
        <text x="314" y="34" fill="#fcd34d" font-size="13" font-weight="800" text-anchor="middle">نظام أرسطو (قديم)</text>
        <rect x="232" y="48" width="164" height="44" rx="8" fill="#3f2d11"/><text x="314" y="66" fill="#fef3c7" font-size="11.5" font-weight="700" text-anchor="middle">النباتات: أعشاب · شجيرات · أشجار</text><text x="314" y="83" fill="#fde68a" font-size="10.5" text-anchor="middle">(البنفسج · العليق · النخيل)</text>
        <rect x="232" y="100" width="164" height="44" rx="8" fill="#3f2d11"/><text x="314" y="118" fill="#fef3c7" font-size="11.5" font-weight="700" text-anchor="middle">الحيوانات: يابسة · ماء · هواء</text><text x="314" y="135" fill="#fde68a" font-size="10.5" text-anchor="middle">القصور: لم يستوعب الضفدع</text>
        <text x="314" y="168" fill="#fbbf24" font-size="10.5" text-anchor="middle">بلا تسمية علمية موحدة</text>

        <rect x="10" y="12" width="192" height="172" rx="14" fill="#082e24" stroke="#10b981" stroke-opacity="0.65"/>
        <text x="106" y="34" fill="#6ee7b7" font-size="13" font-weight="800" text-anchor="middle">نظام لينيوس (علمي)</text>
        <rect x="24" y="48" width="164" height="44" rx="8" fill="#0d4234"/><text x="106" y="66" fill="#ecfdf5" font-size="11.5" font-weight="700" text-anchor="middle">الطيور حسب السلوك والبيئة</text><text x="106" y="83" fill="#a7f3d0" font-size="10.5" text-anchor="middle">العُقاب · مالك الحزين · طائر الأرز</text>
        <rect x="24" y="100" width="164" height="44" rx="8" fill="#0d4234"/><text x="106" y="118" fill="#ecfdf5" font-size="11.5" font-weight="700" text-anchor="middle">التسمية الثنائية باللاتينية</text><text x="106" y="135" fill="#a7f3d0" font-size="10.5" text-anchor="middle">الجنس + النوع (Ursus americanus)</text>
        <text x="106" y="168" fill="#34d399" font-size="10.5" font-weight="700" text-anchor="middle">مستمر ومعتمد حتى اليوم ✓</text>
      </svg>`
    },
    cellWalls: {
      ref: "الجدول ٢-٢ · ص 53",
      title: "خريطة الجدار الخلوي الفاصلة بين الممالك الست",
      desc: "أهم مفتاح للاختبارات: يحدد نوع الجدار الخلوي ومادته الكيميائية المملكة التي ينتمي إليها المخلوق الحي بدقة.",
      svg: `<svg viewBox="0 0 420 205" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <text x="210" y="22" fill="#6ee7b7" font-size="13" font-weight="800">المادة الكيميائية للجدار الخلوي في الممالك الست</text>
        <rect x="14" y="36" width="124" height="72" rx="12" fill="#2c1d0a" stroke="#f59e0b"/><text x="76" y="60" fill="#fcd34d" font-size="12.5">البكتيريا</text><text x="76" y="82" fill="#fef3c7" font-size="11">ببتيدوجلايكان</text><text x="76" y="98" fill="#fde68a" font-size="10">(بدائية النوى)</text>
        <rect x="148" y="36" width="124" height="72" rx="12" fill="#2a162b" stroke="#e879f9"/><text x="210" y="60" fill="#f0abfc" font-size="12.5">البدائيات</text><text x="210" y="82" fill="#fae8ff" font-size="11">دون ببتيدوجلايكان</text><text x="210" y="98" fill="#f5d0fe" font-size="10">(ظروف قاسية)</text>
        <rect x="282" y="36" width="124" height="72" rx="12" fill="#0d2a3d" stroke="#38bdf8"/><text x="344" y="60" fill="#7dd3fc" font-size="12.5">الطلائعيات</text><text x="344" y="82" fill="#e0f2fe" font-size="11">بعضها سيليلوز</text><text x="344" y="98" fill="#bae6fd" font-size="10">(بلا أعضاء)</text>

        <rect x="14" y="120" width="124" height="72" rx="12" fill="#251a3d" stroke="#a855f7"/><text x="76" y="144" fill="#d8b4fe" font-size="12.5">الفطريات</text><text x="76" y="166" fill="#f3e8ff" font-size="11">كايتين قاسٍ</text><text x="76" y="182" fill="#e9d5ff" font-size="10">(خيوط فطرية)</text>
        <rect x="148" y="120" width="124" height="72" rx="12" fill="#073123" stroke="#22c55e"/><text x="210" y="144" fill="#86efac" font-size="12.5">النباتات</text><text x="210" y="166" fill="#dcfce7" font-size="11">سيليلوز</text><text x="210" y="182" fill="#bbf7d0" font-size="10">(أنسجة وأعضاء)</text>
        <rect x="282" y="120" width="124" height="72" rx="12" fill="#3b121c" stroke="#f43f5e"/><text x="344" y="144" fill="#fda4af" font-size="12.5">الحيوانات</text><text x="344" y="166" fill="#ffe4e6" font-size="11">لا يوجد جدار خلوي</text><text x="344" y="182" fill="#fecdd3" font-size="10">(أنسجة وأجهزة)</text>
      </svg>`
    },
    threeDomains: {
      ref: "ممالك الحياة الست · ص 50 – 51",
      title: "شجرة فوق الممالك الثلاث والممالك الست",
      desc: "النظام الحديث (1990م): فوق مملكتان لبدائيات النوى، وفوق مملكة حقيقية النوى التي تضم 4 ممالك، مع استثناء الفيروسات.",
      svg: `<svg viewBox="0 0 420 200" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <rect x="130" y="10" width="160" height="28" rx="9" fill="#0f3f33" stroke="#34d399"/><text x="210" y="28" fill="#ecfdf5" font-size="12">نظام التصنيف الحديث</text>
        <path d="M210 38 L210 58 M68 58 L352 58 M68 58 L68 74 M210 58 L210 74 M352 58 L352 74" stroke="#34d399" stroke-width="2"/>

        <rect x="16" y="74" width="104" height="32" rx="8" fill="#581c87" stroke="#e879f9"/><text x="68" y="94" fill="#fff" font-size="11.5">فوق مملكة البدائيات</text>
        <line x1="68" y1="106" x2="68" y2="128" stroke="#e879f9" stroke-width="2"/>
        <rect x="24" y="128" width="88" height="28" rx="7" fill="#3b0764"/><text x="68" y="146" fill="#f5d0fe" font-size="11">مملكة البدائيات</text>

        <rect x="158" y="74" width="104" height="32" rx="8" fill="#92400e" stroke="#fbbf24"/><text x="210" y="94" fill="#fff" font-size="11.5">فوق مملكة البكتيريا</text>
        <line x1="210" y1="106" x2="210" y2="128" stroke="#fbbf24" stroke-width="2"/>
        <rect x="166" y="128" width="88" height="28" rx="7" fill="#451a03"/><text x="210" y="146" fill="#fde68a" font-size="11">مملكة البكتيريا</text>

        <rect x="282" y="74" width="128" height="32" rx="8" fill="#065f46" stroke="#34d399"/><text x="346" y="94" fill="#fff" font-size="11.5">فوق مملكة حقيقية النوى</text>
        <path d="M346 106 L346 122 M288 122 L404 122" stroke="#34d399" stroke-width="1.8"/>
        <rect x="274" y="126" width="66" height="24" rx="6" fill="#0c4a6e"/><text x="307" y="142" fill="#e0f2fe" font-size="10.5">الطلائعيات</text>
        <rect x="346" y="126" width="66" height="24" rx="6" fill="#4c1d95"/><text x="379" y="142" fill="#f3e8ff" font-size="10.5">الفطريات</text>
        <rect x="274" y="156" width="66" height="24" rx="6" fill="#14532d"/><text x="307" y="172" fill="#dcfce7" font-size="10.5">النباتات</text>
        <rect x="346" y="156" width="66" height="24" rx="6" fill="#881337"/><text x="379" y="172" fill="#ffe4e6" font-size="10.5">الحيوانات</text>

        <rect x="18" y="168" width="234" height="24" rx="7" fill="#1e293b" stroke="#94a3b8" stroke-dasharray="4 3"/>
        <text x="135" y="184" fill="#cbd5e1" font-size="10.5">استثناء: الفيروسات لا تدخل ضمن الممالك لأنها غير حية</text>
      </svg>`
    },
    cladogramChart: {
      ref: "مختبر الأحياء · ص 55",
      title: "مخطط العلاقات التركيبية للمخلوقات (A, B, C)",
      desc: "الرمز (0) يعني صفة عامة مشتركة، والرمز (1) صفة مشتقة خاصة؛ يظهر أن المخلوقين B و C هما الأقرب لاشتراكهما في الخاصية 3.",
      svg: `<svg viewBox="0 0 420 200" xmlns="http://www.w3.org/2000/svg" font-weight="700">
        <line x1="55" y1="168" x2="355" y2="42" stroke="#10b981" stroke-width="4" stroke-linecap="round"/>
        <line x1="150" y1="128" x2="115" y2="42" stroke="#38bdf8" stroke-width="3.5" stroke-linecap="round"/>
        <line x1="255" y1="84" x2="235" y2="42" stroke="#a855f7" stroke-width="3.5" stroke-linecap="round"/>

        <circle cx="115" cy="36" r="14" fill="#0284c7"/><text x="115" y="41" fill="#fff" font-size="13" text-anchor="middle">A</text>
        <circle cx="235" cy="36" r="14" fill="#7e22ce"/><text x="235" y="41" fill="#fff" font-size="13" text-anchor="middle">C</text>
        <circle cx="355" cy="36" r="14" fill="#d97706"/><text x="355" y="41" fill="#fff" font-size="13" text-anchor="middle">B</text>

        <circle cx="105" cy="147" r="6" fill="#f43f5e"/><text x="122" y="166" fill="#fda4af" font-size="11">خاصية 1 (مشتركة للجميع)</text>
        <circle cx="205" cy="105" r="6" fill="#f43f5e"/><text x="220" y="123" fill="#fda4af" font-size="11">خاصية 3 (تجمع C و B)</text>
        <circle cx="305" cy="63" r="6" fill="#fbbf24"/><text x="320" y="84" fill="#fde68a" font-size="11">خاصية 2 (في B)</text>
        <circle cx="132" cy="84" r="6" fill="#38bdf8"/><text x="52" y="88" fill="#7dd3fc" font-size="11">خاصية 4 (في A)</text>
      </svg>`
    },
    mammalsSplit: {
      ref: "جدول تقويم الفصل ٢ · ص 57",
      title: "مخطط التفرع التصنيفي للثدييات المختارة",
      desc: "الحوت الأزرق أبعد تصنيفياً لانفصاله عند الرتبة، بينما ينفصل القط المنزلي عن الذئب والثعلب عند مستوى الفصيلة.",
      svg: `<svg viewBox="0 0 420 200" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <rect x="135" y="8" width="150" height="26" rx="8" fill="#0f3f33" stroke="#34d399"/><text x="210" y="25" fill="#ecfdf5" font-size="11.5">طائفة الثدييات (الجميع)</text>
        <path d="M210 34 L210 50 M90 50 L300 50 M90 50 L90 66 M300 50 L300 66" stroke="#34d399" stroke-width="2"/>

        <rect x="24" y="66" width="132" height="44" rx="10" fill="#1e3a5f" stroke="#38bdf8"/>
        <text x="90" y="85" fill="#7dd3fc" font-size="11.5">رتبة الحيتان</text>
        <text x="90" y="102" fill="#e0f2fe" font-size="11">الحوت الأزرق (الأبعد)</text>

        <rect x="225" y="66" width="150" height="30" rx="8" fill="#3b1d52" stroke="#c084fc"/><text x="300" y="85" fill="#f3e8ff" font-size="11.5">رتبة آكلة اللحوم</text>
        <path d="M300 96 L300 114 M222 114 L350 114 M222 114 L222 130 M350 114 L350 130" stroke="#c084fc" stroke-width="2"/>

        <rect x="166" y="130" width="112" height="52" rx="10" fill="#431407" stroke="#fb923c"/>
        <text x="222" y="150" fill="#fdba74" font-size="11.5">الفصيلة القطية</text>
        <text x="222" y="168" fill="#ffedd5" font-size="11">القط المنزلي (Felis)</text>

        <rect x="290" y="130" width="120" height="52" rx="10" fill="#064e3b" stroke="#10b981"/>
        <text x="350" y="150" fill="#6ee7b7" font-size="11.5">الفصيلة الكلبية</text>
        <text x="350" y="168" fill="#d1fae5" font-size="11">الذئب والثعلب (Canis)</text>
      </svg>`
    }
  };

  /* ==================== تعريف محتوى كل درس (الأشكال + المحاكي) ==================== */
  const LESSON_CONFIG = {
    "1-1": {
      figures: ["adaptLeaves", "organization"],
      simTitle: "محاكي الاتزان الداخلي لدرجة حرارة الإنسان",
      simDesc: "حرّك مؤشر حرارة الجو الخارجي وشاهد استجابة الأوعية الدموية والغدد العرقية في الجلد لحفظ حرارة الجسم عند 37°C.",
      mountSim: mountHomeostasisLab
    },
    "1-2": {
      figures: ["batLimbs", "sciMethod"],
      simTitle: "مختبر التجربة المنضبطة: طيور النورس (ص 26)",
      simDesc: "تحكّم في المتغير المستقل (الغذاء الإضافي) وقارن النتائج الكمية بين المجموعة الضابطة والتجريبية مع تثبيت الكتلة والعمر والحجم.",
      mountSim: mountSeagullLab
    },
    "1-rev": {
      figures: ["homeoCurve", "dnaPrint"],
      simTitle: "مختبر الإثراء والاختبار المقنن (جول كُب + تبريد البذور)",
      simDesc: "جرّب تجربة الدكتورة جول كُب حول وقاية الميلانين من الأشعة السينية (ص 30)، ثم اختبر مدة تخزين البذور في المجمد (ص 35).",
      mountSim: mountCh1RevLab
    },
    "2-1": {
      figures: ["taxHierarchy", "aristotleVsLinnaeus"],
      simTitle: "ورشة التسمية الثنائية التفاعلية (قواعد لينيوس)",
      simDesc: "اختر كائناً من الكتاب واختبر قدرتك على تمييز الكتابة العلمية الصحيحة وتطبيق قواعد لينيوس الأربع.",
      mountSim: mountBinomialLab
    },
    "2-2": {
      figures: ["cellWalls", "threeDomains"],
      simTitle: "مختبر «صنّف العينة المجهولة» (الممالك الست)",
      simDesc: "اقرأ بطاقة الفحص المخبري لكل عينة من الكتاب (نوع النواة، الجدار الخلوي، التغذي) وحدد تصنيفها الصحيح.",
      mountSim: mountKingdomClassifierLab
    },
    "2-rev": {
      figures: ["cladogramChart", "mammalsSplit"],
      simTitle: "ماسح شريط شفرات DNA التفاعلي (جين COI — ص 54)",
      simDesc: "اختر عينة نسيجية واضغط «مسح جين COI» لمقارنة أشرطة DNA وتحديد النوع الحيواني وأقرب الأنواع إليه وراثياً.",
      mountSim: mountDnaBarcodeLab
    }
  };

  /* ==================== 1) محاكي الاتزان الداخلي البصري ==================== */
  function mountHomeostasisLab(el) {
    el.innerHTML = `
      <div class="blab-slider-row">
        <label><span>درجة حرارة البيئة الخارجية</span><strong id="hlTempLbl">25°C</strong></label>
        <input type="range" class="blab-slider" id="hlSlider" min="0" max="50" value="25">
      </div>
      <div class="blab-grid-2">
        <div class="blab-box" id="hlSkinSvg"></div>
        <div>
          <div class="blab-metrics">
            <div class="blab-metric"><span>حرارة الجسم</span><strong id="hlBody">37.0°C</strong></div>
            <div class="blab-metric"><span>الأوعية الدموية</span><strong id="hlVessel">طبيعية</strong></div>
            <div class="blab-metric"><span>الآلية الفورية</span><strong id="hlMech">اتزان مستقر</strong></div>
          </div>
          <div class="blab-note" id="hlExplain">البيئة معتدلة؛ يحافظ الجسم على توازنه الداخلي عند 37°C دون إجهاد.</div>
        </div>
      </div>
    `;

    function drawSkin(mode) {
      const vesselW = mode === "hot" ? 18 : mode === "cold" ? 6 : 11;
      const vesselCol = mode === "hot" ? "#ef4444" : mode === "cold" ? "#3b82f6" : "#f97316";
      const drops = mode === "hot"
        ? `<circle cx="90" cy="24" r="5" fill="#38bdf8"/><circle cx="150" cy="18" r="6" fill="#38bdf8"/><circle cx="215" cy="24" r="5" fill="#38bdf8"/>`
        : "";
      const shiver = mode === "cold"
        ? `<text x="150" y="26" fill="#93c5fd" font-size="12" font-weight="700" text-anchor="middle">⚡ ارتعاش عضلي لتوليد الحرارة</text>`
        : `<text x="150" y="26" fill="#a7f3d0" font-size="11.5" font-weight="700" text-anchor="middle">${mode === "hot" ? "💧 تبخر العرق يبرّد سطح الجلد" : "✓ سطح الجلد في حالة اعتدال"}</text>`;
      document.getElementById("hlSkinSvg").innerHTML = `
        <svg viewBox="0 0 300 135" xmlns="http://www.w3.org/2000/svg" style="width:100%;display:block;">
          ${drops}${shiver}
          <rect x="10" y="42" width="280" height="22" rx="6" fill="#d97706" fill-opacity="0.45" stroke="#f59e0b"/>
          <rect x="10" y="64" width="280" height="62" rx="8" fill="#7c2d12" fill-opacity="0.35"/>
          <line x1="22" y1="95" x2="278" y2="95" stroke="${vesselCol}" stroke-width="${vesselW}" stroke-linecap="round"/>
          <text x="150" y="118" fill="#e2e8f0" font-size="11" text-anchor="middle">مقطع الجلد والأوعية الدموية السطحية</text>
        </svg>
      `;
    }

    const update = (val) => {
      const t = Number(val);
      document.getElementById("hlTempLbl").textContent = `${t}°C`;
      if (t >= 34) {
        drawSkin("hot");
        document.getElementById("hlBody").textContent = t > 45 ? "37.3°C" : "37.1°C";
        document.getElementById("hlVessel").textContent = "توسّع الأوعية";
        document.getElementById("hlMech").textContent = "إفراز العرق";
        document.getElementById("hlExplain").innerHTML = "<strong>استجابة الحر:</strong> تتوسع الأوعية القريبة من الجلد وتفرز الغدد العرقية العرق ليتبخر ويبرد الجسم ويعيده للبيئة المثلى.";
      } else if (t <= 14) {
        drawSkin("cold");
        document.getElementById("hlBody").textContent = t < 5 ? "36.7°C" : "36.9°C";
        document.getElementById("hlVessel").textContent = "انقباض الأوعية";
        document.getElementById("hlMech").textContent = "ارتعاش العضلات";
        document.getElementById("hlExplain").innerHTML = "<strong>استجابة البرد:</strong> تنقبض الأوعية السطحية لتقليل فقد الحرارة، وترتعش العضلات لإنتاج طاقة حرارية تحفظ الاتزان الداخلي.";
      } else {
        drawSkin("normal");
        document.getElementById("hlBody").textContent = "37.0°C";
        document.getElementById("hlVessel").textContent = "طبيعية";
        document.getElementById("hlMech").textContent = "اتزان مستقر";
        document.getElementById("hlExplain").innerHTML = "البيئة معتدلة؛ يحافظ الجسم على توازنه الداخلي عند 37°C بسهولة ودون إجهاد.";
      }
    };
    document.getElementById("hlSlider").addEventListener("input", (e) => update(e.target.value));
    update(25);
  }

  /* ==================== 2) مختبر تجربة طيور النورس (ص 26) ==================== */
  function mountSeagullLab(el) {
    el.innerHTML = `
      <div class="blab-slider-row">
        <label><span>المتغير المستقل: الغذاء الإضافي للمجموعة التجريبية</span><strong id="sgFood">40 جم/يوم</strong></label>
        <input type="range" class="blab-slider" id="sgSlider" min="0" max="80" step="20" value="40">
      </div>
      <div class="blab-grid-2">
        <div class="blab-box">
          <div style="font-size:13px;font-weight:800;color:#10b981;margin-bottom:4px;">المتغير التابع: مستوى الطاقة في موسم التكاثر</div>
          <div class="blab-bars">
            <div class="blab-bar-col">
              <strong id="sgCtrlVal" style="font-size:13px;">60%</strong>
              <div class="blab-bar" id="sgCtrlBar" style="height:66px;background:linear-gradient(180deg,#64748b,#475569);"></div>
              <span style="font-size:12px;">الضابطة (0 جم)</span>
            </div>
            <div class="blab-bar-col">
              <strong id="sgExpVal" style="font-size:13px;color:#10b981;">84%</strong>
              <div class="blab-bar" id="sgExpBar" style="height:94px;background:linear-gradient(180deg,#10b981,#059669);"></div>
              <span style="font-size:12px;">التجريبية</span>
            </div>
          </div>
        </div>
        <div class="blab-box" style="display:flex;flex-direction:column;justify-content:space-between;gap:10px;">
          <div class="blab-metrics" style="margin:0;">
            <div class="blab-metric"><span>متوسط البيض (ضابطة)</span><strong>2.1</strong></div>
            <div class="blab-metric"><span>متوسط البيض (تجريبية)</span><strong id="sgEggs">3.2</strong></div>
          </div>
          <div style="font-size:12.5px;color:var(--muted,#8fb4a7);">العوامل الثابتة بين المجموعتين: الكتلة، العمر، الحجم، ومكان بناء الأعشاش بين الصخور.</div>
          <div class="blab-note" id="sgExplain">البيانات الكمية تدعم الفرضية: الغذاء الإضافي رفع مستوى طاقة النورس ومكّنه من وضع المزيد من البيض وتربية صغار أكثر.</div>
        </div>
      </div>
    `;

    const update = (v) => {
      const f = Number(v);
      document.getElementById("sgFood").textContent = `${f} جم/يوم`;
      const energy = Math.min(98, 60 + Math.round(f * 0.58));
      const eggs = (2.1 + f * 0.025).toFixed(1);
      document.getElementById("sgExpVal").textContent = `${energy}%`;
      document.getElementById("sgExpBar").style.height = `${Math.round(energy * 1.1)}px`;
      document.getElementById("sgEggs").textContent = eggs;
      document.getElementById("sgExplain").innerHTML = f === 0
        ? "لم يُضف متغير مستقل (0 جم)؛ تساوت المجموعة التجريبية مع الضابطة تماماً (60% طاقة و 2.1 بيضة)."
        : `<strong>نتيجة داعمة للفرضية:</strong> إضافة ${f} جم من الغذاء رفعت طاقة المجموعة التجريبية إلى ${energy}% وزادت متوسط البيض إلى ${eggs} مقارنة بالضابطة.`;
    };
    document.getElementById("sgSlider").addEventListener("input", (e) => update(e.target.value));
    update(40);
  }

  /* ==================== 3) مختبر جول كُب + تبريد البذور (فصل 1) ==================== */
  function mountCh1RevLab(el) {
    el.innerHTML = `
      <div class="blab-controls">
        <button type="button" class="blab-btn active" data-mode="cobb">تجربة جول كُب (الميلانين ص 30)</button>
        <button type="button" class="blab-btn" data-mode="seeds">تجربة تبريد البذور (المقنن ص 35)</button>
      </div>
      <div id="rev1Mount"></div>
    `;
    const mount = el.querySelector("#rev1Mount");

    function renderCobb() {
      mount.innerHTML = `
        <div class="blab-slider-row">
          <label><span>جرعة الأشعة السينية (X-Ray)</span><strong id="cbDose">متوسطة</strong></label>
          <input type="range" class="blab-slider" id="cbSlider" min="1" max="3" value="2">
        </div>
        <div class="blab-metrics">
          <div class="blab-metric"><span>بقاء الأنسجة الغنية بالميلانين (السوداء)</span><strong id="cbDark">84%</strong></div>
          <div class="blab-metric"><span>بقاء الأنسجة قليلة الميلانين (البيضاء)</span><strong id="cbLight" style="color:#f59e0b;">46%</strong></div>
        </div>
        <div class="blab-note" id="cbNote">استنتاج الدكتورة جول كُب (1952م): نسبة بقاء الخلايا الغنية بصبغة الميلانين أعلى بوضوح، مما يثبت دورها الوقائي ضد الأشعة السينية وفوق البنفسجية.</div>
      `;
      const labels = { 1: "منخفضة", 2: "متوسطة", 3: "عالية" };
      const darkVals = { 1: "93%", 2: "84%", 3: "71%" };
      const lightVals = { 1: "68%", 2: "46%", 3: "22%" };
      mount.querySelector("#cbSlider").addEventListener("input", (e) => {
        const d = e.target.value;
        mount.querySelector("#cbDose").textContent = labels[d];
        mount.querySelector("#cbDark").textContent = darkVals[d];
        mount.querySelector("#cbLight").textContent = lightVals[d];
      });
    }

    function renderSeeds() {
      const data = [
        { days: 30, rate: 48, note: "فترة تبريد قصيرة؛ لم تكتمل تهيئة معظم البذور للإنبات (48%)." },
        { days: 60, rate: 56, note: "تحسّن ملحوظ في معدل الإنبات مع زيادة مدة التبريد إلى 60 يوماً (56%)." },
        { days: 90, rate: 66, note: "أفضل نتيجة إنبات على الإطلاق (66%)! وهذه الإجابة الصحيحة لسؤال الاختبار المقنن (c: 90 يوماً)." },
        { days: 120, rate: 52, note: "التبريد الزائد لمدة 120 يوماً بدأ يضر بالأجنة فهبط معدل الإنبات إلى 52%." }
      ];
      mount.innerHTML = `
        <div class="blab-controls">
          ${data.map((d, i) => `<button type="button" class="blab-btn ${i === 2 ? "active" : ""}" data-idx="${i}">${d.days} يوماً</button>`).join("")}
        </div>
        <div class="blab-metrics">
          <div class="blab-metric"><span>حرارة المجمد</span><strong>-15°C</strong></div>
          <div class="blab-metric"><span>مدة التخزين</span><strong id="sdDays">90 يوماً</strong></div>
          <div class="blab-metric"><span>معدل الإنبات</span><strong id="sdRate">66%</strong></div>
        </div>
        <div class="blab-note" id="sdNote">${data[2].note}</div>
      `;
      mount.querySelectorAll(".blab-btn").forEach(btn => {
        btn.onclick = () => {
          mount.querySelectorAll(".blab-btn").forEach(b => b.classList.remove("active"));
          btn.classList.add("active");
          const item = data[Number(btn.dataset.idx)];
          mount.querySelector("#sdDays").textContent = `${item.days} يوماً`;
          mount.querySelector("#sdRate").textContent = `${item.rate}%`;
          mount.querySelector("#sdNote").textContent = item.note;
        };
      });
    }

    el.querySelectorAll("[data-mode]").forEach(btn => {
      btn.onclick = () => {
        el.querySelectorAll("[data-mode]").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        if (btn.dataset.mode === "cobb") renderCobb();
        else renderSeeds();
      };
    });
    renderCobb();
  }

  /* ==================== 4) ورشة التسمية الثنائية التفاعلية (درس 2-1) ==================== */
  function mountBinomialLab(el) {
    const items = [
      {
        common: "الدب الأمريكي الأسود",
        short: "U. americanus",
        options: [
          { text: "Ursus americanus", italic: true, ok: true, why: "صحيح 100%! الحرف الأول من الجنس (Ursus) كبير، وبقية أحرفه واسم النوع (americanus) صغيرة، ومكتوب بخط مائل." },
          { text: "ursus Americanus", italic: true, ok: false, why: "خطأ: عكسنا القاعدة؛ يجب أن يكون حرف الجنس الأول كبيراً واسم النوع كله صغيراً." },
          { text: "URSUS AMERICANUS", italic: false, ok: false, why: "خطأ: لا تُكتب الأسماء العلمية بأحرف كبيرة كلها ويجب إمالتها في المطبوعات." }
        ]
      },
      {
        common: "القنبرة المتوجة (القوبعة / أم عريف)",
        short: "C. cristata",
        options: [
          { text: "Cardinalis Cristata", italic: true, ok: false, why: "خطأ: الحرف الأول من اسم النوع (cristata) يجب أن يكون صغيراً وليس كبيراً." },
          { text: "Cardinalis cristata", italic: true, ok: true, why: "صحيح! الاسم العلمي الموحد عالمياً يمنع اللبس بين الأسماء العامية المتعددة، ويُختصر لاحقاً إلى C. cristata." },
          { text: "cardinalis cristata", italic: false, ok: false, why: "خطأ: يجب أن يبدأ اسم الجنس بحرف كبير (C) ويُكتب مائلاً أو تحته خط." }
        ]
      },
      {
        common: "القط البري (تقويم ٢-١)",
        short: "F. silvestris",
        options: [
          { text: "Felis silvestris", italic: true, ok: true, why: "أحسنت! الجنس Felis بحرف أول كبير، والنوع silvestris بأحرف صغيرة، وبخط مائل." },
          { text: "silvestris Felis", italic: true, ok: false, why: "خطأ: الترتيب معكوس؛ يجب كتابة اسم الجنس أولاً ثم اسم النوع ثانياً." },
          { text: "Felis Silvestris", italic: false, ok: false, why: "خطأ: اسم النوع بدأ بحرف كبير كما أنه غير مائل ولا مسطّر." }
        ]
      },
      {
        common: "الدب الكسلان (ص 41)",
        short: "M. ursinus",
        options: [
          { text: "Melursus ursinus", italic: true, ok: true, why: "صحيح! ينتمي الدب الكسلان إلى جنس مختلف (Melursus) لصغر حجمه وأنيابه واختلاف شكل جمجمته." },
          { text: "Ursus ursinus", italic: true, ok: false, why: "خطأ علمي: الدب الكسلان لا ينتمي إلى الجنس Ursus بل إلى الجنس Melursus." },
          { text: "melursus ursinus", italic: true, ok: false, why: "خطأ إملائي: الحرف الأول من الجنس (M) يجب أن يكون كبيراً." }
        ]
      }
    ];

    let idx = 0;
    function render() {
      const cur = items[idx];
      el.innerHTML = `
        <div class="blab-controls">
          ${items.map((it, i) => `<button type="button" class="blab-btn ${i === idx ? "active" : ""}" data-pick="${i}">${it.common}</button>`).join("")}
        </div>
        <div class="blab-box">
          <div style="font-size:14.5px;font-weight:800;margin-bottom:10px;">اختر الكتابة العلمية الصحيحة لـ «${cur.common}» وفق قواعد لينيوس:</div>
          <div class="blab-controls" style="margin-bottom:12px;">
            ${cur.options.map((op, oi) => `
              <button type="button" class="blab-btn" data-opt="${oi}" dir="ltr" style="font-style:${op.italic ? "italic" : "normal"};font-size:15px;">
                ${op.text}
              </button>
            `).join("")}
          </div>
          <div class="blab-note" id="bnFeedback">تلميح: تذكّر قواعد التسمية الثنائية الأربع (حرف الجنس الأول كبير، الباقي صغير، خط مائل للمطبوع أو مسطّر لخط اليد، والاختصار عند التكرار: <span dir="ltr" style="font-style:italic;font-weight:800;">${cur.short}</span>).</div>
        </div>
      `;

      el.querySelectorAll("[data-pick]").forEach(b => {
        b.onclick = () => { idx = Number(b.dataset.pick); render(); };
      });
      el.querySelectorAll("[data-opt]").forEach(b => {
        b.onclick = () => {
          const op = cur.options[Number(b.dataset.opt)];
          el.querySelectorAll("[data-opt]").forEach(x => x.classList.remove("ok", "bad"));
          b.classList.add(op.ok ? "ok" : "bad");
          el.querySelector("#bnFeedback").innerHTML = `<strong>${op.ok ? "✅ ممتاز:" : "❌ راجع القاعدة:"}</strong> ${op.why}`;
        };
      });
    }
    render();
  }

  /* ==================== 5) مختبر «صنّف العينة المجهولة» (درس 2-2) ==================== */
  function mountKingdomClassifierLab(el) {
    const samples = [
      {
        title: "عينة 1: مخلوق قرب فوهة بركانية بالمحيط (98°C)",
        clues: ["نوع الخلية: بدائية النوى وحيدة الخلية", "الجدار الخلوي: لا يحتوي على ببتيدوجلايكان", "البيئة: حرارة وحموضة عالية جداً (ظروف قاسية)"],
        answer: "البدائيات",
        why: "صحيح! إنها مملكة البدائيات (مثل Staphylothermus marinus)؛ بدائية النوى وتفتقر للببتيدوجلايكان وتعيش في الظروف القاسية."
      },
      {
        title: "عينة 2: كائن مجهري مسبب لمرض السل",
        clues: ["نوع الخلية: بدائية النوى وحيدة الخلية", "الجدار الخلوي: يحتوي على ببتيدوجلايكان", "التغذي: غير ذاتي التغذي"],
        answer: "البكتيريا",
        why: "صحيح! وجود «ببتيدوجلايكان» في الجدار الخلوي يحدد فوراً مملكة البكتيريا (مثل عصية كوخ Mycobacterium tuberculosis)."
      },
      {
        title: "عينة 3: كائن بحري عملاق يقوم بالبناء الضوئي",
        clues: ["نوع الخلية: حقيقية النوى عديدة الخلايا", "الجدار الخلوي: يحتوي على سيليلوز وبلاستيدات خضراء", "التركيب: ليس له أعضاء حقيقية (جذور/سيقان/أوراق)"],
        answer: "الطلائعيات",
        why: "أحسنت! غياب الأعضاء الحقيقية هو العلامة الفارقة التي تضع عشب البحر في مملكة «الطلائعيات» وليس النباتات."
      },
      {
        title: "عينة 4: الكمأة (الفقع) يتكون من خيوط متشابكة",
        clues: ["نوع الخلية: حقيقية النوى غير متحركة", "الجدار الخلوي: يحتوي على مادة الكايتين", "التغذي: يفرز إنزيمات خارجية ثم يمتص الغذاء"],
        answer: "الفطريات",
        why: "صحيح! الجدار المكوّن من «الكايتين» والخيوط الفطرية والهضم الخارجي كلها صفات مملكة الفطريات."
      },
      {
        title: "عينة 5: مخلوق له أنسجة وبلاستيدات خضراء",
        clues: ["نوع الخلية: حقيقية النوى عديدة الخلايا", "الجدار الخلوي: يحتوي على سيليلوز", "التركيب: له أنسجة وأعضاء حقيقية"],
        answer: "النباتات",
        why: "ممتاز! اجتماع السيليلوز والبلاستيدات الخضراء مع وجود «أنسجة وأعضاء» يضعه في المملكة النباتية."
      },
      {
        title: "عينة 6: كائن له أجهزة ويلتهم غذاءه",
        clues: ["نوع الخلية: حقيقية النوى عديدة الخلايا", "الجدار الخلوي: لا يوجد جدار خلوي", "التركيب: أنسجة وأعضاء وأجهزة (مثل المرجان أو الأرنب)"],
        answer: "الحيوانات",
        why: "صحيح! الحيوانات وحدها حقيقية النوى عديدة الخلايا بلا جدار خلوي وتمتلك أجهزة."
      },
      {
        title: "عينة 7: جسيم مسبب للزكام والإنفلونزا",
        clues: ["التركيب: حمض نووي محاط بغلاف بروتيني فقط", "الخلايا: ليس له خلايا ولا عضيات", "الحياة: لا يُعد حياً إلا داخل خلية مضيفة"],
        answer: "خارج الممالك (فيروس)",
        why: "إجابة ذكية! الفيروس حالة استثنائية لا يدخل ضمن الممالك الست لأنه غير حي خارج الخلية المضيفة."
      }
    ];

    const choices = ["البدائيات", "البكتيريا", "الطلائعيات", "الفطريات", "النباتات", "الحيوانات", "خارج الممالك (فيروس)"];
    let cur = 0, score = 0, answered = false;

    function render() {
      const s = samples[cur];
      el.innerHTML = `
        <div class="blab-metrics" style="margin-top:0;">
          <div class="blab-metric"><span>العينة الحالية</span><strong>${cur + 1} / ${samples.length}</strong></div>
          <div class="blab-metric"><span>دقة تصنيفك</span><strong>${score} نقاط</strong></div>
        </div>
        <div class="blab-box">
          <div style="font-size:15.5px;font-weight:800;color:#10b981;margin-bottom:8px;">🔬 ${s.title}</div>
          <ul style="margin:0 0 14px;padding-right:20px;font-size:14px;line-height:1.8;">
            ${s.clues.map(c => `<li>${c}</li>`).join("")}
          </ul>
          <div class="blab-controls">
            ${choices.map(ch => `<button type="button" class="blab-btn" data-ch="${ch}">${ch}</button>`).join("")}
          </div>
          <div class="blab-note" id="kcNote">اختر المملكة الصحيحة بناءً على بيانات المجهر والفحص الكيميائي بالأعلى.</div>
        </div>
      `;

      el.querySelectorAll("[data-ch]").forEach(btn => {
        btn.onclick = () => {
          if (answered) return;
          answered = true;
          const pick = btn.dataset.ch;
          const ok = pick === s.answer;
          if (ok) score++;
          el.querySelectorAll("[data-ch]").forEach(b => {
            if (b.dataset.ch === s.answer) b.classList.add("ok");
            else if (b === btn && !ok) b.classList.add("bad");
          });
          const nextLabel = cur + 1 < samples.length ? "العينة التالية ←" : "إعادة الفحص من جديد ↺";
          el.querySelector("#kcNote").innerHTML = `
            <strong>${ok ? "✅ تصنيف صحيح!" : `❌ التصنيف الأدق هو «${s.answer}»:`}</strong> ${s.why}
            <div style="margin-top:10px;"><button type="button" class="blab-btn active" id="kcNext">${nextLabel}</button></div>
          `;
          el.querySelector("#kcNext").onclick = () => {
            answered = false;
            if (cur + 1 < samples.length) cur++;
            else { cur = 0; score = 0; }
            render();
          };
        };
      });
    }
    render();
  }

  /* ==================== 6) ماسح شريط شفرات DNA (جين COI ص 54) ==================== */
  function mountDnaBarcodeLab(el) {
    const specimens = [
      {
        name: "عينة جناح حشرة #1",
        species: "نحل العسل (Apis mellifera)",
        closest: "النحل الطنان (أشرطة DNA متقاربة جداً)",
        bars: [12, 26, 48, 62, 78, 106, 128, 152, 178, 204, 232, 256],
        use: "تساعد تقنية شريط شفرات DNA المزارعين وعلماء البيئة في تمييز الملقحات النافعة عن الآفات الزراعية فوراً."
      },
      {
        name: "عينة جناح حشرة #2",
        species: "النحل الطنان (Bombus)",
        closest: "نحل العسل (نفس الرتبة وتقارب عالٍ في جين COI)",
        bars: [12, 28, 48, 64, 82, 106, 130, 152, 180, 204, 234, 256],
        use: "تلاحظ تقارب مواقع الأشرطة بين النحل الطنان ونحل العسل كما يظهر في تمثيل الكتاب (ص 54)."
      },
      {
        name: "عينة ريشة طائر #1",
        species: "طائر أبي الحناء (Robin)",
        closest: "طائر السمنة الناسك (تشابه كبير في تتابع COI)",
        bars: [18, 42, 54, 88, 102, 118, 144, 168, 192, 218, 240, 268],
        use: "يمكن بماسح يدوي تمريره على ريشة واحدة لتحديد نوع الطائر بدقة عبر قاعدة بيانات المعلوماتية الحيوية."
      },
      {
        name: "عينة حراشف زاحف",
        species: "أفعى سامة (تحديد نوع السم)",
        closest: "تحديد فوري لمضاد السم المناسب في المستشفى",
        bars: [10, 34, 68, 94, 114, 138, 160, 188, 212, 226, 248, 272],
        use: "فائدة طبية مباشرة ذكرها الكتاب (ص 54): يستطيع الطبيب تحديد نوع الأفعى بدقة وإعطاء مضاد السم الصحيح لإنقاذ المصاب."
      }
    ];

    let active = 0;
    function render() {
      const sp = specimens[active];
      const rects = sp.bars.map((x, i) => {
        const cols = ["#10b981", "#38bdf8", "#f59e0b", "#ec4899"];
        return `<rect x="${x}" y="18" width="${i % 3 === 0 ? 9 : 5}" height="58" rx="2" fill="${cols[i % 4]}"/>`;
      }).join("");

      el.innerHTML = `
        <div class="blab-controls">
          ${specimens.map((s, i) => `<button type="button" class="blab-btn ${i === active ? "active" : ""}" data-sp="${i}">🔍 ${s.name}</button>`).join("")}
        </div>
        <div class="blab-box" style="margin-bottom:12px;">
          <div style="font-size:12.5px;color:#6ee7b7;font-weight:800;margin-bottom:6px;">قراءة شريط شفرة DNA (جين COI من الميتوكوندريا):</div>
          <svg viewBox="0 0 295 92" xmlns="http://www.w3.org/2000/svg" style="width:100%;max-height:95px;background:#04130f;border-radius:10px;border:1px solid rgba(52,211,153,0.25);display:block;">
            ${rects}
            <text x="148" y="88" fill="#a7f3d0" font-size="9.5" text-anchor="middle">A · T · C · G — تتابع أكسديز سيتوكروم (COI)</text>
          </svg>
        </div>
        <div class="blab-metrics">
          <div class="blab-metric"><span>النوع المُكتشف</span><strong>${sp.species}</strong></div>
          <div class="blab-metric"><span>الأقرب وراثياً</span><strong style="font-size:14.5px;">${sp.closest}</strong></div>
        </div>
        <div class="blab-note">${sp.use}</div>
      `;
      el.querySelectorAll("[data-sp]").forEach(b => {
        b.onclick = () => { active = Number(b.dataset.sp); render(); };
      });
    }
    render();
  }

  /* ==================== نافذة تكبير الشكل العلمي ==================== */
  function openFigureLightbox(fig) {
    let lb = document.getElementById(LIGHTBOX_ID);
    if (!lb) {
      lb = document.createElement("div");
      lb.id = LIGHTBOX_ID;
      lb.className = "hidden";
      lb.innerHTML = `
        <div class="blab-lb-box" role="dialog" aria-modal="true">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
            <div>
              <span class="blab-badge" id="blabLbRef"></span>
              <h3 id="blabLbTitle" style="margin:6px 0 0;font-size:18px;color:#ecfdf5;"></h3>
            </div>
            <button type="button" id="blabLbClose" style="background:none;border:none;color:#ecfdf5;font-size:22px;cursor:pointer;">✕</button>
          </div>
          <div class="blab-lb-art" id="blabLbArt"></div>
          <p id="blabLbDesc" style="margin:0;font-size:14.5px;color:#a7f3d0;line-height:1.75;"></p>
        </div>
      `;
      document.body.appendChild(lb);
      lb.querySelector("#blabLbClose").onclick = () => lb.classList.add("hidden");
      lb.onclick = (e) => { if (e.target === lb) lb.classList.add("hidden"); };
    }
    lb.querySelector("#blabLbRef").textContent = fig.ref;
    lb.querySelector("#blabLbTitle").textContent = fig.title;
    lb.querySelector("#blabLbArt").innerHTML = fig.svg;
    lb.querySelector("#blabLbDesc").textContent = fig.desc;
    lb.classList.remove("hidden");
  }

  /* ==================== الربط التلقائي مع تبويب المختبر ==================== */
  function getActiveLessonId() {
    const m = (window.location.hash || "").match(/lesson\/[^/]+\/([^/?#]+)/i);
    if (m) return decodeURIComponent(m[1]);
    return null;
  }

  function syncLabStudio() {
    const mount3d = document.getElementById("viewer3dMount");
    if (!mount3d) return;

    const lessonId = getActiveLessonId();
    const cfg = LESSON_CONFIG[lessonId];
    if (!cfg) return;

    injectLabStyles();

    // تحديد بطاقة المجسم كمرجع للإدراج تحتها مباشرة
    let anchor = mount3d;
    if (anchor.parentElement && anchor.parentElement.parentElement && anchor.parentElement.tagName !== "MAIN" && anchor.parentElement.id !== "stageBody") {
      anchor = anchor.parentElement;
    }

    // إخفاء أي محاكي قديم متكرر داخل نفس القسم دون لمس شريط التنقل
    if (anchor.parentElement) {
      Array.from(anchor.parentElement.children).forEach(child => {
        if (child === anchor || child.id === STUDIO_ID) return;
        const txt = child.textContent || "";
        if ((txt.includes("محاكي الاتزان") || txt.includes("محاكي التجربة")) && !txt.includes("الدرس التالي")) {
          child.style.display = "none";
        }
      });
    }

    let studio = document.getElementById(STUDIO_ID);
    if (studio && studio.dataset.lessonId === lessonId) return;
    if (studio) studio.remove();

    studio = document.createElement("div");
    studio.id = STUDIO_ID;
    studio.dataset.lessonId = lessonId;

    const figs = (cfg.figures || []).map(k => FIGURES[k]).filter(Boolean);
    const figsHtml = figs.length ? `
      <section class="blab-card">
        <div class="blab-head">
          <div>
            <span class="blab-badge">الأشكال والصور العلمية المهمة في الدرس</span>
            <h3>رسوم توضيحية معتمدة من الكتاب (اضغط للتكبير)</h3>
          </div>
        </div>
        <div class="blab-fig-grid">
          ${figs.map((f, i) => `
            <article class="blab-fig" data-fig-idx="${i}">
              <div class="blab-fig-art">${f.svg}</div>
              <div class="blab-fig-cap">
                <span class="blab-fig-ref">${f.ref} · 🔍 اضغط للتكبير</span>
                <strong>${f.title}</strong>
                <p>${f.desc}</p>
              </div>
            </article>
          `).join("")}
        </div>
      </section>
    ` : "";

    studio.innerHTML = `
      ${figsHtml}
      <section class="blab-card">
        <div class="blab-head">
          <div>
            <span class="blab-badge">تجربة تفاعلية مخصصة لهذا الدرس</span>
            <h3>${cfg.simTitle}</h3>
          </div>
        </div>
        <p class="blab-sub">${cfg.simDesc}</p>
        <div id="blabSimMount"></div>
      </section>
    `;

    anchor.insertAdjacentElement("afterend", studio);

    studio.querySelectorAll("[data-fig-idx]").forEach(card => {
      card.onclick = () => openFigureLightbox(figs[Number(card.dataset.figIdx)]);
    });

    if (typeof cfg.mountSim === "function") {
      cfg.mountSim(studio.querySelector("#blabSimMount"));
    }
  }

  let rafPending = false;
  function scheduleSync() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => {
      rafPending = false;
      syncLabStudio();
    });
  }

  const observer = new MutationObserver(scheduleSync);
  function start() {
    observer.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("hashchange", scheduleSync);
    scheduleSync();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();