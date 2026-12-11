/**
 * مختبرات الدروس المنقولة من النسخة الأولى (v1) — منصة biology-ksa (أحياء ١)
 * تضيف تجربة تفاعلية للدروس التي كانت تعرض بطاقات المراجعة فقط:
 * 1-rev · 2-rev · 4-1 · 4-rev · 5-rev · 6-rev · 7-3 · 7-rev · ref-1 · ref-2
 * المصدر: legacy/js/labs.js و legacy/js/ch4…ch7-studio.js و legacy/js/ref-studio.js (منسوخة كما هي)
 * الربط: window.BioKSA.registerSim — لا تعدّل sim-manager.js ولا bridge.js
 */
(() => {
  'use strict';

  const STYLE_ID = 'sim-legacy-styles';

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = `
      .lsim-wrap{display:flex;flex-direction:column;gap:10px;color:inherit;font-family:inherit;direction:rtl}
      .lsim-desc{margin:0;font-size:12.3px;line-height:1.7;opacity:.85}
      .lsim-body{display:flex;flex-direction:column;gap:10px}
      .lsim-body > div:empty{display:none}
      .lsim-wrap .blab-controls{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}
      .lsim-wrap .blab-btn{appearance:none;padding:7px 11px;border-radius:10px;border:1px solid rgba(52,211,153,.28);background:rgba(16,185,129,.08);color:inherit;font-family:inherit;font-size:12px;font-weight:700;line-height:1.5;cursor:pointer;transition:.18s;text-align:right}
      .lsim-wrap .blab-btn:hover{background:rgba(16,185,129,.2);border-color:#10b981}
      .lsim-wrap .blab-btn.active{background:#10b981;color:#031510;border-color:#6ee7b7}
      .lsim-wrap .blab-slider-row{display:flex;flex-direction:column;gap:4px;padding:8px 10px;margin-bottom:8px;border-radius:11px;background:rgba(16,185,129,.07);border:1px solid rgba(52,211,153,.18)}
      .lsim-wrap .blab-slider-row label{display:flex;justify-content:space-between;gap:8px;font-size:12px;font-weight:700}
      .lsim-wrap .blab-slider{width:100%;accent-color:#10b981;cursor:pointer}
      .lsim-wrap .blab-box{padding:10px 12px;margin-bottom:8px;border-radius:12px;background:rgba(16,185,129,.05);border:1px solid rgba(52,211,153,.2)}
      .lsim-wrap .blab-box p{font-size:13px !important}
      .lsim-wrap .blab-metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:6px;margin:0 0 8px}
      .lsim-wrap .blab-metric{padding:8px;border-radius:11px;background:rgba(56,189,248,.08);border:1px solid rgba(56,189,248,.2);text-align:center}
      .lsim-wrap .blab-metric span{display:block;font-size:10.5px;opacity:.8;margin-bottom:2px}
      .lsim-wrap .blab-metric strong{font-size:13px !important;color:#10b981;line-height:1.5}
      .lsim-wrap .blab-note{padding:9px 11px;border-radius:11px;background:rgba(16,185,129,.1);border-right:3px solid #10b981;font-size:12.3px;line-height:1.68}
      [data-theme="light"] .lsim-wrap .blab-metric strong{color:#047857}
      [data-theme="light"] .lsim-wrap .blab-metric strong[style*="#e2e8f0"]{color:#334155 !important}
    `;
    document.head.appendChild(s);
  }

  /* ---- منقول من js/labs.js ---- */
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

  /* ---- منقول من js/labs.js ---- */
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

  /* ---- منقول من js/ch4-studio.js ---- */
  function mountCh4Lesson1Lab(el) {
    const items = [
      {
        name: "جيارديا لامبليا (الشكل ٤-١)",
        clue: "كائن وحيد الخلية يتطفل في أمعاء الإنسان بعد شرب ماء ملوث ويحصل على غذائه من العائل.",
        ans: "شبيهة بالحيوانات (الأوليات)",
        why: "صحيح! لأنها غير ذاتية التغذي وتعيش متطفلة فتُصنف ضمن الأوليات (الشبيهة بالحيوانات)."
      },
      {
        name: "عشب البحر العملاق (Kelp)",
        clue: "كائن مائي متعدد الخلايا قد يصل طوله إلى 65 متراً ويصنع غذاءه بنفسه بالبناء الضوئي بلا جذور أو أوراق حقيقية.",
        ans: "شبيهة بالنباتات (الطحالب)",
        why: "ممتاز! الطحالب طلائعيات ذاتية التغذي تقوم بالبناء الضوئي ولا تمتلك أعضاء نباتية حقيقية."
      },
      {
        name: "الفطر المائي (الجدول ٤-١)",
        clue: "ينمو على حشرة ميتة في الماء، جداره الخلوي من السيليلوز ويمتص المواد العضوية المتحللة عبر جداره.",
        ans: "شبيهة بالفطريات",
        why: "أحسنت! يمتص الغذاء من المواد المتحللة كالفطريات لكن جداره من «السيليلوز» وليس الكايتين."
      },
      {
        name: "الميكروسبوريديا (ص 92)",
        clue: "أوليات مجهرية دقيقة تتطفل داخل أمعاء الحشرات وتسبب لها أمراضاً وتُستعمل كمبيد حشري.",
        ans: "شبيهة بالحيوانات (الأوليات)",
        why: "صحيح! الميكروسبوريديا أوليات طفيلية مجهرية تسهم في مكافحة آفات المحاصيل الزراعية."
      },
      {
        name: "طحلب شجرة الجنكة (Endophytic)",
        clue: "خلية خضراء حجمها نحو 6–10 ميكرون تعيش تكافلياً داخل خلايا شجرة الجنكة الصينية وتقوم بالبناء الضوئي.",
        ans: "شبيهة بالنباتات (الطحالب)",
        why: "صحيح! إنها طحالب خضراء رصدها العلماء عام 2002م في أول علاقة تكافلية داخل خلية نبات بري."
      }
    ];
    const opts = ["شبيهة بالحيوانات (الأوليات)", "شبيهة بالنباتات (الطحالب)", "شبيهة بالفطريات"];
    let cur = 0, score = 0, locked = false;

    function draw() {
      const it = items[cur];
      el.innerHTML = `
        <div class="blab-metrics" style="margin-top:0;">
          <div class="blab-metric"><span>العينة</span><strong>${cur + 1} / ${items.length}</strong></div>
          <div class="blab-metric"><span>النتيجة</span><strong>${score} / ${items.length}</strong></div>
        </div>
        <div class="blab-box">
          <div style="font-size:15.5px;font-weight:800;color:#10b981;margin-bottom:6px;">🔬 ${it.name}</div>
          <p style="margin:0 0 12px;font-size:14px;line-height:1.7;">${it.clue}</p>
          <div class="blab-controls">
            ${opts.map(o => `<button type="button" class="blab-btn" data-o="${o}">${o}</button>`).join("")}
          </div>
          <div class="blab-note" id="c4l1Note">صنّف هذا الطلائعي في مجموعته الصحيحة اعتماداً على طريقة تغذيه.</div>
        </div>
      `;
      el.querySelectorAll("[data-o]").forEach(b => {
        b.onclick = () => {
          if (locked) return;
          locked = true;
          const ok = b.dataset.o === it.ans;
          if (ok) score++;
          el.querySelectorAll("[data-o]").forEach(x => {
            if (x.dataset.o === it.ans) x.style.borderColor = "#10b981";
            if (x === b && !ok) x.style.borderColor = "#ef4444";
          });
          b.classList.add("active");
          el.querySelector("#c4l1Note").innerHTML = `
            <strong>${ok ? "✅ تصنيف صحيح!" : `❌ الصحيح هو «${it.ans}»:`}</strong> ${it.why}
            <div style="margin-top:10px;"><button type="button" class="blab-btn active" id="c4l1Next">${cur + 1 < items.length ? "العينة التالية ←" : "إعادة الفحص ↺"}</button></div>
          `;
          el.querySelector("#c4l1Next").onclick = () => {
            locked = false;
            if (cur + 1 < items.length) cur++;
            else { cur = 0; score = 0; }
            draw();
          };
        };
      });
    }
    draw();
  }

  /* ---- منقول من js/ch4-studio.js ---- */
  function mountCh4RevLab(el) {
    el.innerHTML = `
      <div class="blab-controls">
        <button type="button" class="blab-btn active" data-m="stim">مختبر استجابة الأوليات (ص 113)</button>
        <button type="button" class="blab-btn" data-m="depth">غوّاص أعماق الطحالب والضوء (ص 119)</button>
      </div>
      <div id="c4rBody"></div>
    `;
    const body = el.querySelector("#c4rBody");

    function renderStimuli() {
      const tests = [
        { label: "☀️ تسليط ضوء على اليوجلينا", kind: "استجابة ضوئية موجبة (+)", dir: "تتحرك اليوجلينا بالسوط «نحو» مصدر الضوء", why: "تستشعر البقعة العينية الضوء فتتجه نحوه للقيام بالبناء الضوئي." },
        { label: "🧂 قطرة ملح مركّز قرب البراميسيوم", kind: "استجابة كيميائية سالبة (-)", dir: "يبتعد البراميسيوم بالهديبات «بعيداً عن» الملح", why: "المادة الكيميائية المركزة تضر بالخلية، فتهرب الأوليات نحو منطقة آمنة." },
        { label: "🍎 جزيئات غذاء قرب الأميبا", kind: "استجابة كيميائية موجبة (+)", dir: "تمد الأميبا أقدامها الكاذبة «نحو» الفريسة", why: "يحفّز المثير الكيميائي الصادر من المخلوقات الصغيرة الأميبا لمد الأقدام الكاذبة والتهامها (ص 98)." },
        { label: "🔥 حرارة مرتفعة بطرف الشريحة", kind: "استجابة حرارية سالبة (-)", dir: "تتحرك الأوليات «بعيداً عن» الحرارة المرتفعة", why: "تُظهر الأوليات استجابة حرارية فطرية سالبة للحفاظ على اتزانها الداخلي وبقائها." }
      ];
      let i = 0;
      function draw() {
        const t = tests[i];
        body.innerHTML = `
          <div class="blab-controls">
            ${tests.map((x, idx) => `<button type="button" class="blab-btn ${idx === i ? "active" : ""}" data-s="${idx}">${x.label}</button>`).join("")}
          </div>
          <div class="blab-metrics">
            <div class="blab-metric"><span>نوع الاستجابة الفطرية</span><strong style="font-size:14.5px;">${t.kind}</strong></div>
            <div class="blab-metric"><span>اتجاه الحركة تحت المجهر</span><strong style="font-size:14px;">${t.dir}</strong></div>
          </div>
          <div class="blab-note"><strong>التفسير العلمي (مختبر الأحياء ص 113):</strong> ${t.why}</div>
        `;
        body.querySelectorAll("[data-s]").forEach(b => { b.onclick = () => { i = Number(b.dataset.s); draw(); }; });
      }
      draw();
    }

    function renderDepth() {
      body.innerHTML = `
        <div class="blab-slider-row">
          <label><span>عمق الغوص في المحيط</span><strong id="dpVal">15 متراً</strong></label>
          <input type="range" class="blab-slider" id="dpSlider" min="5" max="115" step="5" value="15">
        </div>
        <div class="blab-metrics">
          <div class="blab-metric"><span>الألوان المخترقة لهذا العمق</span><strong id="dpLight" style="font-size:14px;">أزرق + أخضر</strong></div>
          <div class="blab-metric"><span>الطحالب المزدهرة هنا</span><strong id="dpAlgae" style="font-size:14px;">البنية والذهبية والخضراء</strong></div>
          <div class="blab-metric"><span>الصبغة الفعّالة</span><strong id="dpPig" style="font-size:14px;">الكلوروفيل + الكاروتين</strong></div>
        </div>
        <div class="blab-note" id="dpNote"></div>
      `;
      const update = (d) => {
        const depth = Number(d);
        body.querySelector("#dpVal").textContent = `${depth} متراً`;
        if (depth <= 10) {
          body.querySelector("#dpLight").textContent = "أحمر + أخضر + أزرق";
          body.querySelector("#dpAlgae").textContent = "الطحالب الخضراء والدياتومات";
          body.querySelector("#dpPig").textContent = "الكلوروفيل (أساسي)";
          body.querySelector("#dpNote").textContent = "قرب السطح تصل جميع ألوان الطيف بما فيها الضوء الأحمر، فتزدهر الطحالب الخضراء المعتمدة على الكلوروفيل.";
        } else if (depth <= 60) {
          body.querySelector("#dpLight").textContent = "الأخضر والأزرق (اختفى الأحمر)";
          body.querySelector("#dpAlgae").textContent = "الطحالب البنية والذهبية والدياتومات";
          body.querySelector("#dpPig").textContent = "الكاروتين وفيوكوزانثين";
          body.querySelector("#dpNote").innerHTML = "<strong>إجابة السؤال المقالي (ص 119):</strong> اختفى الضوء الأحمر تماماً؛ لكن صبغة «الكاروتين» الثانوية تمتص الضوء الأخضر المخترق للماء، فتمكّن الطحالب من البناء الضوئي تحت السطح.";
        } else {
          body.querySelector("#dpLight").textContent = "الأزرق والبنفسجي فقط";
          body.querySelector("#dpAlgae").textContent = "الطحالب الحمراء (مثل الكورالين)";
          body.querySelector("#dpPig").textContent = "صبغة فيكوبلن (Phycobilin)";
          body.querySelector("#dpNote").textContent = "في الأعماق السحيقة (حتى 100م وأكثر) تستطيع الطحالب الحمراء وحدها البناء الضوئي بفضل صبغة «فيكوبلن» التي تمتص الضوء الأزرق والأخضر والبنفسجي، كما تسهم في بناء الشعاب المرجانية.";
        }
      };
      body.querySelector("#dpSlider").addEventListener("input", (e) => update(e.target.value));
      update(45);
    }

    el.querySelectorAll("[data-m]").forEach(btn => {
      btn.onclick = () => {
        el.querySelectorAll("[data-m]").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        if (btn.dataset.m === "stim") renderStimuli();
        else renderDepth();
      };
    });
    renderStimuli();
  }

  /* ---- منقول من js/ch5-studio.js ---- */
  function mountCh5RevLab(el) {
    el.innerHTML = `
      <div class="blab-controls">
        <button type="button" class="blab-btn active" data-m="mold">مختبر نمو العفن والملح (ص 129 و 140)</button>
        <button type="button" class="blab-btn" data-m="asp">تحليل بيانات نبات الهليون (ص 136)</button>
      </div>
      <div id="c5rBody"></div>
    `;
    const body = el.querySelector("#c5rBody");

    function renderMoldLab() {
      let moist = true, salt = false, temp = 28;
      function draw() {
        let growth = 0;
        if (moist) {
          growth = temp < 8 ? 18 : temp <= 35 ? 92 : 35;
          if (salt) growth = Math.max(8, Math.round(growth * 0.22));
        } else {
          growth = 5;
        }
        body.innerHTML = `
          <div class="blab-controls">
            <button type="button" class="blab-btn ${moist ? "active" : ""}" id="mlMoist">${moist ? "💧 خبز رطب" : "🌵 خبز جاف"}</button>
            <button type="button" class="blab-btn ${salt ? "active" : ""}" id="mlSalt">${salt ? "🧂 مضاف إليه ملح (مادة حافظة)" : "🍞 بدون ملح (ضابط)"}</button>
          </div>
          <div class="blab-slider-row">
            <label><span>درجة حرارة التخزين</span><strong>${temp}°C ${temp <= 6 ? "(ثلاجة)" : temp >= 24 && temp <= 32 ? "(دافئة مثالية)" : ""}</strong></label>
            <input type="range" class="blab-slider" id="mlTemp" min="2" max="45" value="${temp}">
          </div>
          <div class="blab-metrics">
            <div class="blab-metric"><span>تغطية العفن بعد 7 أيام</span><strong style="color:${growth > 60 ? "#f43f5e" : "#10b981"};">${growth}%</strong></div>
            <div class="blab-metric"><span>سرعة انتشار السيقان الهوائية</span><strong style="font-size:14px;">${growth > 60 ? "سريعة جداً" : growth > 20 ? "بطيئة" : "متوقفة تقريباً"}</strong></div>
          </div>
          <div class="blab-note">
            ${!moist ? "<strong>الجفاف يوقف العفن:</strong> تحتاج أبواغ الفطريات إلى الرطوبة لتنبت وتكوّن خيوطاً فطرية." :
              salt ? "<strong>تأثير ملح الطعام (تجربة ٥-٢ ص 129):</strong> سحب كلوريد الصوديوم الماء من خلايا العفن بالخاصية الأسموزية فثبّط نموه بشكل كبير، ولذلك يُستخدم مادة حافظة للأطعمة." :
              temp <= 8 ? "<strong>التبريد في الثلاجة (ص 140):</strong> يبطئ البرودة نشاط إنزيمات العفن ويقلل سرعة نموه مقارنة بحرارة الغرفة." :
              "<strong>ظروف مثالية لنمو العفن (رطوبة + دفء + بلا ملح):</strong> تنبت الأبواغ وتنتشر السيقان الهوائية وتغطي الخبز خلال 5–7 أيام."}
          </div>
        `;
        body.querySelector("#mlMoist").onclick = () => { moist = !moist; draw(); };
        body.querySelector("#mlSalt").onclick = () => { salt = !salt; draw(); };
        body.querySelector("#mlTemp").addEventListener("input", (e) => { temp = Number(e.target.value); draw(); });
      }
      draw();
    }

    function renderAsparagus() {
      body.innerHTML = `
        <div class="blab-metrics" style="margin-top:0;">
          <div class="blab-metric"><span>عدد الأوراق (قبل ← بعد)</span><strong>78.2 ← 89.1</strong></div>
          <div class="blab-metric"><span>نسبة زيادة العدد</span><strong>+13.9%</strong></div>
          <div class="blab-metric"><span>كتلة الأوراق (قبل ← بعد)</span><strong>1843.2 ← 2266.1</strong></div>
          <div class="blab-metric"><span>نسبة زيادة الكتلة</span><strong>+22.9%</strong></div>
        </div>
        <div class="blab-note">
          <strong>تحليل بيانات مختبر ٥-١ (ص 136):</strong> إضافة بلورات ملح الطعام للتربة قلّلت ضرر فطر الذبول الوعائي الكيسي (<em>Fusarium oxysporum</em>) الذي يسد أوعية الماء في نبات الهليون، فارتفع عدد الأوراق الجديدة بنسبة <strong>13.9%</strong> وكتلتها بنسبة <strong>22.9%</strong>.
        </div>
      `;
    }

    el.querySelectorAll("[data-m]").forEach(btn => {
      btn.onclick = () => {
        el.querySelectorAll("[data-m]").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        if (btn.dataset.m === "mold") renderMoldLab();
        else renderAsparagus();
      };
    });
    renderMoldLab();
  }

  /* ---- منقول من js/ch6-studio.js ---- */
  function mountCh6RevLab(el) {
    const zones = {
      top: { label: "قطاع من المنطقة العليا للجنين", result: "تضاعف الرأس", explain: "نقل النسيج الجنيني من المنطقة العليا إلى سائل الجاسترولا أدى إلى نمو رأس إضافي في مقدمة الحيوان (إجابة س34 ص 178)." },
      mid: { label: "قطاع من المنطقة الوسطى للجنين", result: "تضاعف البطن", explain: "نقل نسيج المنطقة الوسطى أدى إلى نمو وتضاعف تراكيب منطقة البطن في الحيوان النامي." },
      bot: { label: "قطاع من المنطقة السفلية (نمو الذيل)", result: "تضاعف الذيل", explain: "نقل القطاع المسؤول عن الذيل إلى سائل الجاسترولا أدى إلى نمو ذيل ثانٍ إضافي (إجابة س35 و س36 ص 178)." }
    };
    let z = "top";
    function draw() {
      const cur = zones[z];
      el.innerHTML = `
        <div class="blab-controls">
          ${Object.entries(zones).map(([k, v]) => `<button type="button" class="blab-btn ${k === z ? "active" : ""}" data-z="${k}">🔬 ${v.label}</button>`).join("")}
        </div>
        <div class="blab-metrics">
          <div class="blab-metric"><span>المصدر الجنيني</span><strong style="font-size:14px;">${cur.label}</strong></div>
          <div class="blab-metric"><span>النتيجة في الحيوان النامي</span><strong style="color:#f59e0b;">${cur.result}</strong></div>
        </div>
        <div class="blab-note"><strong>تحليل أسئلة المستندات (ص 178):</strong> ${cur.explain}</div>
      `;
      el.querySelectorAll("[data-z]").forEach(b => { b.onclick = () => { z = b.dataset.z; draw(); }; });
    }
    draw();
  }

  /* ---- منقول من js/ch7-studio.js ---- */
  function mountCh7Lesson3Lab(el) {
    let trial = "red";
    function draw() {
      const isRed = trial === "red";
      const redPct = isRed ? 86 : 11;
      const whitePct = isRed ? 19 : 76;
      const nonePct = isRed ? 10 : 28;
      el.innerHTML = `
        <div class="blab-controls">
          <button type="button" class="blab-btn ${isRed ? "active" : ""}" data-tr="red">🔴 بعد مشاهدة اختيار الكرة الحمراء</button>
          <button type="button" class="blab-btn ${!isRed ? "active" : ""}" data-tr="white">⚪ بعد مشاهدة اختيار الكرة البيضاء</button>
        </div>
        <div class="blab-metrics">
          <div class="blab-metric"><span>اختيار الكرة الحمراء</span><strong style="color:#ef4444;">~${redPct}%</strong></div>
          <div class="blab-metric"><span>اختيار الكرة البيضاء</span><strong style="color:#e2e8f0;">~${whitePct}%</strong></div>
          <div class="blab-metric"><span>لم يختر شيئاً</span><strong style="color:#94a3b8;">~${nonePct}%</strong></div>
        </div>
        <div class="blab-note">
          <strong>استنتاج مختبر تحليل البيانات ٧-٢ (ص 198):</strong> ${isRed
            ? "الأخطبوطات غير المدربة التي راقبت أخطبوطاً يختار الكرة الحمراء اندفعت لاختيار <strong>الكرة الحمراء بنسبة ~86%</strong>؛ مما يثبت ذكاء الأخطبوط وتعلّمه بالمشاهدة فقط!"
            : "الأخطبوطات غير المدربة التي راقبت أخطبوطاً يختار الكرة البيضاء انتقت <strong>الكرة البيضاء بنسبة ~76%</strong> (مقابل ~11% فقط للحمراء)، مؤكدةً التعلم بالملاحظة."}
        </div>
      `;
      el.querySelectorAll("[data-tr]").forEach(b => { b.onclick = () => { trial = b.dataset.tr; draw(); }; });
    }
    draw();
  }

  /* ---- منقول من js/ch7-studio.js ---- */
  function mountCh7RevLab(el) {
    const creatures = [
      { name: "البلاناريا (مفلطحة)", move: "انزلاق سلس بالأهداب البطنية + مخاط", adapt: "جسم مسطح رقيق يلائم الانزلاق في الماء والالتصاق بالسطوح." },
      { name: "دودة الخل (أسطوانية)", move: "تلوٍ وحركة منجلية سريعة", adapt: "انقباض متبادل للعضلات الطولية ضد سائل التجويف الكاذب." },
      { name: "حلزون اليابسة (رخويات)", move: "زحف بطيء بموجات انقباض القدم العضلية + مخاط", adapt: "المخاط يقلل الاحتكاك ويسمح بالزحف على السطوح الخشنة." },
      { name: "دودة الأرض (حلقية)", move: "انقباض متعاقب للعضلات الدائرية والطولية + هلب", adapt: "التقسيم والهلب يمنحانها حفر التربة والحركة للأمام والخلف والهروب بالسباحة عند الخطر." }
    ];
    let i = 0;
    function draw() {
      const c = creatures[i];
      el.innerHTML = `
        <div class="blab-controls">
          ${creatures.map((x, idx) => `<button type="button" class="blab-btn ${idx === i ? "active" : ""}" data-cr="${idx}">${x.name}</button>`).join("")}
        </div>
        <div class="blab-metrics">
          <div class="blab-metric"><span>آلية الحركة تحت المجهر</span><strong style="font-size:14px;">${c.move}</strong></div>
        </div>
        <div class="blab-note"><strong>تحليل مختبر الأحياء (ص 207):</strong> ${c.adapt}</div>
      `;
      el.querySelectorAll("[data-cr]").forEach(b => { b.onclick = () => { i = Number(b.dataset.cr); draw(); }; });
    }
    draw();
  }

  /* ---- منقول من js/ref-studio.js ---- */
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

  /* ---- منقول من js/ref-studio.js ---- */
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

  /* ==================== بيانات الدروس (العنوان + الوصف + المختبر) ==================== */
  const LESSONS = {
    '1-rev': { badge: 'مختبر مراجعة ١', mount: mountCh1RevLab,
      title: 'مختبر الإثراء والاختبار المقنن (جول كُب + تبريد البذور)',
      desc: 'جرّب تجربة الدكتورة جول كُب حول وقاية الميلانين من الأشعة السينية (ص 30)، ثم اختبر مدة تخزين البذور في المجمد (ص 35).' },
    '2-rev': { badge: 'مختبر مراجعة ٢', mount: mountDnaBarcodeLab,
      title: 'ماسح شريط شفرات DNA التفاعلي (جين COI — ص 54)',
      desc: 'اختر عينة نسيجية لمقارنة أشرطة DNA وتحديد النوع الحيواني وأقرب الأنواع إليه وراثياً.' },
    '4-1': { badge: 'مختبر ٤-١', mount: mountCh4Lesson1Lab,
      title: 'مختبر تصنيف الطلائعيات حسب طريقة التغذي',
      desc: 'افحص 5 عينات من الدرس ٤-١ وصنّف كل منها إلى مجموعتها الصحيحة (الأوليات، الطحالب، أو الشبيهة بالفطريات).' },
    '4-rev': { badge: 'مختبر مراجعة ٤', mount: mountCh4RevLab,
      title: 'استجابة الأوليات للمثيرات (ص 113) + غوّاص أعماق الطحالب (ص 119)',
      desc: 'اختبر الاستجابات الفطرية الموجبة والسالبة للأوليات، ثم غُص من 5م إلى 115م لاكتشاف دور صبغتي الكاروتين والفيكوبلن.' },
    '5-rev': { badge: 'مختبر مراجعة ٥', mount: mountCh5RevLab,
      title: 'العوامل المؤثرة في نمو العفن (ص 129 و 140) + بيانات الهليون',
      desc: 'تحكّم في الرطوبة ودرجة الحرارة وإضافة الملح لتجربة نمو عفن الخبز، ثم راجع نسب بيانات مختبر نبات الهليون.' },
    '6-rev': { badge: 'مختبر مراجعة ٦', mount: mountCh6RevLab,
      title: 'مختبر زراعة أنسجة الجاسترولا (أسئلة المستندات ص 178)',
      desc: 'اختر المنطقة الجنينية المزروعة داخل سائل الجاسترولا وشاهد العضو المتضاعف الناتج في البرمائي.' },
    '7-3': { badge: 'مختبر ٧-٣', mount: mountCh7Lesson3Lab,
      title: 'ذكاء الأخطبوط والتعلم بالمشاهدة (تحليل البيانات ٧-٢ ص 198)',
      desc: 'استعرض نتائج تجربة اختيار الكرة الحمراء والبيضاء للأخطبوطات غير المدربة وقارن النسب المئوية.' },
    '7-rev': { badge: 'مختبر مراجعة ٧', mount: mountCh7RevLab,
      title: 'مقارنة حركة الديدان والرخويات (ص 207)',
      desc: 'قارن بين حركة البلاناريا ودودة الخل وحلزون اليابسة ودودة الأرض وتكيّف شكل كل منها.' },
    'ref-1': { badge: 'مرجعيات الطالب', mount: mountRef1Lab,
      title: 'مستكشف الممالك الست المرجعي (ص 245 – 249)',
      desc: 'تصفّح الممالك الست واستعرض أمثلتها وخصائصها المرجعية السريعة قبل الاختبار.' },
    'ref-2': { badge: 'مرجعيات الطالب', mount: mountRef2Lab,
      title: 'المقارنة التفاعلية: الخلية النباتية مقابل الحيوانية (ص 250)',
      desc: 'اختبر مهارتك في التمييز بين العضيات المشتركة والعضيات المميزة لكل خلية.' }
  };

  function makeSim(cfg) {
    return function (el) {
      el.innerHTML = `
        <div class="lsim-wrap sim-wrap">
          <div class="sim-head"><span class="sim-badge">${cfg.badge}</span><h4 class="sim-title">${cfg.title}</h4></div>
          <p class="lsim-desc">${cfg.desc}</p>
          <div class="lsim-body"></div>
        </div>`;
      cfg.mount(el.querySelector('.lsim-body'));
    };
  }

  /* ==================== التسجيل والربط مع BioKSA ==================== */
  function boot() {
    const BK = window.BioKSA;
    if (!BK) { setTimeout(boot, 100); return; }
    injectStyles();
    Object.entries(LESSONS).forEach(([id, cfg]) => BK.registerSim(id, makeSim(cfg)));
    // إن كان الدرس الحالي أحد دروسنا وقد رُكّبت له البطاقات قبل تسجيلنا، نعيد التركيب
    const st = BK.getState();
    const target = document.getElementById('bio-sim-mount');
    if (st && st.lesson && LESSONS[st.lesson.id] && target) BK.mountSim(st.lesson.id, target);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
