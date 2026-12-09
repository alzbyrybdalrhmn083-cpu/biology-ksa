/**
 * مدير التجارب والمحاكيات التفاعلية — منصة biology-ksa (أحياء ١)
 * يركّب التجارب داخل #bio-sim-mount عبر window.BioKSA
 */
(() => {
  'use strict';

  const STYLE_ID = 'sim-manager-styles';
  let currentLesson = null;

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = `
      .sim-wrap{display:flex;flex-direction:column;gap:10px;color:inherit;font-family:inherit;direction:rtl}
      .sim-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
      .sim-badge{font-size:11px;font-weight:800;padding:3px 10px;border-radius:999px;background:rgba(16,185,129,.16);color:#10b981;border:1px solid rgba(16,185,129,.3)}
      .sim-title{margin:0;font-size:14.5px;font-weight:800;line-height:1.45}
      .sim-canvas-box{position:relative;width:100%;border-radius:14px;overflow:hidden;background:rgba(4,16,27,.78);border:1px solid rgba(52,211,153,.24)}
      [data-theme="light"] .sim-canvas-box{background:rgba(15,23,42,.92)}
      .sim-canvas{display:block;width:100%;height:175px}
      .sim-row{display:flex;flex-wrap:wrap;gap:6px}
      .sim-btn{appearance:none;padding:7px 11px;border-radius:10px;border:1px solid rgba(52,211,153,.28);background:rgba(16,185,129,.08);color:inherit;font-family:inherit;font-size:12px;font-weight:700;cursor:pointer;transition:.18s}
      .sim-btn:hover{background:rgba(16,185,129,.2);border-color:#10b981}
      .sim-btn.active{background:#10b981;color:#031510;border-color:#6ee7b7}
      .sim-btn.ok{background:rgba(16,185,129,.28);border-color:#10b981}
      .sim-btn.bad{background:rgba(239,68,68,.24);border-color:#ef4444}
      .sim-slider-box{display:flex;flex-direction:column;gap:4px;padding:8px 10px;border-radius:11px;background:rgba(16,185,129,.07);border:1px solid rgba(52,211,153,.18)}
      .sim-slider-top{display:flex;justify-content:space-between;font-size:12px;font-weight:700}
      .sim-range{width:100%;accent-color:#10b981;cursor:pointer}
      .sim-metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(92px,1fr));gap:6px}
      .sim-metric{padding:8px;border-radius:11px;background:rgba(56,189,248,.08);border:1px solid rgba(56,189,248,.2);text-align:center}
      .sim-metric span{display:block;font-size:10.5px;opacity:.8;margin-bottom:2px}
      .sim-metric strong{font-size:13px;color:#10b981}
      .sim-note{padding:9px 11px;border-radius:11px;background:rgba(16,185,129,.1);border-right:3px solid #10b981;font-size:12.3px;line-height:1.68}
      .sim-fc{min-height:132px;padding:16px;border-radius:14px;background:linear-gradient(135deg,rgba(16,185,129,.14),rgba(56,189,248,.1));border:1px solid rgba(52,211,153,.32);display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;cursor:pointer;transition:transform .2s}
      .sim-fc:hover{transform:translateY(-2px)}
      .sim-fc-tag{font-size:11px;font-weight:800;color:#38bdf8;margin-bottom:6px}
      .sim-fc-txt{font-size:14px;font-weight:700;line-height:1.7}
    `;
    document.head.appendChild(s);
  }

  function setupCanvas(cv, h) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(cv.clientWidth || 300, 260);
    cv.width = w * dpr;
    cv.height = h * dpr;
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  /* ==================== 1-1: محاكي الاتزان الداخلي ==================== */
  function simHomeostasis(el) {
    let temp = 24, raf = 0, t = 0;
    el.innerHTML = `
      <div class="sim-wrap">
        <div class="sim-head"><span class="sim-badge">محاكي حي ١-١</span><h4 class="sim-title">الاتزان الداخلي لدرجة حرارة الجسم</h4></div>
        <div class="sim-canvas-box"><canvas class="sim-canvas" id="simHomeoCv"></canvas></div>
        <div class="sim-slider-box">
          <div class="sim-slider-top"><span>حرارة البيئة الخارجية</span><strong id="simHTVal">24°C</strong></div>
          <input type="range" class="sim-range" id="simHTSl" min="0" max="50" value="24">
        </div>
        <div class="sim-metrics">
          <div class="sim-metric"><span>حرارة الجسم</span><strong id="simHBVal">37.0°C</strong></div>
          <div class="sim-metric"><span>الأوعية الدموية</span><strong id="simHVVal">طبيعية</strong></div>
          <div class="sim-metric"><span>الاستجابة</span><strong id="simHRVal">متزن</strong></div>
        </div>
        <div class="sim-note" id="simHNote">الجسم في حالة اتزان مثالية (37°C). حرّك المؤشر لملاحظة الاستجابة الفورية.</div>
      </div>`;

    const cv = el.querySelector('#simHomeoCv');
    const sl = el.querySelector('#simHTSl');
    const drops = Array.from({ length: 14 }, (_, i) => ({ x: 25 + i * 20, y: Math.random() * 140, v: 0.7 + Math.random() * 0.8 }));

    function updateText() {
      el.querySelector('#simHTVal').textContent = `${temp}°C`;
      const bodyT = (37 + (temp - 24) * 0.025).toFixed(1);
      el.querySelector('#simHBVal').textContent = `${bodyT}°C`;
      if (temp > 30) {
        el.querySelector('#simHVVal').textContent = 'توسّع (فقد حرارة)';
        el.querySelector('#simHRVal').textContent = 'تعرّق نشط 💧';
        el.querySelector('#simHNote').innerHTML = '<strong>طقس حار:</strong> تتوسع الأوعية القريبة من الجلد وتفرز الغدد العرقية العرق لتبريد الجسم وحفظ حرارته قرب 37°C.';
      } else if (temp < 14) {
        el.querySelector('#simHVVal').textContent = 'تضيّق (حفظ حرارة)';
        el.querySelector('#simHRVal').textContent = 'ارتعاش عضلي 🥶';
        el.querySelector('#simHNote').innerHTML = '<strong>طقس بارد:</strong> تنقبض الأوعية الدموية لتقليل فقد الحرارة، وترتعش العضلات لتوليد حرارة داخلية.';
      } else {
        el.querySelector('#simHVVal').textContent = 'متوسطة طبيعية';
        el.querySelector('#simHRVal').textContent = 'اتزان مستقر ✓';
        el.querySelector('#simHNote').innerHTML = '<strong>بيئة معتدلة:</strong> يعمل التنظيم الحراري بأقل جهد للحفاظ على الاتزان الداخلي.';
      }
    }
    sl.oninput = () => { temp = Number(sl.value); updateText(); };
    updateText();

    function draw() {
      raf = requestAnimationFrame(draw);
      t += 0.05;
      const { ctx, w, h } = setupCanvas(cv, 175);
      const hot = temp > 30, cold = temp < 14;
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, hot ? '#3a1114' : cold ? '#0a2240' : '#07222c');
      bg.addColorStop(1, '#04101b');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

      // طبقة الجلد
      ctx.fillStyle = '#c89b7b'; ctx.fillRect(0, 42, w, 16);
      ctx.fillStyle = '#996d51'; ctx.fillRect(0, 58, w, 117);

      // الوعاء الدموي يتوسع أو ينقبض
      const shiver = cold ? Math.sin(t * 9) * 2.5 : 0;
      const vesselH = hot ? 34 : cold ? 12 : 22;
      const vy = 112 + shiver;
      ctx.fillStyle = hot ? '#ef4444' : cold ? '#60a5fa' : '#f43f5e';
      ctx.beginPath();
      ctx.roundRect(14, vy - vesselH / 2, w - 28, vesselH, vesselH / 2);
      ctx.fill();

      // كريات دم تتحرك داخل الوعاء
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      for (let i = 0; i < 8; i++) {
        const rx = ((t * (hot ? 24 : cold ? 9 : 15) + i * 44) % (w - 40)) + 20;
        ctx.beginPath(); ctx.ellipse(rx, vy, 7, Math.max(3, vesselH * 0.22), 0, 0, Math.PI * 2); ctx.fill();
      }

      // قطرات عرق عند الحر
      if (hot) {
        ctx.fillStyle = '#38bdf8';
        drops.forEach(d => {
          d.y -= d.v * ((temp - 28) / 10);
          if (d.y < 8) d.y = 44;
          ctx.beginPath(); ctx.arc((d.x % (w - 30)) + 15, d.y, 3.2, 0, Math.PI * 2); ctx.fill();
        });
      }

      ctx.fillStyle = '#f8fafc'; ctx.font = '700 12px Cairo,Tahoma,sans-serif'; ctx.textAlign = 'right';
      ctx.fillText(hot ? 'توسّع وعائي + تبخّر العرق' : cold ? 'انقباض وعائي + ارتعاش عضلي' : 'قطر وعائي طبيعي (37°C)', w - 12, 24);
    }
    draw();
    return () => cancelAnimationFrame(raf);
  }

  /* ==================== 1-2: المجهر الافتراضي + تجربة النورس ==================== */
  function simMicroscope(el) {
    let tab = 'scope', mag = 100, focus = 65, light = 85, slide = 'cell', raf = 0, t = 0;
    const slides = {
      cell: { name: 'خلية حيوانية', optimal: 65, info: 'تظهر النواة المركزية والغشاء البلازمي المرن بدون جدار خلوي.' },
      plant: { name: 'خلية نباتية', optimal: 72, info: 'تظهر خلايا منتظمة بجدار خلوي وبلاستيدات خضراء وفجوة عصارية.' },
      paramecium: { name: 'براميسيوم حي', optimal: 58, info: 'كائن وحيد الخلية يتحرك بالأهداب وتظهر فيه الفجوتان المنقبضتان.' },
      bacteria: { name: 'بكتيريا عصوية', optimal: 82, info: 'بدائية النوى صغيرة جداً؛ تحتاج تكبير 400× وضبط دقيق للبؤرة.' }
    };

    function render() {
      cancelAnimationFrame(raf);
      el.innerHTML = `
        <div class="sim-wrap">
          <div class="sim-row">
            <button type="button" class="sim-btn ${tab === 'scope' ? 'active' : ''}" data-tb="scope">🔬 المجهر الافتراضي</button>
            <button type="button" class="sim-btn ${tab === 'gull' ? 'active' : ''}" data-tb="gull">🐦 تجربة طيور النورس</button>
          </div>
          <div id="sim12Body"></div>
        </div>`;
      el.querySelectorAll('[data-tb]').forEach(b => { b.onclick = () => { tab = b.dataset.tb; render(); }; });
      const body = el.querySelector('#sim12Body');

      if (tab === 'gull') {
        let group = 'exp';
        const drawGull = () => {
          body.innerHTML = `
            <div class="sim-wrap">
              <div class="sim-row">
                <button type="button" class="sim-btn ${group === 'ctrl' ? 'active' : ''}" data-g="ctrl">المجموعة الضابطة (غذاء طبيعي)</button>
                <button type="button" class="sim-btn ${group === 'exp' ? 'active' : ''}" data-g="exp">المجموعة التجريبية (غذاء إضافي)</button>
              </div>
              <div class="sim-metrics">
                <div class="sim-metric"><span>المتغير المستقل</span><strong>كمية الغذاء</strong></div>
                <div class="sim-metric"><span>المتغير التابع</span><strong>${group === 'exp' ? 'زيادة طاقة/تكاثر ✓' : 'المعدل الطبيعي (مرجع)'}</strong></div>
                <div class="sim-metric"><span>الثوابت</span><strong>نفس النوع والموسم</strong></div>
              </div>
              <div class="sim-note">${group === 'exp'
                ? '<strong>المجموعة التجريبية:</strong> تتلقى العامل المستقل (غذاء إضافياً) لقياس أثره على المتغير التابع (الطاقة والنجاح التكاثري).'
                : '<strong>المجموعة الضابطة:</strong> تُترك بظروفها الطبيعية للمقارنة والتحقق من أن التغير ناتج عن المتغير المستقل فقط.'}</div>
            </div>`;
          body.querySelectorAll('[data-g]').forEach(b => { b.onclick = () => { group = b.dataset.g; drawGull(); }; });
        };
        drawGull();
        return;
      }

      body.innerHTML = `
        <div class="sim-wrap">
          <div class="sim-row">${Object.entries(slides).map(([k, v]) => `<button type="button" class="sim-btn ${slide === k ? 'active' : ''}" data-sl="${k}">${v.name}</button>`).join('')}</div>
          <div class="sim-canvas-box"><canvas class="sim-canvas" id="simScopeCv"></canvas></div>
          <div class="sim-row">
            ${[40, 100, 400].map(m => `<button type="button" class="sim-btn ${mag === m ? 'active' : ''}" data-mg="${m}">عدسة ${m}×</button>`).join('')}
          </div>
          <div class="sim-slider-box">
            <div class="sim-slider-top"><span>الضابط الدقيق (البؤرة)</span><strong id="simFocV">${focus}%</strong></div>
            <input type="range" class="sim-range" id="simFoc" min="0" max="100" value="${focus}">
            <div class="sim-slider-top"><span>شدة الإضاءة</span><strong id="simLgtV">${light}%</strong></div>
            <input type="range" class="sim-range" id="simLgt" min="20" max="100" value="${light}">
          </div>
          <div class="sim-note" id="simScNote">${slides[slide].info}</div>
        </div>`;

      body.querySelectorAll('[data-sl]').forEach(b => { b.onclick = () => { slide = b.dataset.sl; render(); }; });
      body.querySelectorAll('[data-mg]').forEach(b => { b.onclick = () => { mag = Number(b.dataset.mg); render(); }; });
      body.querySelector('#simFoc').oninput = e => { focus = Number(e.target.value); body.querySelector('#simFocV').textContent = focus + '%'; };
      body.querySelector('#simLgt').oninput = e => { light = Number(e.target.value); body.querySelector('#simLgtV').textContent = light + '%'; };

      const cv = body.querySelector('#simScopeCv');
      function loop() {
        raf = requestAnimationFrame(loop);
        t += 0.03;
        const { ctx, w, h } = setupCanvas(cv, 175);
        ctx.fillStyle = '#020810'; ctx.fillRect(0, 0, w, h);
        const cx = w / 2, cy = h / 2, rad = Math.min(w, h) * 0.44;

        ctx.save();
        ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.clip();
        const lVal = Math.round(light * 2.3);
        ctx.fillStyle = `rgb(${Math.round(lVal * 0.85)}, ${Math.round(lVal * 0.96)}, ${lVal})`;
        ctx.fillRect(0, 0, w, h);

        const blurPx = Math.abs(focus - slides[slide].optimal) * 0.16;
        ctx.filter = `blur(${blurPx.toFixed(1)}px)`;
        const sc = mag === 40 ? 0.55 : mag === 100 ? 1.0 : 1.75;
        ctx.translate(cx, cy); ctx.scale(sc, sc);

        if (slide === 'cell') {
          [[-35, -18], [28, 12], [-8, 32]].forEach(([x, y]) => {
            ctx.fillStyle = 'rgba(56,189,248,0.45)'; ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.ellipse(x, y, 26, 20, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#6d28d9'; ctx.beginPath(); ctx.arc(x - 3, y, 7, 0, Math.PI * 2); ctx.fill();
          });
        } else if (slide === 'plant') {
          for (let gx = -2; gx <= 1; gx++) for (let gy = -1; gy <= 1; gy++) {
            const x = gx * 46 + 10, y = gy * 34;
            ctx.fillStyle = 'rgba(134,239,172,0.45)'; ctx.strokeStyle = '#15803d'; ctx.lineWidth = 2.5;
            ctx.strokeRect(x, y, 42, 30); ctx.fillRect(x, y, 42, 30);
            ctx.fillStyle = '#16a34a';
            for (let c = 0; c < 4; c++) { ctx.beginPath(); ctx.arc(x + 10 + c * 7, y + 10 + (c % 2) * 10, 3, 0, Math.PI * 2); ctx.fill(); }
          }
        } else if (slide === 'paramecium') {
          const px = Math.sin(t) * 24, py = Math.cos(t * 0.8) * 14;
          ctx.translate(px, py); ctx.rotate(Math.cos(t) * 0.35);
          ctx.fillStyle = 'rgba(16,185,129,0.55)'; ctx.strokeStyle = '#065f46'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(0, 0, 34, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#7c3aed'; ctx.beginPath(); ctx.ellipse(0, 0, 9, 5, 0, 0, Math.PI * 2); ctx.fill();
          const pr = 4 + Math.sin(t * 4) * 2;
          ctx.fillStyle = '#0284c7'; ctx.beginPath(); ctx.arc(-20, 0, pr, 0, Math.PI * 2); ctx.arc(20, 0, pr, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.fillStyle = '#7c3aed';
          for (let i = 0; i < 14; i++) {
            ctx.save();
            ctx.translate(Math.sin(i * 1.7 + t * 0.2) * 52, Math.cos(i * 2.1) * 40);
            ctx.rotate(i); ctx.fillRect(-7, -2.5, 14, 5);
            ctx.restore();
          }
        }
        ctx.restore();
        ctx.strokeStyle = '#10b981'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#e2e8f0'; ctx.font = '700 11px Cairo,Tahoma,sans-serif'; ctx.textAlign = 'left';
        ctx.fillText(`${mag}× | ${blurPx < 1.2 ? 'بؤرة حادة ✓' : 'اضبط البؤرة'}`, 10, 20);
      }
      loop();
    }
    render();
    return () => cancelAnimationFrame(raf);
  }

  /* ==================== 2-1: ورشة التسمية الثنائية ==================== */
  function simBinomial(el) {
    const items = [
      { txt: 'homo sapiens', ok: false, fix: 'Homo sapiens', why: 'خطأ: الحرف الأول من اسم الجنس يجب أن يكون كبيراً (H).' },
      { txt: 'Cardinal Cardinalis', ok: false, fix: 'Cardinalis cardinalis', why: 'خطأ: اسم النوع يبدأ دائماً بحرف صغير (c).' },
      { txt: 'Escherichia coli', ok: true, fix: 'Escherichia coli', why: 'صحيح 100%: الجنس بحرف كبير والنوع بحرف صغير وبخط مائل.' },
      { txt: 'URSUS AMERICANUS', ok: false, fix: 'Ursus americanus', why: 'خطأ: لا تُكتب جميع الحروف كبيرة؛ فقط الحرف الأول من الجنس.' }
    ];
    let i = 0, locked = false;
    function draw() {
      const it = items[i];
      el.innerHTML = `
        <div class="sim-wrap">
          <div class="sim-head"><span class="sim-badge">ورشة لينيوس (${i + 1}/${items.length})</span><h4 class="sim-title">افحص صحة الاسم العلمي</h4></div>
          <div class="sim-fc" style="min-height:78px;cursor:default;"><div class="sim-fc-txt" dir="ltr" style="font-style:italic;font-size:18px;color:#38bdf8;">${it.txt}</div></div>
          <div class="sim-row">
            <button type="button" class="sim-btn" data-ans="1">✅ مكتوب بشكل صحيح</button>
            <button type="button" class="sim-btn" data-ans="0">❌ فيه خطأ علمي</button>
          </div>
          <div class="sim-note" id="sim21N">هل يتبع هذا الاسم قواعد التسمية الثنائية للينيوس؟</div>
        </div>`;
      el.querySelectorAll('[data-ans]').forEach(b => {
        b.onclick = () => {
          if (locked) return; locked = true;
          const userOk = b.dataset.ans === '1';
          const right = userOk === it.ok;
          b.classList.add(right ? 'ok' : 'bad');
          el.querySelector('#sim21N').innerHTML = `<strong>${right ? 'أحسنت!' : 'انتبه:'}</strong> ${it.why} <br>الصيغة السليمة: <em dir="ltr" style="color:#6ee7b7;font-weight:800;">${it.fix}</em>
            <div style="margin-top:8px;"><button type="button" class="sim-btn active" id="sim21Nx">المثال التالي ←</button></div>`;
          el.querySelector('#sim21Nx').onclick = () => { locked = false; i = (i + 1) % items.length; draw(); };
        };
      });
    }
    draw();
  }

  /* ==================== 2-2: المفتاح التصنيفي التفاعلي ==================== */
  function simTaxonomyKey(el) {
    const samples = [
      { clue: 'بدائي النوى، جداره الخلوي خالٍ من الببتيدوجليكان ويعيش في ينابيع كبريتية ساخنة:', ans: 'مملكة البدائيات', why: 'البدائيات تفتقر للببتيدوجليكان وتعيش بالبيئات القاسية.' },
      { clue: 'بدائي النوى، جداره الخلوي يحوي ببتيدوجليكان ويتكاثر بالانقسام الثنائي:', ans: 'مملكة البكتيريا', why: 'وجود الببتيدوجليكان هو الفارق الحاسم بين البكتيريا والبدائيات.' },
      { clue: 'حقيقي النوى، غير ذاتي التغذي، جداره الخلوي من الكايتين ويهضم خارجياً:', ans: 'مملكة الفطريات', why: 'الفطريات جدارها كايتيني وتمتص الغذاء بعد هضمه خارجياً.' },
      { clue: 'حقيقي النوى، متعدد الخلايا، جداره سليلوزي، ذاتي التغذي بالبناء الضوئي:', ans: 'مملكة النباتات', why: 'النباتات ذاتية التغذي وجدارها من السليلوز.' },
      { clue: 'شريط وراثي محاط بغلاف بروتيني، لا يتكون من خلايا ولا يتضاعف إلا داخل عائل:', ans: 'الفيروسات (خارج الممالك)', why: 'الفيروسات غير حية خلوياً فلا تُصنّف ضمن الممالك الست.' }
    ];
    const opts = ['مملكة البدائيات', 'مملكة البكتيريا', 'مملكة الفطريات', 'مملكة النباتات', 'الفيروسات (خارج الممالك)'];
    let i = 0, locked = false;
    function draw() {
      const s = samples[i];
      el.innerHTML = `
        <div class="sim-wrap">
          <div class="sim-head"><span class="sim-badge">عينة ${i + 1}/${samples.length}</span><h4 class="sim-title">صنّف المخلوق المجهول</h4></div>
          <div class="sim-note">${s.clue}</div>
          <div class="sim-row">${opts.map(o => `<button type="button" class="sim-btn" data-o="${o}">${o}</button>`).join('')}</div>
          <div class="sim-note" id="sim22N">اختر التصنيف الدقيق بناءً على نوع النواة والجدار الخلوي.</div>
        </div>`;
      el.querySelectorAll('[data-o]').forEach(b => {
        b.onclick = () => {
          if (locked) return; locked = true;
          const ok = b.dataset.o === s.ans;
          b.classList.add(ok ? 'ok' : 'bad');
          el.querySelector('#sim22N').innerHTML = `<strong>${ok ? '✅ تصنيف صحيح!' : `❌ الصحيح: ${s.ans}`}</strong> — ${s.why}
            <div style="margin-top:8px;"><button type="button" class="sim-btn active" id="sim22Nx">العينة التالية ←</button></div>`;
          el.querySelector('#sim22Nx').onclick = () => { locked = false; i = (i + 1) % samples.length; draw(); };
        };
      });
    }
    draw();
  }

  /* ==================== 3-1: محاكي دورات الفيروس ==================== */
  function simVirusCycles(el) {
    const modes = {
      lytic: { name: 'دورة التحلل', steps: ['1. الالتصاق بالمستقبل', '2. حقن DNA الفيروسي', '3. تضاعف وتجميع سريع', '4. انفجار الخلية وتحرر الفيروسات'], desc: 'سريعة وتقتل الخلية العائلة فوراً (مثل الرشح والإنفلونزا).' },
      lyso: { name: 'الدورة الاندماجية', steps: ['1. دخول DNA الفيروس', '2. اندماجه مع كروموسوم العائل', '3. انقسام الخلية وتوارثه صامتاً', '4. تنشيطه لاحقاً لدورة التحلل'], desc: 'يبقى الفيروس كامناً لفترة طويلة دون قتل الخلية (مثل القوباء).' },
      hiv: { name: 'الفيروس الارتجاعي HIV', steps: ['1. دخول RNA + إنزيم النسخ العكسي', '2. نسخ RNA إلى DNA', '3. اندماج DNA بنواة العائل', '4. إنتاج فيروسات جديدة بالتبرعم'], desc: 'يستخدم إنزيم النسخ العكسي ويهاجم الخلايا المناعية التائية.' }
    };
    let mode = 'lytic', step = 0;
    function draw() {
      const m = modes[mode];
      el.innerHTML = `
        <div class="sim-wrap">
          <div class="sim-row">${Object.entries(modes).map(([k, v]) => `<button type="button" class="sim-btn ${mode === k ? 'active' : ''}" data-m="${k}">${v.name}</button>`).join('')}</div>
          <div class="sim-metrics">
            ${m.steps.map((st, idx) => `<div class="sim-metric" style="cursor:pointer;${idx === step ? 'border-color:#10b981;background:rgba(16,185,129,.22);' : ''}" data-st="${idx}"><span>المرحلة ${idx + 1}</span><strong style="font-size:11.5px;">${st.replace(/^\d+\.\s*/, '')}</strong></div>`).join('')}
          </div>
          <div class="sim-row">
            <button type="button" class="sim-btn active" id="simVNext">المرحلة التالية ←</button>
          </div>
          <div class="sim-note"><strong>${m.name} — ${m.steps[step]}:</strong> ${m.desc}</div>
        </div>`;
      el.querySelectorAll('[data-m]').forEach(b => { b.onclick = () => { mode = b.dataset.m; step = 0; draw(); }; });
      el.querySelectorAll('[data-st]').forEach(b => { b.onclick = () => { step = Number(b.dataset.st); draw(); }; });
      el.querySelector('#simVNext').onclick = () => { step = (step + 1) % 4; draw(); };
    }
    draw();
  }

  /* ==================== 3-2: الانقسام الثنائي وصبغة جرام ==================== */
  function simBacteriaLab(el) {
    let mins = 120, gram = 'pos';
    function draw() {
      const gens = Math.floor(mins / 20);
      const count = Math.pow(2, gens);
      el.innerHTML = `
        <div class="sim-wrap">
          <div class="sim-head"><span class="sim-badge">الانقسام الثنائي (كل 20 دقيقة)</span></div>
          <div class="sim-slider-box">
            <div class="sim-slider-top"><span>الزمن المنقضي</span><strong>${mins} دقيقة (${(mins / 60).toFixed(1)} ساعة)</strong></div>
            <input type="range" class="sim-range" id="simBMin" min="0" max="360" step="20" value="${mins}">
          </div>
          <div class="sim-metrics">
            <div class="sim-metric"><span>عدد الأجيال (n)</span><strong>${gens}</strong></div>
            <div class="sim-metric"><span>عدد الخلايا (2ⁿ)</span><strong>${count.toLocaleString('en-US')}</strong></div>
          </div>
          <div class="sim-row">
            <button type="button" class="sim-btn ${gram === 'pos' ? 'active' : ''}" data-gr="pos">🟣 موجبة الجرام</button>
            <button type="button" class="sim-btn ${gram === 'neg' ? 'active' : ''}" data-gr="neg">🩷 سالبة الجرام</button>
          </div>
          <div class="sim-note">${gram === 'pos'
            ? '<strong>موجبة الجرام (بنفسجية داكنة):</strong> طبقة ببتيدوجليكان سميكة تحتفظ بالصبغة البنفسجية وتستجيب غالباً للبنسلين.'
            : '<strong>سالبة الجرام (وردية فاتحة):</strong> طبقة ببتيدوجليكان رقيقة يعلوها غشاء دهني خارجي يجعلها أكثر مقاومة لبعض المضادات.'}</div>
        </div>`;
      el.querySelector('#simBMin').oninput = e => { mins = Number(e.target.value); draw(); };
      el.querySelectorAll('[data-gr]').forEach(b => { b.onclick = () => { gram = b.dataset.gr; draw(); }; });
    }
    draw();
  }

  /* ==================== 3-rev: مختبر أطباق بتري والمضادات الحيوية ==================== */
  function simPetriLab(el) {
    let target = 'gpos', drug = 'pen';
    const zones = {
      gpos: { pen: 26, amp: 20, none: 0 },
      gneg: { pen: 6, amp: 22, none: 0 },
      virus: { pen: 0, amp: 0, none: 0 }
    };
    function draw() {
      const z = zones[target][drug];
      el.innerHTML = `
        <div class="sim-wrap">
          <div class="sim-row">
            <button type="button" class="sim-btn ${target === 'gpos' ? 'active' : ''}" data-tg="gpos">بكتيريا موجبة</button>
            <button type="button" class="sim-btn ${target === 'gneg' ? 'active' : ''}" data-tg="gneg">بكتيريا سالبة</button>
            <button type="button" class="sim-btn ${target === 'virus' ? 'active' : ''}" data-tg="virus">فيروس</button>
          </div>
          <div class="sim-row">
            <button type="button" class="sim-btn ${drug === 'pen' ? 'active' : ''}" data-dr="pen">قرص بنسلين</button>
            <button type="button" class="sim-btn ${drug === 'amp' ? 'active' : ''}" data-dr="amp">قرص مضاد واسع</button>
            <button type="button" class="sim-btn ${drug === 'none' ? 'active' : ''}" data-dr="none">قرص ماء (ضابط)</button>
          </div>
          <div class="sim-canvas-box" style="padding:12px;text-align:center;">
            <svg viewBox="0 0 220 130" style="width:100%;max-width:220px;height:125px;">
              <circle cx="110" cy="65" r="56" fill="#0f293a" stroke="#38bdf8" stroke-width="2.5"/>
              <circle cx="110" cy="65" r="50" fill="${target === 'virus' ? '#1e293b' : target === 'gpos' ? 'rgba(139,92,246,0.45)' : 'rgba(244,114,182,0.45)'}"/>
              <circle cx="110" cy="65" r="${10 + z * 1.25}" fill="#04101b" opacity="${z > 0 ? 0.92 : 0}"/>
              <circle cx="110" cy="65" r="9" fill="#f8fafc" stroke="#10b981" stroke-width="2"/>
            </svg>
          </div>
          <div class="sim-metrics">
            <div class="sim-metric"><span>قطر هالة التثبيط</span><strong>${z} mm</strong></div>
            <div class="sim-metric"><span>فعالية المضاد</span><strong>${z >= 18 ? 'فعّال جداً ✓' : z > 0 ? 'ضعيف' : 'غير فعّال ✕'}</strong></div>
          </div>
          <div class="sim-note">${target === 'virus'
            ? '<strong>قاعدة ذهبية:</strong> المضادات الحيوية لا تؤثر إطلاقاً في الفيروسات؛ لأنها تستهدف الجدار الخلوي والعمليات الحيوية للبكتيريا فقط.'
            : 'كلما اتسع قطر هالة التثبيط الشفافة حول القرص دلّ ذلك على حساسية البكتيريا لهذا المضاد الحيوي.'}</div>
        </div>`;
      el.querySelectorAll('[data-tg]').forEach(b => { b.onclick = () => { target = b.dataset.tg; draw(); }; });
      el.querySelectorAll('[data-dr]').forEach(b => { b.onclick = () => { drug = b.dataset.dr; draw(); }; });
    }
    draw();
  }

  /* ==================== 4-2: محاكي الفجوة المنقبضة في البراميسيوم ==================== */
  function simParamecium(el) {
    let salt = 10, raf = 0, t = 0;
    el.innerHTML = `
      <div class="sim-wrap">
        <div class="sim-head"><span class="sim-badge">محاكي حي ٤-٢</span><h4 class="sim-title">الفجوة المنقبضة في البراميسيوم</h4></div>
        <div class="sim-canvas-box"><canvas class="sim-canvas" id="simParCv"></canvas></div>
        <div class="sim-slider-box">
          <div class="sim-slider-top"><span>تركيز الأملاح في الوسط</span><strong id="simPSV">10% (ماء عذب)</strong></div>
          <input type="range" class="sim-range" id="simPSl" min="0" max="100" value="10">
        </div>
        <div class="sim-metrics">
          <div class="sim-metric"><span>انقباضات / دقيقة</span><strong id="simPRate">18</strong></div>
          <div class="sim-metric"><span>دخول الماء بالأسموزية</span><strong id="simPOsm">سريع جداً</strong></div>
        </div>
        <div class="sim-note" id="simPNote">كلما انخفضت ملوحة الماء زاد دخول الماء للخلية بالأسموزية فتسرع الفجوة المنقبضة بطرده.</div>
      </div>`;
    const cv = el.querySelector('#simParCv');
    const sl = el.querySelector('#simPSl');
    const sync = () => {
      const rate = Math.max(1, Math.round(20 - salt * 0.19));
      el.querySelector('#simPSV').textContent = `${salt}% (${salt < 25 ? 'ماء عذب' : salt < 65 ? 'متوسط' : 'مالح'})`;
      el.querySelector('#simPRate').textContent = `${rate} / د`;
      el.querySelector('#simPOsm').textContent = salt < 25 ? 'سريع جداً' : salt < 65 ? 'متوسط' : 'بطيء جداً';
    };
    sl.oninput = () => { salt = Number(sl.value); sync(); };
    sync();

    function loop() {
      raf = requestAnimationFrame(loop);
      const speed = Math.max(0.02, (105 - salt) * 0.0014);
      t += speed;
      const { ctx, w, h } = setupCanvas(cv, 175);
      ctx.fillStyle = '#051928'; ctx.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2;

      // جسم البراميسيوم
      ctx.fillStyle = 'rgba(16,185,129,0.22)'; ctx.strokeStyle = '#34d399'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(cx, cy, 98, 42, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      // النواة
      ctx.fillStyle = '#8b5cf6';
      ctx.beginPath(); ctx.ellipse(cx, cy, 22, 12, 0, 0, Math.PI * 2); ctx.fill();

      // الفجوتان المنقبضتان تنبضان
      const phase = 0.5 + 0.5 * Math.sin(t * 4);
      const rVac = 6 + phase * 11;
      [-55, 55].forEach(dx => {
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          ctx.beginPath(); ctx.moveTo(cx + dx, cy); ctx.lineTo(cx + dx + Math.cos(a) * (rVac + 9), cy + Math.sin(a) * (rVac + 9)); ctx.stroke();
        }
        ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(cx + dx, cy, rVac, 0, Math.PI * 2); ctx.fill();
      });

      ctx.fillStyle = '#bae6fd'; ctx.font = '700 11px Cairo,Tahoma,sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(phase > 0.85 ? '💦 طرد الماء الزائد!' : 'تجميع الماء من السيتوبلازم...', cx, 24);
    }
    loop();
    return () => cancelAnimationFrame(raf);
  }

  /* ==================== 5-1: تجربة تخمّر ونمو الخميرة ==================== */
  function simYeast(el) {
    let sugar = 60, temp = 32, raf = 0, t = 0;
    el.innerHTML = `
      <div class="sim-wrap">
        <div class="sim-head"><span class="sim-badge">تجربة ٥-١</span><h4 class="sim-title">نمو الخميرة وتصاعد CO₂</h4></div>
        <div class="sim-canvas-box"><canvas class="sim-canvas" id="simYCv"></canvas></div>
        <div class="sim-slider-box">
          <div class="sim-slider-top"><span>تركيز السكر</span><strong id="simYSv">60%</strong></div>
          <input type="range" class="sim-range" id="simYSS" min="0" max="100" value="60">
          <div class="sim-slider-top"><span>حرارة المحلول</span><strong id="simYTv">32°C</strong></div>
          <input type="range" class="sim-range" id="simYTS" min="5" max="65" value="32">
        </div>
        <div class="sim-note" id="simYNote">الخميرة فطر وحيد الخلية يتكاثر بالتبرعم وينتج غاز CO₂ عند توفر السكر والدفء المناسب.</div>
      </div>`;
    const cv = el.querySelector('#simYCv');
    const bubbles = Array.from({ length: 18 }, () => ({ x: Math.random(), y: Math.random(), r: 2 + Math.random() * 4 }));
    el.querySelector('#simYSS').oninput = e => { sugar = Number(e.target.value); el.querySelector('#simYSv').textContent = sugar + '%'; };
    el.querySelector('#simYTS').oninput = e => { temp = Number(e.target.value); el.querySelector('#simYTv').textContent = temp + '°C'; };

    function loop() {
      raf = requestAnimationFrame(loop);
      t += 0.04;
      const { ctx, w, h } = setupCanvas(cv, 175);
      ctx.fillStyle = '#061524'; ctx.fillRect(0, 0, w, h);
      const tempFactor = temp > 55 ? 0.05 : Math.max(0.1, 1 - Math.abs(temp - 35) / 32);
      const rate = (sugar / 100) * tempFactor;
      const cx = w / 2;

      // بالون فوق الدورق ينتفخ بغاز CO2
      const balR = 14 + rate * 26;
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.ellipse(cx, 38 - balR * 0.25, balR * 0.85, balR, 0, 0, Math.PI * 2); ctx.fill();

      // الدورق المخروطي
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx - 14, 52); ctx.lineTo(cx - 14, 78); ctx.lineTo(cx - 56, 158);
      ctx.lineTo(cx + 56, 158); ctx.lineTo(cx + 14, 78); ctx.lineTo(cx + 14, 52);
      ctx.closePath(); ctx.stroke();

      // السائل + الرغوة
      const foamH = rate * 32;
      ctx.fillStyle = 'rgba(251,191,36,0.35)';
      ctx.beginPath(); ctx.moveTo(cx - 48, 156); ctx.lineTo(cx + 48, 156); ctx.lineTo(cx + 30, 114 - foamH * 0.5); ctx.lineTo(cx - 30, 114 - foamH * 0.5); ctx.closePath(); ctx.fill();

      // فقاعات صاعدة
      ctx.fillStyle = '#fde68a';
      bubbles.forEach(b => {
        b.y -= (0.004 + rate * 0.025);
        if (b.y < 0) { b.y = 1; b.x = Math.random(); }
        if (rate > 0.08) {
          ctx.beginPath(); ctx.arc(cx - 26 + b.x * 52, 84 + b.y * 70, b.r * (0.5 + rate * 0.7), 0, Math.PI * 2); ctx.fill();
        }
      });

      ctx.fillStyle = '#e2e8f0'; ctx.font = '700 11.5px Cairo,Tahoma,sans-serif'; ctx.textAlign = 'right';
      ctx.fillText(temp > 55 ? 'حرارة عالية: ماتت الخميرة!' : rate > 0.55 ? 'نشاط تخمّر قوي (CO₂ مرتفع)' : 'نشاط منخفض', w - 12, 22);
    }
    loop();
    return () => cancelAnimationFrame(raf);
  }

  /* ==================== 5-2: مؤشر الأشنات وتلوث الهواء ==================== */
  function simLichens(el) {
    let poll = 15, years = 25;
    function draw() {
      const diam = (years * 0.4).toFixed(1);
      const status = poll < 30 ? 'هواء نقي — أشنات كثيفة ✓' : poll < 70 ? 'تلوث متوسط — أشنات محدودة' : 'تلوث شديد — موت الأشنات ✕';
      el.innerHTML = `
        <div class="sim-wrap">
          <div class="sim-slider-box">
            <div class="sim-slider-top"><span>مستوى تلوث الهواء (SO₂)</span><strong>${poll}%</strong></div>
            <input type="range" class="sim-range" id="simLP" min="0" max="100" value="${poll}">
            <div class="sim-slider-top"><span>عمر الأشنة (نمو 0.4 سم/سنة)</span><strong>${years} سنة</strong></div>
            <input type="range" class="sim-range" id="simLY" min="1" max="100" value="${years}">
          </div>
          <div class="sim-metrics">
            <div class="sim-metric"><span>حالة المؤشر الحيوي</span><strong style="font-size:11.5px;">${status}</strong></div>
            <div class="sim-metric"><span>القطر التقديري</span><strong>${diam} سم</strong></div>
          </div>
          <div class="sim-note">الأشنات (فطر + طحلب أخضر) شديدة الحساسية للملوثات لأنها تمتص الماء والأملاح من الهواء مباشرة، فتُستخدم كمؤشر حيوي لنقاء الجو.</div>
        </div>`;
      el.querySelector('#simLP').oninput = e => { poll = Number(e.target.value); draw(); };
      el.querySelector('#simLY').oninput = e => { years = Number(e.target.value); draw(); };
    }
    draw();
  }

  /* ==================== 6-1 & 6-2: الطبقات الجنينية ومستويات بناء الجسم ==================== */
  function simAnimalPlan(el) {
    const items = [
      { name: 'عديم التناظر', ex: 'الإسفنج', cav: 'لا توجد أنسجة ولا تجويف', mouth: 'ترشيحي' },
      { name: 'تناظر شعاعي', ex: 'قنديل البحر والهيدرا', cav: 'طبقتان (خارجية وداخلية)', mouth: 'فتحة واحدة' },
      { name: 'جانبي — عديم التجويف', ex: 'البلاناريا (المفلطحة)', cav: 'جسم مصمت بلا سائل', mouth: 'بدائية الفم' },
      { name: 'جانبي — كاذب التجويف', ex: 'الإسكارس (الأسطوانية)', cav: 'بين الوسطى والداخلية', mouth: 'بدائية الفم' },
      { name: 'جانبي — حقيقي التجويف', ex: 'دودة الأرض والمفصليات والحبليات', cav: 'مبطّن بالكامل بالوسطى', mouth: 'بدائية أو ثانوية الفم' }
    ];
    let i = 4;
    function draw() {
      const a = items[i];
      el.innerHTML = `
        <div class="sim-wrap">
          <div class="sim-row">${items.map((x, idx) => `<button type="button" class="sim-btn ${idx === i ? 'active' : ''}" data-i="${idx}">${x.name}</button>`).join('')}</div>
          <div class="sim-metrics">
            <div class="sim-metric"><span>المثال</span><strong style="font-size:11.5px;">${a.ex}</strong></div>
            <div class="sim-metric"><span>التجويف / الطبقات</span><strong style="font-size:11.5px;">${a.cav}</strong></div>
            <div class="sim-metric"><span>تكوّن الفم</span><strong style="font-size:11.5px;">${a.mouth}</strong></div>
          </div>
          <div class="sim-note">في <strong>بدائيات الفم</strong> يتكون الفم من أول فتحة في الجاسترولا، بينما في <strong>ثانويات الفم</strong> (شوكيات الجلد والحبليات) يتكون الشرج أولاً ثم الفم.</div>
        </div>`;
      el.querySelectorAll('[data-i]').forEach(b => { b.onclick = () => { i = Number(b.dataset.i); draw(); }; });
    }
    draw();
  }

  /* ==================== 6-3: ترشيح الإسفنج وتبييض المرجان ==================== */
  function simSpongeCoral(el) {
    let count = 3, seaT = 27;
    function draw() {
      const liters = count * 100;
      const bleach = seaT >= 31;
      el.innerHTML = `
        <div class="sim-wrap">
          <div class="sim-slider-box">
            <div class="sim-slider-top"><span>عدد الإسفنجيات (100 لتر/يوم للواحد)</span><strong>${count} إسفنج</strong></div>
            <input type="range" class="sim-range" id="simSpC" min="1" max="20" value="${count}">
            <div class="sim-slider-top"><span>حرارة مياه الشعاب المرجانية</span><strong>${seaT}°C</strong></div>
            <input type="range" class="sim-range" id="simCoT" min="22" max="35" value="${seaT}">
          </div>
          <div class="sim-metrics">
            <div class="sim-metric"><span>الماء المرشّح يومياً</span><strong>${liters.toLocaleString('en-US')} لتر</strong></div>
            <div class="sim-metric"><span>حالة المرجان</span><strong style="color:${bleach ? '#f43f5e' : '#10b981'};">${bleach ? 'تبييض وخطر ⚠' : 'صحي ومتكافل ✓'}</strong></div>
          </div>
          <div class="sim-note">${bleach
            ? 'عند ارتفاع حرارة البحر يطرد المرجان طحلب «الزوزانثلا» المتكافل معه فيفقد لونه ومصدر غذائه (ظاهرة تبييض الشعاب).'
            : 'تعيش الطحالب داخل المرجان بعلاقة تقايض: توفر له الغذاء والأكسجين ويوفر لها الحماية.'}</div>
        </div>`;
      el.querySelector('#simSpC').oninput = e => { count = Number(e.target.value); draw(); };
      el.querySelector('#simCoT').oninput = e => { seaT = Number(e.target.value); draw(); };
    }
    draw();
  }

  /* ==================== 7-1: محاكي تجديد البلاناريا ==================== */
  function simPlanaria(el) {
    let cut = 'none';
    const info = {
      none: 'اختر نوع القطع لمشاهدة قدرة البلاناريا المذهلة على التجدد اللاجنسي.',
      trans: 'القطع العرضي: ينمو للجزء الأمامي ذيل جديد، وينمو للجزء الخلفي رأس جديد، فتنتج دودتان كاملتان!',
      head: 'شق الرأس طولياً: تتجدد كل شقة لتكوّن رأساً كاملاً، فتظهر بلاناريا برأسين!'
    };
    function draw() {
      el.innerHTML = `
        <div class="sim-wrap">
          <div class="sim-row">
            <button type="button" class="sim-btn ${cut === 'none' ? 'active' : ''}" data-c="none">دودة سليمة</button>
            <button type="button" class="sim-btn ${cut === 'trans' ? 'active' : ''}" data-c="trans">✂️ قطع عرضي</button>
            <button type="button" class="sim-btn ${cut === 'head' ? 'active' : ''}" data-c="head">✂️ شق الرأس</button>
          </div>
          <div class="sim-canvas-box" style="padding:10px;text-align:center;">
            <svg viewBox="0 0 280 110" style="width:100%;height:105px;">
              ${cut === 'none' ? `<ellipse cx="140" cy="55" rx="85" ry="20" fill="#c9ae7a"/><circle cx="78" cy="48" r="4" fill="#111"/><circle cx="78" cy="62" r="4" fill="#111"/>` : ''}
              ${cut === 'trans' ? `
                <ellipse cx="75" cy="55" rx="52" ry="18" fill="#c9ae7a"/><ellipse cx="110" cy="55" rx="22" ry="13" fill="#34d399" opacity="0.7"/><circle cx="42" cy="49" r="3.5" fill="#111"/><circle cx="42" cy="61" r="3.5" fill="#111"/>
                <ellipse cx="205" cy="55" rx="52" ry="18" fill="#c9ae7a"/><ellipse cx="170" cy="55" rx="22" ry="13" fill="#34d399" opacity="0.7"/><circle cx="164" cy="49" r="3.5" fill="#111"/><circle cx="164" cy="61" r="3.5" fill="#111"/>
              ` : ''}
              ${cut === 'head' ? `
                <ellipse cx="165" cy="55" rx="68" ry="19" fill="#c9ae7a"/>
                <ellipse cx="92" cy="34" rx="34" ry="13" fill="#34d399" transform="rotate(-18 92 34)"/><circle cx="72" cy="27" r="3.5" fill="#111"/><circle cx="76" cy="36" r="3.5" fill="#111"/>
                <ellipse cx="92" cy="76" rx="34" ry="13" fill="#34d399" transform="rotate(18 92 76)"/><circle cx="72" cy="83" r="3.5" fill="#111"/><circle cx="76" cy="74" r="3.5" fill="#111"/>
              ` : ''}
            </svg>
          </div>
          <div class="sim-note">${info[cut]}</div>
        </div>`;
      el.querySelectorAll('[data-c]').forEach(b => { b.onclick = () => { cut = b.dataset.c; draw(); }; });
    }
    draw();
  }

  /* ==================== 7-2: عيادة تشخيص الديدان الطفيلية ==================== */
  function simWormClinic(el) {
    const cases = [
      { sym: 'انتفاخ شديد في الساق نتيجة انسداد الأوعية الليمفية بعد لدغة بعوضة:', ans: 'الفيلاريا (داء الفيل)', why: 'ديدان الفيلاريا تنتقل بالبعوض وتعيش في الجهاز الليمفي مسببة داء الفيل.' },
      { sym: 'إصابة ناتجة عن المشي حافي القدمين فوق تربة ملوثة فتخترق اليرقات جلد القدم:', ans: 'الديدان الخطافية', why: 'تخترق يرقات الديدان الخطافية جلد القدم وتصل للأمعاء.' },
      { sym: 'إصابة طفيلية بسبب أكل لحم خنزير أو حيوانات برية غير مطهوة جيداً:', ans: 'الشعرية (الترايخينلا)', why: 'تنتقل الترايخينلا عبر اللحوم غير المطبوخة وتسبب داء الشعرية.' },
      { sym: 'عدوى شائعة جداً بين الأطفال تضع أنثاها البيوض ليلاً حول فتحة الشرج:', ans: 'الديدان الدبوسية', why: 'تنتقل بيوض الدبوسية بسهولة بالملامسة وتبقى حية أسبوعين.' }
    ];
    const opts = ['الفيلاريا (داء الفيل)', 'الديدان الخطافية', 'الشعرية (الترايخينلا)', 'الديدان الدبوسية'];
    let i = 0, locked = false;
    function draw() {
      const c = cases[i];
      el.innerHTML = `
        <div class="sim-wrap">
          <div class="sim-head"><span class="sim-badge">عيادة التشخيص (${i + 1}/${cases.length})</span></div>
          <div class="sim-note">${c.sym}</div>
          <div class="sim-row">${opts.map(o => `<button type="button" class="sim-btn" data-o="${o}">${o}</button>`).join('')}</div>
          <div class="sim-note" id="sim72N">شخّص نوع الدودة الأسطوانية المسببة للحالة.</div>
        </div>`;
      el.querySelectorAll('[data-o]').forEach(b => {
        b.onclick = () => {
          if (locked) return; locked = true;
          const ok = b.dataset.o === c.ans;
          b.classList.add(ok ? 'ok' : 'bad');
          el.querySelector('#sim72N').innerHTML = `<strong>${ok ? '✅ تشخيص دقيق!' : `❌ الصحيح: ${c.ans}`}</strong> — ${c.why}
            <div style="margin-top:8px;"><button type="button" class="sim-btn active" id="sim72Nx">الحالة التالية ←</button></div>`;
          el.querySelector('#sim72Nx').onclick = () => { locked = false; i = (i + 1) % cases.length; draw(); };
        };
      });
    }
    draw();
  }

  /* ==================== 7-4: محاكي حركة دودة الأرض ==================== */
  function simEarthworm(el) {
    let playing = true, raf = 0, t = 0;
    el.innerHTML = `
      <div class="sim-wrap">
        <div class="sim-head"><span class="sim-badge">محاكي حي ٧-٤</span><h4 class="sim-title">حركة دودة الأرض بالعضلات والأهلب</h4></div>
        <div class="sim-canvas-box"><canvas class="sim-canvas" id="simEwCv"></canvas></div>
        <div class="sim-row"><button type="button" class="sim-btn active" id="simEwTog">⏸ إيقاف / تشغيل الحركة</button></div>
        <div class="sim-note">تنقبض <strong>العضلات الدائرية</strong> فتستطيل الدودة للأمام، ثم تثبت نفسها بـ <strong>الأهلب</strong> وتنقبض <strong>العضلات الطولية</strong> لسحب المؤخرة.</div>
      </div>`;
    const cv = el.querySelector('#simEwCv');
    el.querySelector('#simEwTog').onclick = () => { playing = !playing; };
    function loop() {
      raf = requestAnimationFrame(loop);
      if (playing) t += 0.06;
      const { ctx, w, h } = setupCanvas(cv, 175);
      ctx.fillStyle = '#1b140d'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#3b2818'; ctx.fillRect(0, 118, w, 57);

      const segs = 14, baseX = 36;
      let curX = baseX;
      for (let i = 0; i < segs; i++) {
        const wave = Math.sin(t * 2.2 - i * 0.55);
        const segW = 14 + wave * 4;
        const segH = 22 - wave * 5;
        ctx.fillStyle = (i === 4 || i === 5) ? '#e68a5c' : '#c06060';
        ctx.strokeStyle = '#6d2f2f'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(curX + segW / 2, 102, segW * 0.58, segH * 0.65, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // الأهلب تبرز عند انقباض الطولية (سُمك أكبر)
        if (wave < -0.2) {
          ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(curX + segW / 2, 102 + segH * 0.6); ctx.lineTo(curX + segW / 2, 123); ctx.stroke();
        }
        curX += segW * 0.92;
      }
      ctx.fillStyle = '#fef3c7'; ctx.font = '700 11.5px Cairo,Tahoma,sans-serif'; ctx.textAlign = 'right';
      ctx.fillText('الأصفر = أهلب التثبيت | البرتقالي = السرج', w - 12, 24);
    }
    loop();
    return () => cancelAnimationFrame(raf);
  }

  /* ==================== 8-1: مستكشف تنفس وإخراج المفصليات ==================== */
  function simArthropodResp(el) {
    const data = [
      { name: 'القشريات (جراد البحر)', resp: 'خياشيم', exc: 'نفريديا متحورة', body: 'رأس-صدر + بطن', note: 'هيكلها مدعّم بأملاح الكالسيوم للصلابة.' },
      { name: 'الحشرات (الخنافس والمن)', resp: 'قصبات هوائية + ثغور', exc: 'أنابيب ملبيجي', body: 'رأس + صدر + بطن', note: 'رش الزيوت على المن يسد الثغور التنفسية فيختنق.' },
      { name: 'العنكبيات (العنكبوت)', resp: 'رئات كتبية + ثغور', exc: 'أنابيب ملبيجي', body: 'رأس-صدر + بطن', note: 'الرئات الكتبية ذات ثنيات كصفحات الكتاب لزيادة مساحة التبادل.' }
    ];
    let i = 1;
    function draw() {
      const a = data[i];
      el.innerHTML = `
        <div class="sim-wrap">
          <div class="sim-row">${data.map((x, idx) => `<button type="button" class="sim-btn ${idx === i ? 'active' : ''}" data-i="${idx}">${x.name}</button>`).join('')}</div>
          <div class="sim-metrics">
            <div class="sim-metric"><span>التنفس</span><strong style="font-size:11.5px;">${a.resp}</strong></div>
            <div class="sim-metric"><span>الإخراج</span><strong style="font-size:11.5px;">${a.exc}</strong></div>
            <div class="sim-metric"><span>تقسيم الجسم</span><strong style="font-size:11.5px;">${a.body}</strong></div>
          </div>
          <div class="sim-note"><strong>معلومة اختبارية:</strong> ${a.note}</div>
        </div>`;
      el.querySelectorAll('[data-i]').forEach(b => { b.onclick = () => { i = Number(b.dataset.i); draw(); }; });
    }
    draw();
  }

  /* ==================== 8-2: مصنّف مجموعات المفصليات الأربع ==================== */
  function simArthropodClass(el) {
    const qs = [
      { q: 'زوجان من قرون الاستشعار، قدم كلابية، 4 أزواج للمشي، وعوامات قدمية:', ans: 'القشريات' },
      { q: 'بلا قرون استشعار، جسم من جزأين، والزوج الثاني كماشات كبيرة:', ans: 'العنكبيات (العقرب)' },
      { q: 'زوج واحد من قرون الاستشعار، 3 مناطق جسم، 3 أزواج أرجل وأجنحة:', ans: 'الحشرات' },
      { q: 'جسم طويل مقسم، زوجان من الأرجل بكل قطعة بطنية وآكل أعشاب:', ans: 'ذوات الأرجل الألف' }
    ];
    const opts = ['القشريات', 'العنكبيات (العقرب)', 'الحشرات', 'ذوات الأرجل الألف'];
    let i = 0, locked = false;
    function draw() {
      const c = qs[i];
      el.innerHTML = `
        <div class="sim-wrap">
          <div class="sim-head"><span class="sim-badge">عينة ${i + 1}/${qs.length}</span></div>
          <div class="sim-note">${c.q}</div>
          <div class="sim-row">${opts.map(o => `<button type="button" class="sim-btn" data-o="${o}">${o}</button>`).join('')}</div>
          <div class="sim-note" id="sim82N">حدد المجموعة الصحيحة اعتماداً على الزوائد وقرون الاستشعار.</div>
        </div>`;
      el.querySelectorAll('[data-o]').forEach(b => {
        b.onclick = () => {
          if (locked) return; locked = true;
          const ok = b.dataset.o === c.ans;
          b.classList.add(ok ? 'ok' : 'bad');
          el.querySelector('#sim82N').innerHTML = `<strong>${ok ? '✅ صحيح!' : `❌ الصحيح: ${c.ans}`}</strong>
            <div style="margin-top:8px;"><button type="button" class="sim-btn active" id="sim82Nx">التالي ←</button></div>`;
          el.querySelector('#sim82Nx').onclick = () => { locked = false; i = (i + 1) % qs.length; draw(); };
        };
      });
    }
    draw();
  }

  /* ==================== 8-3: التحول الكامل والناقص وحاسبة الحشرات ==================== */
  function simMetamorphosis(el) {
    let mode = 'comp';
    function draw() {
      const isC = mode === 'comp';
      el.innerHTML = `
        <div class="sim-wrap">
          <div class="sim-row">
            <button type="button" class="sim-btn ${isC ? 'active' : ''}" data-m="comp">🦋 تحول كامل</button>
            <button type="button" class="sim-btn ${!isC ? 'active' : ''}" data-m="inc">🦗 تحول غير كامل</button>
          </div>
          <div class="sim-metrics">
            <div class="sim-metric"><span>المراحل</span><strong>${isC ? '4 مراحل' : '3 مراحل'}</strong></div>
            <div class="sim-metric"><span>وجود العذراء</span><strong>${isC ? 'نعم (داخل شرنقة)' : 'لا توجد'}</strong></div>
            <div class="sim-metric"><span>أنواع الحشرات</span><strong>1.05 مليون</strong></div>
          </div>
          <div class="sim-note">${isC
            ? '<strong>التحول الكامل (الفراش والنحل والخنفساء):</strong> بيضة ← يسروع (يرقة قارضة) ← عذراء داخل شرنقة (لا تتغذى) ← بالغة. يمنع التنافس على الغذاء!'
            : '<strong>التحول الناقص (الجراد واليعسوب والنمل الأبيض):</strong> بيضة ← حورية (غير ناضجة وبلا أجنحة كاملة) ← عدة انسلاخات ← بالغة مجنحة.'}</div>
        </div>`;
      el.querySelectorAll('[data-m]').forEach(b => { b.onclick = () => { mode = b.dataset.m; draw(); }; });
    }
    draw();
  }

  /* ==================== 8-rev: مختبر عالم الحشرات الجنائي ==================== */
  function simForensic(el) {
    let temp = 22, len = 6;
    const spd = { 17: 1.55, 20: 2.05, 22: 2.3, 28: 3.6, 34: 5.1 };
    function draw() {
      const days = Math.max(0.5, len / spd[temp]).toFixed(1);
      el.innerHTML = `
        <div class="sim-wrap">
          <div class="sim-head"><span class="sim-badge">علم الحشرات الجنائي ص 235</span></div>
          <div class="sim-row">${[17, 20, 22, 28, 34].map(t => `<button type="button" class="sim-btn ${temp === t ? 'active' : ''}" data-t="${t}">${t}°C</button>`).join('')}</div>
          <div class="sim-slider-box">
            <div class="sim-slider-top"><span>طول يرقة الذبابة السرؤ</span><strong>${len} mm</strong></div>
            <input type="range" class="sim-range" id="simFL" min="2" max="15" value="${len}">
          </div>
          <div class="sim-metrics">
            <div class="sim-metric"><span>درجة الحرارة</span><strong>${temp}°C</strong></div>
            <div class="sim-metric"><span>الزمن التقديري للوفاة</span><strong style="color:#fbbf24;">~${days} يوم</strong></div>
          </div>
          <div class="sim-note">${temp === 22 && len === 6
            ? '<strong>حل مسألة الكتاب (ص 235):</strong> عند 22°C وطول 6 ملم يكون قد مرّ على الوفاة قرابة <strong>2.5 إلى 3 أيام</strong>.'
            : 'تزداد سرعة نمو اليرقات بارتفاع الحرارة، ويصعب التقدير في البرد الشديد أو الدفن العميق.'}</div>
        </div>`;
      el.querySelectorAll('[data-t]').forEach(b => { b.onclick = () => { temp = Number(b.dataset.t); draw(); }; });
      el.querySelector('#simFL').oninput = e => { len = Number(e.target.value); draw(); };
    }
    draw();
  }

  /* ==================== ref-3: حاسبة مهارات الرياضيات في الأحياء ==================== */
  function simBioMath(el) {
    let tab = 'temp', c = 25, part = 129, tot = 143;
    function draw() {
      el.innerHTML = `
        <div class="sim-wrap">
          <div class="sim-row">
            <button type="button" class="sim-btn ${tab === 'temp' ? 'active' : ''}" data-t="temp">🌡️ الحرارة</button>
            <button type="button" class="sim-btn ${tab === 'pie' ? 'active' : ''}" data-t="pie">🥧 القطاعات 360°</button>
          </div>
          ${tab === 'temp' ? `
            <div class="sim-slider-box">
              <div class="sim-slider-top"><span>السيليزي (°C)</span><strong>${c}°C</strong></div>
              <input type="range" class="sim-range" id="simMC" min="-20" max="100" value="${c}">
            </div>
            <div class="sim-metrics">
              <div class="sim-metric"><span>فهرنهايت (°F)</span><strong>${(1.8 * c + 32).toFixed(1)}°F</strong></div>
              <div class="sim-metric"><span>كلفن (K)</span><strong>${(c + 273.15).toFixed(1)} K</strong></div>
            </div>
          ` : `
            <div class="sim-row">
              <button type="button" class="sim-btn ${part === 129 ? 'active' : ''}" data-p="129" data-tot="143">البذور (129/143)</button>
              <button type="button" class="sim-btn ${part === 10 ? 'active' : ''}" data-p="10" data-tot="25">أزهار حمراء (10/25)</button>
              <button type="button" class="sim-btn ${part === 8 ? 'active' : ''}" data-p="8" data-tot="25">أزهار بيضاء (8/25)</button>
            </div>
            <div class="sim-metrics">
              <div class="sim-metric"><span>النسبة</span><strong>${((part / tot) * 100).toFixed(1)}%</strong></div>
              <div class="sim-metric"><span>الزاوية</span><strong>${Math.round((part / tot) * 360)}°</strong></div>
            </div>
          `}
        </div>`;
      el.querySelectorAll('[data-t]').forEach(b => { b.onclick = () => { tab = b.dataset.t; draw(); }; });
      const sl = el.querySelector('#simMC'); if (sl) sl.oninput = e => { c = Number(e.target.value); draw(); };
      el.querySelectorAll('[data-p]').forEach(b => { b.onclick = () => { part = Number(b.dataset.p); tot = Number(b.dataset.tot); draw(); }; });
    }
    draw();
  }

  /* ==================== التجربة الافتراضية الذكية: بطاقات المراجعة Flashcards ==================== */
  function simFlashcards(el, st) {
    const lesson = currentLesson || (st && st.lesson) || {};
    const pairs = Object.entries(lesson.terms || {});
    if (!pairs.length && Array.isArray(lesson.qa)) {
      lesson.qa.forEach(item => { if (item && item.q && item.a) pairs.push([item.q, item.a]); });
    }
    if (!pairs.length) {
      el.innerHTML = `<div class="sim-note">تصفّح المجسم ثلاثي الأبعاد واختبر فهمك في التبويبات المجاورة لهذا الدرس.</div>`;
      return;
    }
    let idx = 0, flipped = false, known = new Set();
    function draw() {
      const [term, def] = pairs[idx];
      el.innerHTML = `
        <div class="sim-wrap">
          <div class="sim-head">
            <span class="sim-badge">بطاقات المراجعة (${idx + 1}/${pairs.length})</span>
            <span style="font-size:11.5px;font-weight:700;color:#10b981;">حفظت: ${known.size}/${pairs.length}</span>
          </div>
          <div class="sim-fc" id="simFcCard">
            <span class="sim-fc-tag">${flipped ? 'التعريف / الإجابة (اضغط للقلب)' : 'المصطلح (اضغط لعرض التعريف)'}</span>
            <div class="sim-fc-txt">${flipped ? def : term}</div>
          </div>
          <div class="sim-row">
            <button type="button" class="sim-btn ok" id="simFcOk">✓ حفظتها</button>
            <button type="button" class="sim-btn" id="simFcNext">البطاقة التالية ←</button>
          </div>
        </div>`;
      el.querySelector('#simFcCard').onclick = () => { flipped = !flipped; draw(); };
      el.querySelector('#simFcOk').onclick = () => { known.add(idx); flipped = false; idx = (idx + 1) % pairs.length; draw(); };
      el.querySelector('#simFcNext').onclick = () => { flipped = false; idx = (idx + 1) % pairs.length; draw(); };
    }
    draw();
  }

  /* ==================== التسجيل والربط مع BioKSA ==================== */
  function registerAll(BK) {
    const map = {
      '1-1': simHomeostasis,
      '1-2': simMicroscope,
      '2-1': simBinomial,
      '2-2': simTaxonomyKey,
      '3-1': simVirusCycles,
      '3-2': simBacteriaLab,
      '3-rev': simPetriLab,
      '4-2': simParamecium,
      '5-1': simYeast,
      '5-2': simLichens,
      '6-1': simAnimalPlan,
      '6-2': simAnimalPlan,
      '6-3': simSpongeCoral,
      '7-1': simPlanaria,
      '7-2': simWormClinic,
      '7-4': simEarthworm,
      '8-1': simArthropodResp,
      '8-2': simArthropodClass,
      '8-3': simMetamorphosis,
      '8-rev': simForensic,
      'ref-3': simBioMath,
      '__flashcards__': simFlashcards
    };
    Object.entries(map).forEach(([id, fn]) => BK.registerSim(id, fn));
  }

  function mountForLesson(BK, lesson) {
    if (!lesson) return;
    currentLesson = lesson;
    const target = document.getElementById('bio-sim-mount');
    if (!target) return;
    const ok = BK.mountSim(lesson.id, target);
    if (!ok) BK.mountSim('__flashcards__', target);
  }

  function boot() {
    injectStyles();
    const BK = window.BioKSA;
    if (!BK) { setTimeout(boot, 100); return; }
    registerAll(BK);
    BK.on('lesson:change', p => { if (p && p.lesson) mountForLesson(BK, p.lesson); });
    const st = BK.getState();
    if (st && st.lesson) mountForLesson(BK, st.lesson);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();