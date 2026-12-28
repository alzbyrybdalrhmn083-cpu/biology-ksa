/* =====================================================================
 * biology-ksa — js/sims/bio22/ch8.js — تجارب الفصل 8 «التكاثر الجنسي والوراثة»
 * 8-2: مربع بانيت لصفة واحدة (الشكلان 8-8 و8-9، ص 211–212) ولصفتين (الشكلان 8-10 و8-12، ص 212–214):
 *      بناء الأمشاج، ثم ملء المربع، ثم مقارنة المتوقع بأبناء عشوائيين (الاحتمالات، ص 215)
 * 8-3: العبور والمسافة بين جينين (ص 217–218)، ورسم خريطة كروموسوم من نسب العبور (تجربة 8-2، ص 218)
 *      نسب أزواج الجينات بيانات مثال للتدريب، لأن الكتاب يترك جدولها للمعلم.
 * المنطق دوال خالصة تصدر إلى Node (tests/bio22-labs/ch8.js)، والرسم أسفلها للمتصفح فقط.
 * ===================================================================== */
(function () {
  'use strict';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k;
  const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const seg = (p, a, b) => smooth((p - a) / (b - a));

  /* ---------- 1) الأمشاج ومربع بانيت ---------- */
  const GENES = { Y: { what: 'لون البذرة', dom: 'أصفر', rec: 'أخضر' }, R: { what: 'شكل البذرة', dom: 'مستدير', rec: 'مجعد' } };
  const pairs = g => g.match(/../g);
  /* أمشاج طراز جيني: جين واحد من كل زوج، بكل الاتحادات */
  const gametes = g => pairs(g).reduce((acc, p) => [].concat(...acc.map(a => [a + p[0], a + p[1]])), ['']);
  const kinds = g => gametes(g).filter((x, i, A) => A.indexOf(x) === i);
  /* اتحاد مشيجين: الجين السائد يكتب أولا (ص 212) */
  const child = (a, b) => a.split('').map((c, i) => [c, b[i]].sort().join('')).join('');
  /* السائد يظهر بوجود جين واحد على الأقل */
  const shows = geno => pairs(geno).map(p => p[0] === p[0].toUpperCase());
  const pheno = geno => pairs(geno).map((p, i) => { const g = GENES[p[0].toUpperCase()]; return shows(geno)[i] ? g.dom : g.rec; }).join(' ');
  const square = (f, m) => gametes(m).map(r => gametes(f).map(c => child(c, r)));   /* صفوف الأم وأعمدة الأب */
  const tally = (list, key) => list.reduce((o, x) => { const k = key ? key(x) : x; o[k] = (o[k] || 0) + 1; return o; }, {});
  const flat = sq => [].concat(...sq);
  const phenoKinds = n => n === 1 ? ['أصفر', 'أخضر'] : ['أصفر مستدير', 'أخضر مستدير', 'أصفر مجعد', 'أخضر مجعد'];
  /* حصة كل طراز شكلي في المربع (كسر من 1) بترتيب phenoKinds */
  function expected(f, m) { const c = flat(square(f, m)), t = tally(c, pheno); return phenoKinds(pairs(f).length).map(k => (t[k] || 0) / c.length); }

  function gametePick(parent, had, pick) {
    if (pick.length > 1) return { ok: false, text: 'هذا زوج كامل. ينقسم عدد الكروموسومات إلى النصف، فيحمل المشيج جينا واحدا من الزوج (ص 211).' };
    if (!parent.includes(pick)) return { ok: false, text: 'طراز هذا الأب ' + parent + '، ولا يوجد فيه الجين ' + pick + '. اختر مما يملكه.' };
    const left = parent.split(''); had.forEach(x => left.splice(left.indexOf(x), 1));
    if (!left.includes(pick)) return { ok: false, text: 'ذهب الجين ' + pick + ' إلى المشيج الأول. أي جين بقي من الزوج ' + parent + '؟' };
    return { ok: true, text: had.length ? 'انفصل الزوج ' + parent + '، وحمل كل مشيج جينا واحدا (ص 211).' : 'صحيح، حمل المشيج جينا واحدا من الزوج.' };
  }
  function cellPick(col, row, pick) {
    const right = child(col, row); if (pick === right) return { ok: true, text: col + ' مع ' + row + ' يعطي ' + right + ': ' + pheno(right) + '.' };
    const bad = pairs(pick).findIndex((p, i) => p !== pairs(right)[i]), L = col[bad].toUpperCase(), many = col.length > 1 ? 'في زوج ' + GENES[L].what + ': ' : '';
    return { ok: false, text: many + 'يأتي من رأس العمود ' + col[bad] + ' ومن أول الصف ' + row[bad] + '. اجمع هذين الجينين.' };
  }
  const CROSSES = [
    { id: 'P', f: 'YY', m: 'yy', label: 'YY × yy', name: 'الآباء', ratio: 'all', why: 'كل الأبناء Yy، والأصفر سائد فيمنع ظهور الأخضر (ص 210–211).' },
    { id: 'F1', f: 'Yy', m: 'Yy', label: 'Yy × Yy', name: 'تلقيح ذاتي', ratio: '3', why: 'ثلاثة مربعات فيها Y، ومربع واحد yy: الطرز الجينية 1:2:1 والشكلية 3:1 (ص 212).' },
    { id: 'T', f: 'Yy', m: 'yy', label: 'Yy × yy', name: 'هجين مع متنح', ratio: '1', why: 'نصف أمشاج الأب يحمل Y ونصفها y، والأم تعطي y دائما، فينقسم الأبناء مناصفة.' }
  ];
  const RATIOS = [{ value: 'all', label: 'كلها صفراء' }, { value: '3', label: '3 صفراء : 1 خضراء' }, { value: '1', label: '1 صفراء : 1 خضراء' }];
  function ratioOf(f, m) { const e = expected(f, m); return e[1] === 0 ? 'all' : String(e[0] / e[1]); }
  function ratioPick(c, pick) {
    if (pick === ratioOf(c.f, c.m)) return { ok: true, text: c.why };
    const t = tally(flat(square(c.f, c.m)), pheno); return { ok: false, text: 'عد المربعات: ' + (t['أخضر'] ? 'كم مربعا فيه yy، وكم مربعا فيه Y؟' : 'هل يوجد مربع واحد بلا الجين Y؟') };
  }

  /* صفتان */
  const DI = 'YyRr', PROBES = [{ c: 0, r: 0 }, { c: 2, r: 1 }, { c: 1, r: 3 }, { c: 3, r: 3 }];
  function buildPick(had, sel) {
    if (sel.length < 2) return { wait: true };
    const L = sel.map(c => c.toUpperCase());
    if (L[0] === L[1]) return { ok: false, text: sel[0] === sel[1] ? 'اخترت الجين نفسه مرتين.' : 'الجينان ' + sel.join(' و') + ' لصفة واحدة، والمشيج يأخذ واحدا منهما فقط. اختر جينا للون وجينا للشكل.' };
    const g = L[0] === 'Y' ? sel[0] + sel[1] : sel[1] + sel[0];
    if (had.includes(g)) return { ok: false, text: 'المشيج ' + g + ' موجود. غير أحد الجينين لتجد اتحادا جديدا.' };
    return { ok: true, gamete: g, text: 'المشيج ' + g + ': جين اللون وجين الشكل توزعا بحرية (ص 212).' };
  }
  /* خيارات خلية الصفتين: الصحيح وثلاثة طرز قريبة منه */
  function options(col, row) {
    const right = child(col, row), all = ['YYRR', 'YYRr', 'YYrr', 'YyRR', 'YyRr', 'Yyrr', 'yyRR', 'yyRr', 'yyrr'];
    const far = x => pairs(x).filter((p, i) => p !== pairs(right)[i]).length;
    return all.filter(x => x !== right).sort((a, b) => far(a) - far(b) || all.indexOf(a) - all.indexOf(b)).slice(0, 3).concat(right).sort((a, b) => all.indexOf(a) - all.indexOf(b));
  }
  const COUNTS = [9, 3, 3, 1];
  const COUNT_HINT = ['يكفي جين Y واحد وجين R واحد. ابحث عن كل مربع فيه الحرفان الكبيران معا.', 'ابحث عن yy مع حرف R واحد على الأقل.', 'ابحث عن rr مع حرف Y واحد على الأقل.', 'ابحث عن مربع بلا أي حرف كبير.'];
  const countPick = (i, n) => n === COUNTS[i] ? { ok: true, text: phenoKinds(2)[i] + ': ' + n + ' من 16.' } : { ok: false, text: COUNT_HINT[i] };

  /* ---------- الأبناء العشوائيون ---------- */
  function breed(f, m, n, rand) {
    const F = gametes(f), M = gametes(m), K = phenoKinds(pairs(f).length), out = [];
    for (let i = 0; i < n; i++) out.push(K.indexOf(pheno(child(F[Math.floor(rand() * F.length)], M[Math.floor(rand() * M.length)]))));
    return out;
  }
  /* أكبر فرق بين الحصة الفعلية والمتوقعة، بالنقاط المئوية */
  const gap = (counts, exp) => { const n = counts.reduce((a, b) => a + b, 0); return n ? 100 * Math.max(...counts.map((c, i) => Math.abs(c / n - exp[i]))) : 100; };
  const ENOUGH = 400;
  function readOut(counts, exp) {
    const n = counts.reduce((a, b) => a + b, 0), g = gap(counts, exp); if (!n) return '';
    if (exp.some(e => e === 1)) return 'لا يظهر إلا الأصفر مهما زاد العدد، لأن كل ابن Yy.';
    return n < 40 ? 'العدد ' + n + ' صغير، فالنتيجة تتذبذب بالمصادفة كرمي قطعة نقدية مرات قليلة. زد الأبناء.' : n < ENOUGH ? (g < 5 ? 'تقترب الأعمدة من الخط المتوقع.' : 'ما زال الفرق واضحا.') + ' واصل الزيادة.' : g < 5 ? 'مع ' + n + ' ابنا صارت النسبة قريبة من المتوقع، لكنها لا تساويه تماما (ص 215).' : 'مصادفة نادرة أبعدت النتيجة عن المتوقع. زد الأبناء وراقب.';
  }

  /* ---------- 2) العبور والمسافة ----------
   * نموذج مبسط: كروموسوم طوله 50 وحدة، ويحدث عبور واحد في موضع عشوائي عند كل انقسام،
   * بين كروماتيدين من أربعة. إن وقع العبور بين الجينين نتج مشيجان جديدان من أربعة،
   * فتصبح نسبة الأمشاج الجديدة = المسافة × 1% كما في تعريف وحدة الخريطة (ص 218). */
  const LEN = 50, GA = 5;
  const between = (x, d) => x > GA && x < GA + d;
  const meiosis = (d, x) => between(x, d) ? ['AB', 'Ab', 'aB', 'ab'] : ['AB', 'AB', 'ab', 'ab'];
  const isNew = g => g === 'Ab' || g === 'aB';
  function runMeioses(d, n, rand) { let hit = 0; for (let i = 0; i < n; i++) if (between(rand() * LEN, d)) hit++; return { cells: n, gametes: 4 * n, fresh: 2 * hit }; }
  const percent = r => r.gametes ? 100 * r.fresh / r.gametes : 0;
  const HIDDEN = 18, NEED = 200;
  const GOALS = [
    { short: 'مرتبطان', ask: 'اجعل A وB ينتقلان معا دائما تقريبا: 5% أو أقل، بعد 100 انقسام على الأقل.', test: (d, r) => r.cells >= 100 && percent(r) <= 5, done: 'المتقاربان نادرا ما يقع العبور بينهما، فينتقلان معا كقطعة واحدة (ص 216).' },
    { short: 'متباعدان', ask: 'اجعل الأمشاج الجديدة أكثر من 25%، بعد 100 انقسام على الأقل.', test: (d, r) => r.cells >= 100 && percent(r) > 25, done: 'كلما تباعد الجينان زاد احتمال أن يقع العبور بينهما (ص 217).' },
    { short: 'قدر المسافة' , ask: 'موضع B مخفي. شغل الانقسامات، ثم ضع المؤشر على المسافة التي تدل عليها النسبة.', done: 'كل 1% من العبور يقابل وحدة خريطة واحدة، فمن النسبة عرفت المسافة (ص 218).' }
  ];
  /* أول مهمة غير منجزة تحققها النتيجة، والمهمتان الأوليان بأي ترتيب */
  const achieved = (done, d, r) => [0, 1].find(i => !done[i] && GOALS[i].test(d, r));
  function nudge(goal, d, r) {
    const p = percent(r).toFixed(1) + '%';
    if (goal === 0) return percent(r) > 5 ? 'الأمشاج الجديدة ' + p + '. لتقل النسبة، قرب B من A.' : ''; if (goal === 1) return percent(r) <= 25 ? 'الأمشاج الجديدة ' + p + '. لتزيد النسبة، أبعد B عن A.' : ''; return '';
  }
  function estimate(guess, r) {
    if (r.cells < NEED) return { ok: false, text: 'البيانات قليلة: ' + r.cells + ' انقسام. اجمع ' + NEED + ' على الأقل لتثق بالنسبة.' };
    const p = percent(r); if (Math.abs(guess - p) <= 2 || Math.abs(guess - HIDDEN) <= 1) return { ok: true, text: GOALS[2].done };
    return { ok: false, text: 'النسبة ' + p.toFixed(1) + '%، ومؤشرك عند ' + guess + '. ' + (guess < p ? 'العبور أكثر مما تقترحه هذه المسافة.' : 'العبور أقل مما تقترحه هذه المسافة.') };
  }

  /* ---------- 3) رسم الخريطة ----------
   * pos: الحل بوحدات الخريطة نسبة إلى A. النسب مشتقة منه فلا تتعارض. ask: زوج يستنتج من الخريطة */
  const SPAN = 17;
  const LEVELS = [
    { name: 'ثلاثة جينات', pos: { A: 0, B: 9, C: 4 } },
    { name: 'أربعة جينات', pos: { A: 0, B: 6, C: -5, D: 11 } },
    { name: 'زوج مجهول', pos: { A: 0, B: -3, C: 10, D: 4 }, ask: 'B-D', opts: [1, 7, 10] }
  ];
  const dist = (p, k) => { const q = k.split('-'); return Math.abs(p[q[0]] - p[q[1]]); };
  function pairsOf(l) { const g = Object.keys(l.pos), o = []; g.forEach((a, i) => g.slice(i + 1).forEach(b => o.push(a + '-' + b))); return o.map(k => ({ key: k, rate: k === l.ask ? null : dist(l.pos, k) })); }
  const order = p => { const s = Object.keys(p).sort((a, b) => p[a] - p[b]); return (s[0] > s[s.length - 1] ? s.reverse() : s).join('\u00a0'); };   /* مسافة لا تنكسر، والاتجاهان خريطة واحدة */
  function checkMap(l, put) {
    const out = Object.keys(l.pos).find(g => put[g] === null || put[g] === undefined); if (out) return { ok: false, text: 'ضع الجين ' + out + ' على الكروموسوم أولا.' };
    const all = pairsOf(l).filter(p => p.rate !== null), wrong = all.find(p => dist(put, p.key) !== p.rate);
    if (!wrong) return { ok: true, text: 'طابقت خريطتك كل النسب. ترتيب الجينات: ' + order(put) + '.' };
    const [a, b] = wrong.key.split('-'), have = dist(put, wrong.key), fine = g => { const p = all.find(q => q.key === 'A-' + g); return !p || dist(put, p.key) === p.rate; };
    if (a !== 'A' && fine(a) && fine(b)) return { ok: false, pair: wrong.key, side: true, text: 'بعد ' + a + ' وبعد ' + b + ' عن A صحيحان، لكن العبور بين ' + a + ' و' + b + ' يساوي ' + wrong.rate + '%. لكل جين موضعان ممكنان: عن يمين A أو عن يساره.' };
    return { ok: false, pair: wrong.key, text: 'العبور بين ' + a + ' و' + b + ' يساوي ' + wrong.rate + '%، والمسافة في خريطتك ' + have + '. ' + (have > wrong.rate ? 'قرب' : 'باعد') + ' بينهما.' };
  }
  function askPick(l, v) { const r = dist(l.pos, l.ask), n = l.ask.replace('-', ' و'); return v === r ? { ok: true, text: 'صحيح: ' + n + ' بينهما ' + r + ' وحدات، فنتوقع عبورا بنسبة ' + r + '%. الخريطة تنبأت بما لم يقس.' } : { ok: false, text: 'عد العلامات بين ' + n + ' على خريطتك. كل علامة تمثل 1%.' }; }

  const LOGIC = { GENES, pairs, gametes, kinds, child, pheno, square, flat, tally, phenoKinds, expected, gametePick, cellPick, CROSSES, RATIOS, ratioOf, ratioPick, DI, PROBES, buildPick, options, COUNTS, countPick, breed, gap, ENOUGH, readOut, LEN, GA, between, meiosis, isNew, runMeioses, percent, HIDDEN, NEED, GOALS, achieved, nudge, estimate, SPAN, LEVELS, dist, pairsOf, order, checkMap, askPick };
  if (typeof module !== 'undefined' && module.exports) module.exports = LOGIC;
  if (typeof window === 'undefined' || !window.BioLabs22) return;

  /* ===================== أدوات الرسم ===================== */
  const TAU = Math.PI * 2, { sin, cos } = Math;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const tone = (h, k, a) => 'rgba(' + rgb(h).map(v => Math.round(clamp(k > 0 ? mix(v, 255, k) : v * (1 + k), 0, 255))).join(',') + ',' + (a === undefined ? 1 : a) + ')';
  const COL = { Y: '#eeb01f', y: '#4e9f3c', R: '#7d63ea', r: '#e0609a', A: '#2aa7c9', a: '#e9785a', male: '#d98f3a', female: '#3f9fb8', cell: '#5a8fd0', new: '#a45cf0' };
  const SEED = [['#f0bd2e', 0], ['#5fae45', 0], ['#e6ae28', 1], ['#559b3c', 1]];
  const wide = b => { b.style.flex = '1 1 0'; return b; };
  /* تدرج نحو الهدف: فوري مع تقليل الحركة */
  const ease = (K, v, to, dt, rate) => K.reduced() ? to : dt ? Math.abs(to - v) < 0.002 ? to : v + (to - v) * (1 - Math.exp(-dt * (rate || 5))) : v;

  /* بذرة بازلاء: مستديرة ملساء أو مجعدة */
  function seedRaw(g, x, y, r, col, wrinkled) {
    const ring = q => { g.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, k = wrinkled ? 1 + 0.055 * sin(a * 5 + 0.6) + 0.045 * sin(a * 8 + 2) : 1; g[i ? 'lineTo' : 'moveTo'](x + cos(a) * r * k * q, y + sin(a) * r * k * q); } g.closePath(); };
    g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = r * 0.35; g.shadowOffsetY = r * 0.16; ring(1);
    const q = g.createRadialGradient(x - r * 0.34, y - r * 0.42, r * 0.06, x, y, r * 1.12); q.addColorStop(0, tone(col, 0.62)); q.addColorStop(0.42, col); q.addColorStop(0.82, tone(col, -0.3)); q.addColorStop(1, tone(col, -0.5)); g.fillStyle = q; g.fill(); g.restore();
    if (wrinkled) { g.save(); ring(0.97); g.clip(); g.lineCap = 'round'; [[-0.75, -0.25, -0.1, -0.62, 0.45, -0.3], [-0.6, 0.3, -0.05, 0.02, 0.35, 0.28], [0.1, 0.75, 0.3, 0.3, 0.85, 0.2], [-0.25, -0.9, 0.05, -0.45, -0.3, -0.02], [0.4, -0.7, 0.42, -0.2, 0.8, -0.15], [-0.7, 0.62, -0.3, 0.45, -0.1, 0.8]].forEach(c => { [[0, -0.55, 0.55, 0.11], [0.07, 0.6, 0.5, 0.055]].forEach(s => { g.strokeStyle = tone(col, s[1], s[2]); g.lineWidth = r * s[3]; g.beginPath(); g.moveTo(x + c[0] * r, y + (c[1] + s[0]) * r); g.quadraticCurveTo(x + c[2] * r, y + (c[3] + s[0]) * r, x + c[4] * r, y + (c[5] + s[0]) * r); g.stroke(); }); }); g.restore(); }
    else { g.fillStyle = tone(col, -0.45, 0.55); g.beginPath(); g.ellipse(x + r * 0.42, y + r * 0.5, r * 0.16, r * 0.07, -0.8, 0, TAU); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(x - r * 0.34, y - r * 0.46, r * 0.2, r * 0.1, -0.6, 0, TAU); g.fill();
  }
  /* نسخ مرسومة مسبقا حتى تبقى مئات البذور خفيفة */
  function sprites() {
    const pool = {}; return (g, kind, x, y, r) => {
      const key = kind + ':' + Math.round(r * 2), S = Math.ceil(r * 3); let c = pool[key];
      if (!c) { c = pool[key] = document.createElement('canvas'); c.width = c.height = S * 2; const q = c.getContext('2d'); q.scale(2, 2); seedRaw(q, S / 2, S / 2, r, SEED[kind][0], SEED[kind][1]); }
      g.drawImage(c, x - S / 2, y - S / 2, S, S);
    };
  }
  const seedOf = geno => { const s = pairs(geno); return (s[0][0] === 'Y' ? 0 : 1) + (s[1] && s[1][0] === 'r' ? 2 : 0); };

  /* كروموسوم: أسطوانة مظللة بخصر عند السنترومير، وشريط مضيء عند موقع الجين */
  function chromo(g, x, y, len, wd, col, o) {
    o = o || {}; const cz = o.cen === undefined ? -0.12 : o.cen, L = len / 2, W = wd / 2, cy = cz * len; g.save(); g.translate(x, y); g.rotate(o.rot || 0); if (o.a !== undefined) g.globalAlpha *= clamp(o.a, 0, 1);
    const path = () => { g.beginPath(); g.moveTo(-W, -L + W); g.arc(0, -L + W, W, Math.PI, 0); g.lineTo(W, cy - W * 1.3); g.quadraticCurveTo(W * 0.35, cy, W, cy + W * 1.3); g.lineTo(W, L - W); g.arc(0, L - W, W, 0, Math.PI); g.lineTo(-W, cy + W * 1.3); g.quadraticCurveTo(-W * 0.35, cy, -W, cy - W * 1.3); g.closePath(); };
    if (o.glow) { g.shadowColor = tone(col, 0.3, o.glow); g.shadowBlur = wd * 1.3; } else { g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = wd * 0.5; g.shadowOffsetY = wd * 0.15; }
    path(); const q = g.createLinearGradient(-W, 0, W, 0); q.addColorStop(0, tone(col, -0.45)); q.addColorStop(0.32, tone(col, 0.38)); q.addColorStop(0.62, col); q.addColorStop(1, tone(col, -0.5)); g.fillStyle = q; g.fill(); g.shadowColor = 'transparent';
    g.save(); path(); g.clip(); for (let i = 0; i < 5; i++) { g.fillStyle = tone(col, -0.6, 0.28); g.fillRect(-W, -L + len * (0.1 + 0.19 * i), wd, len * (0.04 + 0.03 * (i % 2))); }
    if (o.at !== undefined) { const b = o.at * len, h = Math.max(4, wd * 0.5), z = g.createLinearGradient(-W, 0, W, 0); z.addColorStop(0, tone(col, 0.3)); z.addColorStop(0.35, '#ffffff'); z.addColorStop(1, tone(col, 0.35)); g.fillStyle = z; g.fillRect(-W, b - h / 2, wd, h); }
    g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(-W * 0.6, -L + W, W * 0.32, len - wd); g.restore(); g.restore();
  }
  const letter = (g, K, C, s, x, y, col, size) => { g.save(); g.lineJoin = 'round'; g.font = '800 ' + size + 'px ' + K.FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeStyle = C.theme === 'dark' ? 'rgba(4,18,26,.85)' : 'rgba(255,255,255,.95)'; g.lineWidth = size * 0.28; g.strokeText(s, x, y); g.fillStyle = C.theme === 'dark' ? tone(col, 0.5) : tone(col, -0.45); g.fillText(s, x, y); g.restore(); };
  /* خلية أو مشيج: كرة شفافة بغشاء مزدوج */
  function bubble(g, x, y, r, col, C, o) {
    o = o || {}; g.save(); if (o.a !== undefined) g.globalAlpha *= clamp(o.a, 0, 1); const rx = r * (o.sx || 1), dk = C.theme === 'dark'; g.beginPath(); g.ellipse(x, y, rx, r, 0, 0, TAU);
    if (o.empty) { g.setLineDash([5, 5]); g.strokeStyle = o.hot ? C.amber : C.line; g.lineWidth = o.hot ? 2.2 : 1.5; g.stroke(); g.fillStyle = C.faint; g.fill(); g.restore(); return; }
    if (o.glow) { g.shadowColor = tone(col, 0.2, 0.9 * o.glow); g.shadowBlur = 16; } const q = g.createRadialGradient(x - rx * 0.35, y - r * 0.4, r * 0.1, x, y, Math.max(rx, r)); q.addColorStop(0, tone(col, 0.75, dk ? 0.42 : 0.5)); q.addColorStop(0.6, tone(col, 0.2, dk ? 0.26 : 0.24)); q.addColorStop(1, tone(col, dk ? -0.15 : -0.05, dk ? 0.62 : 0.5)); g.fillStyle = q; g.fill(); g.shadowColor = 'transparent';
    g.strokeStyle = tone(col, dk ? 0.35 : -0.1, 0.9); g.lineWidth = 1.8; g.stroke(); g.beginPath(); g.ellipse(x, y, rx - 3.2, r - 3.2, 0, 0, TAU); g.strokeStyle = tone(col, dk ? 0.5 : 0.1, 0.35); g.lineWidth = 1; g.stroke();
    if (o.pollen) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; g.fillStyle = tone(col, dk ? 0.3 : -0.1, 0.9); g.beginPath(); g.arc(x + cos(a) * (rx + 1.4), y + sin(a) * (r + 1.4), 1.7, 0, TAU); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(x - rx * 0.42, y - r * 0.58, rx * 0.22, r * 0.09, -0.5, 0, TAU); g.fill(); g.restore();
  }
  function round(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  /* مربع بانيت: بلاطة زجاجية غائرة */
  function tile(g, x, y, w, h, C, o) {
    const dk = C.theme === 'dark'; g.save(); round(g, x, y, w, h, 12); const q = g.createLinearGradient(x, y, x, y + h); q.addColorStop(0, dk ? 'rgba(2,12,18,.6)' : 'rgba(255,255,255,.95)'); q.addColorStop(1, dk ? 'rgba(80,140,160,.17)' : 'rgba(205,226,228,.75)'); g.fillStyle = q; g.fill();
    if (o.wash) { const z = g.createRadialGradient(x + w / 2, y + h * 0.4, 4, x + w / 2, y + h * 0.45, w * 0.75); z.addColorStop(0, tone(o.wash, 0.1, 0.42 * o.k)); z.addColorStop(1, tone(o.wash, 0, 0.05 * o.k)); g.fillStyle = z; g.fill(); }
    g.lineWidth = o.hot ? 2.4 : 1.1; g.strokeStyle = o.hot ? C.amber : o.lit ? tone(o.wash, 0.15) : C.line; if (o.lit) g.lineWidth = 2.4; if (o.hot) g.setLineDash([7, 5]); if (o.hot) g.lineDashOffset = -(o.t || 0) * 9; g.stroke(); g.restore();
  }
  const motes = (g, w, h, t, C, col) => { for (let i = 0; i < 8; i++) { const x = ((i * 0.618 + 0.1) % 1) * w, y = ((i * 0.377 + 0.12) % 1) * h, r = 34 + (i % 3) * 18, q = g.createRadialGradient(x, y, 2, x, y, r); q.addColorStop(0, tone(col, 0.1, C.theme === 'dark' ? 0.16 : 0.14)); q.addColorStop(1, tone(col, 0, 0)); g.fillStyle = q; g.beginPath(); g.arc(x + 4 * sin(t * 0.2 + i), y, r, 0, TAU); g.fill(); } };
  const chip = (g, K, C, s, x, y, col, o) => { o = o || {}; const sz = o.size || 11.5; g.save(); g.font = '700 ' + sz + 'px ' + K.FONT; const tw = Math.min(g.measureText(s).width, o.max || 220) + 14, cx = clamp(x, tw / 2 + 3, (o.w || 1e4) - tw / 2 - 3); g.globalAlpha *= o.a === undefined ? 1 : clamp(o.a, 0, 1); g.fillStyle = C.theme === 'dark' ? 'rgba(4,20,28,.82)' : 'rgba(255,255,255,.92)'; g.strokeStyle = tone(col, 0, 0.9); g.lineWidth = 1.2; round(g, cx - tw / 2, y - sz * 0.88, tw, sz * 1.76, 8); g.fill(); g.stroke(); K.text(g, s, cx, y + 0.5, { size: sz, color: C.ink, max: tw - 12 }); g.restore(); };
  /* مشيج بداخله كروموسوماته وحروفها */
  function gameteAt(g, K, C, x, y, r, s, male, o) {
    o = o || {}; bubble(g, x, y, r, male ? COL.male : COL.female, C, { pollen: male, a: o.a, glow: o.glow }); g.save(); if (o.a !== undefined) g.globalAlpha *= clamp(o.a, 0, 1);
    s.split('').forEach((c, i) => { const n = s.length, dx = n === 1 ? 0 : (i - 0.5) * r * 0.95; if (r > 18) chromo(g, x + dx - (n === 1 ? r * 0.36 : r * 0.24), y, r * (i ? 0.85 : 1.15), r * 0.24, COL[c], { at: 0.2 }); letter(g, K, C, c, x + dx + (r > 18 ? (n === 1 ? r * 0.28 : r * 0.16) : 0), y + 1, COL[c], r > 18 ? r * (n === 1 ? 0.78 : 0.6) : r * 0.86); }); g.restore();
  }

  /* شريط خطوات ومهمات */
  function quests(K, box, labels) {
    const r = K.row(box); r.setAttribute('role', 'list'); r.setAttribute('aria-label', 'الخطوات');
    const cs = labels.map(() => r.appendChild(K.h('span', { role: 'listitem', class: 'lab22-sketch', style: 'flex:1 1 auto;text-align:center;font-size:.78rem;padding:4px 7px;border-radius:10px' })));
    const show = (done, now) => cs.forEach((c, i) => { const d = done[i]; c.textContent = (d ? '✓ ' : i + 1 + ' ') + labels[i]; c.style.color = d ? 'var(--ui-ok)' : i === now ? 'var(--ui-text)' : ''; c.style.borderColor = d || i === now ? 'var(--ui-ok)' : ''; c.style.borderStyle = d || i === now ? 'solid' : ''; }); show([]); return show;
  }
  const grid = (K, box, label, n) => box.appendChild(K.h('div', { role: 'group', 'aria-label': label, style: 'display:grid;grid-template-columns:repeat(' + n + ',minmax(0,1fr));gap:6px' }));
  /* منطقة أزرار تتبدل مع الخطوة، والتركيز يبقى داخلها */
  function panel(K, box) { const p = box.appendChild(K.h('div', { class: 'lab22-box', style: 'gap:8px' })); return fn => { const had = p.contains(document.activeElement); p.textContent = ''; fn(p); if (had) { const b = p.querySelector('button:not(:disabled),input'); if (b) b.focus({ preventScroll: true }); } }; }
  const ltr = b => { b.style.direction = 'ltr'; b.style.fontSize = '1rem'; return b; };
  const prompt = (K, box) => box.appendChild(K.h('span', { class: 'lab22-label', style: 'margin:0;font-size:.92rem', 'aria-live': 'polite' }));

  /* ===================== أوعية الأبناء (مشتركة) ===================== */
  function litter(K, f, m) {
    const exp = expected(f, m), names = phenoKinds(pairs(f).length), n = exp.length, top = n === 2 ? 1 : 0.75, counts = exp.map(() => 0), fill = exp.map(() => 0), fall = [], stamp = sprites();
    const total = () => counts.reduce((a, b) => a + b, 0);
    return {
      counts: counts, exp: exp, total: total, text: () => names.map((k, i) => k + ' ' + counts[i]).join('، '),
      reset() { counts.fill(0); fall.length = 0; },
      add(q) { const out = breed(f, m, q, Math.random); out.forEach(i => counts[i]++); if (!K.reduced()) for (let i = 0; i < Math.min(26, q); i++) fall.push({ k: out[i], y: -14 - i * 13, v: 120, s: (i * 0.618) % 1 }); if (fall.length > 90) fall.splice(0, fall.length - 90); },
      draw(g, w, h, t, dt, C) {
        const N = total(), y0 = 40, y1 = h - 62, H = y1 - y0, slot = (w - 12) / n, jw = Math.min(slot - 12, 118), r = n === 2 ? 10 : clamp(jw / 8.6, 6.5, 10), cols = Math.floor((jw - 8) / (r * 1.86)), dk = C.theme === 'dark';
        for (let i = 0; i < n; i++) {
          const cx = w - 6 - slot * (i + 0.5), x = cx - jw / 2, col = SEED[i][0]; fill[i] = ease(K, fill[i], N ? counts[i] / N : 0, dt, 3.4); const lvl = y1 - H * fill[i] / top;
          /* الزجاج */
          round(g, x, y0 - 8, jw, H + 14, 18); const q = g.createLinearGradient(x, 0, x + jw, 0); q.addColorStop(0, dk ? 'rgba(190,235,240,.26)' : 'rgba(60,120,130,.2)'); q.addColorStop(0.16, dk ? 'rgba(190,235,240,.06)' : 'rgba(255,255,255,.75)'); q.addColorStop(0.8, dk ? 'rgba(190,235,240,.05)' : 'rgba(255,255,255,.5)'); q.addColorStop(1, dk ? 'rgba(190,235,240,.22)' : 'rgba(60,120,130,.24)'); g.fillStyle = q; g.fill();
          g.save(); round(g, x + 2, y0 - 8, jw - 4, H + 12, 16); g.clip(); const z = g.createLinearGradient(0, lvl, 0, y1); z.addColorStop(0, tone(col, 0, 0.12)); z.addColorStop(1, tone(col, -0.3, 0.4)); g.fillStyle = z; g.fillRect(x, lvl, jw, y1 - lvl + 6);
          for (let row = 0, y = y1 - r + 2; fill[i] > 0.004 && y + r * 0.55 > lvl; row++, y -= r * 1.62) for (let c = 0; c < cols; c++) stamp(g, i, x + 4 + r + (c + (row % 2 ? 0.42 : 0)) * ((jw - 8 - 2.4 * r) / Math.max(1, cols - 1)), y + 1.4 * sin(c * 2.3 + row * 1.7), r);
          for (let j = fall.length - 1; j >= 0; j--) { const p = fall[j]; if (p.k !== i) continue; p.v += 520 * dt; p.y += p.v * dt; if (y0 + p.y > lvl - r) { fall.splice(j, 1); continue; } stamp(g, i, x + r + 6 + p.s * (jw - 2 * r - 12), y0 + p.y, r); } g.restore();
          round(g, x, y0 - 8, jw, H + 14, 18); g.strokeStyle = dk ? 'rgba(200,240,244,.45)' : 'rgba(30,90,100,.4)'; g.lineWidth = 1.5; g.stroke(); g.fillStyle = dk ? 'rgba(255,255,255,.2)' : 'rgba(255,255,255,.75)'; round(g, x + 6, y0 + 6, 4, H - 22, 2); g.fill();
          /* الخط المتوقع */
          const ey = y1 - H * exp[i] / top; g.save(); g.setLineDash([6, 4]); g.strokeStyle = dk ? '#04121a' : '#ffffff'; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 5, ey); g.lineTo(x + jw + 5, ey); g.stroke(); g.strokeStyle = C.red; g.lineWidth = 2.6; g.stroke(); g.restore();
          K.text(g, names[i], cx, y1 + 20, { size: 12, color: C.ink, max: slot - 4 }); K.text(g, String(counts[i]), cx, y1 + 37, { size: 15, weight: 800, color: C.ink }); K.text(g, N ? (100 * counts[i] / N).toFixed(1) + '%' : '—', cx, y1 + 53, { size: 11.5, color: C.muted });
          const fr = n === 2 ? { 1: '4/4', 0.75: '3/4', 0.5: '2/4', 0.25: '1/4', 0: '0/4' }[exp[i]] : exp[i] * 16 + '/16'; chip(g, K, C, fr, cx, ey - 14 < y0 ? ey + 15 : ey - 14, C.red, { size: 11, w: w });
        }
        K.text(g, 'الخط المتقطع: المتوقع من المربع', w / 2, 14, { size: 11.5, color: C.red, max: w - 16 });
      }
    };
  }
  /* أزرار المحاكاة وقراءة النتيجة */
  function breedControls(K, p, L, say, after) {
    const r = K.row(p), go = n => { L.add(n); say(readOut(L.counts, L.exp), L.total() >= ENOUGH && gap(L.counts, L.exp) < 5 ? 'ok' : ''); after(); };
    [['ابن واحد', 1], ['10 أبناء', 10], ['100 ابن', 100]].forEach(b => wide(K.button(r, '+ ' + b[0], () => go(b[1]), { primary: b[1] === 100 })));
  }

  /* ===================== 8-2 التبويب 1: صفة واحدة ===================== */
  function monoTab(box, K) {
    let ready = false;   /* اللوحة ترسم مرة عند إنشائها، قبل اكتمال التبويب */
    let ci = 0, X, step, fg, mg, cells, sel, L, last = '', born = 0; const done = [0, 0, 0], pf = [0, 0], pm = [0, 0], pc = [0, 0, 0, 0], bump = { v: 0 }; let view = 0, cv = null;
    box.appendChild(K.h('p', { class: 'lab22-goal', text: 'لون بذور البازلاء: Y أصفر سائد، وy أخضر متنح. أكمل التلقيحات الثلاثة.' }));
    const show = quests(K, box, CROSSES.map(c => c.name));
    const pickX = K.choice(box, { label: 'التلقيح (الأب × الأم)', options: CROSSES.map((c, i) => ({ value: i, label: c.label })), value: 0, onChange: v => { ci = v; start(); } }); pickX.buttons.forEach(b => { wide(b); ltr(b); });
    cv = K.canvas(box, { height: 384, alt: '', draw: draw }); const ask = prompt(K, box), fillP = panel(K, box), say = K.feedback(box);
    K.on(cv.el, 'click', e => { if (step !== 1) return; const q = geo(cv.el.clientWidth, 384), b = cv.el.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; const c = Math.floor((x - q.x) / q.cw), r = Math.floor((y - q.y) / q.ch); if (c < 0 || c > 1 || r < 0 || r > 1) return; const i = r * 2 + c; if (!cells[i]) { sel = i; ui(); cv.redraw(); } });
    /* الأعمدة من اليسار، ورؤوس الصفوف إلى اليمين */
    function geo(w, h) { const rx = Math.max(104, w * 0.31), x = 8, y = 136, W = w - rx - x; return { x: x, y: y, cw: W / 2, ch: (h - y - 10) / 2, hx: w - rx + 30, mx: w - 30, fx: x + W / 2 }; }
    function start() { X = CROSSES[ci]; step = 0; fg = []; mg = []; cells = [null, null, null, null]; sel = 0; view = 0; L = litter(K, X.f, X.m); [pf, pm, pc].forEach(a => a.fill(0)); say('الجينان على كروموسومين متماثلين. في الانقسام المنصف ينفصل أحدهما عن الآخر.', ''); ui(); cv && cv.redraw(); }
    const snap = () => { if (K.reduced()) { fg.forEach((_, i) => { pf[i] = 1; }); mg.forEach((_, i) => { pm[i] = 1; }); cells.forEach((c, i) => { if (c) pc[i] = 1; }); } };
    function ui() {
      show(done, ci); fillP(p => {
        if (step === 0) {
          const dad = fg.length < 2, par = dad ? X.f : X.m, had = dad ? fg : mg; ask.textContent = 'الخطوة 1 من 3: ماذا يحمل المشيج ' + (had.length ? 'الثاني' : 'الأول') + ' من ' + (dad ? 'الأب ' : 'الأم ') + par + '؟';
          const r = K.row(p); ['Y', 'y', 'Yy'].forEach(v => ltr(wide(K.button(r, v, () => { const a = gametePick(par, had, v); if (a.ok) { had.push(v); if (mg.length === 2) step = 1; } snap(); say(a.text, a.ok ? 'ok' : 'bad'); ui(); cv.redraw(); }))));
        } else if (step === 1) {
          ask.textContent = 'الخطوة 2 من 3: ما الطراز الجيني في المربع المحدد؟'; const r = K.row(p);
          ['YY', 'Yy', 'yy'].forEach(v => ltr(wide(K.button(r, v, () => { const a = cellPick(fg[sel % 2], mg[sel >> 1], v); if (a.ok) { cells[sel] = v; const n = cells.indexOf(null); if (n < 0) step = 2; else sel = n; } snap(); say(a.text, a.ok ? 'ok' : 'bad'); ui(); cv.redraw(); }))));
        } else if (step === 2) {
          ask.textContent = 'الخطوة 3 من 3: ما النسبة التي يتوقعها المربع؟'; const r = K.row(p);
          RATIOS.forEach(o => wide(K.button(r, o.label, () => { const a = ratioPick(X, o.value); say(a.text, a.ok ? 'ok' : 'bad'); if (a.ok) { step = 3; done[ci] = 1; ui(); cv.redraw(); } })));
        } else {
          ask.textContent = view ? 'أبناء عشوائيون: هل يطابقون المتوقع؟' : 'اكتمل المربع. اختبر توقعك بأبناء عشوائيين.';
          breedControls(K, p, L, say, () => { if (!view) { view = 1; ui(); } alt(); cv.redraw(); }); const r = K.row(p);
          if (view) wide(K.button(r, 'اعرض المربع', () => { view = 0; ui(); cv.redraw(); })); const nx = done.indexOf(0);
          if (nx >= 0) wide(K.button(r, 'التالي: ' + CROSSES[nx].name, () => { ci = nx; pickX.set(nx); start(); }));
          if (view && X.id === 'F1') p.appendChild(K.h('p', { class: 'lab22-goal', text: 'عد مندل في هذا التلقيح 6022 بذرة صفراء و2001 خضراء، أي 3:1 تقريبا (ص 209).' }));
        }
      }); alt();
    }
    function alt() { const s = view ? 'أوعية الأبناء. ' + L.text() : 'مربع بانيت للتلقيح ' + X.label + '. أمشاج الأب: ' + (fg.join(' و') || 'لم تحدد') + '. أمشاج الأم: ' + (mg.join(' و') || 'لم تحدد') + '. المربعات: ' + cells.map((c, i) => (i === sel && step === 1 ? 'المحدد ' : '') + (c || 'فارغ')).join('، '); if (s !== last && cv) { last = s; cv.setAlt(s); } }
    function parent(g, C, geno, x, y, male, got, prog, t) {
      bubble(g, x, y, male ? 31 : 28, COL.cell, C, { sx: male ? 1.3 : 0.96 }); geno.split('').forEach((c, i) => { const used = got.length > (geno[0] === geno[1] ? i : 9) || (geno[0] !== geno[1] && got.includes(c)); chromo(g, x + (i ? 9 : -9), y + 1.2 * sin(t * 1.3 + i * 2), 36, 9, COL[c], { at: 0.22, a: used ? 0.32 : 1 }); letter(g, K, C, c, x + (i ? 1 : -1) * (male ? 21 : 19), y + 9, COL[c], 13); });
    }
    const stamp = sprites();
    function draw(g, w, h, t, dt, C) {
      if (!ready) return;
      motes(g, w, h, t, C, COL.cell); bump.v = ease(K, bump.v, view, dt, 6); const fade = bump.v;
      if (fade > 0.02) { g.save(); g.globalAlpha *= fade; L.draw(g, w, h, t, dt, C); g.restore(); } if (fade > 0.98) return; g.save(); g.globalAlpha *= 1 - fade;
      const q = geo(w, h), T = (s, x, y, o) => K.text(g, s, x, y, Object.assign({ size: 12, color: C.ink }, o || {}));
      parent(g, C, X.f, q.fx, 40, true, fg, pf, t); parent(g, C, X.m, q.mx, q.y + q.ch, false, mg, pm, t);
      T('الأب ' + X.f, q.fx - 46, 32, { align: 'right', weight: 800, max: q.fx - 52 }); stamp(g, seedOf(X.f), q.fx - 58, 53, 10); T('الأم ' + X.m, w - 28, q.y + q.ch + 41, { weight: 800, max: 50 }); stamp(g, seedOf(X.m), w - 26, q.y + q.ch + 61, 10);
      chip(g, K, C, 'أمشاج ذكرية', w - 50, 104, COL.male, { w: w, size: 11 }); chip(g, K, C, 'أمشاج أنثوية', w - 50, h - 14, COL.female, { w: w, size: 11 });
      /* الأمشاج: تخرج من خلية الأب إلى رؤوس الأعمدة، ومن خلية الأم إلى أوائل الصفوف */
      for (let i = 0; i < 2; i++) {
        const fx = q.x + q.cw * (i + 0.5), fy = 106, my = q.y + q.ch * (i + 0.5), hot = step === 0;
        pf[i] = ease(K, pf[i], fg[i] ? 1 : 0, dt, 3.6); pm[i] = ease(K, pm[i], mg[i] ? 1 : 0, dt, 3.6);
        bubble(g, fx, fy, 22, C.muted, C, { empty: 1, hot: hot && fg.length === i, a: 1 - pf[i] }); if (!fg[i]) T('؟', fx, fy, { size: 16, color: C.muted }); else gameteAt(g, K, C, mix(q.fx, fx, smooth(pf[i])), mix(40, fy, smooth(pf[i])), 22, fg[i], true, { a: pf[i] * 2, glow: step === 1 && sel % 2 === i ? 1 : 0 });
        bubble(g, q.hx, my, 22, C.muted, C, { empty: 1, hot: hot && fg.length === 2 && mg.length === i, a: 1 - pm[i] }); if (!mg[i]) T('؟', q.hx, my, { size: 16, color: C.muted }); else gameteAt(g, K, C, mix(q.mx, q.hx, smooth(pm[i])), mix(q.y + q.ch, my, smooth(pm[i])), 22, mg[i], false, { a: pm[i] * 2, glow: step === 1 && sel >> 1 === i ? 1 : 0 });
      }
      for (let i = 0; i < 4; i++) {
        const c = i % 2, r = i >> 1, x = q.x + q.cw * c + 4, y = q.y + q.ch * r + 4, tw = q.cw - 8, th = q.ch - 8, cx = x + tw / 2, cy = y + th / 2; pc[i] = ease(K, pc[i], cells[i] ? 1 : 0, dt, 2.4); const k = pc[i], fly = seg(k, 0, 0.55), pop = seg(k, 0.5, 1);
        tile(g, x, y, tw, th, C, { hot: step === 1 && sel === i, t: t, wash: cells[i] ? SEED[seedOf(cells[i])][0] : null, k: pop }); if (!cells[i]) { if (step === 1 && sel === i) T('؟', cx, cy, { size: 26, weight: 800, color: C.amber }); continue; }
        if (pop < 1) { const a = 1 - pop; [[fg[c], q.x + q.cw * (c + 0.5), 106, -9], [mg[r], q.hx, q.y + q.ch * (r + 0.5), 9]].forEach(f => { const px = mix(f[1], cx + f[3], fly), py = mix(f[2], cy - 6, fly); chromo(g, px, py, 34, 9, COL[f[0]], { at: 0.2, a: a }); }); }
        if (pop > 0) { const s = 23 * pop * (1 + 0.12 * sin(pop * Math.PI)); stamp(g, seedOf(cells[i]), cx, cy - 13, Math.max(1, Math.round(s))); g.save(); g.globalAlpha *= pop; cells[i].split('').forEach((a, j) => { chromo(g, cx + (j ? 13 : -13) - 5, cy + 27, 20, 5.5, COL[a], { at: 0.2 }); letter(g, K, C, a, cx + (j ? 13 : -13) + 5, cy + 28, COL[a], 15); }); g.restore(); }
      }
      g.restore();
    }
    K.conclusion(box, 'يساعد مربع بانيت على توقع الأبناء المحتملين من التلقيح، وعدد كبير من الأبناء يطابق النتائج المتوقعة منه.', 215); K.sketch(box); ready = true; start();
  }

  /* ===================== 8-2 التبويب 2: صفتان ===================== */
  function diTab(box, K) {
    let ready = false;   /* اللوحة ترسم مرة عند إنشائها، قبل اكتمال التبويب */
    const G = gametes(DI), sq = square(DI, DI), found = [], probe = [0, 0, 0, 0], L = litter(K, DI, DI), stamp = sprites(); let step = 0, pick = [], pi = 0, qi = 0, view = 0, last = '', cv = null; const pg = [0, 0, 0, 0], pc = Array(16).fill(0), sc = [1, 0, 0], sp = { Y: 0, y: 0, R: 0, r: 0 };
    box.appendChild(K.h('p', { class: 'lab22-goal', text: 'لقح نبات YyRr ذاتيا: اللون (Y أصفر، y أخضر) والشكل (R مستدير، r مجعد).' }));
    const show = quests(K, box, ['الأمشاج', 'المربع', 'العد', 'الأبناء']); cv = K.canvas(box, { height: 400, alt: '', draw: draw }); const ask = prompt(K, box), fillP = panel(K, box), say = K.feedback(box);
    const H = 400, stage = () => step === 0 ? 0 : view ? 2 : 1, PK = phenoKinds(2);
    function ui() {
      show([step > 0, step > 1, step > 2, L.total() >= ENOUGH], step); fillP(p => {
        if (step === 0) {
          ask.textContent = 'ابن الأمشاج الأربعة الممكنة: اختر جينا للون وجينا للشكل (' + found.length + ' من 4).'; const r = K.row(p);
          ['Y', 'y', 'R', 'r'].forEach(v => { const b = ltr(wide(K.button(r, v, () => {
            const i = pick.indexOf(v); if (i >= 0) pick.splice(i, 1); else pick.push(v); const a = buildPick(found, pick);
            if (!a.wait) { pick = []; if (a.ok) { found.push(a.gamete); if (K.reduced()) pg[G.indexOf(a.gamete)] = 1; if (found.length === 4) { step = 1; say('أربعة أمشاج متساوية الاحتمال، وهي نفسها في حبوب اللقاح وفي البويضات (ص 212–213).', 'ok'); ui(); cv.redraw(); return; } } say(a.text, a.ok ? 'ok' : 'bad'); }
            r.querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', String(pick.includes(q.textContent)))); ask.textContent = 'ابن الأمشاج الأربعة الممكنة: اختر جينا للون وجينا للشكل (' + found.length + ' من 4).'; alt(); cv.redraw();
          }))); b.setAttribute('aria-pressed', 'false'); });
        } else if (step === 1) {
          const q = PROBES[pi], c = G[q.c], w = G[q.r]; ask.textContent = 'املأ المربع المحدد (' + (pi + 1) + ' من 4): المشيج ' + c + ' مع ' + w + '.'; const r = grid(K, p, 'الطراز الجيني', 4);
          options(c, w).forEach(v => { const b = ltr(K.button(r, v, () => { const a = cellPick(c, w, v); say(a.text, a.ok ? 'ok' : 'bad'); if (a.ok) { probe[pi] = 1; pi++; if (pi === 4) { step = 2; say('امتلأت بقية المربعات بالطريقة نفسها. عد الآن الطرز الشكلية.', 'ok'); } if (K.reduced()) snap(); ui(); cv.redraw(); } })); b.style.padding = '4px 2px'; });
        } else if (step === 2) {
          ask.textContent = 'كم مربعا من 16 يعطي بذرة: ' + PK[qi] + '؟'; const r = K.row(p); [1, 3, 9, 12].forEach(n => wide(K.button(r, String(n), () => { const a = countPick(qi, n); if (a.ok) { qi++; if (qi === 4) { step = 3; say('النسبة 9:3:3:1، وهي ما توقعه مندل من التوزيع الحر (ص 213–215).', 'ok'); } else say(a.text, 'ok'); ui(); cv.redraw(); } else say(a.text, 'bad'); })));
        } else {
          ask.textContent = view ? 'أبناء عشوائيون من YyRr × YyRr' : 'النسبة المتوقعة 9:3:3:1. اختبرها بأبناء عشوائيين.'; breedControls(K, p, L, say, () => { if (!view) { view = 1; ui(); } show([1, 1, 1, L.total() >= ENOUGH], 3); alt(); cv.redraw(); });
          const r = K.row(p); if (view) { wide(K.button(r, 'اعرض المربع', () => { view = 0; ui(); cv.redraw(); })); wide(K.button(r, 'ابدأ العد من جديد', () => { L.reset(); say('الأوعية فارغة.', ''); alt(); cv.redraw(); })); p.appendChild(K.h('p', { class: 'lab22-goal', text: 'نتائج مندل: 315 صفراء مستديرة و108 خضراء مستديرة و32 خضراء مجعدة، ولم تساو النسبة تماما (ص 213–215).' })); }
        }
      }); alt();
    }
    const filled = i => step >= 2 || PROBES.some((q, k) => probe[k] && q.r * 4 + q.c === i);
    const snap = () => pc.forEach((_, i) => { pc[i] = filled(i) ? 1 : 0; });
    function alt() { const s = step === 0 ? 'خلية أبوية YyRr فيها زوجان من الكروموسومات. الأمشاج التي بنيتها: ' + (found.join(' و') || 'لا شيء') : view ? 'أوعية الأبناء. ' + L.text() : 'مربع بانيت 4 في 4 لتلقيح YyRr ذاتيا. ' + (step >= 2 ? sq.map(r => r.join(' ')).join('، ') : 'المحدد: ' + G[PROBES[pi].c] + ' مع ' + G[PROBES[pi].r]); if (s !== last && cv) { last = s; cv.setAlt(s); } }
    function draw(g, w, h, t, dt, C) {
      if (!ready) return;
      const st = stage(); motes(g, w, h, t, C, COL.cell); sc.forEach((v, i) => { sc[i] = ease(K, v, st === i ? 1 : 0, dt, 5); }); const T = (s, x, y, o) => K.text(g, s, x, y, Object.assign({ size: 12, color: C.ink }, o || {}));
      if (sc[0] > 0.02) { g.save(); g.globalAlpha *= sc[0]; meio(g, w, h, t, dt, C, T); g.restore(); }
      if (sc[1] > 0.02) { g.save(); g.globalAlpha *= sc[1]; board(g, w, h, t, dt, C, T); g.restore(); }
      if (sc[2] > 0.02) { g.save(); g.globalAlpha *= sc[2]; L.draw(g, w, h, t, dt, C); g.restore(); }
    }
    /* الخلية الأبوية: زوجان متماثلان، والمختار ينجذب نحو المشيج */
    function meio(g, w, h, t, dt, C, T) {
      const cx = w / 2, cy = 124, R = Math.min(96, w * 0.29); bubble(g, cx, cy, R, COL.cell, C, { sx: 1.35 }); g.strokeStyle = tone(COL.cell, C.theme === 'dark' ? 0.4 : -0.2, 0.28); g.lineWidth = 1.2; [-1, 1].forEach(s => { for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(cx, cy + s * (R - 8)); g.quadraticCurveTo(cx + i * 34, cy + s * 34, cx + i * 25, cy); g.stroke(); } });
      T('الخلية الأبوية YyRr', cx, 14, { weight: 800, size: 13 });
      [['Y', -66, 82], ['y', -34, 82], ['R', 32, 58], ['r', 64, 58]].forEach((q, i) => { const on = pick.includes(q[0]); sp[q[0]] = ease(K, sp[q[0]], on ? 1 : 0, dt, 7); const v = sp[q[0]], x = cx + q[1] * R / 96, y = cy + 2 * sin(t * 1.1 + i * 1.4) + 12 * v; chromo(g, x, y, q[2] * R / 96 * (1 + 0.08 * v), 14, COL[q[0]], { at: 0.24, glow: v > 0.05 ? v : 0 }); letter(g, K, C, q[0], x + (i % 2 ? 15 : -15), y + q[2] * 0.24 * R / 96, COL[q[0]], 17); });
      T('زوج اللون', cx - 50 * R / 96, cy + R * 0.7, { size: 11.5, color: C.muted }); T('زوج الشكل', cx + 48 * R / 96, cy + R * 0.7, { size: 11.5, color: C.muted });
      const gy = 312, r = Math.min(35, w / 9.6), slot = (w - 12) / 4; G.forEach((k, i) => { const n = found.indexOf(k), x = w - 6 - slot * (3 - i + 0.5), y = gy + 2 * sin(t * 0.9 + i); pg[i] = ease(K, pg[i], n >= 0 ? 1 : 0, dt, 3); g.strokeStyle = C.line; g.lineWidth = 1.5; g.setLineDash([3, 5]); g.beginPath(); g.moveTo(cx + (x - cx) * 0.45, cy + R * 0.92); g.quadraticCurveTo(x, gy - r - 44, x, gy - r - 5); g.stroke(); g.setLineDash([]);
        bubble(g, x, gy, r, C.muted, C, { empty: 1, a: 1 - pg[i] }); if (n < 0) T('؟', x, gy, { size: 18, color: C.muted }); else { const q = smooth(pg[i]); gameteAt(g, K, C, mix(cx, x, q), mix(cy + 30, y, q), r, k, i % 2 === 0, { a: pg[i] * 2 }); } T(n < 0 ? '—' : '1/4', x, gy + r + 18, { size: 13, weight: 800, color: n < 0 ? C.muted : C.ink }); }); T('احتمال كل مشيج', w / 2, h - 12, { size: 11.5, color: C.muted });
    }
    function board(g, w, h, t, dt, C, T) {
      const rx = 50, x0 = 6, y0 = 52, cw = (w - rx - x0) / 4, ch = (h - y0 - 34) / 4, sel = step === 1 ? PROBES[pi] : null;
      G.forEach((k, i) => { gameteAt(g, K, C, x0 + cw * (i + 0.5), 26, 19, k, true, { glow: sel && sel.c === i ? 1 : 0 }); gameteAt(g, K, C, w - 25, y0 + ch * (i + 0.5), 19, k, false, { glow: sel && sel.r === i ? 1 : 0 }); });
      T('♂', w - 34, 18, { size: 15, color: tone(COL.male, C.theme === 'dark' ? 0.3 : -0.3) }); T('♀', w - 14, 34, { size: 15, color: tone(COL.female, C.theme === 'dark' ? 0.3 : -0.3) });
      for (let i = 0; i < 16; i++) { const c = i % 4, r = i >> 2, x = x0 + cw * c + 2, y = y0 + ch * r + 2, tw = cw - 4, th = ch - 4, geno = sq[r][c], k = seedOf(geno), on = filled(i), hot = sel && sel.r === r && sel.c === c, lit = step >= 2 && (step === 3 || k < qi);
        pc[i] = ease(K, pc[i], on ? 1 : 0, dt, step >= 2 ? 1.6 + 3 * (((i * 7) % 16) / 16) : 4); const p = smooth(pc[i]); tile(g, x, y, tw, th, C, { hot: hot, t: t, wash: on ? SEED[k][0] : null, k: p, lit: lit }); if (hot && !on) T('؟', x + tw / 2, y + th / 2, { size: 22, weight: 800, color: C.amber }); if (p < 0.02) continue;
        stamp(g, k, x + tw / 2, y + th * 0.38, Math.max(1, Math.round(Math.min(17, th * 0.25) * p))); g.save(); g.globalAlpha *= p; T(geno, x + tw / 2, y + th - 13, { size: 13, weight: 800, max: tw - 4 }); g.restore(); }
      if (step >= 2) { const parts = PK.map((n, i) => i < qi ? COUNTS[i] : '؟'), sl = (w - 12) / 4; parts.forEach((v, i) => { const x = w - 6 - sl * (i + 0.5); stamp(g, i, x + 14, h - 15, 9); T(String(v), x - 7, h - 14, { size: 15, weight: 800, color: i === qi ? C.amber : C.ink }); }); } else T('العمود: مشيج ذكري، والصف: مشيج أنثوي', w / 2, h - 13, { size: 11.5, color: C.muted, max: w - 12 });
    }
    K.conclusion(box, 'تتوزع الجينات على الكروموسومات المنفصلة بشكل حر في أثناء الانقسام المنصف، فينتج عن التلقيح الثنائي طرز شكلية بنسبة 9:3:3:1 تقريبا.', '212–213'); K.sketch(box);
    say('كل زوج جينات على زوج كروموسومات. يأخذ المشيج واحدا من كل زوج.', ''); ready = true; ui(); cv.redraw();
  }

  /* ===================== 8-3 التبويب 1: العبور والمسافة ===================== */
  /* كروماتيد أفقي: طبقات سميكة فوق مسار، فيبدو أنبوبا مظللا */
  function tube(g, pts, col, wd, a) {
    g.save(); if (a !== undefined) g.globalAlpha *= clamp(a, 0, 1); g.lineCap = 'round'; g.lineJoin = 'round'; const path = dy => { g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1] + dy)); };
    g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 5; g.shadowOffsetY = 2; path(0); g.strokeStyle = tone(col, -0.45); g.lineWidth = wd; g.stroke(); g.shadowColor = 'transparent'; path(-wd * 0.06); g.strokeStyle = col; g.lineWidth = wd * 0.72; g.stroke(); path(-wd * 0.18); g.strokeStyle = tone(col, 0.42, 0.85); g.lineWidth = wd * 0.26; g.stroke(); g.restore();
  }
  const band = (g, x, y, wd, col) => { g.save(); const q = g.createLinearGradient(0, y - wd / 2, 0, y + wd / 2); q.addColorStop(0, tone(col, 0.2)); q.addColorStop(0.35, '#ffffff'); q.addColorStop(1, tone(col, -0.1)); g.fillStyle = q; round(g, x - 3.6, y - wd / 2 - 0.8, 7.2, wd + 1.6, 3); g.fill(); g.strokeStyle = tone(col, -0.55, 0.9); g.lineWidth = 1; g.stroke(); g.restore(); };
  function crossTab(box, K) {
    let ready = false;   /* اللوحة ترسم مرة عند إنشائها، قبل اكتمال التبويب */
    let d = 12, goal = 0, res, cx = 25, p = 1, fresh = false, cv = null, last = '', bar = 0, sd = 12, sl = null; const done = [0, 0, 0], hidden = () => goal === 2 && !done[2], real = () => hidden() ? HIDDEN : d, zero = () => { res = { cells: 0, gametes: 0, fresh: 0 }; };
    zero(); const show = quests(K, box, GOALS.map(q => q.short)), ask = box.appendChild(K.h('p', { class: 'lab22-fb', style: 'border-color:var(--ui-warn,#f2b632)' }));
    cv = K.canvas(box, { height: 372, alt: '', draw: draw });
    sl = K.slider(box, { label: 'المسافة بين A وB', min: 2, max: 40, step: 1, value: d, format: v => v + ' وحدة خريطة', onInput: v => { d = v; if (!hidden()) { zero(); p = 1; fresh = false; } note(); cv.redraw(); } }); sl.input.style.direction = 'ltr';
    const r1 = K.row(box); wide(K.button(r1, 'انقسام واحد', one)); wide(K.button(r1, '+ 100 انقسام', many, { primary: true })); const gb = wide(K.button(r1, 'تحقق من تقديري', () => { const a = estimate(d, res); say(a.text, a.ok ? 'ok' : 'bad'); if (a.ok) win(); })); const say = K.feedback(box);
    const add = q => { res.cells += q.cells; res.gametes += q.gametes; res.fresh += q.fresh; };
    function one() { cx = 2 + Math.random() * (LEN - 4); p = K.reduced() ? 1 : 0; fresh = true; const hit = between(cx, real()); add({ cells: 1, gametes: 4, fresh: hit ? 2 : 0 }); say(hit ? 'وقع العبور بين الجينين، فنتج مشيجان بتركيب جديد: Ab وaB.' : 'وقع العبور خارج المنطقة بين الجينين، فبقي A مع B وa مع b.', ''); note(); cv.redraw(); }
    function many() { add(runMeioses(real(), 100, Math.random)); p = 1; const a = hidden() ? undefined : achieved(done, d, res); if (a !== undefined) { say(GOALS[a].done, 'ok'); done[a] = 1; next(); } else say(hidden() ? 'النسبة الآن ' + percent(res).toFixed(1) + '% بعد ' + res.cells + ' انقسام. كم وحدة تقابلها؟' : 'من ' + res.gametes + ' مشيج: ' + res.fresh + ' بتركيب جديد. ' + (nudge(goal, d, res) || 'قارن النسبة بالمسافة.'), ''); note(); cv.redraw(); }
    function win() { done[2] = 1; cv.redraw(); note(); }
    function next() { goal = done.indexOf(0); if (goal < 0) goal = 2; if (hidden()) { zero(); fresh = false; } note(); cv.redraw(); }
    function note() { show(done, goal); gb.style.display = hidden() ? '' : 'none'; ask.textContent = done[2] ? 'أكملت المهمات الثلاث. جرب أي مسافة.' : 'المهمة ' + (goal + 1) + ': ' + GOALS[goal].ask; const s = 'زوج كروموسومات متماثلة عليهما A وB وa وb. ' + (hidden() ? 'المسافة مخفية' : 'المسافة ' + d + ' وحدة') + '. الأمشاج الجديدة ' + percent(res).toFixed(1) + '% من ' + res.gametes; if (cv && s !== last) { last = s; cv.setAlt(s); } }
    function draw(g, w, h, t, dt, C) {
      if (!ready) return;
      motes(g, w, h, t, C, COL.A); if (p < 1 && dt) p = Math.min(1, p + dt / 3.4); sd = ease(K, sd, real(), dt, 9); const x0 = 24, x1 = w - 24, X = u => mix(x0, x1, u / LEN), T = (s, x, y, o) => K.text(g, s, x, y, Object.assign({ size: 12, color: C.ink }, o || {})), W = 12, hid = hidden(), xa = X(GA), xb = X(GA + sd), Y = [74, 96, 122, 144];
      /* المسافة */
      const by = 40, xg = hid ? X(GA + d) : xb; g.strokeStyle = C.amber; g.lineWidth = 2; if (hid) g.setLineDash([5, 4]); g.beginPath(); g.moveTo(xa, by + 7); g.lineTo(xa, by); g.lineTo(xg, by); g.lineTo(xg, by + 7); g.stroke(); g.setLineDash([]); chip(g, K, C, hid ? 'تقديرك: ' + d : d + ' وحدة', Math.max((xa + xg) / 2, 44), by - 15, C.amber, { w: w, size: 12 });
      if (!hid) { const z = g.createLinearGradient(xa, 0, xb, 0); z.addColorStop(0, tone('#f2b632', 0, 0.05)); z.addColorStop(0.5, tone('#f2b632', 0, 0.22)); z.addColorStop(1, tone('#f2b632', 0, 0.05)); g.fillStyle = z; round(g, xa, 60, xb - xa, 98, 8); g.fill(); }
      /* الكروماتيدات الأربعة: يلتف الأوسطان عند موضع العبور ثم يتبادلان الطرفين */
      const act = fresh, q = act ? seg(p, 0.12, 0.42) : 0, fix = act ? seg(p, 0.44, 0.58) : 0, cxp = X(cx), n = 44;
      const lane = (a, b) => { const o = []; for (let i = 0; i <= n; i++) { const x = mix(x0, x1, i / n), k = smooth((x - cxp + 13) / 26), near = Math.exp(-Math.pow((x - cxp) / 30, 2)) * (act ? seg(p, 0, 0.2) * (1 - fix) : 0); o.push([x, mix(mix(a, b, k * q), (Y[1] + Y[2]) / 2 + (a < b ? -1 : 1) * 6 * (1 - 2 * k), near * 0.55) + 1.1 * sin(t * 0.8 + x * 0.03 + a)]); } return o; };
      const flatL = (y, a, b) => { const o = []; for (let i = 0; i <= n; i++) { const x = mix(a, b, i / n); o.push([x, y + 1.1 * sin(t * 0.8 + x * 0.03 + y)]); } return o; };
      tube(g, lane(Y[0], Y[0]), COL.A, W); tube(g, lane(Y[3], Y[3]), COL.a, W);
      if (fix < 1) { tube(g, lane(Y[2], Y[1]), COL.a, W, 1 - fix); tube(g, lane(Y[1], Y[2]), COL.A, W, 1 - fix); }
      if (fix > 0) { tube(g, flatL(Y[1], cxp, x1), COL.a, W, fix); tube(g, flatL(Y[1], x0, cxp), COL.A, W, fix); tube(g, flatL(Y[2], cxp, x1), COL.A, W, fix); tube(g, flatL(Y[2], x0, cxp), COL.a, W, fix); }
      [[Y[0] + 11, COL.A], [Y[2] + 11, COL.a]].forEach(c => { const qx = x0 + 6, z = g.createRadialGradient(qx - 3, c[0] - 5, 1, qx, c[0], 13); z.addColorStop(0, tone(c[1], 0.7)); z.addColorStop(1, tone(c[1], -0.4)); g.fillStyle = z; g.beginPath(); g.ellipse(qx, c[0], 7, 12, 0, 0, TAU); g.fill(); });
      const hit = act && between(cx, real()), swap = hit && fix > 0.5; Y.forEach((y, i) => { const up = i < 2; band(g, xa, y, W, up ? COL.A : COL.a); if (hid) return; const top = i === 1 && swap ? false : i === 2 && swap ? true : up; if (hit && q > 0.4 && !swap && (i === 1 || i === 2)) return; band(g, xb, y, W, top ? COL.A : COL.a); });
      letter(g, K, C, 'A', xa, 60, COL.A, 16); letter(g, K, C, 'a', xa, 163, COL.a, 16); if (!hid) { letter(g, K, C, 'B', xb, 60, COL.A, 16); letter(g, K, C, 'b', xb, 163, COL.a, 16); } else chip(g, K, C, 'موضع B مخفي', w * 0.62, 163, C.amber, { w: w, size: 11.5 });
      if (act && !hid) { const f = 0.5 + 0.5 * sin(t * 4), k = seg(p, 0, 0.12); g.strokeStyle = tone(COL.new, C.theme === 'dark' ? 0.35 : 0, (0.4 + 0.5 * f) * k); g.lineWidth = 2.4; g.beginPath(); g.arc(cxp, 109, 25, 0, TAU); g.stroke(); chip(g, K, C, 'عبور', cxp, 181, COL.new, { w: w, size: 11.5, a: k }); }
      /* الأمشاج الأربعة الناتجة */
      const show4 = act ? seg(p, 0.6, 0.95) : 1, kinds4 = act ? meiosis(real(), cx) : ['AB', 'AB', 'ab', 'ab'], gy = 236, gr = Math.min(35, w / 9.8), sl4 = (w - 10) / 4;
      if (hid) { T(res.cells ? 'أمشاج جديدة: ' + res.fresh + ' من ' + res.gametes : 'شغل الانقسامات لجمع البيانات', w / 2, gy, { size: 14, weight: 800, max: w - 20 }); }
      else kinds4.forEach((k, i) => { const x = 5 + sl4 * (i + 0.5), nw = isNew(k), y = mix(Y[i], gy, show4), up0 = i < 2; g.save(); g.globalAlpha *= act ? Math.min(1, show4 * 1.6) : 0.55; bubble(g, x, y, gr, nw ? COL.new : COL.cell, C, { glow: nw ? 0.6 + 0.4 * sin(t * 2.2) : 0 }); const a = x - gr * 0.68, b = x + gr * 0.68, m = act && (i === 1 || i === 2) ? mix(a, b, clamp(cx / LEN, 0.12, 0.88)) : b, c0 = up0 ? COL.A : COL.a, c1 = up0 ? COL.a : COL.A, bx = mix(a, b, (GA + sd) / LEN), ax = mix(a, b, 0.14); if (m < b) tube(g, [[m, y + 3], [b, y + 3]], c1, 8); tube(g, [[a, y + 3], [m, y + 3]], c0, 8); const kb = m < b && bx > m ? c1 : c0; band(g, ax, y + 3, 8, c0); band(g, Math.max(bx, ax + 9), y + 3, 8, kb); letter(g, K, C, k[0], ax, y - 12, k[0] === 'A' ? COL.A : COL.a, 14); letter(g, K, C, k[1], Math.max(bx, ax + 13), y - 12, k[1] === 'B' ? COL.A : COL.a, 14); T(nw ? 'جديد' : 'أبوي', x, gy + gr + 13, { size: 12, color: nw ? (C.theme === 'dark' ? tone(COL.new, 0.5) : COL.new) : C.muted }); g.restore(); });
      /* مقياس نسبة الأمشاج الجديدة */
      const mx0 = 26, mx1 = w - 26, my = 332, P = percent(res), M = v => mix(mx0, mx1, v / 50); bar = ease(K, bar, P, dt, 5); round(g, mx0, my - 9, mx1 - mx0, 18, 9); g.fillStyle = C.theme === 'dark' ? 'rgba(2,12,18,.65)' : 'rgba(255,255,255,.9)'; g.fill(); g.strokeStyle = C.line; g.lineWidth = 1; g.stroke();
      if (res.cells && bar > 0.3) { g.save(); round(g, mx0, my - 9, mx1 - mx0, 18, 9); g.clip(); const z = g.createLinearGradient(0, my - 9, 0, my + 9); z.addColorStop(0, tone(COL.new, 0.5)); z.addColorStop(0.5, COL.new); z.addColorStop(1, tone(COL.new, -0.35)); g.fillStyle = z; g.fillRect(mx0, my - 9, M(bar) - mx0, 18); g.restore(); }
      for (let i = 0; i <= 50; i += 10) T(i + '%', M(i), my + 21, { size: 11, color: C.muted }); T(res.cells ? 'الأمشاج الجديدة: ' + P.toFixed(1) + '% من ' + res.gametes + ' مشيج' : 'نسبة الأمشاج الجديدة', w / 2, my - 22, { size: 12.5, weight: 800, max: w - 16 });
      g.fillStyle = C.amber; g.beginPath(); g.moveTo(M(d), my + 7); g.lineTo(M(d) - 6, my - 13); g.lineTo(M(d) + 6, my - 13); g.closePath(); g.fill(); g.strokeStyle = C.theme === 'dark' ? '#04121a' : '#fff'; g.lineWidth = 1.2; g.stroke();
    }
    K.conclusion(box, 'تحدث عملية العبور الجيني في الجينات البعيد بعضها عن بعض أكثر من الجينات القريب بعضها من بعض. ووحدة الخريطة الواحدة تقابل نسبة عبور مقدارها 1%.', '217–218');
    box.appendChild(K.h('span', { class: 'lab22-sketch', text: 'رسم توضيحي: نموذج مبسط فيه عبور واحد في كل انقسام' })); say('حرك B بعيدا عن A أو قريبا منه، ثم شغل الانقسامات.', ''); ready = true; note(); cv.redraw();
  }

  /* ===================== 8-3 التبويب 2: ارسم الخريطة ===================== */
  function mapTab(box, K) {
    let ready = false;   /* اللوحة ترسم مرة عند إنشائها، قبل اكتمال التبويب */
    const GC = { A: '#2aa7c9', B: '#e2574c', C: '#8f6bf0', D: '#3fa35a' }; let li = 0, l, put, cur, drag = false, solved = false, asked = false, bad = '', last = '', cv = null, sl = null; const done = [0, 0, 0], px = {};
    box.appendChild(K.h('p', { class: 'lab22-goal', text: 'A ثابت. ضع بقية الجينات حتى تساوي كل مسافة نسبة العبور: كل علامة على المسطرة = 1%.' }));
    const show = quests(K, box, LEVELS.map(q => q.name)); cv = K.canvas(box, { height: 286, alt: '', draw: draw }); cv.el.style.touchAction = 'pan-y'; const table = panel(K, box), ctl = panel(K, box), say = K.feedback(box);
    const X = (v, w) => mix(20, w - 20, (v + SPAN) / (2 * SPAN)), movable = () => Object.keys(l.pos).filter(g => g !== 'A');
    function start(i) { li = i; l = LEVELS[i]; put = {}; Object.keys(l.pos).forEach(g => { put[g] = g === 'A' ? 0 : null; px[g] = null; }); cur = 'B'; solved = asked = false; bad = ''; say(i ? 'رتب الجينات من النسب. ابدأ بالأبعد عن A.' : 'ابدأ بالجين B: العبور بينه وبين A يساوي ' + dist(l.pos, 'A-B') + '%.', ''); ui(); cv && cv.redraw(); }
    function move(g, v) { if (solved) return; put[g] = clamp(Math.round(v), -SPAN, SPAN); bad = ''; if (K.reduced()) px[g] = put[g]; rows(); if (sl && g === cur) sl.set(put[g]); cv.redraw(); }
    function rows() {
      table(p => { const r = grid(K, p, 'نسب العبور بين أزواج الجينات (بيانات مثال)', 3); pairsOf(l).forEach(q => { const [a, b] = q.key.split('-'), on = put[a] !== null && put[b] !== null, now = on ? dist(put, q.key) : null, ok = solved && q.rate !== null, c = K.h('div', { style: 'padding:5px 6px;border-radius:11px;text-align:center;line-height:1.5;background:var(--ui-field);border:1.5px solid ' + (q.key === bad ? 'var(--ui-bad)' : ok ? 'var(--ui-ok)' : 'var(--ui-border)') },
        K.h('b', { text: a + ' و' + b, style: 'display:block' }), K.h('span', { text: q.rate !== null ? 'العبور ' + q.rate + '%' : asked ? 'المتوقع ' + now + '%' : 'العبور ؟', style: 'display:block;font-weight:800;font-size:.86rem;color:' + (q.rate === null && !asked ? 'var(--ui-bad)' : 'var(--ui-ok)') }), K.h('span', { text: 'خريطتك: ' + (now === null ? '—' : q.rate === null && !asked ? '؟' : now), style: 'display:block;font-size:.76rem;color:var(--ui-muted)' })); r.appendChild(c); }); });
      const s = 'كروموسوم عليه مسطرة. ' + Object.keys(put).map(g => g + (put[g] === null ? ' لم يوضع' : put[g] === 0 ? ' عند الصفر' : (put[g] > 0 ? ' يمين الصفر ' : ' يسار الصفر ') + Math.abs(put[g]))).join('، '); if (cv && s !== last) { last = s; cv.setAlt(s); }
    }
    function ui() {
      show(done, li); rows(); ctl(p => {
        if (!solved) {
          const c = K.choice(p, { label: 'الجين الذي تحركه', options: movable().map(g => ({ value: g, label: g })), value: cur, onChange: v => { cur = v; sync(); cv.redraw(); } }); c.buttons.forEach(wide);
          sl = K.slider(p, { label: 'موضعه بالنسبة إلى A', min: -SPAN, max: SPAN, step: 1, value: put[cur] || 0, format: v => v ? Math.abs(v) + (v > 0 ? ' يمين A' : ' يسار A') : 'فوق A', onInput: v => move(cur, v) }); sl.input.style.direction = 'ltr'; const sync = () => sl.set(put[cur] || 0);
          const r = K.row(p); wide(K.button(r, 'طابق النسب', check, { primary: true })); ctl.sync = b => { c.set(b); sync(); };
        } else {
          sl = null; if (l.ask && !asked) { p.appendChild(K.h('span', { class: 'lab22-label', style: 'margin:0', text: 'لم يقس العبور بين ' + l.ask.replace('-', ' و') + '. كم تتوقعه من خريطتك؟' })); const r = K.row(p); l.opts.forEach(v => wide(K.button(r, v + '%', () => { const a = askPick(l, v); say(a.text, a.ok ? 'ok' : 'bad'); if (a.ok) { asked = true; done[li] = 1; ui(); cv.redraw(); } }))); }
          else { const r = K.row(p), nx = done.indexOf(0); if (nx >= 0) wide(K.button(r, 'التالية: ' + LEVELS[nx].name, () => start(nx), { primary: true })); wide(K.button(r, 'أعد هذه الخريطة', () => start(li))); }
        }
      });
    }
    function check() { const a = checkMap(l, put); bad = a.pair || ''; if (a.ok) { solved = true; if (!l.ask) done[li] = 1; ui(); } else rows(); say(a.text, a.ok ? 'ok' : 'bad'); cv.redraw(); }
    /* السحب باللمس أو الفأرة */
    const at = e => { const b = cv.el.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top, b.width]; }, tray = (g, w) => { const m = movable(), i = m.indexOf(g); return w / 2 + (i - (m.length - 1) / 2) * 64; };
    K.on(cv.el, 'pointerdown', e => { if (solved) return; const [x, y, w] = at(e); let best = null, bd = 34; movable().forEach(g => { const gx = put[g] === null ? tray(g, w) : X(put[g], w), gy = put[g] === null ? 263 : 150, q = Math.hypot(x - gx, (y - gy) * (put[g] === null ? 1 : 0.35)); if (q < bd) { bd = q; best = g; } }); if (!best) return; cur = best; drag = true; if (ctl.sync) ctl.sync(best); try { cv.el.setPointerCapture(e.pointerId); } catch (err) { /* مؤشر انتهى */ } cv.redraw(); });
    K.on(cv.el, 'pointermove', e => { if (!drag) return; const [x, , w] = at(e); move(cur, (x - 20) / (w - 40) * 2 * SPAN - SPAN); }); ['pointerup', 'pointercancel'].forEach(n => K.on(cv.el, n, () => { drag = false; }));
    function draw(g, w, h, t, dt, C) {
      if (!ready) return;
      motes(g, w, h, t, C, COL.new); const T = (s, x, y, o) => K.text(g, s, x, y, Object.assign({ size: 12, color: C.ink }, o || {})), cy = 156, ry = 196, dk = C.theme === 'dark', U = X(1, w) - X(0, w), names = Object.keys(l.pos);
      /* الكروموسوم */
      const pts = []; for (let i = 0; i <= 50; i++) { const x = mix(14, w - 14, i / 50); pts.push([x, cy + 1.6 * sin(t * 0.7 + x * 0.02)]); } const base = dk ? '#5f79b8' : '#7f97cf'; tube(g, pts, base, 28); g.save(); for (let i = 0; i < 17; i++) { const x = 26 + (w - 52) * ((i * 0.618) % 1); g.fillStyle = tone(base, -0.5, 0.26); round(g, x, cy - 12, 4 + (i % 4) * 3, 24, 2); g.fill(); } g.restore();
      /* المسطرة */
      g.strokeStyle = C.line; for (let v = -SPAN; v <= SPAN; v++) { const five = v % 5 === 0; g.lineWidth = five ? 1.8 : 1; g.strokeStyle = five ? C.muted : C.line; g.beginPath(); g.moveTo(X(v, w), ry); g.lineTo(X(v, w), ry + (five ? 12 : 7)); g.stroke(); if (five) T(String(Math.abs(v)), X(v, w), ry + 22, { size: 11.5, color: C.muted }); } g.strokeStyle = C.muted; g.lineWidth = 1.6; g.beginPath(); g.moveTo(X(-SPAN, w), ry); g.lineTo(X(SPAN, w), ry); g.stroke();
      names.forEach(n => { if (put[n] !== null) px[n] = px[n] === null ? put[n] : ease(K, px[n], put[n], dt, 14); });
      /* أقواس المسافات من الجين المحدد (وكل الجارات بعد الحل) */
      const sorted = names.filter(n => put[n] !== null).sort((a, b) => px[a] - px[b]), arcs = solved ? sorted.slice(1).map((n, i) => [sorted[i], n]) : put[cur] === null ? [] : sorted.filter(n => n !== cur).map(n => [cur, n]);
      arcs.sort((a, b) => Math.abs(px[a[0]] - px[a[1]]) - Math.abs(px[b[0]] - px[b[1]])).forEach((a, i) => { const xa = X(px[a[0]], w), xb = X(px[a[1]], w), top = 92 - (solved ? 0 : i * 28), v = Math.abs(put[a[0]] - put[a[1]]), key = [a[0], a[1]].sort().join('-'), hide = key === l.ask && !asked, col = key === bad ? C.red : solved ? C.green : C.amber; g.strokeStyle = tone(col, 0, 0.85); g.lineWidth = 2.2; g.beginPath(); g.moveTo(xa, 122); g.bezierCurveTo(xa, top - 6, xb, top - 6, xb, 122); g.stroke(); chip(g, K, C, hide ? '؟' : String(v), (xa + xb) / 2, top + 1.5, col, { w: w, size: 12.5 }); });
      /* الجينات */
      names.forEach(n => { const on = put[n] !== null, x = on ? X(px[n], w) : tray(n, w), sel = n === cur && !solved; if (on) { g.save(); g.shadowColor = tone(GC[n], 0.2, sel ? 0.95 : 0.4); g.shadowBlur = sel ? 14 : 5; const z = g.createLinearGradient(0, cy - 15, 0, cy + 15); z.addColorStop(0, tone(GC[n], 0.55)); z.addColorStop(0.45, GC[n]); z.addColorStop(1, tone(GC[n], -0.45)); g.fillStyle = z; round(g, x - 4.5, cy - 16, 9, 32, 4); g.fill(); g.restore(); g.strokeStyle = tone(GC[n], 0, 0.8); g.lineWidth = 1.5; g.setLineDash([2, 3]); g.beginPath(); g.moveTo(x, cy + 17); g.lineTo(x, ry); g.stroke(); g.setLineDash([]); }
        const y = on ? 126 : 263 + 1.5 * sin(t * 1.6 + x), r = 13; if (sel) { g.strokeStyle = C.amber; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r + 4 + sin(t * 3), 0, TAU); g.stroke(); } const z = g.createRadialGradient(x - 4, y - 5, 1, x, y, r * 1.1); z.addColorStop(0, tone(GC[n], 0.6)); z.addColorStop(0.5, GC[n]); z.addColorStop(1, tone(GC[n], -0.4)); g.fillStyle = z; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.font = '800 14px ' + K.FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(n, x, y + 1); });
      if (movable().some(n => put[n] === null)) T('اسحب الجين إلى الكروموسوم أو حرك المؤشر', w / 2, 232, { size: 11.5, color: C.muted, max: w - 16 }); else if (solved) T('ترتيب الجينات: ' + order(put), w / 2, 250, { size: 14, weight: 800, color: C.green }); else T('المسافات من ' + cur + ' إلى بقية الجينات', w / 2, 250, { size: 12, color: C.muted });
    }
    K.conclusion(box, 'تبين خريطة الكروموسومات ترتيب الجينات على الكروموسوم، ولا تمثل نسبها المسافات الحقيقية، بل المواقع النسبية للجينات.', 217); box.appendChild(K.h('span', { class: 'lab22-sketch', text: 'النسب بيانات مثال للتدريب، ليست من الكتاب' })); ready = true; start(0);
  }

  window.BioLabs22.define('8-2', (el, K) => {
    const bd = K.lab(el, { title: 'مختبر مربع بانيت', goal: 'ابن الأمشاج واملأ المربع، ثم قارن توقعك بأبناء عشوائيين.' });
    K.tabs(bd, [{ label: 'صفة واحدة', mount: b => monoTab(b, K) }, { label: 'صفتان', mount: b => diTab(b, K) }]);
  });
  window.BioLabs22.define('8-3', (el, K) => {
    const bd = K.lab(el, { title: 'مختبر خريطة الكروموسوم', goal: 'اكتشف كيف تكشف نسبة العبور المسافة بين الجينات وترتيبها.' });
    K.tabs(bd, [{ label: 'العبور والمسافة', mount: b => crossTab(b, K) }, { label: 'ارسم الخريطة', mount: b => mapTab(b, K) }]);
  });
})();
