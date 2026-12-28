/* =====================================================================
 * biology-ksa — js/sims/bio22/ch7.js — تجارب الفصل 7 «التكاثر الخلوي»
 * 7-1: نسبة مساحة السطح إلى الحجم لخلية مكعبة (الشكل 7-1، ص 172–173، وسؤال 6 ص 176)، وسباق الوصول إلى المركز (ص 173–174)
 * 7-3: إشارات البروتين الحلقي مع CDK (الشكل 7-10، ص 183–184)، ونقاط الفحص (ص 184)،
 *      ومصير الخلية المتغيرة والسرطان (ص 184–186)، وموت الخلية المبرمج (ص 186)
 * المنطق دوال خالصة تصدر إلى Node (tests/bio22-labs/ch7.js)، والرسم أسفلها للمتصفح فقط.
 * ===================================================================== */
(function () {
  'use strict';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k;
  const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const seg = (p, a, b) => smooth((p - a) / (b - a));
  const hash = n => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  /* عزل اتجاه المقادير اللاتينية داخل السطر العربي */
  const ltr = s => '\u2066' + String(s).replace(/ /g, '\u00a0') + '\u2069';

  /* ---------- 7-1 أ) حاسبة النسبة ---------- */
  const SIDES = [1, 2, 4, 5], ASKED = 5;   /* 1 و2 و4 من الشكل 7-1، و5 من سؤال التقويم 6 */
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  const area = s => s * s * 6, volume = s => s * s * s;
  function ratio(s) { const a = area(s), v = volume(s), d = gcd(a, v); return a / d + ':' + v / d; }
  const share = s => 6 / s;                  /* ما يقابل 1 μm³ من الغشاء بوحدة μm² */
  const REACH = 1;                          /* عمق الوصول السهل: رسم توضيحي بلا قيمة معروضة */
  const coreSide = s => Math.max(0, s - 2 * REACH);
  const QUIZ = [
    { short: 'من 1 إلى 2', from: 1, to: 2, ask: 'يتضاعف ضلع الخلية من 1 إلى 2 μm. ماذا يحدث لنسبة مساحة السطح إلى الحجم؟', answer: 'down',
      options: [{ value: 'up', label: 'تزيد' }, { value: 'same', label: 'لا تتغير' }, { value: 'down', label: 'تقل' }],
      hint: { up: 'مساحة السطح تزيد فعلا، لكن الحجم يزيد أيضا. احسب الاثنين للضلع 2 ثم قارن.', same: 'المساحة تضرب ضلعين، والحجم يضرب ثلاثة أضلاع، فلا يكبران بالقدر نفسه.' },
      done: 'المساحة 24 والحجم 8، فالنسبة 3:1 بعد أن كانت 6:1 (ص 173).' },
    { short: 'من 2 إلى 4', from: 2, to: 4, ask: 'تستمر الخلية في النمو من 2 إلى 4 μm. أيهما يكبر أسرع؟', answer: 'vol',
      options: [{ value: 'area', label: 'مساحة السطح' }, { value: 'eq', label: 'يتساويان' }, { value: 'vol', label: 'الحجم' }],
      hint: { area: 'تصبح المساحة 96 بعد 24. احسب الحجم بعد 8، ثم قارن الزيادتين.', eq: 'جرب الحساب: المساحة 4 × 4 × 6، والحجم 4 × 4 × 4. قارن كلا منهما بقيمته السابقة.' },
      done: 'صار الحجم 64 بعد 8، والمساحة 96 بعد 24، فهبطت النسبة إلى 3:2 (ص 172–173).' },
    { short: 'سؤال الكتاب', from: 4, to: 5, ask: 'سؤال التقويم 6: مكعب طول ضلعه 5 μm. ما نسبة مساحة سطحه إلى حجمه؟', answer: '6:5',
      options: [{ value: '5:6', label: '5:6' }, { value: '3:2', label: '3:2' }, { value: '6:5', label: '6:5' }, { value: '6:1', label: '6:1' }],
      hint: { '5:6': 'الترتيب مهم: مساحة السطح أولا ثم الحجم.', '3:2': 'هذه نسبة الضلع 4. استمر النمو، فلا بد أن تقل عنها.', '6:1': 'هذه نسبة أصغر خلية. احسب 5 × 5 × 6 ثم 5 × 5 × 5 واختصر.' },
      done: 'المساحة 150 والحجم 125، فالنسبة 6:5. وهي أقل من خلية الضلع 4، فوصول المواد إلى داخلها أصعب (ص 173، 176).' }
  ];
  const mark = (i, v) => QUIZ[i].answer === v ? { ok: true, text: QUIZ[i].done } : { ok: false, text: QUIZ[i].hint[v] };

  /* ---------- 7-1 ب) سباق الوصول: الحجم الكلي نفسه في ثلاث صور ---------- */
  const BLOCKS = [{ side: 4, cells: 1, label: 'خلية واحدة' }, { side: 2, cells: 8, label: '8 خلايا' }, { side: 1, cells: 64, label: '64 خلية' }];
  const front = p => 2 * Math.sqrt(clamp(p, 0, 1));     /* عمق الوصول يتباطأ مع الزمن، وهو واحد للكتل كلها */
  const filled = (side, p) => clamp(front(p) / (side / 2), 0, 1);
  const arrive = side => Math.pow(side / 4, 2);           /* لحظة الوصول إلى المركز (كسر من زمن السباق) */
  const winner = () => BLOCKS.slice().sort((a, b) => arrive(a.side) - arrive(b.side))[0].side;
  const CARGO = [{ value: 'food', label: 'مغذيات تدخل' }, { value: 'signal', label: 'إشارات من النواة' }];
  const raceText = (kind, ok) => (ok ? 'توقع صحيح. ' : 'ليست كما توقعت. ') + (kind === 'food'
    ? 'السرعة واحدة، لكن الطريق إلى المركز أقصر في الخلايا الصغيرة. الخلية الكبيرة يصعب عليها أخذ المغذيات والتخلص من الفضلات (ص 173).'
    : 'في الخلية الكبيرة جدا قد لا تصل إشارات بناء البروتين إلى الرايبوسومات بسرعة كافية (ص 174).');

  /* ---------- 7-3 أ) إشارات الدورة ---------- */
  const PHASES = [{ id: 'G1', part: 0.35 }, { id: 'S', part: 0.25 }, { id: 'G2', part: 0.18 }, { id: 'M', part: 0.14 }, { id: 'C', part: 0.08 }];
  function around(ph) { let a = 0; ph = clamp(ph, 0, 5); for (let i = 0; i < 5; i++) { if (ph <= i + 1) return a + PHASES[i].part * (ph - i); a += PHASES[i].part; } return 1; }
  const KEYS = [{ value: 'cyc', label: 'بروتين حلقي وحده' }, { value: 'cdk', label: 'إنزيم CDK وحده' }, { value: 'pair', label: 'بروتين حلقي مع CDK' }];
  const SIGNALS = [{ value: 'dna', label: 'تضاعف DNA' }, { value: 'protein', label: 'بناء البروتين' }, { value: 'nuclear', label: 'الانقسام النووي' }, { value: 'end', label: 'إنهاء الدورة' }];
  const STEPS = [
    { short: 'بدء', need: 'pair', ask: 'الخلية ساكنة. ما الذي يرسل إشارة بدء الدورة؟', done: 'ارتبط البروتين الحلقي مع CDK، فنشأت إشارة بدء الدورة، ونمت الخلية في G1 (ص 183–184).',
      hint: { cyc: 'لم يحدث شيء. البروتين الحلقي كالمفتاح بلا محرك. مع أي إنزيم يرتبط؟', cdk: 'لم يحدث شيء. اسم الإنزيم يذكر ما يعتمد عليه: المعتمد على البروتين الحلقي.' } },
    { short: 'S', need: 'dna', ask: 'وصلت الخلية إلى المرحلة S. أي نشاط تبدؤه الإشارة الآن؟', done: 'مجموعة مختلفة من البروتين الحلقي وCDK بدأت النسخ، فصار في النواة نسختان من المادة الوراثية (ص 175، 184).',
      hint: { protein: 'بروتين الأنيبيبات يبنى بعد النسخ. ماذا تنسخ الخلية في S أولا؟', nuclear: 'لو انقسمت النواة الآن لما كفت المادة الوراثية لخليتين.', end: 'لم تنسخ الخلية مادتها الوراثية بعد، فلا يمكن أن تنتهي.' } },
    { short: 'G2', need: 'protein', ask: 'دخلت الخلية G2 لتستعد للانقسام. ماذا تنشط الإشارة؟', done: 'نشط بناء البروتين الذي ينتج الأنيبيبات الدقيقة اللازمة للانقسام (ص 176، 184).',
      hint: { dna: 'اكتمل النسخ في المرحلة السابقة. ما الذي تحتاج إليه الخيوط المغزلية؟', nuclear: 'الخيوط المغزلية تحتاج إلى أنيبيبات دقيقة، ولم تبن بعد.', end: 'بقي الانقسام كله. ما المادة التي تجهزها الخلية له؟' } },
    { short: 'M', need: 'nuclear', ask: 'اكتمل الاستعداد، والخلية عند بداية M. أي نشاط يبدأ؟', done: 'بدأت أنشطة الانقسام النووي، وانفصلت المادة الوراثية إلى طرفي الخلية (ص 176، 184).',
      hint: { dna: 'لدى الخلية نسختان جاهزتان. حان وقت فصلهما.', protein: 'الأنيبيبات جاهزة. فيم تستعملها الخلية الآن؟', end: 'المادة الوراثية ما زالت في نواة واحدة. ماذا يسبق النهاية؟' } },
    { short: 'نهاية', need: 'end', ask: 'انفصلت المادة الوراثية وبدأ السيتوبلازم ينقسم. ما الإشارة الأخيرة؟', done: 'أرسل البروتين الحلقي مع CDK إشارة إنهاء الدورة، ونتجت خليتان (ص 174، 184).',
      hint: { dna: 'لا نسخ هنا. كل خلية ناتجة أخذت مادتها الوراثية.', protein: 'أدت الأنيبيبات عملها. ماذا بعد انقسام السيتوبلازم؟', nuclear: 'النواة انقسمت بالفعل. ماذا بقي للدورة؟' } }
  ];
  const signal = (i, v) => STEPS[i].need === v ? { ok: true, end: i === STEPS.length - 1, text: STEPS[i].done } : { ok: false, text: STEPS[i].hint[v] };

  /* ---------- 7-3 ب) نقاط الفحص ---------- */
  const CHECKS = [
    { short: 'G1', at: 0.97, view: 'dna', bad: false, where: 'نهاية G1', look: 'افحص DNA قبل النسخ.', good: 'DNA سليم، فدخلت الخلية المرحلة S (ص 184).', stop: 'تتبع السلسلتين من طرف إلى طرف. هل ترى انقطاعا؟ لا داعي للإيقاف.' },
    { short: 'G1', at: 0.97, view: 'dna', bad: true, fix: true, where: 'نهاية G1', look: 'افحص DNA قبل النسخ.', good: 'أوقفت الدورة قبل S، فأصلحت أنظمة الإصلاح التلف قبل نسخه (ص 184–185).', pass: 'السلسلتان مقطوعتان في الوسط. لو مرت الخلية لنسخت التلف نفسه في S.' },
    { short: 'S', at: 1.55, view: 'copy', bad: true, fix: true, where: 'أثناء S', look: 'قارن النسختين الجديدتين.', good: 'أوقفت الدورة أثناء S حتى أصلح الخلل في النسخة (ص 184–185).', pass: 'في إحدى النسختين جزء ناقص. لو مرت لحملت إحدى الخليتين مادة وراثية متغيرة.' },
    { short: 'G2', at: 2.6, view: 'sister', bad: false, where: 'في G2', look: 'افحص المادة الوراثية بعد التضاعف.', good: 'اكتمل التضاعف، فتابعت الخلية إلى الانقسام (ص 184).', stop: 'لكل كروموسوم كروماتيدان متطابقان. هذا ما نتوقعه بعد التضاعف.' },
    { short: 'المغزل', at: 3.45, view: 'spindle', bad: true, where: 'تكوين الخيوط المغزلية', look: 'تتبع الخيوط بين القطبين والكروموسومات.', good: 'فشل بعض الخيوط المغزلية، فأوقفت الدورة قبل انقسام السيتوبلازم (ص 184).', pass: 'أحد الكروموسومات بلا خيوط تربطه بالقطبين، فلن ينفصل كبقية الكروموسومات.' },
    { short: 'المغزل', at: 3.45, view: 'spindle', bad: false, where: 'تكوين الخيوط المغزلية', look: 'تتبع الخيوط بين القطبين والكروموسومات.', good: 'كل كروموسوم مرتبط بالقطبين، فأكملت الخلية انقسامها (ص 179، 184).', stop: 'عد الكروموسومات المرتبطة بالخيوط من الجهتين. هل بقي واحد حر؟' }
  ];
  function judge(i, act) { const c = CHECKS[i], ok = (act === 'stop') === c.bad; return { ok: ok, text: ok ? c.good : c.bad ? c.pass : c.stop }; }

  /* ---------- 7-3 ج) مصير الخلية المتغيرة ---------- */
  const FATES = {
    fixed: { short: 'أصلحت', text: 'أصلحت أنظمة الإصلاح تلف DNA، فعادت الخلية إلى دورتها الطبيعية (ص 185).' },
    removed: { short: 'أزيلت', text: 'لم يصلح التلف، فانكمشت الخلية بالموت المبرمج، وعوضتها خلية سليمة. هكذا يحمي الموت المبرمج الجسم (ص 177، 186).' },
    changed: { short: 'تغيرت', text: 'بقيت الخلية وفيها تغير واحد. التحول إلى خلية سرطانية يتطلب أكثر من تغير، لذلك يزيد الخطر مع العمر (ص 186).' },
    cancer: { short: 'سرطان', text: 'لا إصلاح ولا موت مبرمج وتغيرات عدة: تنقسم الخلايا بلا تنظيم، وتقضي وقتا أقل في الطور البيني، وتزاحم الخلايا الطبيعية (ص 184–186).' }
  };
  const fate = o => o.repair ? 'fixed' : o.death ? 'removed' : o.many ? 'cancer' : 'changed';
  const TW = 9.4, TH = 6.4;   /* حدود النسيج بوحدة عرض خلية */
  function tissue() {
    const cells = []; let id = 0;
    for (let r = 0; r < 7; r++) for (let c = 0; c < 10; c++) { const x = c + (r % 2 ? 0.5 : 0) + 0.22, y = r * 0.9 + 0.5; if (x < TW) cells.push({ id: id++, x: x + (hash(id) - 0.5) * 0.12, y: y + (hash(id + 90) - 0.5) * 0.12, s: 1, kind: 'normal', age: 0 }); }
    let best = cells[0], bd = 1e9; cells.forEach(c => { const d = Math.hypot(c.x - TW / 2, c.y - TH / 2); if (d < bd) { bd = d; best = c; } }); best.kind = 'hit';
    return { cells: cells, seed: best.id, next: id, t: 0, wait: 1.2, healed: false };
  }
  const CAP = 38;
  function split(T, c, i) { const a = hash(T.next * 3 + i) * Math.PI, n = { id: T.next++, x: c.x + Math.cos(a) * 0.16, y: c.y + Math.sin(a) * 0.16, s: 0.55, kind: c.kind, age: 0 }; c.x -= Math.cos(a) * 0.16; c.y -= Math.sin(a) * 0.16; c.s = Math.min(c.s, 0.7); c.age = 0; T.cells.push(n); }
  function stepTissue(T, dt, kind) {
    T.t += dt; const A = T.cells, seed = A.find(c => c.id === T.seed);
    if (kind === 'fixed' && T.t > 1.8 && seed) seed.kind = 'normal';
    if (kind === 'changed' && T.t > 1 && seed) seed.kind = 'changed';
    if (kind === 'removed' && !T.healed && T.t > 1) { if (seed) seed.s -= dt * 0.42; if (!seed || seed.s <= 0.08) { const o = seed || { x: TW / 2, y: TH / 2 }; if (seed) A.splice(A.indexOf(seed), 1); let n = null, d = 9; A.forEach(c => { const q = Math.hypot(c.x - o.x, c.y - o.y); if (q < d) { d = q; n = c; } }); split(T, n, 1); T.healed = true; } }
    if (kind === 'cancer') {
      if (T.t > 1 && seed && seed.kind === 'hit') seed.kind = 'cancer';
      T.wait -= dt; const bad = A.filter(c => c.kind === 'cancer');
      if (T.wait <= 0 && bad.length && bad.length < CAP) { const ready = bad.filter(c => c.age > 0.55).sort((a, b) => b.age - a.age).slice(0, Math.max(1, Math.ceil(bad.length / 4))); ready.forEach((c, i) => split(T, c, i)); T.wait = 0.5; }
    }
    for (let i = 0; i < A.length; i++) { const c = A[i]; c.age += dt; c.push = 0; if (!(c.id === T.seed && kind === 'removed')) c.s = Math.min(c.dying ? c.s : 1, c.s + dt * 0.7); }
    for (let k = 0; k < 2; k++) for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) {
      const a = A[i], b = A[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.001, want = 0.5 * (a.s + b.s) * 1.0;
      if (d < want) { const q = (want - d) * 0.22 / d; a.x -= dx * q; a.y -= dy * q; b.x += dx * q; b.y += dy * q; a.push += want - d; b.push += want - d; }
    }
    for (let i = A.length - 1; i >= 0; i--) {
      const c = A[i]; c.x = clamp(c.x, 0.1, TW - 0.1); c.y = clamp(c.y, 0.1, TH - 0.1);
      if (kind === 'cancer' && c.kind === 'normal' && (c.push > 1.15 || c.dying)) { c.dying = true; c.s -= dt * 0.8; if (c.s < 0.15) A.splice(i, 1); }
    }
    return T;
  }
  const RUNTIME = 9;
  const count = (T, k) => T.cells.filter(c => c.kind === k).length;

  /* ---------- 7-3 د) موت الخلية المبرمج ---------- */
  const PLACES = [{ value: 'hand', label: 'نمو اليد' }, { value: 'leaf', label: 'أوراق الخريف' }];
  const RESULTS = [
    { key: 'hand+', short: 'أصابع منفصلة', text: 'انكمشت خلايا الفراغات وتقلصت في عملية منظمة، فانفصلت الأصابع (ص 186).' },
    { key: 'hand-', short: 'نسيج باق', text: 'لم تمت خلايا الفراغات، فبقي النسيج يملأ ما بين الأصابع. موتها في الوقت الملائم طبيعي (ص 186).' },
    { key: 'leaf+', short: 'أوراق تسقط', text: 'ماتت خلايا مبرمجة، فتساقطت الأوراق في فصل الخريف (ص 186).' },
    { key: 'leaf-', short: 'أوراق باقية', text: 'لم يحدث الموت المبرمج، فبقيت الأوراق على الغصن. تساقطها ينتج عن موت خلايا (ص 186).' }
  ];
  const resultOf = (place, on) => RESULTS.find(r => r.key === place + (on ? '+' : '-'));
  /* نسبة انكماش خلية: لكل خلية موعدها بين 0.1 و0.6 من الزمن */
  const shrink = (p, k, on) => on ? 1 - seg(p, 0.1 + 0.45 * k, 0.4 + 0.45 * k) : 1;

  const LOGIC = { SIDES, ASKED, area, volume, ratio, share, coreSide, QUIZ, mark, BLOCKS, front, filled, arrive, winner, CARGO, raceText, PHASES, around, KEYS, SIGNALS, STEPS, signal, CHECKS, judge, FATES, fate, TW, TH, CAP, RUNTIME, tissue, stepTissue, count, PLACES, RESULTS, resultOf, shrink };
  if (typeof module !== 'undefined' && module.exports) module.exports = LOGIC;
  if (typeof window === 'undefined' || !window.BioLabs22) return;

  /* ===================== أدوات الرسم ===================== */
  const TAU = Math.PI * 2, { sin, cos } = Math;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const tone = (h, k, a) => 'rgba(' + rgb(h).map(v => Math.round(clamp(k > 0 ? mix(v, 255, k) : v * (1 + k), 0, 255))).join(',') + ',' + (a === undefined ? 1 : a) + ')';
  const PAL = {
    dark: { cell: '#2fb58c', nucleus: '#8a6bea', core: '#8d4a66', food: '#ffc94d', waste: '#c58a5a', signal: '#ff8fc8', fluid: '#123c48', G1: '#2fb58c', S: '#3b93ea', G2: '#9a74ea', M: '#f0913c', C: '#e9607c', cdk: '#8fa6b5', dnaA: '#4aa8ff', dnaB: '#ffb347', chrA: '#ff7d6b', chrB: '#6fb7ff', fibre: '#ffe2a0', body: '#d58b78', bodyN: '#7a3f63', bad: '#8f5fe0', skin: '#dda68e', leaf: '#e58a2e', bark: '#7b5238' },
    light: { cell: '#2ba57f', nucleus: '#7450d8', core: '#8a7698', food: '#e59a00', waste: '#a5683a', signal: '#d43c8c', fluid: '#cfe6e8', G1: '#1f9d77', S: '#2a7fd6', G2: '#8256d8', M: '#e07a1c', C: '#d6446a', cdk: '#6d8697', dnaA: '#1f7fe0', dnaB: '#e58a12', chrA: '#e2513e', chrB: '#2f80dd', fibre: '#b98a2a', body: '#eda894', bodyN: '#94506f', bad: '#7a46d2', skin: '#eab79f', leaf: '#e07b1a', bark: '#94664a' }
  };
  const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); };
  /* كرة مظللة: لنواة أو جزيء */
  function ball(g, x, y, r, col, a) { if (r < 0.3) return; const q = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.08, x, y, r * 1.05); q.addColorStop(0, tone(col, 0.65, a)); q.addColorStop(0.5, tone(col, 0.05, a)); q.addColorStop(1, tone(col, -0.45, a)); g.fillStyle = q; circle(g, x, y, r); g.fill(); }
  function glow(g, x, y, r, col, a) { if (a <= 0) return; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, tone(col, 0.3, a)); q.addColorStop(1, tone(col, 0.3, 0)); g.fillStyle = q; circle(g, x, y, r); g.fill(); }
  /* مضلع بأركان مدورة */
  function rpoly(g, p, r) { const n = p.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s = m(p[n - 1], p[0]); g.beginPath(); g.moveTo(s[0], s[1]); for (let i = 0; i < n; i++) { const e = m(p[i], p[(i + 1) % n]); g.arcTo(p[i][0], p[i][1], e[0], e[1], r); g.lineTo(e[0], e[1]); } g.closePath(); }
  const rrect = (g, x, y, w, h, r) => rpoly(g, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], Math.min(r, w / 2, h / 2));
  /* خط مغلق أملس يمر قرب النقاط */
  function blob(g, p) { const n = p.length; g.beginPath(); for (let i = 0; i <= n; i++) { const a = p[i % n], b = p[(i + 1) % n], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (!i) g.moveTo(mx, my); else g.quadraticCurveTo(a[0], a[1], mx, my); } g.closePath(); }
  const backdrop = (g, w, h, P, t, C) => { for (let i = 0; i < 9; i++) { const x = ((i * 0.618 + 0.1) % 1) * w, y = ((i * 0.377 + 0.1) % 1) * h, r = 30 + (i % 3) * 18, q = g.createRadialGradient(x, y, 2, x, y, r); q.addColorStop(0, tone(P.cell, 0.1, C.theme === 'dark' ? 0.11 : 0.13)); q.addColorStop(1, tone(P.cell, 0, 0)); g.fillStyle = q; circle(g, x + 4 * sin(t * 0.2 + i), y, r); g.fill(); } };
  function chip(g, K, C, s, x, y, col, o) {
    o = o || {}; const sz = o.size || 11.5, al = o.a === undefined ? 1 : o.a; if (al <= 0.01) return; g.save(); g.direction = 'rtl'; g.font = '700 ' + sz + 'px ' + K.FONT;
    const tw = Math.min(g.measureText(s).width, o.max || 220) + 14, cx = clamp(x, tw / 2 + 3, (o.w || 1e4) - tw / 2 - 3), hh = sz * 1.75; g.globalAlpha *= al;
    g.fillStyle = C.theme === 'dark' ? 'rgba(4,20,28,.82)' : 'rgba(255,255,255,.9)'; g.strokeStyle = tone(col, 0, 0.9); g.lineWidth = 1.2; rrect(g, cx - tw / 2, y - hh / 2, tw, hh, hh / 2); g.fill(); g.stroke(); K.text(g, s, cx, y + 0.5, { size: sz, color: C.ink, max: o.max }); g.restore();
  }
  const wide = b => { b.style.flex = '1 1 0'; return b; };
  const lead = (K, box, s) => box.appendChild(K.h('p', { class: 'lab22-goal', text: s }));
  const question = (K, box) => box.appendChild(K.h('span', { class: 'lab22-label', style: 'margin:0;font-size:.92rem', 'aria-live': 'polite' }));
  const grid = (K, box, label, n) => box.appendChild(K.h('div', { role: 'group', 'aria-label': label, style: 'display:grid;grid-template-columns:repeat(' + n + ',minmax(0,1fr));gap:6px' }));
  function quests(K, box, labels) {
    const r = K.row(box); r.setAttribute('role', 'list'); r.setAttribute('aria-label', 'المهمات');
    const cs = labels.map(() => r.appendChild(K.h('span', { role: 'listitem', class: 'lab22-sketch', style: 'flex:1 1 ' + (labels.join('').length > 38 ? '40%' : 'auto') + ';text-align:center;font-size:.78rem;padding:4px 7px;border-radius:10px' })));
    const show = done => cs.forEach((c, i) => { const d = done[i]; c.textContent = (d ? '✓ ' : '') + labels[i]; c.style.color = d ? 'var(--ui-ok)' : ''; c.style.borderColor = d ? 'var(--ui-ok)' : ''; c.style.borderStyle = d ? 'solid' : ''; }); show([]); return show;
  }
  /* إذا اختفى الزر المضغوط أو تعطل يعود التركيز إلى أول زر متاح */
  const refocus = (box, had) => { if (!had) return; const e = document.activeElement; if (e && e !== document.body && box.contains(e) && !e.disabled && e.offsetParent) return; const b = [...box.querySelectorAll('button')].find(q => !q.disabled && q.offsetParent); if (b) b.focus({ preventScroll: true }); };

  /* ===================== 7-1 التبويب 1: حاسبة النسبة ===================== */
  function ratioTab(box, K) {
    let side = 1, shown = 1, task = 0, spin = 0, had = false; const open = () => side !== ASKED || task >= 3;
    lead(K, box, 'توقع ما يحدث للنسبة، ثم راقب الخلية وهي تنمو بمقياس واحد.');
    const show = quests(K, box, QUIZ.map(q => q.short)), cv = K.canvas(box, { height: 348, alt: '', draw: draw });
    cv.el.style.touchAction = 'pan-y'; cv.el.style.cursor = 'grab'; let last = null;
    cv.el.addEventListener('pointerdown', e => { last = e.clientX; }); K.on(window, 'pointermove', e => { if (last === null) return; spin += (e.clientX - last) * 0.01; last = e.clientX; cv.redraw(); }); ['pointerup', 'pointercancel'].forEach(n => K.on(window, n, () => { last = null; }));
    const set = K.stats(box, ['مساحة السطح', 'الحجم', 'النسبة']);
    const ask = question(K, box), opts = box.appendChild(K.h('div', { class: 'lab22-row', role: 'group', 'aria-label': 'الإجابات' }));
    const say = K.feedback(box);
    const pick = K.choice(box, { label: 'طول ضلع الخلية', options: SIDES.map(s => ({ value: s, label: ltr(s + ' μm') })), value: side, onChange: s => { grow(s); say(open() ? calc(s) : 'احسبها أنت أولا: أجب عن سؤال الكتاب.', ''); } }); pick.buttons.forEach(wide);
    const calc = s => 'السطح ' + ltr(s + ' × ' + s + ' × 6 = ' + area(s)) + '، والحجم ' + ltr(s + ' × ' + s + ' × ' + s + ' = ' + volume(s)) + '.';
    function grow(s) { side = s; pick.set(s); if (K.reduced()) shown = s; const o = open(); set[0](o ? ltr(area(s) + ' μm²') : '؟'); set[1](o ? ltr(volume(s) + ' μm³') : '؟'); set[2](o ? ratio(s) : '؟');
      cv.setAlt('خلية مكعبة طول ضلعها ' + s + ' ميكرومتر تدخلها المغذيات من سطحها. ' + (coreSide(s) ? 'في داخلها منطقة لا تصل إليها المواد بسهولة.' : 'تصل المواد إلى داخلها كله.')); cv.redraw(); }
    function next() {
      show(QUIZ.map((_, i) => i < task)); opts.textContent = ''; if (task >= 3) { ask.textContent = 'أكملت الأسئلة. قارن الأضلاع الأربعة.'; opts.style.display = 'none'; refocus(box, had); return; }
      const q = QUIZ[task]; ask.textContent = q.ask; q.options.forEach(o => wide(K.button(opts, o.label, () => { had = true; const r = mark(task, o.value); if (r.ok) { task++; grow(q.to); next(); } say(r.text, r.ok ? 'ok' : 'bad'); })));
      refocus(box, had);
    }
    function draw(g, w, h, t, dt, C) {
      if (dt) shown += (side - shown) * (1 - Math.exp(-dt * 2.6)); if (Math.abs(side - shown) < 0.004) shown = side;
      const P = PAL[C.theme], dark = C.theme === 'dark', s = shown, HH = h - 82, u = Math.min(HH / 8.5, w / 9.2), cx = w * 0.5, cy = HH * 0.485; backdrop(g, w, HH, P, t, C);
      const yaw = 0.62 + 0.16 * sin(t * 0.35) + spin, pt = 0.46, cyaw = cos(yaw), syaw = sin(yaw), cp = cos(pt), sp = sin(pt);
      const rot = v => { const x = v[0] * cyaw + v[2] * syaw, z = -v[0] * syaw + v[2] * cyaw; return [x, v[1] * cp - z * sp, v[1] * sp + z * cp]; };
      const pj = (v, ox, oy) => { const r = rot(v); return [(ox === undefined ? cx : ox) + r[0] * u, (oy === undefined ? cy : oy) - r[1] * u, r[2]]; };
      const FACE = []; [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((n, i) => [1, -1].forEach(k => { const nn = n.map(v => v * k), a = i === 0 ? [0, 0, 1] : [1, 0, 0], b = i === 1 ? [0, 0, 1] : [0, 1, 0]; FACE.push({ n: nn, a: a, b: b, z: rot(nn)[2], lit: clamp(0.5 + 0.5 * (rot(nn)[0] * -0.45 + rot(nn)[1] * 0.8 + rot(nn)[2] * 0.35), 0, 1) }); }));
      const at = (f, a, b, d) => [0, 1, 2].map(i => f.n[i] * d + f.a[i] * a + f.b[i] * b);
      const frontF = FACE.filter(f => f.z > 0.01).sort((a, b) => a.z - b.z), backF = FACE.filter(f => f.z <= 0.01);
      const quad = (f, S, ox, oy, k) => { const q = S / 2 * (k || 1); return [[-q, -q], [q, -q], [q, q], [-q, q]].map(v => pj(at(f, v[0], v[1], S / 2), ox, oy)); };
      function cube(S, col, al, ox, oy, tiles) {
        (tiles ? backF : []).forEach(f => { g.fillStyle = tone(col, -0.55, 0.5 * al); rpoly(g, quad(f, S, ox, oy), 0.16 * u); g.fill(); });
        return () => { frontF.forEach(f => { g.fillStyle = tone(col, -0.28 + 0.3 * f.lit, tiles ? al * 0.45 : al); rpoly(g, quad(f, S, ox, oy, 0.985), Math.min(0.05, S * 0.05) * u); g.fill(); }); frontF.forEach(f => {
          const p = quad(f, S, ox, oy), q = g.createLinearGradient(p[3][0], p[3][1], p[1][0], p[1][1]); q.addColorStop(0, tone(col, 0.35 * f.lit, al)); q.addColorStop(1, tone(col, -0.5 + 0.4 * f.lit, al)); g.fillStyle = q; rpoly(g, p, Math.min(0.16, S * 0.14) * u); g.fill(); g.strokeStyle = tone(col, 0.45, Math.min(1, al + 0.25)); g.lineWidth = tiles ? 1.6 : 1; g.stroke();
          if (!tiles) return; const n = Math.max(1, Math.round(S)), c = S / n;
          for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = (i + 0.5) * c - S / 2, b = (j + 0.5) * c - S / 2, k = c * 0.42, pp = [[-k, -k], [k, -k], [k, k], [-k, k]].map(v => pj(at(f, a + v[0], b + v[1], S / 2), ox, oy)); g.fillStyle = tone(col, 0.5 * f.lit, dark ? 0.2 : 0.3); rpoly(g, pp, 0.12 * u); g.fill(); g.strokeStyle = tone(col, 0.6, 0.35); g.lineWidth = 0.8; g.stroke();
            const m = pj(at(f, a, b, S / 2), ox, oy); g.fillStyle = tone(col, -0.45, 0.75); g.beginPath(); g.ellipse(m[0], m[1], 0.075 * u, 0.055 * u, 0, 0, TAU); g.fill(); }
        }); };
      }
      /* الظل */
      const by = pj([0, -s / 2, 0])[1] + 0.32 * s * u, sh = g.createRadialGradient(0, 0, 1, 0, 0, 1); sh.addColorStop(0, dark ? 'rgba(0,0,0,.5)' : 'rgba(20,60,60,.28)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.translate(cx, by); g.scale(s * u * 0.95, s * u * 0.36); g.fillStyle = sh; circle(g, 0, 0, 1); g.fill(); g.restore();
      /* هيكل متقطع: الحجم الذي ستبلغه الخلية في السؤال التالي */
      const goal = task < 3 ? QUIZ[task].to : 0; if (goal > s + 0.3 && task < 2) { g.save(); g.setLineDash([4, 5]); g.lineWidth = 1.3; g.strokeStyle = tone(P.cell, 0.3, 0.5); frontF.forEach(f => { rpoly(g, quad(f, goal), 0.16 * u); g.stroke(); }); g.restore(); }
      const fronts = cube(s, P.cell, dark ? 0.32 : 0.36, undefined, undefined, true);
      glow(g, cx, cy, s * u * 0.8, P.cell, dark ? 0.4 : 0.3);
      /* المنطقة البعيدة عن السطح */
      const cs = Math.max(0, s - 2 * REACH); if (cs > 0.05) cube(cs, P.core, 0.94)();
      const nr = 0.24 * Math.pow(s, 0.62) * u; ball(g, cx, cy, nr, P.nucleus, cs > 0.2 ? 0.82 : 1); ball(g, cx + nr * 0.25, cy + nr * 0.1, nr * 0.32, P.nucleus, 0.9);
      /* مغذيات تدخل وفضلات تخرج، وعددها بحسب مساحة السطح */
      const flow = inside => frontF.forEach((f, fi) => { const n = Math.round(clamp(2.2 * s * s, 3, 44)); for (let i = 0; i < n; i++) { const k = i * 7 + fi * 131, out = i % 5 === 4, q0 = (t * (0.13 + 0.06 * hash(k + 3)) + hash(k + 2)) % 1, q = out ? 1 - q0 : q0, depth = Math.min(REACH, s * 0.46), d = mix(1.15, -depth, q); if ((d < 0) !== inside) continue; const m = pj(at(f, (hash(k) - 0.5) * s * 0.94, (hash(k + 1) - 0.5) * s * 0.94, s / 2 + d)), a = Math.min(1, 5 * q, 5 * (1 - q)); ball(g, m[0], m[1], out ? 2.2 : 2.7, out ? P.waste : P.food, a); } });
      flow(true); fronts(); flow(false);
      /* البعد والمقارنة */
      const e = frontF.find(f => f.n[2] === 1) || frontF[0], p0 = pj(at(e, -s / 2, -s / 2, s / 2)), p1 = pj(at(e, s / 2, -s / 2, s / 2)); g.strokeStyle = C.ink; g.globalAlpha = 0.75; g.lineWidth = 1.4; g.beginPath(); g.moveTo(p0[0], p0[1] + 7); g.lineTo(p1[0], p1[1] + 7); [p0, p1].forEach(p => { g.moveTo(p[0], p[1] + 3); g.lineTo(p[0], p[1] + 11); }); g.stroke(); g.globalAlpha = 1;
      chip(g, K, C, ltr(side + ' μm'), (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2 + 21, P.cell, { w: w, size: 12 });
      if (s > 1.5) { const ox = 30, oy = HH - 42; g.save(); g.globalAlpha = smooth((s - 1.5) * 2); cube(1, P.cell, 0.9, ox, oy, false)(); K.text(g, ltr('1 μm'), ox, oy + 30, { size: 11, color: C.muted }); g.restore(); }
      K.text(g, '● مغذيات', w - 10, 16, { size: 11.5, color: P.food, align: 'right' }); K.text(g, '● فضلات', w - 10, 34, { size: 11.5, color: P.waste, align: 'right' });
      if (cs > 0.8) { const a = seg(cs, 0.8, 1.6); g.save(); g.globalAlpha = a; g.strokeStyle = C.ink; g.lineWidth = 1.1; g.beginPath(); g.moveTo(74, 28); g.lineTo(cx - cs * u * 0.3, cy - cs * u * 0.3); g.stroke(); ball(g, cx - cs * u * 0.3, cy - cs * u * 0.3, 2.6, '#ffffff', 1); g.restore(); chip(g, K, C, 'يصعب الوصول إليها', 70, 18, P.core, { w: w, a: a, size: 11.5 }); }
      /* نصيب كل وحدة حجم من الغشاء */
      const y = h - 82; g.fillStyle = C.panel; g.fillRect(0, y, w, 82); g.fillStyle = C.line; g.fillRect(0, y, w, 1);
      K.text(g, 'نصيب كل ' + ltr('1 μm³') + ' من الغشاء:', w / 2, y + 17, { size: 12.5, color: C.ink });
      const v = share(s), z = Math.min(32, (w - 96) / 6 - 6), x0 = w / 2 + (6 * (z + 6) + z + 14) / 2 - z / 2, yy = y + 52, mini = u; cube(z / mini * 0.72, P.cell, 1, x0, yy, false)(); K.text(g, '←', x0 - z / 2 - 9, yy, { size: 14, color: C.muted });
      for (let i = 0; i < 6; i++) { const x = x0 - z / 2 - 20 - (i + 1) * (z + 6) + 6, k = open() ? clamp(v - i, 0, 1) : 0; g.strokeStyle = C.line; g.lineWidth = 1.2; g.setLineDash([3, 3]); rrect(g, x, yy - z / 2, z, z, 7); g.stroke(); g.setLineDash([]); if (k > 0.02) { g.save(); g.beginPath(); g.rect(x + z * (1 - k), yy - z, z * k, z * 2); g.clip(); const q = g.createLinearGradient(x, yy - z / 2, x + z, yy + z / 2); q.addColorStop(0, tone(P.cell, 0.45)); q.addColorStop(1, tone(P.cell, -0.25)); g.fillStyle = q; rrect(g, x, yy - z / 2, z, z, 7); g.fill(); g.fillStyle = tone(P.cell, -0.45); circle(g, x + z / 2, yy, z * 0.11); g.fill(); g.restore(); } }
      if (!open()) K.text(g, 'احسبها', x0 - z / 2 - 20 - 3 * (z + 6), yy, { size: 14, color: C.amber });
    }
    K.conclusion(box, 'العامل الرئيس الذي يحدد حجم الخلية هو نسبة مساحة سطحها إلى حجمها، وتقل هذه النسبة كلما ازداد حجم الخلية.', 172); K.sketch(box);
    grow(1); next(); say('خلية ضلعها 1: ' + calc(1), '');
  }

  /* ===================== 7-1 التبويب 2: سباق الوصول ===================== */
  function raceTab(box, K) {
    let kind = 'food', p = 0, run = false, guess = 0, had = false; const done = {}, DUR = 9;
    lead(K, box, 'قسم الحجم نفسه إلى خلايا أصغر: أين تصل المواد إلى المراكز أولا؟');
    const show = quests(K, box, ['المغذيات', 'الإشارات']), cv = K.canvas(box, { height: 224, alt: '', draw: draw });
    const ch = K.choice(box, { label: 'ما الذي ينتقل؟', options: CARGO, value: kind, onChange: v => { kind = v; reset(); } }); ch.buttons.forEach(wide);
    question(K, box).textContent = 'توقع الأسرع لتبدأ السباق:'; const bar = K.row(box); bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'توقع الأسرع');
    const bs = BLOCKS.map(b => wide(K.button(bar, b.label, () => start(b.side), { primary: true }))), say = K.feedback(box);
    const alt = () => cv.setAlt('مقطع في ثلاث كتل متساوية الحجم: خلية واحدة، و8 خلايا، و64 خلية. ' + (p >= 1 ? 'وصلت المواد إلى المراكز كلها، وكانت الخلايا الأصغر أسبقها.' : 'لم يبدأ الانتقال بعد.'));
    function start(s) { guess = s; had = true; p = 0; run = true; bs.forEach(b => { b.disabled = true; }); say('تنتقل المواد بالسرعة نفسها في الكتل الثلاث…', ''); if (K.reduced()) { p = 1; finish(); } cv.redraw(); }
    function finish() { run = false; done[kind] = 1; bs.forEach(b => { b.disabled = false; }); show([done.food, done.signal]); const ok = guess === winner(); say(raceText(kind, ok) + (done.food && done.signal ? ' لهذا تنقسم الخلية بدلا من أن تستمر في النمو.' : ''), ok ? 'ok' : 'bad'); alt(); refocus(bar, had); }
    function reset() { p = 0; run = false; bs.forEach(b => { b.disabled = false; }); say(kind === 'food' ? 'الكتل الثلاث متساوية في الحجم، وتحيط بكل خلية مغذيات.' : 'تخرج الإشارات من نواة كل خلية إلى أطرافها.', ''); alt(); cv.redraw(); }
    function draw(g, w, h, t, dt, C) {
      if (run && dt) { p = Math.min(1, p + dt / DUR); if (p >= 1) { run = false; setTimeout(finish, 0); } }
      const P = PAL[C.theme], gap = 10, B = Math.min((w - gap * 4) / 3, 118), y0 = 40 + (118 - B) / 2, X = i => w / 2 + (1 - i) * (B + gap) - B / 2, dep = B * 0.07; backdrop(g, w, h, P, t, C);
      BLOCKS.forEach((b, bi) => {
        const n = 4 / b.side, x0 = X(bi), pad = 3.5, S = B / n, um = (S - 2 * pad) / b.side, ok = filled(b.side, p), full = ok >= 0.999, col = kind === 'food' ? P.food : P.signal;
        /* سائل بين الخلايا */
        g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 12; g.shadowOffsetY = 5; const q = g.createLinearGradient(x0, y0, x0 + B, y0 + B); q.addColorStop(0, tone(P.fluid, 0.12)); q.addColorStop(1, tone(P.fluid, -0.15)); g.fillStyle = q; rrect(g, x0 - 3, y0 - 3, B + 6, B + 6, 14); g.fill(); g.restore();
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
          const x = x0 + i * S + pad, y = y0 + j * S + pad, z = S - 2 * pad, r = Math.max(4, z * 0.17), cx = x + z / 2, cy = y + z / 2;
          /* سمك المقطع */
          g.fillStyle = tone(P.cell, -0.6); rrect(g, x + dep * 0.3, y + dep * 0.42, z, z, r); g.fill();
          const base = g.createLinearGradient(x, y, x + z, y + z); base.addColorStop(0, tone(P.core, 0.16)); base.addColorStop(1, tone(P.core, -0.22)); g.fillStyle = base; rrect(g, x, y, z, z, r); g.fill();
          g.save(); rrect(g, x, y, z, z, r); g.clip(); const d = ok * z / 2;
          if (kind === 'food' && d > 0.3) { for (let k = 0; k < 5; k++) { const e = d * (1 - k * 0.16), m = z - 2 * e; g.globalAlpha = 0.32 + 0.1 * k; g.fillStyle = tone(P.cell, 0.12); g.beginPath(); g.rect(x - 1, y - 1, z + 2, z + 2); if (m > 0.6) { const rr = Math.max(1, Math.min(r, m / 2) * (1 - 0.5 * ok)); g.moveTo(cx - m / 2 + rr, cy - m / 2); g.arcTo(cx - m / 2, cy - m / 2, cx - m / 2, cy + m / 2, rr); g.arcTo(cx - m / 2, cy + m / 2, cx + m / 2, cy + m / 2, rr); g.arcTo(cx + m / 2, cy + m / 2, cx + m / 2, cy - m / 2, rr); g.arcTo(cx + m / 2, cy - m / 2, cx - m / 2, cy - m / 2, rr); g.closePath(); } g.fill('evenodd'); } }
          if (kind === 'signal' && d > 0.3) { const R = ok * z * 0.74, q2 = g.createRadialGradient(cx, cy, 0, cx, cy, R); q2.addColorStop(0, tone(P.cell, 0.3, 0.95)); q2.addColorStop(0.82, tone(P.cell, 0.05, 0.85)); q2.addColorStop(1, tone(P.cell, 0, 0)); g.fillStyle = q2; g.fillRect(x, y, z, z); }
          /* جزيئات تتقدم مع الجبهة */
          const N = b.side === 4 ? 46 : b.side === 2 ? 15 : 6; g.globalAlpha = 1; if (p > 0) for (let k = 0; k < N; k++) { const hh = hash(k + i * 17 + j * 31 + 5), v = hash(k * 3 + i * 7 + j), e = kind === 'food' ? hh * d : 0, wob = 1.6 * sin(t * 1.4 + k * 2);
            let px, py; if (kind === 'food') { const m = z / 2 - e, a = v * 8, sd = Math.floor(a / 2), u = (a / 2 - sd) * 2 - 1; px = cx + (sd % 2 ? (sd === 1 ? m : -m) : u * m); py = cy + (sd % 2 ? u * m : (sd === 0 ? -m : m)); } else { const a = v * TAU, R = hh * ok * z * 0.66; px = cx + cos(a) * R; py = cy + sin(a) * R; } ball(g, px + wob, py + wob * 0.6, b.side === 1 ? 1.5 : 2.3, col, 0.95); }
          g.restore(); const nr = Math.max(3, z * 0.13); ball(g, cx, cy, nr, P.nucleus, 1); if (kind === 'signal') glow(g, cx, cy, nr * 2.2, P.signal, 0.35 + 0.2 * sin(t * 2.2 + i + j));
          g.strokeStyle = tone(P.cell, full ? 0.55 : 0.25, 0.95); g.lineWidth = b.side === 1 ? 1.4 : 2.2; rrect(g, x, y, z, z, r); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + r, y + 2); g.lineTo(x + z - r, y + 2); g.stroke();
          if (kind === 'food') for (let k = 0; k < Math.min(n > 2 ? 2 : 8, 8); k++) { const a = hash(k + i * 5 + j * 11), q3 = (a + t * 0.02) % 1; ball(g, x - pad, y + q3 * z, 1.5, P.food, 0.9); ball(g, x + q3 * z, y - pad, 1.5, P.food, 0.9); }
        }
        K.text(g, b.label, x0 + B / 2, 18, { size: 13, weight: 800, color: C.ink }); K.text(g, 'النسبة ' + ratio(b.side), x0 + B / 2, y0 + B + 20, { size: 12, color: C.muted });
        if (p > 0) chip(g, K, C, full ? '✓ وصلت كلها' : 'لم تصل بعد', x0 + B / 2, y0 + B + 41, full ? C.green : C.amber, { size: 11, max: B - 12 });
      });
    }
    K.conclusion(box, 'مع نمو الخلية يزداد حجمها مقارنة بمساحة سطحها، وهذا يعني الصعوبة في الحصول على المواد المغذية أو في التخلص من الفضلات.', 173); K.sketch(box); reset();
  }

  /* ===================== حلقة الدورة والخلية المتغيرة ===================== */
  const angle = ph => -Math.PI / 2 + around(ph) * TAU;
  function ring(g, K, C, P, cx, cy, R, W, ph) {
    g.lineCap = 'butt'; let a = 0;
    g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 14; g.shadowOffsetY = 5; g.strokeStyle = C.theme === 'dark' ? '#0c2a35' : '#c9dde0'; g.lineWidth = W + 5; circle(g, cx, cy, R); g.stroke(); g.restore();
    PHASES.forEach((f, i) => {
      const s = -Math.PI / 2 + a * TAU + 0.02, e = -Math.PI / 2 + (a + f.part) * TAU - 0.02, on = ph > i && ph <= i + 1, past = ph > i + 1, col = P[f.id], al = on || past ? 1 : 0.38; a += f.part;
      [[W, tone(col, -0.32, al)], [W * 0.74, tone(col, on ? 0.12 : -0.05, al)], [W * 0.3, tone(col, on ? 0.45 : 0.18, al * 0.7)]].forEach(q => { g.strokeStyle = q[1]; g.lineWidth = q[0]; g.beginPath(); g.arc(cx, cy, R, s, e); g.stroke(); });
      const m = (s + e) / 2; K.text(g, f.id, cx + cos(m) * R, cy + sin(m) * R + 1, { size: Math.min(14, W * 0.62), weight: 800, color: C.theme === 'dark' || on || past ? '#fff' : C.ink });
    });
  }
  /* البروتين الحلقي (كتلة بنتوء) وإنزيم CDK (كتلة بجيب يستقبلها) */
  function cyclin(g, x, y, r, col, a) { g.save(); g.globalAlpha *= a; g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 5; g.shadowOffsetY = 2; ball(g, x + r * 0.62, y, r * 0.5, col, 1); ball(g, x, y, r * 0.82, col, 1); g.restore(); }
  function kinase(g, x, y, r, P, a, on) { g.save(); g.globalAlpha *= a; g.translate(x, y); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 5; g.shadowOffsetY = 2; const q = g.createRadialGradient(-r * 0.3, -r * 0.4, 1, 0, 0, r * 1.2); q.addColorStop(0, tone(P.cdk, 0.6)); q.addColorStop(1, tone(P.cdk, on ? 0 : -0.35)); g.fillStyle = q; g.beginPath(); g.arc(0, 0, r, Math.PI + 0.62, Math.PI - 0.62 + TAU); g.quadraticCurveTo(-r * 0.12, 0, cos(Math.PI + 0.62) * r, sin(Math.PI + 0.62) * r); g.closePath(); g.fill(); g.restore(); }
  function capsule(g, x0, y0, x1, y1, w, col, a) { [[w, tone(col, -0.4, a)], [w * 0.72, tone(col, 0.05, a)], [w * 0.26, tone(col, 0.55, a * 0.8)]].forEach((q, i) => { g.strokeStyle = q[1]; g.lineWidth = q[0]; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0 - i * w * 0.07); g.lineTo(x1, y1 - i * w * 0.07); g.stroke(); }); }
  /* كروموسوم بكروماتيدين (sep 0 ملتصقان) أو نصفه */
  function chromo(g, x, y, s, col, a, half) { const w = s * 0.42; (half ? [half] : [-1, 1]).forEach(k => { const d = half ? 0 : k * s * 0.24; const bend = half ? -half * s * 0.5 : k * s * 0.2; capsule(g, x + d, y, x + d + bend, y - s, w, col, a); capsule(g, x + d, y, x + d + bend, y + s, w, col, a); }); ball(g, x, y, w * 0.55, col, a); }
  /* خلية تمر بالدورة: ph من 0 إلى 5 */
  function lifeCell(g, x, y, R0, ph, P, t, col) {
    const R = R0 * mix(0.74, 1, seg(ph, 0, 2.6)), k = seg(ph, 3.95, 4.7), apart = seg(ph, 4.7, 5), c = col || P.G1;
    const path = () => { const pts = [], A = R * mix(1, 1.24, k), b = A * Math.min(k, 0.995); for (let i = 0; i < 72; i++) { const th = i / 72 * TAU, q = Math.sqrt(Math.max(0, b * b * cos(2 * th) + Math.sqrt(Math.max(0, Math.pow(A, 4) - Math.pow(b, 4) * Math.pow(sin(2 * th), 2))))) * (1 + 0.014 * sin(th * 4 + t * 0.8)); pts.push([x + cos(th) * q, y + sin(th) * q]); } blob(g, pts); };
    const bodyFill = (px, py, r) => { const q = g.createRadialGradient(px - r * 0.35, py - r * 0.45, r * 0.1, px, py, r * 1.25); q.addColorStop(0, tone(c, 0.62, 0.95)); q.addColorStop(0.55, tone(c, 0.12, 0.9)); q.addColorStop(1, tone(c, -0.42, 0.95)); return q; };
    g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = R * 0.25; g.shadowOffsetY = R * 0.08;
    if (apart > 0) [-1, 1].forEach(s => { const px = x + s * R * mix(0.86, 0.93, apart), r = R * 0.8; g.fillStyle = bodyFill(px, y, r); circle(g, px, y, r); g.fill(); g.strokeStyle = tone(c, 0.55, 0.9); g.lineWidth = 2; g.stroke(); });
    else { path(); g.fillStyle = bodyFill(x, y, R * (1 + 0.5 * k)); g.fill(); g.shadowColor = 'transparent'; g.strokeStyle = tone(c, 0.55, 0.9); g.lineWidth = 2.2; g.stroke(); }
    g.restore();
    /* حبيبات السيتوبلازم */
    for (let i = 0; i < 16; i++) { const a = i * 2.4, d = R * (0.68 + 0.2 * hash(i)); if (k > 0.2) break; g.fillStyle = tone(c, i % 2 ? 0.5 : -0.35, 0.45); circle(g, x + cos(a + t * 0.03) * d, y + sin(a + t * 0.03) * d, R * 0.028); g.fill(); }
    const env = 1 - seg(ph, 3, 3.18), nr = R * 0.52;
    if (env > 0) { g.save(); g.globalAlpha *= env; const q = g.createRadialGradient(x - nr * 0.3, y - nr * 0.4, 2, x, y, nr); q.addColorStop(0, tone(P.nucleus, 0.35)); q.addColorStop(1, tone(P.nucleus, -0.55)); g.fillStyle = q; circle(g, x, y, nr); g.fill(); g.strokeStyle = tone(P.nucleus, 0.5, 0.9); g.lineWidth = 2; g.stroke(); circle(g, x, y, nr * 0.94); g.clip();
      /* كروماتين: خيوط ثم نسخة ثانية في S */
      const cp = seg(ph, 1.02, 2); for (let s = 0; s < 4; s++) [0, 1].forEach(two => { const lim = two ? cp : 1; if (lim <= 0) return; g.strokeStyle = tone(two ? P.chrB : P.chrA, 0.15); g.lineWidth = R * 0.034; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 26 * lim; i++) { const u = i / 26, px = x + (u - 0.5) * nr * 1.75, py = y + (s - 1.5) * nr * 0.42 + sin(u * 11 + s * 2 + t * 0.35) * nr * 0.15 + two * R * 0.055; g[i ? 'lineTo' : 'moveTo'](px, py); } g.stroke(); }); g.restore(); }
    /* أنيبيبات دقيقة تبنى في G2 ثم خيوط مغزلية */
    const mt = seg(ph, 2.05, 2.8) * (1 - seg(ph, 3.05, 3.25)); if (mt > 0) for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + 0.2, q = clamp(mt * 14 - i, 0, 1), d = R * 0.74, px = x + cos(a) * d, py = y + sin(a) * d, l = R * 0.1 * q, z = a + 0.9; if (q > 0) capsule(g, px - cos(z) * l, py - sin(z) * l, px + cos(z) * l, py + sin(z) * l, R * 0.05, P.fibre, mt); }
    const sp = seg(ph, 3.12, 3.35) * (1 - seg(ph, 3.95, 4.2)), pull = seg(ph, 3.55, 3.98), pole = R * 0.8;
    if (sp > 0) { g.save(); g.globalAlpha *= sp; for (let i = -3; i <= 3; i++) { g.strokeStyle = tone(P.fibre, 0.15, 0.75); g.lineWidth = 1.3; g.beginPath(); g.moveTo(x - pole, y); g.quadraticCurveTo(x, y + i * R * 0.36, x + pole, y); g.stroke(); } [-1, 1].forEach(s => ball(g, x + s * pole, y, R * 0.06, P.fibre, 1)); g.restore(); }
    const ch = seg(ph, 3.04, 3.22) * (1 - seg(ph, 4.25, 4.6)); if (ch > 0) { const line = seg(ph, 3.15, 3.42); for (let i = 0; i < 4; i++) { const cl = i % 2 ? P.chrB : P.chrA, yy = y + (i - 1.5) * R * 0.27, ox = (hash(i + 2) - 0.5) * R * 0.7 * (1 - line); if (pull <= 0) chromo(g, x + ox, yy, R * 0.12, cl, ch); else { const m = pull * (0.6 * R) + k * R * 0.2; [-1, 1].forEach(s => chromo(g, x + s * m, mix(yy, y + (i - 1.5) * R * 0.2, pull), R * mix(0.12, 0.088, pull), cl, ch, s)); } } }
    const nn = seg(ph, 4.3, 4.7); if (nn > 0) [-1, 1].forEach(s => { const px = x + s * R * mix(0.8, 0.93, apart), r = R * 0.36 * nn; ball(g, px, y, r, P.nucleus, nn); g.strokeStyle = tone(P.nucleus, 0.5, 0.8 * nn); g.lineWidth = 1.6; circle(g, px, y, r); g.stroke(); });
  }

  /* ===================== 7-3 التبويب 1: إشارات الدورة ===================== */
  function signalTab(box, K) {
    let stage = 0, prog = 0, ph = 0, run = false, miss = null, mt = 0, wrong = 0, had = false; const COL = ['G1', 'S', 'G2', 'M', 'C'];
    lead(K, box, 'شغل دورة الخلية: أرسل الإشارة المناسبة في كل مرحلة.');
    const show = quests(K, box, STEPS.map(s => s.short)), cv = K.canvas(box, { height: 326, alt: '', draw: draw }), ask = question(K, box);
    const ga = grid(K, box, 'ما الذي يبدأ الدورة؟', 1), gb = grid(K, box, 'اختر النشاط', 2); KEYS.forEach(o => K.button(ga, o.label, () => choose(o.value))); SIGNALS.forEach(o => K.button(gb, o.label, () => choose(o.value)));
    const say = K.feedback(box), again = K.button(box, 'أعد الدورة', reset);
    function choose(v) {
      if (run || stage >= 5) return; had = true; const r = signal(stage, v); say(r.text, r.ok ? 'ok' : 'bad');
      if (!r.ok) { wrong++; miss = v; mt = 0; cv.redraw(); return; }
      miss = null; prog = 0; run = true; if (K.reduced()) { prog = 1; land(); } sync(); cv.redraw();
    }
    function land() { run = false; stage++; ph = stage; prog = 0; sync(); refocus(box, had); }
    function sync() {
      show(STEPS.map((_, i) => i < stage)); const end = stage >= 5; ga.style.display = stage === 0 && !end ? 'grid' : 'none'; gb.style.display = stage > 0 && !end ? 'grid' : 'none'; [ga, gb].forEach(q => [...q.children].forEach(b => { b.disabled = run; })); again.style.display = end ? '' : 'none';
      ask.textContent = run ? 'راقب الخلية…' : end ? 'اكتملت الدورة' + (wrong ? '.' : ' بلا خطأ واحد.') + ' خليتان من خلية واحدة.' : STEPS[stage].ask;
      cv.setAlt('حلقة دورة الخلية G1 ثم S ثم G2 ثم M ثم C، وفي وسطها الخلية. ' + (stage ? STEPS[stage - 1].done : STEPS[0].ask));
    }
    function reset() { stage = 0; ph = 0; wrong = 0; prog = 0; run = false; miss = null; say('أدر المحرك: ابدأ بإشارة الدورة.', ''); sync(); cv.redraw(); refocus(box, true); }
    function draw(g, w, h, t, dt, C) {
      if (run && dt) { prog = Math.min(1, prog + dt / 3.6); if (prog >= 1) setTimeout(() => run && land(), 0); } if (miss && dt) mt += dt;
      const P = PAL[C.theme], cx = w / 2, cy = h / 2, R = Math.min(w, h) / 2 - 27, W = 25, go = run ? seg(prog, 0.3, 1) : 0, now = Math.min(5, stage + go), gate = Math.min(stage, 4), dock = run ? seg(prog, 0, 0.26) : 0; backdrop(g, w, h, P, t, C); ring(g, K, C, P, cx, cy, R, W, now);
      const inner = R - W / 2 - 13; lifeCell(g, cx, cy - 4, inner * (now > 3.9 ? mix(0.8, 0.56, seg(now, 3.9, 4.8)) : 0.8), now, P, t, null);
      /* المجموعة تقف على الحلقة عند بداية المرحلة، ثم تسير مع الخلية */
      const a = angle(run ? now : stage), px = cx + cos(a) * R, py = cy + sin(a) * R, col = P[COL[gate]], r = 12.5;
      if (stage < 5) { if (!run) { const q = 0.5 + 0.5 * sin(t * 2.4); g.strokeStyle = tone(col, 0.5, 0.5 + 0.5 * q); g.lineWidth = 2; g.setLineDash([4, 4]); circle(g, px, py, 21 + 1.5 * q); g.stroke(); g.setLineDash([]); }
        if (run) { glow(g, px, py, 40, col, dock * 0.75); const off = (1 - dock) * 60, ux = cos(a), uy = sin(a), side = stage ? 0 : off * 0.6; kinase(g, px + 7 + side * 0.2 - (stage ? 0 : ux * off * 0.7), py - (stage ? 0 : uy * off * 0.7), r, P, 1, dock > 0.9); cyclin(g, px - 8 - ux * off - side * 0.4, py - uy * off, r, col, Math.min(1, dock * 3)); }
        else if (stage) kinase(g, px + 7, py, r, P, 1, false); else K.text(g, '؟', px, py + 1, { size: 17, weight: 800, color: '#fff' });
        if (miss && mt < 1.3) { const q = clamp(mt / 1.3, 0, 1), hit = q < 0.45 ? smooth(q / 0.45) : 1 - smooth((q - 0.45) / 0.55) * 1.2, d = 66 - 46 * hit, i = SIGNALS.findIndex(s => s.value === miss), al = 1 - seg(q, 0.75, 1), mx = cx + cos(a) * (R - d), my = cy + sin(a) * (R - d); if (miss === 'cdk') kinase(g, mx, my, r, P, al, false); else cyclin(g, mx, my, r, i >= 0 ? P[COL[i + 1]] : P.G1, al); if (q > 0.4 && q < 0.8) { g.strokeStyle = C.red; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); [[-1, -1, 1, 1], [1, -1, -1, 1]].forEach(z => { g.moveTo(px + z[0] * 6, py + z[1] * 6); g.lineTo(px + z[2] * 6, py + z[3] * 6); }); g.stroke(); } } }
      const names = ['ساكنة', 'نمو في G1', 'نسخ DNA في S', 'بناء البروتين في G2', 'انقسام نووي', 'انقسام السيتوبلازم'], k = now >= 5 ? 'خليتان جديدتان' : names[run ? stage + 1 : stage]; if (run || stage === 0 || stage >= 5) chip(g, K, C, k, cx, cy + inner * 0.86, run || stage >= 5 ? P[COL[gate]] : P.cdk, { size: 12, max: inner * 1.5 }); else chip(g, K, C, 'تنتظر الإشارة', cx, cy + inner * 0.86, C.amber, { size: 12 });
      /* مفتاح الرسم */
      cyclin(g, w - 16, 16, 9, run ? col : P.G1, 1); K.text(g, 'بروتين حلقي', w - 31, 17, { size: 11.5, align: 'right', color: C.ink }); kinase(g, 16, 16, 9, P, 1, true); K.text(g, 'CDK', 30, 17, { size: 11.5, align: 'left', color: C.ink });
    }
    K.conclusion(box, 'يسيطر ارتباط مجموعات مختلفة من البروتين الحلقي وإنزيم CDK على نشاطات متنوعة في مراحل مختلفة من دورة الخلية.', 183); K.sketch(box);
    say('أدر المحرك: ابدأ بإشارة الدورة.', ''); sync();
  }

  /* ===================== 7-3 التبويب 2: نقاط الفحص ===================== */
  /* حلزون DNA على محور مائل: hurt قطع في الوسط، miss جزء ناقص من السلسلة الثانية */
  function helix(g, x, y, len, amp, rot, t, P, o) {
    o = o || {}; const n = Math.round(len / 7), hurt = o.hurt || 0; g.save(); g.translate(x, y); g.rotate(rot); g.lineCap = 'round'; const w = amp * 0.3, turns = len / (amp * 5);
    const pt = (i, k) => { const u = i / n, f = u * TAU * turns + t * 0.35 + k * Math.PI; let px = (u - 0.5) * len, py = sin(f) * amp; if (hurt) { const s = u < 0.5 ? -1 : 1; px += s * hurt * amp * 0.55; py += s * hurt * amp * 0.6 * (1 - Math.abs(u - 0.5) * 0.9); } return [px, py, cos(f)]; };
    const gone = (i, k) => { const u = i / n; return (hurt > 0.02 && Math.abs(u - 0.5) < 0.05 * hurt + 0.012 * k) || (o.miss > 0.02 && k && u > 0.42 && u < 0.42 + 0.36 * o.miss); };
    for (let i = 0; i <= n; i++) { const a = pt(i, 0), b = pt(i, 1), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], c = [['#e5637a', '#58b368'], ['#f0a63a', '#5a8fe0']][Math.floor(hash(i + 4) * 2)]; if (!gone(i, 0)) { g.strokeStyle = tone(c[0], 0.1, 0.9); g.lineWidth = w * 0.62; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(m[0], m[1]); g.stroke(); } if (!gone(i, 1)) { g.strokeStyle = tone(c[1], 0.1, 0.9); g.lineWidth = w * 0.62; g.beginPath(); g.moveTo(m[0], m[1]); g.lineTo(b[0], b[1]); g.stroke(); } }
    const draw1 = (k, back) => { const col = k ? P.dnaB : P.dnaA; for (let i = 0; i < n; i++) { const a = pt(i, k), b = pt(i + 1, k), z = (a[2] + b[2]) / 2; if ((z < 0) !== back || gone(i, k) || gone(i + 1, k)) continue; const mid = i / n < 0.5 && (i + 1) / n >= 0.5 && hurt > 0.02; if (mid) continue; [[w * 1.25, tone(col, back ? -0.55 : -0.35)], [w * 0.95, tone(col, back ? -0.3 : 0.1)], [w * 0.3, tone(col, back ? 0 : 0.65)]].forEach((q, j) => { g.strokeStyle = q[1]; g.lineWidth = q[0]; g.beginPath(); g.moveTo(a[0], a[1] - j * 0.8); g.lineTo(b[0], b[1] - j * 0.8); g.stroke(); }); } };
    draw1(0, true); draw1(1, true); draw1(0, false); draw1(1, false); g.restore();
  }
  function checkTab(box, K) {
    let i = 0, state = 'ask', fix = 0, gateK = 0, had = false, out = 0; const done = [];
    lead(K, box, 'أنت نقطة الفحص: كبر المشهد، وابحث عن خلل، ثم قرر مصير الدورة.');
    const show = quests(K, box, CHECKS.map((c, k) => k + 1 + ' ' + c.short)), cv = K.canvas(box, { height: 334, alt: '', draw: draw }), ask = question(K, box);
    const bar = K.row(box), pass = wide(K.button(bar, 'اسمح بالمرور', () => act('pass'))), stop = wide(K.button(bar, 'أوقف الدورة', () => act('stop'))), go = wide(K.button(bar, 'الخلية التالية', next, { primary: true })), say = K.feedback(box);
    function act(v) { had = true; const r = judge(i, v); if (r.ok) { state = CHECKS[i].bad ? 'stopped' : 'passed'; done[i] = 1; if (K.reduced()) { fix = CHECKS[i].fix ? 1 : 0; gateK = 1; out = 1; } } else state = CHECKS[i].bad ? 'slip' : 'ask'; say(r.text, r.ok ? 'ok' : 'bad'); sync(); refocus(bar, had); cv.redraw(); }
    function next() { if (i >= CHECKS.length - 1) { i = 0; done.length = 0; } else i++; state = 'ask'; fix = 0; gateK = 0; out = 0; say(CHECKS[i].look, ''); sync(); refocus(bar, had); cv.redraw(); }
    function sync() { show(done); const c = CHECKS[i], solved = done[i]; pass.style.display = stop.style.display = solved ? 'none' : ''; go.style.display = solved ? '' : 'none'; go.textContent = i === CHECKS.length - 1 ? 'أعد الفحص من البداية' : 'الخلية التالية'; ask.textContent = 'الخلية ' + (i + 1) + ' من ' + CHECKS.length + '، نقطة الفحص: ' + c.where;
      cv.setAlt('حلقة دورة الخلية متوقفة عند نقطة فحص ' + c.where + '، وعدسة تكبر المشهد: ' + ({ dna: c.bad ? 'سلسلتا DNA فيهما انقطاع في الوسط.' : 'سلسلتا DNA متصلتان.', copy: 'نسختان من DNA في إحداهما جزء ناقص.', sister: 'كروموسومات لكل منها كروماتيدان متطابقان.', spindle: c.bad ? 'خيوط مغزلية وكروموسوم لا يرتبط بأي خيط.' : 'كل كروموسوم مرتبط بخيوط من القطبين.' })[c.view]); }
    function draw(g, w, h, t, dt, C) {
      const c = CHECKS[i], P = PAL[C.theme], cx = w / 2, cy = h / 2, R = Math.min(w, h) / 2 - 27, W = 21; if (dt) { const e = 1 - Math.exp(-dt * 2); gateK += ((state === 'stopped' ? 1 : 0) - gateK) * e * 2; if (state === 'stopped' && c.fix) fix = Math.min(1, fix + dt / 1.8); if (state === 'passed') out = Math.min(1, out + dt / 1.6); }
      backdrop(g, w, h, P, t, C); const ph = c.at + (state === 'passed' ? smooth(out) * 0.45 : 0); ring(g, K, C, P, cx, cy, R, W, ph);
      /* نقاط الفحص الأربع */
      [0.97, 1.55, 2.6, 3.45].forEach(p => { const a = angle(p), me = Math.abs(p - c.at) < 0.01, x = cx + cos(a) * (R + W / 2 + 6), y = cy + sin(a) * (R + W / 2 + 6); ball(g, x, y, me ? 5.5 : 4, me ? (state === 'stopped' ? C.red : state === 'passed' ? C.green : C.amber) : P.cdk, 1); });
      /* العدسة */
      const L = R - W / 2 - 11; g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 14; const bg = g.createRadialGradient(cx - L * 0.3, cy - L * 0.4, 4, cx, cy, L); const inM = c.view === 'spindle', tint = inM ? P.G1 : P.nucleus; bg.addColorStop(0, C.theme === 'dark' ? tone(tint, -0.45) : tone(tint, 0.82)); bg.addColorStop(1, C.theme === 'dark' ? tone(tint, -0.8) : tone(tint, 0.55)); g.fillStyle = bg; circle(g, cx, cy, L); g.fill(); g.restore();
      g.save(); circle(g, cx, cy, L - 1); g.clip(); for (let q = 0; q < 20; q++) { g.fillStyle = tone(tint, 0.4, 0.13); circle(g, cx + (hash(q) - 0.5) * L * 2 + 3 * sin(t * 0.4 + q), cy + (hash(q + 50) - 0.5) * L * 2, 2 + 5 * hash(q + 9)); g.fill(); }
      const bad = c.bad ? 1 - smooth(fix) : 0, reveal = state === 'slip' || state === 'stopped' && bad > 0.02;
      const spot = (x, y, r) => { if (!reveal) return; g.strokeStyle = tone(C.red, 0, 0.6 + 0.4 * sin(t * 4)); g.lineWidth = 2.6; g.setLineDash([6, 5]); circle(g, x, y, r); g.stroke(); g.setLineDash([]); };
      if (c.view === 'dna') { helix(g, cx, cy, L * 2.15, L * 0.24, -0.42, t, P, { hurt: bad }); spot(cx, cy, L * 0.42); }
      if (c.view === 'copy') { helix(g, cx - L * 0.64, cy, L * 0.8, L * 0.15, 0, t, P, {}); helix(g, cx + L * 0.32, cy - L * 0.36, L * 1.28, L * 0.145, -0.36, t, P, {}); helix(g, cx + L * 0.32, cy + L * 0.36, L * 1.28, L * 0.145, 0.36, t, P, { miss: bad }); ball(g, cx - L * 0.26, cy, L * 0.13, P.cdk, 0.95); spot(cx + L * 0.4, cy + L * 0.4, L * 0.32); }
      if (c.view === 'sister') [[-0.42, -0.2, P.chrA, 0.33], [0.2, -0.36, P.chrB, 0.27], [-0.12, 0.42, P.chrB, 0.27], [0.5, 0.22, P.chrA, 0.33]].forEach((q, k) => chromo(g, cx + q[0] * L + 2 * sin(t * 0.7 + k), cy + q[1] * L + 2 * cos(t * 0.6 + k), L * q[3] * 0.85, q[2], 1));
      if (c.view === 'spindle') { const pole = L * 0.8, div = state === 'passed' ? smooth(out) : 0; const at = k => { const loose = k === 2 && bad > 0.02; return [cx + (loose ? L * 0.27 : 0), cy + (k - 1.5) * L * 0.4 + (loose ? L * 0.02 : 0), loose]; };
        for (let k = 0; k < 4; k++) { const p = at(k); if (p[2]) { [-1, 1].forEach(s => { g.strokeStyle = tone(P.fibre, 0.05, 0.9); g.lineWidth = 2; g.beginPath(); g.moveTo(cx + s * pole, cy); g.quadraticCurveTo(cx + s * L * 0.7, cy + L * 0.13, cx + s * L * 0.56, cy + (s < 0 ? 0.24 : -0.02) * L); g.stroke(); }); continue; } [-1, 1].forEach(s => [-1.5, 1.5].forEach(o => { g.strokeStyle = tone(P.fibre, 0.05, 0.95); g.lineWidth = 1.8; g.beginPath(); g.moveTo(cx + s * pole, cy + o); g.quadraticCurveTo(cx + s * pole * 0.45, mix(cy, p[1], 0.85) + o, p[0] + s * (4 + div * L * 0.36), p[1] + o); g.stroke(); })); }
        [-1, 1].forEach(s => { glow(g, cx + s * pole, cy, L * 0.22, P.fibre, 0.6); ball(g, cx + s * pole, cy, L * 0.07, P.fibre, 1); }); for (let k = 0; k < 4; k++) { const p = at(k), cl = k % 2 ? P.chrB : P.chrA; if (div > 0.02) [-1, 1].forEach(s => chromo(g, cx + s * (4 + div * L * 0.36), p[1], L * 0.14, cl, 1, s)); else chromo(g, p[0] + (p[2] ? 3 * sin(t * 1.3) : 0), p[1], L * 0.15, cl, 1); } if (bad) { const p = at(2); spot(p[0], p[1], L * 0.27); } }
      g.restore(); g.strokeStyle = C.theme === 'dark' ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.95)'; g.lineWidth = 3; circle(g, cx, cy, L); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, L - 7, -2.5, -1.7); g.stroke();
      /* موقع الخلية على الحلقة والبوابة */
      const a = angle(ph), px = cx + cos(a) * R, py = cy + sin(a) * R; glow(g, px, py, 26, state === 'stopped' ? C.red : C.amber, 0.7); ball(g, px, py, 9, '#ffffff', 1); ball(g, px, py, 4.4, P.nucleus, 1);
      if (gateK > 0.02) { const b = angle(c.at + 0.12), q = W * 0.95 * smooth(gateK); capsule(g, cx + cos(b) * (R - q), cy + sin(b) * (R - q), cx + cos(b) * (R + q), cy + sin(b) * (R + q), 7, '#e2445f', 1); }
      const lab = state === 'stopped' ? (c.fix ? (fix < 1 ? 'توقفت: يجري الإصلاح' : 'أصلح التلف') : 'توقفت الدورة') : state === 'passed' ? 'مرت بسلام' : state === 'slip' ? 'خلل لم يكشف' : ({ dna: 'DNA', copy: 'DNA أثناء النسخ', sister: 'كروموسومات', spindle: 'خيوط مغزلية' })[c.view]; chip(g, K, C, lab, cx, cy + L - 13, state === 'slip' || state === 'stopped' && fix < 1 ? C.red : state === 'ask' ? P.cdk : C.green, { size: 12 });
    }
    K.conclusion(box, 'تتابع نقاط السيطرة دورة الخلية، ويمكن أن توقفها إذا حدث خطأ ما.', 184); K.sketch(box); say(CHECKS[0].look, ''); sync();
  }

  /* ===================== 7-3 التبويب 3: مصير الخلية المتغيرة ===================== */
  function fateTab(box, K) {
    const o = { repair: true, death: true, many: false }, found = {}, order = ['fixed', 'removed', 'changed', 'cancer']; let T = tissue(), run = false, ended = false, had = false;
    lead(K, box, 'في النسيج خلية تلف DNA فيها. غير الظروف، واكتشف مصائرها الأربعة.');
    const show = quests(K, box, order.map(k => FATES[k].short)), cv = K.canvas(box, { height: 288, alt: '', draw: draw }), gr = grid(K, box, 'ظروف الخلية', 1);
    const DEF = [['repair', 'نظام إصلاح DNA', 'يعمل', 'فشل'], ['death', 'الموت المبرمج', 'يعمل', 'لا يحدث'], ['many', 'تغيرات DNA', 'أكثر من تغير', 'تغير واحد']];
    const bs = DEF.map(d => { const b = K.h('button', { type: 'button', class: 'lab22-btn', style: 'display:flex;justify-content:space-between;align-items:center;gap:8px', onclick: () => { o[d[0]] = !o[d[0]]; clear(); } }), s = K.h('strong', {}); b.appendChild(K.h('span', { text: d[1] })); b.appendChild(s); gr.appendChild(b); return () => { const v = o[d[0]], good = d[0] === 'many' ? !v : v; s.textContent = (v ? d[2] : d[3]) + ' ⇄'; s.style.color = good ? 'var(--ui-ok)' : 'var(--ui-bad)'; }; });
    const go = K.button(box, 'مرر الزمن', start, { primary: true }), say = K.feedback(box);
    function clear() { T = tissue(); run = ended = false; go.disabled = false; bs.forEach(f => f()); say('ماذا تتوقع أن يحدث للخلية المتوهجة؟ مرر الزمن لترى.', ''); cv.setAlt('نسيج من خلايا طبيعية متراصة، في وسطه خلية تلف DNA فيها.'); cv.redraw(); }
    function start() { had = true; T = tissue(); run = true; ended = false; go.disabled = true; say('تمر الدورات الخلوية…', ''); if (K.reduced()) { for (let i = 0; i < RUNTIME * 30; i++) stepTissue(T, 1 / 30, fate(o)); finish(); } cv.redraw(); }
    function finish() { if (ended) return; run = false; ended = true; go.disabled = false; const f = fate(o), first = !found[f]; found[f] = 1; show(order.map(k => found[k])); const n = order.filter(k => found[k]).length; say(FATES[f].text + (n === 4 && first ? ' اكتشفت المصائر الأربعة.' : ''), f === 'fixed' || f === 'removed' ? 'ok' : 'bad'); cv.setAlt('نسيج بعد مرور الزمن. ' + FATES[f].text); if (had) go.focus({ preventScroll: true }); }
    function draw(g, w, h, t, dt, C) {
      const f = fate(o); if (run && dt) { stepTissue(T, dt, f); if (T.t >= RUNTIME) setTimeout(finish, 0); }
      const P = PAL[C.theme], A = T.cells, u = Math.max(w / (TW - 0.55), h / (TH - 0.7)), ox = w / 2 - TW / 2 * u, oy = h / 2 - TH / 2 * u; g.fillStyle = C.theme === 'dark' ? '#2a1420' : '#f3cfc6'; g.fillRect(0, 0, w, h);
      const N = 20, shape = c => { const near = A.filter(b => b !== c && Math.abs(b.x - c.x) < 1.5 && Math.abs(b.y - c.y) < 1.5), odd = c.kind === 'cancer' || c.kind === 'changed', pts = []; for (let i = 0; i < N; i++) { const a = i / N * TAU, ca = cos(a), sa = sin(a); let r = 0.64 * c.s * (odd ? 1 + 0.1 * sin(a * 3 + c.id) : 1); near.forEach(b => { const dx = b.x - c.x, dy = b.y - c.y, d = Math.hypot(dx, dy) || 0.01, k = (dx * ca + dy * sa) / d; if (k > 0.05) r = Math.min(r, d * c.s / (c.s + b.s) / k - 0.025); }); r = Math.max(0.06, r); pts.push([ox + (c.x + ca * r) * u, oy + (c.y + sa * r) * u]); } return pts; };
      A.forEach(c => {
        const x = ox + c.x * u, y = oy + c.y * u, cancer = c.kind === 'cancer', hit = c.kind === 'hit', ch = c.kind === 'changed', col = cancer ? P.bad : ch ? '#b57fc0' : P.body, pts = shape(c), r = 0.6 * u * c.s, q = g.createRadialGradient(x - r * 0.3, y - r * 0.35, 1, x, y, r * 1.1); q.addColorStop(0, tone(col, 0.5)); q.addColorStop(0.6, tone(col, 0.04)); q.addColorStop(1, tone(col, -0.34)); blob(g, pts); g.fillStyle = q; g.fill(); g.strokeStyle = tone(col, 0.35, 0.8); g.lineWidth = 1.3; g.stroke();
        if (hit) { glow(g, x, y, u * 0.95, '#ffd34d', 0.55 + 0.25 * sin(t * 3)); }
        /* النواة: منتظمة في الطبيعية، كبيرة غير منتظمة في السرطانية */
        const nr = 0.21 * u * Math.pow(c.s, 0.8) * (cancer ? 1.42 : 1), nx = x + sin(c.id) * u * 0.03, ny = y + cos(c.id * 2) * u * 0.03, np = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, z = nr * (cancer || ch ? 1 + 0.24 * sin(a * 2 + c.id) + 0.13 * sin(a * 3 + c.id * 2) : 1); np.push([nx + cos(a) * z, ny + sin(a) * z]); } const nq = g.createRadialGradient(nx - nr * 0.3, ny - nr * 0.3, 1, nx, ny, nr * 1.2), nc = cancer ? '#4a2191' : P.bodyN; nq.addColorStop(0, tone(nc, 0.4)); nq.addColorStop(1, tone(nc, -0.4)); g.fillStyle = nq; blob(g, np); g.fill(); g.fillStyle = tone(nc, -0.6, 0.7); circle(g, nx + nr * 0.2, ny, nr * 0.2); g.fill();
        if (hit || ch || (cancer && c.id === T.seed)) for (let i = 0; i < (o.many ? 3 : 1); i++) { const a = i * 2.1 + 0.6, z = o.many ? nr * 0.6 : 0, X = nx + cos(a) * z, Y = ny + sin(a) * z; g.strokeStyle = '#fff3b0'; g.lineWidth = 2.1; g.lineJoin = 'round'; g.beginPath(); g.moveTo(X + 2, Y - 5.5); g.lineTo(X - 2, Y); g.lineTo(X + 2, Y); g.lineTo(X - 2, Y + 5.5); g.stroke(); }
        if (f === 'fixed' && c.id === T.seed && T.t > 0.9 && T.t < 3.2) { const k = (T.t - 0.9) / 2.3; g.strokeStyle = tone('#4fe3a6', 0.2, sin(k * Math.PI)); g.lineWidth = 3; circle(g, x, y, u * (0.25 + 0.5 * k)); g.stroke(); for (let i = 0; i < 4; i++) ball(g, x + cos(i * 1.57 + t * 2) * u * 0.34, y + sin(i * 1.57 + t * 2) * u * 0.34, 3.6, '#4fe3a6', sin(k * Math.PI)); }
        if (f === 'removed' && c.id === T.seed && T.t > 1.4) for (let i = 0; i < 7; i++) ball(g, x + cos(i * 0.9 + t * 0.4) * u * 0.34, y + sin(i * 0.9 + t * 0.4) * u * 0.34, (1 - c.s) * 4, P.bodyN, 0.7);
      });
      const v = g.createRadialGradient(w / 2, h / 2, h * 0.45, w / 2, h / 2, w * 0.62); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, C.theme === 'dark' ? 'rgba(10,4,14,.5)' : 'rgba(120,60,60,.16)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
      const s = A.find(c => c.id === T.seed), late = T.t > 5; if (f === 'cancer' && late) { chip(g, K, C, 'خلايا سرطانية', w / 2, h / 2, P.bad, { size: 12.5 }); chip(g, K, C, 'خلايا طبيعية', w * 0.86, 20, P.body, { w: w, size: 12 }); } else if (s && T.t < 6) chip(g, K, C, T.t < 1 ? 'خلية تلف DNA فيها' : f === 'fixed' ? (T.t < 2 ? 'إصلاح DNA' : 'خلية سليمة') : f === 'removed' ? 'تنكمش وتتقلص' : f === 'changed' ? 'تغير واحد باق' : 'تنقسم بلا تنظيم', ox + s.x * u, oy + s.y * u - u * 0.78, s.kind === 'normal' ? C.green : '#e0a800', { w: w, size: 12 }); else if (f === 'removed' && T.healed) chip(g, K, C, 'عوضت الخلية', w / 2, h / 2 - u * 0.8, C.green, { size: 12 }); else if (f === 'changed' && s) chip(g, K, C, 'خلية غير طبيعية', ox + s.x * u, oy + s.y * u - u * 0.78, '#b57fc0', { size: 12 }); else if (f === 'fixed') chip(g, K, C, 'نسيج سليم', w / 2, h / 2 - u * 0.78, C.green, { size: 12 });
    }
    K.conclusion(box, 'السرطان هو نمو الخلايا وانقسامها بشكل غير منتظم، أي فشل في تنظيم دورة الخلية.', 184); K.sketch(box); clear();
  }

  /* ===================== 7-3 التبويب 4: موت الخلية المبرمج ===================== */
  function deathTab(box, K) {
    let place = 'hand', on = true, p = 0, run = false, had = false; const done = {};
    lead(K, box, 'اجعل خلايا محددة تموت في وقتها أو امنع موتها، وقارن النتيجة.');
    const show = quests(K, box, RESULTS.map(r => r.short)), cv = K.canvas(box, { height: 306, alt: '', draw: draw });
    const a = K.choice(box, { label: 'المثال', options: PLACES, value: place, onChange: v => { place = v; intro(); } }), b = K.choice(box, { label: 'موت الخلية المبرمج', options: [{ value: true, label: 'يحدث' }, { value: false, label: 'لا يحدث' }], value: on, onChange: v => { on = v; intro(); } }); a.buttons.concat(b.buttons).forEach(wide);
    const go = K.button(box, 'مرر الزمن', () => { had = true; p = 0; run = true; go.disabled = true; say('يمر الزمن…', ''); if (K.reduced()) { p = 1; finish(); } cv.redraw(); }, { primary: true });
    const sl = K.slider(box, { label: 'الزمن', min: 0, max: 100, step: 5, value: 0, format: v => v === 0 ? 'البداية' : v >= 100 ? 'النهاية' : 'يمر', onInput: v => { p = v / 100; run = false; go.disabled = false; if (v >= 100) finish(); cv.redraw(); } }), say = K.feedback(box);
    const alt = () => cv.setAlt((place === 'hand' ? 'يد تنمو وبين أصابعها نسيج من الخلايا. ' : 'غصن خريفي بأوراقه، وعدسة تكبر خلايا قاعدة الورقة. ') + (p >= 1 ? resultOf(place, on).text : 'الزمن في بدايته.'));
    function finish() { p = 1; run = false; go.disabled = false; sl.set(100); const r = resultOf(place, on); done[r.key] = 1; show(RESULTS.map(q => done[q.key])); say(r.text + (RESULTS.every(q => done[q.key]) ? ' أكملت المقارنات الأربع.' : ''), on ? 'ok' : ''); alt(); if (had) go.focus({ preventScroll: true }); }
    function intro() { p = 0; run = false; go.disabled = false; sl.set(0); say(place === 'hand' ? 'تحتل خلايا كثيرة الفراغات بين الأصابع في بداية نمو اليد. ماذا سيحدث لها؟' : 'حل الخريف. ماذا سيحدث للأوراق على الغصن؟', ''); alt(); cv.redraw(); }
    /* خلية تنكمش داخل عدسة */
    function lens(g, K, C, P, x, y, r, col, k, t, dead) { g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 10; g.fillStyle = C.theme === 'dark' ? '#0e2430' : '#f6fbfb'; circle(g, x, y, r); g.fill(); g.restore(); g.save(); circle(g, x, y, r - 1); g.clip(); const s = r * 0.72 * mix(0.4, 1, k), pts = []; for (let i = 0; i < 26; i++) { const q = i / 26 * TAU, z = s * (1 + (1 - k) * (0.12 * sin(q * 5 + 1) + 0.07 * sin(q * 8)) + 0.02 * sin(q * 3 + t)); pts.push([x + cos(q) * z, y + sin(q) * z]); } const q = g.createRadialGradient(x - s * 0.3, y - s * 0.4, 1, x, y, s * 1.1); q.addColorStop(0, tone(col, 0.55)); q.addColorStop(1, tone(col, -0.35 - 0.2 * (1 - k))); blob(g, pts); g.fillStyle = q; g.fill(); g.strokeStyle = tone(col, 0.5); g.lineWidth = 1.6; g.stroke(); ball(g, x, y, s * mix(0.3, 0.42, k), P.bodyN, 1); if (k < 0.9) for (let i = 0; i < 6; i++) ball(g, x + cos(i * 1.05 + 0.4) * mix(s * 1.5, s, k), y + sin(i * 1.05 + 0.4) * mix(s * 1.5, s, k), (1 - k) * r * 0.1, col, 0.9); g.restore(); g.strokeStyle = dead ? C.amber : C.muted; g.lineWidth = 2.5; circle(g, x, y, r); g.stroke(); }
    function draw(g, w, h, t, dt, C) { if (run && dt) { p = Math.min(1, p + dt / 6); const v = Math.round(p * 20) * 5; if (+sl.input.value !== v) sl.set(v); if (p >= 1) { run = false; setTimeout(finish, 0); } } const P = PAL[C.theme]; backdrop(g, w, h, P, t, C); (place === 'hand' ? hand : branch)(g, w, h, t, C, P); }
    function hand(g, w, h, t, C, P) {
      const S = Math.min(1.12, w / 330), cx = w / 2 + 24 * S, by = h - 8, X = v => cx + v * S, Y = v => by - v * S, grow = 1 + 0.05 * p, sep = on ? seg(p, 0.35, 1) : 0;
      /* الأصابع: قاعدة وطرف ونصف سمك */
      const F = [[-62, 82, -112, 142, 17], [-41, 128, -64, 222, 16], [-12, 138, -16, 246, 16.5], [18, 134, 31, 232, 16], [45, 118, 74, 194, 14.5]].map(f => { const k = 0.94 + 0.06 * sep; return [f[0], f[1], f[0] + (f[2] - f[0]) * grow * k, f[1] + (f[3] - f[1]) * grow * k, f[4]]; });
      const dist = (x, y, f) => { const dx = f[2] - f[0], dy = f[3] - f[1], q = clamp(((x - f[0]) * dx + (y - f[1]) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(x - f[0] - dx * q, y - f[1] - dy * q); };
      const skin = P.skin, shade = [[1, tone(skin, -0.38)], [0.93, tone(skin, -0.1)], [0.7, tone(skin, 0.1)], [0.34, tone(skin, 0.3)]];
      /* نسيج ما بين الأصابع: خلايا في رباعي كل إصبعين متجاورين */
      const web = []; for (let i = 0; i < 4; i++) { const a = F[i], b = F[i + 1], A = [[a[0], a[1]], [b[0], b[1]], [mix(a[0], a[2], 0.97), mix(a[1], a[3], 0.97)], [mix(b[0], b[2], 0.97), mix(b[1], b[3], 0.97)]]; for (let r = 0; r < 13; r++) for (let c = 0; c <= 8; c++) { const v = r / 12, q = (c + (r % 2) * 0.5) / 8, x = mix(mix(A[0][0], A[1][0], q), mix(A[2][0], A[3][0], q), v), y = mix(mix(A[0][1], A[1][1], q), mix(A[2][1], A[3][1], q), v) - 9 * sin(q * Math.PI) * v; if (Math.min(dist(x, y, a) - a[4], dist(x, y, b) - b[4]) > -6) web.push([x, y, 1 - v * 0.8 + 0.2 * hash(i * 99 + r * 9 + c) - 0.1, i * 99 + r * 9 + c]); } }
      const alive = web.map(q => shrink(p, clamp(1 - q[2], 0, 1), on));
      g.save(); g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 8; g.shadowOffsetY = 3; web.forEach((q, i) => { if (alive[i] > 0.02) { g.fillStyle = tone(skin, -0.42, Math.min(1, alive[i] * 1.6)); circle(g, X(q[0]), Y(q[1]), 8.6 * S * alive[i]); g.fill(); } }); g.restore();
      web.forEach((q, i) => { const k = alive[i]; if (k > 0.03) { const r = 7.6 * S * mix(0.35, 1, k), x = X(q[0]), y = Y(q[1]) + (1 - k) * 3; ball(g, x, y, r, k < 0.97 ? '#c97a58' : '#e39a7c', Math.min(1, k * 2)); ball(g, x, y, r * 0.38, P.bodyN, Math.min(1, k * 2)); } });
      /* راحة اليد والأصابع بطبقات تظليل */
      const palm = k => { const m = (1 - k) * 34; blob(g, [[-52 + m, -30], [-58 + m, 20], [-74 + m, 62], [-70 + m, 92 - m * 0.4], [-52 + m * 0.7, 128 - m], [-12, 146 - m], [28, 142 - m], [55 - m * 0.8, 122 - m * 0.8], [59 - m, 80], [48 - m, 20], [44 - m, -30]].map(q => [X(q[0]), Y(q[1])])); };
      g.lineCap = 'round'; g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 12; g.shadowOffsetY = 4; g.fillStyle = shade[0][1]; palm(1); g.fill(); g.restore();
      shade.forEach((s, i) => { F.forEach(f => { g.strokeStyle = s[1]; g.lineWidth = f[4] * 2 * s[0] * S; g.beginPath(); g.moveTo(X(f[0]), Y(f[1])); g.lineTo(X(f[2]) - i * 0.9, Y(f[3]) - i * 0.4); g.stroke(); }); g.fillStyle = s[1]; palm(mix(1, s[0], 0.8)); g.fill(); });
      /* أظافر وثنيات */
      F.forEach((f, i) => { const a = Math.atan2(-(f[3] - f[1]), f[2] - f[0]); g.save(); g.translate(X(f[2]), Y(f[3])); g.rotate(a); g.fillStyle = tone(skin, 0.62, 0.8); g.beginPath(); g.ellipse(4 * S, 0, 7 * S, 6 * S, 0, 0, TAU); g.fill(); g.restore(); if (i) [0.42, 0.7].forEach(q => { const x = X(mix(f[0], f[2], q)), y = Y(mix(f[1], f[3], q)); g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = tone(skin, -0.35, 0.45); g.lineWidth = 1.3; g.beginPath(); g.arc(-6 * S, 0, 9 * S, -0.75, 0.75); g.stroke(); g.restore(); }); });
      const k = shrink(p, 0.4, on), lx = 46, ly = h - 58; g.strokeStyle = C.line; g.lineWidth = 1.4; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(lx + 20, ly - 34); g.lineTo(X((F[0][0] + F[1][0]) / 2 - 12), Y(138)); g.stroke(); g.setLineDash([]); lens(g, K, C, P, lx, ly, 38, '#e39a7c', k, t, on && k < 0.99); chip(g, K, C, k < 0.05 ? 'تقلصت' : k < 0.97 ? 'تنكمش' : 'خلية حية', lx, ly + 44, on && k < 0.97 ? C.amber : C.green, { w: w, size: 11.5 });
      chip(g, K, C, p < 0.3 || !on ? 'خلايا في الفراغات' : p > 0.85 ? 'أصابع منفصلة' : 'تموت خلايا الفراغات', w - 60, 18, p > 0.3 && on ? C.amber : P.skin, { w: w, size: 12 });
    }
    function leaf(g, x, y, s, rot, col, a) { g.save(); g.globalAlpha *= a === undefined ? 1 : a; g.translate(x, y); g.rotate(rot); g.scale(s, s); g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 7; g.shadowOffsetY = 4; capsule(g, 0, 0, 0, 16, 3.4, '#8a5a2c', 1); const q = g.createLinearGradient(-22, 14, 22, 70); q.addColorStop(0, tone(col, 0.42)); q.addColorStop(0.5, col); q.addColorStop(1, tone(col, -0.42)); g.fillStyle = q; g.beginPath(); g.moveTo(0, 14); g.bezierCurveTo(28, 20, 30, 50, 0, 78); g.bezierCurveTo(-30, 50, -28, 20, 0, 14); g.fill(); g.shadowColor = 'transparent'; g.strokeStyle = tone(col, -0.4, 0.75); g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, 14); g.lineTo(0, 74); g.stroke(); g.lineWidth = 1; for (let i = 0; i < 5; i++) { const yy = 24 + i * 9, l = 17 - Math.abs(i - 1.5) * 2.6; g.beginPath(); g.moveTo(0, yy); g.quadraticCurveTo(l * 0.6, yy + 3, l, yy + 10); g.moveTo(0, yy); g.quadraticCurveTo(-l * 0.6, yy + 3, -l, yy + 10); g.stroke(); } g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-6, 22); g.quadraticCurveTo(-21, 36, -10, 58); g.stroke(); g.restore(); }
    function branch(g, w, h, t, C, P) {
      const Q = u => [mix(w + 14, w * 0.3, u), 66 - 30 * sin(u * 2.2) + 26 * u * u]; const gy = h - 12, q0 = g.createLinearGradient(0, h - 46, 0, h); q0.addColorStop(0, tone('#8a6a3c', 0, 0)); q0.addColorStop(1, tone('#8a6a3c', 0, C.theme === 'dark' ? 0.5 : 0.35)); g.fillStyle = q0; g.fillRect(0, h - 46, w, 46);
      const L = [[0.2, 0.9, 0.25, '#d9632a', 0.12], [0.42, 1.0, -0.12, P.leaf, 0.42], [0.64, 0.94, 0.16, '#e6a52c', 0.2], [0.84, 0.88, -0.2, '#cf5a30', 0.6], [0.99, 0.95, 0.42, '#e08b2e', 0.02]];
      const place1 = (l, i) => { const b = Q(l[0]), cut = shrink(p, l[4], on), fall = on ? seg(p, 0.4 + 0.45 * l[4], 0.7 + 0.45 * l[4]) : 0, sway = 0.05 * sin(t * 1.1 + i * 1.7) * (1 - fall); return { b: b, cut: cut, x: b[0] + sin(fall * 5 + i) * 24 * fall * (1 - fall * 0.3), y: mix(b[1] + 4, gy - 21 - (i % 2) * 5, fall * fall), r: l[2] + sway + fall * (i % 2 || !i ? 1.5 : -1.45) + 0.4 * sin(fall * 9) * (1 - fall), fall: fall }; };
      const at = L.map(place1); at.forEach((q, i) => { if (q.fall > 0) { const s = seg(q.fall, 0.5, 1); g.fillStyle = 'rgba(0,0,0,' + 0.22 * s + ')'; g.beginPath(); g.ellipse(q.x + (i % 2 || !i ? -32 : 32), gy - 4, 34, 6, 0, 0, TAU); g.fill(); } });
      [[15, -0.45], [11.5, -0.1], [6, 0.18], [2, 0.42]].forEach((s, j) => { for (let i = 0; i < 26; i++) { const a = Q(i / 25), b = Q((i + 1) / 25), th = s[0] * mix(1, 0.34, i / 25); g.strokeStyle = tone(P.bark, s[1]); g.lineWidth = th; g.lineCap = 'round'; g.beginPath(); g.moveTo(a[0], a[1] - j * 1.2); g.lineTo(b[0], b[1] - j * 1.2); g.stroke(); } });
      at.forEach((q, i) => { ball(g, q.b[0], q.b[1] + 5, 4.6, P.bark, 1); leaf(g, q.x, q.y, L[i][1] * Math.min(1.08, w / 340), q.r, L[i][3]); if (!q.fall) ball(g, q.b[0], q.b[1] + 8, 3.6 * mix(0.45, 1, q.cut), q.cut < 0.97 ? C.amber : '#9bc25a', 1); });
      const k = at[1].cut, lx = 50, ly = h - 66; g.strokeStyle = C.line; g.lineWidth = 1.4; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(lx + 30, ly - 30); g.lineTo(at[1].b[0] - 4, at[1].b[1] + 12); g.stroke(); g.setLineDash([]); lens(g, K, C, P, lx, ly, 40, '#9bc25a', k, t, on && k < 0.99); chip(g, K, C, k < 0.05 ? 'تقلصت' : k < 0.97 ? 'تنكمش' : 'خلية حية', lx, ly + 47, on && k < 0.97 ? C.amber : C.green, { w: w, size: 11.5 });
      chip(g, K, C, !on && p > 0.5 ? 'أوراق باقية' : on && p > 0.85 ? 'أوراق تسقط' : 'فصل الخريف', 58, 20, P.leaf, { w: w, size: 12 });
    }
    K.conclusion(box, 'تنكمش الخلايا التي تمر بعملية الموت المبرمج وتتقلص ضمن عملية منظمة، وتتم هذه العملية في جميع الخلايا الحيوانية والنباتية.', 186); K.sketch(box); intro();
  }

  /* ===================== التسجيل ===================== */
  window.BioLabs22.define('7-1', (el, K) => { const b = K.lab(el, { title: 'لماذا تبقى الخلية صغيرة؟', goal: 'اكتشف كيف تتغير نسبة مساحة السطح إلى الحجم حين تنمو الخلية، وأثر ذلك في وصول المواد.' }); K.tabs(b, [{ label: 'حاسبة النسبة', mount: x => ratioTab(x, K) }, { label: 'سباق الوصول', mount: x => raceTab(x, K) }]); });
  window.BioLabs22.define('7-3', (el, K) => { const b = K.lab(el, { title: 'من يتحكم في دورة الخلية؟', goal: 'شغل الدورة وافحصها، ثم اكتشف ما يحدث حين يفشل التنظيم.' }); K.tabs(b, [{ label: 'إشارات', mount: x => signalTab(x, K) }, { label: 'فحص', mount: x => checkTab(x, K) }, { label: 'سرطان', mount: x => fateTab(x, K) }, { label: 'موت مبرمج', mount: x => deathTab(x, K) }]); });
})();
