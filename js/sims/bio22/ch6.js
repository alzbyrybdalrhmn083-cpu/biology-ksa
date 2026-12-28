/* =====================================================================
 * biology-ksa — js/sims/bio22/ch6.js — تجارب الفصل 6 «جهاز المناعة»
 * 6-1: خطوات الاستجابة المتخصصة (الشكل 6-4، ص 157–159)، وتعطيل خلية واحدة (ص 157–162)،
 *      والاستجابة الأولية والثانوية (الشكل 6-6، ص 161) مع المناعة السلبية والتطعيم (ص 160–161)
 * المنطق دوال خالصة تصدر إلى Node (tests/bio22-labs/ch6.js)، والرسم أسفلها للمتصفح فقط.
 * ===================================================================== */
(function () {
  'use strict';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k;
  const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const seg = (p, a, b) => smooth((p - a) / (b - a));

  /* ---------- 1) ترتيب الاستجابة ---------- */
  const CELLS = [
    { id: 'macro', label: 'الأكولة الكبيرة' }, { id: 'helper', label: 'التائية المساعدة' }, { id: 'b', label: 'البائية' },
    { id: 'killer', label: 'التائية القاتلة' }, { id: 'memory', label: 'الخلايا الذاكرة' }
  ];
  const STAGES = [
    { need: 'macro', short: 'ابتلاع', ask: 'دخل مسبب المرض الجسم. من يحيط به ويهضمه؟', done: 'ابتلعت الأكولة الكبيرة مسبب المرض، وعرضت قطعة منه على غشائها تسمى مولد الضد المعالج (ص 157).',
      hint: { helper: 'التائية المساعدة لا تبتلع. إنها تنتظر من يعرض عليها مولد الضد.', b: 'البائية تصنع أجساما مضادة بعد أن تنشط. ابحث عن خلية تبلعم.', killer: 'القاتلة لم تنشط بعد. ابحث عن خلية تبلعم.', memory: 'لا توجد خلايا ذاكرة لأن الجسم لم يقابل مولد الضد هذا من قبل.' } },
    { need: 'helper', short: 'تنشيط', ask: 'مولد الضد المعالج معروض على سطح الأكولة. من يرتبط به لينشط بقية الخلايا؟', done: 'ارتبطت التائية المساعدة بمولد الضد المعالج فنشطت وانقسمت (ص 157–158).',
      hint: { macro: 'أنهت الأكولة عملها: العرض. من يستقبل ما تعرضه؟', b: 'البائية تحتاج إلى من ينشطها أولا، واسم تلك الخلية يدل على عملها.', killer: 'القاتلة تحتاج إلى من ينشطها أولا، واسم تلك الخلية يدل على عملها.', memory: 'تبقى خلايا الذاكرة في نهاية الاستجابة، لا في بدايتها.' } },
    { need: 'b', short: 'أجسام مضادة', ask: 'بقي مسبب المرض خارج الخلايا. من تنشطه المساعدة ليصنع الأجسام المضادة؟', done: 'انقسمت البائية وأنتجت أجساما مضادة ترتبط بمسبب المرض وتعرضه أكثر للبلعمة (ص 158–159).',
      hint: { macro: 'الأكولة تبتلع ولا تصنع أجساما مضادة.', helper: 'المساعدة تنشط غيرها. أي خلية توصف بأنها مصنع الأجسام المضادة؟', killer: 'القاتلة تهاجم الخلايا المصابة. نحتاج إلى مصنع الأجسام المضادة.', memory: 'لم تتكون بعد. نحتاج إلى مصنع الأجسام المضادة.' } },
    { need: 'killer', short: 'قتل المصابة', ask: 'هذه خلية مصابة، ومولد الضد على سطحها. من تنشطه المساعدة ليدمرها؟', done: 'ارتبطت القاتلة بمولد الضد على سطح الخلية المصابة وأطلقت السايتوكينات، فتحللت الخلية (ص 158–159).',
      hint: { macro: 'الخلية المصابة من خلايا الجسم. من يتعرف مولد الضد على سطحها ويقتلها؟', helper: 'المساعدة تنشط ولا تقتل. من تنشطه لهذه المهمة؟', b: 'مسبب المرض داخل الخلية الآن، فلا بد من خلية ترتبط بالمصابة وتقتلها.', memory: 'لم تتكون بعد. ابحث عن خلية ترتبط بالمصابة وتقتلها.' } },
    { need: 'memory', short: 'ذاكرة', ask: 'انتهت الإصابة. من يبقى تحسبا لعودة مسبب المرض نفسه؟', done: 'بقيت خلايا ذاكرة تائية وبائية تعيش فترات طويلة، وتستجيب بسرعة إذا عاد مسبب المرض نفسه (ص 159).',
      hint: { macro: 'الأكولة لا تتذكر نوع مسبب المرض. أي خلايا تعيش طويلا بعد الاستجابة؟', helper: 'بعض الخلايا التائية يبقى، لكن باسم آخر يدل على وظيفتها.', b: 'بعض الخلايا البائية يبقى، لكن باسم آخر يدل على وظيفتها.', killer: 'لم يبق ما تقتله. أي خلايا تعيش طويلا بعد الاستجابة؟' } }
  ];
  const pick = (stage, id) => STAGES[stage].need === id ? { ok: true, end: stage === STAGES.length - 1, text: STAGES[stage].done } : { ok: false, text: STAGES[stage].hint[id] };

  /* ---------- 2) ماذا يتوقف حين تغيب خلية؟ ---------- */
  function respond(off) {
    const has = id => off !== id, shown = has('macro'), helper = shown && has('helper'), anti = helper && has('b'), kill = helper && has('killer');
    return { shown: shown, helper: helper, anti: anti, kill: kill, memB: anti, memT: kill, memory: anti || kill };
  }
  const OUT = { shown: 'عرض مولد الضد', anti: 'أجسام مضادة', kill: 'قتل الخلايا المصابة', memory: 'خلايا ذاكرة' };
  /* المهمات: وصف حالة يجد الطالب الخلية التي تسببها */
  const CASES = [
    { off: 'b', ask: 'لا أجسام مضادة، لكن الخلايا المصابة تقتل.', why: 'البائية وحدها تنتج الأجسام المضادة، وبقي مسار القاتلة يعمل (ص 158).' },
    { off: 'killer', ask: 'تتكون الأجسام المضادة، لكن الخلايا المصابة لا تقتل.', why: 'القاتلة هي التي ترتبط بالخلايا المصابة وتدمرها، وبقي مسار البائية يعمل (ص 159).' },
    { off: 'helper', ask: 'تعرض الأكولة مولد الضد، ومع ذلك يتوقف المساران معا.', why: 'المساعدة تنشط البائية والقاتلة كلتيهما. لذلك يسبب HIV فشل جهاز المناعة حين يهاجمها (ص 161–162).' }
  ];
  const solves = (i, off) => { const a = respond(CASES[i].off), b = respond(off); return Object.keys(OUT).every(k => a[k] === b[k]); };

  /* ---------- 3) الاستجابتان الأولية والثانوية ----------
   * المستوى نسبي بلا وحدة (رسم توضيحي)، والمحور بالأسابيع 0–12 كما في الشكل 6-6 */
  const WEEKS = 12, SECOND = 6;
  const FIRST = [{ value: 'inf', label: 'عدوى X' }, { value: 'vac', label: 'تطعيم X' }, { value: 'ready', label: 'أجسام جاهزة' }];
  const NEXT = [{ value: 'x', label: 'مولد الضد X' }, { value: 'y', label: 'مولد ضد آخر Y' }];
  const fall = u => u * u / (u + 0.7);   /* قمة مستديرة ثم هبوط */
  const wave = (d, lag, rise, peak, tail, tau) => d <= lag ? 0 : d < lag + rise ? peak * smooth((d - lag) / rise) : peak * (tail + (1 - tail) * Math.exp(-fall(d - lag - rise) / tau));
  const primary = d => wave(d, 0.9, 1.6, 0.34, 0.05, 1.1), secondary = d => wave(d, 0.2, 1.1, 0.95, 0.5, 2.6), given = d => d < 0 ? 0 : 0.42 * Math.exp(-d / 1.1);
  const hasMemory = first => first !== 'ready';
  const kindOf = (first, next) => next === 'x' && hasMemory(first) ? 'secondary' : 'primary';
  function level(first, next, w) {
    const d = w - SECOND, a = first === 'ready' ? given(w) : primary(w), b = d <= 0 ? 0 : kindOf(first, next) === 'secondary' ? secondary(d) : primary(d);
    return next === 'x' ? { x: Math.min(1, a + b), y: 0 } : { x: a, y: b };
  }
  /* خلايا الذاكرة ضد X في أسبوع معين: تتكون بعد الاستجابة وتبقى */
  const memoryAt = (first, w) => hasMemory(first) ? smooth((w - 2.2) / 1.6) : 0;
  const RUNS = ['inf>x', 'vac>x', 'ready>x', 'inf>y'];
  const RUN_LABEL = { 'inf>x': 'عدوى ثم X', 'vac>x': 'تطعيم ثم X', 'ready>x': 'جاهزة ثم X', 'inf>y': 'X ثم Y' };
  const runKey = (first, next) => next === 'y' ? (first === 'inf' ? 'inf>y' : first + '>y') : first + '>x';
  function explain(first, next) {
    if (next === 'y') return 'خلايا الذاكرة تستجيب لمسبب المرض نفسه فقط. Y جديد على الجسم، فاستجابته أولية (ص 159).';
    if (first === 'ready') return 'الأجسام المضادة المنقولة حماية مؤقتة، ولم ينتج الجسم خلايا ذاكرة، فاستجابته ل X أولية (ص 160).';
    if (first === 'vac') return 'طور التطعيم استجابة أولية وخلايا ذاكرة، فجاءت الاستجابة ل X ثانوية: أسرع وأكبر وأطول (ص 161).';
    return 'بقيت خلايا ذاكرة من التعرض الأول، فجاءت الاستجابة ثانوية: أسرع وأكبر وأطول (ص 161).';
  }

  const LOGIC = { CELLS, STAGES, pick, respond, OUT, CASES, solves, WEEKS, SECOND, FIRST, NEXT, primary, secondary, given, hasMemory, kindOf, level, memoryAt, RUNS, RUN_LABEL, runKey, explain };
  if (typeof module !== 'undefined' && module.exports) module.exports = LOGIC;
  if (typeof window === 'undefined' || !window.BioLabs22) return;

  /* ===================== أدوات الرسم ===================== */
  const TAU = Math.PI * 2, { sin, cos } = Math;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const tone = (h, k, a) => 'rgba(' + rgb(h).map(v => Math.round(clamp(k > 0 ? mix(v, 255, k) : v * (1 + k), 0, 255))).join(',') + ',' + (a === undefined ? 1 : a) + ')';
  const PAL = {
    dark: { macro: '#9a74ea', helper: '#3f8df0', b: '#22b592', killer: '#ea5a6b', memory: '#f2b632', body: '#d69a86', germ: '#86b83a', anti: '#ff7a3a', other: '#c66bee', cyto: '#ffd36b', plasma: ['#3b2a20', '#21150f'], wall: '#a84c58', tissue: '#17485a' },
    light: { macro: '#7e57d6', helper: '#2170d8', b: '#0f9a7a', killer: '#d23b50', memory: '#d79206', body: '#dc9d88', germ: '#6c9d24', anti: '#ec5a14', other: '#a03fd0', cyto: '#d99a00', plasma: ['#fff4e2', '#fae3c6'], wall: '#d9808a', tissue: '#bfdde2' }
  };
  /* خلية: غشاء متموج شبه شفاف، سيتوبلازم متدرج، نواة، لمعة */
  function cell(g, x, y, r, col, t, o) {
    o = o || {}; if (r < 0.5 || o.a === 0) return; const wob = o.wob === undefined ? 0.035 : o.wob, sd = o.seed || 0;
    const ring = k => { g.beginPath(); for (let i = 0; i <= 72; i++) { const a = i / 72 * TAU; let q = 1 + wob * (sin(a * 3 + sd + t * 0.7) + 0.7 * sin(a * 5 - sd * 2 - t * 0.5)); if (o.feet) q += 0.16 * Math.pow(Math.max(0, sin(a * 3.5 + sd + t * 0.25)), 3); if (o.reach) q += o.reach[1] * Math.pow(Math.max(0, cos(a - o.reach[0] - 0.62)), 9) + o.reach[1] * Math.pow(Math.max(0, cos(a - o.reach[0] + 0.62)), 9); g[i ? 'lineTo' : 'moveTo'](x + cos(a) * r * q * k, y + sin(a) * r * q * k); } g.closePath(); };
    g.save(); if (o.a !== undefined) g.globalAlpha *= o.a;
    if (o.glow) { const h = g.createRadialGradient(x, y, r * 0.8, x, y, r * 1.75); h.addColorStop(0, tone(col, 0.3, 0.55 * o.glow)); h.addColorStop(1, tone(col, 0.3, 0)); g.fillStyle = h; g.beginPath(); g.arc(x, y, r * 1.75, 0, TAU); g.fill(); }
    g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = r * 0.35; g.shadowOffsetY = r * 0.12; ring(1); const q = g.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.1, x, y, r * 1.15); q.addColorStop(0, tone(col, 0.55)); q.addColorStop(0.5, tone(col, 0.08)); q.addColorStop(1, tone(col, -0.42)); g.fillStyle = q; g.fill(); g.restore();
    g.save(); ring(1); g.clip();
    /* حبيبات */
    for (let i = 0; i < 12; i++) { const a = i * 2.4 + sd, d = r * (0.55 + 0.35 * ((i * 0.618) % 1)); g.fillStyle = tone(col, i % 2 ? 0.45 : -0.3, 0.4); g.beginPath(); g.arc(x + cos(a + t * 0.05) * d, y + sin(a + t * 0.05) * d, r * 0.045, 0, TAU); g.fill(); }
    const nr = r * (o.nuc || 0.62), nx = x + r * 0.1, ny = y + r * 0.08, n = g.createRadialGradient(nx - nr * 0.35, ny - nr * 0.4, nr * 0.1, nx, ny, nr); n.addColorStop(0, tone(col, -0.12)); n.addColorStop(0.7, tone(col, -0.45)); n.addColorStop(1, tone(col, -0.62)); g.fillStyle = n;
    g.beginPath(); if (o.kidney) { g.ellipse(nx, ny + nr * 0.1, nr * 1.05, nr * 0.7, -0.5, 0, TAU); g.fill(); g.fillStyle = tone(col, 0.02); g.beginPath(); g.ellipse(nx + nr * 0.05, ny - nr * 0.62, nr * 0.42, nr * 0.34, -0.4, 0, TAU); g.fill(); } else { g.arc(nx, ny, nr, 0, TAU); g.fill(); }
    for (let i = 0; i < 5; i++) { g.fillStyle = tone(col, -0.72, 0.5); g.beginPath(); g.arc(nx + cos(i * 2.2 + sd) * nr * 0.5, ny + (o.kidney ? 0.2 * nr : 0) + sin(i * 2.2 + sd) * nr * (o.kidney ? 0.25 : 0.5), nr * 0.13, 0, TAU); g.fill(); }
    g.restore();
    ring(0.985); g.strokeStyle = tone(col, 0.5, 0.85); g.lineWidth = Math.max(1, r * 0.05); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(x - r * 0.38, y - r * 0.55, r * 0.26, r * 0.11, -0.6, 0, TAU); g.fill(); g.restore();
  }
  /* مولد ضد: مثلث مدور (X) أو معين (Y) */
  function mark(g, x, y, r, col, a, kind) { g.save(); g.translate(x, y); g.rotate(a || 0); g.beginPath(); if (kind === 'y') { g.moveTo(r * 1.2, 0); g.lineTo(0, r); g.lineTo(-r * 1.2, 0); g.lineTo(0, -r); } else { g.moveTo(r * 1.15, 0); g.lineTo(-r * 0.75, r); g.lineTo(-r * 0.75, -r); } g.closePath(); g.lineJoin = 'round'; const q = g.createLinearGradient(-r, -r, r, r); q.addColorStop(0, tone(col, 0.5)); q.addColorStop(1, tone(col, -0.3)); g.fillStyle = q; g.strokeStyle = tone(col, -0.1); g.lineWidth = r * 0.45; g.stroke(); g.fill(); g.restore(); }
  function germ(g, x, y, s, P, t, o) {
    o = o || {}; const col = o.kind === 'y' ? '#8f7fd0' : P.germ, ac = o.kind === 'y' ? P.other : P.anti; g.save(); if (o.a !== undefined) g.globalAlpha *= clamp(o.a, 0, 1); g.translate(x, y); g.rotate((o.rot || 0) + 0.12 * sin(t * 0.8 + x)); g.scale(s, s);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.2, px = clamp(cos(a) * 26, -20, 20) + cos(a) * 3, py = sin(a) * 12; mark(g, px, py, 3.6, ac, Math.atan2(py, px * 0.5), o.kind); }
    g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 6; g.shadowOffsetY = 2; const q = g.createLinearGradient(0, -11, 0, 11); q.addColorStop(0, tone(col, 0.5)); q.addColorStop(0.45, col); q.addColorStop(1, tone(col, -0.5)); g.fillStyle = q; g.beginPath(); g.arc(-12, 0, 10.5, Math.PI / 2, -Math.PI / 2); g.arc(12, 0, 10.5, -Math.PI / 2, Math.PI / 2); g.closePath(); g.fill(); g.shadowColor = 'transparent';
    g.fillStyle = tone(col, -0.45, 0.5); [[-10, 1], [-2, -3], [6, 2], [13, -1]].forEach(p => { g.beginPath(); g.ellipse(p[0], p[1], 2.6, 1.5, p[0], 0, TAU); g.fill(); }); g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(-3, -6.5, 13, 1.7, 0, 0, TAU); g.fill(); g.restore();
  }
  /* جسم مضاد على شكل Y: الطرفان إلى الاتجاه a، سلسلتان ثقيلتان وخفيفتان */
  function body(g, x, y, s, a, P, al, kind) {
    if (al <= 0) return; g.save(); g.globalAlpha *= clamp(al === undefined ? 1 : al, 0, 1); g.translate(x, y); g.rotate(a + Math.PI / 2); g.scale(s, s); g.lineCap = 'round'; g.lineJoin = 'round'; const h = kind === 'y' ? '#8d5bd6' : P.helper, l = kind === 'y' ? '#e08ad0' : P.b;
    [[4.2, tone(h, -0.45)], [2.6, tone(h, 0.12)], [0.8, tone(h, 0.6)]].forEach(q => { g.strokeStyle = q[1]; g.lineWidth = q[0]; [-1, 1].forEach(k => { g.beginPath(); g.moveTo(k * 1.7, 11); g.lineTo(k * 1.7, 1); g.lineTo(k * 6.5, -7); g.stroke(); }); });
    [[3.6, tone(l, -0.45)], [2.1, tone(l, 0.25)]].forEach(q => { g.strokeStyle = q[1]; g.lineWidth = q[0]; [-1, 1].forEach(k => { g.beginPath(); g.moveTo(k * 6.4, 0); g.lineTo(k * 10, -6.2); g.stroke(); }); }); g.restore();
  }
  const backdrop = (g, w, h, P, t, C) => { for (let i = 0; i < 9; i++) { const x = ((i * 0.618) % 1) * w, y = ((i * 0.377 + 0.1) % 1) * h, r = 26 + (i % 3) * 14, q = g.createRadialGradient(x, y, 2, x, y, r); q.addColorStop(0, tone(P.tissue, 0.1, C.theme === 'dark' ? 0.34 : 0.4)); q.addColorStop(1, tone(P.tissue, 0, 0)); g.fillStyle = q; g.beginPath(); g.arc(x + 4 * sin(t * 0.2 + i), y, r, 0, TAU); g.fill(); } };
  const wide = b => { b.style.flex = '1 1 0'; return b; };
  function quests(K, box, labels) {
    const r = K.row(box); r.setAttribute('role', 'list'); r.setAttribute('aria-label', 'المهمات');
    const cs = labels.map(() => r.appendChild(K.h('span', { role: 'listitem', class: 'lab22-sketch', style: 'flex:1 1 auto;text-align:center;font-size:.78rem;padding:4px 7px;border-radius:10px' })));
    const show = done => cs.forEach((c, i) => { const d = done[i]; c.textContent = (d ? '✓ ' : i + 1 + ' ') + labels[i]; c.style.color = d ? 'var(--ui-ok)' : ''; c.style.borderColor = d ? 'var(--ui-ok)' : ''; c.style.borderStyle = d ? 'solid' : ''; }); show([]); return show;
  }
  const grid = (K, box, label, n) => box.appendChild(K.h('div', { role: 'group', 'aria-label': label, style: 'display:grid;grid-template-columns:repeat(' + n + ',minmax(0,1fr));gap:6px' }));
  const chip = (g, K, C, s, x, y, col, o) => { o = o || {}; const sz = o.size || 11.5; g.save(); g.font = '700 ' + sz + 'px ' + K.FONT; const tw = Math.min(g.measureText(s).width, o.max || 200) + 12; const cx = clamp(x, tw / 2 + 3, (o.w || 1e4) - tw / 2 - 3); g.globalAlpha *= o.a === undefined ? 1 : o.a; g.fillStyle = C.theme === 'dark' ? 'rgba(4,20,28,.78)' : 'rgba(255,255,255,.88)'; g.strokeStyle = tone(col, 0, 0.9); g.lineWidth = 1.2; g.beginPath(); const a = cx - tw / 2, b = y - sz * 0.85, h = sz * 1.7, r = h / 2; g.moveTo(a + r, b); g.arcTo(a + tw, b, a + tw, b + h, r); g.arcTo(a + tw, b + h, a, b + h, r); g.arcTo(a, b + h, a, b, r); g.arcTo(a, b, a + tw, b, r); g.closePath(); g.fill(); g.stroke(); K.text(g, s, cx, y + 0.5, { size: sz, color: C.ink, max: o.max }); g.restore(); };
  const dot = (K, col) => K.h('span', { 'aria-hidden': 'true', style: 'display:inline-block;width:14px;height:14px;border-radius:50%;margin-inline-end:7px;vertical-align:-2px;background:radial-gradient(circle at 35% 30%,#fff9,' + col + ' 45%,#0006 130%),' + col });

  /* ===================== التبويب 1: ترتيب الاستجابة ===================== */
  function orderTab(box, K) {
    let stage = 0, wrong = 0, last = ''; const p = [0, 0, 0, 0, 0], DUR = [2.8, 3, 4, 4, 2.6];
    box.appendChild(K.h('p', { class: 'lab22-goal', text: 'قد الاستجابة بنفسك: اختر في كل مرحلة الخلية المناسبة.' }));
    const show = quests(K, box, STAGES.map(s => s.short));
    const cv = K.canvas(box, { height: 312, alt: '', draw: draw });
    const ask = box.appendChild(K.h('span', { class: 'lab22-label', style: 'margin:0;font-size:.92rem', 'aria-live': 'polite' }));
    const gr = grid(K, box, 'اختر الخلية', 2), bs = CELLS.map(c => { const e = K.button(gr, '', () => choose(c.id)); e.appendChild(dot(K, PAL.light[c.id])); e.appendChild(document.createTextNode(c.label)); return e; }); bs[4].style.gridColumn = '1 / -1';
    const say = K.feedback(box), again = K.button(box, 'أعد الاستجابة', reset);
    function idle() { return stage === 0 || p[stage - 1] >= 1; }
    function choose(id) {
      if (stage >= STAGES.length || !idle()) return; const r = pick(stage, id);
      if (!r.ok) { wrong++; say(r.text, 'bad'); return; }
      stage++; if (K.reduced()) p[stage - 1] = 1; say(r.text, 'ok'); sync(); cv.redraw();
    }
    function sync() {
      const i = idle(); show(STAGES.map((_, k) => k < stage && p[k] >= 1)); bs.forEach(b => { b.disabled = stage >= 5 || !i; });
      ask.textContent = stage >= 5 ? (i ? 'اكتملت الاستجابة المتخصصة' + (wrong ? '.' : ' بلا خطأ واحد.') : 'راقب ما يحدث…') : i ? STAGES[stage].ask : 'راقب ما يحدث…'; again.style.display = stage >= 5 && i ? '' : 'none';
      const a = 'مشهد الاستجابة المناعية، المرحلة ' + Math.min(5, stage + 1) + ' من 5. ' + (stage ? STAGES[stage - 1].done : STAGES[0].ask); if (a !== last) { last = a; cv && cv.setAlt(a); }
    }
    function reset() { stage = 0; wrong = 0; p.fill(0); say('ابدأ من لحظة دخول مسبب المرض.', ''); sync(); cv.redraw(); bs[0].focus({ preventScroll: true }); }
    function draw(g, w, h, t, dt, C) {
      if (stage && p[stage - 1] < 1 && dt) { p[stage - 1] = Math.min(1, p[stage - 1] + dt / DUR[stage - 1]); if (p[stage - 1] >= 1) setTimeout(() => sync(), 0); }
      const P = PAL[C.theme], X = v => v * w, k = clamp(w / 380, 0.86, 1.25), [a, b, c, d, e] = p, L = (s, x, y, col, al) => chip(g, K, C, s, x, y, col, { w: w, a: al, max: 150 }); backdrop(g, w, h, P, t, C);
      const calm = 1 - 0.82 * e, bob = i => 3 * sin(t * 0.9 + i * 2);
      /* مسببات المرض: واحد يبتلع، والباقي خارج الخلايا حتى تصل إليه الأجسام المضادة */
      const mX = mix(X(1.18), X(0.8), seg(a, 0, 0.4)), mY = 92 + bob(1), inn = seg(a, 0.35, 0.62), dig = seg(a, 0.62, 0.86), gx = mix(X(0.55), mX - 2, inn), gy = mix(98, mY + 4, inn);
      const free = [[0.4, 58, 0.5], [0.22, 118, -0.4], [0.5, 150, 1.1]], coat = seg(c, 0.5, 0.82), gone = seg(c, 0.84, 1);
      const gapE = [seg(a, 0.7, 1), seg(b, 0, 0.35)];
      /* الأكولة */
      cell(g, mX, mY, 41 * k, P.macro, t, { seed: 1, wob: 0.045, feet: 1, kidney: 1, nuc: 0.42, a: (a > 0 ? 1 : 0) * calm, reach: [Math.PI, 0.55 * seg(a, 0.2, 0.4) * (1 - inn)] });
      germ(g, gx, gy, k * (1 - 0.35 * dig), P, t, { a: (1 - dig), rot: 0.3 });
      if (dig > 0 && dig < 1) for (let i = 0; i < 8; i++) mark(g, gx + cos(i * 0.8) * 22 * dig, gy + sin(i * 0.8) * 16 * dig, 3, P.anti, i);
      const pop = gapE[0], ax = mX - 41 * k * (0.7 + 0.42 * pop), ay = mY + 4; if (pop > 0) { g.save(); g.globalAlpha *= calm; g.strokeStyle = tone(P.macro, 0.3); g.lineWidth = 5; g.beginPath(); g.moveTo(mX - 38 * k, ay); g.lineTo(ax + 3, ay); g.stroke(); mark(g, ax - 3, ay, 6.5 * pop, P.anti, Math.PI); g.restore(); }
      free.forEach((f, i) => { const x = X(f[0]) + bob(i + 3), y = f[1] + bob(i * 2) + (stage < 2 ? 0 : 0), al = (1 - gone) * (b > 0 ? mix(1, 0.4, seg(b, 0, 0.2) * (1 - seg(c, 0.3, 0.45))) : 1); if (stage < 5 || c < 1) germ(g, x, y, 0.86 * k, P, t, { a: al, rot: f[2] }); });
      /* المساعدة: ترتبط ثم تنقسم */
      const hx0 = ax - 8 - 24 * k, sp = seg(b, 0.55, 0.95), hx = mix(X(-0.15), hx0, seg(b, 0, 0.42)), hy = ay;
      const toB = seg(c, 0, 0.28), toK = seg(d, 0, 0.26), H = (x, y, s, al) => { cell(g, x, y, 23 * k, P.helper, t, { seed: s, a: al, glow: 0.5 * seg(b, 0.4, 0.6) * (0.7 + 0.3 * sin(t * 2)) }); };
      const bX = X(0.25), bY = 62, kX = X(0.2), kY = 236;
      if (b > 0) { H(mix(mix(hx, hx - 16 * sp, sp), bX + 48 * k, toB), mix(mix(hy, hy - 18 * sp, sp), bY + 12, toB), 3, calm); H(mix(mix(hx, hx + 4 * sp, sp), kX + 48 * k, toK), mix(mix(hy, hy + 34 * sp, sp), kY - 8, toK), 5, sp * calm);
        if (sp > 0.05 && sp < 0.95) { g.strokeStyle = tone(P.helper, 0.5, 0.7 * sin(sp * Math.PI)); g.lineWidth = 9; g.beginPath(); g.moveTo(hx, hy - 8); g.lineTo(hx, hy + 20); g.stroke(); } }
      /* البائية ومصنع الأجسام المضادة */
      const bi = seg(c, 0, 0.25), dv = seg(c, 0.3, 0.5); if (c > 0) { [[0, 0], [-0.13, 34], [0.02, 58]].forEach((q, i) => cell(g, bX + X(q[0]) * dv, bY + q[1] * dv, 24 * k * (i ? dv : 1), P.b, t, { seed: 7 + i, a: bi * (i ? dv : 1) * calm, glow: 0.5 * dv }));
        free.forEach((f, i) => { const x = X(f[0]) + bob(i + 3), y = f[1] + bob(i * 2); for (let j = 0; j < 5; j++) { const an = j / 5 * TAU + i, fl = seg(c, 0.4 + 0.03 * j + 0.03 * i, 0.72 + 0.03 * j), ex = x + cos(an) * 26 * k, ey = y + sin(an) * 19 * k; body(g, mix(bX, ex, fl) + 10 * sin(fl * Math.PI + j), mix(bY + 20, ey, fl), 0.72 * k, mix(j, an + Math.PI, fl), P, Math.min(1, fl * 5) * (1 - gone)); } }); }
      /* الخلية المصابة والقاتلة */
      const infIn = stage >= 3 && c >= 1 ? 1 : d > 0 ? 1 : 0, iX = X(0.7), iY = 236, die = seg(d, 0.68, 0.95);
      if (infIn) { cell(g, iX, iY, 38 * k * (1 - 0.1 * die), P.body, t, { seed: 11, wob: 0.03 + 0.12 * die, a: (1 - die) * calm, nuc: 0.45 }); g.save(); g.globalAlpha *= (1 - die) * calm; for (let i = 0; i < 9; i++) { const q = i / 9 * TAU + 0.35; mark(g, iX + cos(q) * 41 * k, iY + sin(q) * 41 * k, 4.6, P.anti, q); } g.restore();
        if (die > 0) for (let i = 0; i < 14; i++) { const q = i * 2.4; g.fillStyle = tone(P.body, i % 2 ? 0.3 : -0.2, (1 - die) * 0.9); g.beginPath(); g.arc(iX + cos(q) * (20 + 55 * die) * k, iY + sin(q) * (16 + 40 * die) * k, 4 + (i % 3) * 2, 0, TAU); g.fill(); } }
      if (d > 0) { const go = seg(d, 0.3, 0.52), ki = seg(d, 0, 0.22), xx = mix(kX, iX - 66 * k, go); cell(g, xx, kY, 27 * k, P.killer, t, { seed: 13, a: ki * calm, glow: 0.6 * seg(d, 0.2, 0.35) }); const dv2 = seg(d, 0.26, 0.42); cell(g, kX - X(0.06) * dv2, kY + 30 * dv2, 21 * k, P.killer, t, { seed: 15, a: dv2 * calm });
        if (d > 0.5) for (let i = 0; i < 16; i++) { const q = seg(d, 0.5 + 0.012 * i, 0.68 + 0.014 * i); if (q <= 0 || q >= 1) continue; g.fillStyle = tone(P.cyto, 0.2, sin(q * Math.PI)); g.beginPath(); g.arc(mix(xx + 22 * k, iX - 8, q), kY + (i - 8) * 3.2 * sin(q * Math.PI), 2.7, 0, TAU); g.fill(); } }
      /* خلايا الذاكرة تبقى */
      if (e > 0) { const q = seg(e, 0.2, 0.9); [[0.36, 146, P.helper, 21], [0.64, 146, P.b, 23]].forEach((m, i) => { cell(g, X(m[0]), m[1] + bob(i), 34 * k * q, m[2], t, { seed: m[3], a: q, glow: 0.9 * (0.75 + 0.25 * sin(t * 1.6 + i)) }); g.save(); g.globalAlpha *= q; g.strokeStyle = tone(P.memory, 0.1); g.lineWidth = 2.6; g.setLineDash([9, 6]); g.lineDashOffset = -t * 6; g.beginPath(); g.arc(X(m[0]), m[1] + bob(i), 42 * k, 0, TAU); g.stroke(); g.restore(); L(i ? 'ذاكرة بائية' : 'ذاكرة تائية', X(m[0]), m[1] + 60 * k, P.memory, q); }); }
      /* التسميات */
      const v = 1 - seg(e, 0, 0.3);
      if (a > 0.3) L('أكولة كبيرة', mX, mY - 53 * k, P.macro, v * seg(a, 0.3, 0.5)); if (pop > 0.5 && c < 0.02) L('مولد ضد معالج', ax - 2, ay + 60 * k, P.anti, v * pop * (1 - seg(b, 0, 0.1))); if (a < 0.4) L('مسبب المرض', X(0.55), 126, P.germ, 1 - seg(a, 0.2, 0.4));
      if (b > 0.3) L('مساعدة', c > 0 ? mix(hx, bX + 60 * k, toB) : hx - 6, c > 0 ? mix(hy + 34, bY + 46, toB) : hy - 52, P.helper, v * seg(b, 0.3, 0.5) * (c > 0 ? toB : 1)); if (c > 0.3) L('بائية', bX - 2, bY - 34 * k, P.b, v * dv); if (c > 0.55 && c < 1) L('أجسام مضادة', X(0.5), 26, P.b, coat * (1 - gone));
      if (infIn) L('خلية مصابة', iX, iY + 56 * k, P.body, v * (1 - die)); if (d > 0.2) L('قاتلة', mix(kX, iX - 66 * k, seg(d, 0.3, 0.52)), kY + 40 * k, P.killer, v * seg(d, 0.2, 0.3)); if (d > 0.55 && d < 1) L('سايتوكينات', iX - 36 * k, kY - 52 * k, P.cyto, sin(seg(d, 0.52, 1) * Math.PI));
      if (stage < 5 && idle()) { const s = 0.5 + 0.5 * sin(t * 2.4), q = [[X(0.84), 200], [X(0.42), 112], [X(0.2), 62], [X(0.22), 236], [X(0.5), 156]][stage]; g.strokeStyle = tone(P.memory, 0.1, 0.5 + 0.4 * s); g.lineWidth = 2; g.setLineDash([5, 5]); g.beginPath(); g.arc(q[0], q[1], 23, 0, TAU); g.stroke(); g.setLineDash([]); K.text(g, '؟', q[0], q[1] + 1, { size: 20, weight: 800, color: C.amber }); }
    }
    K.conclusion(box, 'تضم استجابة المناعة المتخصصة تنشيط الخلايا البائية التي تنتج الأجسام المضادة، والخلايا التائية التي تضم المساعدة والقاتلة.', 162); K.sketch(box);
    say('ابدأ من لحظة دخول مسبب المرض.', ''); sync(); cv.redraw();
  }

  /* ===================== التبويب 2: تعطيل خلية ===================== */
  function whatIfTab(box, K) {
    let off = 'none', task = 0; const lit = { shown: 1, helper: 1, anti: 1, kill: 1, memB: 1, memT: 1 };
    box.appendChild(K.h('p', { class: 'lab22-goal', text: 'عطل خلية واحدة وراقب ما يتوقف، ثم اعثر على الخلية التي تفسر كل حالة.' }));
    const show = quests(K, box, ['حالة 1', 'حالة 2', 'حالة 3']), ask = box.appendChild(K.h('p', { class: 'lab22-fb', style: 'border-color:var(--ui-warn,#f2b632)' }));
    const cv = K.canvas(box, { height: 306, alt: '', draw: draw });
    const ch = K.choice(box, { label: 'الخلية المعطلة', options: [{ value: 'none', label: 'لا شيء' }].concat(CELLS.slice(0, 4).map(c => ({ value: c.id, label: c.label }))), value: off, onChange: v => { off = v; if (K.reduced()) settle(1); note(); cv.redraw(); } });
    const bar = K.row(box); wide(K.button(bar, 'هذه هي الخلية المسببة', check, { primary: true })); const go = bar.children[0], say = K.feedback(box);
    const settle = k => { const r = respond(off); Object.keys(lit).forEach(q => { lit[q] += ((r[q] ? 1 : 0) - lit[q]) * k; }); };
    const list = () => { const r = respond(off); return Object.keys(OUT).map(k => OUT[k] + ': ' + (r[k] ? 'نعم' : 'لا')).join('، '); };
    function note() { say(off === 'none' ? 'كل الخلايا تعمل، والمساران ينشطان معا.' : list() + '.', ''); cv && cv.setAlt('مخطط الاستجابة من الأكولة إلى المساعدة ثم مساري البائية والقاتلة. ' + list()); go.disabled = off === 'none' || task >= 3; }
    function sync() { show(CASES.map((_, i) => i < task)); ask.textContent = task >= 3 ? 'حللت الحالات الثلاث.' : 'الحالة ' + (task + 1) + ': ' + CASES[task].ask + ' أي خلية معطلة؟'; }
    function check() {
      if (task >= 3) return; const label = CELLS.find(c => c.id === off).label;
      if (solves(task, off)) { say('صحيح، ' + CASES[task].why, 'ok'); task++; sync(); go.disabled = true; }
      else { const a = respond(CASES[task].off), b = respond(off), k = Object.keys(OUT).find(q => a[q] !== b[q]); say('عند تعطيل ' + label + ': ' + OUT[k] + ' ' + (b[k] ? 'ما زال يحدث' : 'يتوقف') + '، وهذا لا يطابق الحالة. قارن بقية النتائج.', 'bad'); }
    }
    function draw(g, w, h, t, dt, C) {
      if (dt) settle(1 - Math.exp(-dt * 3.2)); const P = PAL[C.theme], k = clamp(w / 380, 0.84, 1.2), X = v => v * w; backdrop(g, w, h, P, t, C);
      const M = [X(0.86), 150], H = [X(0.61), 150], Bc = [X(0.375), 76], Kc = [X(0.375), 226], oB = [X(0.12), 76], oK = [X(0.12), 226];
      const link = (a, b, v, col) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, s = 34 * k, x0 = a[0] + ux * s, y0 = a[1] + uy * s, x1 = b[0] - ux * s, y1 = b[1] - uy * s, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; g.lineCap = 'round'; g.strokeStyle = C.line; g.lineWidth = 2; g.setLineDash([2, 6]); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.setLineDash([]); if (v < 0.03) { g.strokeStyle = C.red; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 5, cy - 5); g.lineTo(cx + 5, cy + 5); g.moveTo(cx + 5, cy - 5); g.lineTo(cx - 5, cy + 5); g.stroke(); return; }
        g.strokeStyle = tone(col, 0.15, 0.75 * v); g.lineWidth = 4; g.beginPath(); g.moveTo(x0, y0); g.lineTo(mix(x0, x1, v), mix(y0, y1, v)); g.stroke(); for (let i = 0; i < 3; i++) { const q = (t * 0.45 + i / 3) % 1; g.fillStyle = tone(col, 0.6, v * sin(q * Math.PI)); g.beginPath(); g.arc(mix(x0, x1, q), mix(y0, y1, q), 3.6, 0, TAU); g.fill(); } };
      link(M, H, lit.helper, P.anti); link(H, Bc, lit.anti, P.helper); link(H, Kc, lit.kill, P.helper); link(Bc, oB, lit.anti, P.b); link(Kc, oK, lit.kill, P.killer);
      const draw1 = (id, p, r, v, o) => { const dead = off === id; if (dead) { g.save(); g.setLineDash([5, 5]); g.strokeStyle = C.red; g.lineWidth = 2; g.beginPath(); g.arc(p[0], p[1], r, 0, TAU); g.stroke(); g.restore(); cell(g, p[0], p[1], r * 0.94, '#7d8790', t, Object.assign({ a: 0.3 }, o)); } else cell(g, p[0], p[1], r, P[id], t, Object.assign({ a: 0.45 + 0.55 * v, glow: 0.7 * v * (0.75 + 0.25 * sin(t * 1.7 + p[0])) }, o)); };
      const sh = lit.shown; draw1('macro', M, 34 * k, sh, { seed: 1, feet: 1, kidney: 1, nuc: 0.42, wob: 0.045 }); if (sh > 0.05) { mark(g, M[0] - 39 * k, M[1], 6 * sh, P.anti, Math.PI); germ(g, M[0] + 4, M[1] + 4, 0.5 * k, P, t, { a: 0.75 * sh, rot: 0.4 }); }
      germ(g, X(0.86), 62 + 3 * sin(t), 0.75 * k, P, t, { rot: 0.3 }); draw1('helper', H, 27 * k, lit.helper, { seed: 3 }); draw1('b', Bc, 27 * k, lit.anti, { seed: 7 }); draw1('killer', Kc, 27 * k, lit.kill, { seed: 13 });
      /* النتائج */
      for (let i = 0; i < 6; i++) { const q = i / 6 * TAU + t * 0.12; body(g, oB[0] + cos(q) * 19 * k, oB[1] + sin(q) * 20 * k, 0.68 * k, q, P, lit.anti); } germ(g, oB[0], oB[1], 0.5 * k, P, t, { a: 1 - 0.55 * lit.anti });
      const v = lit.kill; cell(g, oK[0], oK[1], 22 * k, P.body, t, { seed: 11, a: 1 - 0.7 * v, wob: 0.03 + 0.13 * v, nuc: 0.45 }); for (let i = 0; i < 7; i++) { const q = i / 7 * TAU; mark(g, oK[0] + cos(q) * (24 + 6 * v) * k, oK[1] + sin(q) * (24 + 6 * v) * k, 3.4, P.anti, q); }
      const N = (s, p, dy, col) => chip(g, K, C, s, p[0], p[1] + dy, col, { w: w, size: 11, max: w * 0.27 });
      N('أكولة كبيرة', M, 48 * k, P.macro); N('مساعدة', H, 41 * k, P.helper); N('بائية', Bc, -39 * k, P.b); N('قاتلة', Kc, 41 * k, P.killer); N(lit.anti > 0.5 ? 'أجسام مضادة' : 'لا أجسام', oB, -39 * k, lit.anti > 0.5 ? P.b : C.red); N(v > 0.5 ? 'تتحلل المصابة' : 'تبقى مصابة', oK, 41 * k, v > 0.5 ? P.killer : C.red); N('مسبب المرض', [X(0.86), 62], -27, P.germ);
      const m = [X(0.25), 151], mm = Math.max(lit.memB, lit.memT); g.save(); g.globalAlpha *= 0.3 + 0.7 * mm; if (lit.memT > 0.03) cell(g, m[0] - 13, m[1] - 5, 12 * lit.memT, P.killer, t, { seed: 4 }); if (lit.memB > 0.03) cell(g, m[0] + 13, m[1] - 5, 12 * lit.memB, P.b, t, { seed: 5 }); g.strokeStyle = P.memory; g.setLineDash([6, 5]); g.lineWidth = 1.8; g.beginPath(); g.ellipse(m[0], m[1] - 5, 32, 19, 0, 0, TAU); g.stroke(); g.restore(); N(mm > 0.5 ? 'خلايا ذاكرة' : 'لا ذاكرة', m, 25, mm > 0.5 ? P.memory : C.red);
    }
    K.conclusion(box, 'يهاجم فيروس HIV الخلايا التائية المساعدة مسببا فشل جهاز المناعة.', 162); K.sketch(box); sync(); note(); cv.redraw();
  }

  /* ===================== التبويب 3: الأولية والثانوية ===================== */
  function curveTab(box, K) {
    let sl = null, first = 'inf', next = 'x', wk = 0, run = false, guess = '', told = true; const done = {};
    box.appendChild(K.h('p', { class: 'lab22-goal', text: 'اختر ما يحدث في كل مرة، وتوقع شكل الاستجابة الثانية قبل تشغيل الأسابيع.' }));
    const show = quests(K, box, RUNS.map(r => RUN_LABEL[r])), cv = K.canvas(box, { height: 336, alt: '', draw: draw });
    const mk = (o, lab, list, set) => { const c = K.choice(box, { label: lab, options: list, value: o, onChange: v => { set(v); wk = 0; run = false; told = true; guess = ''; intro(); cv.redraw(); } }); c.buttons.forEach(wide); return c; };
    mk(first, 'المرة الأولى', FIRST, v => { first = v; }); mk(next, 'المرة الثانية', NEXT, v => { next = v; });
    const q = box.appendChild(K.h('span', { class: 'lab22-label', style: 'margin:0', text: 'توقع الاستجابة في المرة الثانية:' })); q.id = 'lab22-6-q';
    const bar = K.row(box); const b1 = wide(K.button(bar, 'أولية: بطيئة صغيرة', () => start('primary'), { primary: true })), b2 = wide(K.button(bar, 'ثانوية: سريعة كبيرة', () => start('secondary'), { primary: true })); [b1, b2].forEach(b => b.setAttribute('aria-describedby', q.id));
    sl = K.slider(box, { label: 'استعرض الأسابيع', min: 0, max: WEEKS, step: 0.5, value: 0, format: v => 'الأسبوع ' + v, onInput: v => { wk = v; run = false; if (!told) finish(); lock(); alt(); cv.redraw(); } }); const say = K.feedback(box);
    const lock = () => { b1.disabled = b2.disabled = run; };
    function start(g) { guess = g; told = false; wk = 0; run = true; lock(); say('تمر الأسابيع… راقب المنحنى بعد التعرض الثاني.', ''); if (K.reduced()) { wk = WEEKS; run = false; finish(); } cv.redraw(); }
    function finish() { told = true; run = false; lock(); done[runKey(first, next)] = 1; show(RUNS.map(r => done[r])); const ok = guess === kindOf(first, next), n = RUNS.filter(r => done[r]).length; say((ok ? 'توقع صحيح. ' : 'ليست كما توقعت. ') + explain(first, next) + (n === 4 ? ' أكملت التجارب الأربع.' : ''), ok ? 'ok' : 'bad'); sl.set(Math.round(wk * 2) / 2); alt(); }
    function intro() { lock(); sl.set(0); alt(); say(first === 'ready' ? 'الأجسام الجاهزة صنعها شخص آخر أو حيوان ثم حقنت في الجسم. هل يبقى منها أثر؟' : first === 'vac' ? 'يحتوي التطعيم على مسبب مرض ميت أو ضعيف لا يسبب المرض. ماذا يترك في الجسم؟' : 'يدخل مولد الضد X الجسم للمرة الأولى. ماذا يترك بعده؟', ''); }
    function alt() { const L = level(first, next, wk); cv && cv.setAlt('وعاء دموي فوق رسم بياني لمستوى الأجسام المضادة خلال 12 أسبوعا. الأسبوع ' + Math.round(wk) + '. المستوى ' + (Math.max(L.x, L.y) > 0.6 ? 'مرتفع' : Math.max(L.x, L.y) > 0.15 ? 'متوسط' : 'منخفض') + '.'); }
    function draw(g, w, h, t, dt, C) {
      if (run && dt) { wk = Math.min(WEEKS, wk + dt * 1.35); const s = Math.floor(wk * 2) / 2; if (sl && +sl.input.value !== s) sl.set(s); if (wk >= WEEKS) { run = false; setTimeout(finish, 0); } }
      const P = PAL[C.theme], T = (s, x, y, o) => K.text(g, s, x, y, Object.assign({ size: 11.5, color: C.ink }, o || {})), L = level(first, next, wk), VH = 118, k = clamp(w / 380, 0.86, 1.2), mem = memoryAt(first, wk);
      /* الوعاء الدموي */
      const wl = g.createLinearGradient(0, 0, 0, VH + 16); wl.addColorStop(0, tone(P.wall, 0.15)); wl.addColorStop(0.5, tone(P.wall, -0.5)); wl.addColorStop(1, tone(P.wall, -0.1)); g.fillStyle = wl; g.fillRect(0, 0, w, VH + 16); const pl = g.createLinearGradient(0, 8, 0, VH + 8); pl.addColorStop(0, P.plasma[1]); pl.addColorStop(0.4, P.plasma[0]); pl.addColorStop(1, P.plasma[1]); g.fillStyle = pl; g.fillRect(0, 8, w, VH);
      for (let i = 0; i * 32 < w + 32; i++) [4, VH + 12].forEach((y, j) => { g.fillStyle = tone(P.wall, 0.35, 0.5); g.beginPath(); g.ellipse(i * 32 + j * 16, y, 13, 3, 0, 0, TAU); g.fill(); });
      g.save(); g.beginPath(); g.rect(0, 8, w, VH); g.clip();
      const N = Math.round(w / 9); for (let i = 0; i < N; i++) { const on = clamp(L.x * N * 1.05 - i, 0, 1), sp = 9 + (i % 5) * 3, x = w + 14 - ((t * sp + i * 0.618 * (w + 28)) % (w + 28)), y = 20 + ((i * 0.379) % 1) * (VH - 24); body(g, x, y, 0.72 * k, i + 0.3 * sin(t * 0.6 + i), P, on); const oy = clamp(L.y * N * 1.05 - i, 0, 1); if (oy) body(g, x + 13, y + 5, 0.72 * k, i * 2 + 0.3 * sin(t * 0.6 + i), P, oy, 'y'); }
      const visit = (w0, kind, al) => { const d = wk - w0; if (d < -0.02 || d > 2.6) return; for (let i = 0; i < 4; i++) germ(g, w * (0.2 + 0.2 * i) + 8 * sin(t * 0.7 + i * 2), 34 + (i % 2) * 48 + 5 * sin(t + i), 0.62 * k, P, t, { a: al * seg(d, -0.02, 0.12) * (1 - seg(d, kindOf(first, next) === 'secondary' && w0 ? 0.7 : 1.7, kindOf(first, next) === 'secondary' && w0 ? 1.2 : 2.6)), kind: kind, rot: i }); };
      if (first !== 'ready') visit(0, 'x', first === 'vac' ? 0.55 : 1); visit(SECOND, next, 1);
      if (mem > 0) [[0.16, 88], [0.86, 44]].forEach((m, i) => { const x = w * m[0], y = m[1] + 3 * sin(t + i), r = 15 * k * mem; cell(g, x, y, r, i ? P.b : P.helper, t, { seed: 21 + i, a: mem, glow: 0.7 * mem }); g.strokeStyle = tone(P.memory, 0.1, mem); g.lineWidth = 2; g.setLineDash([6, 4]); g.beginPath(); g.arc(x, y, r * 1.28, 0, TAU); g.stroke(); g.setLineDash([]); });
      g.restore(); const now = wk < 0.05 ? '' : hasMemory(first) ? (mem > 0.5 ? 'خلايا ذاكرة ضد X' : 'لم تتكون الذاكرة بعد') : 'لا خلايا ذاكرة'; if (now) chip(g, K, C, now, w / 2, VH + 3, mem > 0.5 ? P.memory : C.red, { w: w });
      /* الرسم البياني: الزمن من اليسار كما في الكتاب */
      const x0 = 30, x1 = w - 12, y0 = h - 34, y1 = VH + 40, X = q => mix(x0, x1, q / WEEKS), Y = v => mix(y0, y1, v), red = C.red, blue = C.sky;
      g.strokeStyle = C.faint; g.lineWidth = 1; for (let i = 0; i <= WEEKS; i += 2) { g.beginPath(); g.moveTo(X(i), y1); g.lineTo(X(i), y0); g.stroke(); T(String(i), X(i), y0 + 11, { size: 11, color: C.muted }); }
      g.strokeStyle = C.line; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x0, y1 - 4); g.lineTo(x0, y0); g.lineTo(x1, y0); g.stroke(); T('الأسابيع', w / 2, h - 9, { size: 11, color: C.muted }); g.save(); g.translate(13, (y0 + y1) / 2); g.rotate(-Math.PI / 2); T('مستوى الأجسام المضادة', 0, 0, { size: 11, color: C.muted, max: y0 - y1 }); g.restore();
      const plot = (key, from, to, col) => { if (to <= from) return; const n = Math.ceil((to - from) * 14) + 1, F = i => { const q = from + (to - from) * i / n; return [X(q), Y(level(first, next, q)[key])]; }; g.beginPath(); g.moveTo(X(from), y0); for (let i = 0; i <= n; i++) { const p = F(i); g.lineTo(p[0], p[1]); } g.lineTo(X(to), y0); g.closePath(); const f = g.createLinearGradient(0, y1, 0, y0); f.addColorStop(0, tone(col, 0, 0.42)); f.addColorStop(1, tone(col, 0, 0.03)); g.fillStyle = f; g.fill(); g.beginPath(); for (let i = 0; i <= n; i++) { const p = F(i); g[i ? 'lineTo' : 'moveTo'](p[0], p[1]); } g.strokeStyle = col; g.lineWidth = 3; g.lineJoin = g.lineCap = 'round'; g.stroke(); };
      const sec = kindOf(first, next) === 'secondary'; plot('x', 0, Math.min(wk, SECOND), first === 'ready' ? C.amber : blue); if (next === 'x') plot('x', SECOND, wk, sec ? red : blue); else { plot('x', SECOND, wk, blue); plot('y', SECOND, wk, P.other); }
      const ev = (q, s, col) => { g.strokeStyle = tone(col, 0, 0.9); g.lineWidth = 1.6; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(X(q), y0); g.lineTo(X(q), y1 + 6); g.stroke(); g.setLineDash([]); chip(g, K, C, s, X(q) + (q ? 0 : 46), y1 + 2, col, { w: w, size: 11 }); };
      ev(0, first === 'inf' ? 'التعرض الأول' : first === 'vac' ? 'تطعيم' : 'أجسام منقولة', first === 'ready' ? C.amber : blue); ev(SECOND, next === 'x' ? 'التعرض ل X' : 'التعرض ل Y', next === 'x' ? red : P.other);
      if (wk > 3.2) T(first === 'ready' ? 'حماية مؤقتة' : 'استجابة أولية', X(3.5), Y(0.5), { size: 11.5, color: first === 'ready' ? C.amber : blue, max: X(5.7) - X(1.2) }); if (wk > 9.4) T(sec ? 'استجابة ثانوية' : 'استجابة أولية', X(sec ? 10.1 : 9.5), sec ? Y(0.3) : Y(0.5), { size: 11.5, color: sec ? (C.theme === 'dark' ? '#ffd0d6' : red) : next === 'y' ? P.other : blue });
      if (wk > 0) { const v = Math.max(L.x, L.y); g.fillStyle = C.ink; g.beginPath(); g.arc(X(wk), Y(v), 4.6, 0, TAU); g.fill(); }
    }
    K.conclusion(box, 'تحدث الاستجابة الثانوية أسرع من الأولية، وتكون أكبر، وتستمر الخلايا الذاكرة في العمل وقتا أطول. لذلك يعد التطعيم فعالا في الوقاية من المرض.', 161); K.sketch(box);
    intro(); show([]); cv.redraw();
  }

  window.BioLabs22.define('6-1', (el, K) => {
    const bd = K.lab(el, { title: 'مختبر الاستجابة المناعية', goal: 'اكتشف كيف تتعاون الخلايا ضد مسبب المرض، ولماذا يكون اللقاء الثاني أسرع.' });
    K.tabs(bd, [{ label: 'خطوات الاستجابة', mount: b => orderTab(b, K) }, { label: 'عطل خلية', mount: b => whatIfTab(b, K) }, { label: 'أولية وثانوية', mount: b => curveTab(b, K) }]);
  });
})();
