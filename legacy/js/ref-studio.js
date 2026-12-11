/**
 * استوديو مرجعيات الطالب (ص 245 – 265)
 * - مستكشف الممالك الست والشعب المرجعية
 * - مختبر مقارنة الخلية النباتية والحيوانية ومهارات حل المشكلات
 * - حاسبة الرياضيات في الأحياء (SI + تحويل الحرارة + الميل + القطاعات الدائرية)
 */
(() => {
  const REF_FIGURES = {
    sixKingdomsMap: {
      ref: "مرجعيات الطالب · ص 245 – 249",
      title: "خريطة فوق الممالك الثلاث وتحت شُعب الحبليات",
      desc: "ملخص مرجعي يربط فوق الممالك الثلاث بالممالك الست وبأقسام النباتات وتحت شُعب الحبليات.",
      svg: `<svg viewBox="0 0 420 200" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <rect x="10" y="12" width="126" height="82" rx="11" fill="#3b1d52" stroke="#c084fc"/>
        <text x="73" y="34" fill="#e9d5ff" font-size="11.5">فوق مملكة البدائيات</text>
        <text x="73" y="56" fill="#fff" font-size="10">ميكوبلازما · هالوبكتيريوم</text>
        <text x="73" y="75" fill="#d8b4fe" font-size="9.5">بكتيريا الميثان العصوية</text>

        <rect x="147" y="12" width="126" height="82" rx="11" fill="#2c1d0d" stroke="#f59e0b"/>
        <text x="210" y="34" fill="#fcd34d" font-size="11.5">فوق مملكة البكتيريا</text>
        <text x="210" y="56" fill="#fff" font-size="10">السالمونيلا · التريبونيما</text>
        <text x="210" y="75" fill="#fde68a" font-size="9.5">البروكلورون · النوستك</text>

        <rect x="284" y="12" width="126" height="82" rx="11" fill="#083024" stroke="#10b981"/>
        <text x="347" y="34" fill="#6ee7b7" font-size="11.5">حقيقية النوى (4 ممالك)</text>
        <text x="347" y="56" fill="#fff" font-size="10">طلائعيات · فطريات</text>
        <text x="347" y="75" fill="#a7f3d0" font-size="9.5">نباتات · حيوانات</text>

        <rect x="10" y="108" width="400" height="80" rx="12" fill="#0d2a3d" stroke="#38bdf8"/>
        <text x="210" y="130" fill="#7dd3fc" font-size="12">تحت شُعب الحبليات الثلاث (ص 249)</text>
        <text x="345" y="156" fill="#fff" font-size="10.5">الذيل حبليات</text><text x="345" y="174" fill="#bae6fd" font-size="9.5">(قرب البحر)</text>
        <text x="210" y="156" fill="#fff" font-size="10.5">الرأس حبليات</text><text x="210" y="174" fill="#bae6fd" font-size="9.5">(السهيم)</text>
        <text x="75" y="156" fill="#fff" font-size="10.5">الفقاريات</text><text x="75" y="174" fill="#bae6fd" font-size="9.5">(النمر — عمود فقري)</text>
      </svg>`
    },
    cellCompareFig: {
      ref: "مهارات حل المشكلات · ص 250 و 255",
      title: "مقارنة الخلية النباتية والحيوانية + محطات خط الزمن للخلية",
      desc: "تنفرد النباتية بالجدار والبلاستيدات والفجوة الكبيرة، والحيوانية بالمريكز والليسوسوم.",
      svg: `<svg viewBox="0 0 420 200" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <rect x="8" y="12" width="196" height="106" rx="12" fill="#083024" stroke="#22c55e"/>
        <text x="106" y="34" fill="#86efac" font-size="12">مميزات الخلية النباتية</text>
        <text x="106" y="58" fill="#fff" font-size="10.5">• جدار خلوي صلب</text>
        <text x="106" y="78" fill="#d1fae5" font-size="10.5">• بلاستيدات خضراء</text>
        <text x="106" y="98" fill="#a7f3d0" font-size="10.5">• فجوة عصارية كبيرة</text>

        <rect x="216" y="12" width="196" height="106" rx="12" fill="#351320" stroke="#f43f5e"/>
        <text x="314" y="34" fill="#fda4af" font-size="12">مميزات الخلية الحيوانية</text>
        <text x="314" y="60" fill="#fff" font-size="10.5">• المريكز (السنتريول)</text>
        <text x="314" y="84" fill="#ffe4e6" font-size="10.5">• الجسم المحلل (الليسوسوم)</text>
        <text x="314" y="106" fill="#fecdd3" font-size="9.5">(بلا جدار خلوي)</text>

        <rect x="8" y="128" width="404" height="60" rx="11" fill="#0d2a3d" stroke="#38bdf8"/>
        <text x="210" y="148" fill="#7dd3fc" font-size="11.5">خط الزمن للخلية (ص 255): 1590م مجهر مركب ← 1665م هوك ← 1683م ليفنهوك</text>
        <text x="210" y="172" fill="#e0f2fe" font-size="10.5">← 1830-1855 النواة والنظرية ← 1939م إرنست ← 1970م مارجولس ← 1981م المجهر النفقي</text>
      </svg>`
    },
    mathGraphsFig: {
      ref: "مهارات الرياضيات في الأحياء · ص 262 – 264",
      title: "الفرق بين النمو الخطي والنمو الأسي (J) والقطاعات الدائرية",
      desc: "الاتجاه الخطي له ميل ثابت (y = mx + b)، والأسي يتصاعد بحدة كحرف J، ومجموع القطاعات الدائرية 100% = 360°.",
      svg: `<svg viewBox="0 0 420 200" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <rect x="8" y="12" width="128" height="176" rx="12" fill="#0d2a3d" stroke="#38bdf8"/>
        <text x="72" y="34" fill="#7dd3fc" font-size="11.5">اتجاه خطي (الميل)</text>
        <line x1="28" y1="138" x2="116" y2="138" stroke="#94a3b8" stroke-width="1.8"/>
        <line x1="28" y1="54" x2="28" y2="138" stroke="#94a3b8" stroke-width="1.8"/>
        <line x1="30" y1="130" x2="112" y2="62" stroke="#38bdf8" stroke-width="3"/>
        <text x="72" y="160" fill="#fff" font-size="10">y = mx + b</text>
        <text x="72" y="176" fill="#bae6fd" font-size="9.5">ميل (5,4) إلى (9,6) = 0.5</text>

        <rect x="146" y="12" width="128" height="176" rx="12" fill="#083024" stroke="#10b981"/>
        <text x="210" y="34" fill="#6ee7b7" font-size="11.5">نمو أسي (حرف J)</text>
        <line x1="166" y1="138" x2="254" y2="138" stroke="#94a3b8" stroke-width="1.8"/>
        <line x1="166" y1="54" x2="166" y2="138" stroke="#94a3b8" stroke-width="1.8"/>
        <path d="M168 136 L220 135 Q244 132 252 56" fill="none" stroke="#10b981" stroke-width="3.2"/>
        <text x="210" y="160" fill="#fff" font-size="10">طور تباطؤ ← تسارع</text>
        <text x="210" y="176" fill="#a7f3d0" font-size="9.5">(جماعة الفئران ص 263)</text>

        <rect x="284" y="12" width="128" height="176" rx="12" fill="#2c1d0d" stroke="#f59e0b"/>
        <text x="348" y="34" fill="#fcd34d" font-size="11.5">القطاعات الدائرية</text>
        <circle cx="348" cy="94" r="38" fill="#10b981"/>
        <path d="M348 94 L348 56 A38 38 0 0 1 370 63 Z" fill="#fef08a"/>
        <text x="348" y="156" fill="#fff" font-size="10">نمت 90.2% (325°)</text>
        <text x="348" y="174" fill="#fde68a" font-size="9.5">لم تنم 9.8% (35°)</text>
      </svg>`
    }
  };

  function mountRef1Lab(el) {
    const groups = [
      { name: "البدائيات", examples: "الميكوبلازما · هالوبكتيريوم · Methanobacillus", trait: "وحيدة الخلية، تعيش ببيئات قاسية (فوهات بركانية، بحيرات مالحة، ينابيع حارة)." },
      { name: "البكتيريا", examples: "السالمونيلا · التريبونيما · البروكلورون · النوستك", trait: "وحيدة الخلية (كروية/عصوية/حلزونية)، بعضها ضوئي أو كيميائي أو متطفل." },
      { name: "الطلائعيات", examples: "الأميبا · البراميسيوم · Navicula · Gonyaulax · Ulva · Phytophthora", trait: "حقيقية النوى متنوعة: أوليات وطحالب وشبيهة بالفطريات." },
      { name: "الفطريات", examples: "عفن الخبز · الخميرة · عيش الغراب · البنسيليوم · Chytrids", trait: "تمتص غذاءها خارجياً، جدارها كايتين، وتتكاثر بالأبواغ." },
      { name: "النباتات", examples: "حشيشة الكبد · ذيل الحصان · الخنشار · الجنكو · الصنوبر · النباتات الزهرية", trait: "متعددة الخلايا ذاتية التغذي: لاوعائية، وعائية لابذرية، معراة ومغطاة البذور." },
      { name: "الحيوانات", examples: "الإسفنج · الهيدرا · البلاناريا · النوتي · العلق · الفراشة · خيار البحر · السهيم · النمر", trait: "متعددة الخلايا حقيقية النوى غير ذاتية التغذي بلا جدار خلوي." }
    ];
    let i = 0;
    function draw() {
      const g = groups[i];
      el.innerHTML = `
        <div class="blab-controls">
          ${groups.map((x, idx) => `<button type="button" class="blab-btn ${idx === i ? "active" : ""}" data-g="${idx}">${x.name}</button>`).join("")}
        </div>
        <div class="blab-metrics">
          <div class="blab-metric"><span>أبرز أمثلة الجدول المرجعي</span><strong style="font-size:13.5px;">${g.examples}</strong></div>
        </div>
        <div class="blab-note"><strong>خصائص مملكة ${g.name}:</strong> ${g.trait}</div>
      `;
      el.querySelectorAll("[data-g]").forEach(b => { b.onclick = () => { i = Number(b.dataset.g); draw(); }; });
    }
    draw();
  }

  function mountRef2Lab(el) {
    const parts = [
      { item: "الجدار الخلوي والبلاستيدة الخضراء", ans: "النباتية فقط", why: "تختص الخلية النباتية بالجدار الخلوي السيليلوزي والبلاستيدات الخضراء للبناء الضوئي." },
      { item: "المريكز (السنتريول) والجسم المحلل (الليسوسوم)", ans: "الحيوانية فقط", why: "يوجد السنتريول والليسوسوم في الخلية الحيوانية ولا يوجدان في الخلية النباتية بالجدول (ص 250)." },
      { item: "النواة والميتوكوندريا والرايبوسومات وأجسام جولجي", ans: "كلتاهما معاً", why: "عضيات أساسية مشتركة بين جميع الخلايا الحقيقية النوى النباتية والحيوانية." }
    ];
    const opts = ["النباتية فقط", "الحيوانية فقط", "كلتاهما معاً"];
    let i = 0, locked = false;
    function draw() {
      const p = parts[i];
      el.innerHTML = `
        <div class="blab-box">
          <div style="font-size:14.5px;font-weight:800;color:#10b981;margin-bottom:8px;">🔬 مهارة المقارنة (ص 250): أين يوجد «${p.item}»؟ (${i + 1}/${parts.length})</div>
          <div class="blab-controls">${opts.map(o => `<button type="button" class="blab-btn" data-o="${o}">${o}</button>`).join("")}</div>
          <div class="blab-note" id="r2Note">طبّق مهارة عمل المقارنات بين الخليتين النباتية والحيوانية.</div>
        </div>
      `;
      el.querySelectorAll("[data-o]").forEach(b => {
        b.onclick = () => {
          if (locked) return;
          locked = true;
          const ok = b.dataset.o === p.ans;
          b.classList.add("active");
          el.querySelector("#r2Note").innerHTML = `
            <strong>${ok ? "✅ صحيح!" : `❌ الصحيح هو «${p.ans}»:`}</strong> ${p.why}
            <div style="margin-top:10px;"><button type="button" class="blab-btn active" id="r2Nxt">${i + 1 < parts.length ? "التالي ←" : "إعادة ↺"}</button></div>
          `;
          el.querySelector("#r2Nxt").onclick = () => { locked = false; i = (i + 1) % parts.length; draw(); };
        };
      });
    }
    draw();
  }

  function mountRef3Lab(el) {
    el.innerHTML = `
      <div class="blab-controls">
        <button type="button" class="blab-btn active" data-t="temp">🌡️ محول الحرارة (°C ↔ °F)</button>
        <button type="button" class="blab-btn" data-t="pie">🥧 حاسبة القطاعات الدائرية (360°)</button>
        <button type="button" class="blab-btn" data-t="si">📏 محول بادئات النظام المتري (SI)</button>
      </div>
      <div id="r3Body"></div>
    `;
    const body = el.querySelector("#r3Body");

    function renderTemp() {
      let c = 25;
      function draw() {
        const f = (1.8 * c + 32).toFixed(1);
        const k = (c + 273.15).toFixed(1);
        body.innerHTML = `
          <div class="blab-slider-row">
            <label><span>درجة الحرارة بالسيليزي (°C)</span><strong>${c}°C</strong></label>
            <input type="range" class="blab-slider" id="tSl" min="-20" max="100" value="${c}">
          </div>
          <div class="blab-metrics">
            <div class="blab-metric"><span>سيليزي (°C)</span><strong>${c}°C</strong></div>
            <div class="blab-metric"><span>فهرنهايت (°F)</span><strong style="color:#fbbf24;">${f}°F</strong></div>
            <div class="blab-metric"><span>كلفن (K — نظام SI)</span><strong>${k} K</strong></div>
          </div>
          <div class="blab-note"><strong>القانون (ص 260):</strong> °F = 1.8(°C) + 32 ← إذن 1.8 × (${c}) + 32 = <strong>${f}°F</strong>.</div>
        `;
        body.querySelector("#tSl").addEventListener("input", (e) => { c = Number(e.target.value); draw(); });
      }
      draw();
    }

    function renderPie() {
      let part = 129, total = 143;
      function draw() {
        const pct = ((part / total) * 100).toFixed(1);
        const deg = Math.round((part / total) * 360);
        const remDeg = 360 - deg;
        body.innerHTML = `
          <div class="blab-controls">
            <button type="button" class="blab-btn ${part === 129 ? "active" : ""}" data-p="129" data-tot="143">مثال البذور (129 من 143)</button>
            <button type="button" class="blab-btn ${part === 10 ? "active" : ""}" data-p="10" data-tot="25">تمرين 6: أزهار حمراء (10 من 25)</button>
            <button type="button" class="blab-btn ${part === 8 ? "active" : ""}" data-p="8" data-tot="25">تمرين 6: أزهار بيضاء (8 من 25)</button>
            <button type="button" class="blab-btn ${part === 5 ? "active" : ""}" data-p="5" data-tot="25">تمرين 6: بنفسجي (5 من 25)</button>
          </div>
          <div class="blab-metrics">
            <div class="blab-metric"><span>النسبة المئوية</span><strong>${pct}%</strong></div>
            <div class="blab-metric"><span>زاوية القطاع</span><strong style="color:#fbbf24;">${deg}°</strong></div>
            <div class="blab-metric"><span>الزاوية المتبقية</span><strong>${remDeg}°</strong></div>
          </div>
          <div class="blab-note"><strong>الحساب (ص 264):</strong> (${part} ÷ ${total}) × 360° ≈ <strong>${deg}°</strong>، والنسبة = <strong>${pct}%</strong>.</div>
        `;
        body.querySelectorAll("[data-p]").forEach(b => {
          b.onclick = () => { part = Number(b.dataset.p); total = Number(b.dataset.tot); draw(); };
        });
      }
      draw();
    }

    function renderSI() {
      const units = [
        { k: "km", name: "كيلومتر (k = 10³)", factor: 1e3 },
        { k: "m", name: "متر (وحدة أساسية = 1)", factor: 1 },
        { k: "cm", name: "سنتيمتر (c = 10⁻²)", factor: 1e-2 },
        { k: "mm", name: "مليمتر (m = 10⁻³)", factor: 1e-3 },
        { k: "um", name: "ميكرومتر (μ = 10⁻⁶)", factor: 1e-6 },
        { k: "nm", name: "نانومتر (n = 10⁻⁹)", factor: 1e-9 }
      ];
      let val = 1000, fromU = "um", toU = "km";
      function draw() {
        const f1 = units.find(u => u.k === fromU).factor;
        const f2 = units.find(u => u.k === toU).factor;
        const res = (val * f1) / f2;
        const resStr = res >= 0.001 && res < 1e7 ? Number(res.toPrecision(6)).toString() : res.toExponential(2);
        body.innerHTML = `
          <div class="blab-controls">
            <button type="button" class="blab-btn" data-pre="1">تمرين 1: 1000 ميكرو ← كم</button>
            <button type="button" class="blab-btn" data-pre="2">1 كم ← متر</button>
            <button type="button" class="blab-btn" data-pre="3">5 مم ← ميكرومتر</button>
          </div>
          <div class="blab-metrics">
            <div class="blab-metric"><span>القيمة الأصلية</span><strong>${val} ${fromU}</strong></div>
            <div class="blab-metric"><span>الناتج بعد التحويل</span><strong style="color:#fbbf24;" dir="ltr">${resStr} ${toU}</strong></div>
          </div>
          <div class="blab-note"><strong>قاعدة معامل التحويل (ص 259):</strong> نضرب في معامل التحويل بحيث تكون الوحدة الأصلية في المقام فتختصر وتبقى الوحدة المطلوبة.</div>
        `;
        body.querySelectorAll("[data-pre]").forEach(b => {
          b.onclick = () => {
            if (b.dataset.pre === "1") { val = 1000; fromU = "um"; toU = "km"; }
            else if (b.dataset.pre === "2") { val = 1; fromU = "km"; toU = "m"; }
            else { val = 5; fromU = "mm"; toU = "um"; }
            draw();
          };
        });
      }
      draw();
    }

    el.querySelectorAll("[data-t]").forEach(btn => {
      btn.onclick = () => {
        el.querySelectorAll("[data-t]").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        if (btn.dataset.t === "temp") renderTemp();
        else if (btn.dataset.t === "pie") renderPie();
        else renderSI();
      };
    });
    renderTemp();
  }

  const REF_CONFIG = {
    "ref-1": {
      figures: ["sixKingdomsMap"],
      simTitle: "مستكشف تصنيف الممالك الست المرجعي (ص 245 – 249)",
      simDesc: "تصفّح الممالك الست واستعرض أمثلتها وخصائصها المرجعية السريعة قبل الاختبار.",
      mountSim: mountRef1Lab
    },
    "ref-2": {
      figures: ["cellCompareFig"],
      simTitle: "تمرين المقارنة التفاعلي: الخلية النباتية مقابل الحيوانية (ص 250)",
      simDesc: "اختبر مهارتك في التمييز بين العضيات المشتركة والعضيات المميزة لكل خلية.",
      mountSim: mountRef2Lab
    },
    "ref-3": {
      figures: ["mathGraphsFig"],
      simTitle: "حاسبة مهارات الرياضيات في الأحياء (ص 259 – 264)",
      simDesc: "جرّب تحويل درجات الحرارة، حساب زوايا القطاعات الدائرية، والتحويل بين بادئات النظام الدولي (SI).",
      mountSim: mountRef3Lab
    }
  };

  function openLightbox(fig) {
    let lb = document.getElementById("bioFigureLightbox");
    if (!lb) return;
    lb.querySelector("#blabLbRef").textContent = fig.ref;
    lb.querySelector("#blabLbTitle").textContent = fig.title;
    lb.querySelector("#blabLbArt").innerHTML = fig.svg;
    lb.querySelector("#blabLbDesc").textContent = fig.desc;
    lb.classList.remove("hidden");
  }

  function syncRefStudio() {
    const mount3d = document.getElementById("viewer3dMount");
    if (!mount3d) return;
    const m = (window.location.hash || "").match(/lesson\/[^/]+\/([^/?#]+)/i);
    const lessonId = m ? decodeURIComponent(m[1]) : null;
    const cfg = REF_CONFIG[lessonId];
    if (!cfg) return;

    let anchor = mount3d;
    if (anchor.parentElement && anchor.parentElement.parentElement && anchor.parentElement.tagName !== "MAIN" && anchor.parentElement.id !== "stageBody") {
      anchor = anchor.parentElement;
    }

    if (anchor.parentElement) {
      Array.from(anchor.parentElement.children).forEach(child => {
        if (child === anchor || child.id === "bioProLabStudio") return;
        const txt = child.textContent || "";
        if ((txt.includes("محاكي الاتزان") || txt.includes("محاكي التجربة")) && !txt.includes("الدرس التالي")) {
          child.style.display = "none";
        }
      });
    }

    let studio = document.getElementById("bioProLabStudio");
    if (studio && studio.dataset.lessonId === lessonId) return;
    if (studio) studio.remove();

    studio = document.createElement("div");
    studio.id = "bioProLabStudio";
    studio.dataset.lessonId = lessonId;

    const figs = cfg.figures.map(k => REF_FIGURES[k]).filter(Boolean);
    studio.innerHTML = `
      <section class="blab-card">
        <div class="blab-head">
          <div>
            <span class="blab-badge">الأشكال والملخصات المرجعية</span>
            <h3>رسوم ومخططات مرجعيات الطالب (اضغط للتكبير)</h3>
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
      <section class="blab-card">
        <div class="blab-head">
          <div>
            <span class="blab-badge">أداة تفاعلية للمرجعيات</span>
            <h3>${cfg.simTitle}</h3>
          </div>
        </div>
        <p class="blab-sub">${cfg.simDesc}</p>
        <div id="blabSimMount"></div>
      </section>
    `;

    anchor.insertAdjacentElement("afterend", studio);
    studio.querySelectorAll("[data-fig-idx]").forEach(card => {
      card.onclick = () => openLightbox(figs[Number(card.dataset.figIdx)]);
    });
    cfg.mountSim(studio.querySelector("#blabSimMount"));
  }

  let pending = false;
  const schedule = () => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; syncRefStudio(); });
  };
  const start = () => {
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    window.addEventListener("hashchange", schedule);
    schedule();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();