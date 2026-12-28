/* =====================================================================
 * biology-ksa — js/sims/bio22/ch1.js — تجارب الفصل 1 «الجهازان الهيكلي والعضلي»
 * الدرس 1-2 (تبويبان):
 *   1) الخيوط المنزلقة: السيال العصبي يحرر الكالسيوم، و ATP يحرك الجسور العرضية ثم يضخ الكالسيوم بعيدا (ص 20–22)
 *   2) مختبر تحليل البيانات 1-1: نسبة الألياف البطيئة في خمس عضلات (ص 24)
 * المنطق دوال خالصة تصدر إلى Node (tests/bio22-labs/ch1.js)، والرسم أسفلها للمتصفح فقط.
 * ===================================================================== */
(function () {
  'use strict';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k;
  const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

  /* ---------- 1) منطق القطعة العضلية ----------
   * ca: وجود الكالسيوم في اللييف (0..1)، c: مقدار الانقباض (0 منبسطة .. 1 انقباض كامل)
   * in: {signal, atp}. قواعد الكتاب: السيال يحرر الكالسيوم، والكالسيوم يربط الأكتين بالميوسين،
   * والانزلاق يحتاج إلى ATP، وضخ الكالسيوم بعيدا يحتاج إلى ATP أيضا. */
  const BIND = 0.6, RATE = { release: 1.1, pump: 0.8, slide: 0.42, relax: 0.6 };
  const start = () => ({ ca: 0, c: 0 });
  const bound = s => s.ca >= BIND;
  function step(s, inp, dt) {
    let ca = s.ca, c = s.c;
    if (inp.signal) ca += RATE.release * dt; else if (inp.atp) ca -= RATE.pump * dt;
    ca = clamp(ca, 0, 1);
    if (ca >= BIND) { if (inp.atp && inp.signal) c += RATE.slide * dt; } else c -= RATE.relax * dt;
    return { ca: ca, c: clamp(c, 0, 1) };
  }
  /* الحالة النهائية بعد زوال الحركة (لتقليل الحركة وللاختبار) */
  function settle(s, inp) { for (let i = 0; i < 400; i++) s = step(s, inp, 0.05); return s; }
  function phase(s, inp) {
    if (bound(s)) {
      if (!inp.atp) return s.c > 0.05 ? 'rigor' : 'blocked';
      if (!inp.signal) return 'pumping';
      return s.c < 1 ? 'contracting' : 'contracted';
    }
    if (inp.signal) return 'releasing';
    if (s.c > 0) return 'relaxing';
    if (inp.atp) return s.ca > 0 ? 'pumping' : 'rest';
    return 'noAtp';
  }
  const MISSIONS = [{ id: 'contract', label: 'انقباض كامل' }, { id: 'relax', label: 'انبساط' }, { id: 'rigor', label: 'تيبس' }];
  /* المهمات: الانبساط يحسب بعد انقباض كامل، والتيبس عضلة منقبضة توقف عنها السيال وليس فيها ATP */
  function missions(done, s, inp) {
    const d = { contract: !!done.contract, relax: !!done.relax, rigor: !!done.rigor }, p = phase(s, inp);
    if (p === 'contracted') d.contract = true;
    if (d.contract && p === 'rest') d.relax = true;
    if (p === 'rigor' && s.c >= 0.95 && !inp.signal) d.rigor = true;
    return d;
  }
  /* أبعاد القطعة نسبة إلى عرض الرسم: طول الخيطين ثابت، والذي يتغير هو التداخل بينهما */
  const LEN = { actin: 0.33, myosin: 0.26, rest: 0.43, full: 0.337 };
  function geometry(c) {
    const z = mix(LEN.rest, LEN.full, clamp(c, 0, 1)), tip = z - LEN.actin;
    return { z: z, tip: tip, actin: z - tip, myosin: LEN.myosin, overlap: LEN.myosin - tip };
  }

  /* ---------- 2) بيانات المختبر 1-1، ص 24 ---------- */
  const MUSCLES = [
    { id: 'plantaris', name: 'الأخمصية', place: 'الرجل', job: 'ترفع القدم', slow: 87 },
    { id: 'biceps', name: 'ذات الرأسين الفخذية', place: 'الرجل', job: 'تثني الساق', slow: 67 },
    { id: 'deltoid', name: 'المثلثة', place: 'الكتف', job: 'ترفع الذراع', slow: 52 },
    { id: 'sterno', name: 'القصية الترقوية الصدغية', place: 'الرقبة', job: 'تحرك الرأس', slow: 35 },
    { id: 'orbit', name: 'عضلة محجر العين', place: 'الوجه', job: 'تغلق الجفن', slow: 15 }
  ];
  const dominant = slow => slow > 50 ? 'slow' : slow < 50 ? 'fast' : 'even';
  function judge(est, actual) {
    const d = est - actual, a = Math.abs(d);
    return { diff: d, kind: a <= 5 ? 'hit' : a <= 12 ? 'near' : 'far', dir: d > 0 ? 'high' : d < 0 ? 'low' : 'same' };
  }
  function rand(seed) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  /* 100 ليف: عدد السريعة منها يساوي 100 − نسبة البطيئة تماما */
  function fibreTypes(slow, seed) {
    const r = rand(seed), idx = Array.from({ length: 100 }, (_, i) => i), out = new Array(100).fill('fast');
    for (let i = 99; i > 0; i--) { const j = Math.floor(r() * (i + 1)), t = idx[i]; idx[i] = idx[j]; idx[j] = t; }
    idx.slice(0, slow).forEach(i => { out[i] = 'slow'; });
    return out;
  }
  /* مقطع عرضي: 100 خلية متلاصقة (مضلعات فورونوي) تملأ المستطيل W×H */
  function fibreCells(W, H, seed) {
    const r = rand(seed); let pts = [];
    for (let j = 0; j < 8; j++) { const n = j % 2 ? 12 : 13; for (let i = 0; i < n; i++) pts.push([(i + 0.5 + (r() - 0.5) * 0.9) * W / n, (j + 0.5 + (r() - 0.5) * 0.85) * H / 8]); }
    const cellsOf = P => P.map((p, i) => {
      let poly = [[0, 0], [W, 0], [W, H], [0, H]];
      P.forEach((q, k) => {
        if (k === i || !poly.length) return;
        const nx = q[0] - p[0], ny = q[1] - p[1], m = (q[0] * q[0] + q[1] * q[1] - p[0] * p[0] - p[1] * p[1]) / 2, side = v => v[0] * nx + v[1] * ny - m, out = [];
        poly.forEach((a, n) => {
          const b = poly[(n + 1) % poly.length], da = side(a), db = side(b);
          if (da <= 0) out.push(a);
          if ((da < 0 && db > 0) || (da > 0 && db < 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
        });
        poly = out;
      });
      let A = 0, cx = 0, cy = 0;
      poly.forEach((a, n) => { const b = poly[(n + 1) % poly.length], k = a[0] * b[1] - b[0] * a[1]; A += k; cx += (a[0] + b[0]) * k; cy += (a[1] + b[1]) * k; });
      return { x: cx / (3 * A), y: cy / (3 * A), area: Math.abs(A / 2), poly: poly };
    });
    pts = cellsOf(pts).map(c => [c.x, c.y]);
    return cellsOf(pts);
  }
  const HYPOTHESES = [
    { id: 'endure', ok: true, label: 'تحتاج عضلة الرجل إلى تحمل أكثر، وتحتاج عضلة الجفن إلى حركة قصيرة سريعة.', why: 'فرضية تدعمها البيانات: الألياف البطيئة تقاوم الإعياء أكثر، والسريعة توفر قوة للحركة القصيرة السريعة (ص 23).' },
    { id: 'power', ok: false, label: 'الألياف البطيئة تعطي دفقة سريعة من الطاقة.', why: 'لا. الدفقة الصغيرة السريعة من الطاقة عمل الألياف السريعة الانقباض (ص 23).' },
    { id: 'mito', ok: false, label: 'الميتوكندريا في الألياف البطيئة قليلة فتقاوم الإعياء.', why: 'لا. يتوافر الكثير من الميتوكندريا في الليف البطيء، والقليل منها في السريع (ص 23–24).' }
  ];

  const LOGIC = { start, step, settle, phase, bound, missions, geometry, LEN, MISSIONS, MUSCLES, dominant, judge, fibreTypes, fibreCells, HYPOTHESES };
  if (typeof module !== 'undefined' && module.exports) module.exports = LOGIC;
  if (typeof window === 'undefined' || !window.BioLabs22) return;

  /* ===================== الرسم والواجهة ===================== */
  const TAU = Math.PI * 2;
  const PAL = {
    dark: { actin: '#58bff5', myosin: '#e65c78', head: '#ffae78', ion: '#c3a0ff', atp: '#ffd04a', z: '#3bd9b1', nerve: '#ffdf8c', mus: '#e0655d', musD: '#7c1f2b', bone: '#f1e3c8', mito: '#ff9d5c', slow: '#f0cdb4', fast: '#6b3a1e', raw: '#e8a9a0', gap: '#2a1512' },
    light: { actin: '#3a97da', myosin: '#d44a66', head: '#f0965a', ion: '#8257e6', atp: '#f0ab00', z: '#0f9c7d', nerve: '#e3ab25', mus: '#dd665d', musD: '#8f2a35', bone: '#ecd9b6', mito: '#e8803c', slow: '#f3d3bb', fast: '#6b3a1e', raw: '#eab3aa', gap: '#fff6f0' }
  };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const css = (c, a) => 'rgba(' + c.map(v => Math.round(clamp(v, 0, 255))).join(',') + ',' + (a === undefined ? 1 : a) + ')';
  const tone = (h, k, a) => css(rgb(h).map(v => k > 0 ? mix(v, 255, k) : v * (1 + k)), a);
  const blend = (a, b, k, d) => { const A = rgb(a), B = rgb(b); return css(A.map((v, i) => mix(v, B[i], k) * (1 + (d || 0)))); };
  /* صور صغيرة ترسم مرة وتعاد كل إطار */
  function spriteBox() {
    const m = new Map();
    return {
      get: (key, w, h, draw) => {
        let c = m.get(key);
        if (!c) { c = document.createElement('canvas'); c.width = Math.ceil(w * 2); c.height = Math.ceil(h * 2); const g = c.getContext('2d'); g.scale(2, 2); draw(g, w, h); m.set(key, c); }
        return c;
      },
      clear: () => { m.forEach(c => { c.width = c.height = 0; }); m.clear(); }
    };
  }
  function sphere(g, x, y, r, col) {
    const q = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    q.addColorStop(0, tone(col, 0.75)); q.addColorStop(0.4, col); q.addColorStop(1, tone(col, -0.45));
    g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  function capsule(g, x, y, w, h) { const r = h / 2; g.beginPath(); g.arc(x + r, y + r, r, Math.PI / 2, Math.PI * 1.5); g.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2); g.closePath(); }
  /* أهداف لمس مريحة على الهاتف */
  function touch(root) { root.querySelectorAll('button').forEach(b => { b.style.minHeight = '44px'; }); root.querySelectorAll('input[type=range]').forEach(i => { i.style.height = '44px'; }); }

  /* ---------- التبويب 1: الخيوط المنزلقة ---------- */
  const SAY = {
    rest: ['العضلة منبسطة: لا كالسيوم في اللييف، والأكتين والميوسين غير مرتبطين. ابدأ بالسيال العصبي.', ''],
    back: ['انبسطت العضلة: ضخ الكالسيوم بعيدا وعادت الخيوط إلى وضعها الطبيعي.', 'ok'],
    noAtp: ['لا يتوافر ATP. ماذا يحدث لو وصل السيال العصبي الآن؟', ''],
    releasing: ['وصل السيال العصبي، فتحررت أيونات الكالسيوم إلى اللييف العضلي.', ''],
    contracting: ['ربط الكالسيوم الأكتين بالميوسين، ويغير ATP مواقع الجسور العرضية، فتنزلق خيوط الأكتين نحو المركز.', 'ok'],
    contracted: ['انقباض كامل: اقترب خطا Z وقصرت القطعة العضلية، ولم يتغير طول أي خيط.', 'ok'],
    pumping: ['توقف السيال: يضخ الجسم الكالسيوم بعيدا عن اللييف مستهلكا ATP.', ''],
    relaxing: ['ابتعد الكالسيوم فانفصلت الجسور العرضية، وتنزلق الخيوط عائدة إلى وضعها الطبيعي.', 'ok'],
    blocked: ['ارتبط الأكتين والميوسين، لكن لا ATP يغير مواقع الجسور العرضية، فلم تنزلق الخيوط.', 'bad'],
    rigor: ['تيبس: لا ATP يضخ الكالسيوم بعيدا، فبقي داخل اللييف وبقيت العضلة منقبضة.', 'bad']
  };
  const STATE = {
    ca: s => s.ca >= BIND ? 'داخل اللييف' : s.ca > 0.02 ? 'يتحرك' : 'خارج اللييف',
    br: p => ({ contracting: 'تسحب', contracted: 'مرتبطة', rigor: 'مرتبطة ثابتة', blocked: 'مرتبطة ثابتة', pumping: 'تنفصل' })[p] || 'منفصلة',
    len: s => s.c >= 0.99 ? 'قصيرة' : s.c <= 0.01 ? 'كاملة الطول' : 'يتغير طولها'
  };

  function sliding(box, K) {
    let s = start(), done = {}, last = '';
    const inp = { signal: false, atp: true }, sp = spriteBox(); K.onCleanup(sp.clear);
    const m = { bind: 0, cyc: 0, clock: 0, flow: 0 };   /* قيم الرسم الملساء */
    const r = rand(77), IONS = Array.from({ length: 30 }, (_, i) => ({ u: (i + 0.5) / 30, v: r(), lag: r(), row: i % 4, d: 0.12 + r() * 0.28, side: i % 2 ? 1 : -1, p: r() * TAU }));
    const ATP = Array.from({ length: 9 }, (_, i) => ({ f: i / 9, d: 0.1 + r() * 0.14, side: i % 2 ? 1 : -1, row: i % 3, p: r() * TAU }));
    const H = 338, TOP = 136, GAP = 17, rowA = i => TOP + i * 2 * GAP, rowM = i => TOP + (2 * i + 1) * GAP, BOT = TOP + 6 * GAP;

    const muscleStrip = (g, w, t, cs, P, C) => {
      const y = 41, xl = w * 0.06, xr = mix(w * 0.94, w * 0.86, cs), a = xl + w * 0.12, b = xr - w * 0.12, th = mix(15, 21, cs), mx = (a + b) / 2;
      const belly = (k) => { g.beginPath(); g.moveTo(a - 8, y); g.bezierCurveTo(mix(a, mx, 0.35), y - th * 1.33 * k, mix(b, mx, 0.35), y - th * 1.33 * k, b + 8, y); g.bezierCurveTo(mix(b, mx, 0.35), y + th * 1.33 * k, mix(a, mx, 0.35), y + th * 1.33 * k, a - 8, y); };
      /* عظمتان ووتران */
      [[xl, 1], [xr, -1]].forEach(e => {
        const q = g.createLinearGradient(0, y - 5, 0, y + 5); q.addColorStop(0, tone(P.bone, 0.4)); q.addColorStop(1, tone(P.bone, -0.3));
        g.fillStyle = q; g.beginPath(); g.moveTo(e[0], y - 3.5); g.quadraticCurveTo(e[0] + e[1] * w * 0.09, y - 2, e[0] + e[1] * w * 0.2, y - 6); g.lineTo(e[0] + e[1] * w * 0.2, y + 6); g.quadraticCurveTo(e[0] + e[1] * w * 0.09, y + 2, e[0], y + 3.5); g.fill();
        const n = g.createLinearGradient(e[0] - 9, 0, e[0] + 9, 0); n.addColorStop(0, tone(P.bone, 0.1)); n.addColorStop(0.45, tone(P.bone, 0.55)); n.addColorStop(1, tone(P.bone, -0.35));
        g.fillStyle = n; g.beginPath(); g.ellipse(e[0] - e[1] * 4, y - 9, 8, 10, 0, 0, TAU); g.ellipse(e[0] - e[1] * 4, y + 9, 8, 10, 0, 0, TAU); g.fill();
      });
      g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 10; g.shadowOffsetY = 4;
      const q = g.createLinearGradient(0, y - th, 0, y + th); q.addColorStop(0, tone(P.mus, 0.35)); q.addColorStop(0.35, P.mus); q.addColorStop(1, P.musD);
      belly(1); g.fillStyle = q; g.fill(); g.restore();
      g.save(); belly(1); g.clip();
      for (let i = -4; i <= 4; i++) {
        const k = i / 4.6; g.strokeStyle = tone(P.musD, i % 2 ? -0.1 : 0.2, 0.5); g.lineWidth = 1.1;
        g.beginPath(); g.moveTo(a - 8, y); g.bezierCurveTo(mix(a, mx, 0.35), y - th * 1.33 * k, mix(b, mx, 0.35), y - th * 1.33 * k, b + 8, y); g.stroke();
      }
      g.strokeStyle = tone(P.mus, 0.55, 0.16); g.lineWidth = 1; const st = mix(5, 3.8, cs);
      for (let x = mx % st; x < w; x += st) { g.beginPath(); g.moveTo(x, y - 24); g.quadraticCurveTo(x + 2.5, y, x, y + 24); g.stroke(); }
      g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.ellipse(mx - 6, y - th * 0.55, (b - a) * 0.3, 2.6, 0, 0, TAU); g.fill();
      g.restore();
      /* العصب وتفرعاته والسيال */
      const N = [[0, 13], [mx * 0.35, 9], [mx * 0.55, 14], [mx * 0.72, 26]], at = k => { const u = 1 - k, f = i => u * u * u * N[0][i] + 3 * u * u * k * N[1][i] + 3 * u * k * k * N[2][i] + k * k * k * N[3][i]; return [f(0), f(1)]; };
      const ends = [[-9, 11], [6, 13], [19, 7]], e0 = N[3];
      const cord = (lw, col) => {
        g.strokeStyle = col; g.lineCap = 'round'; g.lineWidth = lw; g.beginPath(); g.moveTo(N[0][0], N[0][1]); g.bezierCurveTo(N[1][0], N[1][1], N[2][0], N[2][1], e0[0], e0[1]); g.stroke();
        g.lineWidth = lw * 0.55; ends.forEach(e => { g.beginPath(); g.moveTo(e0[0], e0[1]); g.quadraticCurveTo(e0[0] + e[0] * 0.7, e0[1] + 2, e0[0] + e[0], e0[1] + e[1]); g.stroke(); });
      };
      cord(5, tone(P.nerve, -0.4)); cord(3.2, P.nerve); cord(1, tone(P.nerve, 0.6));
      ends.forEach(e => sphere(g, e0[0] + e[0], e0[1] + e[1], 2.6, P.nerve));
      if (m.flow > 0.01) for (let i = 0; i < 4; i++) {
        const f = (t * 0.7 + i / 4) % 1, p = at(f), gl = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], 11);
        gl.addColorStop(0, tone(P.nerve, 0.8, 0.95 * m.flow)); gl.addColorStop(0.35, tone(P.atp, 0.2, 0.6 * m.flow)); gl.addColorStop(1, tone(P.atp, 0, 0)); g.fillStyle = gl; g.fillRect(p[0] - 11, p[1] - 11, 22, 22);
      }
      return mx;
    };
    const bracket = (g, x1, x2, y, col) => { g.strokeStyle = col; g.lineWidth = 1.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y - 5); g.quadraticCurveTo(x1, y, x1 + 5, y); g.lineTo(x2 - 5, y); g.quadraticCurveTo(x2, y, x2, y - 5); g.stroke(); };
    const leader = (g, x, y1, x2, y2, col) => { g.strokeStyle = col; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y1); g.lineTo(x2, y2); g.stroke(); g.fillStyle = col; g.beginPath(); g.arc(x2, y2, 2, 0, TAU); g.fill(); };

    function draw(g, w, h, t, dt, C) {
      if (dt) { s = step(s, inp, dt); report(); }
      const P = PAL[C.theme], ph = phase(s, inp), cs = smooth(s.c), G = geometry(cs), U = Math.min(w, 600), x0 = w / 2, k = dt ? 1 - Math.exp(-dt * 7) : 1;
      const cyc = ph === 'contracting' || ph === 'contracted';
      m.bind += ((bound(s) ? 1 : 0) - m.bind) * k; m.cyc += ((cyc ? 1 : 0) - m.cyc) * k; m.flow += ((inp.signal ? 1 : 0) - m.flow) * k;
      m.clock += dt * (ph === 'contracting' ? 1.15 : 0.4);

      const mx = muscleStrip(g, w, t, cs, P, C);
      /* مخروط التكبير من العضلة إلى القطعة العضلية */
      const cone = g.createLinearGradient(0, 48, 0, TOP - 26); cone.addColorStop(0, tone(P.z, 0.2, 0.3)); cone.addColorStop(1, tone(P.z, 0.2, 0.03));
      g.fillStyle = cone; g.beginPath(); g.moveTo(mx - 7, 50); g.lineTo(mx + 7, 50); g.lineTo(w, TOP - 26); g.lineTo(0, TOP - 26); g.fill();
      g.strokeStyle = tone(P.z, 0.5, 0.95); g.lineWidth = 1.6; g.beginPath(); g.ellipse(mx, 43, 7, 9, 0, 0, TAU); g.stroke();
      /* عمق ناعم خلف الخيوط */
      const glow = g.createRadialGradient(x0, TOP + 51, 10, x0, TOP + 51, U * 0.55); glow.addColorStop(0, tone(P.myosin, 0, C.theme === 'dark' ? 0.2 : 0.12)); glow.addColorStop(1, tone(P.myosin, 0, 0));
      g.fillStyle = glow; g.fillRect(0, TOP - 16, w, BOT - TOP + 32);

      /* أنبوب الكالسيوم */
      const ty = 88, tg = g.createLinearGradient(0, ty - 9, 0, ty + 9); tg.addColorStop(0, tone(P.ion, 0.3, 0.32)); tg.addColorStop(0.5, tone(P.ion, 0, 0.1)); tg.addColorStop(1, tone(P.ion, -0.3, 0.36));
      capsule(g, w * 0.04, ty - 9, w * 0.92, 18); g.fillStyle = tg; g.fill(); g.strokeStyle = tone(P.ion, 0.1, 0.55); g.lineWidth = 1.2; g.stroke();

      /* الخيوط: صور جاهزة بطول ثابت */
      const La = LEN.actin * U, Lm = LEN.myosin * 2 * U;
      const actin = sp.get('a' + C.theme + U, La, 12, (q, L) => {
        const n = Math.round(L / 4.4), pas = [];
        for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = i * 0.62 + j * Math.PI; pas.push([3 + i * (L - 6) / (n - 1), 6 + Math.sin(a) * 2.5, Math.cos(a)]); }
        pas.sort((a, b) => a[2] - b[2]).forEach(p => sphere(q, p[0], p[1], 2.9 + p[2] * 0.35, p[2] < 0 ? '#' + rgb(P.actin).map(v => Math.round(v * 0.72).toString(16).padStart(2, '0')).join('') : P.actin));
      });
      const myosin = sp.get('m' + C.theme + U, Lm, 12, (q, L) => {
        const a = q.createLinearGradient(0, 1.5, 0, 10.5); a.addColorStop(0, tone(P.myosin, 0.5)); a.addColorStop(0.4, P.myosin); a.addColorStop(1, tone(P.myosin, -0.5));
        q.fillStyle = a; q.beginPath(); q.moveTo(0, 6); q.quadraticCurveTo(6, 1.6, 20, 1.6); q.lineTo(L - 20, 1.6); q.quadraticCurveTo(L - 6, 1.6, L, 6); q.quadraticCurveTo(L - 6, 10.4, L - 20, 10.4); q.lineTo(20, 10.4); q.quadraticCurveTo(6, 10.4, 0, 6); q.fill();
        q.save(); q.clip(); q.strokeStyle = tone(P.myosin, 0.6, 0.35); q.lineWidth = 1.1; for (let x = -8; x < L; x += 7) { q.beginPath(); q.moveTo(x, 11); q.quadraticCurveTo(x + 5, 6, x + 9, 1); q.stroke(); } q.restore();
      });
      const headS = sp.get('h' + C.theme, 11, 9, q => { q.translate(5.5, 4.5); q.scale(1, 0.78); sphere(q, 0, 0, 5, P.head); });
      const ionS = sp.get('i' + C.theme, 9, 9, q => sphere(q, 4.5, 4.5, 4, P.ion));

      const span = 2 * G.z * U, reach = Math.ceil((x0 + span / 2) / span);
      const zc = cx => {
        const q = g.createLinearGradient(cx - 5, 0, cx + 5, 0); q.addColorStop(0, tone(P.z, -0.4)); q.addColorStop(0.4, tone(P.z, 0.35)); q.addColorStop(1, tone(P.z, -0.35));
        g.strokeStyle = q; g.lineWidth = 5; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath();
        for (let i = 0; i <= 12; i++) { const y = TOP - 9 + i * (BOT - TOP + 18) / 12; g[i ? 'lineTo' : 'moveTo'](cx + (i % 2 ? 2.4 : -2.4), y); } g.stroke();
      };
      /* طبقة خلفية باهتة تعطي عمقا */
      g.globalAlpha = 0.2;
      for (let q = -reach; q <= reach; q++) { const cx = x0 + q * span; for (let i = 0; i < 3; i++) { g.drawImage(actin, cx - G.z * U, rowA(i) + 11, La, 10); g.drawImage(actin, cx + G.tip * U, rowA(i) + 11, La, 10); g.drawImage(myosin, cx - Lm / 2, rowM(i) + 11, Lm, 10); } }
      g.globalAlpha = 1;
      /* خط M */
      for (let q = -reach; q <= reach; q++) { const cx = x0 + q * span; g.strokeStyle = tone(P.ion, 0.1, 0.75); g.lineWidth = 2; g.setLineDash([2, 5]); g.beginPath(); g.moveTo(cx, TOP - 8); g.lineTo(cx, BOT + 8); g.stroke(); g.setLineDash([]); }
      let tagHead = null;
      for (let q = -reach; q <= reach; q++) {
        const cx = x0 + q * span; if (cx < -span || cx > w + span) continue;
        for (let i = 0; i < 4; i++) { g.drawImage(actin, cx - G.z * U, rowA(i) - 6, La, 12); g.drawImage(actin, cx + G.tip * U, rowA(i) - 6, La, 12); }
        /* الجسور العرضية ثم جسم الميوسين */
        for (let i = 0; i < 3; i++) for (let sd = -1; sd <= 1; sd += 2) for (let up = -1; up <= 1; up += 2) for (let n = 0; n < 5; n++) {
          const d = 0.062 + n * 0.042 + (up > 0 ? 0.02 : 0), bx = cx + sd * d * U, by = rowM(i) + up * 3.5, can = d > G.tip + 0.008 ? 1 : 0;
          if (bx < -12 || bx > w + 12) continue;
          const f = (m.clock + n * 0.37 + i * 0.21 + (up > 0 ? 0.5 : 0) + (sd > 0 ? 0.13 : 0)) % 1, on = f < 0.62, u = on ? f / 0.62 : (f - 0.62) / 0.38;
          const leanC = on ? mix(6, -5, smooth(u)) : mix(-5, 6, smooth(u)), upC = on ? 1 : 1 - Math.sin(Math.PI * u) * 0.55;
          const fixL = s.c > 0.05 ? -3 : 5, b = m.bind * can, idle = Math.sin(t * 1.3 + n * 2 + i) * 0.8;
          const lean = mix(5 + idle, mix(fixL, leanC, m.cyc), b), ext = mix(0.42, mix(1, upC, m.cyc), b) * (GAP - 10);
          const hx = bx + sd * lean, hy = by + up * (ext + 1.5);
          g.strokeStyle = tone(P.head, -0.28); g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx, by + up * ext * 0.6, hx, hy); g.stroke();
          g.save(); g.translate(hx, hy); g.rotate(sd * up * lean * 0.07); g.drawImage(headS, -5, -4, 10, 8); g.restore();
          if (q === 0 && i === 2 && sd > 0 && up > 0 && n === 3) tagHead = [hx, hy];
        }
        for (let i = 0; i < 3; i++) g.drawImage(myosin, cx - Lm / 2, rowM(i) - 6, Lm, 12);
      }
      for (let q = -reach; q <= reach; q++) zc(x0 + q * span + span / 2);

      /* أيونات الكالسيوم: من الأنبوب إلى خيوط الأكتين وبالعكس */
      IONS.forEach(o => {
        const e = smooth(s.ca * 1.7 - o.lag * 0.7), hx = w * (0.07 + 0.86 * o.u), hy = ty + (o.v - 0.5) * 7;
        const ax = x0 + o.side * (G.z - o.d * 0.72) * U, ay = rowA(o.row) + (o.v > 0.5 ? -5 : 5);
        const x = mix(hx, ax, e) + Math.sin(t * 1.1 + o.p) * mix(2, 1, e) + Math.sin(e * Math.PI) * 14 * (o.v - 0.5), y = mix(hy, ay, e) + Math.cos(t * 1.4 + o.p) * 1.4;
        g.drawImage(ionS, x - 4, y - 4, 8, 8);
      });

      /* الميتوكندريا و ATP */
      const mt = { x: w * 0.04 + 30, y: BOT + 68 };
      g.save(); g.globalAlpha = inp.atp ? 1 : 0.45; g.translate(mt.x, mt.y); g.rotate(-0.12);
      const mg = g.createLinearGradient(0, -14, 0, 14); mg.addColorStop(0, tone(P.mito, 0.5)); mg.addColorStop(0.5, P.mito); mg.addColorStop(1, tone(P.mito, -0.5));
      g.shadowColor = inp.atp ? tone(P.atp, 0, 0.7) : 'transparent'; g.shadowBlur = 12; capsule(g, -28, -13, 56, 26); g.fillStyle = mg; g.fill(); g.shadowBlur = 0;
      capsule(g, -24.5, -9.5, 49, 19); g.fillStyle = tone(P.mito, -0.55); g.fill();
      g.strokeStyle = tone(P.mito, 0.35); g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 6; i++) { const x = -18 + i * 7.2, d = i % 2 ? 1 : -1; g.moveTo(x, -8 * d); g.quadraticCurveTo(x + 2.4, 0, x, 4 * d); } g.stroke(); g.restore();
      const atpS = sp.get('t' + C.theme, 30, 30, q => {
        const a = q.createRadialGradient(15, 15, 1, 15, 15, 15); a.addColorStop(0, tone(P.atp, 0.3, 0.6)); a.addColorStop(1, tone(P.atp, 0, 0)); q.fillStyle = a; q.fillRect(0, 0, 30, 30);
        for (let i = 2; i >= 0; i--) sphere(q, 15 + i * 4.2, 15 - i * 1.2, 2.7, P.atp);
        q.fillStyle = tone(P.atp, -0.25); q.beginPath(); for (let i = 0; i < 6; i++) q.lineTo(9.5 + Math.cos(i * TAU / 6) * 4.6, 16 + Math.sin(i * TAU / 6) * 4.6); q.fill(); q.fillStyle = tone(P.atp, 0.45); q.beginPath(); q.arc(8.4, 14.8, 1.8, 0, TAU); q.fill();
      });
      if (inp.atp) ATP.forEach((o, i) => {
        const go = cyc || ph === 'pumping'; let x, y, a = 1;
        if (go) {
          const f = (t * 0.42 + o.f) % 1, e = smooth(f), tx = ph === 'pumping' ? w * (0.14 + 0.1 * i) : x0 + o.side * o.d * U, tyy = ph === 'pumping' ? ty + 8 : rowM(o.row) + 7;
          x = mix(mt.x, tx, e) + Math.sin(e * Math.PI) * 18 * Math.sin(o.p); y = mix(mt.y, tyy, e * e * 0.4 + e * 0.6); a = Math.min(1, f * 6, (1 - f) * 5);
        } else { if (i > 3) return; x = mt.x + 44 + i * 15 + Math.sin(t * 0.8 + o.p) * 3; y = mt.y + 3 + Math.cos(t * 0.9 + o.p) * 5 - (i % 2) * 7; }
        g.globalAlpha = clamp(a, 0, 1); g.drawImage(atpS, x - 13, y - 13, 26, 26); g.globalAlpha = 1;
      });

      /* التسميات */
      const lab = TOP - 24, T = (str, x, y, col, o) => K.text(g, str, x, y, Object.assign({ size: 11.5, weight: 800, color: col }, o || {}));
      const zx = G.z * U, ax = x0 - (G.tip + 0.19) * U, mxx = x0 + 0.17 * U;
      T('خط Z', Math.max(20, x0 - zx), lab, C.green); T('خط Z', Math.min(w - 20, x0 + zx), lab, C.green); T('خط M', x0, lab, C.violet);
      leader(g, ax, lab + 8, ax, rowA(0) - 4, C.sky); T('أكتين', ax, lab, C.sky);
      leader(g, mxx, lab + 8, mxx, rowM(0) - 1, C.red); T('ميوسين', mxx, lab, C.red);
      T('أيونات الكالسيوم', w * 0.95, 70, C.violet, { align: 'right', size: 11 });
      T('عصب', w * 0.36 + 6, 11, C.amber, { align: 'left', size: 11 });
      const y1 = BOT + 18, y2 = BOT + 44;
      bracket(g, x0 - Lm / 2, x0 + Lm / 2, y1, C.red); T('الحزمة A', x0, y1 + 11, C.red);
      bracket(g, x0 - zx, x0 + zx, y2, C.green); T('قطعة عضلية', x0, y2 + 11, C.green);
      if (ph === 'contracting' || ph === 'relaxing') [-1, 1].forEach(d => {
        const dir = ph === 'contracting' ? -d : d; for (let i = 0; i < 3; i++) { const x = x0 + d * (zx - 26 - i * 8), a = 0.35 + 0.65 * Math.max(0, Math.sin(t * 6 - i * d * dir * 1.1)); g.strokeStyle = tone(P.z, 0.1, a); g.lineWidth = 2.6; g.beginPath(); g.moveTo(x - dir * 2.5, y2 + 6); g.lineTo(x + dir * 2.5, y2 + 11); g.lineTo(x - dir * 2.5, y2 + 16); g.stroke(); }
      });
      if (tagHead) { leader(g, w - 44, y2 + 26, tagHead[0], tagHead[1] + 2, C.orange); T('جسر عرضي', w - 40, y2 + 35, C.orange); }
      T(inp.atp ? 'ميتوكندريا تنتج ATP' : 'لا ATP', mt.x + 36, mt.y + 19, inp.atp ? C.amber : C.red, { align: 'left', size: 11 });
    }

    box.appendChild(K.h('p', { class: 'lab22-goal', text: 'حقق الحالات الثلاث بالمفتاحين أسفل الرسم.' }));
    const quest = K.row(box); quest.setAttribute('role', 'list'); quest.setAttribute('aria-label', 'المهمات');
    const chips = MISSIONS.map((q, i) => quest.appendChild(K.h('span', { role: 'listitem', class: 'lab22-sketch', style: 'flex:1 1 auto;text-align:center;font-size:.8rem;padding:4px 8px;border-radius:10px', text: (i + 1) + ' ' + q.label })));
    const cv = K.canvas(box, { height: H, draw: draw, alt: '' });
    const keys = K.row(box), sw = (label, key, on, off) => {
      const st = K.h('span', { style: 'display:block;font-size:.78rem;font-weight:700' }), dot = K.h('span', { 'aria-hidden': 'true', style: 'width:14px;height:14px;border-radius:50%;flex:none;transition:background .25s,box-shadow .25s' });
      const b = keys.appendChild(K.h('button', { type: 'button', class: 'lab22-btn', style: 'flex:1 1 130px;min-height:56px;display:flex;align-items:center;gap:10px;text-align:start;line-height:1.45', onclick: () => { inp[key] = !inp[key]; sync(); change(); } }, dot, K.h('span', {}, label, st)));
      const sync = () => { const v = inp[key]; b.setAttribute('aria-pressed', String(v)); st.textContent = v ? on : off; st.style.color = v ? 'var(--ui-ok)' : 'var(--ui-muted)'; dot.style.background = v ? '#10b981' : 'transparent'; dot.style.boxShadow = v ? '0 0 0 4px rgba(16,185,129,.25)' : 'inset 0 0 0 2px var(--ui-muted)'; };
      sync();
    };
    sw('السيال العصبي', 'signal', 'يصل إلى العضلة', 'متوقف'); sw('ATP', 'atp', 'متوافر', 'غير متوافر');
    const say = K.feedback(box), stat = K.stats(box, ['الكالسيوم', 'الجسور', 'القطعة العضلية']);
    K.conclusion(box, 'تنزلق خيوط الأكتين بعضها في اتجاه بعض، وخيوط الميوسين ثابتة لا تتحرك. ويلزم ATP للانقباض، ولضخ الكالسيوم بعيدا لكي تنبسط العضلة.', '20–22');
    K.sketch(box);

    function report() {
      const p = phase(s, inp), key = p + STATE.ca(s) + STATE.len(s); if (key === last) return; last = key;
      done = missions(done, s, inp);
      const msg = p === 'rest' && done.relax ? SAY.back : SAY[p]; say(msg[0], msg[1]); cv && cv.setAlt('قطعة عضلية بين خطي Z. ' + msg[0]);
      stat[0](STATE.ca(s)); stat[1](STATE.br(p)); stat[2](STATE.len(s));
      MISSIONS.forEach((q, i) => { const d = done[q.id], c = chips[i], tx = (d ? '✓ ' : (i + 1) + ' ') + q.label; if (c.textContent === tx) return; c.textContent = tx; c.style.color = d ? 'var(--ui-ok)' : ''; c.style.borderColor = d ? 'var(--ui-ok)' : ''; c.style.borderStyle = d ? 'solid' : ''; });
    }
    function change() { if (K.reduced()) s = settle(s, inp); report(); cv.redraw(); }
    report();
  }

  /* ---------- التبويب 2: مختبر تحليل البيانات ---------- */
  function dataLab(box, K) {
    let cur = 0, stained = false, stainK = 0, cells = null, size = '', shown = null, ring = 0;
    const rec = MUSCLES.map(() => ({ tries: 0, est: null, done: false }));
    const types = MUSCLES.map((q, i) => fibreTypes(q.slow, 11 + i * 17));
    const H = 226;
    function draw(g, w, h, t, dt, C) {
      const P = PAL[C.theme], key = w + 'x' + h, FH = h - 30; if (key !== size) { size = key; cells = fibreCells(w - 8, FH - 6, 5); }
      if (!shown) shown = types[cur].map(v => v === 'fast' ? 1 : 0);
      let busy = false; const go = (v, to, sp) => { const n = dt ? v + clamp(to - v, -sp * dt, sp * dt) : K.reduced() ? to : v; if (Math.abs(n - to) > 1e-3) busy = true; return n; };
      stainK = go(stainK, stained ? 1 : 0, 0.75); ring = go(ring, rec[cur].done ? 1 : 0, 2);
      g.fillStyle = P.gap; g.fillRect(0, 0, w, FH);
      cells.forEach((c, i) => {
        shown[i] = go(shown[i], types[cur][i] === 'fast' ? 1 : 0, 2.4);
        const wet = smooth(stainK * 1.9 - c.x / w * 0.9), x = c.x + 4, y = c.y + 3, R = Math.sqrt(c.area / Math.PI), v = shown[i];
        const lo = blend(P.raw, blendHex(P.slow, P.fast, v), wet), q = g.createRadialGradient(x - R * 0.3, y - R * 0.35, R * 0.1, x, y, R * 1.25);
        q.addColorStop(0, blend(P.raw, blendHex(P.slow, P.fast, v), wet, 0.16)); q.addColorStop(0.6, lo); q.addColorStop(1, blend(P.raw, blendHex(P.slow, P.fast, v), wet, -0.24));
        const pt = n => { const p = c.poly[n % c.poly.length]; return [x + (p[0] + 4 - x) * 0.93, y + (p[1] + 3 - y) * 0.93]; }, n = c.poly.length;
        g.beginPath(); let a = pt(0), b = pt(1); g.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
        for (let k = 1; k <= n; k++) { a = pt(k); b = pt(k + 1); const f = 0.52; g.lineTo(mix((pt(k - 1)[0] + a[0]) / 2, a[0], f), mix((pt(k - 1)[1] + a[1]) / 2, a[1], f)); g.quadraticCurveTo(a[0], a[1], mix((a[0] + b[0]) / 2, a[0], f), mix((a[1] + b[1]) / 2, a[1], f)); }
        g.closePath(); g.fillStyle = q; g.fill(); g.strokeStyle = 'rgba(60,20,12,.28)'; g.lineWidth = 0.8; g.stroke();
        /* نوى على حافة الليف ولمعة رطبة */
        g.fillStyle = 'rgba(76,42,110,' + (0.62 - 0.2 * wet * v) + ')'; const an = i * 2.4; g.beginPath(); g.ellipse(x + Math.cos(an) * R * 0.72, y + Math.sin(an) * R * 0.72, 2.3, 1.3, an + Math.PI / 2, 0, TAU); g.fill();
        g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.ellipse(x - R * 0.28, y - R * 0.38, R * 0.36, R * 0.17, -0.4, 0, TAU); g.fill();
        if (ring > 0.01 && v < 0.5) { g.globalAlpha = ring; g.strokeStyle = '#0f9c7d'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 4.2, 0, TAU); g.stroke(); g.globalAlpha = 1; }
      });
      /* حافة الصبغة وهي تنتشر */
      if (stained && stainK > 0.01 && stainK < 0.99) { const fx = (stainK * 1.9 - 0.5) / 0.9 * w, q = g.createLinearGradient(fx - 26, 0, fx + 26, 0); q.addColorStop(0, 'rgba(120,64,24,0)'); q.addColorStop(0.5, 'rgba(150,84,36,.45)'); q.addColorStop(1, 'rgba(120,64,24,0)'); g.fillStyle = q; g.fillRect(fx - 26, 0, 52, FH); }
      const vg = g.createRadialGradient(w / 2, FH / 2, FH * 0.45, w / 2, FH / 2, w * 0.62); vg.addColorStop(0, 'rgba(20,6,4,0)'); vg.addColorStop(1, 'rgba(20,6,4,.34)'); g.fillStyle = vg; g.fillRect(0, 0, w, FH);
      /* مفتاح الألوان */
      const ly = h - 14, it = (x, col, str) => { g.fillStyle = col; g.beginPath(); g.arc(x, ly, 6.5, 0, TAU); g.fill(); g.strokeStyle = C.line; g.lineWidth = 1; g.stroke(); K.text(g, str, x - 12, ly, { align: 'right', size: 12, color: C.ink }); };
      if (stained) { it(w - 16, P.fast, 'سريعة الانقباض'); it(w / 2 - 6, P.slow, 'بطيئة الانقباض'); } else it(w - 16, P.raw, 'ألياف عضلية قبل الصبغ');
      if (!busy && cv && dt) cv.play(false);
    }
    const blendHex = (a, b, k) => '#' + rgb(a).map((v, i) => Math.round(mix(v, rgb(b)[i], k)).toString(16).padStart(2, '0')).join('');

    let cv = null;
    box.appendChild(K.h('p', { class: 'lab22-goal', text: 'اصبغ عينة من كل عضلة، وقدر نسبة أليافها البطيئة، ثم فسر الاختلاف.' }));
    const head = box.appendChild(K.h('div', { style: 'display:flex;justify-content:space-between;gap:8px;align-items:baseline;flex-wrap:wrap' })), nm = head.appendChild(K.h('b', {})), jb = head.appendChild(K.h('span', { class: 'lab22-src' }));
    cv = K.canvas(box, { height: H, alt: '', draw: draw });
    const est = K.slider(box, { label: 'تقديرك لنسبة الألياف البطيئة', min: 0, max: 100, step: 1, value: 50, format: v => v + '%' });
    const main = K.button(box, '', act, { primary: true });
    const say = K.feedback(box);

    /* الجدول = أشرطة قابلة للاختيار */
    const lid = 'b22-1-2-tbl'; box.appendChild(K.h('span', { class: 'lab22-label', id: lid, style: 'margin:0', text: 'بيانات الكتاب: نسبة الألياف البطيئة' }));
    const list = box.appendChild(K.h('div', { role: 'radiogroup', 'aria-labelledby': lid, style: 'display:flex;flex-direction:column;gap:6px' }));
    const rows = MUSCLES.map((q, i) => {
      const val = K.h('strong', { style: 'flex:none;font-size:1rem' }), slow = K.h('span', { style: 'display:block;height:100%;width:0;background:linear-gradient(#f8dcc6,#e2b495);transition:width .8s cubic-bezier(.2,.8,.2,1)' }), rest = K.h('span', { style: 'display:block;height:100%;flex:1;background:var(--ui-field)' }), tick = K.h('span', { style: 'position:absolute;top:-3px;bottom:-3px;width:3px;border-radius:2px;background:var(--ui-sky);display:none' });
      const b = list.appendChild(K.h('button', { type: 'button', role: 'radio', class: 'lab22-btn', style: 'width:100%;text-align:start;padding:7px 12px 10px;display:block', onclick: () => select(i) },
        K.h('span', { style: 'display:flex;justify-content:space-between;align-items:baseline;gap:8px' }, K.h('span', {}, q.name + ' ', K.h('span', { class: 'lab22-src', style: 'font-weight:600' }, '(' + q.place + ')')), val),
        K.h('span', { 'aria-hidden': 'true', style: 'position:relative;display:block;margin-top:4px' }, K.h('span', { style: 'display:flex;height:12px;border-radius:7px;overflow:hidden;box-shadow:inset 0 0 0 1px var(--ui-border)' }, slow, rest), tick)));
      b.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowLeft: 1, ArrowUp: -1, ArrowRight: -1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); const n = (i + d + 5) % 5; select(n); rows[n].b.focus(); });
      return { b: b, val: val, slow: slow, rest: rest, tick: tick };
    });
    const after = box.appendChild(K.h('div', { class: 'lab22-box' }));
    K.conclusion(box, 'إذا كانت نسبة الألياف البطيئة إلى السريعة مرتفعة جدا كان الشخص عداء جيدا في السباقات الطويلة، أما رافعو الأثقال فلديهم نسبة عالية من الألياف السريعة.', 24);
    box.appendChild(K.h('span', { class: 'lab22-sketch', text: 'رسم توضيحي: 100 ليف بنسب الكتاب' }));

    const run = () => { cv.play(true); cv.redraw(); };
    function sync() {
      const q = MUSCLES[cur], R = rec[cur], left = rec.filter(x => !x.done).length;
      nm.textContent = q.name + ' (' + q.place + ')'; jb.textContent = q.job;
      main.textContent = !stained ? 'أضف الصبغة' : !R.done ? 'تحقق من تقديرك' : left ? 'العضلة التالية' : 'فسر البيانات';
      est.input.disabled = !stained || R.done; est.input.style.opacity = est.input.disabled ? 0.45 : 1;
      cv.setAlt('مقطع عرضي في ' + q.name + (stained ? '، الألياف السريعة مصبوغة بالبني الداكن' + (R.done ? '، والبطيئة ' + q.slow + ' من كل 100' : '') : '، قبل الصبغ'));
      rows.forEach((w, i) => {
        const d = rec[i].done, m = MUSCLES[i]; w.b.setAttribute('aria-checked', String(i === cur)); w.b.tabIndex = i === cur ? 0 : -1; w.val.textContent = d ? m.slow + '%' : '؟'; w.b.setAttribute('aria-label', m.name + '، ' + (d ? m.slow + '% بطيئة' : 'لم تقدر بعد'));
        w.slow.style.width = d ? m.slow + '%' : '0'; w.rest.style.background = d ? 'linear-gradient(#8a512d,#5c3018)' : 'var(--ui-field)'; w.tick.style.display = d ? 'block' : 'none'; if (d) w.tick.style.insetInlineStart = 'calc(' + rec[i].est + '% - 1px)';
      });
    }
    function select(i) {
      if (i !== cur) { cur = i; ring = 0; est.set(rec[i].done ? rec[i].est : 50); }
      const R = rec[i], q = MUSCLES[i]; if (stained) say(R.done ? q.name + ': ' + q.slow + '% من أليافها بطيئة.' : 'كم ليفا فاتحا ترى بين 100 ليف؟ حرك المنزلق ثم تحقق.', '');
      sync(); run();
    }
    function act() {
      if (!stained) { stained = true; say('الصبغة تلون الألياف السريعة بالبني الداكن، فتبقى البطيئة فاتحة. قدر نسبة الفاتحة.', ''); sync(); return run(); }
      const R = rec[cur], q = MUSCLES[cur];
      if (R.done) { for (let k = 1; k <= 5; k++) if (!rec[(cur + k) % 5].done) return select((cur + k) % 5); after.scrollIntoView({ block: 'start', behavior: K.reduced() ? 'auto' : 'smooth' }); const b = after.querySelector('button'); return b && b.focus({ preventScroll: true }); }
      R.tries++; R.est = +est.input.value; const j = judge(R.est, q.slow);
      if (j.kind === 'far' && R.tries < 2) return say(j.dir === 'high' ? 'أعلى من الصحيح: في العينة ألياف داكنة أكثر مما قدرت. حاول مرة أخرى.' : 'أقل من الصحيح: في العينة ألياف فاتحة أكثر مما قدرت. حاول مرة أخرى.', 'bad');
      R.done = true; const dm = dominant(q.slow) === 'slow' ? 'أغلب أليافها بطيئة تقاوم الإعياء.' : 'أغلب أليافها سريعة، قوية للحركة القصيرة.';
      say((j.kind === 'hit' ? 'تقدير دقيق. ' : j.kind === 'near' ? 'تقدير قريب. ' : '') + 'قيمة الكتاب ' + q.slow + '%: ' + dm, j.kind === 'far' ? '' : 'ok');
      sync(); run(); if (rec.every(x => x.done)) finish();
    }
    function finish() {
      if (after.firstChild) return;
      after.appendChild(K.h('span', { class: 'lab22-label', style: 'margin:0', text: 'أي العضلات أغلب أليافها سريعة؟' }));
      const r = K.row(after), out = K.feedback(after); out('اضغط اسم العضلة لتصنفها.', ''); const got = {};
      MUSCLES.forEach(q => {
        const b = K.button(r, q.name, () => {
          const ok = dominant(q.slow) === 'fast'; b.setAttribute('aria-pressed', String(ok)); if (ok) got[q.id] = 1;
          const all = Object.keys(got).length === MUSCLES.filter(x => dominant(x.slow) === 'fast').length;
          out(ok ? 'صحيح: البطيئة ' + q.slow + '% فقط، فالأغلب سريعة.' + (all ? ' أكملت التصنيف.' : ' بقيت عضلة أخرى.') : 'لا: ' + q.slow + '% من أليافها بطيئة، أي أكثر من النصف.', ok ? 'ok' : 'bad');
        });
        b.setAttribute('aria-pressed', 'false');
      });
      let why = null; const c = K.choice(after, { label: 'لماذا ألياف الأخمصية البطيئة أكثر من ألياف عضلة محجر العين؟', options: HYPOTHESES.map(x => ({ value: x.id, label: x.label })), onChange: v => { const x = HYPOTHESES.find(o => o.id === v); why(x.why, x.ok ? 'ok' : 'bad'); } });
      c.buttons.forEach(b => { b.style.width = '100%'; b.style.textAlign = 'start'; b.style.fontWeight = '600'; b.style.padding = '8px 13px'; });
      why = K.feedback(after); why('اختر الفرضية التي تدعمها البيانات.', ''); touch(after);
    }
    say('كل الألياف متشابهة قبل الصبغ. أضف صبغة إنزيم بناء الطاقة ATPase لتميزها.', '');
    sync(); touch(box); cv.redraw();
  }

  window.BioLabs22.define('1-2', (el, K) => {
    const body = K.lab(el, { title: 'مختبر العضلة الهيكلية', goal: 'اكتشف كيف تنقبض العضلة، ولماذا تختلف العضلات في السرعة والتحمل.' });
    K.tabs(body, [
      { label: 'الخيوط المنزلقة', mount: b => sliding(b, K) },
      { label: 'الألياف: بطيئة وسريعة', mount: b => dataLab(b, K) }
    ]);
    touch(body);
  });
})();
