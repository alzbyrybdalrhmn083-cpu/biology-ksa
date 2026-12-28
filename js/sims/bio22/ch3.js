/* =====================================================================
 * biology-ksa — js/sims/bio22/ch3.js — تجارب الفصل 3 «أجهزة الدوران والتنفس والإخراج»
 * 3-1: توافق فصائل الدم ABO (الجدول 3-1، ص 70)، وبنك الدم مع العامل Rh (ص 70)
 * 3-2: الشهيق والزفير بالحجاب الحاجز، وسرعة التنفس وثاني أكسيد الكربون (ص 74)
 * 3-3: الترشيح وإعادة الامتصاص في الوحدة الكلوية (ص 78–79)، والرقم الهيدروجيني (ص 79)
 * المنطق دوال خالصة تصدر إلى Node (tests/bio22-labs/ch3.js)، والرسم أسفلها للمتصفح فقط.
 * ===================================================================== */
(function () {
  'use strict';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k;
  const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  function rand(seed) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ---------- 1) فصائل الدم ----------
   * القاعدة: تتكتل خلايا المتبرع إذا حملت مولد ضد يوجد له جسم مضاد في بلازما المستقبل.
   * النوع نص مثل 'A' أو 'AB-'. بلا إشارة: يختبر ABO وحده. */
  const ABO = ['A', 'B', 'AB', 'O'];
  const group = t => t.replace(/[+-]/, ''), rh = t => t.slice(-1) === '+' ? '+' : t.slice(-1) === '-' ? '-' : '';
  const antigens = t => (group(t) === 'O' ? [] : group(t).split('')).concat(rh(t) === '+' ? ['Rh'] : []);
  const antibodies = t => ['A', 'B'].filter(a => group(t).indexOf(a) < 0);
  /* مولدات الضد التي تسبب التكتل */
  const clash = (donor, recip) => antigens(donor).filter(a => a === 'Rh' ? rh(recip) === '-' : antibodies(recip).indexOf(a) >= 0);
  const compatible = (donor, recip) => clash(donor, recip).length === 0;
  const STOCK = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+'], PATIENTS = ['AB+', 'B-', 'AB-', 'O+', 'O-'];
  /* هل يكفي المخزون بقية المرضى؟ كيس واحد لكل مريض */
  function canServe(stock, people) {
    if (!people.length) return true;
    return stock.some((b, i) => compatible(b, people[0]) && canServe(stock.filter((_, k) => k !== i), people.slice(1)));
  }
  /* نتيجة اختيار كيس: clump تكتل، scarce متوافق لكن مريضا آخر لن يجد غيره، ok */
  function pickBag(stock, people, bag) {
    const bad = clash(bag, people[0]); if (bad.length) return { kind: 'clump', by: bad };
    const left = stock.filter(b => b !== bag), rest = people.slice(1);
    if (canServe(left, rest)) return { kind: 'ok', left: left };
    return { kind: 'scarce', who: rest.find(p => !left.some(b => compatible(b, p))) || null };
  }
  /* مشهد الوعاء: خلايا المستقبل والمتبرع والأجسام المضادة في مستطيل w×h، والجريان نحو اليسار */
  const CR = 13.5;
  function scene(donor, recip, w, h, seed) {
    const r = rand(seed || 7), by = clash(donor, recip), own = Math.round(clamp(w / 27, 11, 17)), cells = [], abs = [];
    for (let i = 0; i < own; i++) cells.push({ own: true, x: (i + 0.5) / own * w, y: CR + 4 + r() * (h - 2 * CR - 8), rot: r() * 6.28, tilt: 0.72 + r() * 0.28, sp: 0.8 + r() * 0.4, wait: 0, bind: 0 });
    for (let i = 0; i < 10; i++) cells.push({ own: false, x: w * 0.82 + (r() - 0.5) * 8, y: -CR, rot: r() * 6.28, tilt: 0.78 + r() * 0.22, sp: 0.8 + r() * 0.4, wait: 0.25 + i * (by.length ? 0.32 : 0.42), bind: 0, nest: i % 2, lane: h * (0.16 + 0.68 * ((i * 0.618) % 1)) });
    const kinds = antibodies(recip).concat(by.indexOf('Rh') >= 0 ? ['Rh'] : []);
    kinds.forEach(k => { const n = kinds.length > 1 ? 6 : 8; for (let i = 0; i < n; i++) abs.push({ kind: k, x: (i + r()) / n * w, y: 10 + r() * (h - 20), rot: r() * 6.28, sp: 0.7 + r() * 0.5, on: by.indexOf(k) >= 0, bind: 0, seen: k === 'Rh' ? 0 : 1, cell: own + abs.length % 10 }); });
    return { w: w, h: h, cells: cells, abs: abs, by: by, t: 0, clump: 0 };
  }
  function flowStep(s, dt, go) {
    const w = s.w, h = s.h, bad = s.by.length > 0; if (go) s.t += dt;
    const nest = [[w * 0.36, h * 0.40], [w * 0.60, h * 0.62]], v0 = 32 * (1 - 0.86 * s.clump); let held = 0;
    s.cells.forEach(c => {
      if (!c.own && s.t < c.wait) return;
      const age = s.t - c.wait, prof = 1 - 0.55 * Math.pow(Math.abs(c.y / h - 0.5) * 2, 2);
      if (!c.own && c.y < CR + 3) { c.y += 46 * dt; c.x -= 10 * dt; return; }
      if (!c.own && bad && age > 1.1) {
        const n = nest[c.nest], dx = n[0] - c.x, dy = n[1] - c.y, d = Math.hypot(dx, dy) || 1, v = Math.min(62, d * 2.2);
        c.x += dx / d * v * dt; c.y += dy / d * v * dt; if (d < 48) { c.bind = Math.min(1, c.bind + dt * 1.1); held++; }
      } else {
        c.x -= v0 * prof * c.sp * dt; c.y += Math.sin(s.t * 0.6 + c.rot * 3) * 3 * dt; c.rot += 0.12 * dt * (c.sp - 1); if (!c.own) c.y += clamp((c.lane - c.y) * 0.9, -34, 34) * dt;
        if (c.x < -CR - 6) { c.x = w + CR + 6; if (!c.own) c.y = c.lane; }
      }
    });
    const cs = s.cells;
    for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
      const a = cs[i], b = cs[j]; if ((!a.own && s.t < a.wait) || (!b.own && s.t < b.wait)) continue;
      const near = CR * 2 * (a.bind > 0 && b.bind > 0 ? 0.9 : 1.02 + (a.own || b.own ? 0.02 : 0.3)), dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01;
      if (d >= near) continue;
      const k = (near - d) / d * Math.min(0.5, dt * 6), ma = a.bind > 0 && !b.bind ? 0.2 : 1, mb = b.bind > 0 && !a.bind ? 0.2 : 1;
      a.x -= dx * k * ma; a.y -= dy * k * ma; b.x += dx * k * mb; b.y += dy * k * mb;
    }
    cs.forEach(c => { if (c.own || (s.t > c.wait && c.y > CR + 2)) c.y = clamp(c.y, CR + 2, h - CR - 2); });
    s.clump += ((bad && held >= 6 ? 1 : 0) - s.clump) * Math.min(1, dt * 1.2);
    s.abs.forEach(a => {
      const c = cs[a.cell];
      if (a.on && s.t > 0.6) a.seen = Math.min(1, a.seen + dt * 0.9);
      if (a.on && c && c.bind > 0.3) {
        a.bind = Math.min(1, a.bind + dt * 0.8);
        /* يلتصق بحافة الخلية في اتجاه أقرب خلية متكتلة إليها */
        let q = null, m = 1e9; cs.forEach(o => { if (o === c || !(o.bind > 0) || o.nest !== c.nest) return; const d = Math.hypot(o.x - c.x, o.y - c.y); if (d < m) { m = d; q = o; } });
        const n = nest[c.nest], tx = q ? (c.x + q.x) / 2 : c.x + (c.x - n[0]) * 0.4, ty = q ? (c.y + q.y) / 2 : c.y + (c.y - n[1]) * 0.4, k = Math.min(1, dt * 3);
        a.x += (tx - a.x) * k; a.y += (ty - a.y) * k; a.rot += (Math.atan2(c.y - ty, c.x - tx) + Math.PI / 2 - a.rot) * k;
      } else { a.x -= v0 * 0.8 * a.sp * dt; a.rot += dt * 0.25 * (a.sp - 0.95); if (a.x < -10) a.x = w + 10; }
    });
    return s;
  }
  function runScene(s) { for (let i = 0; i < 360; i++) flowStep(s, 1 / 30, true); return s; }

  /* ---------- 2) الحركات التنفسية ----------
   * v: اتساع تجويف الصدر (0 زفير كامل .. 1 شهيق كامل)، pull: انقباض الحجاب الحاجز (0..1) */
  const chest = () => ({ v: 0, flow: 0 });
  function breathe(s, pull, dt) {
    const d = clamp((clamp(pull, 0, 1) - s.v) * 5, -0.75, 0.75) * dt, v = Math.abs(pull - s.v) < 0.004 ? clamp(pull, 0, 1) : clamp(s.v + d, 0, 1);
    return { v: v, flow: dt > 0 ? (v - s.v) / dt : 0 };
  }
  const airPhase = s => s.flow > 0.02 ? 'in' : s.flow < -0.02 ? 'out' : s.v > 0.9 ? 'full' : s.v < 0.1 ? 'rest' : 'hold';
  const STEPS = {
    in: { label: 'الشهيق', items: ['تنقبض عضلة الحجاب الحاجز', 'يتسع تجويف الصدر', 'يدخل الهواء إلى الرئتين'], hints: ['ابدأ بالعضلة: ما الذي يغير حجم الصدر؟', 'لا يدخل الهواء قبل أن يتسع له المكان.', ''] },
    out: { label: 'الزفير', items: ['تنبسط عضلة الحجاب الحاجز', 'يرتفع الحجاب الحاجز إلى أعلى', 'يقل حجم تجويف الصدر', 'يندفع الهواء إلى الخارج'], hints: ['ابدأ بالعضلة: ماذا يحدث لها أولا؟', 'العضلة انبسطت، فأين يتحرك الحجاب الحاجز؟', 'لماذا يصبح الضغط عاليا في الرئتين؟ انظر إلى حجم الصدر.', ''] }
  };
  const orderPick = (kind, got, i) => i === got ? { ok: true, done: got + 1 === STEPS[kind].items.length } : { ok: false, hint: STEPS[kind].hints[got] };
  /* سرعة التنفس: كلما ارتفع CO2 زادت السرعة، والتنفس الأسرع يخلص الدم منه (علاقة نوعية) */
  const LEVEL = { rest: 0.2, walk: 0.48, fast: 0.8 }, CLEAR = 0.5;
  const rate = c => 0.04 + 0.95 * clamp(c, 0, 1);
  const make = act => CLEAR * LEVEL[act] * rate(LEVEL[act]);
  const co2Step = (c, act, dt) => clamp(c + (make(act) - CLEAR * c * rate(c)) * dt, 0, 1);
  function co2Settle(act) { let c = 0.2; for (let i = 0; i < 2000; i++) c = co2Step(c, act, 0.05); return c; }

  /* ---------- 3) الوحدة الكلوية ---------- */
  const FATES = [{ id: 'stay', label: 'لا يرشح ويبقى في الدم' }, { id: 'back', label: 'يرشح ثم يعاد إلى الدم' }, { id: 'out', label: 'يرشح ويخرج مع البول' }];
  const STUFF = [
    { id: 'water', name: 'الماء', fate: 'back', part: 4, why: 'يرشح الماء ثم يعاد الكثير منه إلى الدم، ويخرج الزائد مع البول (ص 79).', hint: { stay: 'الماء صغير، والدم تحت ضغط كبير يدفعه عبر جدار الشعيرات.', out: 'يخرج الزائد فقط. لو خرج كله لفقد الجسم معظم مائه.' } },
    { id: 'protein', name: 'البروتين', fate: 'stay', why: 'البروتينات جسيمات كبيرة الحجم، فتبقى في الدم (ص 78).', hint: { back: 'قارن حجمه بجدار الشعيرات: هل يعبره أصلا؟', out: 'قارن حجمه بجدار الشعيرات: هل يعبره أصلا؟' } },
    { id: 'glucose', name: 'الجلوكوز', fate: 'back', why: 'الجلوكوز مادة مفيدة ذائبة، يرشح ثم يعاد امتصاصه (ص 79).', hint: { stay: 'الجلوكوز ذائب في الماء، فيندفع معه إلى محفظة بومان.', out: 'هل يتخلص الجسم من مادة مفيدة؟ تابع الأنابيب الملتوية.' } },
    { id: 'urea', name: 'اليوريا', fate: 'out', why: 'اليوريا من الفضلات النيتروجينية، ترشح وتخرج مع البول (ص 78–79).', hint: { stay: 'اليوريا ذائبة في الماء، فتندفع معه عبر جدار الشعيرات.', back: 'اليوريا من الفضلات: هل يحتاج إليها الدم؟' } },
    { id: 'rbc', name: 'خلايا الدم الحمراء', fate: 'stay', why: 'خلايا الدم الحمراء كبيرة الحجم، فتبقى في الدم (ص 78).', hint: { back: 'الخلية أكبر من أن تعبر جدار الشعيرات.', out: 'الخلية أكبر من أن تعبر جدار الشعيرات.' } },
    { id: 'salt', name: 'الأملاح المعدنية', fate: 'back', part: 4, why: 'الأملاح المعدنية مواد مفيدة، يعاد امتصاص الكثير منها إلى الدم (ص 79).', hint: { stay: 'الأملاح ذائبة في الماء، فتندفع معه إلى محفظة بومان.', out: 'الأملاح من المواد المفيدة: ماذا تفعل بها الأنابيب الملتوية؟' } }
  ];
  /* محطات المادة. n: رقم الجسيم، وواحد من كل part جسيمات من الماء والأملاح زائد يخرج مع البول */
  function journey(id, n, reabsorb) {
    const s = STUFF.find(x => x.id === id), path = ['artery', 'glomerulus'];
    if (s.fate === 'stay') return path.concat('capillary', 'vein');
    path.push('capsule', 'tubule');
    const back = reabsorb !== false && s.fate === 'back' && !(s.part && n % s.part === s.part - 1);
    return path.concat(back ? ['capillary', 'vein'] : ['duct', 'ureter']);
  }
  /* الرقم الهيدروجيني: a كمية H+ في الدم (0..1)، والمدى في الكتاب 6.5–7.5 */
  const RANGE = [6.5, 7.5], SECRETE = { off: 0, low: 0.035, high: 0.13 }, ACID = 0.035;
  const pH = a => 8 - 2 * clamp(a, 0, 1);
  const acidStep = (a, sec, dt) => clamp(a + (ACID - SECRETE[sec]) * dt, 0, 1);
  const pHZone = a => { const p = pH(a); return p < RANGE[0] ? 'low' : p > RANGE[1] ? 'high' : 'ok'; };
  /* المهمة: الرجوع إلى المدى ثم البقاء فيه مدة need ثانية */
  const hold = (t, a, dt, need) => pHZone(a) === 'ok' ? Math.min(need, t + dt) : 0;

  const LOGIC = { ABO, antigens, antibodies, clash, compatible, STOCK, PATIENTS, canServe, pickBag, scene, flowStep, runScene, CR, chest, breathe, airPhase, STEPS, orderPick, LEVEL, rate, make, co2Step, co2Settle, FATES, STUFF, journey, RANGE, SECRETE, pH, acidStep, pHZone, hold };
  if (typeof module !== 'undefined' && module.exports) module.exports = LOGIC;
  if (typeof window === 'undefined' || !window.BioLabs22) return;

  /* ===================== أدوات الرسم ===================== */
  const TAU = Math.PI * 2, ltr = t => '\u200E' + t + '\u200E';   /* الإشارة تبقى يمين الحرف داخل النص العربي */
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const css = (c, a) => 'rgba(' + c.map(v => Math.round(clamp(v, 0, 255))).join(',') + ',' + (a === undefined ? 1 : a) + ')';
  const tone = (h, k, a) => css(rgb(h).map(v => k > 0 ? mix(v, 255, k) : v * (1 + k)), a);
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
  /* قرص مقعر الوجهين */
  function disc(g, x, y, r, col) {
    g.fillStyle = rad(g, x, y, 0, r, [[0, tone(col, -0.42)], [0.3, tone(col, -0.3)], [0.62, tone(col, 0.1)], [0.82, tone(col, 0.22)], [1, tone(col, -0.4)]]); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.42)'; g.lineWidth = r * 0.14; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, r * 0.76, Math.PI * 1.08, Math.PI * 1.55); g.stroke();
  }
  function path(g, pts) { g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); }
  function tube(g, pts, w, layers) { g.lineCap = 'round'; g.lineJoin = 'round'; layers.forEach(l => { g.save(); if (l[2]) g.translate(-w * l[2], -w * l[2]); g.strokeStyle = l[1]; g.lineWidth = w * l[0]; path(g, pts); g.stroke(); g.restore(); }); }
  /* منحنى Catmull-Rom بنقاط متساوية التباعد */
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
  function touch(root) { root.querySelectorAll('button').forEach(b => { b.style.minHeight = '44px'; }); root.querySelectorAll('input[type=range]').forEach(i => { i.style.height = '44px'; }); }
  const wide = b => { b.style.flex = '1 1 0'; return b; };
  const markDone = (c, i, label, d) => { c.textContent = (d ? '✓ ' : i + 1 + ' ') + label; c.style.color = d ? 'var(--ui-ok)' : ''; c.style.borderColor = d ? 'var(--ui-ok)' : ''; c.style.borderStyle = d ? 'solid' : ''; };
  function quests(K, box, labels) {
    const r = K.row(box); r.setAttribute('role', 'list'); r.setAttribute('aria-label', 'المهمات');
    const cs = labels.map((l, i) => { const c = r.appendChild(K.h('span', { role: 'listitem', class: 'lab22-sketch', style: 'flex:1 1 auto;text-align:center;font-size:.8rem;padding:4px 8px;border-radius:10px' })); markDone(c, i, l, false); return c; });
    return done => cs.forEach((c, i) => markDone(c, i, labels[i], done[i]));
  }

  /* ===================== 3-1 فصائل الدم ===================== */
  const BL = {
    dark: { own: '#b5283a', donor: '#ff7a5c', A: '#4cc3ff', B: '#ffc93d', Rh: '#c39bff', wall: '#b8505c', plasma: ['#4a331c', '#33200f'], bag: '#9c1f33' },
    light: { own: '#b9293c', donor: '#fb7a55', A: '#1583cf', B: '#d99400', Rh: '#7c4ddb', wall: '#d9808a', plasma: ['#fff6df', '#fbe7bd'], bag: '#a8233a' }
  };
  /* شكل كل مولد ضد: A كرة، B مثلث، Rh معين. رأسا الجسم المضاد من الشكل نفسه */
  function mark(g, kind, x, y, r, P, ang) {
    if (kind === 'A') return sphere(g, x, y, r, P.A);
    g.save(); g.translate(x, y); g.rotate((ang || 0) + Math.PI / 2); g.beginPath();
    if (kind === 'B') { g.moveTo(0, -r * 1.3); g.lineTo(r * 1.15, r * 0.85); g.lineTo(-r * 1.15, r * 0.85); } else { g.moveTo(0, -r * 1.3); g.lineTo(r, 0); g.lineTo(0, r * 1.3); g.lineTo(-r, 0); }
    g.closePath(); g.lineJoin = 'round'; g.fillStyle = lin(g, -r, -r, r, r, [[0, tone(P[kind], 0.55)], [0.5, P[kind]], [1, tone(P[kind], -0.35)]]); g.fill(); g.strokeStyle = tone(P[kind], -0.3); g.lineWidth = 0.8; g.stroke(); g.restore();
  }
  function cellSprite(sp, theme, type, own) {
    const P = BL[theme], ag = antigens(type), R = CR, S = 2 * R + 14;
    return sp.get('c' + theme + type + own, S, S, g => {
      const c = S / 2;
      if (ag.length) for (let i = 0; i < 6; i++) { const a = i * TAU / 6, k = ag[i % ag.length]; g.strokeStyle = tone(P[k], -0.2); g.lineWidth = 1.6; g.beginPath(); g.moveTo(c + Math.cos(a) * R * 0.9, c + Math.sin(a) * R * 0.9); g.lineTo(c + Math.cos(a) * (R + 2.5), c + Math.sin(a) * (R + 2.5)); g.stroke(); mark(g, k, c + Math.cos(a) * (R + 3), c + Math.sin(a) * (R + 3), 3.1, P, a); }
      disc(g, c, c, R, own ? P.own : P.donor);
    });
  }
  const bodySprite = (sp, theme, kind) => sp.get('y' + theme + kind, 24, 26, g => {
    const P = BL[theme], c = P[kind]; g.lineCap = 'round'; g.lineJoin = 'round';
    [[4, tone(c, -0.45)], [2.6, tone(c, 0.15)], [0.9, tone(c, 0.65)]].forEach(l => { g.strokeStyle = l[1]; g.lineWidth = l[0]; g.beginPath(); g.moveTo(12, 23); g.lineTo(12, 13); g.lineTo(5, 6); g.moveTo(12, 13); g.lineTo(19, 6); g.stroke(); });
    /* تجويف عند كل طرف يطابق شكل مولد الضد */
    [5, 19].forEach(x => mark(g, kind, x, 5, 2.9, P, -Math.PI / 2));
  });
  function bag(g, x, y, w, h, type, P, K, level) {
    const r = 9; const shape = () => { g.beginPath(); g.moveTo(x - w / 2 + r, y); g.lineTo(x + w / 2 - r, y); g.quadraticCurveTo(x + w / 2, y, x + w / 2, y + r); g.lineTo(x + w / 2, y + h - 16); g.quadraticCurveTo(x + w / 2, y + h - 3, x + 7, y + h); g.lineTo(x - 7, y + h); g.quadraticCurveTo(x - w / 2, y + h - 3, x - w / 2, y + h - 16); g.lineTo(x - w / 2, y + r); g.quadraticCurveTo(x - w / 2, y, x - w / 2 + r, y); g.closePath(); };
    g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 9; g.shadowOffsetY = 3; shape(); g.fillStyle = 'rgba(255,235,235,.28)'; g.fill(); g.restore();
    g.save(); shape(); g.clip(); const top = y + mix(h * 0.8, 8, level); g.fillStyle = lin(g, x - w / 2, 0, x + w / 2, 0, [[0, tone(P.bag, -0.3)], [0.35, tone(P.bag, 0.25)], [1, tone(P.bag, -0.45)]]); g.fillRect(x - w / 2, top, w, h); g.fillStyle = tone(P.bag, 0.4, 0.7); g.beginPath(); g.ellipse(x, top, w / 2, 2.6, 0, 0, TAU); g.fill(); g.restore();
    shape(); g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = 1.4; g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.rect(x - w / 2 + 7, y + 14, w - 14, 21); g.fill(); K.text(g, ltr(type), x, y + 25, { size: 14, weight: 800, color: '#8d1226' });
    g.fillStyle = 'rgba(255,255,255,.26)'; g.fillRect(x - w / 2 + 4, y + 9, 3, h - 28);
  }
  /* لوحة النقل المشتركة بين التبويبين */
  function transfusion(box, K) {
    const sp = spriteBox(); K.onCleanup(sp.clear);
    let donor = 'A', recip = 'B', s = null, go = false, onEnd = null, W = 0; const TOP = 92, VH = 158, H = 300;
    const cv = K.canvas(box, { height: H, alt: '', draw: draw });
    function reset() { s = scene(donor, recip, W, VH); if (go && K.reduced()) runScene(s); }
    function draw(g, w, h, t, dt, C) {
      if (w !== W || !s) { W = w; reset(); }
      if (dt) flowStep(s, dt, go);
      const P = BL[C.theme], T = (q, x, y, o) => K.text(g, q, x, y, Object.assign({ size: 11.5, weight: 800, color: C.ink }, o || {}));
      const bx = w * 0.82 + 4, level = 1 - 0.6 * smooth(s.t / 3.4);
      /* المستقبل: ذراع مبسطة تنتهي عند الوعاء */
      const skin = C.theme === 'dark' ? '#c98f6e' : '#e2ab88';
      g.save(); g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 8; g.shadowOffsetY = 3; g.fillStyle = lin(g, 0, 26, 0, 66, [[0, tone(skin, 0.35)], [0.45, skin], [1, tone(skin, -0.4)]]); g.beginPath(); g.moveTo(-6, 30); g.bezierCurveTo(w * 0.14, 24, w * 0.24, 27, w * 0.36, 34); g.bezierCurveTo(w * 0.42, 32, w * 0.47, 31, w * 0.5, 36); g.bezierCurveTo(w * 0.52, 40, w * 0.5, 47, w * 0.45, 50); g.bezierCurveTo(w * 0.4, 56, w * 0.36, 56, w * 0.33, 55); g.bezierCurveTo(w * 0.2, 66, w * 0.1, 68, -6, 68); g.closePath(); g.fill(); g.restore();
      g.strokeStyle = tone('#5b6fb5', 0, 0.55); g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 48); g.bezierCurveTo(w * 0.12, 42, w * 0.2, 48, w * 0.32, 44); g.stroke();
      const lens = w * 0.17; g.fillStyle = lin(g, 0, 50, 0, TOP, [[0, tone(P.wall, 0.4, 0.4)], [1, tone(P.wall, 0.3, 0.05)]]); g.beginPath(); g.moveTo(lens - 9, 46); g.lineTo(lens + 9, 46); g.lineTo(w, TOP - 6); g.lineTo(0, TOP - 6); g.fill();
      g.strokeStyle = C.ink; g.lineWidth = 1.6; g.beginPath(); g.arc(lens, 46, 9, 0, TAU); g.stroke();
      T('المستقبل ' + ltr(recip), 10, 14, { align: 'left', size: 13 }); T('المتبرع', bx - 32, 22, { align: 'right', size: 12 });

      /* الوعاء الدموي */
      g.fillStyle = lin(g, 0, TOP - 10, 0, TOP + VH + 10, [[0, tone(P.wall, 0.15)], [0.05, P.wall], [0.5, tone(P.wall, -0.5)], [0.95, P.wall], [1, tone(P.wall, -0.4)]]); g.fillRect(0, TOP - 10, w, VH + 20);
      for (let i = 0; i * 34 < w + 34; i++) [TOP - 5, TOP + VH + 5].forEach((y, k) => { g.fillStyle = tone(P.wall, 0.35, 0.55); g.beginPath(); g.ellipse(i * 34 + k * 17, y, 14, 3.4, 0, 0, TAU); g.fill(); g.fillStyle = tone(P.wall, -0.5, 0.7); g.beginPath(); g.ellipse(i * 34 + k * 17, y, 3.6, 1.7, 0, 0, TAU); g.fill(); });
      g.save(); g.beginPath(); g.rect(0, TOP, w, VH); g.clip();
      g.fillStyle = lin(g, 0, TOP, 0, TOP + VH, [[0, tone(P.plasma[1], -0.25)], [0.2, P.plasma[0]], [0.75, P.plasma[0]], [1, tone(P.plasma[1], -0.25)]]); g.fillRect(0, TOP, w, VH);
      g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const y = TOP + 14 + (i * 37) % (VH - 24), x = w + 60 - ((t * 46 * (1 - 0.85 * s.clump) + i * 97) % (w + 120)); g.strokeStyle = tone(P.B, 0.5, 0.16); g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 34, y); g.stroke(); }
      s.clump > 0.02 && [[0.36, 0.4], [0.6, 0.62]].forEach(n => { g.fillStyle = rad(g, w * n[0], TOP + VH * n[1], 8, 64, [[0, 'rgba(255,60,60,' + 0.34 * s.clump + ')'], [1, 'rgba(255,60,60,0)']]); g.fillRect(w * n[0] - 64, TOP + VH * n[1] - 64, 128, 128); });
      const put = (img, x, y, S, rot, k) => { g.save(); g.translate(x, TOP + y); g.rotate(rot); g.scale(1, k); g.drawImage(img, -S / 2, -S / 2, S, S); g.restore(); };
      const S = 2 * CR + 14, mine = cellSprite(sp, C.theme, recip, true), his = cellSprite(sp, C.theme, donor, false);
      s.cells.forEach(c => { if (!c.own && s.t < c.wait) return; put(c.own ? mine : his, c.x, c.y, S, c.rot, c.tilt); });
      s.abs.forEach(a => { if (a.seen < 0.02) return; g.globalAlpha = a.seen; g.save(); g.translate(a.x, TOP + a.y); g.rotate(a.rot); g.drawImage(bodySprite(sp, C.theme, a.kind), -12, -13, 24, 26); g.restore(); g.globalAlpha = 1; });
      g.restore();

      /* أنبوب الكيس والكيس */
      [[7, 'rgba(255,255,255,.35)'], [4.6, tone(P.bag, go ? 0 : -0.35)], [1.4, tone(P.bag, 0.5)]].forEach(l => { g.strokeStyle = l[1]; g.lineWidth = l[0]; g.beginPath(); g.moveTo(bx, 62); g.bezierCurveTo(bx, 76, w * 0.82, 74, w * 0.82, TOP + 3); g.stroke(); });
      bag(g, bx, 3, 50, 62, donor, P, K, go ? level : 1);
      /* المفتاح: شكل كل مولد ضد وجسمه المضاد */
      const ks = ['A', 'B'].concat(/[+-]/.test(donor + recip) ? ['Rh'] : []), cw = w / ks.length, y = TOP + VH + 32;
      ks.forEach((k, i) => { const x = w - cw * (i + 0.5), n = ks.length > 2; mark(g, k, x + (n ? 34 : 58), y - 7, 4.4, P, -Math.PI / 2); g.drawImage(bodySprite(sp, C.theme, k), x + (n ? 26 : 50), y, 15, 16); T('مولد الضد ' + k, x + (n ? 26 : 48), y - 7, { align: 'right', size: 11, max: cw * 0.7 }); T('جسم مضاد ل ' + k, x + (n ? 26 : 48), y + 9, { align: 'right', size: 11, color: C.muted, max: cw * 0.7 }); });
      if (go && onEnd && (s.t > 4.6 || K.reduced())) { const f = onEnd; onEnd = null; setTimeout(f, 0); }
    }
    return {
      set: (d, r) => { donor = d; recip = r; go = false; onEnd = null; if (W) reset(); cv.setAlt('وعاء دموي للمستقبل ' + r + '، وكيس دم من المتبرع ' + d + ' لم ينقل بعد.'); cv.redraw(); },
      run: end => { go = true; onEnd = null; if (W) reset(); onEnd = end || null; const ok = compatible(donor, recip); cv.setAlt(ok ? 'دم المتبرع ' + donor + ' يجري مع دم المستقبل ' + recip + ' دون تكتل.' : 'خلايا دم المتبرع ' + donor + ' متكتلة في وعاء المستقبل ' + recip + '، والأجسام المضادة ملتصقة بها.'); cv.redraw(); }
    };
  }
  const named = a => a.map(x => x === 'Rh' ? 'Rh' : x).join(' و');
  const reason = (d, r) => {
    const c = clash(d, r); if (c.length) return 'في بلازما ' + r + ' أجسام مضادة ل ' + named(c) + ' التصقت بخلايا المتبرع فتكتلت، وقد يسد التكتل مجرى الدم.';
    const a = antigens(d); return !a.length ? 'خلايا O لا تحمل مولد ضد، فلا تجد الأجسام المضادة ما تلتصق به.' : !antibodies(r).length ? 'لا أجسام مضادة في بلازما AB، فلم تتكتل خلايا ' + d + '.' : 'لا توجد في بلازما ' + r + ' أجسام مضادة ل ' + named(a) + '.';
  };
  function aboTab(box, K) {
    let d = 'A', r = 'B', busy = false; const seen = {}, key = () => d + '>' + r;
    box.appendChild(K.h('p', { class: 'lab22-goal', text: 'اختر متبرعا ومستقبلا، وتوقع النتيجة قبل نقل الدم، حتى يكتمل الجدول.' }));
    const stage = transfusion(box, K), pair = box.appendChild(K.h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:8px 14px' })), opt = ABO.map(v => ({ value: v, label: v }));
    const pick = () => { if (!busy) { stage.set(d, r); say('هل تتكتل خلايا ' + d + ' في دم المستقبل ' + r + '؟ قارن مولد الضد بالأجسام المضادة.', ''); } sync(); };
    const cd = K.choice(pair, { label: 'دم المتبرع', options: opt, value: d, onChange: v => { d = v; busy = false; pick(); } }), cr = K.choice(pair, { label: 'دم المستقبل', options: opt, value: r, onChange: v => { r = v; busy = false; pick(); } });
    cd.buttons.concat(cr.buttons).forEach(wide);
    const bar = K.row(box), yes = wide(K.button(bar, 'متوافق', () => test(true), { primary: true })), no = wide(K.button(bar, 'تتكتل الخلايا', () => test(false), { primary: true }));
    const say = K.feedback(box), cap = box.appendChild(K.h('span', { class: 'lab22-label', style: 'margin:0' }));
    const tbl = box.appendChild(K.h('table', { style: 'table-layout:fixed' })), hd = tbl.appendChild(K.h('thead', {})).appendChild(K.h('tr', {}, K.h('th', { scope: 'col', style: 'font-size:.72rem;padding:4px 2px' }, K.h('span', { style: 'display:block', text: 'المتبرع ↓' }), K.h('span', { style: 'display:block', text: 'المستقبل ←' })))), cells = {};
    ABO.forEach(x => hd.appendChild(K.h('th', { scope: 'col', text: x }))); const tb = tbl.appendChild(K.h('tbody', {}));
    ABO.forEach(x => { const tr = tb.appendChild(K.h('tr', {}, K.h('th', { scope: 'row', text: x }))); ABO.forEach(y => { cells[x + '>' + y] = tr.appendChild(K.h('td', { text: '؟' })); }); });
    function sync() {
      const n = Object.keys(seen).length; cap.textContent = 'جدول النتائج: ' + n + ' من 16';
      Object.keys(cells).forEach(k => { const c = cells[k], q = k.split('>'), v = seen[k]; c.textContent = !v ? '؟' : compatible(q[0], q[1]) ? '✓' : '✗'; c.setAttribute('aria-label', q[0] + ' إلى ' + q[1] + ': ' + (!v ? 'لم يختبر' : compatible(q[0], q[1]) ? 'متوافق' : 'تتكتل')); c.style.color = !v ? 'var(--ui-muted)' : compatible(q[0], q[1]) ? 'var(--ui-ok)' : 'var(--ui-bad)'; c.style.fontWeight = 800; c.style.boxShadow = k === key() ? 'inset 0 0 0 2px var(--ui-sky)' : ''; });
      yes.disabled = no.disabled = busy;
    }
    function test(guess) {
      busy = true; sync(); const D = d, R = r, k = key(), ok = compatible(D, R);
      say('ينتقل الدم… راقب الأجسام المضادة.', '');
      stage.run(() => {
        busy = false; seen[k] = 1; sync(); const n = Object.keys(seen).length;
        const end = n === 16 ? ' اكتمل الجدول: O يعطي الكل، و AB يستقبل من الكل.' : '';
        say((guess === ok ? 'توقع صحيح. ' : 'النتيجة غير ما توقعت. ') + reason(D, R) + end, guess === ok ? 'ok' : 'bad');
      });
    }
    K.conclusion(box, 'تميز الأجسام المضادة في البلازما خلايا الدم الحمراء التي تحمل علامات غريبة، فتتكتل هذه الخلايا معا. لذلك لا ينقل إلى الشخص إلا نوع محدد من الدم.', 70); K.sketch(box);
    stage.set(d, r); pick(); touch(box);
  }
  function bankTab(box, K) {
    let stock = STOCK.slice(), i = 0, first = 0, missed = false, state = 'pick';
    box.appendChild(K.h('p', { class: 'lab22-goal', text: 'نفد دم AB من البنك. وزع الأكياس الستة على خمسة مرضى، كيس لكل مريض.' }));
    const show = quests(K, box, PATIENTS.map(ltr)), stage = transfusion(box, K), lab = box.appendChild(K.h('span', { class: 'lab22-label', style: 'margin:0' }));
    const grid = box.appendChild(K.h('div', { role: 'group', 'aria-label': 'أكياس الدم', style: 'display:grid;grid-template-columns:repeat(3,1fr);gap:6px' }));
    const bags = STOCK.map(b => { const e = K.button(grid, '', () => give(b)); e.appendChild(K.h('span', { 'aria-hidden': 'true', style: 'display:inline-block;width:13px;height:17px;border-radius:4px 4px 7px 7px;background:linear-gradient(90deg,#d8485c,#8d1226);margin-inline-end:8px;vertical-align:-3px' })); e.appendChild(K.h('bdi', { dir: 'ltr', text: b })); e.setAttribute('aria-label', 'كيس ' + b); return e; });
    const say = K.feedback(box), next = K.button(box, '', step, { primary: true });
    function sync() {
      const p = PATIENTS[i]; show(PATIENTS.map((_, k) => k < i || (k === i && state !== 'pick' && state !== 'run')));
      lab.textContent = 'المريض ' + ltr(p) + ' يحتاج إلى دم. اختر كيسا:';
      bags.forEach((e, k) => { e.disabled = state !== 'pick' || stock.indexOf(STOCK[k]) < 0; }); next.style.display = state === 'given' || state === 'end' ? '' : 'none'; next.textContent = state === 'end' ? 'ابدأ من جديد' : 'المريض التالي';
    }
    function give(b) {
      const p = PATIENTS[i], res = pickBag(stock, PATIENTS.slice(i), b); state = 'run'; sync(); stage.set(b, p); say('ينتقل الدم… راقب الأجسام المضادة.', '');
      stage.run(() => {
        if (res.kind !== 'ok') {
          missed = true; state = 'pick'; sync();
          return say(res.kind === 'clump' ? (res.by.indexOf('Rh') >= 0 ? 'دم المتبرع Rh+\u200E والمريض Rh-\u200E: يكون جسمه أجساما مضادة لخلايا Rh+\u200E فتتكتل.' : reason(b, p)) + ' جرب كيسا آخر.' : 'متوافق، لكن ' + (res.who ? 'المريض ' + ltr(res.who) + ' لن يجد كيسا يناسبه غيره.' : 'مريضا آخر سيحتاج إليه.') + ' اختر كيسا آخر واحفظ هذا له.', 'bad');
        }
        stock = res.left; if (!missed) first++; state = i === PATIENTS.length - 1 ? 'end' : 'given'; sync();
        say((state === 'end' ? 'أكملت التوزيع، ونجحت من أول محاولة مع ' + first + ' من 5. ' : 'لا تكتل. ') + (group(p) === 'AB' ? 'لا أجسام مضادة ل A أو B في دم AB، فناسبه دم ' + ltr(b) + '.' : group(p) === 'O' ? 'المريض O لا يستقبل إلا دم O.' : reason(group(b), group(p))), 'ok');
      });
    }
    function step() { if (state === 'end') { i = 0; first = 0; stock = STOCK.slice(); } else i++; missed = false; state = 'pick'; stage.set(stock[0], PATIENTS[i]); say('افحص الفصيلة أولا، ثم العامل Rh.', ''); sync(); const b = bags.find(e => !e.disabled); b && b.focus({ preventScroll: true }); }
    K.conclusion(box, 'يسبب العامل Rh مضاعفات إذا نقل دم من شخص Rh+\u200E إلى شخص Rh-، إذ ينتج عن ذلك تكتل خلايا الدم الحمراء.', 70); K.sketch(box);
    stage.set(STOCK[0], PATIENTS[0]); say('افحص الفصيلة أولا، ثم العامل Rh.', ''); sync(); touch(box);
  }

  /* ===================== 3-2 التنفس ===================== */
  const RP = {
    dark: { skin: '#a8765c', in: '#5fd0ff', out: '#ffb067', lung: '#e58a94', lungD: '#8f3a4c', rib: '#ead9bd', dia: '#d8504f', air: '#cfe9f5', cav: '#2b1420', co2: '#ffb067', brain: '#f0a9b5' },
    light: { skin: '#eebd9f', in: '#0c8fd6', out: '#d9691a', lung: '#f0a0a8', lungD: '#b85468', rib: '#fff3dc', dia: '#cf4a4c', air: '#e9f6fc', cav: '#8c4a58', co2: '#d9691a', brain: '#eb9fae' }
  };
  /* شجرة القصيبات في إحداثيات الرئة: الأصل عند السرة، x إلى الخارج، y إلى الأسفل */
  const TREE = (() => {
    const r = rand(31), seg = [], leaf = [];
    const grow = (x, y, a, L, d, trail) => {
      const x2 = x + Math.cos(a) * L, y2 = y + Math.sin(a) * L, tr = trail.concat([[x2, y2]]), q = Math.pow((x2 - 27) / 35, 2) + Math.pow((y2 - 24) / 54, 2);
      if (q > 1) { leaf.push(trail); return; }
      seg.push([x, y, x2, y2, d]); if (d > 4) { leaf.push(tr); return; }
      grow(x2, y2, a + 0.42 + r() * 0.25, L * 0.79, d + 1, tr); grow(x2, y2, a - 0.42 - r() * 0.25, L * 0.79, d + 1, tr);
    };
    [[-1.0, 24], [-0.1, 21], [0.75, 25], [1.32, 30]].forEach(b => grow(3, 3, b[0], b[1], 1, [[0, 0], [3, 3]]));
    return { seg: seg, leaf: leaf.filter(l => l.length > 3) };
  })();
  /* رسم الصدر داخل صندوق افتراضي 300×270، v الاتساع، dir اتجاه الهواء */
  function thorax(g, K, C, o) {
    const P = RP[C.theme], v = o.v, t = o.t, sx = 1 + 0.09 * v, apex = mix(176, 212, v), side = 228;
    const T = (q, x, y, c, a) => K.text(g, q, x, y, Object.assign({ size: 11.5 / o.s, weight: 800, color: c || C.ink }, a || {}));
    /* الجذع */
    const hw = 98 * (1 + 0.045 * v); g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 14;
    g.fillStyle = lin(g, -hw - 14, 0, hw + 14, 0, [[0, tone(P.skin, -0.45)], [0.18, P.skin], [0.5, tone(P.skin, 0.2)], [0.82, P.skin], [1, tone(P.skin, -0.45)]]);
    g.beginPath(); g.moveTo(-27, -4); g.bezierCurveTo(-27, 26, -34, 32, -66, 38); g.bezierCurveTo(-104, 44, -hw - 14, 66, -hw - 12, 118); g.bezierCurveTo(-hw - 8, 170, -hw + 2, 214, -hw + 4, 272); g.lineTo(hw - 4, 272); g.bezierCurveTo(hw - 2, 214, hw + 8, 170, hw + 12, 118); g.bezierCurveTo(hw + 14, 66, 104, 44, 66, 38); g.bezierCurveTo(34, 32, 27, 26, 27, -4); g.closePath(); g.fill(); g.restore();
    /* تجويف الصدر */
    const cw = 82 * sx, dome = () => { g.moveTo(-cw, side); g.bezierCurveTo(-cw * 0.94, mix(apex, side, 0.12), -cw * 0.5, apex - 4, 0, apex); g.bezierCurveTo(cw * 0.5, apex - 4, cw * 0.94, mix(apex, side, 0.12), cw, side); };
    g.beginPath(); g.moveTo(-cw, side); g.bezierCurveTo(-cw - 10, 150, -cw - 2, 78, -34, 48); g.quadraticCurveTo(0, 38, 34, 48); g.bezierCurveTo(cw + 2, 78, cw + 10, 150, cw, side); g.closePath();
    g.fillStyle = rad(g, 0, 140, 10, 130, [[0, tone(P.cav, -0.1)], [1, tone(P.cav, -0.5)]]); g.fill();
    g.save(); g.clip();
    /* ظل القلب بين الرئتين */
    g.fillStyle = rad(g, 2, 138, 4, 52, [[0, tone(P.dia, -0.35)], [0.7, tone(P.dia, -0.6)], [1, tone(P.cav, -0.4)]]); g.beginPath(); g.moveTo(-14, 100); g.bezierCurveTo(-26, 130, -22, apex - 14, 6, apex - 4); g.bezierCurveTo(34, apex - 6, 42, 150, 18, 104); g.closePath(); g.fill();
    /* الرئتان */
    const hy = 104, ky = (apex + 24 - hy) / 104, kx = sx;
    [-1, 1].forEach(d => {
      const base = apex + 2;
      g.beginPath(); g.moveTo(d * 13 * kx, 96); g.bezierCurveTo(d * 13, 66, d * 26 * kx, 54, d * 40 * kx, 58); g.bezierCurveTo(d * 66 * kx, 66, d * 80 * kx, 130, d * 77 * kx, base + 30); g.bezierCurveTo(d * 66 * kx, base + 2, d * 40 * kx, base - 2, d * 20 * kx, base + 1);
      if (d > 0) g.bezierCurveTo(15, base - 22, 36 * kx, base - 40, 24 * kx, base - 62); else g.bezierCurveTo(-12, base - 24, -14, 130, -13 * kx, 122);
      g.closePath(); g.fillStyle = rad(g, d * 42 * kx, 118, 6, 100, [[0, tone(P.lung, 0.3 + 0.16 * v)], [0.55, tone(P.lung, 0.05 + 0.12 * v)], [1, P.lungD]]); g.fill(); g.strokeStyle = tone(P.lung, 0.5, 0.6); g.lineWidth = 1.3; g.stroke();
      g.save(); g.clip();
      g.fillStyle = tone(P.lung, 0.5, 0.18); for (let i = 0; i < 60; i++) { const a = i * 2.39996, r = Math.sqrt(i / 60); g.beginPath(); g.arc(d * (44 + Math.cos(a) * r * 38) * kx, hy + (24 + Math.sin(a) * r * 78) * ky, 3.4 + 1.5 * v, 0, TAU); g.fill(); }
      g.lineCap = 'round'; for (let pass = 0; pass < 2; pass++) TREE.seg.forEach(q => { g.strokeStyle = pass ? tone(P.air, 0, 0.9) : tone(P.lungD, -0.35, 0.8); g.lineWidth = [0, 5, 3.4, 2.3, 1.6, 1.1][q[4]] * (pass ? 0.62 : 1.15); g.beginPath(); g.moveTo(d * (14 + q[0]) * kx, hy + q[1] * ky); g.lineTo(d * (14 + q[2]) * kx, hy + q[3] * ky); g.stroke(); });
      g.restore();
    });
    g.restore();
    /* أضلاع أمامية شفافة عند الجانبين */
    [-1, 1].forEach(d => { for (let i = 0; i < 6; i++) { const y = 70 + i * 25 - 4 * v, x1 = cw + 1 - (i < 2 ? 22 - i * 13 : 0), len = 30 + i * 2; g.lineCap = 'round'; [[7, tone(P.rib, -0.45, 0.75)], [5, tone(P.rib, 0, 0.92)], [1.6, tone(P.rib, 0.6, 0.9)]].forEach(l => { g.strokeStyle = l[1]; g.lineWidth = l[0]; g.beginPath(); g.moveTo(d * x1, y); g.quadraticCurveTo(d * (x1 - 7), y + 15 - 3 * v, d * (x1 - len), y + 17 - 5 * v); g.stroke(); }); } });
    /* القصبة الهوائية والقصيبتان */
    const pipe = (pts, w) => tube(g, pts, w, [[1.25, tone(P.lungD, -0.4)], [1, tone(P.air, -0.18)], [0.55, tone(P.air, 0.4), 0.06]]);
    pipe([[0, 86], [-8 * kx, 97], [-19 * kx, hy + 3]], 8); pipe([[0, 86], [8 * kx, 97], [19 * kx, hy + 3]], 8); pipe([[0, -4], [0, 86]], 12);
    g.strokeStyle = tone(P.lungD, 0.1, 0.6); g.lineWidth = 1.6; for (let y = 34; y < 84; y += 7) { g.beginPath(); g.moveTo(-5.5, y); g.quadraticCurveTo(0, y + 3, 5.5, y); g.stroke(); }
    /* الحجاب الحاجز */
    [[11, tone(P.dia, -0.5)], [8.4, P.dia], [2.4, tone(P.dia, 0.55)]].forEach((l, i) => { g.strokeStyle = l[1]; g.lineWidth = l[0] + (i < 2 ? 2.4 * v : 0); g.lineCap = 'round'; g.save(); if (i === 2) g.translate(0, -2.4); g.beginPath(); dome(); g.stroke(); g.restore(); });
    g.strokeStyle = tone(P.dia, -0.4, 0.55); g.lineWidth = 1; for (let i = -7; i <= 7; i++) { const u = i / 7.6, y = mix(apex - 1, side, Math.pow(Math.abs(u), 3.6)); g.beginPath(); g.moveTo(u * cw, y - 4); g.lineTo(u * cw * 1.02, y + 4); g.stroke(); }

    /* جسيمات الهواء: موضعها دالة في الاتساع، فتدخل مع اتساع الصدر وتخرج مع ضيقه */
    const col = o.dir < 0 ? P.out : P.in;
    o.bits.forEach((b, i) => {
      const d = i % 2 ? 1 : -1, leaf = TREE.leaf[(i * 7) % TREE.leaf.length], f = smooth(clamp(v * 1.75 - b.lag * 0.75, 0, 1)), wob = Math.sin(t * 1.3 + b.p) * 1.3;
      const pts = [[b.x, -22 + b.y], [b.x * 0.2, -6], [b.c, 40], [b.c * 0.6, 84], [d * 12 * kx, 100]].concat(leaf.map(q => [d * (14 + q[0]) * kx, hy + q[1] * ky])), p = at(pts, f);
      g.globalAlpha = f < 0.02 ? 0.75 : 1; g.fillStyle = tone(col, 0.1, 0.25); g.beginPath(); g.arc(p[0] + wob, p[1], 4.6, 0, TAU); g.fill(); sphere(g, p[0] + wob, p[1], 2.7, col); g.globalAlpha = 1;
    });
    /* أسهم الحركة */
    const mv = clamp(Math.abs(o.flow) * 2.2, 0, 1); if (mv > 0.05) { const w = o.flow > 0, y = apex + 27; arrow(g, 0, y, w ? Math.PI / 2 : -Math.PI / 2, 9, C.theme === 'dark' ? '#ffffff' : '#7a1420', mv); [-1, 1].forEach(d => arrow(g, d * (cw + 27), 150, w === d > 0 ? 0 : Math.PI, 8, C.green, mv)); arrow(g, 36, 6, w ? Math.PI / 2 : -Math.PI / 2, 9, col, mv); }
    if (o.tags) {
      const L = 142; T('القصبة الهوائية', -46, 14, C.ink, { align: 'right' }); leader(g, -44, 16, -5, 40, C.muted);
      T('الرئة', L, 62, C.red, { align: 'right' }); leader(g, L - 26, 66, 52, 92, C.red);
      T('القفص', -L, 82, C.ink, { align: 'left' }); T('الصدري', -L, 96, C.ink, { align: 'left' }); leader(g, -L + 18, 104, -cw - 1, 126, C.muted);
      T('الحجاب الحاجز', 0, 262, C.theme === 'dark' ? '#ffd9d4' : '#7a1420', { size: 12.5 / o.s });
    }
  }
  const bits = n => { const r = rand(5); return Array.from({ length: n }, (_, i) => ({ lag: (i + 0.5) / n, x: (r() - 0.5) * 78, y: (r() - 0.5) * 24, c: (r() - 0.5) * 5, p: r() * TAU })); };
  function breathTab(box, K) {
    let s = chest(), pull = 0, auto = false, clock = 0, dir = 1, last = ''; const got = [false, false, false, false], air = bits(46);
    const SAY = {
      rest: ['الحجاب الحاجز منبسط ومرتفع، وتجويف الصدر صغير. اسحب المنزلق ليبدأ الشهيق.', ''], in: ['انقبض الحجاب الحاجز فاتسع تجويف الصدر، فدخل الهواء إلى الرئتين: هذا هو الشهيق.', 'ok'],
      full: ['اكتمل الشهيق: الصدر في أكبر اتساع له. أرخ الحجاب الحاجز ليبدأ الزفير.', 'ok'], out: ['انبسط الحجاب الحاجز وارتفع فقل حجم الصدر، واندفع الهواء خارجا بسبب الضغط العالي في الرئتين: هذا هو الزفير.', 'ok'], hold: ['ثبت الحجاب الحاجز فثبت حجم الصدر، وتوقفت حركة الهواء. حركه لترى الأثر.', '']
    };
    box.appendChild(K.h('p', { class: 'lab22-goal', text: 'تحكم في الحجاب الحاجز، وراقب حجم الصدر واتجاه الهواء.' }));
    const show = quests(K, box, ['شهيق كامل', 'زفير كامل', 'ترتيب الشهيق', 'ترتيب الزفير']);
    const cv = K.canvas(box, { height: 326, alt: '', draw: (g, w, h, t, dt, C) => {
      if (dt) { if (auto) { clock += dt; pull = 0.5 - 0.5 * Math.cos(clock * 1.5); sl.set(Math.round(pull * 100)); } s = breathe(s, pull, dt); report(); }
      const k = Math.min(w / 306, 1.14); g.save(); g.translate(w / 2, 42); g.scale(k, k); thorax(g, K, C, { v: s.v, flow: s.flow, dir: dir, t: t, bits: air, tags: true, s: k }); g.restore();
      const P = RP[C.theme], ph = airPhase(s), lab = ph === 'in' ? 'شهيق' : ph === 'out' ? 'زفير' : ''; if (lab) K.text(g, lab, w - 12, 20, { align: 'right', size: 17, weight: 800, color: lab === 'شهيق' ? P.in : P.out });
    } });
    const sl = K.slider(box, { label: 'عضلة الحجاب الحاجز', min: 0, max: 100, value: 0, format: v => v > 95 ? 'منقبضة' : v < 5 ? 'منبسطة' : 'تتحرك', onInput: v => { stop(); pull = v / 100; if (K.reduced()) { const was = s.v; for (let i = 0; i < 200; i++) s = breathe(s, pull, 0.05); s.flow = pull > was ? 0.4 : pull < was ? -0.4 : 0; } report(); cv.redraw(); } });
    const play = K.button(box, 'تنفس تلقائي', () => { auto = !auto; clock = Math.acos(1 - 2 * s.v) / 1.5; play.textContent = auto ? 'أوقف التنفس التلقائي' : 'تنفس تلقائي'; play.setAttribute('aria-pressed', String(auto)); cv.redraw(); });
    const stop = () => { if (auto) play.click(); }; if (K.reduced()) play.style.display = 'none';
    const say = K.feedback(box), st = K.stats(box, ['الحجاب الحاجز', 'تجويف الصدر', 'الهواء']);
    function report() {
      const p = airPhase(s); if (p === 'in') dir = 1; if (p === 'out') dir = -1;
      if (s.v > 0.95 && !got[0]) { got[0] = true; show(got); } if (got[0] && s.v < 0.05 && !got[1]) { got[1] = true; show(got); }
      if (p === last) return; last = p; const m = SAY[p]; say(m[0], m[1]); cv && cv.setAlt('رسم للصدر والرئتين والحجاب الحاجز. ' + m[0]);
      st[0](p === 'in' ? 'ينقبض' : p === 'out' ? 'ينبسط ويرتفع' : s.v > 0.9 ? 'منقبض' : s.v < 0.1 ? 'منبسط' : 'ثابت'); st[1](p === 'in' ? 'يتسع' : p === 'out' ? 'يقل حجمه' : s.v > 0.9 ? 'متسع' : s.v < 0.1 ? 'صغير' : 'ثابت'); st[2](p === 'in' ? 'يدخل' : p === 'out' ? 'يندفع خارجا' : 'لا يتحرك');
    }
    /* ترتيب السبب والنتيجة */
    const ORDER = { in: [2, 0, 1], out: [1, 3, 0, 2] };
    ['in', 'out'].forEach((k, n) => {
      const id = 'b22-3-2-' + k, wrap = box.appendChild(K.h('div', { role: 'group', 'aria-labelledby': id })); wrap.appendChild(K.h('span', { class: 'lab22-label', id: id, text: 'رتب خطوات ' + STEPS[k].label + ' من السبب إلى النتيجة' })); const r = K.row(wrap); let at0 = 0;
      const fb = K.h('p', { class: 'lab22-src', role: 'status', style: 'white-space:normal;margin:6px 0 0;font-size:.84rem;min-height:1.7em', text: 'اضغط الخطوة الأولى.' });
      ORDER[k].forEach(i => { const b = K.button(r, STEPS[k].items[i], () => { const res = orderPick(k, at0, i); if (b.getAttribute('aria-pressed') === 'true') return; if (!res.ok) { fb.textContent = res.hint; fb.style.color = 'var(--ui-bad)'; return; } at0++; b.setAttribute('aria-pressed', 'true'); b.textContent = at0 + '. ' + STEPS[k].items[i]; fb.style.color = 'var(--ui-ok)'; fb.textContent = res.done ? 'ترتيب صحيح: كل خطوة سبب للتي بعدها.' : 'صحيح. ما الذي ينتج عن ذلك؟'; if (res.done) { got[2 + n] = true; show(got); } }); b.setAttribute('aria-pressed', 'false'); b.style.flex = '1 1 145px'; b.style.whiteSpace = 'normal'; });
      wrap.appendChild(fb);
    });
    K.conclusion(box, 'في الشهيق تنقبض عضلة الحجاب الحاجز فيتسع تجويف الصدر ويدخل الهواء إلى الرئتين. وفي الزفير تنبسط ويرتفع الحجاب الحاجز فيقل حجم التجويف ويندفع الهواء بسبب الضغط العالي في الرئتين.', 74); K.sketch(box);
    report(); touch(box); cv.redraw();
  }
  function paceTab(box, K) {
    let act = 'rest', c = LEVEL.rest, ph = 0, v = 0, flow = 0, top = false, back = false, shown = ''; const air = bits(26), log = []; let lt = 0;
    const NAMES = { rest: 'راحة', walk: 'مشي', fast: 'مشي سريع' }, MUS = rand(9), dots = Array.from({ length: 34 }, () => [MUS(), MUS(), MUS()]);
    box.appendChild(K.h('p', { class: 'lab22-goal', text: 'غير نشاط الجسم، واكتشف ما الذي يجعل الدماغ يسرع التنفس.' }));
    const show = quests(K, box, ['أسرع تنفس', 'عودة إلى الهدوء']);
    const cv = K.canvas(box, { height: 350, alt: '', draw: (g, w, h, t, dt, C) => {
      const P = RP[C.theme], T = (q, x, y, o) => K.text(g, q, x, y, Object.assign({ size: 11.5, weight: 800, color: C.ink }, o || {}));
      if (dt) { c = co2Step(c, act, dt); ph += rate(c) * dt; const n = 0.5 - 0.5 * Math.cos(ph * TAU); flow = (n - v) / dt; v = n; lt += dt; log.push([lt, v]); while (log.length && log[0][0] < lt - 12) log.shift(); report(); }
      else if (!log.length || K.reduced()) { log.length = 0; for (let i = 0; i <= 240; i++) log.push([lt - 12 + i / 20, 0.5 - 0.5 * Math.cos(i / 20 * rate(c) * TAU)]); v = K.reduced() ? 0.6 : log[240][1]; ph = 12 * rate(c) % 1; flow = 0; }
      const k = Math.min(w / 420, 0.92), cx = w * 0.36;
      g.save(); g.translate(cx, 60); g.scale(k, k); thorax(g, K, C, { v: v, flow: flow * 0.5, dir: flow < 0 ? -1 : 1, t: t, bits: air, tags: false, s: k }); g.restore();
      /* الدماغ وإشارته إلى الحجاب الحاجز */
      const bx = w - 62, by = 52, sc = Math.min(1.1, w / 330), glow = 0.25 + 0.75 * smooth((c - 0.15) * 1.6);
      g.fillStyle = rad(g, bx, by, 10, 58, [[0, tone(C.amber, 0, 0.42 * glow)], [1, tone(C.amber, 0, 0)]]); g.fillRect(bx - 60, by - 52, 122, 112);
      g.save(); g.translate(bx, by); g.scale(sc, sc);
      g.strokeStyle = tone(P.brain, -0.35); g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(5, 14); g.quadraticCurveTo(7, 24, 3, 33); g.stroke();
      g.fillStyle = rad(g, -6, -10, 3, 40, [[0, tone(P.brain, 0.5)], [0.6, P.brain], [1, tone(P.brain, -0.45)]]); g.beginPath(); g.moveTo(-31, 5); g.bezierCurveTo(-38, -16, -18, -30, 2, -27); g.bezierCurveTo(24, -26, 36, -9, 29, 6); g.bezierCurveTo(24, 17, 8, 15, 0, 16); g.bezierCurveTo(-12, 20, -27, 19, -31, 5); g.fill();
      g.fillStyle = tone(P.brain, -0.28); g.beginPath(); g.ellipse(18, 15, 11, 7, -0.2, 0, TAU); g.fill();
      g.strokeStyle = tone(P.brain, -0.42, 0.75); g.lineWidth = 1.7; g.beginPath(); [[-24, -4, -16, -17, -8, -7, -14, 4], [-8, -22, 2, -10, 12, -20, 14, -8], [-4, 8, 4, -4, 14, 4, 24, -2], [-22, 10, -14, 4, -10, 12, -4, 8]].forEach(q => { g.moveTo(q[0], q[1]); g.bezierCurveTo(q[2], q[3], q[4], q[5], q[6], q[7]); }); g.stroke(); g.restore();
      T('الدماغ', bx, by - 40 * sc, { size: 12.5 });
      const nerve = spline([[bx + 2, by + 33 * sc], [bx - 6, 128], [bx - 30, 196], [cx + 82 * k, 60 + 222 * k]], 3);
      tube(g, nerve, 4, [[1.3, tone(C.amber, -0.45)], [0.8, C.amber], [0.25, tone(C.amber, 0.7)]]);
      for (let i = 0; i < 3; i++) { const p = at(nerve, (ph + i / 3) % 1); g.fillStyle = rad(g, p[0], p[1], 0, 9, [[0, 'rgba(255,255,255,.95)'], [0.4, tone(C.amber, 0.3, 0.7)], [1, tone(C.amber, 0, 0)]]); g.fillRect(p[0] - 9, p[1] - 9, 18, 18); }
      /* عينة دم: كمية CO2 */
      const vx = w - 34, vy = 118, vh = 112; g.save(); g.beginPath(); g.moveTo(vx - 15, vy); g.lineTo(vx - 15, vy + vh - 15); g.arc(vx, vy + vh - 15, 15, Math.PI, 0, true); g.lineTo(vx + 15, vy); g.closePath(); g.fillStyle = lin(g, vx - 15, 0, vx + 15, 0, [[0, '#6d1524'], [0.35, '#c93b4d'], [1, '#5b1020']]); g.fill(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.6; g.stroke(); g.clip();
      const n = c * dots.length; dots.forEach((d, i) => { const a = clamp(n - i, 0, 1); if (!a) return; g.globalAlpha = a; const x = vx + (d[0] - 0.5) * 22, y = vy + 8 + ((d[1] * vh - t * (5 + d[2] * 6)) % (vh - 16) + vh - 16) % (vh - 16); sphere(g, x - 2.6, y, 2, '#e9eef2'); sphere(g, x + 2.6, y, 2, '#e9eef2'); sphere(g, x, y, 2.5, '#4a5560'); }); g.restore();
      T('CO2 في الدم', w - 8, vy + vh + 13, { size: 11.5, align: 'right', color: P.co2 });
      /* مخطط الحركات */
      const gy = h - 26, gh = 38, X = q => 8 + (q[0] - (lt - 12)) / 12 * (w - 16); g.fillStyle = C.panel; g.fillRect(0, gy - gh - 14, w, gh + 40);
      path(g, log.map(q => [X(q), gy - q[1] * gh])); g.lineWidth = 2.6; g.lineJoin = 'round'; g.strokeStyle = C.sky; g.stroke();
      if (log.length > 1) { g.lineTo(X(log[log.length - 1]), gy + 6); g.lineTo(X(log[0]), gy + 6); g.closePath(); g.fillStyle = lin(g, 0, gy - gh, 0, gy + 6, [[0, tone(C.sky, 0, 0.35)], [1, tone(C.sky, 0, 0.02)]]); g.fill(); }
      T('كل موجة شهيق ثم زفير، والموجات المتقاربة تنفس أسرع', w / 2, h - 10, { size: 11, color: C.muted, max: w - 16 });
    } });
    const ch = K.choice(box, { label: 'نشاط الجسم', options: Object.keys(NAMES).map(k => ({ value: k, label: NAMES[k] })), value: act, onChange: x => { act = x; if (K.reduced()) { c = co2Settle(act); lt += 1; } report(); cv.redraw(); } }); ch.buttons.forEach(wide);
    const say = K.feedback(box), st = K.stats(box, ['CO2 في الدم', 'سرعة التنفس']);
    function report() {
      const eq = LEVEL[act], z = c > 0.68 ? 2 : c > 0.34 ? 1 : 0, dirn = eq - c > 0.05 ? 1 : c - eq > 0.05 ? -1 : 0;
      if (z === 2 && !top) { top = true; show([top, back]); } if (top && act === 'rest' && z === 0 && !back) { back = true; show([top, back]); }
      const key = act + z + dirn; if (key === shown) return; shown = key;
      st[0](dirn > 0 ? 'يرتفع' : dirn < 0 ? 'ينخفض' : ['منخفض', 'متوسط', 'مرتفع'][z]); st[1](['هادئة', 'أسرع', 'الأسرع'][z]);
      const m = dirn > 0 ? 'تنتج الخلايا CO2 أكثر، فيرتفع تركيزه في الدم، ويزيد الدماغ سرعة التنفس.' : dirn < 0 ? 'قل إنتاج CO2، والتنفس السريع يخلص الدم منه، فتهدأ السرعة تدريجيا.' : act === 'rest' ? (top ? 'عاد التنفس إلى الهدوء بعد أن انخفض CO2 في الدم.' : 'تنفس هادئ. ماذا يحدث إذا نشطت العضلات؟') : 'ثبتت السرعة عند مستوى يناسب هذا النشاط.';
      say(m, dirn || top ? 'ok' : ''); cv && cv.setAlt('الدماغ يرسل إشارات إلى الحجاب الحاجز. ' + m);
    }
    K.conclusion(box, 'يتحكم الدماغ في معدل التنفس. فعندما يرتفع تركيز ثاني أكسيد الكربون في الدم تزداد سرعة التنفس، بسبب حاجة الخلايا إلى الأكسجين.', 74); K.sketch(box);
    report(); touch(box); cv.redraw();
  }

  /* ===================== 3-3 الوحدة الكلوية ===================== */
  const NP = {
    dark: { tube: '#e9c46a', cap: '#f0b46c', art: '#e2475a', vein: '#5a7be0', cortex: '#4a2430', medulla: '#321722', water: '#4cc3ff', glucose: '#48e29a', urea: '#ffd23d', salt: '#f2f6ff', protein: '#c39bff', rbc: '#e8404f' },
    light: { tube: '#e0b04c', cap: '#e8a050', art: '#d23a50', vein: '#4467cf', cortex: '#f9dcd8', medulla: '#f1c5c3', water: '#118ddd', glucose: '#0f9d62', urea: '#c98a00', salt: '#7d8ba3', protein: '#8250df', rbc: '#cf2f42' }
  };
  function bit(g, id, x, y, r, P) {
    if (id === 'rbc') return disc(g, x, y, r * 1.75, P.rbc);
    if (id === 'protein') { [[0, 0], [1.1, -0.5], [0.4, 1], [-0.9, 0.7]].forEach(q => sphere(g, x + q[0] * r, y + q[1] * r, r * 1.05, P.protein)); return; }
    if (id === 'glucose') { g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(x + Math.cos(i * TAU / 6) * r * 1.25, y + Math.sin(i * TAU / 6) * r * 1.25); g.closePath(); g.fillStyle = lin(g, x - r, y - r, x + r, y + r, [[0, tone(P.glucose, 0.5)], [1, tone(P.glucose, -0.3)]]); g.fill(); return; }
    if (id === 'salt') { const s = r * 1.7; g.fillStyle = lin(g, x - r, y - r, x + r, y + r, [[0, tone(P.salt, 0.6)], [1, tone(P.salt, -0.4)]]); g.fillRect(x - s / 2, y - s / 2, s, s); return; }
    if (id === 'urea') { sphere(g, x - r * 0.7, y + r * 0.4, r * 0.8, P.urea); sphere(g, x + r * 0.7, y + r * 0.4, r * 0.8, P.urea); sphere(g, x, y - r * 0.5, r * 0.95, P.urea); return; }
    g.beginPath(); g.moveTo(x, y - r * 1.55); g.bezierCurveTo(x + r * 0.5, y - r * 0.6, x + r * 1.1, y, x + r * 1.05, y + r * 0.35); g.arc(x, y + r * 0.35, r * 1.05, 0, Math.PI); g.bezierCurveTo(x - r * 1.1, y, x - r * 0.5, y - r * 0.6, x, y - r * 1.55); g.fillStyle = rad(g, x - r * 0.3, y, r * 0.1, r * 1.7, [[0, tone(P.water, 0.7)], [0.5, P.water], [1, tone(P.water, -0.4)]]); g.fill();
  }
  /* هندسة النفرون في صندوق 340×318 */
  const NE = (() => {
    const ball = []; for (let i = 0; i <= 190; i++) { const u = i / 190, a = Math.PI + u * TAU * 3, r = 12.5 + 8.5 * Math.cos(a * 3.34 + 2); ball.push([80 + Math.cos(a) * r, 100 + Math.sin(a) * r]); }
    const art = spline([[-8, 78], [18, 80], [42, 90], [64, 98]], 2), tub = spline([[108, 108], [122, 100], [130, 78], [146, 76], [150, 96], [160, 112], [174, 104], [178, 84], [190, 88], [194, 112], [194, 160], [194, 238], [205, 262], [216, 238], [216, 160], [217, 116], [226, 98], [236, 76], [250, 78], [254, 98], [264, 114], [278, 112], [300, 122]], 2);
    const duct = spline([[300, 66], [300, 122], [300, 220], [300, 330]], 2), eff = spline([[84, 84], [88, 58], [106, 46], [138, 50], [166, 62], [180, 132], [180, 190], [181, 250], [205, 280], [230, 250], [231, 190], [231, 136], [242, 58], [270, 42], [348, 38]], 2);
    return { ball: ball, art: art, tub: tub, duct: duct, eff: eff };
  })();
  const nearest = (P, q, from) => { let b = from || 0, m = 1e9; for (let i = from || 0; i < P.length; i++) { const d = Math.hypot(P[i][0] - q[0], P[i][1] - q[1]); if (d < m) { m = d; b = i; } } return b; };
  /* مسار مرسوم من محطات journey */
  const routes = {};
  function route(id, n, re) {
    const j = journey(id, n, re), slot = n % 4, key = j.join() + slot; if (routes[key]) return routes[key];
    let p = NE.art.concat(NE.ball.slice(0, 96));
    if (j[2] === 'capillary') p = NE.art.concat(NE.ball, NE.eff);
    else {
      const b = p[p.length - 1]; for (let i = 1; i <= 16; i++) p.push([mix(b[0], 108, i / 16), mix(b[1], 108, i / 16) + Math.sin(i / 16 * Math.PI) * 9]);
      if (j[4] === 'capillary') { const f = Math.floor(NE.tub.length * [0.2, 0.33, 0.5, 0.72][slot]), q = NE.tub[f], k = nearest(NE.eff, q, 40), e = NE.eff[k]; p = p.concat(NE.tub.slice(0, f)); for (let i = 1; i <= 10; i++) p.push([mix(q[0], e[0], i / 10), mix(q[1], e[1], i / 10)]); p = p.concat(NE.eff.slice(k)); }
      else p = p.concat(NE.tub, NE.duct.slice(nearest(NE.duct, [300, 122], 0)));
    }
    return (routes[key] = p);
  }
  const GLOM_END = NE.art.length + 60;
  function nephron(g, W, P, C) {
    /* القشرة والنخاع */
    g.fillStyle = lin(g, 0, 0, 0, 318, [[0, tone(P.cortex, 0.06)], [0.42, P.cortex], [0.5, tone(P.medulla, 0.03)], [1, tone(P.medulla, -0.1)]]); g.fillRect(-60, 0, 460, 318);
    const r = rand(12); for (let i = 0; i < 46; i++) { const x = -20 + r() * 380, y = r() * 318; g.fillStyle = tone(P.cortex, 0.35, y < 140 ? 0.12 : 0.06); g.beginPath(); if (y < 140) g.arc(x, y, 5 + r() * 11, 0, TAU); else g.ellipse(x, y, 3 + r() * 4, 22 + r() * 26, 0.04, 0, TAU); g.fill(); }
    g.strokeStyle = tone(P.cortex, C.theme === 'dark' ? 0.4 : -0.25, 0.5); g.lineWidth = 1.2; g.setLineDash([4, 5]); g.beginPath(); g.moveTo(-60, 146); g.quadraticCurveTo(170, 134, 400, 148); g.stroke(); g.setLineDash([]);
    const vessel = (pts, w, a, b) => { g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 5; g.shadowOffsetY = 2; const q = lin(g, pts[0][0], pts[0][1], pts[pts.length - 1][0], pts[pts.length - 1][1], [[0, a], [1, b]]); tube(g, pts, w, [[1.18, 'rgba(60,8,20,.75)']]); g.restore(); tube(g, pts, w, [[1, q], [0.3, 'rgba(255,255,255,.35)', 0.17]]); };
    /* شبكة شعيرات تصل بين الفروع */
    [[[181, 170], [205, 178], [231, 170]], [[181, 214], [205, 222], [231, 214]], [[112, 47], [118, 92], [140, 122], [180, 132]], [[172, 78], [205, 66], [238, 80]], [[231, 140], [262, 132], [262, 60]]].forEach(q => vessel(spline(q, 3), 3.4, P.art, tone(P.vein, -0.05)));
    vessel(NE.eff, 9, P.art, P.vein);
    /* محفظة بومان */
    g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 10; g.shadowOffsetY = 3; g.fillStyle = rad(g, 74, 92, 6, 40, [[0, tone(P.cap, 0.55, 0.92)], [0.72, tone(P.cap, 0.2, 0.92)], [1, tone(P.cap, -0.25)]]); g.beginPath(); g.arc(80, 100, 35, 0, TAU); g.fill(); g.restore();
    g.strokeStyle = tone(P.cap, 0.45); g.lineWidth = 2.6; g.beginPath(); g.arc(80, 100, 34, 0, TAU); g.stroke();
    /* الأنابيب شبه شفافة */
    const lum = tone(P.tube, C.theme === 'dark' ? -0.55 : 0.62);
    g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 7; g.shadowOffsetY = 3; tube(g, NE.duct, 21, [[1.1, tone(P.tube, -0.5)]]); tube(g, NE.tub, 14, [[1.16, tone(P.tube, -0.5)]]); g.restore();
    [[1, tone(P.tube, -0.06), 1], [0.74, lum, 0.7]].forEach(l => { tube(g, NE.duct, 21, [[l[0], l[1]]]); tube(g, NE.tub, 14, [[l[2], l[1]]]); });
    tube(g, NE.duct, 21, [[0.13, 'rgba(255,255,255,.4)', 0.26]]); tube(g, NE.tub, 14, [[0.16, 'rgba(255,255,255,.45)', 0.24]]);
    vessel(NE.art, 10, tone(P.art, 0.05), P.art); for (let i = 0; i < NE.ball.length - 2; i += 5) { const q = NE.ball.slice(i, i + 7); tube(g, q, 6.4, [[1.25, 'rgba(70,8,22,.55)']]); tube(g, NE.ball.slice(Math.max(0, i - 2), i + 7), 6.4, [[1, tone(P.art, i % 2 ? 0.02 : 0.12)], [0.3, 'rgba(255,255,255,.42)', 0.18]]); }
  }
  function nephronTab(box, K) {
    const solved = {}, tries = {}; let cur = STUFF[0], re = true, reK = 1, focus = null, ft = 0; const sp = spriteBox(); K.onCleanup(sp.clear);
    const FLOW = []; for (let i = 0; i < 72; i++) FLOW.push({ s: STUFF[i % 6], n: Math.floor(i / 6), f: (i * 0.618) % 1 });
    box.appendChild(K.h('p', { class: 'lab22-goal', text: 'توقع مصير كل مادة في الدم عند مرورها بالوحدة الكلوية، ثم تتبع رحلتها.' }));
    let cv = null; cv = K.canvas(box, { height: 330, alt: '', draw: (g, w, h, t, dt, C) => {
      const P = NP[C.theme], k = Math.min(w / 340, 1.25), hh = 330, T = (q, x, y, c, o) => K.text(g, q, x, y, Object.assign({ size: 11.3 / k, weight: 800, color: c || C.ink }, o || {}));
      const ky = hh / 318; g.save(); g.translate((w - 340 * k) / 2, 0); g.scale(k, ky);
      const pad = Math.ceil((w - 340 * k) / 2 / k) + 2, img = sp.get('n' + C.theme + w, w, hh, q => { q.scale(k, ky); q.translate(pad - 2, 0); q.fillStyle = P.cortex; q.fillRect(-60, 0, 500, 318); nephron(q, w, P, C); }); g.drawImage(img, -(pad - 2), 0, w / k, 318);
      if (dt) reK = clamp(reK + dt * 1.6, 0, 1); else reK = 1;
      const S = K.reduced() ? 7 : t;
      const draw1 = (id, n, f, r, only) => { const p = route(id, n, re), L = p.length, u = ((S * 26 + f * L) % L); if (only && u > GLOM_END) return; const q = p[Math.floor(u)], fade = Math.min(1, u / 8, only ? (GLOM_END - u) / 20 : (L - u) / 8); g.globalAlpha = clamp(fade * reK, 0, 1); bit(g, id, q[0], q[1], r, P); g.globalAlpha = 1; };
      FLOW.forEach(q => { const s = solved[q.s.id]; if (!s && q.n > 5) return; draw1(q.s.id, q.n, q.f, focus && focus !== q.s.id ? 2 : 2.5, !s); });
      if (focus) { ft += dt; const p = route(focus, 0, re), L = p.length, u = (ft * 62) % (L + 30), e = K.reduced() ? L - 1 : Math.min(L - 1, Math.floor(u)); g.lineCap = g.lineJoin = 'round'; path(g, p.slice(K.reduced() ? 0 : Math.max(0, e - 60), e + 1)); g.strokeStyle = tone(P[focus], 0.25, 0.55); g.lineWidth = 4.4; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.2; g.stroke(); const q = p[e]; g.fillStyle = rad(g, q[0], q[1], 0, 15, [[0, 'rgba(255,255,255,.75)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(q[0] - 15, q[1] - 15, 30, 30); bit(g, focus, q[0], q[1], 4.6, P); }
      const dk = C.theme === 'dark', m = dk ? '#f3d9d3' : '#6b2a33';
      ['من الشريان', 'الكلوي'].forEach((q, i) => T(q, 6, 44 + i * 14, dk ? '#ff9aa6' : '#a81c33', { align: 'left' })); T('إلى الوريد الكلوي', 334, 22, dk ? '#a9bdff' : '#2f4fb5', { align: 'right' });
      T('الكبة', 26, 144, m); leader(g, 30, 136, 66, 108, m); T('محفظة بومان', 96, 162, m); leader(g, 96, 154, 96, 129, m);
      T('الأنبوب الملتوي', 146, 26, m); leader(g, 146, 34, 146, 70, m); T('التواء هنلي', 146, 268, m); leader(g, 172, 264, 194, 244, m); T('شعيرات دموية', 132, 206, m); leader(g, 164, 200, 179, 190, m);
      ['الأنبوب', 'الجامع'].forEach((q, i) => T(q, 262, 176 + i * 14, m)); T('إلى الحالب', 284, 308, m, { align: 'right' });
      T('قشرة الكلية', 6, 14, tone(m, 0, 0.7), { align: 'left' }); T('نخاع الكلية', 6, 304, tone(m, 0, 0.7), { align: 'left' }); g.restore();
    } });
    const pick = K.choice(box, { label: 'المادة', options: STUFF.map(s => ({ value: s.id, label: s.name })), value: cur.id, onChange: v => { cur = STUFF.find(s => s.id === v); focus = solved[v] ? v : null; ft = 0; ask(); } });
    pick.buttons.forEach(b => { b.style.flex = '1 1 30%'; });
    const fl = box.appendChild(K.h('div', { role: 'group' })), fh = fl.appendChild(K.h('span', { class: 'lab22-label' })), fr = K.row(fl), fb = FATES.map(f => { const b = K.button(fr, f.label, () => guess(f.id)); b.style.flex = '1 1 145px'; return b; });
    const say = K.feedback(box), st = K.stats(box, ['بقي في الدم', 'أعيد إلى الدم', 'خرج مع البول']), more = box.appendChild(K.h('div', { class: 'lab22-box' }));
    function ask() { const d = solved[cur.id]; fh.textContent = 'ما مصير ' + cur.name + '؟'; fl.setAttribute('aria-label', fh.textContent); fb.forEach((b, i) => { b.disabled = !!d; b.setAttribute('aria-pressed', String(!!d && FATES[i].id === cur.fate)); }); say(d ? cur.why : 'فكر في الحجم أولا: هل يعبر جدار شعيرات الكبة؟ ثم: هل يحتاج إليه الجسم؟', d ? 'ok' : ''); cv.setAlt('وحدة كلوية: الكبة ومحفظة بومان والأنبوب الملتوي والتواء هنلي والأنبوب الجامع.' + (d ? ' ' + cur.why : '')); cv.redraw(); }
    function guess(f) {
      const n = tries[cur.id] = (tries[cur.id] || 0) + 1; if (f !== cur.fate && n < 2) return say(cur.hint[f], 'bad');
      solved[cur.id] = true; focus = cur.id; ft = 0; ask(); say((f === cur.fate ? 'صحيح. ' : '') + cur.why, f === cur.fate ? 'ok' : '');
      const by = x => STUFF.filter(s => solved[s.id] && s.fate === x).map(s => s.name).join('، ') || '—'; st[0](by('stay')); st[1](by('back')); st[2]([solved.urea ? 'اليوريا' : '', solved.water ? 'الماء الزائد' : ''].filter(Boolean).join('، ') || '—');
      pick.buttons.forEach((b, i) => { b.textContent = (solved[STUFF[i].id] ? '✓ ' : '') + STUFF[i].name; }); if (STUFF.every(s => solved[s.id])) finish();
    }
    function finish() {
      if (more.firstChild) return;
      const c = K.choice(more, { label: 'ماذا لو توقفت إعادة الامتصاص؟', options: [{ value: 'on', label: 'تعمل' }, { value: 'off', label: 'متوقفة' }], value: 'on', onChange: v => { re = v === 'on'; reK = 0; focus = null; cv.redraw(); o(re ? 'تعود المواد المفيدة ومعظم الماء إلى الشعيرات الدموية، ويبقى القليل للبول.' : 'لا يعود شيء من الأنابيب إلى الدم، فيخرج الجلوكوز والأملاح والماء كله مع البول.', re ? 'ok' : 'bad'); } }), o = K.feedback(more); c.buttons.forEach(wide);
      o('تتبعت المواد الست. أوقف إعادة الامتصاص وراقب الأنبوب الجامع.', ''); touch(more);
    }
    K.conclusion(box, 'يندفع الماء والمواد الذائبة من الكبة إلى محفظة بومان، ثم يعاد امتصاص الكثير من الماء والمواد المفيدة إلى الدم. فمن نحو 180 L ترشح يوميا ينتج 1.5 L فقط من البول.', '78–79'); K.sketch(box);
    ask(); touch(box);
  }
  function pHTab(box, K) {
    const NEED = 10; let a = 0.9, sec = 'off', held = 0, up = false, kept = false, hits = 0, last = '', sK = 0; const r = rand(21), sp = spriteBox(); K.onCleanup(sp.clear);
    const ION = Array.from({ length: 34 }, () => [r(), r(), r()]), OUT = Array.from({ length: 16 }, (_, i) => [i / 16, r(), r()]);
    box.appendChild(K.h('p', { class: 'lab22-goal', text: 'في الدم أيونات H+\u200E زائدة. أعد الرقم الهيدروجيني إلى المدى المناسب، وأبقه فيه.' }));
    const show = quests(K, box, ['أعده إلى المدى', 'أبقه في المدى']);
    let cv = null; cv = K.canvas(box, { height: 334, alt: '', draw: (g, w, h, t, dt, C) => {
      if (dt) { adv(dt); sK += ((sec === 'off' ? 0 : sec === 'low' ? 0.45 : 1) - sK) * Math.min(1, dt * 4); report(); } else if (K.reduced()) sK = sec === 'off' ? 0 : sec === 'low' ? 0.45 : 1;
      const P = NP[C.theme], T = (q, x, y, o) => K.text(g, q, x, y, Object.assign({ size: 12, weight: 800, color: C.ink }, o || {})), dk = C.theme === 'dark', B0 = 24, B1 = 104, W1 = 168, L1 = 236;
      const ion = sp.get('h' + C.theme, 22, 22, q => { sphere(q, 11, 11, 9, dk ? '#ff8b3d' : '#e8651a'); q.font = '800 9px ' + K.FONT; q.fillStyle = '#fff'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('H+', 11, 11.5); }), am = sp.get('m' + C.theme, 22, 22, q => { [[5, 14], [17, 14], [11, 5]].forEach(z => sphere(q, z[0], z[1], 3.6, '#dfe8f5')); sphere(q, 11, 11, 5.4, dk ? '#7aa0ff' : '#4467cf'); });
      /* الشعيرة الدموية */
      g.fillStyle = lin(g, 0, B0 - 8, 0, B1, [[0, tone(P.art, -0.35)], [0.1, tone(P.art, 0.1)], [0.2, dk ? '#5a1a26' : '#fbd9d6'], [0.85, dk ? '#471420' : '#f6c8c5'], [1, tone(P.art, -0.2)]]); g.fillRect(0, B0 - 8, w, B1 - B0 + 8);
      for (let i = 0; i < 8; i++) { const x = w + 26 - ((t * 20 + i * (w + 60) / 8) % (w + 60)), y = B0 + 20 + (i * 29) % 46; g.globalAlpha = dk ? 0.6 : 0.5; g.save(); g.translate(x, y); g.scale(1, 0.72); disc(g, 0, 0, 13, P.rbc); g.restore(); g.globalAlpha = 1; }
      const nI = a * ION.length; ION.forEach((q, i) => { const al = clamp(nI - i, 0, 1); if (!al) return; g.globalAlpha = al; const x = w + 14 - ((t * (12 + q[2] * 7) + q[0] * (w + 28)) % (w + 28)); g.drawImage(ion, x - 9, B0 + 6 + q[1] * 54 + Math.sin(t + q[2] * 9) * 2, 18, 18); g.globalAlpha = 1; });
      /* تجويف الأنبوب ثم خلايا جداره */
      g.fillStyle = lin(g, 0, W1 - 6, 0, L1 + 8, [[0, tone(P.tube, dk ? -0.62 : 0.68)], [0.84, tone(P.tube, dk ? -0.7 : 0.58)], [0.91, tone(P.tube, -0.1)], [1, tone(P.tube, -0.5)]]); g.fillRect(0, W1 - 6, w, L1 - W1 + 14);
      const nC = Math.max(4, Math.round(w / 78)), cw = w / nC;
      g.fillStyle = tone(P.tube, -0.55); g.fillRect(0, B1, w, W1 - B1 - 8);
      for (let i = 0; i < nC; i++) {
        const x = i * cw + 1.5, y = B1 + 3, H = W1 - B1 - 5, q = cw - 3; g.beginPath(); g.moveTo(x + 7, y); g.lineTo(x + q - 7, y); g.quadraticCurveTo(x + q, y, x + q, y + 7); g.lineTo(x + q, y + H - 4); for (let k = 0; k < 7; k++) { const x1 = x + q - k * q / 7; g.quadraticCurveTo(x1 - q / 14, y + H + 8, x1 - q / 7, y + H - 3); } g.lineTo(x, y + 7); g.quadraticCurveTo(x, y, x + 7, y); g.closePath();
        g.fillStyle = lin(g, x, y, x + q * 0.4, y + H, [[0, tone(P.tube, 0.45)], [0.6, tone(P.tube, dk ? -0.18 : 0.12)], [1, tone(P.tube, -0.32)]]); g.fill();
        const nx = x + q * 0.28; g.fillStyle = rad(g, nx - 3, y + H * 0.45, 1, 14, [[0, '#c9a6f2'], [0.6, '#8a5fc4'], [1, '#553286']]); g.beginPath(); g.ellipse(nx, y + H * 0.5, 12, 9.5, 0, 0, TAU); g.fill();
        /* مضخة */
        const px = x + q * 0.72, on = sK; if (on > 0.05) { g.fillStyle = rad(g, px, y + H / 2, 2, 24, [[0, tone(C.green, 0.2, 0.6 * on)], [1, tone(C.green, 0, 0)]]); g.fillRect(px - 24, y - 4, 48, H + 8); }
        [-1, 1].forEach(d => { g.fillStyle = lin(g, px - 12, 0, px + 12, 0, [[0, tone(P.vein, 0.35)], [0.5, P.vein], [1, tone(P.vein, -0.4)]]); g.beginPath(); const o = 4 + 5 * on; g.moveTo(px + d * o, y - 2); g.bezierCurveTo(px + d * (o + 11), y + 4, px + d * (o + 11), y + H - 6, px + d * o, y + H); g.bezierCurveTo(px + d * (o - 2.5), y + H * 0.7, px + d * (o - 2.5), y + H * 0.3, px + d * o, y - 2); g.fill(); });
        for (let k = 0; k < 2; k++) { const f = (t * mix(0.25, 0.75, sK) + i * 0.37 + k / 2) % 1; if (K.reduced() && !on) continue; g.globalAlpha = on * Math.min(1, f * 6, (1 - f) * 6); g.drawImage((i + k) % 3 === 2 ? am : ion, px - 8, mix(B1 - 22, W1 + 12, f), 16, 16); g.globalAlpha = 1; }
      }
      OUT.forEach((q, i) => { const al = clamp(sK * 16 - i, 0, 1); if (!al) return; g.globalAlpha = al * 0.95; const x = w + 14 - ((t * 24 + q[0] * (w + 28)) % (w + 28)); g.drawImage(i % 3 === 2 ? am : ion, x - 8, W1 + 14 + q[1] * 32, 16, 16); g.globalAlpha = 1; });
      T('شعيرة دموية', w - 10, 11, { align: 'right', color: C.red }); T('أنبوب كلوي', w - 10, L1 - 8 + 0, { align: 'right', color: dk ? '#ffe3a3' : '#6b4a00' });
      const lx = 14; g.drawImage(ion, lx - 7, 3, 15, 15); T('أيون هيدروجين', lx + 12, 11, { align: 'left', size: 11 }); const ax2 = lx + 100; g.drawImage(am, ax2 - 8, 3, 15, 15); T('أمونيا', ax2 + 11, 11, { align: 'left', size: 11 });
      /* مقياس الرقم الهيدروجيني */
      const gx = 16, gw = w - 32, gy = 298, X = p => gx + (p - 6) / 2 * gw; g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 6; g.shadowOffsetY = 2; g.beginPath(); g.moveTo(gx, gy - 8); g.lineTo(gx + gw, gy - 8); g.arc(gx + gw, gy, 8, -Math.PI / 2, Math.PI / 2); g.lineTo(gx, gy + 8); g.arc(gx, gy, 8, Math.PI / 2, Math.PI * 1.5); g.fillStyle = lin(g, gx, 0, gx + gw, 0, [[0, '#e5484d'], [0.2, '#f59f3a'], [0.27, '#34c98a'], [0.73, '#34c98a'], [0.8, '#5b8def'], [1, '#7a4fd6']]); g.fill(); g.restore();
      g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(gx, gy - 6, gw, 3);
      [6.5, 7.5].forEach(p => { g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(X(p), gy - 8); g.lineTo(X(p), gy + 8); g.stroke(); T(String(p), X(p), gy + 21, { size: 13 }); });
      T('المدى المناسب', X(7), gy + 21, { color: C.green }); T('أكثر حموضة', gx - 6, gy + 21, { align: 'left', size: 11, color: C.muted, max: gw * 0.22 }); T('أقل حموضة', gx + gw + 6, gy + 21, { align: 'right', size: 11, color: C.muted, max: gw * 0.22 });
      const nx = X(pH(a)); g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 5; g.fillStyle = dk ? '#fff' : '#08262f'; g.beginPath(); g.moveTo(nx, gy - 6); g.lineTo(nx - 8, gy - 21); g.quadraticCurveTo(nx, gy - 27, nx + 8, gy - 21); g.closePath(); g.fill(); g.restore();
      T('pH الدم', clamp(nx, 40, w - 40), gy - 34, { size: 12.5 });
      if (up && !kept) { const cx = w - 22, cy = gy - 32; g.lineWidth = 4.5; g.strokeStyle = C.line; g.beginPath(); g.arc(cx, cy, 10, 0, TAU); g.stroke(); g.strokeStyle = C.green; g.beginPath(); g.arc(cx, cy, 10, -Math.PI / 2, -Math.PI / 2 + TAU * held / NEED); g.stroke(); }
    } });
    const ch = K.choice(box, { label: 'إفراز H+\u200E والأمونيا في الأنبوب الكلوي', options: [{ value: 'off', label: 'متوقف' }, { value: 'low', label: 'قليل' }, { value: 'high', label: 'كثير' }], value: sec, onChange: v => { sec = v; if (K.reduced()) adv(1); last = ''; report(); cv.redraw(); } }); ch.buttons.forEach(wide);
    const bar = K.row(box); wide(K.button(bar, 'أضف H+\u200E إلى الدم', () => { a = clamp(a + 0.3, 0, 1); hits++; last = ''; report(); cv.redraw(); })); if (K.reduced()) wide(K.button(bar, 'مرر الوقت', () => { adv(2); last = ''; report(); cv.redraw(); }));
    const say = K.feedback(box);
    function adv(dt) { a = acidStep(a, sec, dt); if (pHZone(a) === 'ok') { if (!up) { up = true; show([up, kept]); last = ''; } } held = up ? hold(held, a, dt, NEED) : 0; if (held >= NEED && !kept) { kept = true; show([up, kept]); last = ''; } }
    function report() {
      const z = pHZone(a), key = z + sec + kept; if (key === last) return; last = key;
      const m = z === 'low' ? (sec === 'high' ? ['تفرز الكلية H+\u200E والأمونيا في الأنبوب، فيقل H+\u200E في الدم ويرتفع الرقم الهيدروجيني.', 'ok'] : ['زيادة H+\u200E خفضت الرقم الهيدروجيني للدم. ' + (sec === 'off' ? 'شغل الإفراز.' : 'الإفراز القليل لا يكفي لرفعه، زده.'), 'bad'])
        : z === 'high' ? ['خرج H+\u200E أكثر من اللازم فتجاوز الرقم الهيدروجيني المدى. قلل الإفراز.', 'bad']
          : kept ? ['حافظت على الاتزان. ' + (hits ? 'عدل الإفراز كلما تغير H+\u200E.' : 'أضف H+\u200E إلى الدم واستعد الاتزان من جديد.'), 'ok'] : sec === 'low' ? ['الإفراز يساوي ما يدخل من H+\u200E، فيبقى الرقم الهيدروجيني ثابتا في المدى. انتظر حتى تكتمل الدائرة.', 'ok'] : ['عاد إلى المدى، لكنه ما زال ' + (sec === 'high' ? 'يرتفع' : 'ينخفض') + '. اختر إفرازا يثبته.', ''];
      say(m[0], m[1]); cv && cv.setAlt('شعيرة دموية فوق جدار أنبوب كلوي، ومقياس الرقم الهيدروجيني. ' + m[0]);
    }
    K.conclusion(box, 'عندما ينخفض الرقم الهيدروجيني ترفعه الكلية بإفراز أيونات الهيدروجين والأمونيا في الأنابيب الكلوية، وتحافظ عليه بين 6.5 و 7.5 ⟦للمراجعة: ص 79⟧.', 79); K.sketch(box);
    report(); touch(box); cv.redraw();
  }

  window.BioLabs22.define('3-1', (el, K) => {
    const body = K.lab(el, { title: 'مختبر نقل الدم', goal: 'اكتشف لماذا لا ينقل إلى المريض إلا نوع محدد من الدم.' });
    K.tabs(body, [{ label: 'توافق ABO', mount: b => aboTab(b, K) }, { label: 'بنك الدم و Rh', mount: b => bankTab(b, K) }]); touch(body);
  });
  window.BioLabs22.define('3-2', (el, K) => {
    const body = K.lab(el, { title: 'مختبر الحركات التنفسية', goal: 'اكتشف كيف يدخل الهواء ويخرج، ومتى تزداد سرعة التنفس.' });
    K.tabs(body, [{ label: 'الشهيق والزفير', mount: b => breathTab(b, K) }, { label: 'سرعة التنفس', mount: b => paceTab(b, K) }]); touch(body);
  });
  window.BioLabs22.define('3-3', (el, K) => {
    const body = K.lab(el, { title: 'مختبر الوحدة الكلوية', goal: 'اكتشف كيف تنقي الكلية الدم وتحافظ على اتزانه.' });
    K.tabs(body, [{ label: 'الترشيح وإعادة الامتصاص', mount: b => nephronTab(b, K) }, { label: 'الرقم الهيدروجيني', mount: b => pHTab(b, K) }]); touch(body);
  });
})();
