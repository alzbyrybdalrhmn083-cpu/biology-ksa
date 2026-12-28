/* =====================================================================
 * biology-ksa — js/sims/bio22/ch9.js — تجارب الفصل 9 «الوراثة المعقدة والوراثة البشرية»
 * 9-1: بناء مخطط السلالة (الشكل 9-1، ص 235، وأسئلة ص 238، وعائلة سليم ص 237)، وتحليله (الشكلان 9-2 و9-3، ص 236–237)
 * 9-2: السيادة غير التامة (ص 239)، وفصائل الدم ABO (ص 241)، وتفوق الجينات في فرو الكلاب (ص 242–243)،
 *      وعمى اللونين المرتبط مع X (ص 245)، والصفات المتعددة الجينات (ص 246)
 * المنطق دوال خالصة تصدر إلى Node (tests/bio22-labs/ch9.js)، والرسم أسفلها للمتصفح فقط.
 * ===================================================================== */
(function () {
  'use strict';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k;
  const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const A_ = 'A_', SHOWN = '\u2066A_\u2069';   /* عزل الاتجاه حتى لا تنقلب الشرطة داخل النص العربي */

  /* ---------- 1) مخطط السلالة ----------
   * فرد: {id, sex:'m'|'f', aff تظهر الصفة, car حامل, par:[أب, أم]|null, mate, first: القرين قبله في الصف}
   * جرعة n = عدد نسخ الجين السائد A. السائدة: تظهر عند n ≥ 1. المتنحية: تظهر عند n = 0. */
  const by = (P, id) => P.find(p => p.id === id);
  const kidsOf = (P, id) => P.filter(p => p.par && p.par.includes(id));
  const person = (id, sex, aff, par, more) => Object.assign({ id: id, sex: sex, aff: !!aff, car: false, par: par || null, mate: null, first: false }, more || {});
  const start = () => [person(1, 'm', 0, null, { mate: 2 }), person(2, 'f', 0, null, { mate: 1 })];
  const nextId = P => 1 + Math.max(...P.map(p => p.id));
  const generation = (P, p) => p.par ? 1 + generation(P, by(P, p.par[0])) : p.mate && by(P, p.mate).par ? generation(P, by(P, p.mate)) : 1;

  /* التخطيط: وحدات عرض من اليمين إلى اليسار حسب ترتيب الولادة (ص 235) */
  function layout(P) {
    const pos = {}, root = P[0], blocks = kidsOf(P, root.id).map(k => { const m = k.mate ? by(P, k.mate) : null, c = m ? kidsOf(P, k.id) : []; return { k: k, m: m, c: c, w: m ? Math.max(2, c.length) : 1 }; });
    const total = Math.max(2, blocks.reduce((a, b) => a + b.w, 0)), used = blocks.reduce((a, b) => a + b.w, 0); let x = (total - used) / 2;
    blocks.forEach(b => {
      const mid = x + b.w / 2; if (!b.m) pos[b.k.id] = { x: mid, g: 2 }; else { const two = b.m.first ? [b.m, b.k] : [b.k, b.m]; pos[two[0].id] = { x: mid - 0.5, g: 2 }; pos[two[1].id] = { x: mid + 0.5, g: 2 }; b.c.forEach((q, i) => { pos[q.id] = { x: mid + i - (b.c.length - 1) / 2, g: 3 }; }); }
      x += b.w;
    });
    const xs = blocks.map(b => pos[b.k.id].x), c = xs.length ? clamp((xs[0] + xs[xs.length - 1]) / 2, 0.5, total - 0.5) : total / 2;
    pos[root.id] = { x: c - 0.5, g: 1 }; pos[root.mate] = { x: c + 0.5, g: 1 };
    return { pos: pos, total: total, gens: Math.max(...Object.keys(pos).map(k => pos[k].g)) };
  }
  const ROMAN = ['', 'I', 'II', 'III'];
  /* ترقيم الأفراد في كل جيل من اليمين، والجيل برقم روماني */
  function names(P) { const l = layout(P), o = {}; [1, 2, 3].forEach(g => P.filter(p => l.pos[p.id].g === g).sort((a, b) => l.pos[a.id].x - l.pos[b.id].x).forEach((p, i) => { o[p.id] = ROMAN[g] + (i + 1); })); return o; }
  const sorted = P => { const l = layout(P).pos; return P.slice().sort((a, b) => l[a.id].g - l[b.id].g || l[a.id].x - l[b.id].x); };

  const MAXW = 8, MAXK = 4;
  const canMate = (P, id) => { const p = by(P, id); return !!p.par && !p.mate && generation(P, p) === 2; };
  const canChild = (P, id) => { const p = by(P, id); return !!p.mate && kidsOf(P, id).length < MAXK; };
  const fits = P => layout(P).total <= MAXW;
  const copy = P => P.map(p => Object.assign({}, p, { par: p.par && p.par.slice() }));
  function addMate(P, id) { if (!canMate(P, id)) return null; const Q = copy(P), p = by(Q, id), n = nextId(Q); p.mate = n; Q.push(person(n, p.sex === 'm' ? 'f' : 'm', 0, null, { mate: id })); return fits(Q) ? Q : null; }
  function addChild(P, id, sex) { if (!canChild(P, id)) return null; const Q = copy(P), p = by(Q, id), d = p.sex === 'm' ? p.id : p.mate, m = p.sex === 'm' ? p.mate : p.id; Q.push(person(nextId(Q), sex, 0, [d, m])); return fits(Q) ? Q : null; }
  function drop(P, id) {   /* حذف فرد وقرينه وذريته، والأبوان الأولان باقيان */
    const p = by(P, id); if (id === P[0].id || id === P[0].mate) return null;
    const gone = p.par ? [id, p.mate].concat(kidsOf(P, id).map(k => k.id)) : [id].concat(kidsOf(P, id).map(k => k.id));
    return copy(P).filter(q => !gone.includes(q.id)).map(q => { if (gone.includes(q.mate)) q.mate = null; return q; });
  }
  function mark(P, id, what) { const Q = copy(P), p = by(Q, id); if (what === 'aff') { p.aff = !p.aff; if (p.aff) p.car = false; } else { p.car = !p.car; if (p.car) p.aff = false; } return Q; }

  /* الطرز الممكنة لكل فرد تحت نمط: {id: [جرعات]}، أو null إن استحال النمط */
  const GAM = [[0], [0, 1], [1]];
  const fitsKid = (a, b, c) => GAM[a].some(x => GAM[b].some(y => x + y === c));
  const allowed = (p, mode) => mode === 'dom' ? (p.car ? [] : p.aff ? [1, 2] : [0]) : p.aff ? [0] : p.car ? [1] : [1, 2];
  function solve(P, mode) {
    const order = P.slice().sort((a, b) => generation(P, a) - generation(P, b) || (a.par ? 1 : 0) - (b.par ? 1 : 0)), seen = {}, now = {}; let any = false; P.forEach(p => { seen[p.id] = new Set(); });
    (function go(i) {
      if (i === order.length) { any = true; P.forEach(p => seen[p.id].add(now[p.id])); return; }
      const p = order[i]; allowed(p, mode).forEach(n => { if (p.par && !fitsKid(now[p.par[0]], now[p.par[1]], n)) return; now[p.id] = n; go(i + 1); });
    })(0);
    if (!any) return null; const o = {}; P.forEach(p => { o[p.id] = [...seen[p.id]].sort(); }); return o;
  }
  const geno = set => set.length === 1 ? ['aa', 'Aa', 'AA'][set[0]] : A_;
  /* الطفل الذي يحسم النمط: مصاب لأبوين سليمين ينفي السائدة، وسليم لأبوين مصابين ينفي المتنحية */
  const proof = (P, mode) => P.find(p => p.par && p.par.every(q => by(P, q).aff !== p.aff) && p.aff === (mode === 'rec')) || null;
  function verdict(P) {
    const dom = !!solve(P, 'dom'), rec = !!solve(P, 'rec'), N = names(P), kd = proof(P, 'rec'), kr = proof(P, 'dom'), out = { dom: dom, rec: rec, child: null, kind: '' };
    const say = (t, c) => { out.text = t; out.child = c ? c.id : null; return out; };
    if (!P.some(p => p.aff)) return say('لا تظهر الصفة على أحد بعد. ظلل فردا لتبدأ التحليل.');
    if (rec && !dom && kd) { out.kind = 'rec'; return say(N[kd.id] + ' تظهر عليه الصفة وأبواه لا يظهرانها، فهي متنحية، وكل من أبويه حامل Aa (ص 236).', kd); }
    if (dom && !rec && kr) { out.kind = 'dom'; return say(N[kr.id] + ' لا تظهر عليه الصفة مع أنها تظهر على أبويه، فهي سائدة، وكل من أبويه Aa.', kr); }
    if (rec && !dom) { out.kind = 'rec'; return say('رمز الحامل لا يستعمل إلا مع صفة متنحية (ص 236).'); }
    if (!dom && !rec) return say('لا يفسر جين واحد سائد أو متنح هذا المخطط. راجع التظليل والحاملين.');
    return say('النمطان ممكنان حتى الآن. ابحث عن طفل يخالف أبويه معا.');
  }

  /* مهمات البناء: كل مهمة خطوات تتحقق بالترتيب، والخطوة {ask, ok(P), hint(P)} */
  const kidN = (P, i) => kidsOf(P, P[0].id)[i], mateOf = (P, p) => p && p.mate ? by(P, p.mate) : null;
  const shape = (p, sex, aff) => !!p && p.sex === sex && (aff === undefined || p.aff === aff);
  const BUILD = [
    { short: 'دليل التنحي', story: 'أبوان سليمان، وابنهما مصاب بالتليف الكيسي (ص 238).', trait: 'التليف الكيسي', steps: [
      { ask: 'أضف للأبوين ابنا ذكرا، ثم ظلله.', ok: P => kidsOf(P, 1).some(k => shape(k, 'm', true)) && !P[0].aff && !P[1].aff, hint: P => P[0].aff || P[1].aff ? 'الأبوان سليمان: أزل التظليل عنهما.' : kidsOf(P, 1).length ? 'حدد الابن الذكر، واجعل الصفة تظهر عليه.' : 'حدد أحد الأبوين، ثم أضف ابنا.' },
      { ask: 'من أين جاء الجينان a؟ علم الحامل بنصف تظليل.', ok: P => P[0].car && P[1].car, hint: P => P[0].car || P[1].car ? 'أخذ الابن جينا من كل أب، فالأب الثاني حامل أيضا.' : 'الابن aa، فأخذ a من كل أب. حدد كل أب واجعله حاملا.' }
    ], done: 'مصاب لأبوين سليمين: دليل قاطع على التنحي. كل أب غير متماثل الجينات (ص 236).' },
    { short: 'دليل السيادة', story: 'أبوان يستطيعان ثني اللسان، وابنهما لا يستطيع (ص 238).', trait: 'ثني اللسان', steps: [
      { ask: 'ظلل الأبوين، لأن الصفة المدروسة هي القدرة على الثني.', ok: P => P[0].aff && P[1].aff, hint: () => 'حدد كل أب واجعل الصفة تظهر عليه.' },
      { ask: 'أضف ابنا ذكرا لا تظهر عليه الصفة.', ok: P => P[0].aff && P[1].aff && kidsOf(P, 1).some(k => shape(k, 'm', false)), hint: P => kidsOf(P, 1).length ? 'يحتاج المخطط إلى ابن ذكر بلا تظليل.' : 'حدد أحد الأبوين، ثم أضف ابنا.' }
    ], done: 'سليم لأبوين تظهر عليهما الصفة: دليل على السيادة. أخذ الابن a من كل أب، فكلاهما Aa.' },
    { short: 'عائلة سليم', story: 'شعر شحمة الأذن في عائلة سليم (تجربة 9-1، ص 237).', trait: 'شعر شحمة الأذن', steps: [
      { ask: 'الجد محمود له شعر على شحمة أذنه، والجدة سميرة لا.', ok: P => P[0].aff && !P[1].aff, hint: P => P[1].aff ? 'سميرة لا تظهر عليها الصفة.' : 'حدد محمود (المربع في الجيل I) وظلله.' },
      { ask: 'أنجبا بالترتيب: زياد (تظهر)، ثم سلوى (تظهر)، ثم عادل (لا تظهر).', ok: P => kidsOf(P, 1).length === 3 && shape(kidN(P, 0), 'm', true) && shape(kidN(P, 1), 'f', true) && shape(kidN(P, 2), 'm', false),
        hint: P => { const k = kidsOf(P, 1), S = ['m', 'f', 'm'], W = ['زياد', 'سلوى', 'عادل'], i = S.findIndex((s, j) => !k[j] || k[j].sex !== s); if (i >= 0) return k[i] ? 'الترتيب من اليمين حسب الولادة. ' + W[i] + (S[i] === 'm' ? ' ذكر.' : ' أنثى.') + ' احذف الزائد وأعد الإضافة.' : 'أضف ' + W[i] + (S[i] === 'm' ? ' (ابن).' : ' (ابنة).'); return k.length > 3 ? 'للجدين ثلاثة أبناء فقط.' : 'ظلل زياد وسلوى فقط.'; } },
      { ask: 'تزوج زياد منى، وأنجبا ابنة واحدة: رقية.', ok: P => { const z = kidN(P, 0); return !!mateOf(P, z) && kidsOf(P, z.id).length === 1 && kidsOf(P, z.id)[0].sex === 'f'; }, hint: P => { const z = kidN(P, 0); return !z.mate ? 'حدد زياد ثم أضف قرينا.' : 'حدد زياد أو منى، وأضف ابنة واحدة.'; } },
      { ask: 'تزوجت سلوى باسما (لا تظهر عليه)، وأنجبا روان وإسراء (تظهر عليهما).', ok: P => { const s = kidN(P, 1), m = mateOf(P, s), c = m ? kidsOf(P, s.id) : []; return !!m && !m.aff && c.length === 2 && c.every(q => shape(q, 'f', true)); }, hint: P => { const s = kidN(P, 1), m = mateOf(P, s); if (!m) return 'حدد سلوى ثم أضف قرينا.'; if (m.aff) return 'باسم لا تظهر عليه الصفة.'; const c = kidsOf(P, s.id); return c.length < 2 || c.some(q => q.sex !== 'f') ? 'لسلوى وباسم ابنتان.' : 'ظلل روان وإسراء.'; } }
    ], done: 'اكتملت ثلاثة أجيال. تظهر الصفة في كل جيل، وهذا يرجح السيادة. ولو كانت متنحية لوجب أن تكون سميرة وباسم حاملين معا.' }
  ];
  /* أول خطوة لم تتحقق: الخطوات السابقة يجب أن تبقى صحيحة */
  const buildStep = (i, P) => { const s = BUILD[i].steps, k = s.findIndex(q => !q.ok(P)); return k < 0 ? s.length : k; };
  function salim(P) { const o = {}, put = (p, n) => { if (p) o[p.id] = n; }; put(P[0], 'محمود'); put(P[1], 'سميرة'); if (buildStep(2, P) < 2) return o; ['زياد', 'سلوى', 'عادل'].forEach((n, i) => put(kidN(P, i), n)); const z = kidN(P, 0), s = kidN(P, 1); put(mateOf(P, z), 'منى'); put(mateOf(P, s), 'باسم'); if (z.mate) put(kidsOf(P, z.id)[0], 'رقية'); if (s.mate) kidsOf(P, s.id).slice(0, 2).forEach((q, i) => put(q, ['روان', 'إسراء'][i])); return o; }

  /* حالات التحليل */
  const CASES = [
    { short: 'تاي - ساكس', mode: 'rec', page: 236, intro: 'مخطط على نمط الشكل 9-2: مرض تاي - ساكس (ص 236).', people: [person(1, 'm', 0, null, { mate: 2 }), person(2, 'f', 0, null, { mate: 1 }), person(3, 'f', 0, [1, 2]), person(4, 'm', 0, [1, 2]), person(5, 'm', 1, [1, 2]), person(6, 'f', 0, [1, 2])], ask: [1, 5, 6], pattern: true, chance: true },
    { short: 'ثني اللسان', mode: 'dom', page: 238, intro: 'أبوان يستطيعان ثني اللسان. المظلل يستطيع (سؤال 4، ص 238).', people: [person(1, 'm', 1, null, { mate: 2 }), person(2, 'f', 1, null, { mate: 1 }), person(3, 'f', 1, [1, 2]), person(4, 'm', 0, [1, 2])], ask: [4, 2, 3], pattern: true },
    { short: 'تعدد الأصابع', mode: 'dom', page: 237, intro: 'مخطط على نمط الشكل 9-3: تعدد الأصابع صفة سائدة (ص 236).', people: [person(1, 'm', 0, null, { mate: 2 }), person(2, 'f', 1, null, { mate: 1 }), person(4, 'f', 1, [1, 2], { mate: 3 }), person(3, 'm', 0, null, { mate: 4, first: true }), person(5, 'm', 0, [1, 2]), person(6, 'f', 0, [1, 2]), person(7, 'm', 1, [1, 2]), person(8, 'm', 0, [1, 2], { mate: 9 }), person(9, 'f', 0, null, { mate: 8 }), person(10, 'f', 0, [3, 4]), person(11, 'm', 0, [8, 9])], ask: [2, 4, 11], pattern: false }
  ];
  const TRUE_FOR = (c, id) => geno(solve(c.people, c.mode)[id]);
  const PICKS = ['AA', 'Aa', 'aa', A_];
  function patternPick(c, mode) {
    if (mode === c.mode) return { ok: true, text: (mode === 'rec' ? 'متنحية' : 'سائدة') + ' صحيح. أي طفل يثبت ذلك؟' };
    return { ok: false, text: mode === 'dom' ? 'لو كانت سائدة لكفى جين واحد لتظهر، فكيف يحملها طفل ولا تظهر على أحد أبويه؟' : 'لو كانت متنحية لكان الأبوان aa، فكيف ينجبان طفلا لا تظهر عليه؟' };
  }
  function proofPick(c, id) {
    const k = proof(c.people, c.mode), p = by(c.people, id), N = names(c.people); if (k.id === id) return { ok: true, text: 'نعم، ' + N[id] + ' يخالف أبويه معا. ' + (c.mode === 'rec' ? 'أخذ جينا متنحيا من كل أب.' : 'أخذ a من كل أب، فكلاهما Aa.') };
    return { ok: false, text: p.par ? N[id] + ' يشبه أبويه في الصفة، فلا يحسم شيئا. ابحث عمن يخالفهما.' : 'هذا أحد الأبوين. ابحث في الأبناء.' };
  }
  function genoPick(c, id, pick) {
    const P = c.people, p = by(P, id), N = names(P), right = TRUE_FOR(c, id), kid = kidsOf(P, id).find(k => TRUE_FOR(c, k.id) === 'aa'), dad = p.par && p.par.find(q => TRUE_FOR(c, q) === 'aa'), sees = c.mode === 'dom' ? p.aff : !p.aff;
    if (pick === right) return { ok: true, text: N[id] + ' طرازه ' + (right === A_ ? SHOWN + ': ' : right + ': ') + (right === 'aa' ? 'المتنحية لا تظهر إلا مع جينين متماثلين.' : right === A_ ? 'قد يكون AA أو Aa، ولا يوجد في المخطط ما يحسم.' : kid ? 'له طفل aa أخذ منه a.' : 'أحد أبويه aa فورث منه a.') };
    if (!sees) return { ok: false, text: N[id] + (c.mode === 'dom' ? ' لا تظهر عليه الصفة السائدة، فهل يحمل A؟' : ' تظهر عليه الصفة المتنحية، فكم نسخة من a يحمل؟') };
    if (pick === 'aa') return { ok: false, text: c.mode === 'dom' ? 'الصفة السائدة تظهر عليه، فلديه A واحد على الأقل.' : 'هو سليم من صفة متنحية، فلديه A واحد على الأقل.' };
    if (right === A_) return { ok: false, text: 'يناسبه ' + pick + '، لكن هل ينفي المخطط الطراز الآخر؟ لا أبناء له يكشفون جينه الثاني.' };
    return { ok: false, text: kid ? 'انظر إلى الطفل ' + N[kid.id] + ': طرازه aa، فمن أين أخذ الجينين؟' : 'انظر إلى ' + N[dad] + ': طرازه aa، فماذا يورث حتما؟' };
  }
  const CHANCES = ['0', '1/4', '1/2', '3/4'];
  const chancePick = v => v === '1/4' ? { ok: true, text: 'من Aa × Aa مربع واحد من أربعة aa. وهكذا يتوقع المستشار الوراثي (ص 237–238).' } : { ok: false, text: 'ارسم مربع Aa × Aa: كم مربعا من الأربعة يكون aa؟' };

  /* ---------- 2) تلقيح من زوج جينات واحد (مربع 2 × 2) ---------- */
  const cells = (f, m, join) => [].concat(...m.map(r => f.map(c => join(c, r))));
  const kinds = l => l.filter((x, i, A) => A.indexOf(x) === i);
  const count = (l, k) => l.filter(x => x === k).length;
  /* السيادة غير التامة: شب الليل */
  const fl = { alleles: g => g.split(''), join: (c, r) => [c, r].sort().join(''), look: g => ({ RR: 'أحمر', Rr: 'وردي', rr: 'أبيض' })[g] };
  const field = (f, m) => cells(fl.alleles(f), fl.alleles(m), fl.join);
  const tellField = (f, m) => { const l = field(f, m).map(fl.look); return kinds(['أحمر', 'وردي', 'أبيض'].filter(k => l.includes(k))).map(k => count(l, k) + ' من 4 ' + k).join('، '); };
  const pinkQ = (f, m) => { const l = field(f, m); return [count(l, 'RR'), count(l, 'Rr'), count(l, 'rr')].join(':'); };
  const FLOWER = [
    { short: 'وردي كله', ask: 'ازرع حقلا كل أزهاره وردية.', test: (f, m) => pinkQ(f, m) === '0:4:0', hint: (f, m) => f === m && f !== 'Rr' ? 'الأبوان متماثلان في اللون، فلا يظهر لون وسط. من أين يأتي R، ومن أين يأتي r؟' : 'الوردي Rr: يحتاج كل ابن إلى R من أب وr من الآخر. أي أبوين يضمنان ذلك دائما؟', done: 'RR مع rr يعطي Rr دائما: لون وسط بين الأبوين، لا أحمر ولا أبيض (ص 239).' },
    { short: 'ثلاثة ألوان', ask: 'اجعل الألوان الثلاثة تظهر في الأبناء.', test: (f, m) => pinkQ(f, m) === '1:2:1', hint: () => 'يحتاج الأحمر RR إلى R من كل أب، والأبيض rr إلى r من كل أب. فماذا يحمل كل أب؟', done: 'وردي مع وردي يعطي أحمر ووردي وأبيض بنسبة 1:2:1 (ص 239).' },
    { short: 'وردي وأبيض', ask: 'سؤال الشكل 9-4: احصل على وردي وأبيض مناصفة.', test: (f, m) => pinkQ(f, m) === '0:2:2', hint: (f, m) => field(f, m).includes('RR') ? 'ظهر الأحمر. لا بد أن يخلو أحد الأبوين من R.' : 'لنصف الأبناء r من كلا الأبوين. فأي أبوين؟', done: 'وردي مع أبيض: نصف الأبناء Rr ونصفهم rr، ولا يظهر الأحمر.' }
  ];
  /* فصائل الدم */
  const ABO = ['IAIA', 'IAi', 'IBIB', 'IBi', 'IAIB', 'ii'], ab = { alleles: g => g.match(/I[AB]|i/g), join: (c, r) => [c, r].sort((a, b) => 'IAIBi'.indexOf(a) - 'IAIBi'.indexOf(b)).join('') };
  const blood = g => { const a = g.includes('IA'), b = g.includes('IB'); return a && b ? 'AB' : a ? 'A' : b ? 'B' : 'O'; };
  const kidsABO = (f, m) => cells(ab.alleles(f), ab.alleles(m), ab.join), types = (f, m) => ['A', 'B', 'AB', 'O'].filter(t => kidsABO(f, m).map(blood).includes(t));
  const BLOOD = [
    { short: 'عائلة ص 248', ask: 'الأب فصيلته A والأم B، وأبناؤهما: AB وO وB. ما طراز كل أب؟', test: (f, m) => blood(f) === 'A' && blood(m) === 'B' && ['AB', 'O', 'B'].every(t => types(f, m).includes(t)),
      hint: (f, m) => blood(f) !== 'A' ? 'فصيلة الأب في المسألة A، وهذا الأب ' + blood(f) + '.' : blood(m) !== 'B' ? 'فصيلة الأم في المسألة B، وهذه الأم ' + blood(m) + '.' : 'لم تظهر الفصيلة ' + ['O', 'B', 'AB'].find(t => !types(f, m).includes(t)) + '. الابن O طرازه ii، فمن أين أخذ الجينين؟', done: 'الابنة O طرازها ii، فأخذت i من كل أب: الأب IAi والأم IBi.' },
    { short: 'كلهم AB', ask: 'اجعل كل الأبناء AB، من أبوين ليس أي منهما AB.', test: (f, m) => types(f, m).join() === 'AB' && blood(f) !== 'AB' && blood(m) !== 'AB', hint: (f, m) => blood(f) === 'AB' || blood(m) === 'AB' ? 'أب فصيلته AB مخالف للشرط.' : 'يحتاج كل ابن إلى IA من أب وIB من الآخر. ماذا لو حمل أحدهما i؟', done: 'IA وIB يظهران معا على الخلية نفسها، فلا يخفي أحدهما الآخر: سيادة مشتركة (ص 241).' },
    { short: 'لا يشبهونهما', ask: 'اجعل الأبناء فصيلتين، وليس فيهم من يشبه فصيلة أحد أبويه.', test: (f, m) => types(f, m).length === 2 && !types(f, m).includes(blood(f)) && !types(f, m).includes(blood(m)), hint: (f, m) => { const t = types(f, m); return t.includes(blood(f)) || t.includes(blood(m)) ? 'ما زال في الأبناء من فصيلته ' + (t.includes(blood(f)) ? blood(f) : blood(m)) + ' كأحد أبويه.' : 'الأبناء فصيلة واحدة. اجعل أحد الأبوين يعطي جينين مختلفين.'; }, done: 'AB مع O: يأخذ كل ابن i من أب، وIA أو IB من الآخر، فالأبناء A أو B فقط.' }
  ];
  /* عمى اللونين: B سليم وb مصاب على X. مشيج الأب XB أو Xb أو Y */
  const VF = ['XBY', 'XbY'], VM = ['XBXB', 'XBXb', 'XbXb'], vi = { alleles: g => g.match(/X[Bb]|Y/g), join: (c, r) => c === 'Y' ? r + 'Y' : [c, r].sort().join('') };
  const male = g => g.includes('Y'), blind = g => male(g) ? g[1] === 'b' : g === 'XbXb', carrier = g => g === 'XBXb';
  const kidsV = (f, m) => cells(vi.alleles(f), vi.alleles(m), vi.join);
  const sayV = g => male(g) ? (blind(g) ? 'ذكر مصاب' : 'ذكر سليم') : blind(g) ? 'أنثى مصابة' : carrier(g) ? 'أنثى حاملة' : 'أنثى سليمة';
  const VISION = [
    { short: 'ابن', ask: 'الشكل 9-12: أبوان يريان الألوان، ومع ذلك يمكن أن يصاب ابنهما. من هما؟', test: (f, m) => !blind(f) && !blind(m) && kidsV(f, m).some(blind), hint: (f, m) => blind(f) || blind(m) ? 'أحد الأبوين مصاب. المطلوب أن يريا الألوان.' : 'لا يوجد b عند أي من الأبوين. من منهما يستطيع أن يحمله دون أن يظهر؟', done: 'الأم حاملة. الابن الذي يأخذ منها Xb يصاب، لأن Y لا يحمل جينا يمنع ظهوره (ص 245).' },
    { short: 'ابنة', ask: 'اجعل إصابة ابنة ممكنة.', test: (f, m) => kidsV(f, m).some(g => !male(g) && blind(g)), hint: (f, m) => !blind(f) ? 'تأخذ الابنة X من أبيها دائما. أبوها هنا يعطيها XB.' : 'أخذت الابنة Xb من أبيها. من يعطيها Xb الثاني؟', done: 'تحتاج الابنة إلى Xb من الأب وXb من الأم معا، ولذلك تندر الصفة في الإناث (ص 245).' },
    { short: 'أب', ask: 'سؤال ص 248: الأب مصاب، وكل أبنائه يرون الألوان.', test: (f, m) => blind(f) && !kidsV(f, m).some(blind), hint: (f, m) => !blind(f) ? 'المطلوب أب مصاب.' : 'ظهر ابن مصاب، وقد أخذ Xb من أمه. ما طراز الأم التي لا تعطيه؟', done: 'الذكر يأخذ من أبيه Y لا X، فكل الأبناء الذكور سليمون، وكل البنات حاملات.' },
    { short: 'السبب', ask: 'لماذا يصاب الذكور أكثر من الإناث؟', opts: [{ label: 'للذكر X واحد', ok: true, text: 'جين متنح واحد يكفي ليظهر، أما الأنثى فلها X ثان يمنع ظهوره غالبا (ص 245).' }, { label: 'الجين على Y', text: 'لو كان على Y لأخذه كل ابن من أبيه. في الشكل: الابن أخذ Xb من أمه.' }, { label: 'الجين سائد', text: 'لو كان سائدا لظهر على الأم الحاملة XBXb، وهي ترى الألوان.' }] }
  ];
  /* مهمة تلقيح: النتيجة ونصها */
  const crossTry = (goal, f, m) => goal.test(f, m) ? { ok: true, text: goal.done } : { ok: false, text: goal.hint(f, m) };

  /* ---------- 3) تفوق الجينات: E يسمح بالصبغة، وB يحدد درجتها ---------- */
  const coat = g => !g.slice(0, 2).includes('E') ? 'أصفر' : g.slice(2).includes('B') ? 'أسود' : 'بني';
  const dogOf = s => [s[0], s[1]].sort().join('') + [s[2], s[3]].sort().join('');
  const COATS = { 'أسود': ['EEBB', 'EEBb', 'EeBB', 'EeBb'], 'بني': ['EEbb', 'Eebb'], 'أصفر': ['eeBB', 'eeBb', 'eebb'] };
  const DOG = [
    { short: 'فرو أسود', ask: 'غير الجينات حتى يصبح فرو الكلب أسود.', test: found => found.some(g => coat(g) === 'أسود'), done: 'E يسمح بترسيب الصبغة الغامقة، وB يجعلها سوداء (ص 242).' },
    { short: 'فرو بني', ask: 'اجعل الفرو بنيا بلون الشوكولاتة.', test: found => found.some(g => coat(g) === 'بني'), done: 'الصبغة موجودة بفضل E، لكن bb يجعلها بنية (ص 243).' },
    { short: 'كل الأصفر', ask: 'اجمع الطرز الثلاثة التي تعطي فروا أصفر.', test: found => COATS['أصفر'].every(g => found.includes(g)), done: 'الطرز الثلاثة صفراء مهما كان B: الجين e يخفي أثره، وهذا هو تفوق الجينات (ص 243).' },
    { short: 'لغز', ask: 'كلبان أسودان أنجبا جروا أصفر. ما طرازهما في زوج E؟', opts: [{ label: 'EE × EE', ltr: 1, text: 'كل جرو يأخذ E، فلا يظهر الأصفر أبدا.' }, { label: 'Ee × Ee', ltr: 1, ok: true, text: 'الجرو الأصفر ee أخذ e من كل أب، والأبوان أسودان لأن لكل منهما E واحدا.' }, { label: 'EE × Ee', ltr: 1, text: 'يعطي أحد الأبوين E دائما، فلا يجتمع ee.' }] }
  ];
  function dogSays(g) { const c = coat(g); return 'الطراز ' + g + ' فروه ' + c + '. ' + (c === 'أصفر' ? 'لا يوجد E، فلا تترسب صبغة غامقة' + (g[2] === 'B' ? '، وB موجود لكن أثره مخفي.' : '.') : 'الجين E يرسب الصبغة، و' + (c === 'أسود' ? 'B يجعلها سوداء.' : 'bb يجعلها بنية.')); }

  /* ---------- 4) الصفات المتعددة الجينات ---------- */
  const dose = g => g.filter(Boolean).length;
  const spell = g => ['Aa', 'Bb', 'Cc'].slice(0, g.length / 2).map((p, i) => [g[2 * i], g[2 * i + 1]].sort((a, b) => b - a).map(v => v ? p[0] : p[1]).join('')).join('');
  /* طفل من أبوين غير متماثلي الجينات في كل الأزواج: كل جين سائد باحتمال النصف */
  const brood = (pairsN, n, rand) => { const c = Array(2 * pairsN + 1).fill(0); for (let i = 0; i < n; i++) { let d = 0; for (let k = 0; k < 2 * pairsN; k++) if (rand() < 0.5) d++; c[d]++; } return c; };
  const ways = pairsN => { const c = Array(2 * pairsN + 1).fill(0); (function go(i, d) { if (i === pairsN) { c[d]++; return; } [0, 1, 2].forEach(k => go(i + 1, d + k)); })(0, 0); return c; };
  const BELL_N = 300;
  const bellPick = (i, bins) => { const mid = (bins - 1) / 2, k = i === 'mid' ? mid : i; return k === mid ? { ok: true, text: 'أعلى عمود في الوسط، والدرجات القصوى أقل ظهورا: منحنى يشبه الجرس (ص 246).' } : { ok: false, text: 'لا توجد لهذه الدرجة إلا طريقة واحدة لجمع الجينات. انظر إلى أعلى عمود.' }; };

  const LOGIC = { by, kidsOf, person, start, generation, layout, names, sorted, MAXW, MAXK, canMate, canChild, addMate, addChild, drop, mark, solve, geno, proof, verdict, BUILD, buildStep, salim, CASES, TRUE_FOR, PICKS, patternPick, proofPick, genoPick, CHANCES, chancePick, cells, kinds, field, pinkQ, tellField, fl, FLOWER, ABO, ab, blood, kidsABO, types, BLOOD, VF, VM, vi, male, blind, carrier, kidsV, sayV, VISION, crossTry, coat, dogOf, COATS, DOG, dogSays, dose, spell, brood, ways, BELL_N, bellPick };
  if (typeof module !== 'undefined' && module.exports) module.exports = LOGIC;
  if (typeof window === 'undefined' || !window.BioLabs22) return;

  /* ===================== أدوات الرسم ===================== */
  const TAU = Math.PI * 2, { sin, cos } = Math;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const hex = c => '#' + c.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
  const blend = (a, b, k) => { const p = rgb(a), q = rgb(b); return hex(p.map((v, i) => mix(v, q[i], k))); };
  const tone = (h, k, a) => 'rgba(' + rgb(h).map(v => Math.round(clamp(k > 0 ? mix(v, 255, k) : v * (1 + k), 0, 255))).join(',') + ',' + (a === undefined ? 1 : a) + ')';
  const wide = b => { b.style.flex = '1 1 0'; return b; };
  const ltr = b => { b.style.direction = 'ltr'; b.style.fontSize = '1rem'; return b; };
  const ease = (K, v, to, dt, rate) => K.reduced() ? to : dt ? Math.abs(to - v) < 0.002 ? to : v + (to - v) * (1 - Math.exp(-dt * (rate || 5))) : v;
  const isDark = C => C.theme === 'dark';
  const oval = (g, x, y, rx, ry, rot) => { g.beginPath(); g.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot || 0, 0, TAU); };
  function round(g, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  const radial = (g, x, y, r, stops, fx, fy) => { const q = g.createRadialGradient(fx === undefined ? x : fx, fy === undefined ? y : fy, r * 0.05, x, y, r); stops.forEach(s => q.addColorStop(s[0], s[1])); return q; };
  const linear = (g, x0, y0, x1, y1, stops) => { const q = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(s => q.addColorStop(s[0], s[1])); return q; };
  const motes = (g, w, h, t, C, col) => { for (let i = 0; i < 8; i++) { const x = ((i * 0.618 + 0.1) % 1) * w, y = ((i * 0.377 + 0.12) % 1) * h, r = 34 + (i % 3) * 18; g.fillStyle = radial(g, x, y, r, [[0, tone(col, 0.1, isDark(C) ? 0.15 : 0.13)], [1, tone(col, 0, 0)]]); g.beginPath(); g.arc(x + 4 * sin(t * 0.2 + i), y, r, 0, TAU); g.fill(); } };
  const chip = (g, K, C, s, x, y, col, o) => { o = o || {}; const sz = o.size || 11.5; g.save(); g.font = '700 ' + sz + 'px ' + K.FONT; const tw = Math.min(g.measureText(s).width, o.max || 220) + 14, cx = clamp(x, tw / 2 + 3, (o.w || 1e4) - tw / 2 - 3); g.globalAlpha *= o.a === undefined ? 1 : clamp(o.a, 0, 1); g.fillStyle = isDark(C) ? 'rgba(4,20,28,.82)' : 'rgba(255,255,255,.92)'; g.strokeStyle = tone(col, 0, 0.9); g.lineWidth = 1.2; round(g, cx - tw / 2, y - sz * 0.88, tw, sz * 1.76, 8); g.fill(); g.stroke(); K.text(g, s, cx, y + 0.5, { size: sz, color: C.ink, max: tw - 12 }); g.restore(); };
  /* رموز الجينات تكتب من اليسار، وA وB في IA وXB علويان */
  function gene(g, K, s, x, y, size, col, halo) {
    g.save(); g.direction = 'ltr'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const parts = []; for (let i = 0; i < s.length; i++) { const up = i > 0 && ((s[i - 1] === 'I' && /[AB]/.test(s[i])) || (s[i - 1] === 'X' && /[Bb]/.test(s[i]))); parts.push([s[i], up]); }
    const font = up => '800 ' + (up ? size * 0.68 : size) + 'px ' + K.FONT; let w = 0; parts.forEach(p => { g.font = font(p[1]); p.push(g.measureText(p[0]).width + (p[1] ? 1 : 0)); w += p[2]; });
    [1, 0].forEach(pass => { let cx = x - w / 2; parts.forEach(p => { g.font = font(p[1]); const yy = y - (p[1] ? size * 0.34 : 0); if (pass) { if (halo) { g.strokeStyle = halo; g.lineWidth = size * 0.28; g.strokeText(p[0], cx, yy); } } else { g.fillStyle = col; g.fillText(p[0], cx, yy); } cx += p[2]; }); }); g.restore(); return w;
  }
  const halo = C => isDark(C) ? 'rgba(4,18,26,.85)' : 'rgba(255,255,255,.95)';
  function tile(g, x, y, w, h, C, o) {
    const dk = isDark(C); g.save(); round(g, x, y, w, h, 12); g.fillStyle = linear(g, x, y, x, y + h, [[0, dk ? 'rgba(2,12,18,.6)' : 'rgba(255,255,255,.95)'], [1, dk ? 'rgba(80,140,160,.17)' : 'rgba(205,226,228,.75)']]); g.fill();
    if (o.wash) { g.fillStyle = radial(g, x + w / 2, y + h * 0.45, w * 0.8, [[0, tone(o.wash, 0.1, 0.36 * o.k)], [1, tone(o.wash, 0, 0.05 * o.k)]]); g.fill(); }
    g.lineWidth = o.lit ? 2.4 : 1.1; g.strokeStyle = o.lit ? tone(o.litCol || o.wash, 0.1) : C.line; g.stroke(); g.restore();
  }
  /* كروموسوم مظلل بخصر عند السنترومير وشريط عند موقع الجين */
  function chromo(g, x, y, len, wd, col, o) {
    o = o || {}; const cz = o.cen === undefined ? -0.12 : o.cen, L = len / 2, W = wd / 2, cy = cz * len; g.save(); g.translate(x, y); g.rotate(o.rot || 0); if (o.a !== undefined) g.globalAlpha *= clamp(o.a, 0, 1);
    const path = () => { g.beginPath(); g.moveTo(-W, -L + W); g.arc(0, -L + W, W, Math.PI, 0); g.lineTo(W, cy - W * 1.3); g.quadraticCurveTo(W * 0.35, cy, W, cy + W * 1.3); g.lineTo(W, L - W); g.arc(0, L - W, W, 0, Math.PI); g.lineTo(-W, cy + W * 1.3); g.quadraticCurveTo(-W * 0.35, cy, -W, cy - W * 1.3); g.closePath(); };
    if (o.glow) { g.shadowColor = tone(col, 0.3, o.glow); g.shadowBlur = wd * 1.3; } else { g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = wd * 0.5; g.shadowOffsetY = wd * 0.15; }
    path(); g.fillStyle = linear(g, -W, 0, W, 0, [[0, tone(col, -0.45)], [0.32, tone(col, 0.38)], [0.62, col], [1, tone(col, -0.5)]]); g.fill(); g.shadowColor = 'transparent';
    g.save(); path(); g.clip(); for (let i = 0; i < 5; i++) { g.fillStyle = tone(col, -0.6, 0.26); g.fillRect(-W, -L + len * (0.1 + 0.19 * i), wd, len * (0.04 + 0.03 * (i % 2))); }
    if (o.at !== undefined) { const b = o.at * len, h = Math.max(5, wd * 0.62), m = o.mark || '#ffffff'; g.fillStyle = linear(g, -W, 0, W, 0, [[0, tone(m, -0.25)], [0.35, tone(m, 0.55)], [1, tone(m, -0.3)]]); g.fillRect(-W, b - h / 2, wd, h); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-W, b - h / 2 - 1, wd, 1); g.fillRect(-W, b + h / 2, wd, 1); }
    g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(-W * 0.6, -L + W, W * 0.32, len - wd); g.restore(); g.restore();
  }
  /* رأس وكتفان بلا ملامح: طفل بشعر قصير أو فتاة بحجاب */
  function bust(g, x, y, s, o) {
    const skin = o.skin || '#d9a679', cloth = o.cloth || (o.girl ? '#8f6bd0' : '#3f8fc4'), R = s; g.save(); g.translate(x, y); if (o.a !== undefined) g.globalAlpha *= clamp(o.a, 0, 1);
    const body = () => { g.beginPath(); g.moveTo(-R * 1.25, R * 1.75); g.bezierCurveTo(-R * 1.25, R * 0.95, -R * 0.62, R * 0.82, 0, R * 0.8); g.bezierCurveTo(R * 0.62, R * 0.82, R * 1.25, R * 0.95, R * 1.25, R * 1.75); g.closePath(); };
    g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = R * 0.3; g.shadowOffsetY = R * 0.08; body(); g.fillStyle = linear(g, -R, 0, R, R, [[0, tone(cloth, 0.3)], [0.5, cloth], [1, tone(cloth, -0.4)]]); g.fill(); g.shadowColor = 'transparent';
    if (o.girl) {
      const veil = tone(cloth, 0.12), v = () => { g.beginPath(); g.moveTo(0, -R * 1.02); g.bezierCurveTo(R * 0.98, -R * 1.02, R * 0.96, R * 0.15, R * 0.78, R * 0.7); g.bezierCurveTo(R * 0.6, R * 1.25, -R * 0.6, R * 1.25, -R * 0.78, R * 0.7); g.bezierCurveTo(-R * 0.96, R * 0.15, -R * 0.98, -R * 1.02, 0, -R * 1.02); g.closePath(); };
      v(); g.fillStyle = radial(g, 0, 0, R * 1.4, [[0, tone(cloth, 0.55)], [0.5, veil], [1, tone(cloth, -0.42)]], -R * 0.35, -R * 0.6); g.fill(); g.strokeStyle = tone(cloth, -0.35, 0.6); g.lineWidth = R * 0.05; g.beginPath(); g.moveTo(-R * 0.62, R * 0.55); g.quadraticCurveTo(0, R * 1.05, R * 0.66, R * 0.42); g.stroke();
      oval(g, 0, -R * 0.12, R * 0.55, R * 0.66); g.fillStyle = radial(g, 0, -R * 0.1, R * 0.8, [[0, tone(skin, 0.28)], [0.6, skin], [1, tone(skin, -0.25)]], -R * 0.18, -R * 0.35); g.fill();
    } else {
      round(g, -R * 0.24, R * 0.4, R * 0.48, R * 0.6, R * 0.2); g.fillStyle = tone(skin, -0.22); g.fill(); [-1, 1].forEach(q => { oval(g, q * R * 0.66, -R * 0.08, R * 0.13, R * 0.2); g.fillStyle = tone(skin, -0.15); g.fill(); });
      oval(g, 0, -R * 0.12, R * 0.65, R * 0.78); g.fillStyle = radial(g, 0, -R * 0.1, R * 0.95, [[0, tone(skin, 0.28)], [0.6, skin], [1, tone(skin, -0.25)]], -R * 0.2, -R * 0.35); g.fill();
      g.beginPath(); g.moveTo(-R * 0.7, -R * 0.16); g.bezierCurveTo(-R * 0.86, -R * 1.18, R * 0.86, -R * 1.18, R * 0.7, -R * 0.16); g.bezierCurveTo(R * 0.58, -R * 0.55, R * 0.2, -R * 0.62, -R * 0.12, -R * 0.52); g.bezierCurveTo(-R * 0.4, -R * 0.45, -R * 0.62, -R * 0.4, -R * 0.7, -R * 0.16); g.closePath(); g.fillStyle = linear(g, 0, -R, 0, -R * 0.1, [[0, '#5a4636'], [1, '#231a14']]); g.fill();
    }
    g.restore();
  }

  /* شريط خطوات ومهمات */
  function quests(K, box, labels) {
    const r = K.row(box); r.setAttribute('role', 'list'); r.setAttribute('aria-label', 'المهمات');
    const cs = labels.map(() => r.appendChild(K.h('span', { role: 'listitem', class: 'lab22-sketch', style: 'flex:1 1 auto;text-align:center;font-size:.78rem;padding:4px 7px;border-radius:10px' })));
    const show = (done, now) => cs.forEach((c, i) => { const d = done[i]; c.textContent = (d ? '✓ ' : i + 1 + ' ') + labels[i]; c.style.color = d ? 'var(--ui-ok)' : i === now ? 'var(--ui-text)' : ''; c.style.borderColor = d || i === now ? 'var(--ui-ok)' : ''; c.style.borderStyle = d || i === now ? 'solid' : ''; }); show([]); return show;
  }
  /* منطقة أزرار تتبدل مع الخطوة، والتركيز يبقى داخلها */
  function panel(K, box) { const p = box.appendChild(K.h('div', { class: 'lab22-box', style: 'gap:8px' })); return fn => { const had = p.contains(document.activeElement); p.textContent = ''; fn(p); if (had) { const b = p.querySelector('button:not(:disabled),input'); if (b) b.focus({ preventScroll: true }); } }; }
  const prompt = (K, box) => box.appendChild(K.h('span', { class: 'lab22-label', style: 'margin:0;font-size:.92rem', 'aria-live': 'polite' }));
  /* نص الجين على زر: الحرف العلوي عنصر sup */
  function geneLabel(K, b, s) { b.textContent = ''; b.style.direction = 'ltr'; b.style.fontSize = '1rem'; b.setAttribute('aria-label', s); s.split('').forEach((c, i) => { const up = i && ((s[i - 1] === 'I' && /[AB]/.test(c)) || (s[i - 1] === 'X' && /[Bb]/.test(c))); b.appendChild(up ? K.h('sup', { style: 'font-size:.72em;line-height:0', text: c }) : document.createTextNode(c)); }); return b; }

  /* ===================== 9-1: رسم المخطط ===================== */
  const TRAIT = '#8a2fb8', PEARL = '#cfe3ea', LINK = '#7fb2c4';
  /* رمز فرد: مربع أو كرة زجاجية، مظلل أو نصف مظلل */
  function symbol(g, C, x, y, r, p, fill, half) {
    const dk = isDark(C), shape = q => { if (p.sex === 'm') round(g, x - r * q * 0.93, y - r * q * 0.93, r * q * 1.86, r * q * 1.86, r * 0.26 * q); else oval(g, x, y, r * q, r * q); };
    const paint = col => { g.fillStyle = p.sex === 'm' ? linear(g, x - r, y - r, x + r * 0.7, y + r, [[0, tone(col, 0.5)], [0.35, tone(col, 0.12)], [0.7, col], [1, tone(col, -0.42)]]) : radial(g, x, y, r * 1.08, [[0, tone(col, 0.65)], [0.45, tone(col, 0.1)], [0.8, tone(col, -0.12)], [1, tone(col, -0.45)]], x - r * 0.36, y - r * 0.42); };
    g.save(); g.shadowColor = dk ? 'rgba(0,0,0,.55)' : 'rgba(20,60,70,.35)'; g.shadowBlur = r * 0.5; g.shadowOffsetY = r * 0.18; shape(1); paint(PEARL); g.fill(); g.restore();
    if (half > 0.01) { g.save(); shape(1); g.clip(); g.beginPath(); g.rect(x - r, y + r - 2 * r * half, r, 2 * r * half); g.clip(); shape(1); paint(TRAIT); g.fill(); g.restore(); g.save(); g.globalAlpha *= half; g.strokeStyle = tone(TRAIT, -0.3, 0.7); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y - r * 0.93); g.lineTo(x, y + r * 0.93); g.stroke(); g.restore(); }
    if (fill > 0.01) { g.save(); shape(1); g.clip(); g.beginPath(); g.arc(x, y, r * 1.5 * fill, 0, TAU); g.clip(); shape(1); paint(TRAIT); g.fill(); g.restore(); }
    shape(1); g.strokeStyle = fill > 0.5 ? tone(TRAIT, dk ? 0.5 : -0.35) : dk ? tone(PEARL, 0.3) : tone('#4d7f90', -0.1); g.lineWidth = 1.5; g.stroke();
    g.save(); shape(0.94); g.clip(); g.fillStyle = 'rgba(255,255,255,.42)'; if (p.sex === 'm') { round(g, x - r * 0.72, y - r * 0.76, r * 1.1, r * 0.2, r * 0.1); g.fill(); } else { oval(g, x - r * 0.3, y - r * 0.58, r * 0.36, r * 0.15, -0.4); g.fill(); } g.restore();
  }
  function link(g, C, pts, on, t) {
    const path = () => { g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); }; g.save(); g.lineJoin = g.lineCap = 'round'; path(); g.strokeStyle = tone(LINK, isDark(C) ? -0.55 : -0.45, isDark(C) ? 0.9 : 0.55); g.lineWidth = 4.6; g.stroke(); path(); g.strokeStyle = tone(LINK, isDark(C) ? 0.15 : 0.05); g.lineWidth = 2.2; g.stroke();
    if (on > 0.02) { path(); g.globalAlpha *= on; g.strokeStyle = '#f5b52e'; g.lineWidth = 3; g.setLineDash([9, 7]); g.lineDashOffset = -t * 22; g.shadowColor = 'rgba(245,181,46,.8)'; g.shadowBlur = 8; g.stroke(); } g.restore();
  }
  /* لوحة مخطط سلالة: opt() يعيد {P, sel, proof:id, label(p), name(p), hot} */
  function tree(K, box, H, opt, onPick) {
    const S = {}; let cv = null, k = 0, spots = {}, R = 20;
    function draw(g, w, h, t, dt, C) {
      const o = opt(); if (!o) return; const P = o.P, l = layout(P), N = names(P), T = (s, x, y, q) => K.text(g, s, x, y, Object.assign({ size: 11.5, color: C.ink }, q || {}));
      motes(g, w, h, t, C, TRAIT); const padR = 30, u = Math.min(78, (w - padR - 10) / l.total), gap = l.gens === 3 ? (h - 92) / 2 : l.gens === 2 ? (h - 130) : 0, y0 = l.gens === 3 ? 38 : l.gens === 2 ? 62 : h / 2 - 12, left = (w - padR - u * l.total) / 2; R = Math.min(l.gens === 3 ? 21 : 25, u * 0.38);
      const X = id => w - padR - left - l.pos[id].x * u, Y = id => y0 + (l.pos[id].g - 1) * gap;
      P.forEach(p => { const s = S[p.id] || (S[p.id] = { x: X(p.id), y: Y(p.id), a: K.reduced() ? 1 : 0, f: +p.aff, h: +p.car }); s.live = 1; s.x = ease(K, s.x, X(p.id), dt, 8); s.y = ease(K, s.y, Y(p.id), dt, 8); s.a = ease(K, s.a, 1, dt, 7); s.f = ease(K, s.f, p.aff ? 1 : 0, dt, 7); s.h = ease(K, s.h, p.car ? 1 : 0, dt, 7); });
      Object.keys(S).forEach(id => { if (!S[id].live) delete S[id]; else S[id].live = 0; }); spots = S; k = ease(K, k, o.proof ? 1 : 0, dt, 5);
      /* الأجيال */
      for (let i = 1; i <= l.gens; i++) { const y = y0 + (i - 1) * gap; g.fillStyle = linear(g, w, 0, 0, 0, [[0, tone(LINK, 0, isDark(C) ? 0.16 : 0.2)], [1, tone(LINK, 0, 0.02)]]); round(g, 6, y - R - 9, w - 12, 2 * R + 34, 12); g.fill(); T(ROMAN[i], w - 17, y, { size: 14, weight: 800, color: C.muted }); }
      /* الروابط */
      const pf = o.proof && by(P, o.proof), on = p => pf && pf.par ? (p.id === pf.id || pf.par.includes(p.id)) : false;
      P.filter(p => p.mate && p.id < p.mate).forEach(p => {
        const a = S[p.id], b = S[p.mate], c = kidsOf(P, p.id), mx = (a.x + b.x) / 2, hot = pf && c.includes(pf) ? k : 0; link(g, C, [[a.x, a.y], [b.x, b.y]], hot, t); if (!c.length) return;
        const top = Math.min(...c.map(q => S[q.id].y)) - R - 13; link(g, C, [[mx, a.y], [mx, top]], 0, t); c.forEach(q => { const s = S[q.id]; link(g, C, [[mx, top], [s.x, top], [s.x, s.y]], 0, t); }); if (hot) { const s = S[pf.id]; link(g, C, [[mx, a.y], [mx, top], [s.x, top], [s.x, s.y]], hot, t); }
      });
      P.forEach(p => {
        const s = S[p.id], r = R * (0.4 + 0.6 * smooth(s.a)) * (1 + 0.12 * sin(smooth(s.a) * Math.PI)); g.save(); g.globalAlpha *= clamp(s.a * 1.6, 0, 1);
        const sel = o.sel === p.id, ask = o.hot === p.id, q = on(p) ? k : 0; if (sel || ask || q > 0.02) { g.save(); g.globalAlpha *= sel || ask ? 1 : q; const pr = r + 6 + 1.4 * sin(t * 3.2), col = q > 0.02 || ask ? '#f5b52e' : '#35c6e0'; g.strokeStyle = col; g.lineWidth = 2.4; g.shadowColor = col; g.shadowBlur = 10; if (p.sex === 'm') round(g, s.x - pr, s.y - pr, 2 * pr, 2 * pr, 9); else oval(g, s.x, s.y, pr, pr); g.stroke(); g.restore(); }
        symbol(g, C, s.x, s.y, r, p, smooth(s.f), smooth(s.h));
        /* الرقم على الرمز، وتحته الاسم أو الطراز */
        T(N[p.id].replace(/I+/, ''), s.x, s.y + 1, { size: Math.max(12, r * 0.72), weight: 800, color: s.f > 0.5 ? '#ffffff' : '#12323c' });
        const lb = o.label && o.label(p), nm = o.name && o.name(p); if (lb) { const y = s.y + r + (sel || ask || q > 0.02 ? 19 : 13); round(g, s.x - 16, y - 10, 32, 20, 7); g.fillStyle = isDark(C) ? 'rgba(4,20,28,.86)' : 'rgba(255,255,255,.95)'; g.fill(); g.strokeStyle = ask ? '#f5b52e' : C.line; g.lineWidth = 1.2; g.stroke(); gene(g, K, lb, s.x, y + 1, 13.5, C.ink); }
        else if (nm) T(nm, s.x, s.y + r + 12, { size: 12, max: u - 2 }); g.restore();
      });
    }
    cv = K.canvas(box, { height: H, alt: '', draw: draw });
    if (onPick) { cv.el.style.cursor = 'pointer'; K.on(cv.el, 'click', e => { const b = cv.el.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let best = null, d = 40; Object.keys(spots).forEach(id => { const q = Math.hypot(spots[id].x - x, spots[id].y - y); if (q < d) { d = q; best = +id; } }); if (best) onPick(best); }); }
    return cv;
  }
  const describe = (P, p) => names(P)[p.id] + ' ' + (p.sex === 'm' ? 'ذكر' : 'أنثى') + ' ' + (p.aff ? (p.sex === 'm' ? 'تظهر عليه الصفة' : 'تظهر عليها الصفة') : p.car ? (p.sex === 'm' ? 'حامل' : 'حاملة') : 'بلا الصفة');
  const altOf = P => sorted(P).map(p => describe(P, p)).join('، ');
  /* مفتاح الرموز */
  function legend(K, box) {
    K.canvas(box, { height: 46, animate: false, alt: 'مفتاح الرموز: المربع ذكر، الدائرة أنثى، المظلل تظهر عليه الصفة، نصف المظلل حامل', draw: (g, w, h, t, dt, C) => { [['ذكر', 'm', 0, 0], ['أنثى', 'f', 0, 0], ['تظهر', 'f', 1, 0], ['حامل', 'm', 0, 1]].forEach((q, i) => { const s = w / 4, x = w - s * (i + 0.5) + 19; symbol(g, C, x, h / 2, 11, { sex: q[1] }, q[2], q[3]); K.text(g, q[0], x - 17, h / 2 + 1, { size: 12.5, align: 'right', color: C.ink }); }); } });
  }

  /* ===================== 9-1 التبويب 1: بناء المخطط ===================== */
  function buildTab(box, K) {
    let ready = false, gi = 0, P = start(), sel = 1, step = 0, view = '', fin = false, cv = null; const done = [0, 0, 0];
    const show = quests(K, box, BUILD.map(b => b.short)), story = box.appendChild(K.h('p', { class: 'lab22-goal', style: 'color:var(--ui-text);font-weight:700' })), ask = prompt(K, box); legend(K, box);
    cv = tree(K, box, 330, () => ready && { P: P, sel: sel, proof: fin || view ? verdict(P).child : 0, label: view && solve(P, view) ? p => geno(solve(P, view)[p.id]) : null, name: gi === 2 ? p => salim(P)[p.id] : null }, id => { sel = id; ui(); cv.redraw(); });
    const fillP = panel(K, box), say = K.feedback(box), st = K.stats(box, ['لو كانت سائدة', 'لو كانت متنحية']);
    const mode = K.choice(box, { label: 'اعرض الطرز الجينية على المخطط', options: [{ value: '', label: 'أخفها' }, { value: 'dom', label: 'سائدة' }, { value: 'rec', label: 'متنحية' }], value: '', onChange: v => { view = v; if (v && !solve(P, v)) say('لا توجد طرز جينية تجعل هذه الصفة ' + (v === 'dom' ? 'سائدة' : 'متنحية') + ' في هذا المخطط. ' + verdict(P).text, 'bad'); else if (v) say(SHOWN + ' تعني أن الجين الثاني غير معروف: AA أو Aa.', ''); cv.redraw(); } }); mode.buttons.forEach(wide);
    function load(i) { gi = i; P = start(); sel = 1; step = 0; fin = false; view = ''; mode.set(''); story.textContent = BUILD[i].story; say(BUILD[i].steps[0].hint(P), ''); ui(); cv.redraw(); }
    function change(Q, id, fail) {
      if (!Q) { say(fail, 'bad'); return; } P = Q; if (id !== undefined) sel = id; if (!by(P, sel)) sel = 1; const B = BUILD[gi], was = step; step = buildStep(gi, P);
      if (step === B.steps.length) { if (!fin) { fin = true; done[gi] = 1; say(B.done, 'ok'); } else say(verdict(P).text, ''); } else { fin = false; if (step > was) say('أحسنت. ' + B.steps[step].hint(P), 'ok'); else say(B.steps[step].hint(P), ''); }
      ui(); cv.redraw();
    }
    function ui() {
      const B = BUILD[gi], p = by(P, sel), v = verdict(P); show(done, gi); ask.textContent = fin ? 'اكتمل المخطط. اعرض الطرز، أو غير العائلة وراقب الحكم.' : 'الخطوة ' + (step + 1) + ' من ' + B.steps.length + ': ' + B.steps[step].ask;
      const any = P.some(q => q.aff); st[0](!any ? '—' : v.dom ? 'ممكنة' : 'مستحيلة'); st[1](!any ? '—' : v.rec ? 'ممكنة' : 'مستحيلة'); cv.setAlt('مخطط سلالة. المحدد ' + describe(P, p) + '. ' + altOf(P));
      fillP(q => {
        const a = K.row(q), L = sorted(P), i = L.findIndex(z => z.id === sel), go = d => { sel = L[(i + d + L.length) % L.length].id; ui(); cv.redraw(); };
        K.button(a, '‹', () => go(-1)).setAttribute('aria-label', 'الفرد السابق'); a.appendChild(K.h('span', { style: 'flex:1 1 0;text-align:center;font-weight:800', text: (gi === 2 && salim(P)[sel] ? salim(P)[sel] + ': ' : '') + describe(P, p) })); K.button(a, '›', () => go(1)).setAttribute('aria-label', 'الفرد التالي');
        const b = K.row(q), f = wide(K.button(b, 'تظهر الصفة', () => change(mark(P, sel, 'aff')))), c = wide(K.button(b, 'حامل', () => change(mark(P, sel, 'car')))); f.setAttribute('aria-pressed', String(p.aff)); c.setAttribute('aria-pressed', String(p.car));
        const d = K.row(q), full = 'المخطط ممتلئ. احذف فردا أولا.', kid = s => { const Q = addChild(P, sel, s); change(Q, undefined, full); };
        const m = canMate(P, sel); if (m) wide(K.button(d, p.sex === 'm' ? '+ زوجة' : '+ زوج', () => change(addMate(P, sel), undefined, full))); else { ['m', 'f'].forEach(s => { const x = wide(K.button(d, s === 'm' ? '+ ابن' : '+ ابنة', () => kid(s))); x.disabled = !canChild(P, sel); }); }
        const x = wide(K.button(d, 'احذف', () => change(drop(P, sel)))); x.disabled = !drop(P, sel);
        if (fin) { const n = done.indexOf(0); if (n >= 0) { const e = K.row(q); wide(K.button(e, 'التالي: ' + BUILD[n].short, () => load(n), { primary: true })); } }
      });
    }
    K.conclusion(box, 'مخطط السلالة شكل يتتبع وراثة صفة معينة خلال عدة أجيال. يمثل الذكور بالمربعات والإناث بالدوائر، ومن تظهر لديه الصفة بلون غامق.', 235); ready = true; load(0);
  }

  /* ===================== 9-1 التبويب 2: تحليل المخطط ===================== */
  function analyseTab(box, K) {
    let ready = false, ci = 0, step = 0, qi = 0, known = {}, ok = false, cv = null; const done = [0, 0, 0];
    const pick = K.choice(box, { label: 'اختر المخطط', options: CASES.map((c, i) => ({ value: i, label: c.short })), value: 0, onChange: load }); pick.buttons.forEach(wide); const show = () => pick.buttons.forEach((b, i) => { b.textContent = (done[i] ? '✓ ' : '') + CASES[i].short; b.style.padding = '4px 6px'; });
    const intro = box.appendChild(K.h('p', { class: 'lab22-goal' })), C0 = () => CASES[ci];
    /* الخطوات: 0 النمط، 1 الدليل، 2 الطرز، 3 التوقع، 4 تم */
    cv = tree(K, box, 312, () => ready && { P: C0().people, sel: 0, hot: step === 2 ? C0().ask[qi] : 0, proof: ok ? proof(C0().people, C0().mode).id : 0, label: p => step === 4 ? TRUE_FOR(C0(), p.id) : known[p.id] || (step === 2 && C0().ask[qi] === p.id ? '?' : null) }, id => { if (step === 1) evidence(id); });
    const ask = prompt(K, box), fillP = panel(K, box), say = K.feedback(box);
    function load(i) { ci = i; qi = 0; known = {}; ok = false; step = CASES[i].pattern ? 0 : 2; intro.textContent = CASES[i].intro; say(step ? 'ابدأ من الأفراد الذين لا تظهر عليهم الصفة: طرازهم aa.' : 'ابحث عن طفل يخالف أبويه معا.', ''); ui(); cv.redraw(); }
    function evidence(id) { const a = proofPick(C0(), id); say(a.text, a.ok ? 'ok' : 'bad'); if (a.ok) { ok = true; step = 2; ui(); cv.redraw(); } }
    function finish() { step = 4; done[ci] = 1; ui(); cv.redraw(); }
    const row = (p, items) => { const r = K.row(p); return items.map(b => wide(K.button(r, b[0], b[1]))); };
    function ui() {
      const c = C0(), N = names(c.people); show(); cv.setAlt('مخطط سلالة، ' + c.intro + ' ' + altOf(c.people));
      fillP(p => {
        if (step === 0) { ask.textContent = 'هل الصفة سائدة أم متنحية؟'; row(p, [['سائدة', 'dom'], ['متنحية', 'rec']].map(m => [m[0], () => { const a = patternPick(c, m[1]); say(a.text, a.ok ? 'ok' : 'bad'); if (a.ok) { step = 1; ui(); cv.redraw(); } }])); }
        else if (step === 1) { ask.textContent = 'أي فرد يثبت ذلك؟ المسه في المخطط أو اختره.'; row(p, c.people.filter(q => q.par).map(q => [N[q.id], () => evidence(q.id)])).forEach(ltr); }
        else if (step === 2) { const id = c.ask[qi]; ask.textContent = 'ما طراز ' + N[id] + '؟ (' + (qi + 1) + ' من ' + c.ask.length + ')'; row(p, PICKS.map(v => [v, () => { const a = genoPick(c, id, v); say(a.text, a.ok ? 'ok' : 'bad'); if (!a.ok) return; known[id] = v; qi++; if (qi < c.ask.length) { ui(); cv.redraw(); } else if (c.chance) { step = 3; ui(); cv.redraw(); } else finish(); }])).forEach(ltr); p.appendChild(K.h('p', { class: 'lab22-goal', text: SHOWN + ' تعني: لديه A، والجين الثاني غير معروف.' })); }
        else if (step === 3) { ask.textContent = 'ما احتمال أن يصاب طفل آخر لهذين الأبوين؟'; row(p, CHANCES.map(v => [v, () => { const a = chancePick(v); say(a.text, a.ok ? 'ok' : 'bad'); if (a.ok) finish(); }])).forEach(ltr); }
        else { ask.textContent = 'اكتمل تحليل العائلة، وظهرت الطرز كلها.'; const n = done.indexOf(0); if (n >= 0) row(p, [['التالي: ' + CASES[n].short, () => { pick.set(n); load(n); }]])[0].classList.add('is-primary'); else row(p, [['أعد هذا المخطط', () => load(ci)]]); }
      });
    }
    K.conclusion(box, 'بتحديد نمط الوراثة، سائدا أم متنحيا، يمكن الكشف عن الطرز الجينية للأفراد من خلال تحليل مخطط السلالة.', 237); K.sketch(box); ready = true; load(0);
  }

  /* ===================== 9-2: مربع التلقيح المشترك ===================== */
  /* سؤال ختامي داخل المهمات */
  function askRow(K, p, goal, say, win) { const box = p.appendChild(K.h('div', { class: 'lab22-box', style: 'gap:6px' })); goal.opts.forEach(o => { const b = K.button(box, o.label, () => { say(o.text, o.ok ? 'ok' : 'bad'); if (o.ok) win(); }); if (o.ltr) ltr(b); }); }
  /* cfg: goals, f/m {label, opts, value}, alleles, join, go, wash(child), parent(), head(), cell(), tell(f, m), fine(goal, child) */
  function crossTab(box, K, cfg) {
    let ready = false, gi = 0, f = cfg.f.value, m = cfg.m.value, kids = null, won = false, cv = null, age = 0; const done = cfg.goals.map(() => 0), pop = [0, 0, 0, 0], gf = { v: 0 };
    box.appendChild(K.h('p', { class: 'lab22-goal', text: cfg.intro })); const show = quests(K, box, cfg.goals.map(q => q.short)), ask = prompt(K, box);
    const chooser = (o, set) => { const c = K.choice(box, { label: o.label, options: o.opts.map(v => ({ value: v, label: v })), value: o.value, onChange: v => { set(v); kids = null; won = false; pop.fill(0); say('غيرت الأبوين. ' + cfg.go + ' لترى الأبناء.', ''); ui(); cv.redraw(); } }); c.buttons.forEach((b, i) => { wide(geneLabel(K, b, o.opts[i])); b.style.padding = '4px 2px'; }); return c; };
    let say = () => { }; chooser(cfg.f, v => { f = v; }); chooser(cfg.m, v => { m = v; });
    cv = K.canvas(box, { height: 392, alt: '', draw: draw }); const fillP = panel(K, box); say = K.feedback(box);
    function go() {
      kids = cells(cfg.alleles(f), cfg.alleles(m), cfg.join); age = 0; pop.fill(K.reduced() ? 1 : 0); const goal = cfg.goals[gi]; if (!goal.test || done[gi]) { say(cfg.tell(f, m), ''); ui(); cv.redraw(); return; }
      const a = crossTry(goal, f, m); say(a.ok ? a.text : cfg.tell(f, m) + '. ' + a.text, a.ok ? 'ok' : 'bad'); if (a.ok) { done[gi] = 1; won = true; } ui(); cv.redraw();
    }
    function ui() {
      const goal = cfg.goals[gi], n = done.indexOf(0); show(done, gi); ask.textContent = n < 0 ? 'أكملت المهمات. جرب أي أبوين.' : (goal.test ? 'المهمة: ' : '') + goal.ask;
      fillP(p => {
        if (!goal.test && !done[gi]) askRow(K, p, goal, say, () => { done[gi] = 1; ui(); });
        const r = K.row(p); if (n >= 0 && done[gi]) wide(K.button(r, 'المهمة التالية', () => { gi = n; won = false; kids = null; pop.fill(0); say(cfg.goals[n].ask, ''); ui(); cv.redraw(); }, { primary: true })); else wide(K.button(r, cfg.go, go, { primary: !!goal.test }));
      });
      cv.setAlt('مربع بانيت. الأب ' + f + ' والأم ' + m + '. ' + (kids ? 'الأبناء: ' + kids.map(q => q + ' ' + cfg.look(q)).join('، ') : 'لم ينتج أبناء بعد'));
    }
    function draw(g, w, h, t, dt, C) {
      if (!ready) return; motes(g, w, h, t, C, cfg.mote); const rx = Math.max(96, w * 0.29), x0 = 8, y0 = 138, W = w - rx - x0, cw = W / 2, ch = (h - y0 - 8) / 2, hx = w - rx + 25, mx = w - 35, fx = x0 + W / 2, my = y0 + ch, T = (s, x, y, o) => K.text(g, s, x, y, Object.assign({ size: 12, color: C.ink }, o || {})), S = cw / 100;
      const df = cfg.alleles(f), dm = cfg.alleles(m); age += dt;
      cfg.parent(g, C, f, fx, 44, true, t); gene(g, K, f, fx + 56, 38, 16, C.ink, halo(C)); T('الأب', fx + 56, 58, { color: C.muted }); if (cfg.tag) T(cfg.look(f), fx - 60, 48, { size: 12, max: 58, weight: 800 });
      cfg.parent(g, C, m, mx, my - 4, false, t); gene(g, K, m, mx, my + 47, 16, C.ink, halo(C)); T('الأم', mx, my + 66, { color: C.muted }); if (cfg.tag) T(cfg.look(m), w - 6, my - 45, { size: 12, max: 46, weight: 800, align: 'right' });
      T('الأمشاج', w - rx + 25, 112, { size: 11.5, color: C.muted });
      df.forEach((a, i) => cfg.head(g, C, a, x0 + cw * (i + 0.5), 114, 20, true)); dm.forEach((a, i) => cfg.head(g, C, a, hx, y0 + ch * (i + 0.5), 20, false));
      for (let i = 0; i < 4; i++) {
        const c = i % 2, r = i >> 1, x = x0 + cw * c + 4, y = y0 + ch * r + 4, tw = cw - 8, th = ch - 8; if (kids) pop[i] = K.reduced() ? 1 : clamp(pop[i] + (age > i * 0.28 ? dt * 1.25 : 0), 0, 1); const k = pop[i], q = smooth(k);
        tile(g, x, y, tw, th, C, { wash: kids ? cfg.wash(kids[i]) : null, k: q, lit: won && kids && k > 0.9, litCol: '#22b07d' });
        if (!kids) { T('؟', x + tw / 2, y + th / 2, { size: 24, color: C.muted }); continue; }
        if (k < 1) { const e = 1 - q; [[df[c], x0 + cw * (c + 0.5), 114, true], [dm[r], hx, y0 + ch * (r + 0.5), false]].forEach(v => { if (k <= 0) return; g.save(); g.globalAlpha *= e; cfg.head(g, C, v[0], mix(v[1], x + tw / 2, q), mix(v[2], y + th / 2, q), 20 * (1 - 0.4 * q), v[3]); g.restore(); }); }
        if (k > 0.02) { g.save(); g.globalAlpha *= clamp(k * 1.5 - 0.3, 0, 1); cfg.cell(g, C, kids[i], x, y, tw, th, q, t + i, T); g.restore(); }
      }
    }
    if (cfg.after) cfg.after(box); K.conclusion(box, cfg.end[0], cfg.end[1]); K.sketch(box); ready = true; say(cfg.first, ''); ui(); cv.redraw(); return gf;
  }
  /* مشيج: كرة شفافة بداخلها رمز الجين */
  function gam(g, C, x, y, r, col, dad) {
    const dk = isDark(C); g.save(); oval(g, x, y, r, r); g.fillStyle = radial(g, x, y, r, [[0, tone(col, 0.75, dk ? 0.45 : 0.55)], [0.6, tone(col, 0.2, dk ? 0.3 : 0.3)], [1, tone(col, -0.1, dk ? 0.65 : 0.55)]], x - r * 0.35, y - r * 0.4); g.fill(); g.strokeStyle = tone(col, dk ? 0.35 : -0.15, 0.95); g.lineWidth = 1.8; if (dad) g.setLineDash([2, 3.4]); g.stroke(); g.setLineDash([]); g.fillStyle = 'rgba(255,255,255,.45)'; oval(g, x - r * 0.4, y - r * 0.55, r * 0.24, r * 0.1, -0.5); g.fill(); g.restore();
  }

  /* ---------- شب الليل ---------- */
  const PETAL = { RR: '#d81f47', Rr: '#f783ae', rr: '#f6f3ee' };
  function bloom(g, x, y, r, col, open, t) {
    const n = 5, q = 0.25 + 0.75 * open, pale = rgb(col)[1] > 200, sh = pale ? '#a9a3b8' : tone(col, -0.45); g.save(); g.translate(x, y); g.rotate(0.05 * sin((t || 0) * 0.8 + x));
    const lobes = k => { g.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU - Math.PI / 2, b = TAU / n / 2, R = r * q * k; if (!i) g.moveTo(cos(a - b) * R * 0.72, sin(a - b) * R * 0.72); g.bezierCurveTo(cos(a - b * 0.95) * R * 1.1, sin(a - b * 0.95) * R * 1.1, cos(a - b * 0.32) * R * 1.16, sin(a - b * 0.32) * R * 1.16, cos(a) * R * 0.95, sin(a) * R * 0.95); g.bezierCurveTo(cos(a + b * 0.32) * R * 1.16, sin(a + b * 0.32) * R * 1.16, cos(a + b * 0.95) * R * 1.1, sin(a + b * 0.95) * R * 1.1, cos(a + b) * R * 0.72, sin(a + b) * R * 0.72); } g.closePath(); };
    g.shadowColor = 'rgba(0,0,0,.38)'; g.shadowBlur = r * 0.32; g.shadowOffsetY = r * 0.12; lobes(1); g.fillStyle = radial(g, 0, 0, r * q * 1.12, [[0, pale ? '#e9e08f' : tone(col, -0.42)], [0.2, pale ? '#fbf9ee' : tone(col, -0.12)], [0.55, col], [0.85, tone(col, 0.22)], [1, tone(col, pale ? -0.06 : 0.42)]]); g.fill(); g.shadowColor = 'transparent';
    g.save(); lobes(1); g.clip(); for (let i = 0; i < n; i++) { const a = i / n * TAU - Math.PI / 2, b = a + TAU / n / 2; g.strokeStyle = sh; g.globalAlpha = 0.34; g.lineWidth = r * 0.045; g.beginPath(); g.moveTo(cos(b) * r * 0.16, sin(b) * r * 0.16); g.quadraticCurveTo(cos(b + 0.06) * r * 0.5, sin(b + 0.06) * r * 0.5, cos(b) * r, sin(b) * r); g.stroke(); g.globalAlpha = 0.2; g.lineWidth = r * 0.025; [-0.2, 0, 0.2].forEach(d => { g.beginPath(); g.moveTo(cos(a) * r * 0.2, sin(a) * r * 0.2); g.quadraticCurveTo(cos(a + d * 0.8) * r * 0.55, sin(a + d * 0.8) * r * 0.55, cos(a + d) * r * 0.92, sin(a + d) * r * 0.92); g.stroke(); }); g.globalAlpha = 0.28; g.fillStyle = '#fff'; oval(g, cos(a - 0.2) * r * 0.66 * q, sin(a - 0.2) * r * 0.66 * q, r * 0.17, r * 0.08, a); g.fill(); } g.restore();
    oval(g, 0, 0, r * 0.15, r * 0.15); g.fillStyle = radial(g, 0, 0, r * 0.17, [[0, pale ? '#8f8a3a' : tone(col, -0.75)], [1, pale ? '#d8cf74' : tone(col, -0.45)]]); g.fill();
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.5, R = r * 0.36 * q; g.strokeStyle = pale ? '#e58fb0' : tone(col, 0.5); g.lineWidth = Math.max(0.8, r * 0.035); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(cos(a + 0.4) * R * 0.6, sin(a + 0.4) * R * 0.6, cos(a) * R, sin(a) * R); g.stroke(); g.fillStyle = '#ffd54a'; oval(g, cos(a) * R, sin(a) * R, r * 0.06, r * 0.05, a); g.fill(); } g.restore();
  }
  function leaf(g, x, y, len, rot) { g.save(); g.translate(x, y); g.rotate(rot); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(len * 0.25, -len * 0.42, len * 0.75, -len * 0.3, len, 0); g.bezierCurveTo(len * 0.7, len * 0.24, len * 0.25, len * 0.32, 0, 0); g.closePath(); g.fillStyle = linear(g, 0, -len * 0.3, 0, len * 0.3, [[0, '#6cc07c'], [0.5, '#2f8f52'], [1, '#1c5c37']]); g.fill(); g.strokeStyle = 'rgba(200,255,205,.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(1, 0); g.quadraticCurveTo(len * 0.5, -len * 0.05, len * 0.94, 0); g.stroke(); g.restore(); }
  function flowerAt(g, x, y, r, geno, open, t) { [[0.5, 1.15], [2.65, 1.15], [1.6, 1]].forEach(q => leaf(g, x + cos(q[0]) * r * 0.5, y + sin(q[0]) * r * 0.5, r * q[1] * (0.4 + 0.6 * open), q[0])); bloom(g, x, y, r, PETAL[geno], open, t); }
  function flowerTab(box, K) {
    crossTab(box, K, {
      intro: 'أزهار شب الليل: RR حمراء، وrr بيضاء. ماذا يفعل الطراز Rr؟', goals: FLOWER, go: 'ازرع البذور', mote: '#c9466f', first: 'اختر الأبوين، ثم ازرع البذور.', alleles: fl.alleles, join: fl.join, look: fl.look, tag: 1,
      f: { label: 'الأب', opts: ['RR', 'Rr', 'rr'], value: 'RR' }, m: { label: 'الأم', opts: ['RR', 'Rr', 'rr'], value: 'RR' }, tell: tellField, wash: k => k === 'rr' ? '#b8c4d8' : PETAL[k],
      parent: (g, C, s, x, y, dad, t) => flowerAt(g, x, y, dad ? 30 : 27, s, 1, t), head: (g, C, a, x, y, r, dad) => { gam(g, C, x, y, r, a === 'R' ? PETAL.RR : '#aeb8cc', dad); gene(g, K, a, x, y + 1, r * 0.95, C.ink, halo(C)); },
      cell: (g, C, k, x, y, w, h, q, t) => { flowerAt(g, x + w / 2, y + h * 0.42, Math.min(w, h) * 0.32 * (0.35 + 0.65 * q), k, q, t); gene(g, K, k, x + w / 2, y + h - 14, 16, C.ink, halo(C)); },
      end: ['في السيادة غير التامة يشكل الطراز الشكلي غير المتماثل الجينات صفة وسطية بين الطرازين الشكليين للآباء. وينتج عن التلقيح الذاتي للوردي 1:2:1.', 239]
    });
  }

  /* ---------- فصائل الدم ---------- */
  const MA = '#f2a72c', MB = '#2bb5e6', RBC = '#c8313c';
  function knob(g, x, y, a, s, type) {   /* علامة على سطح الخلية: A كرة، وB معين */
    g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = tone(type === 'A' ? MA : MB, -0.35); g.lineWidth = Math.max(1.3, s * 0.34); g.lineCap = 'round'; g.beginPath(); g.moveTo(-s * 0.2, 0); g.lineTo(s * 0.9, 0); g.stroke(); g.translate(s * 1.35, 0); const c = type === 'A' ? MA : MB; g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 3; if (type === 'A') oval(g, 0, 0, s * 0.72, s * 0.72); else { g.beginPath(); g.moveTo(s * 0.95, 0); g.lineTo(0, s * 0.78); g.lineTo(-s * 0.7, 0); g.lineTo(0, -s * 0.78); g.closePath(); }
    g.fillStyle = radial(g, 0, 0, s, [[0, tone(c, 0.7)], [0.5, c], [1, tone(c, -0.4)]], -s * 0.25, -s * 0.25); g.fill(); g.strokeStyle = tone(c, -0.5, 0.7); g.lineWidth = 0.8; g.shadowColor = 'transparent'; g.stroke(); g.restore();
  }
  function redCell(g, x, y, r, type, k, t) {
    const n = 12, a0 = (t || 0) * 0.12, s = r * 0.17; if (type !== 'O') for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, ty = type === 'AB' ? (i % 2 ? 'A' : 'B') : type; g.save(); g.globalAlpha *= clamp(k * 2 - 0.6, 0, 1); knob(g, x + cos(a) * r * 0.97, y + sin(a) * r * 0.97, a, s * (0.4 + 0.6 * k), ty); g.restore(); }
    g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = r * 0.3; g.shadowOffsetY = r * 0.1; oval(g, x, y, r, r); g.fillStyle = radial(g, x, y, r, [[0, tone(RBC, 0.45)], [0.55, tone(RBC, 0.08)], [0.85, tone(RBC, -0.16)], [1, tone(RBC, -0.5)]], x - r * 0.3, y - r * 0.38); g.fill(); g.restore();
    oval(g, x, y, r * 0.52, r * 0.5); g.fillStyle = radial(g, x, y, r * 0.56, [[0, tone(RBC, -0.42, 0.95)], [0.6, tone(RBC, -0.28, 0.6)], [1, tone(RBC, 0, 0)]], x - r * 0.08, y - r * 0.12); g.fill(); g.strokeStyle = 'rgba(255,205,200,.35)'; g.lineWidth = r * 0.06; g.beginPath(); g.arc(x, y, r * 0.5, 0.35, 1.9); g.stroke(); g.fillStyle = 'rgba(255,255,255,.4)'; oval(g, x - r * 0.42, y - r * 0.62, r * 0.26, r * 0.1, -0.6); g.fill();
  }
  const typeText = (g, K, s, x, y, size) => gene(g, K, s, x, y, size, '#ffffff', 'rgba(90,10,18,.85)');
  function bloodTab(box, K) {
    const COLR = { IA: MA, IB: MB, i: '#8a97a8' };
    crossTab(box, K, {
      intro: 'لفصيلة الدم ثلاثة جينات متقابلة: IA وIB وi. يحمل كل شخص اثنين منها.', goals: BLOOD, go: 'أظهر الأبناء', mote: '#b23a4c', first: 'اختر طرازا للأب وللأم، ثم أظهر الأبناء.', alleles: ab.alleles, join: ab.join, look: q => 'فصيلة ' + blood(q),
      f: { label: 'الأب', opts: ABO, value: 'IAIA' }, m: { label: 'الأم', opts: ABO, value: 'IBi' }, tell: (f, m) => 'الأبناء المحتملون: ' + types(f, m).join(' و'), wash: q => ({ A: MA, B: MB, AB: '#8f6fe0', O: '#8a97a8' })[blood(q)],
      parent: (g, C, s, x, y, dad, t) => { const r = dad ? 27 : 23; redCell(g, x, y, r, blood(s), 1, t); typeText(g, K, blood(s), x, y + 1, r * 0.72); },
      head: (g, C, a, x, y, r, dad) => { gam(g, C, x, y, r, COLR[a], dad); gene(g, K, a, x, y + 2, r * 0.95, C.ink, halo(C)); },
      cell: (g, C, k, x, y, w, h, q, t) => { const r = Math.min(w, h) * 0.255; redCell(g, x + w / 2, y + h * 0.42, r, blood(k), q, t); typeText(g, K, blood(k), x + w / 2, y + h * 0.42 + 1, r * 0.78); gene(g, K, k, x + w / 2, y + h - 13, 16, C.ink, halo(C)); },
      after: b => K.canvas(b, { height: 46, animate: false, alt: 'مفتاح العلامات: الكرة البرتقالية علامة A، والمعين الأزرق علامة B، وفصيلة O بلا علامات', draw: (g, w, h, t, dt, C) => { [['علامة A', 'A'], ['علامة B', 'B'], ['O بلا علامات', '']].forEach((q, i) => { const s = w / 3, x = w - s * i - 18; if (q[1]) knob(g, x - 8, h / 2, 0, 10, q[1]); else redCell(g, x, h / 2, 11, 'O', 1, 0); K.text(g, q[0], x - 18, h / 2 + 1, { size: 12, align: 'right', color: C.ink, max: s - 38 }); }); } }),
      end: ['نظام ABO مثال على الجينات المتعددة المتقابلة والسيادة المشتركة: تنتج الفصيلة AB من كلا الجينين IA وIB، أما i فمتنح.', 241]
    });
  }

  /* ---------- عمى اللونين ---------- */
  const XCOL = '#4f7fd6', YCOL = '#c98a3c', GOOD = '#35d08a', BAD = '#e2455f';
  /* إشارة مرور كما يراها صاحبها: المصاب يرى الأحمر والأخضر ظلالا رمادية (ص 245) */
  function lights(g, x, y, s, bad) {
    g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = s * 0.3; round(g, x - s * 0.48, y - s * 1.3, s * 0.96, s * 2.6, s * 0.36); g.fillStyle = linear(g, x - s / 2, 0, x + s / 2, 0, [[0, '#46525c'], [0.4, '#2b343c'], [1, '#12181d']]); g.fill(); g.restore(); g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1; g.stroke();
    [bad ? '#77797c' : '#f23b3b', '#f5bb35', bad ? '#a9abad' : '#2fc866'].forEach((c, i) => { const yy = y + (i - 1) * s * 0.78; g.save(); if (!(bad && i !== 1)) { g.shadowColor = c; g.shadowBlur = s * 0.4; } oval(g, x, yy, s * 0.31, s * 0.31); g.fillStyle = radial(g, x, yy, s * 0.33, [[0, tone(c, 0.65)], [0.5, c], [1, tone(c, -0.35)]], x - s * 0.1, yy - s * 0.12); g.fill(); g.restore(); });
  }
  function sexChromo(g, K, C, a, x, y, len, o) { const X = a[0] === 'X', b = a[1] === 'b'; chromo(g, x, X ? y : y + len * 0.19, X ? len : len * 0.55, len * 0.24, X ? XCOL : YCOL, X ? { at: 0.27, mark: b ? BAD : GOOD, cen: -0.1 } : { cen: -0.2 }); if (o && o.tag) gene(g, K, X ? a[1] : 'Y', x + len * 0.24, y + len * 0.27, len * 0.3, X ? (b ? tone(BAD, isDark(C) ? 0.35 : -0.2) : tone(GOOD, isDark(C) ? 0.2 : -0.5)) : C.ink, halo(C)); }
  function visionTab(box, K) {
    crossTab(box, K, {
      intro: 'الجين على الكروموسوم X: XB رؤية طبيعية، وXb عمى اللونين الأحمر والأخضر، وY لا يحمله.', goals: VISION, go: 'أظهر الأبناء', mote: XCOL, first: 'اختر الأبوين، وانظر كيف يرى كل ابن إشارة المرور.', alleles: vi.alleles, join: vi.join, look: q => sayV(q).replace('ذكر ', '').replace('أنثى ', ''), tag: 1,
      f: { label: 'الأب', opts: VF, value: 'XBY' }, m: { label: 'الأم', opts: VM, value: 'XBXB' }, tell: (f, m) => 'الأبناء: ' + kinds(kidsV(f, m)).map(sayV).join('، '), wash: q => blind(q) ? BAD : carrier(q) ? '#e8a93a' : GOOD,
      parent: (g, C, s, x, y, dad) => { bust(g, x + (dad ? 0 : -2), y - 8, dad ? 21 : 19, { girl: !dad }); lights(g, x + (dad ? 0 : -1) + (dad ? 33 : 26) * (dad ? -1 : 1), y + (dad ? -4 : 8), 10, blind(s)); },
      head: (g, C, a, x, y, r, dad) => { gam(g, C, x, y, r + 1, a === 'Y' ? YCOL : XCOL, dad); sexChromo(g, K, C, a, x - r * 0.4, y, r * 1.35); gene(g, K, a, x + r * 0.32, y + 2, r * 0.72, C.ink, halo(C)); },
      cell: (g, C, k, x, y, w, h, q, t, T) => { const girl = !male(k), s = Math.min(w / 5.6, h / 6), al = vi.alleles(k); bust(g, x + w * 0.75, y + h * 0.29, s, { girl: girl }); lights(g, x + w * 0.45, y + h * 0.35, s * 0.86, blind(k)); al.forEach((a, i) => sexChromo(g, K, C, a, x + w * 0.105 + i * s * 0.74, y + h * 0.36, s * 2.3)); gene(g, K, k, x + w * 0.5, y + h - 33, 15, C.ink, halo(C)); T(sayV(k), x + w / 2, y + h - 13, { size: 12, max: w - 8, weight: 800, color: blind(k) ? C.red : C.ink }); },
      end: ['للذكور كروموسوم X واحد فقط، فيتأثرون بالصفات المتنحية المرتبطة مع الجنس أكثر من الإناث؛ لأن X الثاني في الأنثى يمنع أو يقلل ظهور الصفة المتنحية.', 245]
    });
  }

  /* ===================== 9-2: تفوق الجينات في فرو الكلاب ===================== */
  const FUR = { 'أسود': '#34343f', 'بني': '#7b4a26', 'أصفر': '#e6c079' };
  /* رأس كلب وصدره من الأمام */
  function dog(g, x, y, s, col, C, t, blink) {
    const S = v => v * s, light = tone(col, 0.32), mid = col, dark = tone(col, -0.45), rim = tone(col, 0.62, 0.55); g.save(); g.translate(x, y);
    const curve = (p, mir) => { g.beginPath(); g.moveTo(S(p[0] * mir), S(p[1])); for (let i = 2; i < p.length; i += 6) g.bezierCurveTo(S(p[i] * mir), S(p[i + 1]), S(p[i + 2] * mir), S(p[i + 3]), S(p[i + 4] * mir), S(p[i + 5])); };
    /* الصدر */
    g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = S(9); g.beginPath(); g.moveTo(S(-47), S(98)); g.bezierCurveTo(S(-50), S(62), S(-36), S(40), S(-22), S(22)); g.lineTo(S(22), S(22)); g.bezierCurveTo(S(36), S(40), S(50), S(62), S(47), S(98)); g.closePath(); g.fillStyle = linear(g, S(-46), 0, S(46), S(60), [[0, tone(col, 0.18)], [0.45, mid], [1, dark]]); g.fill(); g.clip(); g.lineCap = 'round';
    for (let i = 0; i < 90; i++) { const a = (i * 0.618) % 1, b = (i * 0.377) % 1, px = (a - 0.5) * 92, py = 34 + b * 64; g.strokeStyle = tone(col, i % 3 ? 0.42 : -0.5, 0.26); g.lineWidth = S(1.1); g.beginPath(); g.moveTo(S(px), S(py)); g.quadraticCurveTo(S(px * 0.98), S(py + 5), S(px * 0.9 + (i % 2 ? 2 : -2)), S(py + 10)); g.stroke(); } g.restore();
    /* الرأس */
    const head = () => { g.beginPath(); g.moveTo(0, S(-46)); g.bezierCurveTo(S(23), S(-47), S(38), S(-31), S(37), S(-9)); g.bezierCurveTo(S(36), S(8), S(28), S(17), S(25), S(27)); g.bezierCurveTo(S(20), S(43), S(-20), S(43), S(-25), S(27)); g.bezierCurveTo(S(-28), S(17), S(-36), S(8), S(-37), S(-9)); g.bezierCurveTo(S(-38), S(-31), S(-23), S(-47), 0, S(-46)); g.closePath(); };
    g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = S(8); g.shadowOffsetY = S(3); head(); g.fillStyle = radial(g, 0, 0, S(56), [[0, light], [0.45, mid], [0.85, tone(col, -0.22)], [1, dark]], S(-10), S(-26)); g.fill(); g.restore();
    g.save(); head(); g.clip(); g.lineCap = 'round'; for (let i = 0; i < 80; i++) { const a = i * 2.4, r = 14 + 30 * ((i * 0.618) % 1), px = cos(a) * r, py = -8 + sin(a) * r; g.strokeStyle = tone(col, i % 3 ? 0.45 : -0.5, 0.2); g.lineWidth = S(0.9); g.beginPath(); g.moveTo(S(px), S(py)); g.lineTo(S(px * 1.12), S(py + 5)); g.stroke(); } g.strokeStyle = tone(col, -0.5, 0.4); g.lineWidth = S(1.6); g.beginPath(); g.moveTo(0, S(-36)); g.quadraticCurveTo(S(1.5), S(-22), 0, S(-10)); g.stroke(); g.restore(); head(); g.strokeStyle = rim; g.lineWidth = S(0.9); g.stroke();
    /* الأذنان */
    const sw = 0.6 * sin(t * 1.3); [-1, 1].forEach(m => { g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = S(5); curve([20, -42, 34, -47, 49, -36, 50 + sw, -16, 51 + sw, 2, 46 + sw, 16, 39, 14, 33, 11, 34, -8, 31, -18, 28, -28, 22, -34, 20, -42], m); g.closePath(); g.fillStyle = linear(g, S(20 * m), S(-40), S(48 * m), S(14), [[0, tone(col, 0.1)], [0.5, tone(col, -0.2)], [1, tone(col, -0.5)]]); g.fill(); g.restore(); g.strokeStyle = rim; g.lineWidth = S(0.9); g.stroke(); });
    /* الخطم */
    oval(g, 0, S(15), S(22), S(18)); g.fillStyle = radial(g, 0, S(14), S(24), [[0, tone(col, 0.5)], [0.6, tone(col, 0.18, 0.9)], [1, tone(col, 0, 0)]], S(-5), S(4)); g.fill();
    /* اللسان والفم */
    g.save(); g.beginPath(); g.moveTo(S(-6), S(24)); g.bezierCurveTo(S(-7), S(41 + sw), S(7), S(41 + sw), S(6), S(24)); g.closePath(); g.fillStyle = linear(g, 0, S(24), 0, S(40), [[0, '#c4455c'], [1, '#f08a98']]); g.fill(); g.strokeStyle = 'rgba(130,25,45,.55)'; g.lineWidth = S(1); g.beginPath(); g.moveTo(0, S(26)); g.lineTo(0, S(34)); g.stroke(); g.restore();
    g.strokeStyle = 'rgba(20,10,10,.85)'; g.lineWidth = S(1.7); g.lineCap = 'round'; g.beginPath(); g.moveTo(S(-15), S(21)); g.quadraticCurveTo(S(-7), S(29), 0, S(20)); g.quadraticCurveTo(S(7), S(29), S(15), S(21)); g.moveTo(0, S(20)); g.lineTo(0, S(11)); g.stroke();
    g.beginPath(); g.moveTo(0, S(13)); g.bezierCurveTo(S(-5), S(12), S(-10), S(7), S(-9), S(2)); g.bezierCurveTo(S(-8), S(-2), S(8), S(-2), S(9), S(2)); g.bezierCurveTo(S(10), S(7), S(5), S(12), 0, S(13)); g.fillStyle = radial(g, 0, S(4), S(12), [[0, '#6a6468'], [0.4, '#2b2629'], [1, '#0d0b0c']], S(-3), S(0)); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; oval(g, S(-3), S(1.4), S(3), S(1.1), -0.2); g.fill();
    /* العينان */
    [-1, 1].forEach(m => { const ex = S(14.5 * m), ey = S(-12); oval(g, ex, ey, S(6.6), S(5.8)); g.fillStyle = tone(col, -0.62); g.fill(); g.save(); oval(g, ex, ey, S(5.6), S(5 * (1 - blink))); g.clip(); oval(g, ex, ey, S(5.6), S(5.6)); g.fillStyle = radial(g, ex, ey, S(5.8), [[0, '#0c0706'], [0.42, '#1a0f09'], [0.52, '#8a5426'], [1, '#3b2010']]); g.fill(); g.fillStyle = '#fff'; oval(g, ex - S(1.7), ey - S(1.9), S(1.5), S(1.5)); g.fill(); g.restore(); g.strokeStyle = tone(col, 0.45, 0.5); g.lineWidth = S(1.3); g.beginPath(); g.moveTo(ex - S(6), ey - S(8)); g.quadraticCurveTo(ex, ey - S(12), ex + S(6), ey - S(8.5)); g.stroke(); }); g.restore();
  }
  function dogTab(box, K) {
    let ready = false, gi = 0, cv = null, A = 'أسود', shade = FUR['أصفر'], dep = 0, bv = 1; const s = ['e', 'e', 'B', 'B'], found = ['eeBB'], done = [0, 0, 0, 0], glow = {};
    box.appendChild(K.h('p', { class: 'lab22-goal', text: 'زوجان من الجينات يتحكمان في لون الفرو. المس أي جين لتغيره، وراقب الشعرة المكبرة.' })); const show = quests(K, box, DOG.map(d => d.short)), ask = prompt(K, box);
    cv = K.canvas(box, { height: 372, alt: '', draw: draw });
    const r = K.row(box); r.style.direction = 'ltr'; const names = ['زوج E الأول', 'زوج E الثاني', 'زوج B الأول', 'زوج B الثاني'], btns = s.map((v, i) => { const b = ltr(wide(K.button(r, v, () => flip(i)))); b.style.fontSize = '1.15rem'; return b; });
    const fillP = panel(K, box), say = K.feedback(box), G = () => dogOf(s);
    function flip(i) { s[i] = s[i] === s[i].toUpperCase() ? s[i].toLowerCase() : s[i].toUpperCase(); const g = G(); if (!found.includes(g)) found.push(g); const d = DOG[gi]; if (d.test && !done[gi] && d.test([g].concat(gi === 2 ? found : []))) { done[gi] = 1; say(d.done, 'ok'); } else say(dogSays(g), ''); ui(); cv.redraw(); }
    function ui() {
      const n = done.indexOf(0), d = DOG[gi], g = G(); show(done, gi); ask.textContent = n < 0 ? 'أكملت المهمات. اجمع الطرز التسعة كلها.' : (d.test ? 'المهمة: ' : '') + d.ask; btns.forEach((b, i) => { b.textContent = s[i]; b.setAttribute('aria-label', names[i] + ': ' + s[i]); b.style.borderColor = s[i] === s[i].toUpperCase() ? (i < 2 ? '#e8a93a' : '#8f6fe0') : ''; });
      fillP(p => { if (!d.test && !done[gi]) askRow(K, p, d, say, () => { done[gi] = 1; ui(); }); if (done[gi] && n >= 0) wide(K.button(K.row(p), 'المهمة التالية', () => { gi = n; say(DOG[n].test ? DOG[n].ask : 'فكر: ماذا يأخذ الجرو من كل أب؟', ''); ui(); cv.redraw(); }, { primary: true })); });
      cv.setAlt('كلب طرازه ' + g + ' وفروه ' + coat(g) + '. الطرز المكتشفة: ' + found.join('، '));
    }
    function draw(g, w, h, t, dt, C) {
      if (!ready) return; const T = (q, x, y, o) => K.text(g, q, x, y, Object.assign({ size: 12, color: C.ink }, o || {})), gn = G(), ct = coat(gn), dk = isDark(C); motes(g, w, h, t, C, '#c79045');
      const c0 = ease(K, 0, 1, dt, 5); shade = blend(shade, FUR[ct], K.reduced() ? 1 : c0 || 0); if (!dt) shade = FUR[ct]; dep = ease(K, dep, ct === 'أصفر' ? 0 : 1, dt, 4); bv = ease(K, bv, gn.slice(2).includes('B') ? 1 : 0, dt, 5);
      const cx = w * 0.33, cy = 112, sc = Math.min(1.32, w / 250); g.fillStyle = radial(g, cx, cy, 150, [[0, dk ? 'rgba(255,226,170,.42)' : 'rgba(255,214,140,.6)'], [0.6, dk ? 'rgba(200,160,110,.16)' : 'rgba(255,226,170,.28)'], [1, 'rgba(200,160,110,0)']]); g.fillRect(0, 0, w, 262);
      g.save(); g.beginPath(); g.rect(0, 0, w, 226); g.clip(); const bl = K.reduced() ? 0 : Math.max(0, 1 - Math.abs(((t + 2) % 4.6) - 0.12) / 0.1); dog(g, cx, 84, sc, shade, C, t, clamp(bl, 0, 1)); g.restore();
      chip(g, K, C, 'فرو ' + ct, cx, 214, FUR[ct], { size: 13, w: w });
      /* الشعرة المكبرة: غمد شفاف فيه حبيبات الصبغة */
      const zx = w - 62, zy = 92, zr = 52; g.save(); g.strokeStyle = C.line; g.setLineDash([3, 4]); g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx + 36 * sc, 128); g.lineTo(zx - zr * 0.8, zy + zr * 0.6); g.stroke(); g.restore();
      g.save(); oval(g, zx, zy, zr, zr); g.fillStyle = radial(g, zx, zy, zr, [[0, dk ? '#24414c' : '#ffffff'], [1, dk ? '#0b2029' : '#d3e4e6']]); g.fill(); g.clip(); g.translate(zx, zy); g.rotate(0.32);
      g.fillStyle = linear(g, -21, 0, 21, 0, [[0, '#a87f3e'], [0.3, '#ffe9b4'], [0.6, '#efcf8a'], [1, '#9a6f31']]); g.fillRect(-21, -80, 42, 160); for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(120,80,30,.32)'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(-21, -70 + i * 17); g.quadraticCurveTo(0, -60 + i * 17, 21, -70 + i * 17); g.stroke(); }
      const pig = blend('#7b3f16', '#17151c', bv); for (let i = 0; i < 46; i++) { const k = clamp(dep * 1.6 - ((i * 0.377) % 1) * 0.6, 0, 1); if (k < 0.02) continue; const px = (((i * 0.618) % 1) - 0.5) * 32, py = (((i * 0.754) % 1) - 0.5) * 118 + 1.5 * sin(t + i); oval(g, px, py, 3.7 * k, 5.2 * k, 0.3 * sin(i)); g.fillStyle = radial(g, px, py, 5, [[0, tone(pig, 0.45)], [0.6, pig], [1, tone(pig, -0.3)]], px - 1.2, py - 1.6); g.fill(); } g.restore();
      oval(g, zx, zy, zr, zr); g.strokeStyle = dk ? 'rgba(200,240,244,.6)' : 'rgba(30,90,100,.55)'; g.lineWidth = 3; g.stroke(); g.fillStyle = 'rgba(255,255,255,.22)'; oval(g, zx - 20, zy - 30, 18, 7, -0.6); g.fill(); T('شعرة مكبرة', zx, 24, { size: 12 }); T(ct === 'أصفر' ? 'بلا صبغة غامقة' : bv > 0.5 ? 'صبغة سوداء' : 'صبغة بنية', zx, zy + zr + 16, { size: 12, weight: 800, max: 118 });
      gene(g, K, gn, zx, zy + zr + 44, 26, C.ink, halo(C)); if (ct === 'أصفر' && gn.includes('B')) T('أثر B مخفي', zx, zy + zr + 66, { size: 11.5, color: C.red });
      /* مجموعة الطرز: كل لون وطرزه */
      const cols = ['أسود', 'بني', 'أصفر'], y0 = 240, bw = (w - 16) / 9; let x = w - 8; T('الطرز التي وجدتها: ' + found.length + ' من 9', w / 2, y0 + 5, { size: 12, color: C.muted });
      cols.forEach(c => { const list = COATS[c], n = list.length, ww = bw * (c === 'أسود' ? 3.6 : 2.7), xx = x - ww; round(g, xx + 3, y0 + 18, ww - 6, 106, 12); g.fillStyle = linear(g, 0, y0 + 18, 0, y0 + 124, [[0, tone(FUR[c], 0.1, dk ? 0.5 : 0.34)], [1, tone(FUR[c], -0.1, 0.12)]]); g.fill(); g.strokeStyle = c === ct ? '#f5b52e' : C.line; g.lineWidth = c === ct ? 2 : 1; g.stroke(); T(c, xx + ww / 2, y0 + 33, { size: 12.5, weight: 800 });
        list.forEach((q, i) => { const two = n > 3, gx = two ? xx + ww * (i % 2 ? 0.27 : 0.73) : xx + ww / 2, gy = y0 + 57 + (two ? (i >> 1) * 28 : i * 24), have = found.includes(q); glow[q] = ease(K, glow[q] || 0, have ? 1 : 0, dt, 5); if (q === gn) { round(g, gx - 24, gy - 11, 48, 22, 8); g.fillStyle = dk ? 'rgba(245,181,46,.28)' : 'rgba(245,181,46,.4)'; g.fill(); } g.save(); g.globalAlpha *= have ? glow[q] : 0.6; gene(g, K, have ? q : '?', gx, gy + 1, have ? 13.5 : 14, have ? C.ink : C.muted); g.restore(); }); x = xx; });
    }
    K.conclusion(box, 'تفوق الجينات تفاعل يخفي فيه جين صفة جين آخر: الطرز eebb وeeBb وeeBB تنتج فروا أصفر، لأن الجين e يخفي آثار الجين B.', '242–243'); K.sketch(box); ready = true; say(dogSays(G()), ''); ui(); cv.redraw();
  }

  /* ===================== 9-2: الصفات المتعددة الجينات ===================== */
  const LIGHT = '#f0cfae', DEEP = '#4a2c1c', skinOf = k => k < 0.5 ? blend(LIGHT, '#b77c50', k * 2) : blend('#b77c50', DEEP, k * 2 - 1), PCOL = ['#d2644a', '#4aa36b', '#5c7fd8'];
  const POLY = [
    { short: 'القصويان', ask: 'اصنع أفتح لون ممكن، ثم أغمق لون.' }, { short: 'الوسط', ask: 'اصنع ثلاثة طرز مختلفة في كل منها 3 جينات سائدة.' },
    { short: 'المنحنى', ask: 'أضف ' + BELL_N + ' طفل من أبوين AaBbCc. أي درجة هي الأكثر ظهورا؟' }, { short: 'توقع', ask: 'هل يزداد عدد الطرز الشكلية عند زيادة أزواج الجينات؟' }
  ];
  function polyTab(box, K) {
    let ready = false, gi = 0, n = 3, cv = null, sk = 0.5, tried = {}; const g6 = [1, 0, 0, 1, 1, 1], done = [0, 0, 0, 0], ends = [0, 0], mids = []; let bins = Array(7).fill(0), up = Array(7).fill(0), fall = [], kick = 0;
    box.appendChild(K.h('p', { class: 'lab22-goal', text: 'مثال الكتاب: لون الجلد وثلاثة أزواج من الجينات. كل جين سائد يزيد اللون درجة.' })); const show = quests(K, box, POLY.map(q => q.short)), ask = prompt(K, box);
    cv = K.canvas(box, { height: 396, alt: '', draw: draw }); const fillP = panel(K, box), say = K.feedback(box), sim = () => gi >= 2, total = () => bins.reduce((a, b) => a + b, 0);
    const reset = k => { n = k; bins = Array(2 * k + 1).fill(0); up = bins.slice(); fall = []; };
    function flip(i) {
      g6[i] = g6[i] ? 0 : 1; kick = 1; const d = dose(g6), s = spell(g6), L = 'عدد الجينات السائدة ' + d + ' من 6. ';
      if (gi === 0) { if (d === 0) ends[0] = 1; if (d === 6) ends[1] = 1; if (ends[0] && ends[1]) { done[0] = 1; say('لكل طرف طراز واحد فقط: aabbcc وAABBCC.', 'ok'); } else say(L + (ends[0] ? 'بقي الأغمق.' : ends[1] ? 'بقي الأفتح.' : 'أي الجينات تفتح اللون؟'), ''); }
      else { if (d === 3 && !mids.includes(s)) mids.push(s); if (mids.length >= 3 && !done[1]) { done[1] = 1; say('طرز مختلفة ولون واحد. للوسط طرق كثيرة، وللطرفين طريقة واحدة.', 'ok'); } else say(L + (d === 3 ? 'وجدت ' + mids.length + ' من 3: ' + mids.join('، ') : d > 3 ? 'أزل بعض الجينات السائدة.' : 'أضف جينات سائدة.'), ''); }
      ui(); cv.redraw();
    }
    function add(q) { const c = brood(n, q, Math.random); c.forEach((v, i) => { bins[i] += v; }); if (!K.reduced()) { let k = 0; c.forEach((v, i) => { for (let j = 0; j < Math.min(6, v); j++) fall.push({ k: i, y: -10 - (k++ * 0.618 % 1) * 90, v: 60, s: (j * 0.618) % 1 }); }); } tried[n] = 1; say(total() < BELL_N ? 'المجموع ' + total() + '. واصل حتى يتضح الشكل.' : 'المجموع ' + total() + '. اتضح شكل المنحنى.', ''); ui(); cv.redraw(); }
    function ui() {
      const nx = done.indexOf(0), d = POLY[gi]; show(done, gi); ask.textContent = nx < 0 ? 'أكملت المهمات. جرب أي عدد من الأزواج.' : 'المهمة: ' + d.ask;
      fillP(p => {
        if (!sim()) { const r = K.row(p); r.style.direction = 'ltr'; g6.forEach((v, i) => { const L = 'AaBbCc'.slice(2 * (i >> 1), 2 * (i >> 1) + 2), b = wide(ltr(K.button(r, v ? L[0] : L[1], () => flip(i)))); b.style.padding = '4px 0'; b.style.borderColor = v ? PCOL[i >> 1] : ''; b.setAttribute('aria-label', 'الجين ' + (i + 1) + ': ' + (v ? L[0] : L[1])); }); }
        else {
          if (gi === 3) K.choice(p, { label: 'عدد أزواج الجينات', options: [1, 2, 3].map(v => ({ value: v, label: String(v) })), value: n, onChange: v => { reset(v); say(tried[v] ? '' : 'أضف أطفالا لترى الدرجات.', ''); add(BELL_N); } }).buttons.forEach(wide);
          const r = K.row(p); [10, 100].forEach(v => wide(K.button(r, '+ ' + v + ' طفل', () => add(v), { primary: v === 100 && !done[gi] }))); wide(K.button(r, 'امسح', () => { reset(n); say('الأعمدة فارغة.', ''); ui(); cv.redraw(); }));
          if (gi === 2 && !done[2] && total() >= BELL_N) { const q = K.row(p); [['الأفتح', 0], ['المتوسطة', 'mid'], ['الأغمق', 6]].forEach(v => wide(K.button(q, v[0], () => { const a = bellPick(v[1], 7); say(a.text, a.ok ? 'ok' : 'bad'); if (a.ok) { done[2] = 1; ui(); } }))); }
          if (gi === 3 && !done[3] && tried[1] && tried[3]) { const q = K.row(p); [['يزداد', 1], ['ينقص', 0], ['لا يتغير', 0]].forEach(v => wide(K.button(q, v[0], () => { if (v[1]) { done[3] = 1; say('زوج واحد: 3 درجات فقط. ثلاثة أزواج: 7 درجات متدرجة. كلما زادت الأزواج صار التدرج أنعم (سؤال الشكل 9-13، ص 246).', 'ok'); ui(); } else say('عد الأعمدة مع زوج واحد، ثم مع ثلاثة أزواج.', 'bad'); }))); }
        }
        if (done[gi] && nx >= 0) wide(K.button(K.row(p), 'المهمة التالية', () => { gi = nx; if (gi === 2) reset(3); if (gi === 3) tried = { 3: 1 }; say(gi === 3 ? 'جرب زوجا واحدا، ثم اثنين، ثم ثلاثة، وعد الأعمدة.' : POLY[gi].ask, ''); ui(); cv.redraw(); }, { primary: true }));
      });
      cv.setAlt(sim() ? 'أعمدة عدد الأطفال حسب عدد الجينات السائدة من 0 إلى ' + 2 * n + ': ' + bins.join('، ') : 'الطراز ' + spell(g6) + '، عدد الجينات السائدة ' + dose(g6) + ' من 6');
    }
    function pal(g, C, w, y, count, now, T) { const sl = (w - 20) / count; for (let i = 0; i < count; i++) { const x = 10 + sl * (i + 0.5), on = now === i, c = skinOf(i / (count - 1)), rr = Math.min(17, sl * 0.4) * (on ? 1.12 : 1); g.save(); if (on) { g.shadowColor = '#f5b52e'; g.shadowBlur = 12; } oval(g, x, y, rr, rr); g.fillStyle = radial(g, x, y, rr, [[0, tone(c, 0.4)], [0.55, c], [1, tone(c, -0.35)]], x - rr * 0.35, y - rr * 0.4); g.fill(); g.restore(); g.strokeStyle = on ? '#f5b52e' : C.line; g.lineWidth = on ? 2.4 : 1; g.stroke(); T(String(i), x, y + 29, { size: 13, weight: 800, color: on ? C.ink : C.muted }); } }
    function draw(g, w, h, t, dt, C) {
      if (!ready) return; const T = (q, x, y, o) => K.text(g, q, x, y, Object.assign({ size: 12, color: C.ink }, o || {})), dk = isDark(C); motes(g, w, h, t, C, '#b77c50');
      if (!sim()) {
        const d = dose(g6); sk = ease(K, sk, d / 6, dt, 5); kick = ease(K, kick, 0, dt, 4); const cx = w * 0.27; g.fillStyle = radial(g, cx, 120, 120, [[0, dk ? 'rgba(170,215,230,.3)' : 'rgba(120,180,200,.32)'], [1, 'rgba(170,215,230,0)']]); g.fillRect(0, 0, w, 260); bust(g, cx, 98, 56 * (1 + 0.03 * kick), { skin: skinOf(sk), cloth: '#2f8f9d' });
        for (let p = 0; p < 3; p++) { const x = w * 0.6 + p * w * 0.155; T(String(p + 1), x, 214, { size: 11.5, color: C.muted }); [0, 1].forEach(i => { const v = g6[2 * p + i], L = 'AaBbCc'[2 * p + (v ? 0 : 1)], xx = x + (i ? 11 : -11); chromo(g, xx, 118 + 1.5 * sin(t + p + i), 132 - p * 16, 17, PCOL[p], { at: 0.2, mark: v ? '#fff2c0' : '#33414a', glow: v ? 0.55 : 0 }); gene(g, K, L, xx, 118 + 0.2 * (132 - p * 16) + 21, 14, C.ink, halo(C)); }); }
        T('أزواج الجينات', w * 0.755, 32, { size: 12, color: C.muted }); gene(g, K, spell(g6), cx, 222, 20, C.ink, halo(C)); T('عدد الجينات السائدة', w / 2, 262, { size: 12, color: C.muted }); pal(g, C, w, 300, 7, d, T);
        const y = 362; if (gi === 1) { [0, 1, 2].forEach(i => { const x = w - 10 - (w - 20) * (i + 0.5) / 3; round(g, x - 44, y - 14, 88, 28, 9); g.fillStyle = mids[i] ? tone(skinOf(0.5), 0.1, 0.45) : C.faint; g.fill(); g.strokeStyle = mids[i] ? '#f5b52e' : C.line; g.lineWidth = 1.2; g.stroke(); gene(g, K, mids[i] || '?', x, y + 1, 14, mids[i] ? C.ink : C.muted); }); } else T(ends[0] && ends[1] ? 'aabbcc و AABBCC' : 'المس الجينات أسفل اللوحة لتغيرها', w / 2, y, { size: 12, color: C.muted }); return;
      }
      const B = bins.length, sl = (w - 20) / B, y1 = h - 80, y0 = 42, mx = Math.max(...bins, 1), N = total(), top = Math.max(mx, 14); T('التكرار', w - 32, 18, { size: 12, color: C.muted }); T(N ? 'عدد الأطفال: ' + N : 'أضف أطفالا', w / 2, 18, { size: 12.5, weight: 800 });
      g.strokeStyle = C.line; g.lineWidth = 1.5; g.beginPath(); g.moveTo(8, y1 + 3); g.lineTo(w - 8, y1 + 3); g.stroke(); const pts = [];
      for (let i = 0; i < B; i++) {
        up[i] = ease(K, up[i], bins[i] / top, dt, 4); const x = 10 + sl * i, bw = Math.min(sl - 5, 64), xx = x + (sl - bw) / 2, H = (y1 - y0) * up[i], c = skinOf(i / (B - 1)), yy = y1 - H; pts.push([xx + bw / 2, yy]); if (H < 1) continue;
        g.save(); round(g, xx, yy, bw, H + 2, Math.min(9, H / 2)); g.fillStyle = linear(g, xx, 0, xx + bw, 0, [[0, tone(c, -0.3)], [0.28, tone(c, 0.32)], [0.6, c], [1, tone(c, -0.4)]]); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 6; g.fill(); g.shadowColor = 'transparent'; g.clip(); const rr = 4.6; for (let q = 0, by2 = y1 - rr; by2 > yy + 1; q++, by2 -= rr * 1.75) for (let a = 0; a * rr * 2.1 < bw + rr; a++) { oval(g, xx + rr * 0.8 + a * rr * 2.1 + (q % 2 ? rr : 0), by2, rr * 0.88, rr * 0.88); g.fillStyle = tone(c, 0.3, 0.42); g.fill(); g.fillStyle = 'rgba(255,255,255,.3)'; oval(g, xx + rr * 0.55 + a * rr * 2.1 + (q % 2 ? rr : 0), by2 - rr * 0.35, rr * 0.25, rr * 0.18); g.fill(); } g.restore(); if (dk) { round(g, xx, yy, bw, H + 2, Math.min(9, H / 2)); g.strokeStyle = tone(c, 0.45, 0.55); g.lineWidth = 1; g.stroke(); }
      }
      for (let j = fall.length - 1; j >= 0; j--) { const p = fall[j]; if (p.k >= B) { fall.splice(j, 1); continue; } p.v += 620 * dt; p.y += p.v * dt; if (y0 + p.y > pts[p.k][1] - 4) { fall.splice(j, 1); continue; } const c = skinOf(p.k / (B - 1)), px = pts[p.k][0] + (p.s - 0.5) * sl * 0.6; oval(g, px, y0 + p.y, 5, 5); g.fillStyle = radial(g, px, y0 + p.y, 5, [[0, tone(c, 0.55)], [1, tone(c, -0.2)]], px - 1.5, y0 + p.y - 2); g.fill(); }
      if (N >= 60) { g.save(); g.lineWidth = 3; g.lineCap = 'round'; const line = () => { g.beginPath(); g.moveTo(4, y1); let a = [4, y1]; pts.concat([[w - 4, y1]]).forEach(q => { const m = (a[0] + q[0]) / 2; g.bezierCurveTo(m, a[1], m, q[1], q[0], q[1]); a = q; }); }; line(); g.strokeStyle = halo(C); g.lineWidth = 6; g.stroke(); line(); g.strokeStyle = dk ? '#ffd166' : '#b45309'; g.lineWidth = 2.8; g.stroke(); g.restore(); }
      pal(g, C, w, y1 + 22, B, -1, T); T('عدد الجينات السائدة', w / 2, h - 11, { size: 11.5, color: C.muted });
    }
    K.conclusion(box, 'في الصفات المتعددة الجينات تكون الطرز الشكلية التي تمثل الصفة المتوسطة أكثر ظهورا من التي تمثل درجاتها القصوى، فيشبه المنحنى الجرس.', 246); K.sketch(box); ready = true; say('أي الجينات تفتح اللون، وأيها يغمقه؟', ''); ui(); cv.redraw();
  }

  /* ===================== التسجيل ===================== */
  window.BioLabs22.define('9-1', (el, K) => {
    const body = K.lab(el, { title: 'مختبر مخطط السلالة', goal: 'ابن عائلة، ثم اكتشف من الرموز وحدها هل الصفة سائدة أم متنحية، وما طراز كل فرد.' });
    K.tabs(body, [{ label: 'ابن المخطط', mount: b => buildTab(b, K) }, { label: 'حلل المخطط', mount: b => analyseTab(b, K) }]);
  });
  window.BioLabs22.define('9-2', (el, K) => {
    const body = K.lab(el, { title: 'مختبر الوراثة المعقدة', goal: 'اختر الجينات بنفسك، واكتشف كيف تخالف كل صفة نمط السيادة التامة.' });
    K.tabs(body, [{ label: 'لون وسط', mount: b => flowerTab(b, K) }, { label: 'الدم ABO', mount: b => bloodTab(b, K) }, { label: 'الفرو', mount: b => dogTab(b, K) }, { label: 'عمى اللونين', mount: b => visionTab(b, K) }, { label: 'الجرس', mount: b => polyTab(b, K) }]);
    body.querySelectorAll('.lab22-tabs button').forEach(b => { b.style.padding = '4px 3px'; b.style.fontSize = '.8rem'; });   /* خمسة تبويبات ظاهرة معا على 360px */
  });
})();
