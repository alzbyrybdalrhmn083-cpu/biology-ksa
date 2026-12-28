/* =====================================================================
 * biology-ksa — js/sims/bio22/ch4.js — تجارب الفصل 4 «جهازا الهضم والغدد الصم»
 * 4-1: رحلة لقمة في القناة الهضمية (ص 94–100)، والرقم الهيدروجيني والإنزيمات (ص 96–97)
 * 4-2: طاقة العينة الغذائية بقيم الكتاب 4 و4 و9 (ص 101)، ومجموعات الهرم الغذائي (ص 104)
 * 4-3: التغذية الراجعة السلبية: الجلوكوز (ص 112)، الكالسيوم (ص 111)، الماء وADH (ص 115–116)
 * المنطق دوال خالصة تصدر إلى Node (tests/bio22-labs/ch4.js)، والرسم أسفلها للمتصفح فقط.
 * ===================================================================== */
(function () {
  'use strict';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k;
  const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  function rand(seed) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ---------- 1) رحلة اللقمة ---------- */
  const STATIONS = [
    { id: 'mouth', name: 'الفم', stay: '5-30 ثانية', need: 'amylase', ask: 'اللقمة في الفم، وفيها نشا وبروتين ودهون. ما الذي يبدأ عمله هنا؟', why: 'قطع المضغ الطعام، وبدأ الأميليز في اللعاب بتحليل النشا إلى سكريات بسيطة (ص 94–95).' },
    { id: 'esophagus', name: 'المريء', stay: '10 ثوان', need: 'peristalsis', ask: 'بلعت اللقمة فوصلت إلى المريء، وهو أنبوب عضلي. ما الذي ينقلها إلى المعدة؟', why: 'غطى لسان المزمار القصبة الهوائية، ودفعت انقباضات العضلات الملساء المتتابعة الطعام إلى المعدة (ص 95).' },
    { id: 'stomach', name: 'المعدة', stay: '2-24 ساعة', need: 'pepsin', ask: 'المعدة تفتت الطعام بعضلاتها، ووسطها شديد الحموضة. أي هضم كيميائي يناسبها؟', why: 'الوسط الحمضي (pH يساوي 2) ضروري لعمل الببسين، فبدأ هضم البروتينات، وصار الطعام سائلا كثيفا هو الكيموس (ص 96).' },
    { id: 'small', name: 'الأمعاء الدقيقة', stay: '3-4 ساعات', need: 'pancreas', ask: 'وصل الكيموس إلى الأمعاء الدقيقة، والدهون لم تهضم بعد. ما الذي يتم الهضم؟', why: 'حللت المادة الصفراء الدهون، وأتمت إنزيمات البنكرياس الهضم، ثم امتصت الخملات المعوية معظم المواد المغذية (ص 97 و99).' },
    { id: 'large', name: 'الأمعاء الغليظة', stay: '18-48 ساعة', need: 'water', ask: 'بقي في الكيموس ما لم يهضم وما لم يمتص. ماذا يحدث له في القولون؟', why: 'امتص القولون الماء فصار ما تبقى صلب القوام، وتنتج بكتيرياه فيتامين K وبعض فيتامينات B (ص 99).' }
  ];
  const TOOLS = [
    { id: 'pepsin', label: 'الببسين والحمض', hint: 'الببسين لا يعمل إلا في وسط شديد الحموضة: أي عضو يوفره؟' },
    { id: 'amylase', label: 'أميليز اللعاب', hint: 'الأميليز إنزيم في اللعاب يحلل النشا: أين يلتقي الطعام باللعاب؟' },
    { id: 'water', label: 'امتصاص الماء', hint: 'يمتص الماء من ما تبقى من الكيموس، أي بعد امتصاص المواد المغذية.' },
    { id: 'peristalsis', label: 'الحركة الدودية وحدها', hint: 'الحركة الدودية تدفع الطعام ولا تحلله: أي عضو وظيفته النقل فقط؟' },
    { id: 'pancreas', label: 'إنزيمات البنكرياس والصفراء', hint: 'تصب عصارة البنكرياس والمادة الصفراء في أطول جزء من القناة الهضمية.' }
  ];
  const useTool = (st, tool) => {
    if (STATIONS[st].need === tool) return { ok: true, text: STATIONS[st].why };
    const past = STATIONS.findIndex((s, i) => i < st && s.need === tool), t = TOOLS.find(x => x.id === tool);
    return { ok: false, text: past >= 0 ? 'انتهى هذا الدور في محطة سابقة: ' + STATIONS[past].name + '. ما الذي ينقص الطعام الآن؟' : t.hint };
  };
  /* مقدار الهضم (0..1) عند المحطة st بعد أن أنجز منها الجزء k. الدهون لا تهضم قبل الأمعاء الدقيقة */
  function digestion(st, k) {
    k = clamp(k, 0, 1); const p = i => st > i ? 1 : st === i ? k : 0;
    const e = Math.min(1, p(3) * 1.8);   /* في الأمعاء الدقيقة يتم الهضم ثم يبدأ الامتصاص */
    return { starch: p(3) ? 0.45 + 0.55 * e : 0.45 * p(0), protein: p(3) ? 0.45 + 0.55 * e : 0.45 * p(2), fat: e, absorbed: smooth(p(3) * 2.25 - 1.25), water: p(4) };
  }
  const PRODUCTS = { starch: ['النشا', 'سكريات بسيطة'], protein: ['البروتين', 'أحماض أمينية'], fat: ['الدهون', 'حموض دهنية وجليسرول'] };
  const foodState = (id, p) => p < 0.02 ? 'لم يبدأ هضمه' : p < 0.98 ? 'بدأ يتحلل' : PRODUCTS[id][1];

  /* سلسلة من n وحدة تتقطع روابطها بالترتيب rank مع تقدم الهضم p */
  function bondRank(n, seed) { const r = rand(seed), a = Array.from({ length: n - 1 }, (_, i) => i); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const cuts = (n, p) => Math.floor(clamp(p, 0, 1) * (n - 1) + 1e-6);
  const bondCut = (rank, b, p) => rank[b] < cuts(rank.length + 1, p);

  /* ---------- 2) الإنزيمات والرقم الهيدروجيني ----------
   * الكتاب: المعدة 2 والببسين يحتاج إلى الحمض، والأمعاء أكثر من 7 وهو المناسب لإنزيماتها. ما بينهما علاقة نوعية */
  const PH = { min: 1, max: 9, stomach: 2, gut: 7 };
  const activity = (enzyme, ph) => enzyme === 'pepsin' ? 1 - smooth((ph - 2) / 3.5) : smooth((ph - 5) / 2.2);
  const actZone = a => a > 0.85 ? 'on' : a > 0.05 ? 'weak' : 'off';
  const phZone = ph => ph <= 2.5 ? 'شديد الحموضة' : ph < 7 ? 'حمضي' : ph === 7 ? 'متعادل' : 'قلوي (قاعدي)';
  const cutStep = (p, enzyme, ph, dt) => clamp(p + activity(enzyme, ph) * 0.24 * dt, 0, 1);
  /* التقويم، ص 120: دواء يرفع الرقم الهيدروجيني للمعدة */
  const DRUG = [
    { id: 'amylase', label: 'لن يتمكن الأميليز من تحليل النشا', text: 'الأميليز يعمل في الفم مع اللعاب. أي إنزيم يعمل في المعدة نفسها؟' },
    { id: 'pepsin', label: 'لن يتمكن الببسين من تحليل البروتينات', ok: true, text: 'صحيح: الوسط الحمضي ضروري لعمل الببسين، والدواء قلل الحموضة (ص 96).' },
    { id: 'bile', label: 'لن يتم إفراز المادة الصفراء', text: 'المادة الصفراء ينتجها الكبد. ما الذي يحتاج إلى حمض المعدة؟' }
  ];

  /* ---------- 3) طاقة العينة الغذائية: سعرات 1 g كما في الكتاب ص 101 ---------- */
  const KCAL = { carb: 4, protein: 4, fat: 9 }, NUTR = { carb: 'الكربوهيدرات', protein: 'البروتينات', fat: 'الدهون' }, KEYS = ['carb', 'protein', 'fat'];
  const energy = m => { const by = {}; let sum = 0, mass = 0; KEYS.forEach(k => { by[k] = (m[k] || 0) * KCAL[k]; sum += by[k]; mass += m[k] || 0; }); return { by: by, sum: sum, mass: mass }; };
  const equalMass = m => m.carb > 0 && m.carb === m.protein && m.carb === m.fat;
  const equalEnergy = m => m.fat > 0 && ['carb', 'protein'].some(k => m[k] * KCAL[k] === m.fat * KCAL.fat);
  const SAMPLES = [{ carb: 10, protein: 5, fat: 2 }, { carb: 5, protein: 5, fat: 10 }, { carb: 6, protein: 4, fat: 3 }];
  /* خيارات الحساب: الصحيح، ومن عد الجميع 4، ومن عد الجميع 9 */
  function sampleQuiz(m) {
    const e = energy(m), all4 = e.mass * 4, all9 = e.mass * 9;
    return [{ v: all4, ok: false, text: 'هذا الجواب عد كل غرام 4 سعرات. كم سعرا يحوي الغرام الواحد من الدهون؟' }, { v: e.sum, ok: true, text: '\u2066' + m.carb + '×4 + ' + m.protein + '×4 + ' + m.fat + '×9 = ' + e.sum + '\u2069 سعرا حراريا (ص 101).' }, { v: all9, ok: false, text: 'هذا الجواب عد كل غرام 9 سعرات، وهي قيمة الدهون وحدها.' }];
  }

  /* ---------- 4) مجموعات الهرم الغذائي (الشكل 4-10، ص 104) ----------
   * الكتاب: جزءا الحبوب والخضراوات أكبر من جزأي اللحوم والزيوت. wide عرض نوعي على الرسم */
  const GROUPS = [
    { id: 'grain', label: 'الحبوب', wide: 27, big: true }, { id: 'veg', label: 'الخضراوات', wide: 23, big: true }, { id: 'fruit', label: 'الفاكهة', wide: 15 },
    { id: 'oil', label: 'الزيوت', wide: 5 }, { id: 'milk', label: 'الحليب والألبان', short: 'الألبان', wide: 18 }, { id: 'meat', label: 'اللحوم والبقوليات', short: 'اللحوم', wide: 12 }
  ];
  const FOODS = [
    { id: 'rice', name: 'الأرز', group: 'grain', hint: 'الأرز مثل القمح والشوفان والمعكرونة: غني بالنشا.', why: 'فيه كربوهيدرات معقدة، تتحلل إلى سكريات بسيطة في الفم والأمعاء الدقيقة (ص 102).' },
    { id: 'peach', name: 'الدراق', group: 'fruit', hint: 'ثمرة حلوة: فيها سكريات بسيطة.', why: 'توجد السكريات البسيطة في الفاكهة، ودسم الفاكهة غير المصنعة قليل (ص 102–103).' },
    { id: 'chicken', name: 'الدواجن', group: 'meat', hint: 'الدواجن منتج حيواني غني بالبروتين.', why: 'غنية بالأحماض الأمينية الأساسية التي يجب أن يوفرها الغذاء (ص 103).' },
    { id: 'greens', name: 'الورقيات الداكنة', group: 'veg', hint: 'أوراق خضراء داكنة من نبات.', why: 'الخضراوات الخضراء الداكنة والبرتقالية من أكبر أجزاء الهرم، ودسمها قليل (ص 103–104).' },
    { id: 'oil', name: 'زيت نباتي', group: 'oil', hint: 'مادة سائلة لا تذوب في الماء: من أي المغذيات هي؟', why: 'النباتات مصدر رئيس للدهون غير المشبعة، وهي سائلة في درجة حرارة الغرفة (ص 103).' },
    { id: 'milk', name: 'الحليب', group: 'milk', hint: 'منه تصنع الأجبان والزبادي.', why: 'منتجات الألبان غنية بالأحماض الأمينية الأساسية (ص 103).' },
    { id: 'pasta', name: 'المعكرونة', group: 'grain', hint: 'تصنع من القمح، وفيها نشا كثير.', why: 'النشا سلاسل طويلة من السكريات، والجلوكوز الزائد يخزن جلايكوجينا في الكبد والعضلات (ص 102).' },
    { id: 'yogurt', name: 'الزبادي', group: 'milk', hint: 'يصنع من الحليب.', why: 'الزبادي من الألبان، وفيها بروتين يتحلل إلى أحماض أمينية (ص 103).' }
  ];
  const sortFood = (food, group) => { const f = FOODS.find(x => x.id === food); return f.group === group ? { ok: true, text: 'صحيح، ' + f.name + ' ضمن مجموعة ' + GROUPS.find(g => g.id === group).label + '. ' + f.why } : { ok: false, text: 'أعد النظر. ' + f.hint }; };

  /* ---------- 5) التغذية الراجعة السلبية ----------
   * x مستوى المادة في الدم (0..1)، النقطة المرجعية 0.5، والمدى BAND. كل القيم نوعية.
   * dir: أثر الهرمون في المستوى. الماء هرمون واحد: زيادة ADH أو تقليله */
  const SET = 0.5, BAND = [0.38, 0.62];
  const LOOPS = {
    sugar: { up: 'glucagon', down: 'insulin' }, calcium: { up: 'pth', down: 'ct' }, water: { up: 'moreAdh', down: 'lessAdh' }
  };
  const zone = x => x > BAND[1] ? 'high' : x < BAND[0] ? 'low' : 'ok';
  const needed = (kind, x) => zone(x) === 'high' ? LOOPS[kind].down : zone(x) === 'low' ? LOOPS[kind].up : null;
  const effect = (kind, hormone) => hormone === LOOPS[kind].up ? 1 : hormone === LOOPS[kind].down ? -1 : 0;
  /* السكري: النوع الأول لا يفرز الأنسولين، والثاني يفرزه ولا تستجيب له الخلايا */
  const secreted = (hormone, who) => !(who === 'type1' && hormone === 'insulin');
  const responds = (hormone, who) => !((who === 'type1' || who === 'type2') && hormone === 'insulin');
  const body = () => ({ x: SET, goal: null, act: null, last: null, h: 0, t: 0, ev: null, flow: 0 });
  const disturb = (s, dir) => Object.assign({}, s, { goal: dir > 0 ? 0.86 : 0.14, act: null, ev: null, t: 0 });
  const release = (s, hormone) => Object.assign({}, s, { act: hormone, last: hormone, ev: null, t: 0 });
  /* ev: moved انتهى الاضطراب، set عاد إلى النقطة المرجعية فتوقف الإفراز، worse ابتعد عنها، blocked بلا أثر */
  function bodyStep(s, kind, who, dt) {
    const n = Object.assign({}, s, { ev: null, t: s.t + dt }); let on = false;
    if (n.goal !== null) { const d = n.goal - n.x, v = 0.5 * dt; if (Math.abs(d) <= v) { n.x = n.goal; n.goal = null; n.ev = 'moved'; n.t = 0; } else n.x += Math.sign(d) * v; }
    else if (n.act) {
      const e = effect(kind, n.act), right = needed(kind, n.x) === n.act || (e > 0 ? n.x < SET : n.x > SET); on = secreted(n.act, who);
      if (responds(n.act, who)) {
        const x = n.x + e * 0.15 * n.h * dt;
        if (right && (e > 0 ? x >= SET : x <= SET)) { n.x = SET; n.act = null; n.ev = 'set'; n.t = 0; } else n.x = clamp(x, 0.04, 0.96);
        if (!right && n.t > 2) { n.act = null; n.ev = 'worse'; n.t = 0; }
      } else if (n.t > 3) { n.act = null; n.ev = 'blocked'; n.t = 0; }
    }
    n.h = clamp(n.h + (on && n.act ? 1 : -1) * 1.6 * dt, 0, 1); n.flow = dt > 0 && s.goal === null ? (n.x - s.x) / dt : 0; return n;
  }
  /* يشغل حتى أول نتيجة؛ يعيد الحالة والمسار */
  function runBody(s, kind, who) { const path = [s.x]; for (let i = 0; i < 1200; i++) { s = bodyStep(s, kind, who, 1 / 30); path.push(s.x); if (s.ev) break; } return { s: s, path: path }; }

  const LOGIC = { STATIONS, TOOLS, useTool, digestion, PRODUCTS, foodState, bondRank, cuts, bondCut, PH, activity, actZone, phZone, cutStep, DRUG, KCAL, energy, equalMass, equalEnergy, SAMPLES, sampleQuiz, GROUPS, FOODS, sortFood, SET, BAND, LOOPS, zone, needed, effect, secreted, responds, body, disturb, release, bodyStep, runBody };
  if (typeof module !== 'undefined' && module.exports) module.exports = LOGIC;
  if (typeof window === 'undefined' || !window.BioLabs22) return;

  /* ===================== أدوات الرسم ===================== */
  const TAU = Math.PI * 2, GRAM = v => '\u2066' + v + ' g\u2069';
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const css = (c, a) => 'rgba(' + c.map(v => Math.round(clamp(v, 0, 255))).join(',') + ',' + (a === undefined ? 1 : a) + ')';
  const tone = (h, k, a) => css(rgb(h).map(v => k > 0 ? mix(v, 255, k) : v * (1 + k)), a);
  const blend = (a, b, k) => { const p = rgb(a), q = rgb(b); return '#' + p.map((v, i) => Math.round(mix(v, q[i], clamp(k, 0, 1))).toString(16).padStart(2, '0')).join(''); };
  const lin = (g, x0, y0, x1, y1, st) => { const q = g.createLinearGradient(x0, y0, x1, y1); st.forEach(s => q.addColorStop(s[0], s[1])); return q; };
  const rad = (g, x, y, r0, r1, st) => { const q = g.createRadialGradient(x, y, r0, x, y, r1); st.forEach(s => q.addColorStop(s[0], s[1])); return q; };
  function spriteBox() {
    const m = new Map();
    return {
      get: (key, w, h, draw) => { let c = m.get(key); if (!c) { c = document.createElement('canvas'); c.width = Math.ceil(w * 2); c.height = Math.ceil(h * 2); const g = c.getContext('2d'); g.scale(2, 2); draw(g, w, h); m.set(key, c); } return c; },
      clear: () => { m.forEach(c => { c.width = c.height = 0; }); m.clear(); }
    };
  }
  function sphere(g, x, y, r, col) { const q = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); q.addColorStop(0, tone(col, 0.75)); q.addColorStop(0.4, col); q.addColorStop(1, tone(col, -0.45)); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  function disc(g, x, y, r, col) {
    g.fillStyle = rad(g, x, y, 0, r, [[0, tone(col, -0.42)], [0.3, tone(col, -0.3)], [0.62, tone(col, 0.1)], [0.82, tone(col, 0.22)], [1, tone(col, -0.4)]]); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.42)'; g.lineWidth = r * 0.14; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, r * 0.76, Math.PI * 1.08, Math.PI * 1.55); g.stroke();
  }
  /* سكر بسيط: سداسي */
  function hex(g, x, y, r, col, rot) { g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(x + Math.cos((rot || 0) + i * TAU / 6) * r, y + Math.sin((rot || 0) + i * TAU / 6) * r); g.closePath(); g.fillStyle = lin(g, x - r, y - r, x + r, y + r, [[0, tone(col, 0.6)], [0.5, col], [1, tone(col, -0.35)]]); g.fill(); g.strokeStyle = tone(col, -0.45, 0.8); g.lineWidth = 0.7; g.stroke(); }
  function drop(g, x, y, r, col) { g.beginPath(); g.moveTo(x, y - r * 1.55); g.bezierCurveTo(x + r * 0.5, y - r * 0.6, x + r * 1.1, y, x + r * 1.05, y + r * 0.35); g.arc(x, y + r * 0.35, r * 1.05, 0, Math.PI); g.bezierCurveTo(x - r * 1.1, y, x - r * 0.5, y - r * 0.6, x, y - r * 1.55); g.fillStyle = rad(g, x - r * 0.3, y, r * 0.1, r * 1.7, [[0, tone(col, 0.7)], [0.5, col], [1, tone(col, -0.4)]]); g.fill(); }
  function path(g, pts) { g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); }
  /* مسار من أوامر: [x,y] بداية ثم [6 أرقام] منحنيات */
  function shape(g, a) { g.beginPath(); a.forEach(c => c.length === 2 ? g.moveTo(c[0], c[1]) : g.bezierCurveTo(c[0], c[1], c[2], c[3], c[4], c[5])); g.closePath(); }
  function tube(g, pts, w, layers) { g.lineCap = 'round'; g.lineJoin = 'round'; layers.forEach(l => { g.save(); if (l[2]) g.translate(-w * l[2], -w * l[2]); g.strokeStyle = l[1]; g.lineWidth = w * l[0]; path(g, pts); g.stroke(); g.restore(); }); }
  function spline(P, gap) {
    const d = [], out = [];
    for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], e = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < 24; k++) { const t = k / 24, f = n => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - e[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + e[n]) * t * t * t); d.push([f(0), f(1)]); } }
    d.push(P[P.length - 1]); out.push(d[0]); let need = gap;
    for (let i = 1; i < d.length; i++) { let a = d[i - 1]; const b = d[i]; let L = Math.hypot(b[0] - a[0], b[1] - a[1]); while (L >= need) { const k = need / L; a = [mix(a[0], b[0], k), mix(a[1], b[1], k)]; out.push(a); L -= need; need = gap; } need -= L; }
    return out;
  }
  const at = (pts, f) => { const u = clamp(f, 0, 1) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(u)), k = u - i; return [mix(pts[i][0], pts[i + 1][0], k), mix(pts[i][1], pts[i + 1][1], k)]; };
  const leader = (g, x1, y1, x2, y2, col) => { g.strokeStyle = col; g.lineWidth = 1; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.fillStyle = col; g.beginPath(); g.arc(x2, y2, 2.2, 0, TAU); g.fill(); };
  function arrow(g, x, y, ang, s, col, a) { g.save(); g.translate(x, y); g.rotate(ang); g.globalAlpha *= a; g.strokeStyle = col; g.lineWidth = s * 0.32; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(-s, 0); g.lineTo(s * 0.8, 0); g.moveTo(s * 0.1, -s * 0.65); g.lineTo(s * 0.85, 0); g.lineTo(s * 0.1, s * 0.65); g.stroke(); g.restore(); }
  const shadow = (g, b, y, fn) => { g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = b; g.shadowOffsetY = y; fn(); g.restore(); };
  function pill(g, K, s, x, y, col, ink, o) { o = o || {}; const sz = o.size || 11.5; g.font = '800 ' + sz + 'px ' + K.FONT; const w = g.measureText(s).width + 16, h = sz + 11, x0 = o.align === 'left' ? x : o.align === 'right' ? x - w : x - w / 2; g.fillStyle = col; g.beginPath(); const r = h / 2; g.moveTo(x0 + r, y - r); g.arc(x0 + w - r, y, r, -Math.PI / 2, Math.PI / 2); g.arc(x0 + r, y, r, Math.PI / 2, Math.PI * 1.5); g.fill(); K.text(g, s, x0 + w / 2, y + 0.5, { size: sz, weight: 800, color: ink }); }
  function touch(root) { root.querySelectorAll('button').forEach(b => { b.style.minHeight = '44px'; }); root.querySelectorAll('input[type=range]').forEach(i => { i.style.height = '44px'; }); }
  /* الزر المضغوط قد يتعطل: ينتقل التركيز إلى الزر التالي فلا يضيع على مستخدم لوحة المفاتيح */
  const refocus = b => { const a = document.activeElement; if (!a || a === document.body || a.disabled) b.focus({ preventScroll: true }); };
  const wide = (b, basis) => { b.style.flex = '1 1 ' + (basis || '0'); b.style.whiteSpace = 'normal'; b.style.lineHeight = '1.45'; return b; };
  const markDone = (c, i, label, d) => { c.textContent = (d ? '✓ ' : i + 1 + ' ') + label; c.style.color = d ? 'var(--ui-ok)' : ''; c.style.borderColor = d ? 'var(--ui-ok)' : ''; c.style.borderStyle = d ? 'solid' : ''; };
  function quests(K, box, labels) {
    const r = K.row(box); r.setAttribute('role', 'list'); r.setAttribute('aria-label', 'المهمات');
    const cs = labels.map((l, i) => { const c = r.appendChild(K.h('span', { role: 'listitem', class: 'lab22-sketch', style: 'flex:1 1 auto;text-align:center;font-size:.8rem;padding:4px 8px;border-radius:10px' })); markDone(c, i, l, false); return c; });
    return done => cs.forEach((c, i) => markDone(c, i, labels[i], done[i]));
  }
  const intro = (K, box, t) => box.appendChild(K.h('p', { class: 'lab22-goal', text: t }));
  /* سؤال قصير باختيارات: كل إجابة خاطئة تعطي تلميحها */
  function question(K, box, label, opts, done) {
    const wrap = box.appendChild(K.h('div', { role: 'group' })), id = 'b22-4-' + Math.random().toString(36).slice(2, 7); wrap.setAttribute('aria-labelledby', id); wrap.appendChild(K.h('span', { class: 'lab22-label', id: id, text: label }));
    const r = K.row(wrap), fb = K.h('p', { class: 'lab22-src', role: 'status', style: 'white-space:normal;margin:6px 0 0;font-size:.86rem;min-height:1.7em', text: 'اختر إجابة.' });
    const bs = opts.map(o => { const b = wide(K.button(r, o.label, () => { bs.forEach(x => x.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', 'true'); fb.textContent = o.text; fb.style.color = o.ok ? 'var(--ui-ok)' : 'var(--ui-bad)'; if (o.ok && done) done(); }), opts.basis || '150px'); b.setAttribute('aria-pressed', 'false'); return b; });
    wrap.appendChild(fb); return wrap;
  }

  /* ===================== جزيئات الغذاء والإنزيمات ===================== */
  const MOL = {
    dark: { starch: '#f5b942', protein: ['#b794ff', '#8f7bff', '#e08bff'], fat: '#ffe37a', glycerol: '#ff9d5c', amylase: '#34d3a0', pepsin: '#ff6f7d', gut: '#4cb8ff', bile: '#a6d83c', water: '#4cc3ff', off: '#7d8b93' },
    light: { starch: '#e09a17', protein: ['#8558e0', '#6455d6', '#b04fd0'], fat: '#e8b81c', glycerol: '#e06a2a', amylase: '#0f9d72', pepsin: '#d43c55', gut: '#1583cf', bile: '#7da51a', water: '#118ddd', off: '#94a3ab' }
  };
  const RANKS = {}; const rankOf = (n, s) => RANKS[n + '_' + s] || (RANKS[n + '_' + s] = bondRank(n, s));
  /* سلسلة نشا أو بروتين داخل مستطيل. تعيد موضع الرابطة التالية التي ستقطع */
  function chain(g, P, o) {
    const n = o.n, rk = rankOf(n, o.seed), c = clamp(o.p, 0, 1) * (n - 1), r = o.r, pts = [], rnd = rand(o.seed * 31 + 5); let next = null;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1) - 0.5, bx = o.x + u * o.len, by = o.y + Math.sin(i * 1.15 + o.seed + o.t * 0.7) * r * 0.9 + Math.sin(o.t * 0.5 + o.seed) * 3;
      const l = i ? rk[i - 1] : -1, q = i < n - 1 ? rk[i] : -1, f = smooth((c - Math.max(l, q) - 0.6) / 1.4);
      const fx = bx + (rnd() - 0.5) * o.spread, fy = by + (rnd() - 0.5) * o.spread + (o.fall || 0) * f; pts.push([mix(bx, fx, f) + f * Math.sin(o.t * 0.8 + i * 2) * 2.5, mix(by, fy, f) + f * Math.cos(o.t * 0.7 + i) * 2.5]);
    }
    for (let i = 0; i < n - 1; i++) { if (rk[i] < Math.floor(c + 1e-6)) continue; g.strokeStyle = o.kind === 'starch' ? tone(P.starch, -0.35) : tone(P.protein[1], -0.25); g.lineWidth = r * 0.55; g.lineCap = 'round'; g.beginPath(); g.moveTo(pts[i][0], pts[i][1]); g.lineTo(pts[i + 1][0], pts[i + 1][1]); g.stroke(); if (rk[i] === Math.floor(c + 1e-6)) next = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2]; }
    if (o.fade) g.globalAlpha *= 1 - o.fade;
    pts.forEach((p, i) => o.kind === 'starch' ? hex(g, p[0], p[1], r, P.starch, 0.3) : sphere(g, p[0], p[1], r, P.protein[i % 3])); if (o.fade) g.globalAlpha /= Math.max(1e-3, 1 - o.fade);
    return next;
  }
  /* جزيء دهن: جليسرول وثلاثة حموض دهنية تنفصل واحدا بعد آخر */
  function fatMol(g, P, x, y, s, p, t) {
    for (let i = 0; i < 3; i++) { const f = smooth(p * 3 - i), oy = (i - 1) * 6.4 * s, dx = f * (10 + i * 5) * s, dy = f * (i - 1) * 7 * s; g.strokeStyle = tone(P.fat, -0.3); g.lineWidth = 4 * s; g.lineCap = g.lineJoin = 'round'; for (let k = 0; k < 2; k++) { g.beginPath(); for (let j = 0; j <= 6; j++) g.lineTo(x + 5 * s + dx + j * 4.6 * s, y + oy + dy + (j % 2 ? -1.6 : 1.6) * s + Math.sin(t * 1.3 + j * 0.7 + i) * 0.8); g.stroke(); g.strokeStyle = tone(P.fat, 0.15); g.lineWidth = 2.3 * s; } sphere(g, x + 4 * s + dx, y + oy + dy, 2.7 * s, '#ff7a6b'); }
    g.strokeStyle = tone(P.glycerol, -0.3); g.lineWidth = 6.4 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 2 * s, y - 6.4 * s); g.lineTo(x - 2 * s, y + 6.4 * s); g.stroke(); g.strokeStyle = tone(P.glycerol, 0.2); g.lineWidth = 4 * s; g.stroke();
  }
  /* إنزيم له تجويف يمسك بالرابطة */
  function enzyme(g, x, y, r, col, ang, t, live) {
    const o = 0.34 + (live ? 0.22 * Math.sin(t * 5) : 0.12); g.save(); g.translate(x, y); g.rotate(ang); g.beginPath(); g.arc(0, 0, r, o, TAU - o); g.quadraticCurveTo(r * 0.15, -r * 0.1, r * 0.1, 0); g.quadraticCurveTo(r * 0.15, r * 0.1, Math.cos(o) * r, Math.sin(o) * r); g.closePath();
    g.fillStyle = rad(g, -r * 0.35, -r * 0.4, r * 0.1, r * 1.15, [[0, tone(col, 0.6)], [0.5, col], [1, tone(col, -0.42)]]); g.fill(); g.strokeStyle = tone(col, -0.5, 0.7); g.lineWidth = 0.9; g.stroke(); g.fillStyle = tone(col, 0.5, 0.5); [[-0.5, 0.3, 0.16], [-0.2, 0.62, 0.11], [-0.66, -0.12, 0.1]].forEach(q => { g.beginPath(); g.arc(q[0] * r, q[1] * r, q[2] * r, 0, TAU); g.fill(); }); g.restore();
  }

  /* ===================== 4-1 رحلة اللقمة ===================== */
  const GP = {
    dark: { skin: '#3f8794', edge: '#7fe0e6', gut: '#f0938c', gutIn: '#8f3b45', small: '#f3a77c', large: '#cf7f8e', liver: '#a3463c', gall: '#7fb544', panc: '#f2cf7a', gland: '#ffb3a0', food: '#c98a4b', wall: '#7c2f3d' },
    light: { skin: '#8fc7cf', edge: '#2f8792', gut: '#e2776f', gutIn: '#a34a50', small: '#ea9366', large: '#c46a7b', liver: '#99423a', gall: '#6fa03a', panc: '#e6b94f', gland: '#ec8f7a', food: '#b5753a', wall: '#f3c3c3' }
  };
  const TR = (() => {
    const eso = spline([[214, 82], [213, 116], [215, 158], [226, 184]], 2), small = spline([[211, 238], [196, 244], [190, 262], [200, 274], [226, 272], [246, 274], [252, 284], [242, 293], [212, 291], [190, 294], [184, 303], [194, 312], [222, 310], [246, 312], [250, 322], [238, 330], [210, 328], [190, 331], [170, 336]], 2);
    const large = spline([[166, 350], [163, 330], [162, 300], [164, 268], [174, 258], [214, 266], [254, 254], [269, 262], [271, 296], [269, 330], [258, 348], [236, 350], [220, 360], [217, 378]], 2);
    const way = spline([[184, 63], [200, 62], [211, 70], [214, 84]], 2).concat(eso, spline([[226, 184], [240, 194], [248, 208], [240, 226], [226, 236], [211, 238]], 2), small, large.slice(8));
    const idx = q => { let b = 0, m = 1e9; way.forEach((p, i) => { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < m) { m = d; b = i; } }); return b; };
    return { eso: eso, small: small, large: large, way: way, stop: [idx([192, 62]), idx([213, 116]), idx([245, 212]), idx([212, 291]), idx([164, 290])], end: [idx([200, 62]), idx([224, 182]), idx([226, 236]), idx([190, 331]), way.length - 1] };
  })();
  const TORSO = [[222, 4], [204, 3, 191, 14, 189, 28], [188, 36, 184, 42, 177, 50], [176, 53, 181, 54, 183, 55], [180, 58, 181, 60, 185, 61], [181, 63, 182, 67, 186, 68], [184, 73, 184, 80, 192, 83], [198, 86, 203, 87, 204, 92], [205, 104, 200, 112, 172, 119], [148, 125, 141, 136, 139, 152], [137, 190, 148, 226, 147, 262], [145, 306, 138, 350, 136, 412], [170, 412, 262, 412, 298, 412], [296, 350, 288, 306, 286, 262], [286, 226, 299, 190, 297, 152], [295, 136, 286, 124, 262, 117], [240, 111, 237, 100, 241, 86], [252, 72, 259, 56, 257, 36], [254, 14, 240, 5, 222, 4]];
  const STOMACH = [[219, 178], [224, 190, 226, 172, 244, 172], [264, 172, 270, 192, 266, 212], [261, 238, 236, 250, 212, 247], [203, 246, 203, 232, 212, 231], [230, 231, 239, 218, 234, 204], [230, 195, 220, 190, 219, 178]];
  function bodyPlate(g, P, C) {
    const dk = C.theme === 'dark';
    shadow(g, 16, 5, () => { shape(g, TORSO); g.fillStyle = lin(g, 136, 0, 298, 0, [[0, tone(P.skin, 0.1, dk ? 0.62 : 0.75)], [0.35, tone(P.skin, 0.05, dk ? 0.34 : 0.45)], [0.7, tone(P.skin, 0, dk ? 0.3 : 0.4)], [1, tone(P.skin, -0.3, dk ? 0.7 : 0.7)]]); g.fill(); });
    g.save(); shape(g, TORSO); g.clip(); g.fillStyle = rad(g, 216, 250, 20, 130, [[0, tone(P.wall, dk ? -0.35 : 0.35, 0.55)], [1, tone(P.wall, 0, 0)]]); g.fillRect(130, 100, 180, 310);
    /* أضلاع خافتة */
    g.lineCap = 'round'; for (let i = 0; i < 5; i++) [-1, 1].forEach(s => { g.strokeStyle = tone(P.edge, 0.4, dk ? 0.13 : 0.22); g.lineWidth = 5; g.beginPath(); g.moveTo(217 + s * 6, 128 + i * 15); g.quadraticCurveTo(217 + s * 58, 122 + i * 15, 217 + s * 68, 150 + i * 16); g.stroke(); });
    g.restore(); shape(g, TORSO); g.strokeStyle = tone(P.edge, 0, 0.75); g.lineWidth = 1.5; g.stroke();
    /* الفم والبلعوم */
    g.lineCap = g.lineJoin = 'round'; const thr = spline([[187, 61], [200, 61], [211, 69], [214, 84]], 2); tube(g, thr, 10, [[1.25, tone(P.gut, -0.35)], [1, P.gutIn]]);
    g.strokeStyle = tone(P.gut, 0.25); g.lineWidth = 5.5; g.beginPath(); g.moveTo(190, 66); g.quadraticCurveTo(200, 63, 207, 72); g.stroke();
    g.fillStyle = '#fff'; [[187, 57.5], [191, 56.6], [195, 56.4], [187.5, 65], [191, 66.6]].forEach(q => { g.beginPath(); g.ellipse(q[0], q[1], 1.7, 2.3, 0, 0, TAU); g.fill(); });
    [[214, 54, 6, 8.5, 0.5], [203, 76, 7, 3.8, 0.4]].forEach(q => { g.fillStyle = rad(g, q[0] - 2, q[1] - 2, 1, 9, [[0, tone(P.gland, 0.5)], [1, tone(P.gland, -0.25)]]); g.beginPath(); g.ellipse(q[0], q[1], q[2], q[3], q[4], 0, TAU); g.fill(); });
    /* القصبة الهوائية أمام المريء */
    tube(g, [[205, 86], [204, 128]], 5, [[1.2, tone('#9fc6d8', -0.4, 0.8)], [0.8, tone('#cfe6ef', 0, 0.8)]]); g.strokeStyle = tone('#5f8ea3', 0, 0.8); g.lineWidth = 1; for (let y = 90; y < 128; y += 5) { g.beginPath(); g.moveTo(202, y); g.lineTo(207, y); g.stroke(); }
    /* المريء ثم الأمعاء الغليظة خلف الدقيقة */
    const tb = (pts, w, col, k) => { shadow(g, 5, 2, () => tube(g, pts, w, [[1.14, tone(col, -0.5)]])); tube(g, pts, w, [[1, tone(col, -0.12)], [0.62, tone(col, 0.16)], [0.2, 'rgba(255,255,255,.45)', k || 0.22]]); };
    tb(TR.eso, 9, P.gut);
    tb(TR.large, 19, P.large); for (let i = 7; i < TR.large.length - 10; i += 7) { const a = TR.large[i], b = TR.large[i + 1], d = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2; g.strokeStyle = tone(P.large, -0.42, 0.6); g.lineWidth = 1.7; g.beginPath(); g.moveTo(a[0] - Math.cos(d) * 9, a[1] - Math.sin(d) * 9); g.quadraticCurveTo(a[0] + 2, a[1] + 1, a[0] + Math.cos(d) * 9, a[1] + Math.sin(d) * 9); g.stroke(); }
    tube(g, [[164, 352], [159, 361], [163, 370]], 4.5, [[1.25, tone(P.large, -0.5)], [0.9, P.large]]);
    tb(TR.small, 11.5, P.small); for (let i = 4; i < TR.small.length; i += 4) { const a = TR.small[i]; g.fillStyle = tone(P.small, -0.4, 0.28); g.beginPath(); g.arc(a[0], a[1] + 2.4, 1.8, 0, TAU); g.fill(); }
    /* البنكرياس ثم المعدة والكبد */
    [[204, 248, 7], [212, 251, 7], [221, 251, 6.5], [230, 250, 6.5], [239, 247, 6], [247, 243, 5.4], [255, 238, 4.6]].forEach(q => { g.fillStyle = rad(g, q[0] - 2, q[1] - 3, 1, q[2] * 1.1, [[0, tone(P.panc, 0.5)], [0.6, P.panc], [1, tone(P.panc, -0.35)]]); g.beginPath(); g.arc(q[0], q[1], q[2], 0, TAU); g.fill(); });
    shadow(g, 7, 3, () => { shape(g, STOMACH); g.fillStyle = rad(g, 240, 192, 4, 52, [[0, tone(P.gut, 0.45)], [0.5, P.gut], [1, tone(P.gut, -0.4)]]); g.fill(); });
    g.strokeStyle = tone(P.gut, -0.4, 0.45); g.lineWidth = 1.5; [[246, 178, 260, 196, 250, 222], [238, 182, 252, 200, 240, 228], [255, 184, 268, 204, 254, 224]].forEach(q => { g.beginPath(); g.moveTo(q[0], q[1]); g.quadraticCurveTo(q[2], q[3], q[4], q[5]); g.stroke(); });
    const LIV = [[156, 192], [154, 170, 178, 160, 204, 163], [220, 164, 236, 166, 240, 171], [236, 182, 220, 188, 208, 197], [194, 208, 176, 222, 164, 217], [157, 213, 157, 202, 156, 192]];
    g.fillStyle = rad(g, 184, 212, 1, 11, [[0, tone(P.gall, 0.45)], [1, tone(P.gall, -0.35)]]); g.beginPath(); g.ellipse(186, 214, 6, 9.5, 0.35, 0, TAU); g.fill(); g.strokeStyle = tone(P.gall, -0.1); g.lineWidth = 2; g.beginPath(); g.moveTo(190, 208); g.quadraticCurveTo(200, 222, 198, 243); g.stroke();
    shadow(g, 7, 3, () => { shape(g, LIV); g.fillStyle = rad(g, 180, 176, 4, 66, [[0, tone(P.liver, 0.42)], [0.45, P.liver], [1, tone(P.liver, -0.45)]]); g.fill(); }); g.strokeStyle = tone(P.liver, -0.4, 0.7); g.lineWidth = 1.2; g.beginPath(); g.moveTo(209, 164); g.quadraticCurveTo(206, 180, 209, 196); g.stroke();
  }
  /* العدسة: ما يحدث للجزيئات داخل العضو. الدائرة نصف قطرها 1 تكبر إلى R */
  function lens(g, R, st, k, t, P, M, C) {
    const id = STATIONS[st].id, d = digestion(st, k), dk = C.theme === 'dark', flesh = id === 'mouth' ? P.gut : id === 'small' ? P.small : id === 'large' ? P.large : P.gut;
    g.save(); g.beginPath(); g.arc(0, 0, R, 0, TAU); g.clip();
    g.fillStyle = rad(g, 0, -R * 0.2, R * 0.1, R * 1.15, dk ? [[0, tone(flesh, -0.68)], [1, tone(flesh, -0.86)]] : [[0, tone(flesh, 0.86)], [1, tone(flesh, 0.58)]]); g.fillRect(-R, -R, 2 * R, 2 * R);
    if (id === 'stomach') { g.fillStyle = tone('#ff6a3d', 0, 0.16); g.fillRect(-R, -R, 2 * R, 2 * R); }
    const lining = (y, amp, n, col) => { g.beginPath(); g.moveTo(-R, R); g.lineTo(-R, y); for (let i = 0; i < n; i++) { const w = 2 * R / n, x = -R + i * w; g.bezierCurveTo(x + w * 0.1, y - amp, x + w * 0.9, y - amp, x + w, y); } g.lineTo(R, R); g.closePath(); g.fillStyle = lin(g, 0, y - amp, 0, R, [[0, tone(col, 0.28)], [0.4, col], [1, tone(col, -0.4)]]); g.fill(); };
    if (id === 'esophagus') {
      /* انقباض يتبع اللقمة ويدفعها إلى أسفل */
      const c = k > 0 && k < 1 ? mix(-0.9, 0.9, k) : (t * 0.35 % 2.4) - 1.2, half = y => R * (0.5 - 0.34 * Math.exp(-Math.pow((y - c + 0.42) * 3.4, 2)) + 0.07 * Math.exp(-Math.pow((y - c) * 3.4, 2)));
      [-1, 1].forEach(s => { g.beginPath(); g.moveTo(s * R, -R); for (let y = -1; y <= 1.01; y += 0.06) g.lineTo(s * half(y), y * R); g.lineTo(s * R, R); g.closePath(); g.fillStyle = lin(g, s * R * 0.2, 0, s * R, 0, [[0, tone(P.gut, 0.3)], [0.35, P.gut], [1, tone(P.gut, -0.5)]]); g.fill(); for (let y = -0.95; y < 1; y += 0.13) { const h = half(y), sq = 1 - h / (R * 0.5); g.strokeStyle = tone(P.gut, sq > 0.15 ? 0.5 : -0.4, 0.55); g.lineWidth = 2 + 3 * Math.max(0, sq); g.beginPath(); g.moveTo(s * (h + 4), y * R); g.lineTo(s * R * 0.94, y * R - 3); g.stroke(); } });
      g.save(); g.translate(0, c * R); bolus(g, M, P, R * 0.33, st, t); g.restore(); if (k > 0) arrow(g, 0, clamp(c + 0.62, -0.7, 0.72) * R, Math.PI / 2, 7, dk ? '#ffffff' : '#7a2330', 0.9);
    } else {
      const s = R / 58, sm = id === 'small', big = id === 'large';
      if (id === 'mouth') { lining(R * 0.8, 7 * s, 4, tone(P.gut, 0) && P.gut); for (let i = 0; i < 7; i++) { g.globalAlpha = 0.75; drop(g, ((i * 0.37) % 1 - 0.5) * 1.7 * R, -R + ((i * 0.29 + t * 0.12) % 1) * 2 * R, 2.6 * s, M.water); } g.globalAlpha = 1; }
      if (id === 'stomach') { lining(R * 0.8, 10 * s, 3, P.gut); for (let i = 0; i < 9; i++) { const u = (i * 0.31 + t * 0.09) % 1; g.globalAlpha = (1 - u) * 0.9; sphere(g, ((i * 0.618) % 1 - 0.5) * 1.8 * R, R * (0.75 - u * 1.5), 2.2 * s, '#ff5a4a'); } g.globalAlpha = 1; }
      if (sm) for (let i = -3; i <= 3; i++) { const x = i * R * 0.31, sway = Math.sin(t * 0.8 + i) * 2, h = R * (0.62 + 0.06 * ((i + 3) % 2)); const tip = R - h; g.beginPath(); g.moveTo(x - 8 * s, R); g.bezierCurveTo(x - 8 * s, tip + 6, x - 7 * s + sway, tip, x + sway, tip); g.bezierCurveTo(x + 7 * s + sway, tip, x + 8 * s, tip + 6, x + 8 * s, R); g.closePath(); g.fillStyle = lin(g, x - 8 * s, 0, x + 8 * s, 0, [[0, tone(P.small, 0.3)], [0.5, P.small], [1, tone(P.small, -0.35)]]); g.fill(); g.lineWidth = 1.7 * s; g.strokeStyle = '#e2475a'; g.beginPath(); g.moveTo(x - 3.4 * s, R); g.quadraticCurveTo(x - 3.6 * s, tip + 8, x + sway * 0.8, tip + 5 * s); g.stroke(); g.strokeStyle = '#4f74e8'; g.beginPath(); g.moveTo(x + 3.4 * s, R); g.quadraticCurveTo(x + 3.6 * s, tip + 8, x + sway * 0.8, tip + 5 * s); g.stroke(); g.strokeStyle = '#e9d37a'; g.beginPath(); g.moveTo(x, R); g.lineTo(x + sway * 0.4, tip + 13 * s); g.stroke(); }
      if (big) {
        lining(R * 0.62, 12 * s, 3, P.large); const w = d.water;
        for (let i = 0; i < 16; i++) { const x = ((i * 0.618) % 1 - 0.5) * 1.6 * R, y0 = (-0.75 + ((i * 0.37) % 1) * 1.1) * R, u = clamp(w * 1.5 - i / 32, 0, 1); g.globalAlpha = 1 - smooth(u * 1.4 - 0.4); drop(g, x, mix(y0, R * 0.85, smooth(u)) + Math.sin(t + i) * 1.5, 3.4 * s, M.water); } g.globalAlpha = 1;
        const q = mix(1, 0.72, w); for (let i = 0; i < 13; i++) { const a = i * 2.4, r = Math.sqrt(i / 13) * R * 0.5 * q; sphere(g, Math.cos(a) * r, -R * 0.12 + Math.sin(a) * r * 0.8, (6.4 + (i % 3) * 1.4) * s, blend(P.food, '#6b4526', w)); }
        for (let i = 0; i < 4; i++) { g.save(); g.translate((-0.62 + i * 0.4) * R, R * (0.47 + 0.05 * Math.sin(t + i))); g.rotate(i * 1.1 + Math.sin(t * 0.5 + i) * 0.2); g.lineCap = 'round'; g.strokeStyle = tone(M.bile, -0.45); g.lineWidth = 5.6 * s; g.beginPath(); g.moveTo(-4 * s, 0); g.lineTo(4 * s, 0); g.stroke(); g.strokeStyle = tone(M.bile, 0.25); g.lineWidth = 3.6 * s; g.stroke(); g.restore(); }
      } else {
        const ab = d.absorbed, y0 = sm ? -0.62 : -0.52, gap = sm ? 0.33 : 0.42, fall = ab * R * 1.05, fade = smooth(ab * 1.5 - 0.5);
        const a1 = chain(g, M, { kind: 'starch', n: 7, seed: 3, p: d.starch, x: 0, y: y0 * R, len: R * 1.28, r: 5.6 * s, t: t, spread: 13 * s, fall: fall, fade: fade });
        const a2 = chain(g, M, { kind: 'protein', n: 8, seed: 5, p: d.protein, x: 0, y: (y0 + gap) * R, len: R * 1.4, r: 5.2 * s, t: t + 2, spread: 13 * s, fall: fall * 0.8, fade: fade });
        g.save(); g.globalAlpha = 1 - fade; fatMol(g, M, -R * 0.24, (y0 + gap * 2) * R + fall * 0.45, s * 1.05, d.fat, t); g.restore();
        const live = k > 0 && k < 1, put = (q, col, dy) => { if (!q || fade > 0.5) return; enzyme(g, q[0], q[1] + (live ? dy * 9 : dy * 17) * s, 8.5 * s, col, -dy * Math.PI / 2, t, live); };
        if (id === 'mouth' && k > 0) put(a1, M.amylase, -1); if (id === 'stomach' && k > 0) put(a2, M.pepsin, -1);
        if (sm && k > 0) { put(a1, M.gut, -1); put(a2, M.gut, -1); if (fade < 0.5) for (let i = 0; i < 6; i++) sphere(g, -R * 0.24 + Math.cos(i * 1.05 + t * 0.4) * 27 * s, (y0 + gap * 2) * R + Math.sin(i * 1.05 + t * 0.4) * 12 * s, 2.7 * s, M.bile); }
      }
    }
    g.restore(); g.strokeStyle = dk ? 'rgba(255,255,255,.75)' : '#2f6b76'; g.lineWidth = 2.6; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, R - 5, Math.PI * 1.1, Math.PI * 1.45); g.stroke();
  }
  /* اللقمة: كتلة فيها حبات من الألوان الثلاثة تتفتت كلما تقدمت */
  function bolus(g, M, P, r, st, t) {
    g.fillStyle = rad(g, -r * 0.3, -r * 0.3, r * 0.1, r * 1.1, [[0, tone(P.food, 0.5)], [0.6, P.food], [1, tone(P.food, -0.45)]]); g.beginPath(); for (let i = 0; i <= 20; i++) { const a = i / 20 * TAU, q = r * (1 + 0.07 * Math.sin(a * 5 + 1) + 0.04 * Math.sin(a * 3 + t)); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fill();
    for (let i = 0; i < 10; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.5) / 10) * r * 0.8; sphere(g, Math.cos(a) * q, Math.sin(a) * q, r * 0.17, [M.starch, M.protein[0], M.fat][i % 3]); }
  }
  function journeyTab(box, K) {
    const sp = spriteBox(); K.onCleanup(sp.clear); let st = 0, k = 0, run = false, done = false, pos = TR.stop[0], show; const got = STATIONS.map(() => false);
    intro(K, box, 'اختر ما يعمل في كل محطة، وراقب ما يحدث للجزيئات داخل العدسة.');
    show = quests(K, box, STATIONS.map(s => s.name));
    const cv = K.canvas(box, { height: 414, alt: '', draw: (g, w, h, t, dt, C) => {
      const P = GP[C.theme], M = MOL[C.theme], s = Math.min(w / 306, 1.02), T = (q, x, y, o) => K.text(g, q, x, y, Object.assign({ size: 11.5, weight: 800, color: C.ink }, o || {})), ex = Math.max(0, w - 306 * s);
      if (run) { k = K.reduced() ? 1 : clamp(k + dt / (st === 3 ? 6 : 3.6), 0, 1); if (k >= 1) { run = false; setTimeout(settled, 0); } }
      const goal = k > 0 ? mix(TR.stop[st], TR.end[st], st === 1 || st === 3 ? k : smooth(k * 2 - 1)) : TR.stop[st]; pos = K.reduced() ? goal : pos + clamp(goal - pos, -90 * dt, 90 * dt);
      g.save(); g.translate(ex * 0.72, 0); g.scale(s, s);
      const img = sp.get('b' + C.theme, 190, 412, q => { q.translate(-122, 0); bodyPlate(q, P, C); }); g.drawImage(img, 122, 0, 190, 412);
      /* العضو الحالي يتوهج */
      const f = STATIONS[st].id, B = 0.6 + 0.4 * Math.sin(t * 2.4), glow = (pts, wd) => { g.save(); g.globalAlpha = 0.45 + 0.35 * B; g.shadowColor = C.amber; g.shadowBlur = 12; tube(g, pts, wd, [[1, tone(C.amber, 0.35)]]); g.restore(); };
      if (f === 'esophagus') glow(TR.eso, 2.4); if (f === 'small') glow(TR.small, 2.4); if (f === 'large') glow(TR.large, 2.6); if (f === 'stomach') { g.save(); g.globalAlpha = 0.5 + 0.4 * B; g.shadowColor = C.amber; g.shadowBlur = 12; shape(g, STOMACH); g.strokeStyle = tone(C.amber, 0.35); g.lineWidth = 2.6; g.stroke(); g.restore(); }
      const p = TR.way[clamp(Math.round(pos), 0, TR.way.length - 1)], cur = p; g.save(); g.shadowColor = '#fff'; g.shadowBlur = 9; g.translate(p[0], p[1]); bolus(g, M, P, st === 0 ? 5 : 6.4, st, t); g.restore();
      /* العصارات: لعاب وحمض، ثم عصارة البنكرياس والصفراء */
      const spray = (pts, col, n, r) => { for (let i = 0; i < n; i++) { const u = (t * 0.45 + i / n) % 1, q = at(pts, u); g.globalAlpha = Math.sin(u * Math.PI); sphere(g, q[0], q[1], r, col); } g.globalAlpha = 1; };
      if (k > 0 && k < 1) { if (st === 0) { spray([[212, 58], [200, 60]], M.amylase, 4, 1.9); spray([[203, 74], [198, 64]], M.amylase, 3, 1.9); } if (st === 3) { spray([[186, 214], [196, 224], [198, 244]], M.bile, 5, 2.2); spray([[248, 243], [222, 250], [200, 250]], M.gut, 6, 2.2); } if (st === 2) spray([[264, 200], [246, 210]], '#ff5a4a', 4, 2); }
      /* الأسماء */
      const lab = (q, x, y, x2, y2) => { g.font = '800 11.5px ' + K.FONT; const hw = g.measureText(q).width / 2, flat = Math.abs(x2 - x) > hw + 6 && Math.abs(y2 - y) < 34, sx = flat ? x + Math.sign(x2 - x) * (hw + 3) : x + clamp(x2 - x, -hw, hw) * 0.7, sy = flat ? y : y + (y2 < y ? -9 : 9); leader(g, sx, sy, x2, y2, C.theme === 'dark' ? 'rgba(255,255,255,.75)' : 'rgba(11,58,68,.8)'); g.lineJoin = 'round'; g.strokeStyle = tone(C.bg1, 0, 0.75); g.lineWidth = 3; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.strokeText(q, x, y); T(q, x, y); };
      if (st === 0) { lab('غدد لعابية', 276, 60, 219, 54); lab('اللسان', 272, 82, 205, 68); } if (st === 1) { lab('لسان المزمار', 268, 92, 207, 82); lab('المريء', 262, 142, 217, 132); }
      if (st === 2) { lab('المعدة', 281, 162, 254, 184); lab('الكبد', 170, 152, 178, 176); } if (st === 3) { lab('الكبد', 160, 152, 172, 178); lab('الحوصلة الصفراوية', 176, 236, 183, 221); lab('البنكرياس', 278, 232, 256, 239); } if (st === 4) { lab('القولون', 284, 244, 268, 262); lab('المستقيم', 256, 380, 221, 370); lab('الزائدة الدودية', 170, 386, 161, 368); }
      /* العدسة موصولة بموضع اللقمة */
      const R = 60, lx = 64 - ex * 0.5 / s, ly = 84; g.strokeStyle = tone(C.theme === 'dark' ? '#ffffff' : '#2f6b76', 0, 0.35); g.lineWidth = 1; g.setLineDash([3, 4]); [[-1, 0], [1, 0]].forEach(q => { const a = Math.atan2(cur[1] - ly, cur[0] - lx) + q[0] * 0.9; g.beginPath(); g.moveTo(lx + Math.cos(a) * R, ly + Math.sin(a) * R); g.lineTo(cur[0], cur[1]); g.stroke(); }); g.setLineDash([]);
      g.save(); g.translate(lx, ly); shadow(g, 14, 4, () => { g.fillStyle = C.bg1; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill(); }); lens(g, R, st, k, t, P, M, C); g.restore();
      T(STATIONS[st].name, lx, ly - R - 11, { size: 14 });
      /* مفتاح الجزيئات */
      const d = digestion(st, k), kx = lx + 54; [['starch', 'النشا'], ['protein', 'البروتين'], ['fat', 'الدهون']].forEach((q, i) => { const y = 176 + i * 47; g.fillStyle = C.panel; g.beginPath(); g.rect(lx - 62, y - 11, 122, 41); g.fill(); if (i === 0) hex(g, kx - 4, y, 5.6, M.starch, 0.3); if (i === 1) sphere(g, kx - 4, y, 5.4, M.protein[0]); if (i === 2) { sphere(g, kx - 4, y, 5.4, M.fat); } T(q[1], kx - 15, y, { align: 'right', size: 12 }); T(foodState(q[0], d[q[0]]), kx + 2, y + 18, { align: 'right', size: 11, color: d[q[0]] >= 0.98 ? C.green : d[q[0]] > 0.02 ? C.amber : C.muted, weight: 700, max: 116 }); });
      g.fillStyle = C.panel; g.beginPath(); g.rect(lx - 62, 306, 122, 41); g.fill(); T('مدة بقاء الطعام', lx, 317, { size: 11, color: C.muted }); T(STATIONS[st].stay, lx, 335, { size: 13 });
      g.restore();
    } });
    const wrap = box.appendChild(K.h('div', { role: 'group', 'aria-label': 'ما الذي يعمل هنا؟' })), r = K.row(wrap); r.style.marginBottom = '8px';
    const bs = TOOLS.map(x => wide(K.button(r, x.label, () => act(x.id)), '145px')), next = K.button(box, 'أكمل الرحلة', () => { if (done) { st = 0; k = 0; done = false; pos = TR.stop[0]; got.fill(false); show(got); } else { st++; k = 0; } enter(); refocus(bs[0]); }, { primary: true });
    const say = K.feedback(box);
    const lock = (busy, ready) => { bs.forEach(b => { b.disabled = busy; }); next.style.display = ready ? '' : 'none'; };
    function enter() { lock(false, false); say(STATIONS[st].ask, ''); cv.setAlt('مقطع في الجسم يبين القناة الهضمية، واللقمة في ' + STATIONS[st].name + '. ' + STATIONS[st].ask); cv.redraw(); }
    function act(id) { const q = useTool(st, id); if (!q.ok) return say(q.text, 'bad'); run = true; k = 0.001; lock(true, false); say(q.text, 'ok'); cv.setAlt('اللقمة في ' + STATIONS[st].name + '. ' + q.text); cv.redraw(); }
    function settled() { got[st] = true; show(got); done = st === STATIONS.length - 1; next.textContent = done ? 'لقمة جديدة' : 'أكمل الرحلة إلى ' + STATIONS[st + 1].name; lock(true, true); refocus(next); cv.redraw(); }
    K.conclusion(box, 'الهضم نوعان: ميكانيكي وكيميائي، ويتم امتصاص معظم المواد المغذية في الأمعاء الدقيقة، ثم يمتص القولون الماء من الكيموس.', 100); K.sketch(box);
    touch(box); enter();
  }

  function phTab(box, K) {
    let where = 'stomach', ph = 7, p = 0, ran = false; const got = [false, false, false], ENZ = { stomach: 'pepsin', gut: 'gut' }, NAME = { stomach: 'الببسين', gut: 'إنزيمات البنكرياس' };
    intro(K, box, 'ابحث عن الرقم الهيدروجيني الذي يعمل فيه كل إنزيم حتى يتحلل البروتين كله.');
    const show = quests(K, box, ['هضم في المعدة', 'هضم في الأمعاء', 'سؤال الدواء']);
    const place = K.choice(box, { label: 'العضو', options: [{ value: 'stomach', label: 'المعدة' }, { value: 'gut', label: 'الأمعاء الدقيقة' }], value: where, onChange: v => { where = v; ph = v === 'stomach' ? 7 : 2; sl.set(ph); p = 0; tell(); cv.redraw(); } }); place.buttons.forEach(b => wide(b));
    const SCALE = [[1, '#e5383b'], [2, '#f0553c'], [3.5, '#f79a3a'], [5.5, '#f2d14b'], [7, '#58c27d'], [8, '#3fa7d6'], [9, '#5a6fd8']];
    const tint = v => { let i = 0; while (i < SCALE.length - 2 && v > SCALE[i + 1][0]) i++; return blend(SCALE[i][1], SCALE[i + 1][1], (v - SCALE[i][0]) / (SCALE[i + 1][0] - SCALE[i][0])); };
    let col = tint(ph);
    const cv = K.canvas(box, { height: 312, alt: '', draw: (g, w, h, t, dt, C) => {
      const P = GP[C.theme], M = MOL[C.theme], dk = C.theme === 'dark', en = ENZ[where], a = activity(en === 'gut' ? 'gut' : 'pepsin', ph), T = (q, x, y, o) => K.text(g, q, x, y, Object.assign({ size: 11.5, weight: 800, color: C.ink }, o || {}));
      if (dt) p = cutStep(p, en, ph, dt); else if (K.reduced()) p = actZone(a) === 'on' ? 1 : actZone(a) === 'weak' ? 0.35 : p; if (p >= 1 && !ran) { ran = true; setTimeout(tell, 0); }
      col = dt ? blend(col, tint(ph), dt * 4) : tint(ph);
      const L = 66, W = w - L, top = 40, bot = h - 64;
      /* السائل */
      g.fillStyle = lin(g, 0, 0, 0, h, dk ? [[0, tone(col, -0.72)], [0.6, tone(col, -0.55)], [1, tone(col, -0.4)]] : [[0, tone(col, 0.86)], [0.6, tone(col, 0.72)], [1, tone(col, 0.5)]]); g.fillRect(L, 0, W, h);
      for (let i = 0; i < 9; i++) { const x = L + ((i * 0.618) % 1) * W, y = h - ((t * (7 + i) + i * 61) % (h + 20)); g.strokeStyle = tone(col, 0.5, 0.35); g.lineWidth = 1; g.beginPath(); g.arc(x, y, 2 + i % 4, 0, TAU); g.stroke(); }
      /* الجدار: ثنيات المعدة وغددها، أو خملات الأمعاء */
      const n = Math.max(4, Math.round(W / 62)), cw = W / n, st = where === 'stomach', wc = st ? P.gut : P.small;
      if (st) {
        g.beginPath(); g.moveTo(L, h); g.lineTo(L, bot); for (let i = 0; i < n; i++) { const x = L + i * cw; g.bezierCurveTo(x + cw * 0.12, bot - 18, x + cw * 0.38, bot - 18, x + cw * 0.46, bot); g.lineTo(x + cw * 0.47, bot + 30); g.quadraticCurveTo(x + cw * 0.52, bot + 38, x + cw * 0.57, bot + 30); g.lineTo(x + cw * 0.58, bot); g.quadraticCurveTo(x + cw * 0.8, bot - 13, x + cw, bot); } g.lineTo(w, h); g.closePath(); g.fillStyle = lin(g, 0, bot - 16, 0, h, [[0, tone(wc, 0.35)], [0.35, wc], [1, tone(wc, -0.45)]]); shadow(g, 5, -1, () => g.fill());
        for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) [-1, 1].forEach(s => { const x = L + (i + 0.52) * cw + s * 8, y = bot + 6 + j * 8; g.fillStyle = tone(j % 2 ? '#ffd0a8' : '#c94f66', 0, 0.75); g.beginPath(); g.ellipse(x, y, 4, 3.4, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(70,10,30,.6)'; g.beginPath(); g.arc(x, y, 1.2, 0, TAU); g.fill(); });
        const acid = clamp((7 - ph) / 5, 0, 1); for (let i = 0; i < n * 5; i++) { const u = (t * 0.16 + i * 0.37) % 1, x = L + (i % n + 0.52) * cw + Math.sin(i * 7 + u * 4) * 16 * u; g.globalAlpha = Math.sin(u * Math.PI) * (i / (n * 5) < acid ? 1 : 0); sphere(g, x, bot + 26 - u * 120, 2.7, '#ff5a4a'); } g.globalAlpha = 1;
      } else {
        const m = Math.round(W / 27); for (let i = 0; i <= m; i++) { const x = L + i * W / m, sw = Math.sin(t * 0.7 + i * 0.9) * 3, tip = bot - 14 - 7 * (i % 2), q = 10; g.beginPath(); g.moveTo(x - q, h); g.bezierCurveTo(x - q, tip + 8, x - q + sw, tip, x + sw, tip); g.bezierCurveTo(x + q + sw, tip, x + q, tip + 8, x + q, h); g.closePath(); g.fillStyle = lin(g, x - q, 0, x + q, 0, [[0, tone(wc, 0.35)], [0.5, wc], [1, tone(wc, -0.35)]]); g.fill(); g.lineWidth = 1.8; g.lineCap = 'round'; [['#e2475a', -4], ['#4f74e8', 4]].forEach(z => { g.strokeStyle = z[0]; g.beginPath(); g.moveTo(x + z[1], h); g.quadraticCurveTo(x + z[1] * 1.1, tip + 16, x + sw * 0.8, tip + 9); g.stroke(); }); }
        const alk = clamp((ph - 2) / 5.5, 0, 1); for (let i = 0; i < 16; i++) { const u = (t * 0.14 + i / 16) % 1; g.globalAlpha = Math.sin(u * Math.PI) * (i / 16 < alk ? 1 : 0); sphere(g, w - 8 - u * W * 0.8, 24 + u * 70 + Math.sin(i * 3 + u * 5) * 10, 2.8, '#8fd2ff'); } g.globalAlpha = 1;
        [[4, 10, 13], [15, 17, 12], [3, 26, 14], [22, 27, 9], [13, 31, 10]].forEach(z => sphere(g, w - z[0], z[1], z[2], P.panc)); g.strokeStyle = tone(P.panc, -0.4); g.lineWidth = 4; g.beginPath(); g.moveTo(w - 4, 22); g.quadraticCurveTo(w - 26, 22, w - 40, 33); g.stroke(); T('سائل قلوي من البنكرياس', w - 36, 12, { align: 'right', size: 11 });
      }
      /* سلاسل البروتين والإنزيمات */
      const rows = 3, ez = en === 'pepsin' ? M.pepsin : M.gut, zn = actZone(a), ec = blend(M.off, ez, 0.12 + 0.88 * a), nn = 8;
      for (let i = 0; i < rows; i++) {
        const y = top + 26 + i * (bot - top - 58) / (rows - 1), rk = 11 + i, nx = chain(g, M, { kind: 'protein', n: nn, seed: rk, p: p, x: L + W / 2, y: y, len: W * 0.72, r: Math.min(8, W / 32), t: t + i * 2, spread: 26 });
        const free = [L + W * (0.24 + 0.27 * i) + Math.sin(t * 0.5 + i * 2) * 16, y - 22 + Math.cos(t * 0.6 + i) * 5]; const q = nx && zn !== 'off' ? [nx[0], nx[1] - 12] : free; enzyme(g, q[0], q[1], 13, ec, nx && zn !== 'off' ? Math.PI / 2 : Math.sin(t * 0.4 + i) + 1, zn === 'off' ? 0 : t * (zn === 'weak' ? 0.4 : 1), zn !== 'off' && !!nx);
      }
      pill(g, K, NAME[where], L + 8, h - 16, 'rgba(20,8,16,.72)', '#fff', { align: 'left', size: 12 });
      /* سلم الرقم الهيدروجيني */
      g.fillStyle = C.bg1; g.fillRect(0, 0, L, h); const Y = v => 34 + (9 - v) / 8 * (h - 66), sx = 44; const q = g.createLinearGradient(0, Y(9), 0, Y(1)); SCALE.forEach(z => q.addColorStop(clamp((9 - z[0]) / 8, 0, 1), z[1])); g.fillStyle = q; g.beginPath(); g.arc(sx, Y(9), 7, Math.PI, 0); g.arc(sx, Y(1), 7, 0, Math.PI); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(sx - 4, Y(9), 2.4, Y(1) - Y(9));
      T('pH', sx, 14, { size: 13 }); T('قلوي', 16, Y(9), { size: 11, color: C.muted }); T('حمضي', 17, Y(1), { size: 11, color: C.muted }); [[2, 'المعدة'], [7, 'أكثر من']].forEach(z => { T(z[1], 17, Y(z[0]) - (z[0] === 7 ? 7 : 0) - (z[0] === 2 ? 7 : 0), { size: 10.5, max: 33 }); T(String(z[0]), 18, Y(z[0]) + 7, { size: 12.5 }); g.fillStyle = C.ink; g.fillRect(sx - 9, Y(z[0]) - 0.8, 6, 1.6); });
      g.fillStyle = C.ink; g.beginPath(); g.moveTo(sx + 6, Y(ph)); g.lineTo(L, Y(ph) - 8); g.lineTo(L, Y(ph) + 8); g.closePath(); g.fill();
    } });
    const sl = K.slider(box, { label: 'الرقم الهيدروجيني pH', min: PH.min, max: PH.max, step: 0.5, value: ph, format: v => v + ' ' + phZone(v), onInput: v => { ph = v; tell(); cv.redraw(); } });
    const row = K.row(box); wide(K.button(row, 'بروتين جديد', () => { p = 0; ran = false; tell(); cv.redraw(); }));
    const say = K.feedback(box); let shown = '';
    function tell() {
      const a = activity(ENZ[where], ph), z = actZone(a), st = where === 'stomach'; if (p < 1) ran = false;
      if (p >= 1) { const i = st ? 0 : 1; if (!got[i]) { got[i] = true; show(got); } }
      const m = p >= 1 ? [st ? 'تحلل البروتين: الوسط الحمضي (2) ضروري لعمل الببسين (ص 96). جرب الأمعاء الدقيقة.' : 'تحلل البروتين: رفع السائل القلوي من البنكرياس الرقم إلى أكثر من 7، وهو وسط مناسب لعمل الإنزيمات المعوية (ص 97).', 'ok']
        : z === 'on' ? [NAME[where] + ' تعمل الآن بكفاءة وتقطع السلاسل.', 'ok'] : z === 'weak' ? ['عمل ضعيف: اقترب أكثر من الوسط الذي ' + (st ? 'توفره المعدة.' : 'يوفره سائل البنكرياس.'), ''] : [st ? 'توقف الببسين. أي مادة تفرزها الغدد المعدية فيقل الرقم الهيدروجيني؟' : 'الكيموس القادم من المعدة حمضي، فتوقفت الإنزيمات. بم يعادله البنكرياس؟', 'bad'];
      if (z === 'on' && st && p < 1) m[0] = 'يعمل الببسين الآن بكفاءة ويقطع سلاسل البروتين.';
      if (m[0] === shown) return; shown = m[0]; say(m[0], m[1]); cv.setAlt((st ? 'داخل المعدة' : 'داخل الأمعاء الدقيقة') + '، الرقم الهيدروجيني ' + ph + '. ' + m[0]);
    }
    question(K, box, 'تناول شخص دواء رفع الرقم الهيدروجيني لمعدته. ماذا قد يحدث؟ (ص 120)', DRUG, () => { got[2] = true; show(got); });
    K.conclusion(box, 'الوسط الحمضي للمعدة ضروري لعمل الببسين، أما سائل البنكرياس القلوي فيرفع الرقم الهيدروجيني في الأمعاء الدقيقة إلى أكثر من 7، فيناسب الإنزيمات المعوية.', '96–97'); K.sketch(box);
    touch(box); tell(); cv.redraw();
  }

  /* ===================== 4-2 طاقة الوجبة ===================== */
  const EC = { dark: { carb: '#f5b942', protein: '#a98bff', fat: '#ff8f6b' }, light: { carb: '#d9930f', protein: '#7b55dd', fat: '#e2603a' } };
  /* لهب من ثلاث طبقات يتمايل، ارتفاعه h */
  function flame(g, x, y, w, h, t, seed) {
    if (h < 2) return;
    [[1, 1, '#ff5a2a', 0.55], [0.74, 0.76, '#ffa02e', 0.8], [0.45, 0.5, '#ffe98a', 0.95]].forEach((l, i) => {
      const hh = h * l[1] * (1 + 0.07 * Math.sin(t * 7 + seed + i)), ww = w * l[0], sw = Math.sin(t * 4.2 + seed * 2 + i * 0.6) * w * 0.16;
      g.globalAlpha = l[3]; g.fillStyle = lin(g, 0, y, 0, y - hh, [[0, tone(l[2], 0.2)], [0.55, l[2]], [1, tone(l[2], 0, 0)]]);
      g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x - ww * 0.75, y, x - ww * 0.62, y - hh * 0.42, x - ww * 0.12 + sw * 0.5, y - hh * 0.66); g.quadraticCurveTo(x + sw * 0.6, y - hh * 0.82, x + sw, y - hh); g.quadraticCurveTo(x + ww * 0.16 + sw * 0.7, y - hh * 0.74, x + ww * 0.34, y - hh * 0.5); g.bezierCurveTo(x + ww * 0.72, y - hh * 0.3, x + ww * 0.66, y, x, y); g.fill();
    }); g.globalAlpha = 1;
  }
  function energyTab(box, K) {
    const m = { carb: 10, protein: 0, fat: 0 }, got = [false, false, false], show3 = { carb: 10, protein: 0, fat: 0 }; let heat = 0;
    intro(K, box, 'غير كتلة كل مادة في العينة. تحرق العينة، وتقاس طاقتها بالحرارة التي تنتجها.');
    const show = quests(K, box, ['ثلاث كتل متساوية', 'الدهون تساوي غيرها طاقة', 'احسب طاقة وجبة']);
    const cv = K.canvas(box, { height: 318, alt: '', draw: (g, w, h, t, dt, C) => {
      const P = EC[C.theme], M = MOL[C.theme], dk = C.theme === 'dark', T = (q, x, y, o) => K.text(g, q, x, y, Object.assign({ size: 11.5, weight: 800, color: C.ink }, o || {})), e = energy(m);
      KEYS.forEach(k => { show3[k] = dt ? show3[k] + (m[k] - show3[k]) * Math.min(1, dt * 7) : m[k]; }); const v = energy(show3), goal = e.sum / 340; heat = dt ? heat + (goal - heat) * Math.min(1, dt * 1.6) : goal;
      /* الموقد: صحن العينة، اللهب، دورق الماء ومقياس الحرارة */
      const bw = Math.min(w * 0.47, 190), cx = bw / 2 + 4, dy = 256;
      g.fillStyle = rad(g, cx, dy - 50, 6, bw * 0.7, [[0, tone('#ff9a3c', 0, (dk ? 0.42 : 0.3) * Math.min(1, heat * 2.4))], [1, tone('#ff9a3c', 0, 0)]]); g.fillRect(0, 40, bw + 30, h - 40);
      g.strokeStyle = lin(g, cx - 60, 0, cx + 60, 0, [[0, '#6b7b86'], [0.5, '#cfdbe2'], [1, '#54626c']]); g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx - 60, 296); g.lineTo(cx - 60, 141); g.moveTo(cx + 60, 296); g.lineTo(cx + 60, 141); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(cx - 66, 141); g.lineTo(cx + 66, 141); g.stroke();
      const col = { carb: -36, protein: 0, fat: 36 }; KEYS.forEach((k, i) => flame(g, cx - col[k], dy - 6, 30, show3[k] * KCAL[k] * 0.5 + (show3[k] > 0.3 ? 13 : 0), t, i * 2.1));
      /* الدورق */
      const fy = 138, FL = [[cx - 13, 42], [cx - 13, 62, cx - 12, 68, cx - 20, 78], [cx - 38, 96, cx - 46, 112, cx - 46, 124], [cx - 46, 135, cx - 40, fy, cx - 32, fy], [cx - 10, fy, cx + 10, fy, cx + 32, fy], [cx + 40, fy, cx + 46, 135, cx + 46, 124], [cx + 46, 112, cx + 38, 96, cx + 20, 78], [cx + 12, 68, cx + 13, 62, cx + 13, 42]];
      shape(g, FL); g.fillStyle = dk ? 'rgba(190,230,245,.14)' : 'rgba(255,255,255,.65)'; g.fill(); g.save(); shape(g, FL); g.clip(); const wy = 84, wc = blend('#3fa9e0', '#ff7a4a', heat * 1.15); g.fillStyle = lin(g, 0, wy, 0, fy, [[0, tone(wc, 0.25, 0.85)], [1, tone(wc, -0.2, 0.92)]]); g.beginPath(); g.moveTo(cx - 60, fy + 4); for (let x = -60; x <= 60; x += 6) g.lineTo(cx + x, wy + Math.sin(x * 0.16 + t * 3) * (0.6 + heat * 2.2)); g.lineTo(cx + 60, fy + 4); g.fill();
      for (let i = 0; i < 22; i++) { if (i / 22 > heat * 1.5) break; const u = (t * (0.5 + (i % 5) * 0.12) + i * 0.37) % 1; g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(cx + ((i * 0.618) % 1 - 0.5) * 76, fy - 4 - u * 50, 1.2 + (i % 3) + u, 0, TAU); g.fill(); } g.restore();
      g.strokeStyle = dk ? 'rgba(225,245,255,.8)' : '#5a8796'; g.lineWidth = 2; shape(g, FL); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 36, 118); g.quadraticCurveTo(cx - 36, 104, cx - 25, 91); g.stroke();
      if (heat > 0.1) for (let i = 0; i < 4; i++) { const u = (t * 0.35 + i / 4) % 1; g.strokeStyle = tone(C.ink, 0, 0.22 * heat * 2 * Math.sin(u * Math.PI)); g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 6 + i * 4, 40 - u * 26); g.quadraticCurveTo(cx - 12 + i * 5, 32 - u * 26, cx - 5 + i * 4, 24 - u * 26); g.stroke(); }
      /* مقياس الحرارة داخل الدورق */
      const mt = 22, mb = 122; tube(g, [[cx, mt], [cx, mb]], 8, [[1.15, dk ? '#9fc3d2' : '#5a8796'], [0.85, '#f7fcff']]); sphere(g, cx, mb, 7.5, '#e5383b'); g.strokeStyle = '#e5383b'; g.lineWidth = 3.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx, mb); g.lineTo(cx, mix(mb - 12, mt + 3, clamp(heat, 0, 1))); g.stroke(); g.strokeStyle = 'rgba(20,50,60,.6)'; g.lineWidth = 0.8; for (let y = mt + 8; y < mb - 10; y += 9) { g.beginPath(); g.moveTo(cx + 1.6, y); g.lineTo(cx + 3.6, y); g.stroke(); }
      /* الصحن وأكوام العينة: كل قطعة 1 g */
      shadow(g, 8, 4, () => { g.fillStyle = lin(g, cx - 60, 0, cx + 60, 0, [[0, '#8d9aa3'], [0.4, '#f1f6f8'], [1, '#76848d']]); g.beginPath(); g.moveTo(cx - 57, dy); g.quadraticCurveTo(cx - 48, dy + 22, cx, dy + 22); g.quadraticCurveTo(cx + 48, dy + 22, cx + 57, dy); g.closePath(); g.fill(); }); g.fillStyle = '#5d6a73'; g.beginPath(); g.ellipse(cx, dy, 57, 6.5, 0, 0, TAU); g.fill();
      KEYS.forEach(k => { const n = m[k], x0 = cx - col[k]; let i = 0; for (let r = 0; i < n; r++) { const c = Math.max(1, 6 - r); for (let j = 0; j < c && i < n; j++, i++) { const x = x0 + (j - (c - 1) / 2) * 5.7, y = dy + 1 - r * 5; if (k === 'carb') hex(g, x, y, 3.5, P.carb, 0.4); else if (k === 'fat') drop(g, x, y, 2.9, P.fat); else sphere(g, x, y, 3.2, P.protein); } } });
      T('عينة: كل قطعة 1 g', cx, h - 12, { size: 11, color: C.muted });
      /* حصة كل مادة من الكتلة ومن الطاقة */
      const x2 = w - 34, x1 = bw + 42, yb = 268, H = 196, bwid = 38, bar = (x, tot, val) => { let y = yb; const out = {}; KEYS.forEach(k => { const q = tot > 0.01 ? val(k) / tot * H : 0; out[k] = [y - q, y]; y -= q; }); return out; }, A = bar(x1, v.mass, k => show3[k]), B = bar(x2, v.sum, k => v.by[k]);
      g.fillStyle = C.panel; [x1, x2].forEach(x => g.fillRect(x - bwid / 2, yb - H, bwid, H));
      KEYS.forEach(k => { const a = A[k], b = B[k], l = x1 + bwid / 2, r = x2 - bwid / 2, c = (l + r) / 2; if (b[1] - b[0] < 0.4) return; g.beginPath(); g.moveTo(l, a[0]); g.bezierCurveTo(c, a[0], c, b[0], r, b[0]); g.lineTo(r, b[1]); g.bezierCurveTo(c, b[1], c, a[1], l, a[1]); g.closePath(); g.fillStyle = lin(g, l, 0, r, 0, [[0, tone(P[k], 0, 0.5)], [1, tone(P[k], 0.1, 0.32)]]); g.fill();
        [[x1, a, GRAM(m[k])], [x2, b, String(e.by[k])]].forEach(z => { const x = z[0] - bwid / 2, q = z[1]; g.fillStyle = lin(g, x, 0, x + bwid, 0, [[0, tone(P[k], 0.28)], [0.5, P[k]], [1, tone(P[k], -0.25)]]); g.fillRect(x, q[0], bwid, q[1] - q[0]); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x, q[0], bwid, 1.2); if (q[1] - q[0] > 15) T(z[2], z[0], (q[0] + q[1]) / 2, { size: 12, color: dk ? '#1a0f08' : '#ffffff' }); }); });
      T('الكتلة', x1, 26, { size: 12.5 }); T(GRAM(e.mass), x1, 50, { size: 14.5, color: C.sky }); T('الطاقة', x2, 26, { size: 12.5, max: 64 }); T(String(e.sum), x2, 50, { size: 16, color: C.amber }); T('سعر حراري', x2, h - 32, { size: 11, color: C.muted, max: 66 }); T('حصة كل مادة', x1, h - 32, { size: 11, color: C.muted, max: 74 });
    } });
    const pads = box.appendChild(K.h('div', { style: 'display:flex;flex-direction:column;gap:2px' })), sl = {};
    KEYS.forEach(k => { sl[k] = K.slider(pads, { label: NUTR[k] + ' (' + KCAL[k] + ' سعرات لكل غرام)', min: 0, max: 20, value: m[k], format: GRAM, onInput: v => { m[k] = v; tell(k); cv.redraw(); } }); sl[k].input.style.accentColor = EC.dark[k]; });
    const say = K.feedback(box);
    function tell(k) {
      const e = energy(m); let msg, kind = '';
      if (equalMass(m)) { got[0] = true; kind = 'ok'; msg = 'ثلاث كتل متساوية: ' + e.by.carb + ' و' + e.by.protein + ' و' + e.by.fat + ' سعرا. الكتل المتساوية لا تتساوى في عدد السعرات، والدهون أعلاها (ص 101).'; }
      else if (equalEnergy(m)) { got[1] = true; kind = 'ok'; const o = ['carb', 'protein'].find(q => e.by[q] === e.by.fat); msg = GRAM(m.fat) + ' من الدهون تساوي طاقة ' + GRAM(m[o]) + ' من ' + NUTR[o] + ': ' + e.by.fat + ' سعرا لكل منهما.'; }
      else if (!e.sum) msg = 'الصحن فارغ، فلا حرارة. أضف مادة من المغذيات.';
      else if (!got[0]) msg = (k ? NUTR[k] + ': \u2066' + m[k] + '×' + KCAL[k] + ' = ' + e.by[k] + '\u2069 سعرا. ' : '') + 'اجعل الكتل الثلاث متساوية، ثم قارن حصصها من الطاقة.';
      else msg = (k ? NUTR[k] + ': \u2066' + m[k] + '×' + KCAL[k] + ' = ' + e.by[k] + '\u2069 سعرا. ' : '') + (got[1] ? 'مجموع العينة ' + e.sum + ' سعرا حراريا.' : 'ابحث عن كتلة من الدهون تعطي طاقة الكربوهيدرات نفسها. لماذا تحتاج إلى كتلة أقل؟');
      show(got); say(msg, kind); cv.setAlt('عينة غذائية تحرق تحت دورق ماء. الكتلة ' + e.mass + ' غراما، والطاقة ' + e.sum + ' سعرا حراريا. ' + msg);
    }
    let qi = 0; const qbox = box.appendChild(K.h('div', {}));
    function ask() { qbox.textContent = ''; const s = SAMPLES[qi], o = sampleQuiz(s).map(x => ({ label: x.v + ' سعرا', ok: x.ok, text: x.text })); if (qi % 2) o.reverse(); o.basis = '84px'; question(K, qbox, 'وجبة كتل موادها بالغرام: كربوهيدرات ' + s.carb + '، وبروتينات ' + s.protein + '، ودهون ' + s.fat + '. ما طاقتها؟', o, () => { got[2] = true; show(got); if (!qbox.querySelector('[data-next]')) { const b = K.button(qbox, 'وجبة أخرى', () => { qi = (qi + 1) % SAMPLES.length; ask(); }); b.setAttribute('data-next', ''); } }); touch(qbox); }
    ask();
    K.conclusion(box, 'الكتل المتساوية لأنواع مختلفة من الغذاء لا تتساوى في عدد السعرات الحرارية: يحوي الغرام الواحد من الكربوهيدرات أو البروتينات 4 سعرات حرارية، ومن الدهون 9 سعرات.', 101); K.sketch(box);
    touch(box); tell(); cv.redraw();
  }

  /* ===================== 4-2 مجموعات الهرم الغذائي ===================== */
  const GC = { grain: '#f08a3c', veg: '#3fa65a', fruit: '#e2484f', oil: '#f0c02c', milk: '#4488dd', meat: '#8d5ccf' };
  const bowl = (g, col) => { g.fillStyle = lin(g, -19, 0, 19, 0, [[0, tone(col, 0.55)], [0.5, col], [1, tone(col, -0.45)]]); g.beginPath(); g.moveTo(-19, 1); g.bezierCurveTo(-18, 13, -9, 17, 0, 17); g.bezierCurveTo(9, 17, 18, 13, 19, 1); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-14.5, 6); g.quadraticCurveTo(-12, 12, -6, 14); g.stroke(); };
  const glass = (g, top, fill) => { g.fillStyle = 'rgba(220,240,250,.35)'; g.beginPath(); g.moveTo(-10, -18); g.lineTo(10, -18); g.lineTo(8, 17); g.lineTo(-8, 17); g.closePath(); g.fill(); g.fillStyle = lin(g, -9, 0, 9, 0, [[0, '#ffffff'], [0.5, fill], [1, '#c9d3dc']]); g.beginPath(); g.moveTo(-9, top); g.lineTo(9, top); g.lineTo(7.4, 16); g.lineTo(-7.4, 16); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, top, 9, 2, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(120,160,180,.8)'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(-10, -18); g.lineTo(-8, 17); g.lineTo(8, 17); g.lineTo(10, -18); g.stroke(); };
  const FOOD_ART = {
    rice: g => { const r = rand(4); g.fillStyle = '#f7f3e6'; g.beginPath(); g.ellipse(0, 1, 18, 11, 0, Math.PI, 0); g.fill(); for (let i = 0; i < 46; i++) { const a = r() * Math.PI, q = Math.sqrt(r()); g.save(); g.translate(Math.cos(a) * 16 * q, 1 - Math.sin(a) * 10 * q); g.rotate(r() * 3); g.fillStyle = r() < 0.5 ? '#ffffff' : '#e3dac2'; g.beginPath(); g.ellipse(0, 0, 2.6, 1, 0, 0, TAU); g.fill(); g.restore(); } bowl(g, '#3a8fb8'); },
    pasta: g => { for (let i = 0; i < 9; i++) { const a = -2.9 + i * 0.32, x = Math.cos(a) * 11, y = 0 + Math.sin(a) * 6 - (i % 2) * 2; tube(g, spline([[x - 7, y + 3], [x - 2, y - 5], [x + 5, y - 4], [x + 7, y + 3]], 1.5), 5, [[1.15, '#a86a1c'], [0.9, '#f0b84a'], [0.3, '#ffe7a8', 0.14]]); } bowl(g, '#c4553f'); },
    peach: g => { g.fillStyle = rad(g, -5, -6, 1, 25, [[0, '#ffe0a0'], [0.45, '#ffab5e'], [0.8, '#ee6a4c'], [1, '#b93a3c']]); g.beginPath(); g.moveTo(0, -11); g.bezierCurveTo(10, -19, 22, -8, 18, 5); g.bezierCurveTo(15, 14, 6, 17, 0, 18); g.bezierCurveTo(-6, 17, -15, 14, -18, 5); g.bezierCurveTo(-22, -8, -10, -19, 0, -11); g.fill(); g.strokeStyle = 'rgba(160,40,40,.5)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, -11); g.quadraticCurveTo(6, 2, 1, 15); g.stroke(); g.fillStyle = lin(g, 0, -20, 14, -10, [[0, '#8fd06a'], [1, '#2f7a3a']]); g.beginPath(); g.moveTo(0, -12); g.quadraticCurveTo(6, -23, 17, -17); g.quadraticCurveTo(10, -9, 0, -12); g.fill(); g.strokeStyle = '#6b4526'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -11); g.lineTo(-1, -18); g.stroke(); },
    chicken: g => { g.save(); g.rotate(-0.6); tube(g, [[6, 0], [20, 0]], 6, [[1.1, '#a99a83'], [0.85, '#fff8ea']]); sphere(g, 21, -3, 3.8, '#f7eeda'); sphere(g, 21, 3, 3.8, '#f7eeda'); g.fillStyle = rad(g, -9, -6, 2, 24, [[0, '#ffcf8a'], [0.4, '#d98436'], [1, '#7c3a14']]); g.beginPath(); g.moveTo(12, -4); g.bezierCurveTo(2, -10, -4, -15, -13, -12); g.bezierCurveTo(-23, -8, -23, 8, -13, 12); g.bezierCurveTo(-4, 15, 2, 10, 12, 4); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,240,200,.6)'; g.lineWidth = 2; g.beginPath(); g.arc(-10, 0, 8, 3.5, 4.6); g.stroke(); g.restore(); },
    greens: g => { [[-0.62, 0.86, '#2c7a3f'], [0.62, 0.86, '#2c7a3f'], [0, 1.02, '#3f9e4e']].forEach(q => { g.save(); g.translate(0, 16); g.rotate(q[0]); g.scale(q[1], q[1]); g.fillStyle = lin(g, -10, 0, 10, 0, [[0, tone(q[2], 0.3)], [0.5, q[2]], [1, tone(q[2], -0.4)]]); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-5, -8, -15, -12, -11, -22); g.bezierCurveTo(-9, -31, -3, -34, 0, -37); g.bezierCurveTo(3, -34, 9, -31, 11, -22); g.bezierCurveTo(15, -12, 5, -8, 0, 0); g.fill(); g.strokeStyle = 'rgba(210,245,200,.75)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -31); [-10, -17, -24].forEach(y => { g.moveTo(0, y); g.lineTo(-7, y - 5); g.moveTo(0, y); g.lineTo(7, y - 5); }); g.stroke(); g.restore(); }); },
    oil: g => { g.fillStyle = lin(g, -9, 0, 9, 0, [[0, '#fff2a8'], [0.4, '#eec033'], [1, '#a87708']]); g.beginPath(); g.moveTo(-4, -14); g.lineTo(4, -14); g.bezierCurveTo(4, -7, 11, -5, 11, 3); g.lineTo(11, 15); g.quadraticCurveTo(11, 18, 8, 18); g.lineTo(-8, 18); g.quadraticCurveTo(-11, 18, -11, 15); g.lineTo(-11, 3); g.bezierCurveTo(-11, -5, -4, -7, -4, -14); g.fill(); g.fillStyle = '#4d7a35'; g.fillRect(-4.6, -20, 9.2, 6.5); g.fillStyle = 'rgba(255,255,255,.88)'; g.fillRect(-11, 3, 22, 9); drop(g, 0, 8, 2.8, '#e0a80f'); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.8; g.lineCap = 'round'; g.beginPath(); g.moveTo(-7.6, 0); g.quadraticCurveTo(-6, -5, -3, -7); g.stroke(); },
    milk: g => glass(g, -11, '#f6f7f4'),
    yogurt: g => { g.fillStyle = lin(g, -15, 0, 15, 0, [[0, '#ffffff'], [0.5, '#dfe9f5'], [1, '#93a9c4']]); g.beginPath(); g.moveTo(-15, -9); g.lineTo(15, -9); g.lineTo(11, 17); g.lineTo(-11, 17); g.closePath(); g.fill(); g.fillStyle = '#4c8fdd'; g.beginPath(); g.moveTo(-14, -1); g.lineTo(14, -1); g.lineTo(12.4, 9); g.lineTo(-12.4, 9); g.closePath(); g.fill(); g.fillStyle = '#c4d2e2'; g.beginPath(); g.ellipse(0, -9, 15, 4.4, 0, 0, TAU); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(-13, -9); g.bezierCurveTo(-12, -17, -3, -13, -1, -19); g.bezierCurveTo(4, -14, 13, -17, 13, -9); g.quadraticCurveTo(0, -4, -13, -9); g.fill(); g.strokeStyle = '#cdd8e6'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-6, -10); g.quadraticCurveTo(0, -7, 6, -11); g.stroke(); }
  };
  function pyramidTab(box, K) {
    const sp = spriteBox(); K.onCleanup(sp.clear); let i = 0, fly = 1, flip = false; const placed = [], got = [false, false]; let hot = null;
    intro(K, box, 'ضع كل غذاء في المجموعة التي ينتمي إليها، ولاحظ عرض كل جزء من الهرم.');
    const show = quests(K, box, ['وزع 8 أغذية', 'قارن أجزاء الهرم']), food = (g, id, x, y, s) => { const im = sp.get(id, 56, 56, q => { q.translate(28, 29); FOOD_ART[id](q); }); g.drawImage(im, x - 28 * s, y - 29 * s, 56 * s, 56 * s); };
    const cv = K.canvas(box, { height: 330, alt: '', draw: (g, w, h, t, dt, C) => {
      const dk = C.theme === 'dark', T = (q, x, y, o) => K.text(g, q, x, y, Object.assign({ size: 11.5, weight: 800, color: C.ink }, o || {})), W = Math.min(w - 34, 430), x1 = (w + W) / 2 - 7, yb = 262, ax = w * 0.6, ay = 24, slot = [66, 74], tot = GROUPS.reduce((s, q) => s + q.wide, 0);
      fly = dt ? Math.min(1, fly + dt * 1.1) : 1;
      g.fillStyle = rad(g, w / 2, yb + 2, 10, W * 0.62, [[0, 'rgba(0,0,0,' + (dk ? 0.5 : 0.22) + ')'], [1, 'rgba(0,0,0,0)']]); g.save(); g.translate(0, yb * 0.86); g.scale(1, 0.14); g.fillRect(0, 0, w, yb * 2); g.restore();
      /* الوجه الجانبي ثم الأجزاء من اليمين */
      let x = x1; const pos = {};
      GROUPS.forEach((q, n) => {
        const a = x, b = x - q.wide / tot * W; x = b; pos[q.id] = (a + b) / 2; const c = GC[q.id], on = hot === q.id ? 0.5 + 0.5 * Math.sin(t * 5) : 0; if (!n) { g.fillStyle = lin(g, ax, 0, a + 14, 0, [[0, tone(c, -0.3)], [1, tone(c, -0.62)]]); g.beginPath(); g.moveTo(ax, ay); g.lineTo(a + 13, yb - 12); g.lineTo(a, yb); g.closePath(); g.fill(); }
        g.fillStyle = lin(g, 0, ay, 0, yb, [[0, tone(c, 0.45)], [0.55, tone(c, 0.06 + 0.25 * on)], [1, tone(c, -0.22 + 0.3 * on)]]); g.beginPath(); g.moveTo(ax, ay); g.lineTo(a, yb); g.lineTo(b, yb); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(ax, ay); g.lineTo(b, yb); g.stroke();
        g.fillStyle = 'rgba(255,255,255,.10)'; g.beginPath(); g.moveTo(ax, ay); g.lineTo(a, yb); g.lineTo(mix(a, b, 0.35), yb); g.closePath(); g.fill();
        const ly = yb + 15 + (n % 2) * 19; g.strokeStyle = tone(c, dk ? 0.3 : -0.1); g.lineWidth = 1.6; g.beginPath(); g.moveTo(pos[q.id], yb + 1); g.lineTo(pos[q.id], ly - 8); g.stroke(); T(q.short || q.label, clamp(pos[q.id], 36, w - 30), ly, { size: 11.5, color: tone(c, dk ? 0.45 : -0.42), max: 104 });
      });
      /* الأغذية الموضوعة */
      const cnt = {}; placed.forEach((id, n) => { const q = FOODS.find(z => z.id === id).group, k = cnt[q] || 0; cnt[q] = k + 1; const tx = mix(pos[q], ax, k * 0.24), ty = yb - 22 - k * 44, last = n === placed.length - 1, u = last ? smooth(fly) : 1, s = mix(1.5, q === 'oil' ? 0.6 : 0.82, u); food(g, id, mix(slot[0], tx, u), mix(slot[1], ty, u) - Math.sin(u * Math.PI) * 26, s); });
      /* الطبق الحالي */
      const f = FOODS[i]; g.save(); g.translate(slot[0], slot[1]); shadow(g, 10, 4, () => { g.fillStyle = rad(g, -8, -10, 4, 50, [[0, '#ffffff'], [0.75, '#e6eff2'], [1, '#b7c8cf']]); g.beginPath(); g.arc(0, 0, 45, 0, TAU); g.fill(); }); g.strokeStyle = 'rgba(120,150,160,.45)'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, 33, 0, TAU); g.stroke(); g.restore();
      if (f && (fly > 0.75 || !placed.length)) { g.globalAlpha = placed.length ? smooth((fly - 0.75) * 4) : 1; food(g, f.id, slot[0], slot[1] + Math.sin(t * 1.6) * 1.5, 1.42); g.globalAlpha = 1; pill(g, K, f.name, slot[0], slot[1] + 58, dk ? 'rgba(4,22,32,.88)' : 'rgba(255,255,255,.94)', C.ink, { size: 13 }); } else if (!f) { T('✓', slot[0], slot[1], { size: 34, color: '#0f9d62' }); }
    } });
    const wrap = box.appendChild(K.h('div', { role: 'group', 'aria-label': 'المجموعات' })), lab = wrap.appendChild(K.h('span', { class: 'lab22-label', text: '' })), r = K.row(wrap);
    const bs = GROUPS.map(q => { const b = wide(K.button(r, q.label, () => put(q.id)), '30%'); b.style.borderInlineStart = '5px solid ' + GC[q.id]; b.style.paddingInline = '6px'; return b; });
    const again = K.button(box, 'وزع الأغذية من جديد', () => { i = 0; placed.length = 0; fly = 1; hot = null; ask(); say('ابدأ بالغذاء في الطبق: ما المغذي الذي يكثر فيه؟', ''); cv.redraw(); }), say = K.feedback(box);
    function ask() { const f = FOODS[i]; lab.textContent = f ? 'إلى أي مجموعة ينتمي ' + f.name + '؟' : 'اكتمل الهرم'; bs.forEach(b => { b.disabled = !f; }); again.style.display = f ? 'none' : ''; cv.setAlt('هرم غذائي من ستة أجزاء ملونة، أعرضها الحبوب ثم الخضراوات. ' + (f ? 'الغذاء في الطبق: ' + f.name + '.' : 'وزعت كل الأغذية.')); }
    function put(id) { const f = FOODS[i], q = sortFood(f.id, id); hot = null; if (!q.ok) { say(q.text, 'bad'); return cv.redraw(); } placed.push(f.id); hot = f.group; fly = 0; i++; say(q.text, 'ok'); if (i === FOODS.length) { got[0] = true; show(got); } ask(); cv.redraw(); }
    question(K, box, 'انظر إلى عرض أجزاء الهرم: أي المواد يحتاج إليها الإنسان أكثر؟', [{ label: 'اللحوم والزيوت', text: 'قارن الجزأين البنفسجي والأصفر بالبرتقالي والأخضر.' }, { label: 'كل المجموعات بالتساوي', text: 'لو تساوت الحاجة لتساوى عرض الأجزاء.' }, { label: 'الحبوب والخضراوات', ok: true, text: 'صحيح: جزءا الحبوب والخضراوات أكبر من جزأي اللحوم والزيوت (ص 104).' }], () => { got[1] = true; show(got); });
    K.conclusion(box, 'يحتاج الإنسان إلى الحبوب والخضراوات أكثر مما يحتاج إليه من اللحوم والدهون (الزيوت)، ويوضح الهرم الغذائي الشخصي ذلك بعرض أجزائه.', 104); K.sketch(box);
    touch(box); ask(); say('ابدأ بالغذاء في الطبق: ما المغذي الذي يكثر فيه؟', ''); cv.redraw();
  }

  /* ===================== 4-3 التغذية الراجعة السلبية ===================== */
  const FP = {
    dark: { art: '#c43a50', wall: '#b8505c', plasma: ['#4a331c', '#33200f'], rbc: '#d33a4b', liver: '#a3463c', panc: '#f0c878', thy: '#d9606e', bone: '#efe2c4', kid: '#b4504f', gut: '#e88f7c', brain: '#eaa79a', glucose: '#48e29a', ca: '#ffe27a', water: '#4cc3ff', insulin: '#4cb8ff', glucagon: '#ff9a4d', pth: '#ff9a4d', ct: '#b794ff', adh: '#2dd4bf', para: '#ffd45c' },
    light: { art: '#c23a50', wall: '#d9808a', plasma: ['#fff6df', '#fbe7bd'], rbc: '#cf3345', liver: '#a04a40', panc: '#e6b655', thy: '#cc5566', bone: '#e9d9b2', kid: '#b0504f', gut: '#dd8068', brain: '#dd9284', glucose: '#0f9d62', ca: '#d19a10', water: '#118ddd', insulin: '#1583cf', glucagon: '#e06a1c', pth: '#e06a1c', ct: '#7c4ddb', adh: '#0f9488', para: '#c98a00' }
  };
  /* نصوص كل حلقة من الكتاب */
  const SCENES = {
    sugar: {
      page: 112, stuff: 'الجلوكوز', col: 'glucose', goal: 'العب دور البنكرياس: غير مستوى الجلوكوز في الدم، ثم أفرز الهرمون الذي يعيده.',
      events: [{ label: 'ارفع الجلوكوز', dir: 1, say: 'ارتفع مستوى الجلوكوز في الدم. أي هرمون يفرزه البنكرياس؟' }, { label: 'اخفض الجلوكوز', dir: -1, say: 'انخفض مستوى الجلوكوز في الدم. أي هرمون يعيده؟' }],
      horm: { down: { label: 'أفرز الأنسولين', col: 'insulin', name: 'الأنسولين' }, up: { label: 'أفرز الجلوكاجون', col: 'glucagon', name: 'الجلوكاجون' } },
      set: { down: 'سرع الأنسولين تحويل الجلوكوز إلى جلايكوجين يخزن في الكبد، فقل جلوكوز الدم وتوقف إفراز الأنسولين.', up: 'ارتبط الجلوكاجون بخلايا الكبد فحولت الجلايكوجين إلى جلوكوز، فازداد جلوكوز الدم وتوقف إفراز الجلوكاجون.' },
      worse: { down: 'الأنسولين يخزن الجلوكوز في الكبد، فانخفض مستواه في الدم أكثر. من يطلق المخزون؟', up: 'الجلوكاجون أطلق جلوكوزا جديدا من الكبد، فارتفع المستوى أكثر. من يخزن الزائد؟' },
      end: 'عندما يرتفع مستوى الجلوكوز في الدم يفرز البنكرياس الأنسولين، وعندما ينخفض يفرز الجلوكاجون، ويعملان معا للحفاظ على اتزان الجسم.'
    },
    calcium: {
      page: 111, stuff: 'الكالسيوم', col: 'ca', goal: 'العب دور الغدة الدرقية وجاراتها: أعد مستوى الكالسيوم في الدم، وتابع ما تفعله العظام والكليتان.',
      events: [{ label: 'ارفع الكالسيوم', dir: 1, say: 'مستوى عال من الكالسيوم في الدم. أي غدة تستجيب؟ وبأي هرمون؟' }, { label: 'اخفض الكالسيوم', dir: -1, say: 'مستوى منخفض من الكالسيوم في الدم. أي هرمون يطلقه من العظام؟' }],
      horm: { down: { label: 'أفرز الكالسيتونين CT', col: 'ct', name: 'CT' }, up: { label: 'أفرز الجاردرقي PTH', col: 'pth', name: 'PTH' } },
      set: { down: 'زاد الكالسيتونين امتصاص العظام للكالسيوم، وأفرزت الكليتان المزيد منه مع البول، فانخفض مستواه في الدم.', up: 'أطلقت العظام الكالسيوم، وأعادت الكليتان امتصاصه، وزاد امتصاص الأمعاء له من الغذاء، فارتفع مستواه في الدم.' },
      worse: { down: 'الكالسيتونين ينقل الكالسيوم من الدم إلى العظام، فانخفض أكثر. ما الهرمون المضاد له؟', up: 'الهرمون الجاردرقي يطلق الكالسيوم من العظام، فارتفع أكثر. ما الهرمون المضاد له؟' },
      end: 'للغدة الدرقية وجارات الدرقية تأثيرات متضادة في مستوى الكالسيوم في الدم، وبعملهما معا يحافظان على اتزان الجسم الداخلي.'
    },
    water: {
      page: '115–116', stuff: 'الماء', col: 'water', goal: 'العب دور منطقة تحت المهاد: استشعر مستوى الماء في الدم، وتحكم في الهرمون المانع لإدرار البول ADH.',
      events: [{ label: 'عرق غزير في يوم حار', dir: -1, say: 'فقد الجسم ماء كثيرا مع العرق، فانخفض مستوى الماء في الدم. ماذا تفعل بإفراز ADH؟' }, { label: 'ماء كثير في الدم', dir: 1, say: 'في الدم كمية كبيرة من الماء. ماذا تفعل بإفراز ADH؟' }, { label: 'نزف 15-20% من الدم', dir: -1, say: 'فقدان هذه النسبة من الدم في أثناء النزف يغير إفراز ADH. في أي اتجاه؟' }, { label: 'غثيان وقيء', dir: -1, say: 'الغثيان والقيء يسببان الجفاف. ماذا تفعل بإفراز ADH؟' }],
      horm: { up: { label: 'زد إفراز ADH', col: 'adh', name: 'ADH' }, down: { label: 'قلل إفراز ADH', col: 'adh', name: 'ADH' } },
      set: { up: 'اتحد ADH مع مستقبلات خلايا الكلية، فزادت إعادة امتصاص الماء، وقلت كمية الماء في البول، وارتفع مستواه في الدم.', down: 'قل تركيز ADH، فقلت إعادة امتصاص الماء، وخرج الزائد مع البول، وانخفض مستواه في الدم.' },
      worse: { up: 'زاد ADH إعادة امتصاص الماء، فارتفع مستواه في الدم أكثر. كيف يخرج الزائد مع البول؟', down: 'مع قلة ADH خرج ماء أكثر في البول، فانخفض مستواه أكثر. كيف تحتفظ الكلية بالماء؟' },
      end: 'يحافظ الهرمون المانع لإدرار البول على اتزان الجسم عن طريق تنظيم اتزان الماء: زيادته تزيد إعادة امتصاص الماء في الكلية وتقلل الماء في البول.'
    }
  };
  /* موضع النص بحد خارجي يبقيه واضحا فوق الرسم */
  function tag(g, K, C, s, x, y, o) { o = o || {}; g.font = '800 ' + (o.size || 11.5) + 'px ' + K.FONT; g.lineJoin = 'round'; g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.strokeStyle = tone(C.bg1, 0, 0.8); g.lineWidth = 3.2; g.strokeText(s, x, y); K.text(g, s, x, y, Object.assign({ size: 11.5, weight: 800, color: C.ink }, o)); }

  function pancreas(g, x, y, P) {
    tube(g, spline([[x + 74, y - 26], [x + 84, y + 4], [x + 78, y + 36], [x + 60, y + 44]], 2), 17, [[1.12, tone(P.gut, -0.5)], [1, tone(P.gut, -0.1)], [0.6, tone(P.gut, 0.25)], [0.2, 'rgba(255,255,255,.45)', 0.2]]);
    const r = rand(8), blobs = []; for (let i = 0; i < 46; i++) { const u = i / 45, cx = x + 62 - u * 132, cy = y + 12 - Math.sin(u * 2.5) * 15, w = mix(17, 7, Math.pow(u, 0.8)); blobs.push([cx + (r() - 0.5) * 7, cy + (r() - 0.5) * w * 1.3, w * (0.42 + r() * 0.2)]); }
    shadow(g, 8, 4, () => { g.fillStyle = tone(P.panc, -0.45); blobs.forEach(b => { g.beginPath(); g.arc(b[0], b[1], b[2] + 1.6, 0, TAU); g.fill(); }); });
    blobs.sort((a, b) => a[1] - b[1]).forEach(b => { g.fillStyle = rad(g, b[0] - b[2] * 0.3, b[1] - b[2] * 0.4, b[2] * 0.1, b[2] * 1.05, [[0, tone(P.panc, 0.55)], [0.6, P.panc], [1, tone(P.panc, -0.28)]]); g.beginPath(); g.arc(b[0], b[1], b[2], 0, TAU); g.fill(); });
    tube(g, spline([[x - 58, y + 6], [x - 20, y - 2], [x + 24, y + 6], [x + 74, y + 16]], 2), 3, [[1.2, tone(P.panc, -0.5)], [0.7, tone(P.panc, 0.6)]]);
  }
  function thyroid(g, x, y, P) {
    tube(g, [[x, y - 46], [x, y + 52]], 30, [[1.06, '#5f8597'], [0.94, '#a9c8d6'], [0.4, '#dcebf1', 0.12]]); g.strokeStyle = 'rgba(70,110,130,.65)'; g.lineWidth = 2.4; for (let k = -40; k < 52; k += 9) { g.beginPath(); g.moveTo(x - 14, y + k); g.quadraticCurveTo(x, y + k + 5, x + 14, y + k); g.stroke(); }
    [-1, 1].forEach(s => shadow(g, 8, 4, () => { shape(g, [[x, y + 8], [x + s * 10, y + 2, x + s * 14, y - 10, x + s * 20, y - 30], [x + s * 26, y - 44, x + s * 44, y - 34, x + s * 45, y - 6], [x + s * 46, y + 22, x + s * 36, y + 40, x + s * 24, y + 36], [x + s * 14, y + 33, x + s * 12, y + 24, x, y + 24]]); g.fillStyle = rad(g, x + s * 28, y - 14, 3, 44, [[0, tone(P.thy, 0.42)], [0.5, P.thy], [1, tone(P.thy, -0.42)]]); g.fill(); }));
    const r = rand(3); for (let i = 0; i < 40; i++) { const s = i % 2 ? 1 : -1; g.fillStyle = 'rgba(255,230,225,.2)'; g.beginPath(); g.arc(x + s * (20 + r() * 20), y - 24 + r() * 52, 1.5 + r() * 2, 0, TAU); g.fill(); }
    [[-34, -18], [34, -18], [-30, 20], [30, 20]].forEach(q => { g.fillStyle = tone(P.para, 0, 0.35); g.beginPath(); g.arc(x + q[0], y + q[1], 8, 0, TAU); g.fill(); g.save(); g.translate(x + q[0], y + q[1]); g.scale(1, 1.25); sphere(g, 0, 0, 4.6, P.para); g.restore(); });
  }
  /* مقطع في قاعدة الدماغ: تحت المهاد وساق النخامية وجزآها، والمحاور التي تنقل ADH */
  function brainBase(g, x, y, P, C) {
    shadow(g, 9, 4, () => { shape(g, [[x - 86, y - 60], [x - 92, y - 22, x - 74, y - 4, x - 50, y - 8], [x - 30, y - 10, x - 18, y - 2, x - 10, y + 8], [x - 4, y + 14, x + 8, y + 14, x + 14, y + 6], [x + 24, y - 8, x + 40, y - 4, x + 54, y - 8], [x + 78, y - 12, x + 88, y - 30, x + 86, y - 60]]); g.fillStyle = lin(g, 0, y - 62, 0, y + 14, [[0, tone(P.brain, -0.35)], [0.6, P.brain], [1, tone(P.brain, 0.25)]]); g.fill(); });
    g.strokeStyle = tone(P.brain, -0.42, 0.55); g.lineWidth = 2; g.lineCap = 'round'; [[-78, -44, -56, -26, -66, -14], [-52, -50, -40, -30, -48, -16], [74, -44, 56, -28, 66, -16], [50, -50, 42, -34, 48, -16]].forEach(q => { g.beginPath(); g.moveTo(x + q[0], y + q[1]); g.quadraticCurveTo(x + q[2], y + q[3], x + q[4], y + q[5]); g.stroke(); });
    g.fillStyle = rad(g, x, y - 20, 2, 32, [[0, tone(P.adh, 0.3, 0.75)], [0.6, tone(P.adh, 0, 0.35)], [1, tone(P.adh, 0, 0)]]); g.beginPath(); g.ellipse(x, y - 20, 32, 26, 0, 0, TAU); g.fill();
    shadow(g, 7, 3, () => { g.fillStyle = rad(g, x - 15, y + 36, 2, 26, [[0, tone('#e88b9c', 0.4)], [0.6, '#d9708a'], [1, '#8f3350']]); g.beginPath(); g.ellipse(x - 13, y + 40, 18, 15, 0.15, 0, TAU); g.fill(); g.fillStyle = rad(g, x + 13, y + 36, 2, 22, [[0, tone(P.adh, 0.55)], [0.6, blend('#e0a59a', P.adh, 0.45)], [1, tone(blend('#c07a72', P.adh, 0.3), -0.35)]]); g.beginPath(); g.ellipse(x + 13, y + 41, 14, 14, 0, 0, TAU); g.fill(); });
    g.strokeStyle = tone(P.brain, -0.05); g.lineWidth = 9; g.beginPath(); g.moveTo(x + 3, y + 8); g.quadraticCurveTo(x + 3, y + 20, x + 9, y + 30); g.stroke();
    [[-10, -28], [2, -34], [13, -26], [4, -18]].forEach((q, i) => { g.strokeStyle = tone(P.adh, 0.35); g.lineWidth = 1.4; g.beginPath(); g.moveTo(x + q[0], y + q[1]); g.bezierCurveTo(x + q[0], y - 4, x + 3, y + 4, x + 4 + i, y + 16); g.quadraticCurveTo(x + 6 + i, y + 30, x + 7 + i * 4, y + 42); g.stroke(); sphere(g, x + q[0], y + q[1], 4.2, P.adh); g.fillStyle = tone(P.adh, -0.6); g.beginPath(); g.arc(x + q[0], y + q[1], 1.4, 0, TAU); g.fill(); });
  }
  const LIVER = (x, y) => [[x - 84, y + 4], [x - 88, y - 26, x - 58, y - 36, x - 20, y - 33], [x + 16, y - 30, x + 58, y - 34, x + 82, y - 20], [x + 74, y, x + 44, y + 8, x + 20, y + 20], [x - 10, y + 40, x - 46, y + 50, x - 70, y + 40], [x - 84, y + 32, x - 82, y + 18, x - 84, y + 4]];
  function kidney(g, x, y, s, P) {
    g.save(); g.translate(x, y); g.scale(s, s); const S = [[4, -34], [30, -40, 40, -10, 36, 12], [32, 40, 6, 44, 0, 28], [-4, 18, 8, 10, 6, 0], [4, -10, -8, -16, 4, -34]]; shadow(g, 7, 3, () => { shape(g, S); g.fillStyle = rad(g, 22, -12, 3, 46, [[0, tone(P.kid, 0.4)], [0.5, P.kid], [1, tone(P.kid, -0.45)]]); g.fill(); });
    g.save(); g.translate(5, 1); g.scale(0.76, 0.76); shape(g, S); g.fillStyle = tone(P.kid, 0.5); g.fill(); g.restore(); [[24, -20, -0.6], [29, -2, 0], [24, 16, 0.5]].forEach(q => { g.save(); g.translate(q[0], q[1]); g.rotate(q[2]); g.fillStyle = tone(P.kid, -0.12); g.beginPath(); g.moveTo(-9, 0); g.lineTo(4, -6.5); g.quadraticCurveTo(7, 0, 4, 6.5); g.closePath(); g.fill(); g.restore(); });
    tube(g, spline([[14, 0], [4, 4], [-4, 16], [-6, 42]], 2), 5, [[1.2, '#9a7a35'], [0.8, '#efd58a']]); g.restore();
  }
  function bone(g, x, y, P) {
    const B = [[x - 60, y - 17], [x - 30, y - 12, x - 10, y - 13, x + 8, y - 20], [x + 26, y - 34, x + 48, y - 30, x + 48, y - 8], [x + 46, y - 2, x + 46, y + 2, x + 48, y + 8], [x + 48, y + 30, x + 26, y + 34, x + 8, y + 20], [x - 10, y + 13, x - 30, y + 12, x - 60, y + 17], [x - 60, y + 6, x - 60, y - 6, x - 60, y - 17]];
    shadow(g, 7, 4, () => { shape(g, B); g.fillStyle = lin(g, 0, y - 30, 0, y + 30, [[0, tone(P.bone, 0.5)], [0.45, P.bone], [1, tone(P.bone, -0.42)]]); g.fill(); });
    g.save(); g.translate(x, y); g.scale(0.84, 0.72); g.translate(-x, -y); shape(g, B); g.fillStyle = tone('#a8544a', -0.15); g.fill(); g.clip(); const r = rand(5); g.strokeStyle = tone(P.bone, 0.1); g.lineCap = 'round'; for (let i = 0; i < 74; i++) { const a = r() * 6.28, u = r(), px = x - 58 + u * 106, py = y + (r() - 0.5) * 52, l = 5 + r() * 6; g.lineWidth = 1.3 + r() * 1.4; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + Math.cos(a + 0.5) * l, py + Math.sin(a + 0.5) * l, px + Math.cos(a) * l * 1.5, py + Math.sin(a) * l * 1.5); g.stroke(); } g.restore();
  }
  function balanceTab(box, K, kind) {
    const S = SCENES[kind], L = LOOPS[kind], sp = spriteBox(); K.onCleanup(sp.clear); let s = body(), who = 'healthy', auto = false, wait = 0, dir = 1; const got = [false, false, false].concat(kind === 'sugar' ? [false] : []), tried = {}, autoSeen = {}, log = []; let lt = 0;
    const key = h => h === L.up ? 'up' : 'down', HC = (h, P) => P[S.horm[key(h)].col];
    intro(K, box, S.goal);
    const show = quests(K, box, ['اخفض المرتفع', 'ارفع المنخفض', 'راقب التنظيم التلقائي'].concat(kind === 'sugar' ? ['جرب نوعي السكري'] : []));
    if (kind === 'sugar') { const c = K.choice(box, { label: 'حالة الجسم', options: [{ value: 'healthy', label: 'سليم' }, { value: 'type1', label: 'سكري 1' }, { value: 'type2', label: 'سكري 2' }], value: who, onChange: v => { who = v; setAuto(false); s = Object.assign({}, s, { act: null, ev: null }); say(v === 'healthy' ? 'جسم سليم: يفرز البنكرياس الأنسولين وتستجيب له الخلايا.' : v === 'type1' ? 'النوع الأول: لا يفرز الجسم الأنسولين. ارفع الجلوكوز وجرب.' : 'النوع الثاني: خلايا الجسم غير حساسة للأنسولين. ارفع الجلوكوز وجرب.', ''); sync(); cv.redraw(); } }); c.buttons.forEach(b => wide(b)); }
    const VY = 134, VH = 58, H = 408, R = rand(21), dots = Array.from({ length: 44 }, () => [R(), R(), R()]), cells = Array.from({ length: 9 }, (_, i) => [(i + R() * 0.5) / 9, R(), R()]);
    const cv = K.canvas(box, { height: H, alt: '', draw: (g, w, h, t, dt, C) => {
      const P = FP[C.theme], dk = C.theme === 'dark', T = (q, x, y, o) => tag(g, K, C, q, x, y, o), cx = w / 2, sub = P[S.col];
      if (dt) advance(dt); const x = s.x, z = zone(x), gate = s.act || (s.h > 0.02 ? s.last : null), hcol = gate ? HC(gate, P) : C.muted;
      const blocked = gate && !secreted(gate, who), deaf = gate && !responds(gate, who), lessAdh = kind === 'water' && gate === 'lessAdh';
      const item = (px, py, r) => kind === 'sugar' ? hex(g, px, py, r * 1.12, sub, 0.3) : kind === 'water' ? drop(g, px, py, r, sub) : sphere(g, px, py, r, sub);

      /* ---- الغدة ---- */
      const gx = kind === 'calcium' ? cx - 18 : cx, gy = 60, im = sp.get(kind + C.theme, 210, 130, q => { if (kind === 'sugar') pancreas(q, 100, 62, P); else if (kind === 'calcium') thyroid(q, 100, 62, P); else brainBase(q, 100, 64, P, C); }); g.drawImage(im, gx - 100, gy - 62, 210, 130);
      const src = kind === 'sugar' ? [gx - 14, gy + 14] : kind === 'water' ? [gx + 14, gy + 48] : gate === 'pth' ? [gx + 30, gy + 22] : [gx + 36, gy + 4];
      if (s.act && !blocked) { g.fillStyle = rad(g, src[0], src[1], 2, 34, [[0, tone(hcol, 0.4, 0.75)], [1, tone(hcol, 0, 0)]]); g.fillRect(src[0] - 34, src[1] - 34, 68, 68); }
      if (kind === 'sugar') T('البنكرياس', gx - 62, gy - 30, { size: 13 }); if (kind === 'calcium') { T('الغدة الدرقية', w - 8, gy - 34, { align: 'right', size: 12.5 }); leader(g, w - 72, gy - 26, gx + 43, gy - 4, C.ink); T('جارات الدرقية', 8, gy + 34, { align: 'left', size: 12, color: P.para }); leader(g, 66, gy + 26, gx - 36, gy + 20, P.para); }
      if (kind === 'water') { T('تحت المهاد', gx, gy - 46, { size: 13 }); T('الغدة النخامية', gx - 38, gy + 44, { align: 'right', size: 12 }); }

      /* ---- مجرى الدم ---- */
      g.fillStyle = lin(g, 0, VY - 9, 0, VY + VH + 9, [[0, tone(P.wall, 0.2)], [0.07, P.wall], [0.5, tone(P.wall, -0.5)], [0.93, P.wall], [1, tone(P.wall, -0.4)]]); g.fillRect(0, VY - 9, w, VH + 18);
      for (let i = 0; i * 34 < w + 34; i++) [VY - 4.5, VY + VH + 4.5].forEach((y, k) => { g.fillStyle = tone(P.wall, 0.35, 0.55); g.beginPath(); g.ellipse(i * 34 + k * 17, y, 14, 3, 0, 0, TAU); g.fill(); g.fillStyle = tone(P.wall, -0.5, 0.7); g.beginPath(); g.ellipse(i * 34 + k * 17, y, 3.4, 1.5, 0, 0, TAU); g.fill(); });
      g.save(); g.beginPath(); g.rect(0, VY, w, VH); g.clip(); g.fillStyle = lin(g, 0, VY, 0, VY + VH, [[0, tone(P.plasma[1], -0.25)], [0.25, P.plasma[0]], [0.75, P.plasma[0]], [1, tone(P.plasma[1], -0.25)]]); g.fillRect(0, VY, w, VH);
      const slide = (u, v) => w + 14 - ((u * (w + 28) + t * v) % (w + 28)); cells.forEach(c => { const y = VY + 14 + c[1] * (VH - 28), px = slide(c[0], 17 + 6 * (1 - Math.abs(c[1] - 0.5))); g.save(); g.translate(px, y); g.rotate(c[2] * 6); g.scale(1, 0.7 + c[2] * 0.3); g.globalAlpha = 0.85; disc(g, 0, 0, 10, P.rbc); g.restore(); });
      const n = x * dots.length; dots.forEach((d, i) => { const a = clamp(n - i, 0, 1); if (!a) return; g.globalAlpha = a; item(slide(d[0], 14 + d[2] * 12), VY + 6 + d[1] * (VH - 12), 3.7); g.globalAlpha = 1; });
      g.restore();

      /* ---- الأعضاء المستهدفة ---- */
      const oy = 262, tg = kind === 'sugar' ? [[cx, oy - 8]] : kind === 'calcium' ? [[w * 0.80, oy - 12], [w * 0.5, oy - 12], [w * 0.17, oy - 12]] : [[w * 0.28, oy - 10]], act = Math.min(1, Math.abs(s.flow) / 0.1), sg = Math.sign(s.flow);
      if (kind === 'sugar') {
        const im2 = sp.get('liv' + C.theme, 200, 110, q => { shadow(q, 9, 4, () => { shape(q, LIVER(98, 50)); q.fillStyle = rad(q, 70, 34, 4, 100, [[0, tone(P.liver, 0.42)], [0.5, P.liver], [1, tone(P.liver, -0.45)]]); q.fill(); }); q.strokeStyle = tone(P.liver, -0.45, 0.6); q.lineWidth = 1.5; q.beginPath(); q.moveTo(120, 18); q.quadraticCurveTo(110, 40, 118, 68); q.stroke(); }); g.drawImage(im2, cx - 98, oy - 50, 200, 110);
        /* الجلايكوجين: أغصان من وحدات الجلوكوز، تكبر حين يقل جلوكوز الدم */
        const m = (1.05 - x) * 34; let k = 0; [[-52, 8, 14], [-14, 0, 12], [24, -10, 9]].forEach((q, b) => { for (let j = 0; j < q[2]; j++, k++) { const a = clamp(m - (j * 3 + b), 0, 1); if (!a) continue; const r = j ? 5 + Math.floor((j + 2) / 3) * 6.2 : 0, an = j * 2.09 + b + Math.floor(j / 3) * 0.5, px = cx + q[0] + Math.cos(an) * r * 1.15, py = oy + q[1] + Math.sin(an) * r * 0.8; g.globalAlpha = a; if (j) { const j0 = j > 3 ? j - 3 : 0, r0 = j0 ? 5 + Math.floor((j0 + 2) / 3) * 6.2 : 0, a0 = j0 * 2.09 + b + Math.floor(j0 / 3) * 0.5; g.strokeStyle = tone(sub, 0.3, 0.9); g.lineWidth = 2; g.beginPath(); g.moveTo(px, py); g.lineTo(cx + q[0] + Math.cos(a0) * r0 * 1.15, oy + q[1] + Math.sin(a0) * r0 * 0.8); g.stroke(); } hex(g, px, py, 4.1, sub, 0.3); g.globalAlpha = 1; } });
        T('الكبد', cx + 74, oy + 24, { size: 13 }); T('جلايكوجين مخزن', cx - 40, oy + 51, { size: 11.5, color: sub });
      } else if (kind === 'calcium') {
        const im2 = sp.get('org' + C.theme + w, w, 110, q => { bone(q, w * 0.82, 52, P); kidney(q, w * 0.5 - 12, 50, 0.92, P); const lx = w * 0.17; tube(q, spline([[lx - 34, 26], [lx + 22, 28], [lx + 26, 44], [lx - 20, 47], [lx - 24, 63], [lx + 30, 66]], 2), 13, [[1.16, tone(P.gut, -0.5)], [1, tone(P.gut, -0.1)], [0.6, tone(P.gut, 0.2)], [0.2, 'rgba(255,255,255,.45)', 0.2]]); }); g.drawImage(im2, 0, oy - 50, w, 110);
        for (let i = 0; i < 26; i++) { if (i > (1.05 - x) * 26) break; const u = (i * 0.618) % 1; sphere(g, w * 0.82 - 48 + u * 88, oy + 2 + (((i * 0.37) % 1) - 0.5) * (u > 0.6 ? 34 : 15), 2.3, sub); }
        T('العظام', w * 0.82, oy + 48, { size: 12.5 }); T('الكليتان', w * 0.5, oy + 48, { size: 12.5 }); T('الأمعاء', w * 0.17, oy + 48, { size: 12.5 });
        if (act > 0.15) { const o = { size: 11, max: w * 0.31, color: hcol }; T(sg < 0 ? 'تمتص الكالسيوم' : 'تطلق الكالسيوم', w * 0.82, oy + 63, o); T(sg < 0 ? 'إفراز مع البول' : 'إعادة امتصاص', w * 0.5, oy + 63, o); if (sg > 0) T('امتصاص من الغذاء', w * 0.17, oy + 63, o); }
        if (sg < 0 && act > 0.1) for (let i = 0; i < 4; i++) { const u = (t * 0.6 + i / 4) % 1; g.globalAlpha = act * Math.sin(u * Math.PI); sphere(g, w * 0.5 - 17, oy + 16 + u * 26, 2.5, sub); g.globalAlpha = 1; }
      } else {
        const im2 = sp.get('kid' + C.theme, 120, 110, q => kidney(q, 50, 50, 1.12, P)); g.drawImage(im2, w * 0.76 - 50, oy - 54, 120, 110); T('الكلية', w * 0.76 + 22, oy + 50, { size: 12.5 });
        /* مقطع مكبر في الأنبوب الجامع: مستقبلات ADH على خلاياه، والماء يعود إلى الدم أو يخرج مع البول */
        const x0 = w * 0.08, x1 = w * 0.56, ty = oy - 24, th = 44, adh = gate ? (lessAdh ? 0.5 - 0.42 * s.h : 0.5 + 0.5 * s.h) : 0.5; g.strokeStyle = tone(C.ink, 0, 0.35); g.lineWidth = 1; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(w * 0.76 + 14, oy - 8); g.lineTo(x1 + 5, ty - 4); g.moveTo(w * 0.76 + 14, oy); g.lineTo(x1 + 5, ty + th + 6); g.stroke(); g.setLineDash([]);
        g.fillStyle = lin(g, 0, ty, 0, ty + th, [[0, tone('#f1d27a', dk ? -0.62 : 0.72)], [1, tone('#f1d27a', dk ? -0.4 : 0.5)]]); g.fillRect(x0, ty, x1 - x0, th); const nc = Math.max(4, Math.round((x1 - x0) / 34)), cw = (x1 - x0) / nc;
        for (let i = 0; i < nc; i++) [-1, 1].forEach(sd => { const a = x0 + i * cw + 1, yy = sd < 0 ? ty - 15 : ty + th; shadow(g, 3, 1, () => { g.fillStyle = lin(g, 0, yy, 0, yy + 17, [[0, tone(P.gut, 0.4)], [1, tone(P.gut, -0.2)]]); g.beginPath(); const rr = 5; g.moveTo(a + rr, yy); g.arcTo(a + cw - 2, yy, a + cw - 2, yy + 17, rr); g.arcTo(a + cw - 2, yy + 17, a, yy + 17, rr); g.arcTo(a, yy + 17, a, yy, rr); g.arcTo(a, yy, a + cw, yy, rr); g.fill(); }); g.fillStyle = tone(P.gut, -0.55, 0.8); g.beginPath(); g.ellipse(a + cw / 2 - 1, yy + 9, 4.4, 3.4, 0, 0, TAU); g.fill(); if (sd < 0) { const on = i / nc < adh; g.strokeStyle = on ? P.adh : C.muted; g.lineWidth = 2.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(a + cw / 2 - 5, yy - 6); g.quadraticCurveTo(a + cw / 2 - 1, yy + 1, a + cw / 2 + 3, yy - 6); g.stroke(); if (on) sphere(g, a + cw / 2 - 1, yy - 6.5, 3, P.adh); } });
        for (let i = 0; i < 15; i++) { const u = (t * 0.17 + i * 0.137) % 1; g.globalAlpha = Math.min(1, u * 8, (1 - u) * 8); drop(g, x1 - 4 - u * (x1 - x0 - 8), ty + 9 + ((i * 0.618) % 1) * (th - 18), 3, sub); }
        for (let i = 0; i < 9; i++) { const u = (t * 0.42 + i / 9) % 1, on = clamp(adh * 9 - i, 0, 1), px = x0 + 14 + ((i * 0.618) % 1) * (x1 - x0 - 28); g.globalAlpha = on * Math.sin(u * Math.PI); drop(g, px, mix(ty + 14, VY + VH - 6, u), 3.3, sub); } g.globalAlpha = 1;
        const jet = 1 - adh; tube(g, [[x0 + 4, ty + th / 2], [x0 - 8, ty + th / 2], [x0 - 9, ty + th + 34]], 3 + 8 * jet, [[1, tone('#e7c04f', dk ? 0 : -0.1, 0.9)], [0.4, tone('#fff0b0', 0, 0.7)]]); T('إعادة امتصاص الماء: ' + (adh > 0.6 ? 'تزداد' : adh < 0.4 ? 'تقل' : 'متوسطة'), x1, ty + th + 32, { align: 'right', size: 11.5, color: P.adh, max: w * 0.45 }); T('الماء في البول: ' + (adh > 0.6 ? 'يقل' : adh < 0.4 ? 'يزداد' : 'متوسط'), x1, ty + th + 48, { align: 'right', size: 11.5, color: dk ? '#f1d27a' : '#8a6a10', max: w * 0.45 });
      }
      /* تبادل المادة بين الدم والعضو */
      if (kind !== 'water' && act > 0.04) tg.forEach((q, j) => { if (kind === 'calcium' && j === 2 && sg < 0) return; for (let i = 0; i < 6; i++) { let u = (t * 0.55 + i / 6 + j * 0.1) % 1; if (sg > 0) u = 1 - u; g.globalAlpha = act * Math.sin(u * Math.PI); item(q[0] + Math.sin(i * 2.1) * 13, mix(VY + VH - 4, q[1], u), 3.4); } g.globalAlpha = 1; arrow(g, q[0] + 30, VY + VH + 26, sg < 0 ? Math.PI / 2 : -Math.PI / 2, 8, sub, act); });
      /* الهرمون: من الغدة إلى الدم ثم إلى العضو المستهدف */
      if (gate && !blocked && s.h > 0.03) { const ends = kind === 'calcium' ? tg.slice(0, gate === 'pth' ? 3 : 2) : tg, many = lessAdh ? 2 : 9; ends.forEach((q, j) => { const way = spline([src, [src[0], VY + 12], [mix(src[0], q[0], 0.55), VY + VH * 0.55], [q[0] - 16, VY + VH - 4], [q[0] - 16, q[1] - 4]], 3); for (let i = 0; i < many; i++) { const u = (t * 0.22 + i / many + j * 0.05) % 1, p = at(way, u); g.globalAlpha = s.h * Math.min(1, u * 9, (1 - u) * 9); if (key(gate) === 'up' && kind !== 'water') { g.save(); g.translate(p[0], p[1]); g.beginPath(); g.moveTo(0, -5.6); g.lineTo(5, 4); g.lineTo(-5, 4); g.closePath(); g.lineJoin = 'round'; g.fillStyle = lin(g, -4, -5, 4, 5, [[0, tone(hcol, 0.5)], [1, tone(hcol, -0.25)]]); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 0.9; g.stroke(); g.restore(); } else { sphere(g, p[0], p[1], 4.3, hcol); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 0.9; g.beginPath(); g.arc(p[0], p[1], 4.3, 0, TAU); g.stroke(); } } }); g.globalAlpha = 1; pill(g, K, lessAdh ? 'ADH أقل' : S.horm[key(gate)].name, clamp(src[0] + (kind === 'calcium' ? 58 : 52), 40, w - 40), VY - 24, tone(hcol, dk ? 0 : -0.1), dk ? '#07151d' : '#ffffff', { size: 12 }); }
      if (deaf && who === 'type2' && s.h > 0.05) T('المستقبلات لا تستجيب', cx, VY + VH + 23, { size: 12, color: C.red }); if (blocked && s.act) T('لا يفرز الأنسولين', gx, gy + 44, { size: 12.5, color: C.red });
      pill(g, K, 'مجرى الدم', 6, VY + VH - 9, 'rgba(30,6,14,.6)', '#ffffff', { align: 'left', size: 10.5 });

      /* ---- المستوى مع الزمن ---- */
      const y0 = 334, hh = 66, Y = v => y0 + (1 - v) * hh; g.fillStyle = C.panel; g.fillRect(0, y0 - 5, w, hh + 13); g.fillStyle = tone(C.green, 0, dk ? 0.2 : 0.16); g.fillRect(0, Y(BAND[1]), w, Y(BAND[0]) - Y(BAND[1])); g.strokeStyle = tone(C.green, 0, 0.9); g.lineWidth = 1.2; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(0, Y(SET)); g.lineTo(w, Y(SET)); g.stroke(); g.setLineDash([]);
      const span = 14, X = q => w - 74 - (lt - q) / span * (w - 74), pts = log.filter(q => q[0] > lt - span - 0.5).map(q => [X(q[0]), Y(q[1])]); if (pts.length > 1) { path(g, pts); g.lineJoin = 'round'; g.strokeStyle = tone(C.bg1, 0, 0.9); g.lineWidth = 5; g.stroke(); g.strokeStyle = sub; g.lineWidth = 2.8; g.stroke(); }
      const e = [w - 74, Y(x)]; g.fillStyle = tone(sub, 0.2, 0.35); g.beginPath(); g.arc(e[0], e[1], 9, 0, TAU); g.fill(); sphere(g, e[0], e[1], 5, sub);
      pill(g, K, z === 'high' ? 'مرتفع' : z === 'low' ? 'منخفض' : 'متزن', w - 33, clamp(Y(x), y0 + 8, y0 + hh - 8), z === 'ok' ? C.green : z === 'high' ? C.red : C.amber, dk ? '#07151d' : '#ffffff', { size: 12 }); T('النقطة المرجعية', 6, Y(SET) - 1, { align: 'left', size: 10.5, color: C.green });
    } });
    function advance(dt) {
      s = bodyStep(s, kind, who, dt); lt += dt; log.push([lt, s.x]); while (log.length && log[0][0] < lt - 16) log.shift(); if (s.ev) event(s.ev);
      if (auto && s.goal === null && !s.act) { wait += dt; const nd = needed(kind, s.x); if (nd && wait > 0.7) { s = release(s, nd); sync(); } else if (!nd && wait > 1.8) { kick(dir = -dir); } } else wait = 0;
    }
    const kick = d => { const e = S.events.find(q => q.dir === d); s = disturb(s, d); say(e.say.split('. ')[0] + '.', ''); sync(); };
    function event(ev) {
      if (ev === 'moved') { sync(); if (!auto) refocus(hb[0]); return; }
      const k = key(s.last), up = k === 'up';
      if (ev === 'set') { if (auto) { autoSeen[k] = true; if (autoSeen.up && autoSeen.down) got[2] = true; } else got[up ? 1 : 0] = true; show(got); say(S.set[k] + ' (ص ' + S.page + ')', 'ok'); }
      if (ev === 'worse') say(S.worse[k], 'bad');
      if (ev === 'blocked') { tried[who] = true; if (tried.type1 && tried.type2) { got[3] = true; show(got); } say((who === 'type1' ? 'بقي الجلوكوز مرتفعا: ينتج النوع الأول من السكري عن عدم إفراز الجسم للأنسولين.' : 'أفرز الأنسولين وبقي الجلوكوز مرتفعا: ينتج النوع الثاني عن عدم حساسية خلايا الجسم للأنسولين.') + ' (ص 112)', 'bad'); }
      sync(); if (!auto) refocus(ev === 'set' ? eb[0] : hb[0]); cv.setAlt(say.last);
    }
    /* مع تقليل الحركة: ننتقل إلى النتيجة ونرسم المسار كاملا */
    function jump() { if (!K.reduced()) return; const r = runBody(s, kind, who); r.path.forEach((v, i) => { if (i % 3 === 0) { lt += 0.1; log.push([lt, v]); } }); s = r.s; if (s.ev) event(s.ev); }
    function setAuto(v) { auto = v; wait = 0; play.textContent = v ? 'أوقف التنظيم التلقائي' : 'شغل التنظيم التلقائي'; play.setAttribute('aria-pressed', String(v)); }
    const row1 = K.h('div', { role: 'group' }), l1 = 'b22-4-3-' + kind; row1.setAttribute('aria-labelledby', l1); row1.appendChild(K.h('span', { class: 'lab22-label', id: l1, text: '1. غير مستوى ' + S.stuff + ' في الدم' })); box.appendChild(row1); const r1 = K.row(row1);
    const eb = S.events.map(e => wide(K.button(r1, e.label, () => { setAuto(false); dir = e.dir; s = disturb(s, e.dir); say(e.say, ''); jump(); sync(); cv.redraw(); }), '140px'));
    const row2 = K.h('div', { role: 'group' }); row2.setAttribute('aria-labelledby', l1 + 'h'); row2.appendChild(K.h('span', { class: 'lab22-label', id: l1 + 'h', text: '2. أعده إلى النقطة المرجعية' })); box.appendChild(row2); const r2 = K.row(row2);
    const hb = (kind === 'water' ? ['up', 'down'] : ['down', 'up']).map(k => { const b = wide(K.button(r2, S.horm[k].label, () => { s = release(s, L[k]); say(kind === 'water' ? (k === 'up' ? 'تفرز المحاور العصبية في الغدة النخامية كمية أكبر من ADH، وينتقل مع الدم إلى الكلية.' : 'يمنع تحت المهاد إفراز ADH، فيقل تركيزه في الدم.') : secreted(L[k], who) ? 'ينتقل ' + (kind === 'sugar' ? S.horm[k].name : 'هرمون ' + S.horm[k].name) + ' في مجرى الدم إلى العضو المستهدف. راقب المستوى.' : 'لا يستجيب البنكرياس بإفراز الأنسولين.', ''); jump(); sync(); cv.redraw(); }), '140px'); b.style.borderInlineStart = '5px solid ' + FP.dark[S.horm[k].col]; return b; });
    const play = K.button(box, 'شغل التنظيم التلقائي', () => { if (K.reduced()) { [1, -1].forEach(d => { s = disturb(s, d); jump(); auto = true; s = release(s, needed(kind, s.x)); jump(); auto = false; }); cv.redraw(); return sync(); } setAuto(!auto); if (auto) { dir = -1; if (zone(s.x) === 'ok') kick(dir = 1); say('الجسم يستشعر التغير ويفرز الهرمون بنفسه. راقب متى يبدأ الإفراز ومتى يتوقف.', ''); } sync(); cv.redraw(); });
    const fb = K.feedback(box), say = (a, b) => { say.last = a; fb(a, b); };
    function sync() { const busy = s.goal !== null || !!s.act; eb.forEach(b => { b.disabled = busy; }); hb.forEach(b => { b.disabled = busy || auto || zone(s.x) === 'ok'; }); play.disabled = who !== 'healthy'; if (cv) cv.setAlt('رسم للغدة ومجرى الدم والعضو المستهدف. مستوى ' + S.stuff + (zone(s.x) === 'high' ? ' مرتفع' : zone(s.x) === 'low' ? ' منخفض' : ' متزن') + ' في الدم.'); }
    K.conclusion(box, S.end, S.page); K.sketch(box);
    say('المستوى متزن عند النقطة المرجعية. غيره من الخطوة 1، ثم أعده.', ''); touch(box); sync(); cv.redraw();
  }

  /* ===================== التسجيل ===================== */
  const L = window.BioLabs22;
  L.define('4-1', (el, K) => { const b = K.lab(el, { title: 'رحلة لقمة', goal: 'تتبع كيف يهضم كل عضو الطعام، واكتشف أثر الرقم الهيدروجيني في الإنزيمات.' }); K.tabs(b, [{ label: 'رحلة اللقمة', mount: x => journeyTab(x, K) }, { label: 'الإنزيمات وpH', mount: x => phTab(x, K) }]); });
  L.define('4-2', (el, K) => { const b = K.lab(el, { title: 'طاقة الغذاء ومجموعاته', goal: 'قارن طاقة المغذيات الثلاث بكتل متساوية، ثم وزع الأغذية على أجزاء الهرم الغذائي.' }); K.tabs(b, [{ label: 'طاقة الوجبة', mount: x => energyTab(x, K) }, { label: 'مجموعات الغذاء', mount: x => pyramidTab(x, K) }]); });
  L.define('4-3', (el, K) => { const b = K.lab(el, { title: 'التغذية الراجعة السلبية', goal: 'أعد مستوى المادة في الدم إلى النقطة المرجعية باختيار الهرمون المناسب.' }); K.tabs(b, [{ label: 'السكر', mount: x => balanceTab(x, K, 'sugar') }, { label: 'الكالسيوم', mount: x => balanceTab(x, K, 'calcium') }, { label: 'الماء', mount: x => balanceTab(x, K, 'water') }]); });
})();
