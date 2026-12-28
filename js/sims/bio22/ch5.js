/* =====================================================================
 * biology-ksa — js/sims/bio22/ch5.js — تجارب الفصل 5 «التكاثر والنمو في الإنسان»
 * 5-1: دورة الحيض (ص 134–135، والجدول 5-1): أيام الدورة 1–28، وتوقع الهرمونات، وأثر الإخصاب.
 * المنحنيات نوعية («رسم توضيحي»): الكتاب يذكر الأيام والاتجاهات ولا يذكر قيما للتركيز.
 * المنطق دوال خالصة تصدر إلى Node (tests/bio22-labs/ch5.js)، والرسم أسفلها للمتصفح فقط.
 * ===================================================================== */
(function () {
  'use strict';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k;
  const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const ramp = (x, a, b) => smooth((x - a) / (b - a));
  function rand(seed) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ---------- أطوار الدورة: الأيام كما في الجدول 5-1 ---------- */
  const DAYS = 28;
  const PHASES = [
    { id: 'flow', name: 'طور تدفق الطمث', short: 'الطمث', from: 1, to: 5 },
    { id: 'follicle', name: 'طور الحوصلة', short: 'الحوصلة', from: 6, to: 14 },
    { id: 'luteal', name: 'طور الجسم الأصفر', short: 'الجسم الأصفر', from: 15, to: 28 }
  ];
  const wrap = d => ((d - 1) % DAYS + DAYS) % DAYS + 1;
  const phaseOf = d => { const n = Math.floor(wrap(d) + 1e-9); return PHASES.find(p => n <= p.to); };

  /* ---------- المنحنيات: نقاط (اليوم، المستوى النسبي 0..1) بينها منحنى رتيب لا يتجاوزها ---------- */
  const KEYS = ['fsh', 'lh', 'est', 'prog'];
  const CURVE = {
    fsh: [[1, .2], [4, .5], [6, .42], [9, .2], [12, .17], [13, .33], [14, .26], [16, .12], [25, .12], [29, .2]],
    lh: [[1, .1], [4, .27], [6, .25], [9, .16], [11, .16], [12, .3], [13, 1], [14, .7], [15, .22], [17, .1], [26, .09], [29, .1]],
    est: [[1, .09], [4, .14], [6, .25], [9, .52], [11, .84], [12, .96], [13, .84], [14, .5], [15, .33], [18, .3], [22, .32], [25, .24], [28, .1], [29, .09]],
    prog: [[1, .05], [6, .05], [11, .1], [14, .15], [16, .42], [19, .8], [21, .93], [23, .88], [25, .58], [27, .17], [28, .07], [29, .05]],
    lining: [[1, .86], [2, .62], [4, .24], [5, .16], [6, .18], [10, .48], [14, .76], [18, .92], [22, 1], [26, .98], [28, .92], [29, .86]]
  };
  function pchip(P) {
    const n = P.length, h = [], s = [], m = [];
    for (let i = 0; i < n - 1; i++) { h.push(P[i + 1][0] - P[i][0]); s.push((P[i + 1][1] - P[i][1]) / h[i]); }
    for (let i = 0; i < n; i++) { const a = i ? s[i - 1] : s[n - 2], b = i < n - 1 ? s[i] : s[0]; m.push(a * b <= 0 ? 0 : 2 * a * b / (a + b)); }
    return x => {
      let i = 0; while (i < n - 2 && x > P[i + 1][0]) i++;
      const t = clamp((x - P[i][0]) / h[i], 0, 1), t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * P[i][1] + (t3 - 2 * t2 + t) * h[i] * m[i] + (3 * t2 - 2 * t3) * P[i + 1][1] + (t3 - t2) * h[i] * m[i + 1];
    };
  }
  const F = {}; Object.keys(CURVE).forEach(k => { F[k] = pchip(CURVE[k]); });
  /* مع الإخصاب: لا تنخفض مستويات الهرمونات ولا تنسلخ البطانة، فلا تبدأ دورة جديدة (ص 135) */
  const PREG = { fsh: .11, lh: .09, est: .34, prog: .95, lining: 1 }, SPLIT = 21;
  const level = (k, d, fert) => fert && d > SPLIT ? mix(F[k](SPLIT), PREG[k], ramp(d, SPLIT, SPLIT + 4)) : F[k](wrap(d));
  const word = v => v < .28 ? 'منخفض' : v < .6 ? 'متوسط' : 'مرتفع';
  const trend = (k, d, fert) => { const a = level(k, d + .5, fert) - level(k, d - .5, fert); return a > .035 ? 'up' : a < -.035 ? 'down' : 'flat'; };
  /* أثر هرموني المبيض في الغدة النخامية: '-' تغذية راجعة سلبية، '+' تحفيز إفراز LH قرابة اليوم 12 */
  function feedbackSign(d, fert) {
    if (fert && d > SPLIT) return '-';
    const n = Math.round(wrap(d)); return n >= 12 && n <= 13 ? '+' : (n >= 7 && n <= 11) || (n >= 16 && n <= 25) ? '-' : '';
  }
  const ovaryState = (d, fert) => { const n = Math.floor(wrap(d) + 1e-9); if (fert && d > SPLIT) return 'corpus'; return n <= 5 ? 'start' : n <= 13 ? 'grow' : n === 14 ? 'ovulation' : n <= 24 ? 'corpus' : 'fade'; };
  const liningState = (d, fert) => { const n = Math.floor(wrap(d) + 1e-9); if (fert && d > SPLIT) return 'kept'; return n <= 5 ? 'shed' : n <= 14 ? 'build' : 'thick'; };
  const OVARY = { start: 'حوصلات تنضج', grow: 'حوصلة تنمو', ovulation: 'إباضة', corpus: 'جسم أصفر نشط', fade: 'جسم أصفر يتحلل' };
  const LINING = { shed: 'تنسلخ', build: 'تزداد سمكا', thick: 'سميكة', kept: 'تبقى سميكة' };

  /* ---------- لماذا؟ جملة لكل فترة ---------- */
  const STORY = [
    [2, 'انخفض الإستروجين والبروجستيرون، فانفصلت الطبقة الخارجية من بطانة الرحم: بدأ تدفق الطمث.'],
    [5, 'الإستروجين منخفض، فتزيد الغدة النخامية إفراز FSH وLH لإنضاج القليل من الحوصلات.'],
    [8, 'خلايا الحوصلة تفرز الإستروجين، ويكون الرحم بطانة جديدة سميكة.'],
    [11, 'حوصلة واحدة تستمر في النمو. إستروجينها يبقي FSH وLH منخفضين: تغذية راجعة سلبية.'],
    [13, 'بلغ الإستروجين تركيزا مرتفعا، فحفز الغدة النخامية على إفراز كمية كبيرة من LH.'],
    [14, 'تسببت زيادة LH في تمزق الحوصلة وخروج البويضة: هذه هي الإباضة.'],
    [17, 'تحولت خلايا الحوصلة إلى الجسم الأصفر، وبدأ البروجستيرون يرتفع.'],
    [24, 'الجسم الأصفر يفرز كثيرا من البروجستيرون وقليلا من الإستروجين، فيبقى FSH وLH منخفضين ولا تنضج حوصلات جديدة.'],
    [28, 'يتحلل الجسم الأصفر، فينخفض البروجستيرون والإستروجين بحدة. ماذا سيحدث للبطانة؟']
  ];
  const story = d => STORY.find(s => Math.floor(wrap(d) + 1e-9) <= s[0])[1];
  /* مهمات التبويب الأول */
  const STOPS = [{ label: 'انسلاخ البطانة', at: d => d <= 5 }, { label: 'قفزة LH', at: d => d === 13 }, { label: 'الإباضة', at: d => d === 14 }, { label: 'قمة البروجستيرون', at: d => d >= 20 && d <= 22 }];

  /* ---------- التوقع: كل خيار يرسم منحناه، والصحيح وحده يوافق المنحنى ---------- */
  const ROUNDS = [
    { name: 'بداية الدورة', from: 1, to: 5, key: 'fsh', ask: 'الإستروجين منخفض في بداية الدورة. ماذا يحدث لإفراز FSH؟', ok: 0, opts: [
      { label: 'يزداد', key: 'fsh', end: .48 }, { label: 'يقل', key: 'fsh', end: .04, hint: 'لو قل FSH، فما الذي ينضج الحوصلات في المبيض؟' }, { label: 'لا يتغير', key: 'fsh', end: .2, hint: 'الإستروجين المنخفض لا يكبح الغدة النخامية. ماذا تفعل عندئذ؟' }],
      why: 'زادت الغدة النخامية إفراز FSH وLH لإنضاج القليل من الحوصلات (ص 134).' },
    { name: 'نمو الحوصلة', from: 6, to: 11, key: 'lh', ask: 'الحوصلة تنمو وتفرز الإستروجين. كيف يصبح تركيز LH؟', ok: 1, opts: [
      { label: 'يزداد مع نمو الحوصلة', key: 'lh', end: .72, hint: 'الإستروجين يؤثر في الغدة النخامية بتغذية راجعة سلبية: هل تزيد الإفراز أم تحد منه؟' }, { label: 'يبقى منخفضا', key: 'lh', end: .16 }, { label: 'يقفز فجأة', key: 'lh', end: 1, hint: 'القفزة تحتاج إلى تركيز مرتفع من الإستروجين، وهو لم يبلغه بعد.' }],
      why: 'الإستروجين يحافظ على تركيز FSH وLH منخفضا، وهذا مثال على التغذية الراجعة السلبية (ص 134).' },
    { name: 'اليوم 12', hit: 13, from: 12, to: 14, key: 'lh', ask: 'اليوم 12 تقريبا: الإستروجين مرتفع. ماذا يحدث لهرمون LH؟', ok: 0, opts: [
      { label: 'يقفز إلى كمية كبيرة', key: 'lh', end: 1 }, { label: 'يبقى كما هو', key: 'lh', end: .3, hint: 'الحوصلة ناضجة الآن. ما الذي سيسبب تمزقها؟' }, { label: 'ينخفض', key: 'lh', end: .04, hint: 'التركيز المرتفع من الإستروجين يحفز الغدة النخامية في هذا الوقت ولا يكبحها.' }],
      why: 'حفز الإستروجين المرتفع إفراز كمية كبيرة من LH، فتمزقت الحوصلة وحدثت الإباضة (ص 134).' },
    { name: 'بعد الإباضة', from: 15, to: 22, key: 'prog', ask: 'تكون الجسم الأصفر بعد الإباضة. أي هرمون سيرتفع كثيرا؟', ok: 2, opts: [
      { label: 'الإستروجين', key: 'est', end: .92, hint: 'الجسم الأصفر يفرز منه القليل فقط. ابحث عن هرمون المبيض الآخر.' }, { label: 'LH', key: 'lh', end: .9, hint: 'LH تفرزه الغدة النخامية، والجسم الأصفر يبقيه منخفضا.' }, { label: 'البروجستيرون', key: 'prog', end: .93 }],
      why: 'الجسم الأصفر يفرز كميات كبيرة من البروجستيرون وكمية قليلة من الإستروجين (ص 134).' },
    { name: 'نهاية الدورة', from: 23, to: 28, key: 'prog', ask: 'لم تخصب البويضة، ويتحلل الجسم الأصفر. ماذا يحدث للبروجستيرون؟', ok: 1, opts: [
      { label: 'يبقى مرتفعا', key: 'prog', end: .9, hint: 'من يفرز البروجستيرون الآن؟ وهل ما زال قادرا على إنتاجه؟' }, { label: 'ينخفض بحدة', key: 'prog', end: .06 }, { label: 'ينخفض قليلا', key: 'prog', end: .7, hint: 'الجسم الأصفر المتحلل لا يقدر على إنتاج الهرمون، فهل يكون الانخفاض بسيطا؟' }],
      why: 'انخفض البروجستيرون والإستروجين بحدة، وهذا يؤدي إلى انسلاخ بطانة الرحم وبدء دورة جديدة (ص 134).' }
  ];
  /* منحنى توقع الطالب من مستوى اليوم from إلى نهاية الخيار */
  /* hit: يوم القمة إن سبق نهاية الجولة، وبعده يتبع التوقع الصحيح شكل المنحنى */
  const guess = (r, o, d) => {
    const top = r.hit || r.to; if (d > top && r.opts[r.ok] === o) return o.end * level(o.key, d) / level(o.key, top);
    return mix(level(o.key, r.from), o.end, ramp(d, r.from, top));
  };
  /* الحالة: i الجولة، miss عدد الأخطاء فيها، first ما أصيب من أول مرة، solved */
  const game = () => ({ i: 0, miss: 0, first: 0, solved: false, pick: -1 });
  function answer(s, n) {
    if (s.solved || s.i >= ROUNDS.length) return s;
    const ok = ROUNDS[s.i].ok === n;
    return { i: s.i, miss: s.miss + (ok ? 0 : 1), first: s.first + (ok && !s.miss ? 1 : 0), solved: ok, pick: n };
  }
  const next = s => s.solved ? { i: s.i + 1, miss: 0, first: s.first, solved: false, pick: -1 } : s;

  /* ---------- الإخصاب: 15–33، وما بعد 28 دورة جديدة إن لم يحدث إخصاب ---------- */
  const FERT = { from: 15, to: 33 };
  const dayName = (d, fert) => d <= DAYS ? 'اليوم ' + d : fert ? 'بعد اليوم 28' : 'اليوم ' + (d - DAYS) + ' من دورة جديدة';
  function fertStory(d, fert) {
    if (d <= 20) return 'الجسم الأصفر يفرز البروجستيرون، والبطانة سميكة. حتى الآن لا فرق بين الحالتين.';
    if (fert) return d <= DAYS ? 'أخصبت البويضة: لا يضمحل الجسم الأصفر، ويبقى البروجستيرون مرتفعا.' : 'بقيت الهرمونات مرتفعة فلم تنسلخ البطانة، ولم تبدأ دورة حيض جديدة. ويزداد تدفق الدم إلى البطانة.';
    return d <= 24 ? 'لم يحدث إخصاب. راقب الجسم الأصفر في الأيام القادمة.' : d <= DAYS ? 'يتحلل الجسم الأصفر وينخفض البروجستيرون بحدة.' : 'انسلخت البطانة بعد انخفاض الهرمونات، وبدأ طور تدفق الطمث من دورة جديدة.';
  }

  const LOGIC = { DAYS, PHASES, KEYS, CURVE, wrap, phaseOf, level, word, trend, feedbackSign, ovaryState, liningState, OVARY, LINING, STORY, story, STOPS, ROUNDS, guess, game, answer, next, FERT, SPLIT, dayName, fertStory };
  if (typeof module !== 'undefined' && module.exports) module.exports = LOGIC;
  if (typeof window === 'undefined' || !window.BioLabs22) return;

  /* ===================== أدوات الرسم ===================== */
  const TAU = Math.PI * 2;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const css = (c, a) => 'rgba(' + c.map(v => Math.round(clamp(v, 0, 255))).join(',') + ',' + (a === undefined ? 1 : a) + ')';
  const tone = (h, k, a) => css(rgb(h).map(v => k > 0 ? mix(v, 255, k) : v * (1 + k)), a);
  const lin = (g, x0, y0, x1, y1, st) => { const q = g.createLinearGradient(x0, y0, x1, y1); st.forEach(s => q.addColorStop(s[0], s[1])); return q; };
  const rad = (g, x, y, r0, r1, st) => { const q = g.createRadialGradient(x, y, r0, x, y, r1); st.forEach(s => q.addColorStop(s[0], s[1])); return q; };
  const dot = (g, x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fill(); };
  function ball(g, x, y, r, col) { const q = g.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); q.addColorStop(0, tone(col, .7)); q.addColorStop(.45, col); q.addColorStop(1, tone(col, -.4)); dot(g, x, y, r, q); }
  function rr(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function curve(P, n) {   /* Bezier تكعيبي ← نقاط */
    const o = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t, f = k => u * u * u * P[0][k] + 3 * u * u * t * P[1][k] + 3 * u * t * t * P[2][k] + t * t * t * P[3][k]; o.push([f(0), f(1)]); } return o;
  }
  const at = (pts, f) => { const u = clamp(f, 0, 1) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(u)), k = u - i; return [mix(pts[i][0], pts[i + 1][0], k), mix(pts[i][1], pts[i + 1][1], k)]; };
  function vessel(g, pts, w, P) { g.lineCap = g.lineJoin = 'round'; [[w + 2.4, tone(P.vein, -.35, .55)], [w, tone(P.vein, 0, .6)], [w * .45, tone(P.vein, .45, .35)]].forEach(l => { g.strokeStyle = l[1]; g.lineWidth = l[0]; g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.stroke(); }); }
  const leader = (g, x, y, x2, y2, col) => { g.strokeStyle = col; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); dot(g, x2, y2, 2.1, col); };
  function touch(root) { root.querySelectorAll('button').forEach(b => { b.style.minHeight = '44px'; }); root.querySelectorAll('input[type=range]').forEach(i => { i.style.height = '44px'; }); }
  function quests(K, box, labels) {
    const r = K.row(box); r.setAttribute('role', 'list'); r.setAttribute('aria-label', 'المهمات');
    const put = (c, i, d) => { c.textContent = (d ? '✓ ' : i + 1 + ' ') + labels[i]; c.style.color = d ? 'var(--ui-ok)' : ''; c.style.borderColor = d ? 'var(--ui-ok)' : ''; c.style.borderStyle = d ? 'solid' : ''; };
    const cs = labels.map((l, i) => { const c = r.appendChild(K.h('span', { role: 'listitem', class: 'lab22-sketch', style: 'flex:1 1 auto;text-align:center;font-size:.8rem;padding:4px 8px;border-radius:10px' })); put(c, i, false); return c; });
    return done => cs.forEach((c, i) => put(c, i, done[i]));
  }

  const PAL = {
    dark: { fsh: '#4ade9b', lh: '#ffc24d', est: '#ff86b8', prog: '#62bdff', ovary: '#c78a9c', stroma: '#8d5268', fol: '#f4b7c6', fluid: '#ffe6ea', egg: '#ffd9a0', gran: '#e58aa6', yellow: '#f2c33c', gland: '#d99a86', vein: '#a33b52', lining: '#d9607a', deep: '#8e2b45', muscle: '#7d3145', sheen: '#ffb3c1', cav: '#1c1524' },
    light: { fsh: '#07835a', lh: '#b06a00', est: '#c5246f', prog: '#1769c2', ovary: '#e3b0bd', stroma: '#c98298', fol: '#f7c7d3', fluid: '#fff4f5', egg: '#f5be70', gran: '#d9708f', yellow: '#eeb922', gland: '#dda28f', vein: '#cf6a7e', lining: '#e8849a', deep: '#c04a66', muscle: '#b96a7d', sheen: '#fff0f3', cav: '#f6e9ee' }
  };
  const NAME = { fsh: 'FSH', lh: 'LH', est: 'الإستروجين', prog: 'البروجستيرون' };

  /* ===================== المشهد: الغدة النخامية ← المبيض ← بطانة الرحم =====================
   * صندوق افتراضي 320×300. كثافة الحبيبات تتبع مستوى الهرمون في اليوم d. */
  const VW = 320, VH = 300;
  const R0 = rand(11), REST = Array.from({ length: 15 }, (_, i) => { const a = 1.5 + i * .27 + R0() * .1; return [Math.cos(a) * (.8 + R0() * .06), Math.sin(a) * (.8 + R0() * .06), 2.6 + R0() * 1.4]; });
  const FIB = Array.from({ length: 26 }, () => [R0() * TAU, Math.sqrt(R0()) * .72, R0() * TAU, 6 + R0() * 9]);
  const SHED = Array.from({ length: 22 }, () => [R0(), R0(), R0(), R0()]);
  const BITS = Array.from({ length: 40 }, (_, i) => ({ u: (i * .618034) % 1, r: (i * .754878 + .13) % 1, o: R0() - .5 }));
  function stream(g, pts, t, v, col, w, sp, n, shift) {
    for (let i = 0; i < n; i++) { const b = BITS[(i + shift) % 40]; const a = clamp((v * 1.08 - b.r) * 8, 0, 1); if (a <= 0) continue; const f = (b.u + t * sp) % 1, p = at(pts, f), e = Math.min(1, f * 9, (1 - f) * 9) * a; g.globalAlpha = e; dot(g, p[0] + b.o * w, p[1] + b.o * w * .4, 4.6, tone(col, 0, .22)); ball(g, p[0] + b.o * w, p[1] + b.o * w * .4, 2.7, col); } g.globalAlpha = 1;
  }
  function follicle(g, x, y, r, P, ripe, open) {
    if (r < 1.5) return;
    g.save(); g.shadowColor = 'rgba(0,0,0,.28)'; g.shadowBlur = 6; dot(g, x, y, r, rad(g, x - r * .3, y - r * .35, r * .1, r * 1.05, [[0, tone(P.fol, .4)], [.7, P.fol], [1, tone(P.gran, -.25)]])); g.restore();
    const n = Math.round(r * 1.25) + 6, c = clamp(r * .085, .9, 2.4);
    for (let q = 0; q < (r > 13 ? 2 : 1); q++) for (let i = 0; i < n; i++) { const a = (i + q * .5) / n * TAU, d = r * (.9 - q * .14); dot(g, x + Math.cos(a) * d, y + Math.sin(a) * d, c, tone(P.gran, q ? .18 : -.05)); }
    const h = r * .7 * ripe; if (h > 2) { dot(g, x, y, h, rad(g, x - h * .3, y - h * .4, 0, h * 1.1, [[0, tone(P.fluid, .5)], [.6, P.fluid], [1, tone(P.gran, .25)]])); }
    if (open) return;
    const er = clamp(r * .27, 2.2, 8), ex = x - r * .36 * ripe, ey = y + r * .3 * ripe; egg(g, ex, ey, er, P);
  }
  function egg(g, x, y, r, P) {
    const n = 10; for (let i = 0; i < n; i++) { const a = i / n * TAU; dot(g, x + Math.cos(a) * r * 1.25, y + Math.sin(a) * r * 1.25, r * .3, tone(P.gran, .2)); }
    dot(g, x, y, r * 1.14, tone(P.fluid, .4, .9)); ball(g, x, y, r, P.egg); dot(g, x + r * .15, y + r * .1, r * .36, tone(P.deep, .1, .75));
  }
  function corpus(g, x, y, r, P, pale) {
    if (r < 1.5) return; const body = k => { g.beginPath(); for (let i = 0; i <= 44; i++) { const a = i / 44 * TAU, q = r * k * (1 + .07 * Math.sin(a * 7) + .03 * Math.sin(a * 3 + 1)); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); };
    const tint = (k, a) => css(rgb(P.yellow).map((v, i) => { const u = mix(v, rgb(P.fol)[i], pale * .8); return k > 0 ? mix(u, 255, k) : u * (1 + k); }), a);
    g.save(); g.shadowColor = tint(.1, .8 * (1 - pale)); g.shadowBlur = 14; body(1); g.fillStyle = rad(g, x - r * .3, y - r * .35, r * .08, r * 1.1, [[0, tint(.6)], [.5, tint(0)], [1, tint(-.38)]]); g.fill(); g.restore();
    g.strokeStyle = tint(-.35, .55); g.lineWidth = Math.max(.7, r * .05); for (let i = 0; i < 7; i++) { const a = (i + .5) / 7 * TAU; g.beginPath(); g.moveTo(x + Math.cos(a) * r * .95, y + Math.sin(a) * r * .95); g.quadraticCurveTo(x + Math.cos(a + .3) * r * .6, y + Math.sin(a + .3) * r * .6, x + Math.cos(a) * r * .32, y + Math.sin(a) * r * .32); g.stroke(); }
    for (let i = 0; i < 26; i++) { const a = i * 2.39996, q = Math.sqrt((i + 4) / 31) * r * .82; dot(g, x + Math.cos(a) * q, y + Math.sin(a) * q, r * .065, tint(i % 2 ? .5 : -.22, .7)); }
    dot(g, x, y, r * .24, tint(.35, .7));
  }
  const top0 = v => 276 - mix(6, 64, v);
  function lining(g, x0, x1, d, fert, t, P, C) {
    const v = level('lining', d, fert), base = 276, th = mix(6, 64, v), n = wrap(d), shed = fert && d > SPLIT ? 0 : n < 5.9 ? 1 - ramp(n, 4.6, 5.9) : n > 28.4 ? ramp(n, 28.4, 29) : 0;
    const top = x => base - th + 2.6 * Math.sin(x * .061 + 1) + 1.6 * Math.sin(x * .137) + shed * (4 * Math.sin(x * .19 + 2) + 2.6 * Math.sin(x * .43));
    /* عضلة جدار الرحم */
    g.fillStyle = lin(g, 0, base - 4, 0, VH, [[0, tone(P.muscle, .12)], [1, tone(P.muscle, -.4)]]); g.fillRect(x0, base - 3, x1 - x0, VH - base + 6);
    g.strokeStyle = tone(P.muscle, .35, .35); g.lineWidth = 1; for (let i = 0; i < 4; i++) { g.beginPath(); for (let x = x0; x <= x1; x += 8) g[x === x0 ? 'moveTo' : 'lineTo'](x, base + 5 + i * 5.5 + 1.6 * Math.sin(x * .05 + i * 1.7)); g.stroke(); }
    /* البطانة */
    const shape = () => { g.beginPath(); g.moveTo(x0, base); for (let x = x0; x <= x1 + 4; x += 4) g.lineTo(x, top(x)); g.lineTo(x1, base); g.closePath(); };
    g.save(); g.shadowColor = tone(P.lining, .1, C.theme === 'dark' ? .55 : .3); g.shadowBlur = 12; shape(); g.fillStyle = lin(g, 0, base - th, 0, base, [[0, tone(P.lining, .34)], [.35, P.lining], [1, P.deep]]); g.fill(); g.restore();
    g.save(); shape(); g.clip();
    for (let i = 0, x = x0 - 6; x < x1; i++, x += 7.5) { const y = base - ((i * 37) % 64) / 64 * th; dot(g, x, y, 1.5, tone(P.deep, -.1, .3)); dot(g, x + 3, y - 11, 1.2, tone(P.sheen, 0, .3)); }
    const rich = fert ? ramp(d, 22, 27) : 0, step = 46, a0 = x0 + ((VW / 2 - x0) % step) - step;
    for (let x = a0 + 23; x < x1 + step; x += step) {
      /* وعاء لولبي */
      g.lineCap = 'round'; [[3 + rich, tone(P.vein, -.4)], [1.7 + rich, tone('#ff5d6c', C.theme === 'dark' ? 0 : -.12)]].forEach(l => { g.strokeStyle = l[1]; g.lineWidth = l[0]; g.beginPath(); for (let k = 0; k <= 40; k++) { const u = k / 40; g[k ? 'lineTo' : 'moveTo'](x + Math.sin(u * 15) * (2 + 3.6 * v), base + 4 - u * (th * .82 + 4)); } g.stroke(); });
    }
    for (let x = a0; x < x1 + step; x += step) {
      /* غدة أنبوبية */
      const y = top(x), dp = th * .74, ww = 2.6 + 2.6 * ramp(n, 13, 21) * (shed ? .4 : 1); if (dp < 6) continue;
      const tube = k => { g.beginPath(); g.moveTo(x - ww * k, y - 6); for (let i = 0; i <= 12; i++) { const u = i / 12; g.lineTo(x - ww * k * (1 + .35 * Math.sin(u * 14)) + 2 * Math.sin(u * 6), y + u * dp); } for (let i = 12; i >= 0; i--) { const u = i / 12; g.lineTo(x + ww * k * (1 + .35 * Math.sin(u * 14 + .6)) + 2 * Math.sin(u * 6), y + u * dp); } g.lineTo(x + ww * k, y - 6); g.closePath(); };
      tube(1.75); g.fillStyle = tone(P.sheen, C.theme === 'dark' ? -.12 : -.06, .85); g.fill(); tube(.85); g.fillStyle = C.theme === 'dark' ? tone(P.cav, .05) : tone(P.deep, -.1, .6); g.fill();
      if (rich) for (let i = 0; i < 4; i++) { const u = 1 - ((i / 4 + t * .06) % 1); g.globalAlpha = rich; dot(g, x + 2 * Math.sin(u * 6), y + u * dp, 1.9, P.egg); g.globalAlpha = 1; }
    }
    g.restore();
    /* طبقة الخلايا السطحية */
    g.globalAlpha = 1 - .75 * shed; for (let x = x0; x <= x1; x += 5.4) { const y = top(x); dot(g, x, y, 3.3, tone(P.sheen, C.theme === 'dark' ? -.05 : -.12)); dot(g, x, y + .4, 1.2, tone(P.deep, -.1, .8)); } g.globalAlpha = 1;
    /* أجزاء الطبقة المنفصلة */
    if (shed > .02) SHED.forEach(q => { const f = (q[1] + t * .05) % 1, x = mix(x0 + 8, x1 - 8, q[0]) + Math.sin(t * .4 + q[2] * 9) * 3 - f * 8, y = top(x) - 1 - f * 30, r = 2.4 + q[3] * 4; g.globalAlpha = shed * Math.min(1, f * 6 + .3) * (1 - f) * .95; g.fillStyle = rad(g, x - 1, y - 1, 0, r * 1.6, [[0, tone(P.lining, .4)], [.6, P.lining], [1, P.deep]]); g.beginPath(); g.ellipse(x, y, r * 1.5, r * .85, q[2] * 6 + f, 0, TAU); g.fill(); g.globalAlpha = 1; });
    return top;
  }
  function scene(g, w, h, t, C, K, o) {
    const P = PAL[C.theme], d = o.d, n = wrap(d), fert = !!o.fert, preg = fert && d > SPLIT, k = Math.min(w / VW, h / VH), L = q => level(q, d, fert);
    g.save(); g.translate(w / 2, h - VH * k); g.scale(k, k); g.translate(-VW / 2, 0);
    const x0 = VW / 2 - w / 2 / k, x1 = VW / 2 + w / 2 / k;
    const T = (q, x, y, a) => K.text(g, q, x, y, Object.assign({ size: 11.5 / Math.min(1, k), weight: 800, color: C.ink }, a || {}));
    /* مسارات الدم */
    const O = [112, 112], A = curve([[258, 74], [256, 108], [232, 116], [186, 116]], 24), Bk = curve([[178, 148], [250, 186], [304, 160], [281, 70]], 30), top = top0(L('lining')), D = curve([[104, 168], [102, 184], [116, 192], [116, Math.max(top + 9, 200)]], 20);
    vessel(g, Bk, 8, P); vessel(g, A, 10, P); vessel(g, D, 10, P);
    stream(g, Bk, t, L('est') * .8, P.est, 6, .07, 12, 0); stream(g, Bk, t, L('prog') * .8, P.prog, 6, .07, 12, 17);
    stream(g, A, t, L('fsh'), P.fsh, 8, .09, 14, 3); stream(g, A, t, L('lh'), P.lh, 8, .09, 16, 21);
    const surf = lining(g, x0, x1, d, fert, t, P, C);
    stream(g, D, t, L('est'), P.est, 9, .1, 14, 5); stream(g, D, t, L('prog'), P.prog, 9, .1, 14, 23);
    /* أثر الهرمون داخل البطانة */
    ['est', 'prog'].forEach((q, j) => { const v = L(q); for (let i = 0; i < 12; i++) { const b = BITS[i + j * 14], a = clamp((v - b.r) * 6, 0, 1); if (!a) continue; const x = mix(x0 + 14, x1 - 14, b.u), y = surf(x) - 7 - 4 * Math.sin(t * .8 + i); g.globalAlpha = a * .85; ball(g, x, y, 2.1, P[q]); } g.globalAlpha = 1; });

    /* الغدة النخامية */
    const act = clamp(Math.max(L('lh'), L('fsh')) - .2, 0, 1), GX = 262, GY = 52;
    dot(g, GX, GY, 46, rad(g, GX, GY, 8, 46, [[0, tone(P.lh, .1, .12 + .5 * act)], [1, tone(P.lh, 0, 0)]]));
    g.strokeStyle = lin(g, 252, 0, 274, 0, [[0, tone(P.gland, -.3)], [.5, tone(P.gland, .25)], [1, tone(P.gland, -.35)]]); g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(268, 26); g.lineTo(265, 44); g.stroke();
    g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 8; g.shadowOffsetY = 2;
    g.fillStyle = rad(g, 276, 48, 2, 22, [[0, tone(P.gland, .1)], [1, tone(P.gland, -.45)]]); g.beginPath(); g.ellipse(277, 55, 14, 16, -.15, 0, TAU); g.fill();
    g.fillStyle = rad(g, 246, 46, 2, 32, [[0, tone(P.gland, .55)], [.5, P.gland], [1, tone(P.gland, -.4)]]); g.beginPath(); g.moveTo(262, 40); g.bezierCurveTo(238, 32, 227, 50, 234, 65); g.bezierCurveTo(241, 80, 262, 80, 268, 68); g.bezierCurveTo(273, 58, 271, 45, 262, 40); g.fill(); g.restore();
    for (let i = 0; i < 15; i++) { const a = i * 2.39996, q = Math.sqrt((i + 1) / 16) * 14, on = BITS[i].r < act + .25; dot(g, 251 + Math.cos(a) * q, 57 + Math.sin(a) * q, 2, on ? tone(i % 3 ? P.lh : P.fsh, .1, .9) : tone(P.gland, -.25, .6)); }
    T('الغدة النخامية', 262, 13, {});

    /* المبيض */
    g.save(); g.translate(O[0], O[1]); g.rotate(-.12);
    g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 14; g.shadowOffsetY = 4; g.fillStyle = rad(g, -22, -26, 6, 104, [[0, tone(P.ovary, .32)], [.55, P.ovary], [1, tone(P.stroma, -.28)]]); g.beginPath(); g.ellipse(0, 0, 88, 57, 0, 0, TAU); g.fill(); g.restore();
    g.fillStyle = rad(g, 0, 4, 6, 74, [[0, tone(P.stroma, -.05, .75)], [.75, tone(P.stroma, 0, .32)], [1, tone(P.stroma, 0, 0)]]); g.beginPath(); g.ellipse(0, 2, 74, 45, 0, 0, TAU); g.fill();
    g.strokeStyle = tone(P.ovary, .35, .28); g.lineWidth = 1.2; g.lineCap = 'round'; FIB.forEach(f => { const x = Math.cos(f[0]) * f[1] * 84, y = Math.sin(f[0]) * f[1] * 52, c = Math.cos(f[2]) * f[3], s = Math.sin(f[2]) * f[3] * .5; g.beginPath(); g.moveTo(x - c, y - s); g.quadraticCurveTo(x + s, y - c * .4, x + c, y + s); g.stroke(); });
    REST.forEach(q => { const x = q[0] * 86, y = q[1] * 55; dot(g, x, y, q[2] + 1.2, tone(P.gran, -.15, .7)); ball(g, x, y, q[2] * .72, P.egg); });
    g.strokeStyle = tone(P.ovary, .6, .6); g.lineWidth = 1.6; g.beginPath(); g.ellipse(0, 0, 85, 54, 0, Math.PI * 1.05, Math.PI * 1.75); g.stroke(); g.restore();
    /* حوصلات ترافق الأولى ثم تضمر */
    const early = preg ? 0 : ramp(n, 1, 5) * (1 - ramp(n, 6.5, 9.5)), rest = .35 * (preg || n > 9.5 ? 0 : 1 - ramp(n, 6.5, 9.5));
    [[78, 86, 9], [66, 122, 8], [112, 142, 8.5]].forEach(q => follicle(g, q[0], q[1], q[2] * Math.max(early, rest), P, .3, false));
    /* أثر الجسم الأصفر السابق */
    if (n < 4 && !preg) { g.globalAlpha = 1 - ramp(n, 1, 4); corpus(g, 142, 92, 10, P, 1); g.globalAlpha = 1; }
    let tag = '', tx = 0, ty = 0;
    if (!preg && n < 14.6) {
      const grow = pchip([[1, 5], [5, 9.5], [8, 16], [12, 28], [13.6, 32], [14.6, 26]])(n), u = ramp(n, 3, 12.5), x = mix(118, 142, u), y = mix(106, 91, u), open = n >= 13.75;
      follicle(g, x, y, grow, P, ramp(n, 5, 11) * .98, open);
      if (open) { const a = 1 - ramp(n, 14.15, 14.6); g.globalAlpha = a; g.fillStyle = P.fluid; g.beginPath(); g.moveTo(152, 72); g.lineTo(163, 48); g.quadraticCurveTo(177, 50, 178, 62); g.lineTo(166, 82); g.closePath(); g.fill(); g.globalAlpha = 1; }
      tag = n < 5.5 ? 'حوصلات' : 'حوصلة'; tx = x; ty = y + grow * .55;
    } else {
      const s = preg ? 0 : ramp(n, 24, 28.6), r = preg ? 30 : pchip([[14.6, 22], [16.5, 27], [21, 31], [24, 30], [28, 13], [29, 10]])(n);
      if (n < 15.4 && !preg) { g.globalAlpha = 1 - ramp(n, 14.6, 15.4); follicle(g, 142, 91, 26, P, .9, true); g.globalAlpha = ramp(n, 14.6, 15.4); }
      corpus(g, 142, 91, r, P, s); g.globalAlpha = 1; tag = 'الجسم الأصفر'; tx = 140; ty = 91 + r * .6;
    }
    /* البويضة عند الإباضة وبعدها */
    if (!preg && n > 13.75 && n < 16) { const u = ramp(n, 13.75, 15.4); g.globalAlpha = 1 - ramp(n, 15, 16); const ex = mix(163, 186, u), ey = mix(62, 34, u) + Math.sin(t) * 1.2; for (let i = 0; i < 7; i++) dot(g, ex - 9 - i * 3.2, ey + 8 + i * 2.6 + BITS[i].o * 8, 1.6, tone(P.fluid, 0, .8)); egg(g, ex, ey, 8, P); T('البويضة', ex - 1, ey - 19 < 12 ? 12 : ey - 19, { color: C.theme === 'dark' ? P.egg : '#8a5200' }); g.globalAlpha = 1; }
    T('المبيض', 199, 93, { align: 'left' });
    leader(g, 46, 186, tx - 12, ty, C.ink); T(tag, 8, 195, { align: 'left' });

    /* الانغراس */
    if (fert && d > 19) { const a = ramp(d, 19, 22), x = 214, y = surf(x) - mix(18, -3, ramp(d, 19.5, 23)); g.globalAlpha = a; dot(g, x, y, 11, tone(P.fluid, 0, .55)); for (let i = 0; i < 13; i++) { const q = i / 13 * TAU; ball(g, x + Math.cos(q) * 9.4, y + Math.sin(q) * 9.4, 2.7, P.prog); } [[-3, 4], [2, 5], [-1, 1], [5, 2]].forEach(q => ball(g, x + q[0], y + q[1] + 1, 2.8, P.lh)); T('انغراس', x - 15, y - 17, { align: 'right', color: C.ink }); g.globalAlpha = 1; }
    /* إشارة التغذية الراجعة */
    const sg = feedbackSign(d, fert);
    if (sg) { const col = sg === '+' ? C.green : C.red; g.save(); g.shadowColor = tone(col, 0, .8); g.shadowBlur = 8 + (o.still ? 0 : 3 * Math.sin(t * 2)); dot(g, 293, 118, 11, col); g.restore(); g.strokeStyle = C.theme === 'dark' ? '#0b1a22' : '#fff'; g.lineWidth = 2.8; g.lineCap = 'round'; g.beginPath(); g.moveTo(287.5, 118); g.lineTo(298.5, 118); if (sg === '+') { g.moveTo(293, 112.5); g.lineTo(293, 123.5); } g.stroke(); T(sg === '+' ? 'تحفيز' : 'تغذية راجعة سلبية', 313, 190, { align: 'right', color: col }); }
    T('بطانة الرحم', 312, 289, { align: 'right', color: '#fff' });
    g.restore();
    /* اليوم والطور */
    K.text(g, o.title, 12, 19, { align: 'left', size: 17, weight: 800, color: C.ink }); K.text(g, o.sub, 12, 39, { align: 'left', size: 11.5, weight: 800, color: C.muted });
  }

  /* ===================== لوحة المنحنيات: اليوم 1 يمينا كالمنزلق أسفلها ===================== */
  const PAD = 9;
  function chart(g, w, h, C, K, o) {
    const P = PAL[C.theme], a = o.from, b = o.to, X = d => w - PAD - (d - a) / (b - a) * (w - 2 * PAD), T = (q, x, y, s) => K.text(g, q, x, y, Object.assign({ size: 11, weight: 800, color: C.muted }, s || {}));
    const head = 24, foot = 20, gap = 8, ph = (h - head - foot - gap) / 2, fert = !!o.fert, end = o.reveal === undefined ? b : o.reveal;
    /* أشرطة الأطوار */
    const tints = [P.lining, P.est, P.yellow], seg = []; PHASES.concat([{ id: 'flow', short: 'دورة جديدة', from: 29, to: 33 }]).forEach((p, i) => { const f = Math.max(a, p.from - .5), l = Math.min(b, p.to + .5); if (l > f) seg.push([f, l, fert && i === 3 ? 'لا دورة جديدة' : p.short, tints[i % 3], !(fert && i === 3)]); });
    seg.forEach(s => { const r = s[0] <= a ? w : X(s[0]), l = s[1] >= b ? 0 : X(s[1]); if (s[4]) { g.fillStyle = lin(g, 0, 0, 0, h, [[0, tone(s[3], 0, C.theme === 'dark' ? .28 : .3)], [.16, tone(s[3], 0, .1)], [1, tone(s[3], 0, .04)]]); g.fillRect(l + .75, 0, r - l - 1.5, h - foot); } if (s[2]) T(s[2], (l + r) / 2, 12, { color: C.ink, max: r - l - 4 }); });
    const panes = [{ y: head, keys: ['fsh', 'lh'] }, { y: head + ph + gap, keys: ['est', 'prog'] }];
    const Y = (p, v) => p.y + ph - 3 - v * (ph - 20);
    panes.forEach(p => {
      g.strokeStyle = C.line; g.lineWidth = 1; g.beginPath(); g.moveTo(0, p.y + ph); g.lineTo(w, p.y + ph); g.stroke();
      p.keys.forEach(k => {
        const col = P[k], line = (f, l, fn) => { g.beginPath(); for (let d = f; ; d += .2) { const e = Math.min(d, l); g[d === f ? 'moveTo' : 'lineTo'](X(e), Y(p, fn(e))); if (d >= l) break; } };
        if (o.ghost) { g.setLineDash([4, 5]); g.strokeStyle = tone(col, 0, .5); g.lineWidth = 1.7; line(Math.max(a, SPLIT), b, d => level(k, d, !fert)); g.stroke(); g.setLineDash([]); }
        const hid = o.focus && o.focus.indexOf(k) < 0; g.globalAlpha = hid ? .42 : 1; const fn = d => level(k, d, fert);
        if (end > a) {
          line(a, end, fn); g.lineTo(X(end), p.y + ph); g.lineTo(X(a), p.y + ph); g.closePath(); g.fillStyle = lin(g, 0, p.y, 0, p.y + ph, [[0, tone(col, 0, .34)], [1, tone(col, 0, .02)]]); g.fill();
          line(a, end, fn); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = tone(col, 0, .22); g.lineWidth = 6; g.stroke(); g.strokeStyle = col; g.lineWidth = 2.6; g.stroke();
        }
        if (o.labels) { const s = o.labels[k]; if (s && s[0] <= end + .01) T(NAME[k], X(s[0]), Y(p, s[1]) - 9, { color: col, size: 12, align: s[2] || 'center' }); }
        g.globalAlpha = 1;
      });
      T(p.keys[0] === 'fsh' ? 'هرمونا الغدة النخامية' : 'هرمونا المبيض', p.keys[0] === 'fsh' && !o.titleR ? 8 : w - 8, p.y + 9, { align: p.keys[0] === 'fsh' && !o.titleR ? 'left' : 'right', size: 10.5 });
      if (o.veil && end < b) { const l = X(end); g.fillStyle = tone(C.bg1, 0, .55); g.fillRect(0, p.y, l, ph); g.strokeStyle = C.line; g.lineWidth = 1; g.save(); g.beginPath(); g.rect(0, p.y, l, ph); g.clip(); for (let x = -ph; x < l; x += 11) { g.globalAlpha = .35; g.beginPath(); g.moveTo(x, p.y + ph); g.lineTo(x + ph, p.y); g.stroke(); } g.restore(); }
      if (o.guess && p.keys.indexOf(o.guess.key) >= 0) { const q = o.guess, l = mix(q.from, q.to, q.k); g.setLineDash([6, 5]); g.strokeStyle = q.ok ? C.green : C.red; g.lineWidth = 2.8; g.lineCap = 'round'; g.beginPath(); for (let d = q.from; ; d += .1) { const e = Math.min(d, l); g[d === q.from ? 'moveTo' : 'lineTo'](X(e), Y(p, q.fn(e))); if (d >= l) break; } g.stroke(); g.setLineDash([]); if (!q.ok && q.k > .9) { const x = X(l), y = Y(p, q.fn(l)); g.beginPath(); g.moveTo(x - 4, y - 4); g.lineTo(x + 4, y + 4); g.moveTo(x + 4, y - 4); g.lineTo(x - 4, y + 4); g.stroke(); } }
    });
    /* محور الأيام */
    const cur = o.d === undefined ? null : clamp(o.d, a, b), cx = cur === null ? -99 : X(cur);
    (o.ticks || [1, 6, 15, 28]).forEach(d => { const x = X(d); if (Math.abs(x - cx) < 20) return; T(d > DAYS && !fert ? String(d - DAYS) : String(d), clamp(x, 9, w - 9), h - 9, { size: 11 }); });
    if (cur !== null) {
      g.strokeStyle = tone(C.ink.length === 7 ? C.ink : '#ffffff', 0, .7); g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx, head - 4); g.lineTo(cx, h - foot + 2); g.stroke();
      panes.forEach(p => p.keys.forEach(k => { const y = Y(p, level(k, cur, fert)); dot(g, cx, y, 5, C.theme === 'dark' ? '#06161f' : '#fff'); ball(g, cx, y, 3.8, P[k]); }));
      const n = Math.round(cur), s = String(n > DAYS && !fert ? n - DAYS : n), bw = 28, bx = clamp(cx - bw / 2, 2, w - bw - 2); if (!(fert && n > DAYS)) { rr(g, bx, h - 18, bw, 17, 8); g.fillStyle = C.green; g.fill(); T(s, bx + bw / 2, h - 9, { color: C.theme === 'dark' ? '#04211a' : '#fff', size: 12 }); }
    }
    return X;
  }
  const LABELS = { fsh: [4.4, .5], lh: [14.6, .86, 'right'], est: [9.6, .66, 'left'], prog: [21, .93] };
  /* السحب على الرسم يحرك اليوم */
  function drag(cv, K, a, b, set) {
    const go = e => { const r = cv.el.getBoundingClientRect(); set(clamp(Math.round(a + (r.right - PAD - e.clientX) / (r.width - 2 * PAD) * (b - a)), a, b)); }; let on = false;
    cv.el.style.touchAction = 'pan-y'; cv.el.style.cursor = 'ew-resize';
    K.on(cv.el, 'pointerdown', e => { on = true; try { cv.el.setPointerCapture(e.pointerId); } catch (x) { } go(e); }); K.on(cv.el, 'pointermove', e => { if (on) go(e); }); ['pointerup', 'pointercancel'].forEach(n => K.on(cv.el, n, () => { on = false; }));
  }
  const intro = (box, K, t) => box.appendChild(K.h('p', { class: 'lab22-goal', text: t }));

  /* ===================== 1) أيام الدورة ===================== */
  function daysTab(box, K) {
    let day = 1, d = 1, auto = false, key = '', ch = null; const got = STOPS.map(() => false);
    intro(box, K, 'حرك اليوم وتتبع السلسلة: الغدة النخامية، ثم المبيض، ثم بطانة الرحم.');
    const show = quests(K, box, STOPS.map(s => s.label));
    const cv = K.canvas(box, { height: 304, alt: '', draw: (g, w, h, t, dt, C) => {
      if (dt) { if (auto) { d += dt * 1.15; if (d >= 29) d -= DAYS; const n = Math.floor(d); if (n !== day) { day = n; sl.set(n); report(); } } else d += clamp((day - d) * Math.min(1, dt * 7), -dt * 26, dt * 26); }
      else if (K.reduced()) d = day;
      scene(g, w, h, t, C, K, { d: d, title: 'اليوم ' + Math.floor(d + (auto ? 0 : .5)), sub: phaseOf(d + (auto ? 0 : .5)).name, still: K.reduced() });
      ch && ch.redraw();
    } });
    ch = K.canvas(box, { height: 226, animate: false, alt: 'منحنيات أربعة هرمونات من اليوم 1 إلى اليوم 28', draw: (g, w, h, t, dt, C) => chart(g, w, h, C, K, { from: 1, to: DAYS, d: Math.min(d, DAYS), labels: LABELS }) });
    const sl = K.slider(box, { label: 'يوم الدورة', min: 1, max: DAYS, value: 1, onInput: v => go(v) });
    const play = K.button(box, 'شغل الدورة', () => { auto = !auto; play.textContent = auto ? 'أوقف الدورة' : 'شغل الدورة'; play.setAttribute('aria-pressed', String(auto)); if (!auto) day = Math.floor(d); redraw(); });
    if (K.reduced()) play.style.display = 'none';
    const say = K.feedback(box), st = K.stats(box, ['المبيض', 'بطانة الرحم']);
    function redraw() { if (K.reduced()) d = day; cv.redraw(); ch.redraw(); }
    function go(v) { if (auto) play.click(); day = v; sl.set(v); report(); redraw(); }
    drag(ch, K, 1, DAYS, go);
    function report() {
      STOPS.forEach((s, i) => { if (!got[i] && s.at(day) && (i || moved)) { got[i] = true; show(got); } }); moved = true;
      st[0](OVARY[ovaryState(day)]); st[1](LINING[liningState(day)]);
      const m = story(day); if (m !== key) { key = m; say(m, 'ok'); }
      cv.setAlt('اليوم ' + day + '، ' + phaseOf(day).name + '. المبيض: ' + OVARY[ovaryState(day)] + '. بطانة الرحم: ' + LINING[liningState(day)] + '.');
      ch.setAlt('تركيز الهرمونات في اليوم ' + day + ': ' + KEYS.map(k => NAME[k] + ' ' + word(level(k, day))).join('، '));
    }
    let moved = false;
    K.conclusion(box, 'تمر دورة الحيض في ثلاثة أطوار: تدفق الطمث، والحوصلة، والجسم الأصفر. وتتراوح مدتها بين 23 و35 يوما، وفي الغالب 28 يوما.', 134); K.sketch(box);
    report(); touch(box); redraw();
  }

  /* ===================== 2) توقع ثم تحقق ===================== */
  function guessTab(box, K) {
    let s = game(), d = 1, k = 0, ch = null;   /* d حد الكشف، k رسم توقع الطالب */
    intro(box, K, 'المنحنى مخفي بعد اليوم الحالي. توقع ما سيحدث، ثم شاهد النتيجة.');
    const show = quests(K, box, ROUNDS.map(r => r.name)), round = () => ROUNDS[Math.min(s.i, ROUNDS.length - 1)];
    const goal = () => { const r = round(); return s.i >= ROUNDS.length ? DAYS : s.solved ? r.to : r.from; };
    const cv = K.canvas(box, { height: 268, alt: '', draw: (g, w, h, t, dt, C) => {
      if (dt) { k = Math.min(1, k + dt * 1.5); if (!s.solved || k >= 1) d += clamp(goal() - d, -dt * 14, dt * 2.6); } else if (K.reduced()) { d = goal(); k = 1; }
      scene(g, w, h, t, C, K, { d: d, title: 'اليوم ' + Math.floor(d + .02), sub: phaseOf(d + .02).name, still: K.reduced() }); ch && ch.redraw();
    } });
    ch = K.canvas(box, { height: 206, animate: false, alt: '', draw: (g, w, h, t, dt, C) => {
      const r = round(), o = s.pick >= 0 ? r.opts[s.pick] : null, over = s.i >= ROUNDS.length;
      const X = chart(g, w, h, C, K, { from: 1, to: DAYS, d: d, reveal: d, veil: true, labels: LABELS, guess: o && !over ? { key: o.key, from: r.from, to: r.to, k: k, ok: s.solved, fn: x => guess(r, o, x) } : null });
      if (!s.solved && !over && !o) { const x = X((r.from + r.to) / 2 + .6), p = r.key === 'est' || r.key === 'prog' ? .72 : .33; dot(g, x, h * p, 14, tone(C.amber, 0, .22)); K.text(g, '؟', x, h * p, { size: 19, weight: 800, color: C.amber }); }
    } });
    const ask = box.appendChild(K.h('p', { style: 'margin:0;font-weight:800', id: 'b22-5-ask', 'aria-live': 'polite' })), row = K.row(box); row.setAttribute('role', 'group'); row.setAttribute('aria-labelledby', 'b22-5-ask');
    const say = K.feedback(box), go = K.button(box, 'التالي', () => { if (s.i >= ROUNDS.length) { s = game(); d = 1; } else s = next(s); k = 0; paint(); (row.querySelector('button') || go).focus({ preventScroll: true }); }, { primary: true });
    function paint() {
      const over = s.i >= ROUNDS.length, r = round(); row.textContent = ''; show(ROUNDS.map((_, i) => i < s.i || (i === s.i && s.solved)));
      ask.textContent = over ? 'اكتملت الدورة.' : r.ask; go.style.display = over || s.solved ? '' : 'none'; go.textContent = over ? 'أعد التحدي' : s.i === ROUNDS.length - 1 ? 'النتيجة' : 'التوقع التالي';
      if (over) say('أصبت من المحاولة الأولى في ' + s.first + ' من ' + ROUNDS.length + '. ' + (s.first === ROUNDS.length ? 'توقعت السلسلة كلها.' : 'راجع السلسلة في تبويب «أيام الدورة» ثم أعد التحدي.'), 'ok');
      else {
        r.opts.forEach((o, i) => { const b = K.button(row, o.label, () => { if (s.solved) return; s = answer(s, i); k = 0; paint(); (s.solved ? go : row.children[i]).focus({ preventScroll: true }); }); b.style.flex = '1 1 auto'; b.setAttribute('aria-pressed', String(s.pick === i)); if (s.solved && i !== r.ok) b.disabled = true; });
        say(s.solved ? 'توقع صحيح. ' + r.why : s.pick >= 0 ? r.opts[s.pick].hint : 'اختر توقعك، فيرسم على المنحنى.', s.solved ? 'ok' : s.pick >= 0 ? 'bad' : '');
      }
      const m = over ? 'الدورة كاملة من اليوم 1 إلى اليوم 28' : 'المنحنيات مكشوفة حتى اليوم ' + goal() + (s.solved ? '. ' + r.why : ''); cv.setAlt('المبيض وبطانة الرحم في اليوم ' + goal()); ch.setAlt(m);
      touch(box); if (K.reduced()) { d = goal(); k = 1; } cv.redraw(); ch.redraw();
    }
    K.conclusion(box, 'يتم تنظيم مستويات الهرمونات بفعل نظام التغذية الراجعة السلبية.', 135); K.sketch(box);
    paint();
  }

  /* ===================== 3) أثر الإخصاب ===================== */
  function fertTab(box, K) {
    let fert = false, day = FERT.from, d = day, key = '', ch = null; const got = [false, false];
    intro(box, K, 'قارن الحالتين: أوصل كل واحدة إلى ما بعد اليوم 28، وراقب بطانة الرحم.');
    const show = quests(K, box, ['بلا إخصاب', 'مع إخصاب']);
    const pick = K.choice(box, { label: 'البويضة', options: [{ value: false, label: 'لم تخصب' }, { value: true, label: 'أخصبت' }], value: false, onChange: v => { fert = v; report(); redraw(); } }); pick.buttons.forEach(b => { b.style.flex = '1 1 0'; });
    const name = () => dayName(day, fert);
    const cv = K.canvas(box, { height: 292, alt: '', draw: (g, w, h, t, dt, C) => {
      if (dt) d += clamp((day - d) * Math.min(1, dt * 6), -dt * 20, dt * 20); else if (K.reduced()) d = day;
      scene(g, w, h, t, C, K, { d: d, fert: fert, title: day > DAYS ? 'بعد اليوم 28' : 'اليوم ' + day, sub: day > DAYS ? (fert ? 'لا دورة جديدة' : 'دورة جديدة') : phaseOf(day).name, still: K.reduced() }); ch && ch.redraw();
    } });
    ch = K.canvas(box, { height: 206, animate: false, alt: '', draw: (g, w, h, t, dt, C) => chart(g, w, h, C, K, { from: FERT.from, to: FERT.to, d: d, fert: fert, ghost: true, titleR: true, ticks: fert ? [15, 21, 28] : [15, 21, 28, 33], labels: { fsh: [24.4, .12], lh: [22, .12], est: [21.4, .32], prog: [23.4, .95] } }) });
    const sl = K.slider(box, { label: 'الوقت', min: FERT.from, max: FERT.to, value: day, format: v => dayName(v, fert), onInput: v => go(v) });
    function go(v) { day = v; sl.set(v); report(); redraw(); }
    drag(ch, K, FERT.from, FERT.to, go);
    const say = K.feedback(box), st = K.stats(box, ['البروجستيرون', 'الجسم الأصفر', 'بطانة الرحم']);
    function redraw() { if (K.reduced()) d = day; cv.redraw(); ch.redraw(); }
    function report() {
      sl.set(day); if (day > DAYS + 1 && !got[+fert]) { got[+fert] = true; show(got); }
      const o = ovaryState(day, fert), m = fertStory(day, fert) + (got[0] && got[1] && day > DAYS ? ' قارنت الحالتين: الفرق في بقاء الجسم الأصفر.' : '');
      st[0](word(level('prog', day, fert))); st[1](o === 'corpus' ? 'نشط' : o === 'fade' ? 'يتحلل' : 'تحلل'); st[2](LINING[liningState(day, fert)]);
      if (m !== key) { key = m; say(m, day > SPLIT ? 'ok' : ''); } cv.setAlt(name() + '. ' + m); ch.setAlt('الخط المتصل الحالة المختارة والخط المتقطع الحالة الأخرى. البروجستيرون ' + word(level('prog', day, fert)));
    }
    box.insertBefore(K.h('p', { class: 'lab22-src', style: 'margin:0;white-space:normal', text: 'الخط المتصل: الحالة المختارة. الخط المتقطع: الحالة الأخرى.' }), ch.el.parentNode.nextSibling);
    K.conclusion(box, 'عند إخصاب البويضة يبقى تركيز البروجستيرون مرتفعا، ولا يضمحل الجسم الأصفر، فلا تبدأ دورة حيض جديدة.', 135); K.sketch(box);
    report(); touch(box); redraw();
  }

  window.BioLabs22.define('5-1', (el, K) => {
    const body = K.lab(el, { title: 'مختبر دورة الحيض', goal: 'اكتشف كيف تنظم أربعة هرمونات عمل المبيض وبطانة الرحم.' });
    K.tabs(body, [{ label: 'أيام الدورة', mount: b => daysTab(b, K) }, { label: 'توقع', mount: b => guessTab(b, K) }, { label: 'أثر الإخصاب', mount: b => fertTab(b, K) }]);
  });
})();
