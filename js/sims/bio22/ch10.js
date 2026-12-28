/* =====================================================================
 * biology-ksa — js/sims/bio22/ch10.js — تجارب الفصل 10 «الوراثة الجزيئية»
 * 10-2: التضاعف شبه المحافظ (ص 274–276): فك الالتواء وارتباط القواعد في أزواج، ثم شوكة التضاعف
 *       بسلسلتيها الرئيسة والثانوية ودور الإنزيمات (الشكل 10-11)، ثم تتبع السلاسل الأصلية عبر الأجيال (الشكل 10-10)
 * 10-3: المترجم الحي من DNA إلى mRNA إلى الأحماض الأمينية (الأشكال 10-12 إلى 10-14، ص 278–282)،
 *       ثم الطفرات النقطية والإزاحة وأثرها في البروتين (ص 285–286)
 * الاتجاهات: يقرأ القالب من 3' إلى 5'، وتبنى السلسلة الجديدة وmRNA من 5' إلى 3' (ص 275 و278).
 * المنطق دوال خالصة تصدر إلى Node (tests/bio22-labs/ch10.js)، والرسم أسفلها للمتصفح فقط.
 * ===================================================================== */
(function () {
  'use strict';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k;
  const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const seg = (p, a, b) => smooth((p - a) / (b - a));
  const P5 = "\u20665'\u2069", P3 = "\u20663'\u2069";   /* عزل الاتجاه حتى لا تنقلب العلامة داخل النص العربي */

  /* ---------- 1) ارتباط القواعد في أزواج ---------- */
  const DNA = { A: 'T', T: 'A', C: 'G', G: 'C' }, RNA = { A: 'U', T: 'A', C: 'G', G: 'C' }, ANTI = { A: 'U', U: 'A', C: 'G', G: 'C' };
  const over = (s, map) => s.split('').map(b => map[b]).join('');
  const isPurine = b => b === 'A' || b === 'G';
  const bonds = b => b === 'G' || b === 'C' ? 3 : 2;
  /* القالب العلوي مكتوب من 3' إلى 5' من اليسار إلى اليمين، والسفلي متممه من 5' إلى 3' */
  const TOP = 'TGACGTA', LOW = over(TOP, DNA), HAND = [4, 3];
  /* ترتيب الإضافة: كل سلسلة جديدة تطول عند طرفها 3'، فالعليا من اليسار والسفلى من اليمين */
  const ADD = TOP.split('').map((b, i) => ({ side: 0, i: i, t: b })).concat(LOW.split('').map((b, i) => ({ side: 1, i: i, t: b })).reverse());
  const isHand = n => n < TOP.length ? n < HAND[0] : n - TOP.length < HAND[1];
  function pairPick(t, b) {
    if (b === DNA[t]) return { ok: true, text: 'ارتبطت ' + b + ' مع ' + t + ' بعدد ' + bonds(t) + ' من الروابط الهيدروجينية.' };
    if (b === t) return { ok: false, text: 'القاعدة لا ترتبط بنفسها. ترتبط كل قاعدة بالمتممة لها فقط (ص 275).' };
    if (isPurine(b) === isPurine(t)) return { ok: false, text: isPurine(t) ? b + ' و' + t + ' كلتاهما بحلقتين فلا يتسع لهما السلم. ابحث عن قاعدة بحلقة واحدة (ص 270).' : b + ' و' + t + ' كلتاهما بحلقة واحدة فلا تتلامسان. ابحث عن قاعدة بحلقتين (ص 270).' };
    return { ok: false, text: 'الحجم مناسب، لكن ' + t + ' تكون ' + bonds(t) + ' روابط هيدروجينية و' + b + ' تكون ' + bonds(b) + '. اختر القاعدة التي تكون العدد نفسه (ص 270).' };
  }
  const MADE = [
    { value: 'semi', label: 'سلسلة أصلية وسلسلة جديدة' }, { value: 'new', label: 'سلسلتان جديدتان' }, { value: 'old', label: 'سلسلتان أصليتان' }
  ];
  const madePick = v => v === 'semi' ? { ok: true, text: 'صحيح. بقيت كل سلسلة أصلية قالبا لسلسلة جديدة، لذلك سمي التضاعف شبه المحافظ (ص 274).' }
    : { ok: false, text: v === 'new' ? 'تتبع اللون البرتقالي: أين ذهبت السلسلتان اللتان عملتا قالبين؟' : 'لون نصف كل جزيء تركوازي. من أين جاءت هذه النيوكليوتيدات؟' };

  /* ---------- 2) شوكة التضاعف ----------
   * الأطوال وحدات رسم توضيحية لا أعداد نيوكليوتيدات. تتقدم الشوكة نحو اليمين.
   * القالب العلوي 3' عند اليسار، فتطول سلسلته الجديدة مع الشوكة. والسفلي معاكس، فتطول سلسلته نحو اليسار قطعة بعد قطعة. */
  const UNITS = 36, FRAG = 7, FORK_MAX = 29, P_MAX = 32, LAG = 3, PRIMER = 1.5;
  const ENZ = [
    { id: 'helicase', label: 'هيليكيز' }, { id: 'primase', label: 'RNA البادئ' }, { id: 'pol', label: 'بلمرة DNA' }, { id: 'ligase', label: 'ربط DNA' }
  ];
  function forkState(p, off) {
    const none = { fork: 0, primers: false, lead: 0, frags: [], leadPrimer: false }; if (off === 'helicase') return none;
    const fork = Math.min(p, FORK_MAX), frags = [], pr = off !== 'primase', pol = pr && off !== 'pol';
    if (pr) for (let k = 0; (k + 1) * FRAG + LAG <= fork; k++) {
      const start = (k + 1) * FRAG + LAG, right = (k + 1) * FRAG, len = pol ? clamp(p - start, 0, FRAG) : 0, nextDone = pol && p >= start + 2 * FRAG;
      frags.push({ k: k, right: right, left: right - len, len: len, done: len === FRAG, primer: !nextDone, joined: nextDone && off !== 'ligase' && p >= start + 2 * FRAG + 1 });
    }
    return { fork: fork, primers: pr, leadPrimer: pr && fork > LAG, lead: pol ? Math.max(0, fork - LAG) : 0, frags: frags };
  }
  const STEPS = [
    { need: 'helicase', ask: 'الحلزون مغلق. أي إنزيم يفك التواءه ويفصل السلسلتين؟', done: 'فك الهيليكيز الالتواء فانكسرت الروابط الهيدروجينية، وأبقت بروتينات السلاسل المنفردة السلسلتين منفصلتين (ص 274–275).' },
    { need: 'primase', ask: 'السلسلتان منفصلتان. أي إنزيم يضع قطعة البداية على كل قالب؟', done: 'أضاف الإنزيم قطعة RNA أولية إلى كل سلسلة (ص 275).' },
    { need: 'pol', ask: 'قطع RNA الأولية جاهزة. أي إنزيم يضيف نيوكليوتيدات DNA؟', done: 'أضاف إنزيم البلمرة النيوكليوتيدات إلى الطرف ' + P3 + ' في كل سلسلة جديدة. لاحظ الفجوة في السلسلة السفلى (ص 275).' },
    { need: 'ligase', ask: 'وضع إنزيم البلمرة DNA مكان البادئ، وبقيت فجوة بين القطعتين. أي إنزيم يصلهما؟', done: 'ربط إنزيم ربط DNA الجزأين، فصارا سلسلة واحدة (ص 276).' }
  ];
  const ROLE = {
    helicase: 'الهيليكيز يفصل السلسلتين، وقد انفصلتا هنا.', primase: 'إنزيم RNA البادئ يضع القطعة الأولية على سلسلة منفردة.',
    pol: 'إنزيم البلمرة يضيف النيوكليوتيدات إلى قطعة أولية موجودة.', ligase: 'إنزيم الربط يصل قطعتين من DNA متجاورتين.'
  };
  function enzymePick(step, id) {
    const s = STEPS[step]; if (id === s.need) return { ok: true, text: s.done };
    const early = ENZ.findIndex(e => e.id === id) > step;
    return { ok: false, text: ROLE[id] + (early ? ' هل يجد ما يعمل عليه الآن؟' : ' نحتاج إلى عمل آخر.') };
  }
  const SIDE = [{ value: 'top', label: 'السلسلة العليا' }, { value: 'low', label: 'السلسلة السفلى' }];
  const sidePick = v => v === 'low' ? { ok: true, text: 'صحيح. السفلى ثانوية: تصنع قطعا تسمى قطع أوكازاكي، ويزداد طولها عكس اتجاه الشوكة (ص 276).' } : { ok: false, text: 'حرك الشوكة وراقب العليا: إنها تطول معها بلا انقطاع، وهذه صفة السلسلة الرئيسة.' };
  const WHY = [
    { value: 'cut', label: 'لأن الهيليكيز يقطعها بعد بنائها' }, { value: 'end', label: 'لأن الإضافة تتم عند ' + P3 + ' فقط، فتتجه بعيدا عن الشوكة' }, { value: 'late', label: 'لأن إنزيم الربط لم يصل بعد' }
  ];
  const whyPick = v => v === 'end' ? { ok: true, text: 'صحيح. السلسلتان متوازيتان متعاكستان، فكلما انكشف جزء جديد من القالب السفلي بدأت قطعة جديدة (ص 275–276).' }
    : { ok: false, text: v === 'cut' ? 'الهيليكيز يفصل السلسلتين الأصليتين ولا يقطع السلسلة الجديدة. انظر إلى اتجاه السهم في كل سلسلة.' : 'الربط يصل القطع ولا يسبب تقطعها. انظر إلى اتجاه السهم في كل سلسلة.' };
  const OFF_TEXT = {
    none: 'الإنزيمات الأربعة تعمل: سلسلة رئيسة متواصلة، وقطع ثانوية تربط لاحقا (ص 276).', helicase: 'بلا هيليكيز لا تنفصل السلسلتان، فلا يبدأ شيء (ص 274).',
    primase: 'انفصلت السلسلتان، لكن لا توجد قطعة RNA أولية يضاف إليها (ص 275).', pol: 'توجد القطع الأولية، ولا يضاف إليها نيوكليوتيد واحد (ص 275).', ligase: 'تبقى الفجوات بين قطع أوكازاكي، فلا تكتمل السلسلة الثانوية (ص 276).'
  };

  /* ---------- 3) الأجيال ----------
   * السلسلة رقم الجيل الذي صنعت فيه، و0 هي الأصلية. كل جزيء زوج من السلاسل. */
  const generation = n => { let m = [[0, 0]]; for (let g = 1; g <= n; g++) m = [].concat(...m.map(d => [[d[0], g], [g, d[1]]])); return m; };
  const withOld = m => m.filter(d => d.includes(0)).length;
  const ROUNDS = [
    { ask: 'بعد التضاعف الأول ينتج جزيئان. كم منهما يحمل سلسلة أصلية؟', opts: [0, 1, 2], answer: 2, hint: 'تنفصل السلسلتان الأصليتان، وتذهب كل واحدة إلى جزيء.', done: 'كل جزيء فيه سلسلة أصلية وأخرى جديدة (ص 274).' },
    { ask: 'بعد التضاعف الثاني تنتج 4 جزيئات. كم منها يحمل سلسلة أصلية؟', opts: [1, 2, 4], answer: 2, hint: 'السلاسل البرتقالية اثنتان فقط، ولا تصنع برتقالية جديدة. أين تكون كل منهما؟', done: 'بقيت السلسلتان الأصليتان في جزيئين، والجزيئان الآخران جديدان كليا (ص 274).' },
    { ask: 'بعد التضاعف الثالث تنتج 8 جزيئات. كم منها يخلو من السلاسل الأصلية؟', opts: [2, 4, 6], answer: 6, hint: 'احسب أولا الجزيئات التي تحمل سلسلة أصلية، ثم اطرحها من 8.', done: 'تتضاعف الجزيئات في كل مرة، وتبقى السلسلتان الأصليتان كما هما.' }
  ];
  const roundPick = (i, v) => v === ROUNDS[i].answer ? { ok: true, text: 'صحيح. ' + ROUNDS[i].done } : { ok: false, text: ROUNDS[i].hint };

  /* ---------- 4) الشفرة الوراثية (الشكل 10-13، ص 279) ---------- */
  const AA = {
    Phe: ['فينيل ألانين', '#d9893b', 'UUU UUC'], Leu: ['ليوسين', '#c9a227', 'UUA UUG CUU CUC CUA CUG'], Ile: ['أيزوليوسين', '#a8943a', 'AUU AUC AUA'], Met: ['ميثيونين', '#e5b93c', 'AUG'], Val: ['فالين', '#b9803f', 'GUU GUC GUA GUG'],
    Ser: ['سيرين', '#3fa66b', 'UCU UCC UCA UCG AGU AGC'], Pro: ['برولين', '#8a6fd1', 'CCU CCC CCA CCG'], Thr: ['ثريونين', '#2f9e8f', 'ACU ACC ACA ACG'], Ala: ['ألانين', '#7f9c44', 'GCU GCC GCA GCG'], Tyr: ['تايروسين', '#4f9fc9', 'UAU UAC'],
    His: ['هستدين', '#4b7fe0', 'CAU CAC'], Gln: ['جلوتامين', '#5cb3a0', 'CAA CAG'], Asn: ['أسباراجين', '#4aa84f', 'AAU AAC'], Lys: ['لايسين', '#6a6ae6', 'AAA AAG'], Asp: ['أسبارتات', '#d9566c', 'GAU GAC'], Glu: ['جلوتامات', '#c8497f', 'GAA GAG'],
    Cys: ['سيستين', '#b0a02c', 'UGU UGC'], Trp: ['تربتوفان', '#a45cc4', 'UGG'], Arg: ['أرجينين', '#3f6bc4', 'CGU CGC CGA CGG AGA AGG'], Gly: ['جلايسين', '#7d8fa3', 'GGU GGC GGA GGG'], Stop: ['انتهاء', '#e14b4b', 'UAA UAG UGA']
  };
  const CODE = {}; Object.keys(AA).forEach(a => AA[a][2].split(' ').forEach(c => { CODE[c] = a; }));
  const LET = ['U', 'C', 'A', 'G'], nameOf = a => AA[a][0];
  const transcribe = t => over(t, RNA);
  /* تبدأ القراءة عند أول AUG، ثم ثلاثا ثلاثا حتى كودون انتهاء أو نهاية السلسلة */
  function translate(m) {
    const at = m.indexOf('AUG'), out = { start: at, aas: [], codons: [], stopped: false, end: at }; if (at < 0) return out;
    for (let i = at; i + 3 <= m.length; i += 3) { const c = m.slice(i, i + 3), a = CODE[c]; out.codons.push(c); out.end = i + 3; if (a === 'Stop') { out.stopped = true; break; } out.aas.push(a); }
    return out;
  }
  /* القالب من 3' إلى 5'، جين قصير للتدريب */
  const GENE = 'TACAAATTCACCGTGATT', MRNA = transcribe(GENE);
  function rnaPick(t, b) {
    if (b === RNA[t]) return { ok: true, text: t + ' في القالب تقابلها ' + b + ' في mRNA.' };
    if (b === 'T') return { ok: false, text: 'لا يوجد ثايمين في RNA. أي قاعدة تحل محله؟ (ص 278)' };
    if (b === t) return { ok: false, text: 'mRNA متمم للقالب وليس نسخة منه. ما القاعدة التي ترتبط مع ' + t + '؟' };
    return { ok: false, text: 'القاعدة في القالب ' + t + (isPurine(t) ? '، وهي بحلقتين' : '، وهي بحلقة واحدة') + ' وتكون ' + bonds(t) + ' روابط. اختر متممتها.' };
  }
  const ORD = ['الأولى', 'الثانية', 'الثالثة'];
  /* خلية المعجم تحدد كودونا كاملا، والخطأ يوجه إلى القاعدة التي أخطأها الطالب */
  function codonPick(codon, cell) {
    const a = CODE[codon]; if (cell === codon) return a === 'Stop' ? { ok: true, stop: true, text: codon + ' كودون انتهاء، ولا يوجد له كودون مضاد. تتوقف الترجمة ويتحرر عديد الببتيد (ص 282).' } : { ok: true, text: codon + ' يعني ' + nameOf(a) + '. الكودون المضاد على tRNA من ' + P3 + ' إلى ' + P5 + ' هو ' + over(codon, ANTI) + ' (ص 279).' };
    if (CODE[cell] === a) return { ok: false, near: true, text: 'هذه خلية ' + cell + '، وهي تعطي ' + nameOf(a) + ' أيضا: للحمض الواحد أكثر من كودون. جد الآن خلية ' + codon + '.' };
    const i = [0, 1, 2].find(k => cell[k] !== codon[k]); return { ok: false, at: i, text: 'اخترت ' + cell + '. القاعدة ' + ORD[i] + ' في الكودون ' + codon + ' هي ' + codon[i] + '، ' + ['فبدل القاعدة الأولى فوق المعجم.', 'فابحث في عمودها.', 'فابحث في صفها.'][i] };
  }

  /* ---------- 5) الطفرات ----------
   * m = {op:'sub'|'ins'|'del', pos, base}. التغير في القالب، وكودونا البدء والانتهاء خارج مجال التعديل. */
  const POS_MIN = 3, POS_MAX = 14;
  function mutate(gene, m) {
    if (!m || (m.op !== 'del' && !m.base)) return gene;
    return m.op === 'sub' ? gene.slice(0, m.pos) + m.base + gene.slice(m.pos + 1) : m.op === 'ins' ? gene.slice(0, m.pos) + m.base + gene.slice(m.pos) : gene.slice(0, m.pos) + gene.slice(m.pos + 1);
  }
  function effect(gene, m) {
    const g2 = mutate(gene, m), a = translate(transcribe(gene)), b = translate(transcribe(g2)), k = m ? Math.floor(m.pos / 3) : 0;
    const same = b.aas.join() === a.aas.join() && b.stopped === a.stopped;
    const kind = g2 === gene ? 'none' : m.op !== 'sub' ? m.op : same ? 'silent' : b.aas.length < a.aas.length ? 'nonsense' : 'missense';
    return { gene: g2, before: a, after: b, codon: k, kind: kind, changed: a.aas.filter((x, i) => b.aas[i] !== x).length };
  }
  const KIND = { none: 'لا طفرة', silent: 'استبدال بلا أثر', missense: 'طفرة حساسة', nonsense: 'طفرة غير حساسة', ins: 'إضافة: إزاحة', del: 'حذف: إزاحة' };
  function explain(m, e) {
    const c0 = e.before.codons[e.codon], c1 = e.after.codons[e.codon], n0 = e.before.aas.length, n1 = e.after.aas.length;
    if (e.kind === 'none') return m && m.op === 'sub' && m.base ? 'هذه هي القاعدة الأصلية نفسها، فلم يتغير شيء.' : 'هذا هو الجين الأصلي: ' + n0 + ' أحماض أمينية ثم كودون انتهاء.';
    if (e.kind === 'silent') return 'صار ' + c0 + ' بعد الطفرة ' + c1 + '، وكلاهما ' + nameOf(CODE[c0]) + '. بقي البروتين كما هو، فللحمض الواحد أكثر من كودون (ص 279).';
    if (e.kind === 'missense') return 'صار ' + c0 + ' بعد الطفرة ' + c1 + '، فحل ' + nameOf(CODE[c1]) + ' محل ' + nameOf(CODE[c0]) + '. تغير حمض أميني واحد (ص 285).';
    if (e.kind === 'nonsense') return 'صار ' + c0 + ' كودون انتهاء ' + c1 + '. توقفت الترجمة مبكرا: ' + n1 + ' بدل ' + n0 + ' أحماض أمينية (ص 285).';
    const last = e.after.stopped ? 'ظهر كودون انتهاء مبكر، فطول السلسلة ' + n1 + ' بدل ' + n0 + '.' : e.changed ? 'واختفى كودون الانتهاء من هذا الجزء.' : 'واختفى كودون الانتهاء، فتستمر القراءة بعده.';
    return (e.kind === 'ins' ? 'أضيف نيوكليوتيد' : 'حذف نيوكليوتيد') + '، فانزاحت القراءة الثلاثية من نقطة التغير حتى النهاية (ص 285). ' + last;
  }
  const QUESTS = [
    { kind: 'silent', short: 'بلا أثر', ask: 'استبدل قاعدة من غير أن يتغير البروتين.', hint: 'جرب القاعدة الثالثة من كودون في المعجم له حمض بأكثر من كودون.' },
    { kind: 'missense', short: 'حساسة', ask: 'استبدل قاعدة ليحل حمض أميني محل آخر.', hint: 'جرب القاعدة الأولى أو الثانية من الكودون.' },
    { kind: 'nonsense', short: 'توقف', ask: 'استبدل قاعدة ليصير أحد الكودونات كودون انتهاء.', hint: 'قارن AAG وUGG بكودونات الانتهاء UAA وUAG وUGA: أيها يبعد قاعدة واحدة؟' },
    { kind: 'ins', short: 'إضافة', ask: 'أضف نيوكليوتيدا وراقب كل ما بعده.', hint: 'اختر إضافة، ثم قاعدة.' },
    { kind: 'del', short: 'حذف', ask: 'احذف نيوكليوتيدا وراقب كل ما بعده.', hint: 'اختر حذف، ثم حرك الموضع.' }
  ];
  const nextQuest = done => done.findIndex(d => !d);

  const LOGIC = { DNA, RNA, ANTI, over, isPurine, bonds, TOP, LOW, HAND, ADD, isHand, pairPick, MADE, madePick, UNITS, FRAG, FORK_MAX, P_MAX, LAG, ENZ, forkState, STEPS, enzymePick, SIDE, sidePick, WHY, whyPick, OFF_TEXT, generation, withOld, ROUNDS, roundPick, AA, CODE, LET, transcribe, translate, GENE, MRNA, rnaPick, codonPick, POS_MIN, POS_MAX, mutate, effect, KIND, explain, QUESTS, nextQuest };
  if (typeof module !== 'undefined' && module.exports) module.exports = LOGIC;
  if (typeof window === 'undefined' || !window.BioLabs22) return;

  /* ===================== أدوات الرسم ===================== */
  const TAU = Math.PI * 2, { sin, cos } = Math;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const tone = (h, k, a) => 'rgba(' + rgb(h).map(v => Math.round(clamp(k > 0 ? mix(v, 255, k) : v * (1 + k), 0, 255))).join(',') + ',' + (a === undefined ? 1 : a) + ')';
  const BASE = { A: '#3f9f56', T: '#dd5a45', G: '#d99a1c', C: '#3d7de0', U: '#a855d0' };
  const COL = { old: '#f0883a', g1: '#1fb5a5', g2: '#5b8def', g3: '#d765b4', rna: '#a86ae0', primer: '#e25fb0', hel: '#7c6cf0', pol: '#3fa9d8', lig: '#e2b13c', ribo: '#6f9fc4', trna: '#4fae8c' };
  const wide = b => { b.style.flex = '1 1 0'; return b; };
  const ease = (K, v, to, dt, rate) => K.reduced() ? to : dt ? Math.abs(to - v) < 0.002 ? to : v + (to - v) * (1 - Math.exp(-dt * (rate || 5))) : v;
  const run = (K, v, dt, sec) => K.reduced() ? 1 : Math.min(1, v + dt / sec);
  function round(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  const chip = (g, K, C, s, x, y, col, o) => { o = o || {}; const sz = o.size || 11.5; g.save(); g.font = '700 ' + sz + 'px ' + K.FONT; const tw = Math.min(g.measureText(s).width, o.max || 240) + 14, cx = clamp(x, tw / 2 + 3, (o.w || 1e4) - tw / 2 - 3); g.globalAlpha *= o.a === undefined ? 1 : clamp(o.a, 0, 1); g.fillStyle = C.theme === 'dark' ? 'rgba(4,20,28,.84)' : 'rgba(255,255,255,.93)'; g.strokeStyle = tone(col, 0, 0.9); g.lineWidth = 1.2; round(g, cx - tw / 2, y - sz * 0.88, tw, sz * 1.76, 8); g.fill(); g.stroke(); K.text(g, s, cx, y + 0.5, { size: sz, color: C.ink, max: tw - 12 }); g.restore(); };
  const motes = (g, w, h, t, C, col) => { for (let i = 0; i < 7; i++) { const x = ((i * 0.618 + 0.1) % 1) * w, y = ((i * 0.377 + 0.12) % 1) * h, r = 36 + (i % 3) * 20, q = g.createRadialGradient(x, y, 2, x, y, r); q.addColorStop(0, tone(col, 0.1, C.theme === 'dark' ? 0.15 : 0.12)); q.addColorStop(1, tone(col, 0, 0)); g.fillStyle = q; g.beginPath(); g.arc(x + 4 * sin(t * 0.2 + i), y, r, 0, TAU); g.fill(); } };
  const endMark = (g, C, s, x, y, col) => { g.save(); g.direction = 'ltr'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 13px system-ui,sans-serif'; g.lineJoin = 'round'; g.lineWidth = 3.5; g.strokeStyle = C.theme === 'dark' ? 'rgba(4,18,26,.9)' : 'rgba(255,255,255,.95)'; g.strokeText(s + "'", x, y); g.fillStyle = C.theme === 'dark' ? tone(col, 0.45) : tone(col, -0.42); g.fillText(s + "'", x, y); g.restore(); };
  /* أنبوب مظلل فوق مسار، بحبات فوسفات اختيارية */
  function tube(g, pts, col, wd, o) {
    if (pts.length < 2) return; o = o || {}; g.save(); if (o.a !== undefined) g.globalAlpha *= clamp(o.a, 0, 1); g.lineCap = 'round'; g.lineJoin = 'round';
    const path = dy => { g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1] + dy)); };
    g.shadowColor = o.glow ? tone(col, 0.2, o.glow) : 'rgba(0,0,0,.32)'; g.shadowBlur = o.glow ? wd * 1.8 : wd * 0.6; g.shadowOffsetY = o.glow ? 0 : 1.5; path(0); g.strokeStyle = tone(col, -0.42); g.lineWidth = wd; g.stroke(); g.shadowColor = 'transparent'; g.shadowOffsetY = 0;
    path(-wd * 0.06); g.strokeStyle = col; g.lineWidth = wd * 0.72; g.stroke(); path(-wd * 0.18); g.strokeStyle = tone(col, 0.5, 0.85); g.lineWidth = wd * 0.24; g.stroke(); g.restore();
  }
  function ball(g, x, y, r, col, o) {
    o = o || {}; g.save(); if (o.a !== undefined) g.globalAlpha *= clamp(o.a, 0, 1); g.shadowColor = o.glow ? tone(col, 0.3, o.glow) : 'rgba(0,0,0,.35)'; g.shadowBlur = o.glow ? r * 1.2 : r * 0.4; g.shadowOffsetY = o.glow ? 0 : r * 0.14;
    const q = g.createRadialGradient(x - r * 0.35, y - r * 0.42, r * 0.06, x, y, r * 1.08); q.addColorStop(0, tone(col, 0.72)); q.addColorStop(0.42, tone(col, 0.05)); q.addColorStop(1, tone(col, -0.48)); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.restore();
  }
  /* بروتين: كتلة لينة شبه شفافة بحافة مضيئة */
  function blob(g, x, y, rx, ry, col, C, o) {
    o = o || {}; const dk = C.theme === 'dark', s = o.seed || 0; g.save(); if (o.a !== undefined) g.globalAlpha *= clamp(o.a, 0, 1); g.beginPath();
    for (let i = 0; i <= 54; i++) { const a = i / 54 * TAU, k = 1 + 0.045 * sin(a * 3 + s) + 0.03 * sin(a * 5 + s * 2 + (o.t || 0) * 0.7), px = Math.sign(cos(a)) * Math.pow(Math.abs(cos(a)), o.sq || 0.8), py = Math.sign(sin(a)) * Math.pow(Math.abs(sin(a)), o.sq || 0.8); g[i ? 'lineTo' : 'moveTo'](x + px * rx * k, y + py * ry * k); } g.closePath();
    const q = g.createRadialGradient(x - rx * 0.35, y - ry * 0.45, 2, x, y, Math.max(rx, ry) * 1.15), A = o.solid || 0.5; q.addColorStop(0, tone(col, 0.6, A)); q.addColorStop(0.55, tone(col, 0.05, A * 0.86)); q.addColorStop(1, tone(col, dk ? -0.4 : -0.12, Math.min(1, A * 1.25))); g.shadowColor = 'rgba(0,0,0,.28)'; g.shadowBlur = 8; g.shadowOffsetY = 2; g.fillStyle = q; g.fill(); g.shadowColor = 'transparent';
    g.strokeStyle = tone(col, dk ? 0.4 : -0.22, 0.85); g.lineWidth = 1.5; g.stroke(); g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.ellipse(x - rx * 0.38, y - ry * 0.6, rx * 0.26, ry * 0.1, -0.2, 0, TAU); g.fill(); g.restore();
  }
  /* قاعدة نيتروجينية: البيورين أطول بنهاية بارزة، والبيريميدين أقصر بنهاية غائرة. A مع T وU زاوية، وG مع C قوس */
  const LONG = 34, SHORT = 25, RISE = 64;
  function nuc(g, K, x, y, dir, b, bw, o) {
    o = o || {}; const s = (o.s === undefined ? 1 : o.s) * (o.k || 1), len = (isPurine(b) ? LONG : SHORT) * s, col = BASE[b], W = bw / 2, at = b === 'A' || b === 'T' || b === 'U', d = (isPurine(b) ? 1 : -1) * Math.min(5, W * 0.7) * Math.min(1, s); if (len < 1.5) return;
    g.save(); if (o.a !== undefined) g.globalAlpha *= clamp(o.a, 0, 1); const e = y + dir * (len - Math.max(0, d)), tip = e + dir * d; g.beginPath(); g.moveTo(x - W, y); g.lineTo(x - W, e); if (at) { g.lineTo(x, tip); g.lineTo(x + W, e); } else g.quadraticCurveTo(x, e + dir * d * 2, x + W, e); g.lineTo(x + W, y); g.closePath();
    if (o.glow) { g.shadowColor = tone(col, 0.35, o.glow); g.shadowBlur = 14; } const q = g.createLinearGradient(x - W, 0, x + W, 0); q.addColorStop(0, tone(col, -0.3)); q.addColorStop(0.3, tone(col, 0.28)); q.addColorStop(0.62, col); q.addColorStop(1, tone(col, -0.38)); g.fillStyle = q; g.fill(); g.shadowColor = 'transparent'; g.strokeStyle = tone(col, -0.5, 0.55); g.lineWidth = 0.8; g.stroke();
    if (s > 0.62 && o.letter !== false) { const fs = Math.min(15, Math.max(10.5, bw * 0.72)); g.font = '800 ' + fs + 'px ' + K.FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'ltr'; g.lineJoin = 'round'; g.strokeStyle = tone(col, -0.62, 0.9); g.lineWidth = 2.6; const ly = y + dir * (len * 0.5 + 2); g.strokeText(b, x, ly); g.fillStyle = '#fff'; g.fillText(b, x, ly); } g.restore();
  }
  /* الروابط الهيدروجينية: نقاط بين القاعدتين، اثنتان أو ثلاث */
  function hbonds(g, C, x, y, dir, b, bw, a, k) { const n = bonds(b), m = y + dir * ((isPurine(b) ? LONG : SHORT) + 2.5) * (k || 1); g.save(); g.globalAlpha *= clamp(a, 0, 1); g.fillStyle = C.theme === 'dark' ? '#fdfae0' : '#0b3a47'; for (let i = 0; i < n; i++) { const px = x + (i - (n - 1) / 2) * bw * 0.32, lift = (b === 'G' || b === 'C' ? 1 - Math.pow((i - (n - 1) / 2) / 1.5, 2) : 0.5) * (isPurine(b) ? 1 : -1) * 3 * dir; g.beginPath(); g.arc(px, m + lift, 1.35, 0, TAU); g.fill(); } g.restore(); }
  /* هيكل سكر وفوسفات: أنبوب وحبات فوسفات بين النيوكليوتيدات */
  function backbone(g, pts, col, wd, o) { tube(g, pts, col, wd, o); if (!o || !o.beads) return; g.save(); if (o.a !== undefined) g.globalAlpha *= clamp(o.a, 0, 1); o.beads.forEach(p => ball(g, p[0], p[1], wd * 0.62, col)); g.restore(); }
  function arrow(g, x0, y, x1, col, a) { const d = Math.sign(x1 - x0); g.save(); g.globalAlpha *= a === undefined ? 1 : a; g.strokeStyle = g.fillStyle = col; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1 - d * 5, y); g.stroke(); g.beginPath(); g.moveTo(x1, y); g.lineTo(x1 - d * 8, y - 4.6); g.lineTo(x1 - d * 8, y + 4.6); g.closePath(); g.fill(); g.restore(); }

  function quests(K, box, labels) {
    const r = K.row(box); r.setAttribute('role', 'list'); r.setAttribute('aria-label', 'الخطوات');
    const cs = labels.map(() => r.appendChild(K.h('span', { role: 'listitem', class: 'lab22-sketch', style: 'flex:1 1 auto;text-align:center;font-size:.78rem;padding:4px 7px;border-radius:10px' }))); if (labels.length > 4) { r.style.cssText = 'display:grid;gap:4px;grid-template-columns:repeat(' + labels.length + ',minmax(0,1fr))'; cs.forEach(c => { c.style.padding = '4px 1px'; c.style.fontSize = '.75rem'; }); }
    const show = (done, now) => cs.forEach((c, i) => { const d = done[i]; c.textContent = (d ? '✓ ' : i + 1 + ' ') + labels[i]; c.style.color = d ? 'var(--ui-ok)' : i === now ? 'var(--ui-text)' : ''; c.style.borderColor = d || i === now ? 'var(--ui-ok)' : ''; c.style.borderStyle = d || i === now ? 'solid' : ''; }); show([]); return show;
  }
  function panel(K, box) { const p = box.appendChild(K.h('div', { class: 'lab22-box', style: 'gap:8px' })); return fn => { const had = p.contains(document.activeElement); p.textContent = ''; fn(p); if (had) { const b = p.querySelector('button:not(:disabled),input'); if (b) b.focus({ preventScroll: true }); } }; }
  const prompt = (K, box) => box.appendChild(K.h('span', { class: 'lab22-label', style: 'margin:0;font-size:.92rem', 'aria-live': 'polite' }));
  const baseBtn = (b, col) => { b.style.direction = 'ltr'; b.style.fontSize = '1.05rem'; b.style.fontWeight = '800'; b.style.borderBottom = '4px solid ' + col; return wide(b); };
  const stack = (K, p, opts, fn) => { const r = p.appendChild(K.h('div', { role: 'group', style: 'display:grid;gap:6px' })); opts.forEach(o => K.button(r, o.label, () => fn(o.value))); };
  const legend = (g, K, C, items, w, y) => { const sl = w / items.length; items.forEach((q, i) => { const x = w - sl * (i + 0.5); g.font = '700 11.5px ' + K.FONT; const tw = Math.min(g.measureText(q[0]).width, sl - 28), x1 = x + (tw + 22) / 2; tube(g, [[x1 - 13, y], [x1, y]], q[1], 6); K.text(g, q[0], x1 - 19, y + 0.5, { size: 11.5, align: 'right', max: sl - 26 }); }); };

  /* ===================== 10-2 التبويب 1: الفك وارتباط القواعد ===================== */
  function pairTab(box, K) {
    let ready = false, open = 0, n = 0, step = 0, u = 0, shown = 0, fin = 0, twist = 0, last = '', cv = null, pend = 0; const N = TOP.length, H = 372;
    const show = quests(K, box, ['الفك', 'قالب أول', 'قالب ثان', 'الناتج']); cv = K.canvas(box, { height: H, alt: '', draw: draw });
    const ask = prompt(K, box), fill = panel(K, box), say = K.feedback(box);
    const stage = () => step === 0 ? 0 : n < N ? 1 : n < 2 * N ? 2 : 3;
    function auto() { while (n < 2 * N && !isHand(n)) n++; }
    function ui() {
      const s = stage(); show([s > 0, s > 1, s > 2, fin], fin ? -1 : s); fill(p => {
        if (s === 0) {
          ask.textContent = 'اسحب المنزلق ليتقدم إنزيم الهيليكيز ويفصل السلسلتين.'; const sl = K.slider(p, { label: 'أزواج القواعد المنفصلة', min: 0, max: N, step: 1, value: open, format: v => v + ' من ' + N, onInput: v => {
            open = v; if (v === N) { step = 1; say('انفصلت السلسلتان بعد انكسار الروابط الهيدروجينية، وصارت كل منهما قالبا (ص 274–275).', 'ok'); ui(); } else say(v ? 'يفك الهيليكيز الالتواء وتنكسر الروابط الهيدروجينية أمامك.' : 'الحلزون المزدوج مغلق، والقواعد مرتبطة في أزواج.', ''); alt(); cv.redraw(); } }); sl.input.style.direction = 'ltr';
        } else if (s < 3) {
          const q = ADD[n]; ask.textContent = 'القالب ' + (q.side ? 'السفلي' : 'العلوي') + ': أي قاعدة ترتبط مع ' + q.t + ' عند الطرف ' + P3 + '؟'; const r = K.row(p); r.style.direction = 'ltr';
          ['A', 'T', 'G', 'C'].forEach(b => baseBtn(K.button(r, b, () => { const a = pairPick(q.t, b); if (a.ok) { n++; const before = stage(); auto(); let t = a.text; if (stage() !== s) t += s === 1 ? ' أكمل إنزيم البلمرة بقية السلسلة بالقاعدة نفسها، والقالب الثاني معاكس في الاتجاه فتبدأ إضافته من اليمين.' : ' اكتمل الجزيئان.'; say(t, 'ok'); ui(); } else say(a.text, 'bad'); alt(); cv.redraw(); }), BASE[b]));
        } else if (!fin) { ask.textContent = 'مم يتكون كل جزيء ناتج؟'; stack(K, p, MADE, v => { const a = madePick(v); say(a.text, a.ok ? 'ok' : 'bad'); if (a.ok) { fin = 1; ui(); alt(); cv.redraw(); } }); }
        else { ask.textContent = 'من جزيء واحد نتج جزيئان متماثلان.'; K.button(p, 'أعد التجربة', () => { open = n = step = fin = 0; u = shown = twist = 0; say('الحلزون المزدوج مغلق، والقواعد مرتبطة في أزواج.', ''); ui(); cv.redraw(); }); }
      }); alt();
    }
    function alt() { const s = stage() === 0 ? 'جزيء DNA حلزوني مزدوج، انفصل منه ' + open + ' من ' + N + ' أزواج.' : 'سلسلتان أصليتان منفصلتان. أضيف إلى القالب العلوي ' + Math.min(n, N) + ' نيوكليوتيدات وإلى السفلي ' + Math.max(0, n - N) + ' من ' + N + (fin ? '. نتج جزيئان في كل منهما سلسلة أصلية وسلسلة جديدة.' : '.'); if (cv && s !== last) { last = s; cv.setAlt(s); } }
    function draw(g, w, h, t, dt, C) {
      if (!ready) return; motes(g, w, h, t, C, COL.g1);
      u = ease(K, u, step ? N + 2.4 : open, dt, 4); shown = K.reduced() ? n : shown < n ? Math.min(n, shown + dt * (n - shown > 1.2 ? 5 : 2.6)) : n; twist = ease(K, twist, fin, dt, 2.2);
      const c = h / 2 - 4, half = RISE / 2, D = 88, x0 = 34, pitch = (w - 2 * x0) / (N - 1), bw = Math.min(27, pitch * 0.7), fx = x0 + (u - 0.5) * pitch, X = i => x0 + i * pitch, T = (s, x, y, o) => K.text(g, s, x, y, Object.assign({ size: 12, color: C.ink }, o || {}));
      const phi = x => x > fx ? Math.pow((x - fx) / pitch, 1.15) * 0.62 + 0.02 * sin(t * 0.8) : 0, gap = x => D * smooth((fx - x) / (pitch * 1.9)), mid = w / 2, mol = x => twist * (x - mid) / pitch * 0.5;
      const xs = []; for (let i = 0; i <= 90; i++) xs.push(x0 - 18 + (w - 2 * x0 + 36) * i / 90);
      const yT = x => u > N + 2 ? c - D - half * cos(mol(x)) : c - gap(x) - half * cos(phi(x)), yL = x => u > N + 2 ? c + D + half * cos(mol(x)) : c + gap(x) + half * cos(phi(x)), sT = x => u > N + 2 ? sin(mol(x)) : sin(phi(x));
      const strandY = (side, neu) => x => neu ? (side ? c + D - half * cos(mol(x)) : c - D + half * cos(mol(x))) : side ? yL(x) : yT(x);
      const line = f => xs.map(x => [x, f(x) + 0.9 * sin(t * 0.9 + x * 0.03)]), beads = f => TOP.split('').slice(1).map((_, i) => [X(i) + pitch / 2, f(X(i) + pitch / 2) + 0.9 * sin(t * 0.9 + (X(i) + pitch / 2) * 0.03)]);
      const O = { beads: null }, back = [], front = [];
      const isNew = Math.max(0, shown), lastX = side => { const k = clamp(isNew - side * N, 0, N); return side ? X(N - 1) + pitch * (0.5 - k) : X(0) + pitch * (k - 0.5); };
      /* السلسلتان الأصليتان: ما خلف الحلزون يرسم أولا */
      const cut = (f, s) => { const segs = []; let cur = null; line(f).forEach((p, i) => { const b = s(xs[i]) < -0.02; if (!cur || cur.b !== b) { const n2 = { b: b, p: cur ? [cur.p[cur.p.length - 1]] : [] }; segs.push(n2); cur = n2; } cur.p.push(p); }); return segs; };
      const layers = [[yT, x => sT(x), COL.old, 0], [yL, x => -sT(x), COL.old, 1]];
      layers.forEach(q => cut(q[0], q[1]).forEach(z => (z.b ? back : front).push([z.p, q[2]])));
      back.forEach(q => tube(g, q[0], tone1(q[1], C), 8.5));
      for (let side = 0; side < 2; side++) if (isNew > side * N && twist > 0.02) cut(strandY(side, 1), x => side ? sin(mol(x)) : -sin(mol(x))).filter(z => z.b).forEach(z => tube(g, z.p, tone1(COL.g1, C), 8.5));
      /* القواعد الأصلية */
      for (let i = 0; i < N; i++) {
        const x = X(i), a = phi(x), cs = u > N + 2 ? cos(mol(x)) : cos(a), ks = Math.abs(cs), q = ADD[n], hot = stage() > 0 && stage() < 3 && q.i === i;
        nuc(g, K, x, yT(x), cs > 0 ? 1 : -1, TOP[i], bw, { s: ks, glow: hot && !q.side ? 0.6 + 0.4 * sin(t * 4) : 0 }); nuc(g, K, x, yL(x), cs > 0 ? -1 : 1, LOW[i], bw, { s: ks, glow: hot && q.side ? 0.6 + 0.4 * sin(t * 4) : 0 });
        const closed = u > N + 2 ? 0 : 1 - smooth(gap(x) / 9); if (closed > 0.02 && ks > 0.6) hbonds(g, C, x, yT(x), cs > 0 ? 1 : -1, TOP[i], bw, closed, ks);
      }
      /* السلسلتان الجديدتان: كل نيوكليوتيد يصل إلى الطرف 3' */
      ADD.forEach((q, k) => { const p = clamp(shown - k, 0, 1); if (p <= 0) return; const e = smooth(p), x = X(q.i), f = strandY(q.side, 1), cs = cos(mol(x)), dir = (q.side ? 1 : -1) * (cs > 0 ? 1 : -1), from = q.side ? -1 : 1, b = DNA[q.t]; g.save(); g.globalAlpha *= Math.min(1, p * 2); const dy = (1 - e) * (q.side ? -46 : 46), dx = (1 - e) * from * 34; nuc(g, K, x + dx, f(x) + dy, dir, b, bw, { s: Math.abs(cs) }); if (e < 1) ball(g, x + dx, f(x) + dy, 5, COL.g1); g.restore(); if (e > 0.85 && Math.abs(cs) > 0.6) hbonds(g, C, x, q.side ? yL(x) : yT(x), (q.side ? -1 : 1) * (cs > 0 ? 1 : -1), q.t, bw, (e - 0.85) * 6.6, Math.abs(cs)); });
      for (let side = 0; side < 2; side++) { const done = Math.floor(clamp(isNew - side * N, 0, N)); if (!done) continue; const f = strandY(side, 1), a = side ? X(N - done) - (done === N ? 18 : pitch * 0.42) : X(0) - 18, b = side ? X(N - 1) + 18 : X(done - 1) + (done === N ? 18 : pitch * 0.42), pts = xs.filter(x => x > a && x < b); const path = [a].concat(pts, [b]);
        if (twist > 0.02) cut(f, x => side ? sin(mol(x)) : -sin(mol(x))).filter(z => !z.b).forEach(z => tube(g, z.p, COL.g1, 8.5)); else backbone(g, path.map(x => [x, f(x) + 0.9 * sin(t * 0.9 + x * 0.03)]), COL.g1, 8.5, { beads: beads(f).filter(p => p[0] > a && p[0] < b) }); }
      front.forEach(q => tube(g, q[0], q[1], 8.5)); if (twist < 0.02) [yT, yL].forEach((f, k) => beads(f).forEach(p => { if ((k ? -1 : 1) * sT(p[0]) > -0.02) ball(g, p[0], p[1], 5.2, COL.old); }));
      /* الهيليكيز */
      if (stage() === 0 || u < N + 1) { const hx = clamp(fx + 6, 4, w + 60), sp = open - u; blob(g, hx, c, 25, 40, COL.hel, C, { t: t, solid: 0.62, seed: u }); g.save(); g.strokeStyle = tone(COL.hel, 0.6, 0.8); g.lineWidth = 2; g.beginPath(); g.arc(hx, c, 11, t * 0.6 + u, t * 0.6 + u + 4.4); g.stroke(); g.restore(); chip(g, K, C, 'هيليكيز', hx, c + 58, COL.hel, { w: w }); if (Math.abs(sp) > 0.05) arrow(g, hx - 10, c - 52, hx + 14, tone(COL.hel, C.theme === 'dark' ? 0.4 : -0.2)); }
      /* إنزيم البلمرة عند موضع الإضافة */
      const s = stage(); if ((s === 1 || s === 2) && u > N + 1.2) { const q = ADD[Math.min(2 * N - 1, Math.floor(shown + 0.001))], px = X(q.i), py = strandY(q.side, 1)(px); blob(g, px, py + (q.side ? 4 : -4), pitch * 0.72, 38, COL.pol, C, { t: t, solid: 0.3, seed: 2 }); if (shown >= n) T('؟', px, py + (q.side ? 10 : -10), { size: 20, weight: 800, color: C.theme === 'dark' ? '#fff' : C.ink }); chip(g, K, C, 'إنزيم بلمرة DNA', px, py + (q.side ? -34 : 34), COL.pol, { w: w }); }
      /* اتجاه السلاسل */
      const xl = 9, xr = w - 9; if (twist < 0.5) { const f = 1 - twist * 2; g.save(); g.globalAlpha *= f; endMark(g, C, 3, xl, yT(X(0) - 18), COL.old); const eT = yT(X(N - 1) + 18), eL = yL(X(N - 1) + 18), em = (eT + eL) / 2, ed = (eT <= eL ? 1 : -1) * Math.max(15, Math.abs(eL - eT) / 2); endMark(g, C, 5, xr, em - ed, COL.old); endMark(g, C, 5, xl, yL(X(0) - 18), COL.old); endMark(g, C, 3, xr, em + ed, COL.old);
        if (isNew >= 1) endMark(g, C, 5, xl, strandY(0, 1)(X(0) - 18), COL.g1); if (isNew >= 1 && isNew < N) endMark(g, C, 3, lastX(0) + 13, strandY(0, 1)(lastX(0)) + 15, COL.g1); if (isNew >= N) endMark(g, C, 3, xr, strandY(0, 1)(X(N)), COL.g1);
        if (isNew >= N + 1) endMark(g, C, 5, xr, strandY(1, 1)(X(N)), COL.g1); if (isNew >= N + 1 && isNew < 2 * N) endMark(g, C, 3, lastX(1) - 13, strandY(1, 1)(lastX(1)) - 15, COL.g1); if (isNew >= 2 * N) endMark(g, C, 3, xl, strandY(1, 1)(X(0) - 18), COL.g1); g.restore(); }
      legend(g, K, C, n ? [['سلسلة أصلية', COL.old], ['سلسلة جديدة', COL.g1]] : [['سلسلتان أصليتان', COL.old]], w, h - 13);
    }
    function tone1(c, C) { const v = rgb(c).map(x => Math.round(x * (C.theme === 'dark' ? 0.62 : 0.8))); return '#' + v.map(x => x.toString(16).padStart(2, '0')).join(''); }
    K.conclusion(box, 'تنفصل خلال التضاعف سلاسل DNA الأصلية لتعمل بوصفها قوالب، فينتج جزيء DNA مكون من سلسلة أصلية وأخرى جديدة.', 274); K.sketch(box);
    say('الحلزون المزدوج مغلق، والقواعد مرتبطة في أزواج.', ''); ready = true; ui(); cv.redraw();
  }

  /* ===================== 10-2 التبويب 2: شوكة التضاعف ===================== */
  function forkTab(box, K) {
    let ready = false, step = 0, q = 0, pos = 25, p = 0, off = 'none', last = '', cv = null; const H = 356, rv = { fork: 0, primers: 0, pol: 0, lig: 0 };
    const show = quests(K, box, ['الإنزيمات', 'الثانوية', 'السبب', 'التعطيل']); cv = K.canvas(box, { height: H, alt: '', draw: draw }); const ask = prompt(K, box), fill = panel(K, box), say = K.feedback(box); const tried = new Set();
    const OFFS = ['helicase', 'primase', 'pol', 'ligase', null], blocked = () => step < 4 ? OFFS[step] : off === 'none' ? null : off;
    const slider = p2 => { const s = K.slider(p2, { label: 'تقدم الشوكة', min: 4, max: P_MAX, step: 1, value: pos, format: v => v >= P_MAX ? 'النهاية' : v < 10 ? 'البداية' : v < 17 ? 'قطعة أولى' : v < 24 ? 'قطعة ثانية' : 'قطعة ثالثة', onInput: v => { pos = v; alt(); cv.redraw(); } }); s.input.style.direction = 'ltr'; };
    function ui() {
      show([step > 3, q > 0, q > 1, tried.size > 1], step < 4 ? 0 : q < 2 ? q + 1 : 3); fill(b => {
        if (step < 4) {
          ask.textContent = STEPS[step].ask; const r = b.appendChild(K.h('div', { role: 'group', 'aria-label': 'الإنزيمات', style: 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px' }));
          ENZ.forEach(e => K.button(r, e.label, () => { const a = enzymePick(step, e.id); say(a.text, a.ok ? 'ok' : 'bad'); if (a.ok) { step++; if (step === 4) pos = 25; ui(); cv.redraw(); } }));
        } else if (q === 0) { slider(b); ask.textContent = 'حرك الشوكة ذهابا وإيابا: أي السلسلتين الجديدتين هي الثانوية؟'; const r = K.row(b); SIDE.forEach(o => wide(K.button(r, o.label, () => { const a = sidePick(o.value); say(a.text, a.ok ? 'ok' : 'bad'); if (a.ok) { q = 1; ui(); cv.redraw(); } }))); }
        else if (q === 1) { slider(b); ask.textContent = 'لماذا تصنع السلسلة الثانوية قطعا؟'; stack(K, b, WHY, v => { const a = whyPick(v); say(a.text, a.ok ? 'ok' : 'bad'); if (a.ok) { q = 2; ui(); cv.redraw(); } }); }
        else { ask.textContent = 'عطل إنزيما واحدا وتوقع ما يتوقف.'; slider(b); K.choice(b, { label: 'الإنزيم الغائب', options: [{ value: 'none', label: 'لا شيء' }].concat(ENZ.map(e => ({ value: e.id, label: e.label }))), value: off, onChange: v => { off = v; if (v !== 'none') tried.add(v); say(OFF_TEXT[v], v === 'none' ? 'ok' : ''); show([1, 1, 1, tried.size > 1], 3); alt(); cv.redraw(); } }); }
      }); alt();
    }
    function alt() { const s = forkState(pos, blocked()), txt = !s.fork ? 'حلزون DNA مزدوج مغلق.' : 'شوكة تضاعف تتقدم نحو اليمين. ' + (!s.primers ? 'السلسلتان منفردتان بلا قطع أولية.' : !s.lead ? 'على كل قالب قطع RNA أولية فقط.' : 'السلسلة العليا متواصلة، والسفلى ' + s.frags.length + ' قطع، المربوط منها ' + s.frags.filter(f => f.joined).length + '.'); if (cv && txt !== last) { last = txt; cv.setAlt(txt); } }
    const hue = i => 'ATGCCATGAGTCTACGGATCATGCTTAGCAGTCCTA'[i % 36];
    function draw(g, w, h, t, dt, C) {
      if (!ready) return; motes(g, w, h, t, C, COL.hel); const bl = blocked(), has = id => { const o = { helicase: 0, primase: 1, pol: 2, ligase: 3 }; return step < 4 ? step > o[id] : off !== id; };
      const target = has('helicase') ? pos : 0; p = K.reduced() ? target : p + clamp(target - p, -dt * 22, dt * 22); ['fork', 'primers', 'pol', 'lig'].forEach((k, i) => { rv[k] = ease(K, rv[k], has(ENZ[i].id) ? 1 : 0, dt, k === 'pol' ? 1.7 : 4); });
      const s = forkState(p, has('primase') ? has('pol') ? has('ligase') ? null : 'ligase' : 'pol' : 'primase'), c = h / 2 - 12, u = (w - 44) / UNITS, x0 = 24, X = i => x0 + i * u, fx = X(p < 0.4 ? -1.4 : s.fork), half = 17, D = 82, dk = C.theme === 'dark', T = (a, x, y, o) => K.text(g, a, x, y, Object.assign({ size: 12, color: C.ink }, o || {}));
      const gap = x => D * smooth((fx - x) / (u * 8)), phi = x => x > fx ? (x - fx) / u * 0.62 : 0, tw = 0.03 * sin(t * 0.7), yT = x => c - gap(x) - half * cos(phi(x) + tw), yL = x => c + gap(x) + half * cos(phi(x) + tw), sn = x => sin(phi(x) + tw), jit = x => 0.8 * sin(t * 0.8 + x * 0.04);
      const xa = 14, xb = w - 14, xs = []; for (let i = 0; i <= 120; i++) xs.push(mix(xa, xb, i / 120));
      const split = (f, sg) => { const o = []; let cur = null; xs.forEach(x => { const b = sg * sn(x) < -0.05; if (!cur || cur.b !== b) { const z = { b: b, p: cur ? [cur.p[cur.p.length - 1]] : [] }; o.push(z); cur = z; } cur.p.push([x, f(x) + jit(x)]); }); return o; };
      const dim = '#' + rgb(COL.old).map(v => Math.round(v * (dk ? 0.6 : 0.78)).toString(16).padStart(2, '0')).join(''), A = split(yT, 1), B = split(yL, -1);
      A.concat(B).filter(z => z.b).forEach(z => tube(g, z.p, dim, 6.5));
      /* درجات السلم الصغيرة: لونان لكل زوج، والمنفردة جذوع قصيرة */
      const stick = (x, y0, y1, col, a) => { if (Math.abs(y1 - y0) < 1) return; g.save(); if (a !== undefined) g.globalAlpha *= a; const z = g.createLinearGradient(x - u * 0.34, 0, x + u * 0.34, 0); z.addColorStop(0, tone(col, -0.25)); z.addColorStop(0.4, tone(col, 0.35)); z.addColorStop(1, tone(col, -0.3)); g.strokeStyle = z; g.lineWidth = Math.max(3, u * 0.6); g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke(); g.restore(); };
      const leadEnd = (s.leadPrimer ? PRIMER : 0) + Math.max(0, s.lead - PRIMER) * rv.pol, inLead = i => rv.primers > 0.5 && i < (s.lead ? Math.min(leadEnd, s.lead) : PRIMER) && s.leadPrimer, inLag = i => s.frags.some(f => i < f.right && i >= f.right - Math.max(PRIMER, f.len * rv.pol));
      for (let i = 0; i < UNITS; i++) { const x = X(i + 0.5), b = hue(i), j = jit(x), g0 = gap(x), yt = yT(x) + j, yl = yL(x) + j, m = (yt + yl) / 2; if (x > w - 16) break;
        if (g0 < 3) { stick(x, yt, m - 0.6, BASE[b]); stick(x, yl, m + 0.6, BASE[DNA[b]]); }
        else { const l = Math.min(15, half * 0.88); stick(x, yt, yt + l, BASE[b]); stick(x, yl, yl - l, BASE[DNA[b]]); if (inLead(i)) stick(x, yt + 2 * half + 1, yt + l + 2, BASE[DNA[b]]); if (inLag(i)) stick(x, yl - 2 * half - 1, yl - l - 2, BASE[b]); } }
      /* بروتينات السلاسل المنفردة */
      const ssb = (x, y) => ball(g, x, y, 6.5, '#8fb4c9', { a: 0.55 * rv.fork }); for (let i = 1; i < s.fork - 2; i += 2.2) { const x = X(i), j = Math.floor(i); if (gap(x) < 16) continue; if (!inLead(j) && i > (s.lead ? leadEnd : PRIMER) + 0.8) ssb(x, yT(x) + 19); if (!inLag(j) && !inLag(j - 1) && !inLag(j + 1)) ssb(x, yL(x) - 19); }
      /* السلسلة العليا الجديدة */
      const seg2 = (a, b, f, col, o) => { const pts = []; const n = Math.max(3, Math.ceil((b - a) * 2)); for (let i = 0; i <= n; i++) { const x = X(mix(a, b, i / n)); pts.push([x, f(x) + jit(x)]); } if (b - a > 0.15) tube(g, pts, col, 6.5, o); }, fT = x => yT(x) + 2 * half, fL = x => yL(x) - 2 * half;
      const glow = sin(t * 2.4) * 0.5 + 0.5; if (s.leadPrimer) { if (s.lead) seg2(0, Math.max(PRIMER, leadEnd), fT, COL.g1, {}); seg2(0, PRIMER, fT, COL.primer, { a: rv.primers }); }
      s.frags.forEach(f => { const len = f.len * rv.pol, l = f.right - Math.max(0, len); if (len > 0.2) seg2(l + (f.k === 0 ? 0 : f.done ? 0.32 : 0), f.right - 0.32, fL, COL.g1, {}); if (f.primer) seg2(f.right - PRIMER, f.right - 0.25, fL, COL.primer, { a: rv.primers }); });
      /* الفجوة أو الرابط بين القطع */
      s.frags.forEach(f => { if (f.primer) return; const x = X(f.right), y = fL(x) + jit(x), nx = s.frags[f.k + 1]; if (!nx) return; if (f.joined) { seg2(f.right - 0.6, f.right + 0.6, fL, COL.g1, { a: rv.lig }); if (rv.lig > 0.1) { ball(g, x, y - 1, 9 * rv.lig, COL.lig, { a: 0.55, glow: 0.8 }); } } if (!f.joined || rv.lig < 0.5) { g.save(); g.strokeStyle = C.red; g.lineWidth = 2; g.globalAlpha *= 0.6 + 0.4 * glow; g.beginPath(); g.arc(x, y, 10, 0, TAU); g.stroke(); g.restore(); } });
      A.concat(B).filter(z => !z.b).forEach(z => tube(g, z.p, COL.old, 6.5));
      /* إنزيمات البلمرة */
      if (s.lead && rv.pol > 0.05) { const x = X(Math.max(PRIMER, leadEnd)); blob(g, x + 1, fT(x) - 11, 17, 24, COL.pol, C, { t: t, solid: 0.42, a: rv.pol, seed: 1 }); const f = s.frags.filter(z => !z.done).pop(); if (f) { const xx = X(f.right - Math.max(PRIMER, f.len * rv.pol)); blob(g, xx - 1, fL(xx) + 11, 17, 24, COL.pol, C, { t: t, solid: 0.42, a: rv.pol, seed: 4 }); }
        const aCol = tone(COL.g1, dk ? 0.45 : -0.35); if (leadEnd > 6) arrow(g, X(2.2), fT(X(3)) + 17, X(Math.min(9, leadEnd)), aCol, rv.pol); s.frags.forEach(z => { if (z.len > 3) arrow(g, X(z.right - 0.6), fL(X(z.right - 3)) - 16, X(z.right - 0.6 - Math.min(4.6, z.len)), aCol, rv.pol); }); }
      /* الهيليكيز */
      if (step > 0 && has('helicase')) { blob(g, fx + 8, c, 19, 29, COL.hel, C, { t: t, solid: 0.66, seed: p, a: rv.fork }); g.strokeStyle = tone(COL.hel, 0.65, 0.85); g.lineWidth = 2; g.beginPath(); g.arc(fx + 8, c, 8, t + p * 0.5, t + p * 0.5 + 4.4); g.stroke(); arrow(g, w - 74, c - 66, w - 34, tone(COL.hel, dk ? 0.45 : -0.2)); }
      if (s.fork > 7) chip(g, K, C, 'اتجاه الشوكة', w - 54, c - 84, COL.hel, { w: w, a: rv.fork }); else if (step === 0) chip(g, K, C, 'DNA الأصلي', w / 2, c + 42, COL.old, { w: w });
      if (s.fork > 5) { endMark(g, C, 3, 9, yT(X(0)) - 13, COL.old); endMark(g, C, 5, 9, yL(X(0)) + 13, COL.old); if (s.leadPrimer && rv.primers > 0.5) endMark(g, C, 5, 9, fT(X(0)) + 15, COL.g1); }
      if (s.lead > 8 && rv.pol > 0.9) endMark(g, C, 3, X(leadEnd) + 6, fT(X(leadEnd)) + 24, COL.g1);
      endMark(g, C, 5, w - 8, c - 34, COL.old); endMark(g, C, 3, w - 8, c + 34, COL.old);
      if (q > 0) { const lx = 84; chip(g, K, C, 'السلسلة الرئيسة', lx, 18, COL.g1, { w: w }); chip(g, K, C, 'السلسلة الثانوية', lx, h - 47, COL.g1, { w: w }); if (s.frags.length && s.lead) chip(g, K, C, 'قطع أوكازاكي', lx + 104, h - 47, COL.g1, { w: w }); }
      const items = [['أصلية', COL.old]]; if (s.lead) items.push(['جديدة', COL.g1]); if (s.primers) items.push(['RNA أولي', COL.primer]); legend(g, K, C, items, w, h - 14);
    }
    K.conclusion(box, 'تصنع السلسلة الرئيسة بصورة متواصلة، أما السلسلة الثانوية فتصنع بصورة غير متواصلة، بتكوين قطع أوكازاكي.', 276); K.sketch(box);
    say('يسهم في التضاعف أربعة إنزيمات. اختر كل واحد في وقته.', ''); ready = true; ui(); cv.redraw();
  }

  /* ===================== 10-2 التبويب 3: الأجيال ===================== */
  function genTab(box, K) {
    let ready = false, g0 = 0, last = '', cv = null; const H = 396, grow = [1, 0, 0, 0], GC = [COL.old, COL.g1, COL.g2, COL.g3];
    const show = quests(K, box, ['التضاعف الأول', 'الثاني', 'الثالث']); cv = K.canvas(box, { height: H, alt: '', draw: draw }); const ask = prompt(K, box), fill = panel(K, box), say = K.feedback(box);
    function ui() {
      show([0, 1, 2].map(i => i < g0), g0); fill(p => {
        if (g0 < 3) { ask.textContent = ROUNDS[g0].ask; const r = K.row(p); ROUNDS[g0].opts.forEach(v => wide(K.button(r, String(v), () => { const a = roundPick(g0, v); say(a.text, a.ok ? 'ok' : 'bad'); if (a.ok) { g0++; ui(); cv.redraw(); } }))); }
        else { ask.textContent = 'من سلسلتين أصليتين نتجت 8 جزيئات.'; K.button(p, 'ابدأ من جزيء واحد', () => { g0 = 0; grow.fill(0); grow[0] = 1; say('جزيء واحد، سلسلتاه أصليتان.', ''); ui(); cv.redraw(); }); }
      }); const m = generation(g0), s = 'شجرة التضاعف حتى الجيل ' + g0 + ': عدد الجزيئات ' + m.length + '، يحمل منها سلسلة أصلية ' + withOld(m); if (s !== last) { last = s; cv.setAlt(s); }
    }
    /* حلزون صغير رأسي بسلسلتين ملونتين حسب جيل كل منهما */
    function helix(g, x, y, r, L, ca, cb, o) {
      const n = 46, tr = o.turns || 1.35, ph = o.ph || 0, dk = o.dk, P = s => { const a = []; for (let i = 0; i <= n; i++) { const k = i / n, th = k * tr * TAU + ph + s * Math.PI; a.push([x + r * cos(th), y - L / 2 + L * k, sin(th)]); } return a; }, A = P(0), B = P(1), W = Math.max(3.6, r * 0.42);
      const part = (pts, c, back) => { let cur = []; pts.forEach((p, i) => { if ((p[2] < 0) === back) cur.push(p); else { if (cur.length) { cur.push(p); flush(); } } }); flush(); function flush() { if (cur.length > 1) tube(g, cur, c, W, { glow: !back && c === COL.old ? 0.35 : 0 }); cur = []; } };
      g.save(); g.globalAlpha *= o.a === undefined ? 1 : o.a; const na = o.na === undefined ? 1 : o.na, nb = o.nb === undefined ? 1 : o.nb, al = (v, fn) => { if (v < 0.01) return; g.save(); g.globalAlpha *= v; fn(); g.restore(); }; al(na, () => part(A, ca, true)); al(nb, () => part(B, cb, true)); g.lineWidth = Math.max(1.6, L / 34); for (let i = 1; i < 11; i++) { const k = Math.round(i / 11 * n), p = A[k], q = B[k], m = (p[0] + q[0]) / 2, hu = ['A', 'C', 'T', 'G'][i % 4]; if (Math.abs(p[0] - q[0]) < W) continue; g.strokeStyle = tone(BASE[hu], dk ? 0.15 : 0, 0.9); al(na, () => { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(m, p[1]); g.stroke(); }); g.strokeStyle = tone(BASE[DNA[hu]], dk ? 0.15 : 0, 0.9); al(nb, () => { g.beginPath(); g.moveTo(m, p[1]); g.lineTo(q[0], p[1]); g.stroke(); }); } al(na, () => part(A, ca, false)); al(nb, () => part(B, cb, false)); g.restore();
    }
    function draw(g, w, h, t, dt, C) {
      if (!ready) return; motes(g, w, h, t, C, COL.old); const dk = C.theme === 'dark', Y = [48, 140, 232, 322], LL = [70, 66, 62, 58], R = [15, 14, 12.5, Math.min(11, w / 34)], X = (lv, i) => (i + 0.5) * w / Math.pow(2, lv);
      for (let lv = 1; lv <= 3; lv++) grow[lv] = g0 >= lv ? run(K, grow[lv], dt, 2.2) : 0;
      for (let lv = 1; lv <= 3; lv++) { const k = seg(grow[lv], 0, 0.4); if (k <= 0) continue; generation(lv).forEach((d, i) => { const px = X(lv - 1, i >> 1), py = Y[lv - 1] + LL[lv - 1] / 2 + 5, x = X(lv, i), y = Y[lv] - LL[lv] / 2 - 5, old = d.includes(0); g.save(); g.strokeStyle = old ? tone(COL.old, dk ? 0.1 : -0.1, 0.8 * k) : C.line; g.lineWidth = old ? 2.6 : 1.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(px, py); g.bezierCurveTo(px, py + 13, x, y - 13, mix(px, x, k), mix(py, y, k)); g.stroke(); g.restore(); }); }
      for (let lv = 0; lv <= 3; lv++) { const p = grow[lv]; if (p <= 0) continue; const m = generation(lv), k = lv ? seg(p, 0.15, 0.65) : 1, nk = lv ? seg(p, 0.55, 1) : 1; m.forEach((d, i) => { const px = lv ? X(lv - 1, i >> 1) : 0, x = lv ? mix(px, X(lv, i), k) : X(0, 0), y = lv ? mix(Y[lv - 1], Y[lv], k) : Y[0]; helix(g, x, y, R[lv], LL[lv], GC[d[0]], GC[d[1]], { a: lv ? Math.min(1, k * 2) : 1, na: lv && d[0] === lv ? nk : 1, nb: lv && d[1] === lv ? nk : 1, ph: 0.25 * sin(t * 0.5 + i + lv), dk: dk }); }); }
      const N = generation(g0); K.text(g, 'عدد الجزيئات: ' + N.length, w - 10, 22, { size: 13, weight: 800, align: 'right', color: C.ink }); K.text(g, 'فيها سلسلة أصلية: ' + withOld(N), w - 10, 42, { size: 12, align: 'right', color: dk ? tone(COL.old, 0.35) : tone(COL.old, -0.42), max: w / 2 - 34 });
      const names = ['أصلية', 'صنعت أولا', 'ثانيا', 'ثالثا']; legend(g, K, C, names.slice(0, g0 + 1).map((s, i) => [s, GC[i]]), w, h - 15);
    }
    K.conclusion(box, 'تنفصل سلاسل DNA الأصلي بعضها عن بعض، وتصبح حجر الأساس في إنتاج جزيئي DNA جديدين، يمكنهما بعد ذلك الانفصال لإنتاج أربعة جزيئات أخرى.', 274); K.sketch(box);
    say('جزيء واحد، سلسلتاه أصليتان.', ''); ready = true; ui(); cv.redraw();
  }

  window.BioLabs22.define('10-2', (el, K) => {
    const b = K.lab(el, { title: 'مختبر تضاعف DNA', goal: 'افصل سلسلتي DNA وابن لكل قالب سلسلة متممة، ثم تتبع مصير السلسلتين الأصليتين.' });
    K.tabs(b, [{ label: 'القواعد', mount: x => pairTab(x, K) }, { label: 'الشوكة', mount: x => forkTab(x, K) }, { label: 'الأجيال', mount: x => genTab(x, K) }]);
  });

  /* ===================== 10-3 التبويب 1: المترجم الحي ===================== */
  function liveTab(box, K) {
    let ready = false, n = 0, nS = 0, scene = 0, m = 0, ti = 0, a = 1, first = 'A', fin = 0, rel = 0, last = '', cv = null, cam = 0; const L = GENE.length, CN = MRNA.match(/.../g), H = 392, HANDS = 6;
    const show = quests(K, box, ['النسخ', 'الترجمة', 'البروتين']); cv = K.canvas(box, { height: H, alt: '', draw: draw }); const ask = prompt(K, box), fill = panel(K, box), say = K.feedback(box);
    function ui() {
      show([scene > 0, fin, fin], fin ? -1 : scene); fill(p => {
        if (!scene && n < L) {
          ask.textContent = n < HANDS ? 'النسخ في النواة: أي قاعدة يضيفها إنزيم بلمرة RNA مقابل ' + GENE[n] + '؟' : 'نسخت كودونين. يكمل الإنزيم بالقاعدة نفسها.';
          if (n < HANDS) { const r = K.row(p); r.style.direction = 'ltr'; ['A', 'U', 'G', 'C', 'T'].forEach(b => baseBtn(K.button(r, b, () => { const q = rnaPick(GENE[n], b); if (q.ok) n++; say(q.text + (q.ok && n === 1 ? ' يقرأ الإنزيم القالب من ' + P3 + ' إلى ' + P5 + '، فيبنى mRNA من ' + P5 + ' إلى ' + P3 + ' (ص 278).' : ''), q.ok ? 'ok' : 'bad'); ui(); cv.redraw(); }), BASE[b])); }
          else K.button(p, 'أكمل النسخ', () => { n = L; say('اكتمل mRNA. كل ثلاث قواعد فيه كودون (ص 279).', 'ok'); ui(); cv.redraw(); }, { primary: true });
        } else if (!scene) { ask.textContent = 'اكتمل mRNA. أين يترجم؟'; const r = K.row(p); [['يبقى في النواة', 0], ['ينتقل إلى السيتوبلازم', 1]].forEach(o => wide(K.button(r, o[0], () => { if (o[1]) { scene = 1; a = 1; say('خرج mRNA عبر ثقوب الغلاف النووي، وارتبطت نهايته ' + P5 + ' بالرايبوسوم (ص 278–279).', 'ok'); ui(); } else say('النسخ في النواة، لكن الرايبوسومات في السيتوبلازم (ص 279).', 'bad'); cv.redraw(); }))); }
        else if (!fin) {
          const c = CN[ti]; ask.textContent = 'ابحث في المعجم عن الكودون '; ask.appendChild(K.h('b', { style: 'direction:ltr;unicode-bidi:isolate;color:var(--ui-ok);font-size:1.1rem', text: c })); ask.appendChild(document.createTextNode(' (' + (ti + 1) + ' من ' + CN.length + ')'));
          const ch = K.choice(p, { label: 'القاعدة الأولى', options: LET.map(b => ({ value: b, label: b })), value: first, onChange: b => { first = b; dict(); } }); ch.buttons.forEach((b, i) => baseBtn(b, BASE[LET[i]])); ch.buttons[0].parentNode.style.direction = 'ltr';
          const grid = p.appendChild(K.h('div', { role: 'group', 'aria-label': 'معجم الشفرة الوراثية', style: 'display:grid;direction:ltr;grid-template-columns:22px repeat(4,minmax(0,1fr));gap:4px;align-items:stretch' })); dict();
          function dict() {
            grid.textContent = ''; const hd = (s, col) => grid.appendChild(K.h('b', { style: 'text-align:center;align-self:center;font-size:.95rem;color:' + (s ? 'var(--ui-text)' : 'inherit') + (s && col ? ';border-bottom:3px solid ' + BASE[s] : ''), text: s, 'aria-hidden': 'true' })); hd('', 0); LET.forEach(b => hd(b, 1));
            LET.forEach(t => { hd(t, 0); LET.forEach(s => { const cell = first + s + t, aa = CODE[cell], b = K.button(grid, cell === 'AUG' ? 'ميثيونين (بدء)' : nameOf(aa), () => { const q = codonPick(c, cell); say(q.text, q.ok ? 'ok' : q.near ? '' : 'bad'); if (!q.ok) return; if (q.stop) { fin = 1; } else { ti++; } a = K.reduced() ? 1 : 0; ui(); cv.redraw(); }); b.style.cssText = 'padding:2px 1px;min-width:0;font-size:.74rem;line-height:1.25;direction:rtl;border-bottom:3px solid ' + tone(AA[aa][1], 0, 0.85); b.setAttribute('aria-label', 'الثانية ' + s + '، الثالثة ' + t + ': ' + nameOf(aa)); }); });
          }
          p.appendChild(K.h('span', { class: 'lab22-src', style: 'white-space:normal', text: 'العمود: القاعدة الثانية. الصف: القاعدة الثالثة. (معجم الشفرة، ص 279)' }));
        } else { ask.textContent = 'ترجمت 6 كودونات إلى 5 أحماض أمينية وإشارة انتهاء.'; K.button(p, 'أعد من البداية', () => { n = nS = scene = m = ti = fin = rel = 0; a = 1; first = 'A'; say('القالب جاهز، والإنزيم عند أول قاعدة.', ''); ui(); cv.redraw(); }); }
      }); alt();
    }
    function alt() { const s = !scene ? 'سلسلة DNA القالب مكتوبة من 3 إلى 5: ' + GENE + '. نسخ منها mRNA: ' + (MRNA.slice(0, n) || 'لا شيء بعد') : 'mRNA ' + MRNA + ' يمر في الرايبوسوم. السلسلة الناتجة: ' + (CN.slice(0, ti).map(c => nameOf(CODE[c])).join('، ') || 'لم تبدأ') + (fin ? '. تحرر البروتين.' : '. الكودون التالي ' + CN[ti] + '.'); if (cv && s !== last) { last = s; cv.setAlt(s); } }
    function draw(g, w, h, t, dt, C) {
      if (!ready) return; const dk = C.theme === 'dark', T = (s, x, y, o) => K.text(g, s, x, y, Object.assign({ size: 12, color: C.ink }, o || {})); motes(g, w, h, t, C, m < 0.5 ? COL.rna : COL.ribo);
      nS = K.reduced() ? n : nS < n ? Math.min(n, nS + dt * (n - nS > 1.5 ? 6 : 3)) : n; m = ease(K, m, scene && nS >= n ? 1 : 0, dt, 1.9); a = run(K, a, m > 0.9 ? dt : 0, 1.9); rel = fin ? (a >= 1 ? run(K, rel, dt, 2) : 0) : 0;
      const P = clamp(w / 13, 24, 30), bw = P * 0.8, cur = fin ? CN.length - 2 : ti - 1, arrive = seg(a, 0, 0.45), bond = seg(a, 0.42, 0.6), shift = cur > 0 && !fin ? seg(a, 0.6, 1) : 1, R = fin || cur <= 0 ? Math.max(0, cur) : cur - 1 + shift;
      const lo = (w / 2 - 50) / P, camA = clamp(nS + 0.5, Math.min(lo, L / 2), Math.max(L - 1 - lo, L / 2)), camB = 3 * R + 1; cam = ease(K, cam, m > 0.3 ? camB : camA, dt, a < 1 && m > 0.95 ? 40 : 5); const X = i => w / 2 + (i - cam) * P, my = mix(172, 326, smooth(m)) + 1.2 * sin(t * 0.8), jit = x => 1.1 * sin(t * 0.7 + x * 0.025);
      const vis = x => x > -P && x < w + P, end0 = -0.8, endAt = k => k - 0.2, linePts = (i0, i1, f) => { const o = [], k = Math.max(2, Math.ceil((i1 - i0) * 3)); for (let i = 0; i <= k; i++) { const x = X(mix(i0, i1, i / k)); o.push([x, f(x) + jit(x)]); } return o; };
      /* ---- النواة: DNA مفتوح حول الإنزيم ---- */
      if (m < 0.98) {
        g.save(); g.globalAlpha *= 1 - smooth(m * 1.3); const up = -90 * smooth(m), ty = 172 - RISE + up, px = X(nS >= L ? L + 3 : nS), gapD = x => 118 * (nS >= L ? 1 : smooth((px + P * 2.6 - x) / (P * 2.2))), cy = x => ty + RISE + gapD(x);
        tube(g, linePts(-1, L, cy), COL.old, 9); for (let i = 0; i < L; i++) { const x = X(i); if (!vis(x)) continue; const j = jit(x); nuc(g, K, x, cy(x) + j, -1, DNA[GENE[i]], bw, { a: 0.8 }); if (gapD(x) < 4) hbonds(g, C, x, ty + j, 1, GENE[i], bw, 1); }
        for (let i = 0; i < L; i++) { const x = X(i); if (vis(x)) nuc(g, K, x, ty + jit(x), 1, GENE[i], bw, { glow: i === n && nS >= n ? 0.6 + 0.4 * sin(t * 4) : 0 }); } tube(g, linePts(-1, L, () => ty), COL.old, 9);
        endMark(g, C, 3, X(-1) - 9, ty + jit(X(-1)), COL.old); endMark(g, C, 5, X(L) + 9, ty, COL.old); endMark(g, C, 5, X(-1) - 9, cy(X(-1)), COL.old); endMark(g, C, 3, X(L) + 9, cy(X(L)) + (nS < L - 3 ? 5 : 0), COL.old);
        if (nS < L) { blob(g, X(nS) + 2, ty + 30, P * 1.5, 62, COL.pol, C, { t: t, solid: 0.3, seed: 3 }); if (nS >= n && n < HANDS) T('؟', X(n), ty + 48, { size: 20, weight: 800, color: dk ? '#fff' : C.ink }); arrow(g, X(nS) - 14, ty - 41, X(nS) + 18, tone(COL.pol, dk ? 0.4 : -0.3)); chip(g, K, C, 'إنزيم بلمرة RNA', X(nS), ty - 59, COL.pol, { w: w }); }
        chip(g, K, C, 'القالب', w - 34, ty - 18, COL.old, { w: w, size: 11 }); chip(g, K, C, 'السلسلة المتممة للقالب', w / 2, ty + RISE + 118 + 21, COL.old, { w: w, size: 11 }); T('النواة', w - 10, 18, { align: 'right', weight: 800, size: 13 }); g.restore();
      }
      /* الغلاف النووي بثقوبه يعبر المشهد عند الخروج */
      if (m > 0.02 && m < 0.98) { const ey = mix(h + 40, -40, m); g.save(); [0, 9].forEach(d => { g.lineCap = 'round'; for (let x = -40 + ((t * 0) % 90); x < w + 40; x += 104) { tube(g, [[x, ey + d], [x + 40, ey + d + 2], [x + 80, ey + d]], '#5f86b8', 5); } }); g.restore(); }
      /* ---- mRNA ---- */
      const k = Math.min(L, nS), ts = seg(m, 0.75, 1), ph = K.reduced() ? 1 : 1, spread = rel; if (m > 0.5) ribo(g, C, w, t, my, P, ts, spread, true);
      if (k > 0) {
        for (let i = 0; i < Math.ceil(k); i++) { const e = smooth(k - i), x = X(i); if (!vis(x)) continue; const y = my + jit(x) + (1 - e) * 46, cod = Math.floor(i / 3), hot = m > 0.9 && !fin && cod === ti && a >= 1; nuc(g, K, x + (1 - e) * 30, y, -1, MRNA[i], bw, { a: Math.min(1, e * 2) * (fin && m > 0.9 ? 1 - 0.55 * rel : 1), glow: hot ? 0.55 + 0.45 * sin(t * 4) : 0 }); if (m < 0.05 && e > 0.9) hbonds(g, C, x, my - RISE + jit(x), 1, GENE[i], bw, 1); }
        tube(g, linePts(end0, endAt(k), () => my), COL.rna, 9, { a: fin ? 1 - 0.55 * rel : 1 }); endMark(g, C, 5, X(end0) - 9, my, COL.rna); endMark(g, C, 3, X(endAt(k)) + 10, my + (m < 0.5 ? 12 : 0), COL.rna); if (m < 0.5) chip(g, K, C, 'mRNA', Math.max(30, X(Math.max(0, k - 3))), my + 18, COL.rna, { w: w, size: 11, a: 1 - m * 2 });
        /* حدود الكودونات */
        if (nS > 2.9) CN.forEach((c, i) => { if (3 * i + 3 > k + 0.01) return; const x0 = X(3 * i - 0.42), x1 = X(3 * i + 2.42); if (x1 < 0 || x0 > w) return; g.save(); g.globalAlpha *= (m < 0.5 ? 0.9 : ts) * (fin ? 1 - rel * 0.6 : 1); g.strokeStyle = m > 0.5 && i === ti && !fin ? C.amber : C.muted; g.lineWidth = 2; const by = my + (m < 0.5 ? 32 : 11); g.beginPath(); g.moveTo(x0, by - 3); g.lineTo(x0, by); g.lineTo(x1, by); g.lineTo(x1, by - 3); g.stroke(); g.restore(); });
      }
      /* ---- الترجمة ---- */
      if (m > 0.6) {
        g.save(); g.globalAlpha *= ts; const cx = i => X(3 * i + 1), topY = my - RISE - 92;
        const trna = (i, x, y, al, rot) => { g.save(); g.globalAlpha *= al; g.translate(x, y); g.rotate(rot || 0); const an = over(CN[i], ANTI), by = -RISE; for (let j = 0; j < 3; j++) nuc(g, K, (j - 1) * P, by, 1, an[j], bw, {}); tube(g, [[-P * 1.35, by], [P * 1.35, by]], COL.trna, 9); const ring = (sx, sy, r0, a0) => { const o = [[sx * 4, sy]]; for (let q = 0; q <= 20; q++) { const th = a0 + q / 20 * (TAU - 0.9); o.push([sx * (24 + r0 * cos(th)), sy - 4 + r0 * sin(th)]); } o.push([sx * 4, sy - 8]); return o; };
          tube(g, ring(1, by - 38, 11, Math.PI - 0.45 + 0.9), COL.trna, 5.5); tube(g, ring(-1, by - 38, 11, Math.PI - 0.45 + 0.9), COL.trna, 5.5); for (let q = 0; q < 6; q++) { g.strokeStyle = tone(COL.trna, dk ? 0.55 : 0.4, 0.9); g.lineWidth = 2.4; g.beginPath(); g.moveTo(-6, by - 10 - q * 9.5); g.lineTo(6, by - 10 - q * 9.5); g.stroke(); } tube(g, [[-6.5, by - 2], [-6.5, by - 72]], COL.trna, 5.5); tube(g, [[6.5, by - 2], [6.5, by - 64]], COL.trna, 5.5); g.restore(); };
        const out = fin ? rel : 0, last2 = fin ? CN.length - 2 : cur;
        if (cur >= 1 && !fin) { if (cur >= 2 && a < 0.45) trna(cur - 2, cx(cur - 2) - 60 * arrive, my - 46 * arrive, 1 - arrive, -0.3 * arrive); trna(cur - 1, cx(cur - 1), my, 1); }
        if (cur >= 0) { const inn = fin ? 1 : arrive; trna(last2, cx(last2) + (1 - inn) * 90, my - (1 - inn) * 60 - out * 40, Math.min(1, inn * 1.6) * (1 - out), (1 - inn) * 0.3); if (fin && a < 1) trna(last2 - 1, cx(last2 - 1), my, 1 - arrive); }
        if (fin) { const fx = cx(CN.length - 1), e = arrive; blob(g, fx + (1 - e) * 80, my - 88 - (1 - e) * 40 - out * 40, 32, 54, '#e14b4b', C, { t: t, solid: 0.62, a: Math.min(1, e * 1.5) * (1 - out) }); if (out < 0.4) chip(g, K, C, 'عامل إطلاق', fx, my - 158, '#e14b4b', { w: w, a: e * (1 - out * 2.5) }); }
        /* السلسلة: تتعلق بآخر tRNA، ثم تتحرر صفا واحدا */
        if (cur >= 0) {
          const cnt = last2 + 1, q = fin ? last2 : cur === 0 ? 0 : cur - 1 + bond, ax = fin ? cx(last2) : cur === 0 ? cx(0) + (1 - arrive) * 90 : mix(cx(cur - 1), cx(cur), bond), ay = topY - (cur === 0 && !fin ? (1 - arrive) * 60 : 0), free = smooth(out), sl = Math.min(64, (w - 16) / 5), rr = 14;
          const pos = i => { const d = q - i; let x, y; if (d < 0) { x = cx(i) + (1 - arrive) * 90; y = topY - (1 - arrive) * 60; } else { const e = Math.min(1, d); x = ax - (d <= 1 ? 20 * d : 20 + 27 * (d - 1)); y = ay - (d <= 1 ? 25 * e : 25 + 7 * sin((d - 1) * 1.6)); } return [mix(x, w / 2 + (i - (cnt - 1) / 2) * sl, free), mix(y, 150 + 6 * sin(t + i), free)]; };
          const pts = []; for (let i = 0; i < cnt; i++) pts.push(pos(i)); const linked = pts.slice(0, fin || cur === 0 ? cnt : bond > 0.5 ? cnt : cnt - 1); if (linked.length > 1) { g.save(); g.strokeStyle = dk ? '#dfe9e6' : '#3f5f66'; g.lineWidth = 4; g.lineJoin = 'round'; g.beginPath(); linked.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.stroke(); g.restore(); }
          pts.forEach((p, i) => { ball(g, p[0], p[1], rr + 4 * free, AA[CODE[CN[i]]][1], { glow: i === cnt - 1 && a > 0.4 && a < 1 ? 0.8 : 0 }); if (free > 0.7) label2(g, K, nameOf(CODE[CN[i]]), p[0], p[1] + 32, sl - 4, C, (free - 0.7) * 3.3); });
          if (!fin && arrive > 0.6) chip(g, K, C, nameOf(CODE[CN[cur]]), pts[cnt - 1][0] + 48, pts[cnt - 1][1] - 21, AA[CODE[CN[cur]]][1], { w: w, a: arrive });
        }
        if (!fin && a >= 1) { const x = cx(ti); T('؟', x, my - 104, { size: 30, weight: 800, color: C.amber }); }
        if (!fin || out < 0.3) { const o = 1 - out * 3; ['E', 'P', 'A'].forEach((s, i) => chip(g, K, C, s, w / 2 + (i - 1) * 3 * P, my + 33, COL.ribo, { a: o, size: 12.5 })); }
        T('السيتوبلازم', w - 10, 18, { align: 'right', weight: 800, size: 13 }); if (fin && out > 0.5) T('عديد الببتيد (البروتين)', w / 2, 100, { size: 14, weight: 800 }); g.restore();
      }
      if (m > 0.5) ribo(g, C, w, t, my, P, ts, spread, false);
    }
    /* الرايبوسوم وحدتان: الكبيرة خلف tRNA والصغيرة تحت mRNA */
    function ribo(g, C, w, t, my, P, a, out, back) { const o = smooth(out), al = a * (1 - o); if (back) { blob(g, w / 2, my - 88 - 60 * o, P * 5, 88, COL.ribo, C, { a: al, solid: 0.34, sq: 0.7, seed: 1, t: t }); blob(g, w / 2, my + 22 + 26 * o, P * 4.7, 30, '#8a86c9', C, { a: al, solid: 0.42, sq: 0.7, seed: 4, t: t }); if (o < 0.1) [-1.5, 1.5].forEach(d => { g.save(); g.globalAlpha *= a * 0.5; g.strokeStyle = tone(COL.ribo, C.theme === 'dark' ? 0.4 : -0.3); g.lineWidth = 1.2; g.setLineDash([4, 5]); g.beginPath(); g.moveTo(w / 2 + d * P, my - 160); g.lineTo(w / 2 + d * P, my - 8); g.stroke(); g.restore(); }); } }
    K.conclusion(box, 'يقرأ إنزيم بلمرة RNA القالب ويبني mRNA، ثم يترجم الرايبوسوم كودوناته إلى سلسلة من الأحماض الأمينية تنتهي عند كودون الانتهاء.', '278–282'); K.sketch(box);
    say('القالب جاهز، والإنزيم عند أول قاعدة.', ''); ready = true; ui(); cv.redraw();
  }
  /* اسم من كلمتين على سطرين */
  function label2(g, K, s, x, y, max, C, a) { g.save(); g.globalAlpha *= a === undefined ? 1 : clamp(a, 0, 1); const p = s.split(' '); p.forEach((q, i) => K.text(g, q, x, y + (i - (p.length - 1) / 2) * 13, { size: 11.5, color: C.ink, max: max })); g.restore(); }

  /* ===================== 10-3 التبويب 2: الطفرات ===================== */
  function mutTab(box, K) {
    let ready = false, op = 'sub', pos = 5, base = null, delOn = false, last = '', cv = null, e = null, flash = 0; const done = [0, 0, 0, 0, 0], H = 400, xs = {}, bx = {};
    const show = quests(K, box, QUESTS.map(q => q.short)), goal = box.appendChild(K.h('p', { class: 'lab22-fb', style: 'border-color:var(--ui-warn,#f2b632)' }));
    cv = K.canvas(box, { height: H, alt: '', draw: draw });
    const ops = K.choice(box, { label: 'نوع التغير', options: [{ value: 'sub', label: 'استبدال' }, { value: 'ins', label: 'إضافة' }, { value: 'del', label: 'حذف' }], value: op, onChange: v => { op = v; base = null; delOn = v === 'del'; ctl(); sync(); } }); ops.buttons.forEach(wide);
    const sl = K.slider(box, { label: 'الموضع في القالب', min: POS_MIN + 1, max: POS_MAX + 1, step: 1, value: pos + 1, format: v => 'القاعدة ' + v, onInput: v => { pos = v - 1; if (op === 'sub') base = null; sync(); } }); sl.input.style.direction = 'ltr';
    const fill = panel(K, box), say = K.feedback(box), tip = box.appendChild(K.h('p', { class: 'lab22-goal' }));
    K.on(cv.el, 'click', ev => { const b = cv.el.getBoundingClientRect(), x = ev.clientX - b.left; let best = -1, d = 1e9; Object.keys(xs).forEach(i => { if (+i >= 0 && Math.abs(xs[i] - x) < d) { d = Math.abs(xs[i] - x); best = +i; } }); if (best < POS_MIN || best > POS_MAX) { say('اترك كودون البدء وكودون الانتهاء، واختر قاعدة بينهما.', ''); return; } pos = best; sl.set(pos + 1); if (op === 'sub') base = null; sync(); });
    const mut = () => op === 'del' ? (delOn ? { op: 'del', pos: pos } : null) : { op: op, pos: pos, base: base };
    function ctl() {
      fill(p => {
        const r = K.row(p); if (op !== 'del') { r.style.direction = 'ltr'; ['A', 'T', 'G', 'C'].forEach(b => { const q = baseBtn(K.button(r, b, () => { base = b; sync(); }), BASE[b]); q.setAttribute('aria-label', (op === 'sub' ? 'ضع بدلها ' : 'أضف ') + b); q.dataset.b = b; }); }
        else wide(K.button(r, 'احذف القاعدة المحددة', () => { delOn = true; sync(); }, { primary: true })); const back = K.button(p, 'أعد الجين الأصلي', () => { base = null; delOn = false; sync(); }); back.dataset.back = 1;
      });
    }
    function sync() {
      const m = mut(); e = effect(GENE, m); const i = QUESTS.findIndex((q, k) => !done[k] && q.kind === e.kind); if (i >= 0) { done[i] = 1; flash = 1; }
      say(explain(m, e), i >= 0 ? 'ok' : '');
      const nx = nextQuest(done); show(done, nx); goal.textContent = nx < 0 ? 'أكملت الأنواع الخمسة. قارن: استبدال قاعدة يمس كودونا واحدا، والإزاحة تمس كل ما بعدها.' : 'المهمة: ' + QUESTS[nx].ask; const hinted = nx >= 0 && e.kind !== 'none' && i < 0; tip.textContent = hinted ? 'تلميح للمهمة: ' + QUESTS[nx].hint : ''; tip.style.display = hinted ? '' : 'none';
      box.querySelectorAll('[data-b]').forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.b === base)); }); const s = 'الجين: ' + e.gene + '. mRNA: ' + transcribe(e.gene) + '. البروتين الأصلي: ' + e.before.aas.map(nameOf).join('، ') + '. البروتين الآن: ' + e.after.aas.map(nameOf).join('، ') + '. النتيجة: ' + KIND[e.kind]; if (s !== last) { last = s; cv.setAlt(s); } cv.redraw();
    }
    function draw(g, w, h, t, dt, C) {
      if (!ready) return; motes(g, w, h, t, C, COL.rna); const dk = C.theme === 'dark', T = (s, x, y, o) => K.text(g, s, x, y, Object.assign({ size: 12, color: C.ink }, o || {})), m = mut(), act = e.kind !== 'none', col = act || op === 'sub' ? m : null;
      const cols = 19, x0 = 20, P = (w - 2 * x0) / cols, bw = P * 0.86, X = i => x0 + (i + 0.5) * P, ty = 150, ry = ty + 58, k0 = 0.86, jit = x => 0.8 * sin(t * 0.7 + x * 0.03);
      /* هوية كل قاعدة ثابتة، فتنزلق إلى مكانها الجديد: -1 هي المضافة */
      const ids = GENE.split('').map((_, i) => i); if (act && m.op === 'ins') ids.splice(m.pos, 0, -1); if (act && m.op === 'del') ids.splice(m.pos, 1); const rna = transcribe(e.gene), r = e.after;
      ids.forEach((id, i) => { if (xs[id] === undefined) xs[id] = X(i); xs[id] = ease(K, xs[id], X(i), dt, 6); }); if (!ids.includes(-1)) delete xs[-1]; const hit = act ? m.pos : -1, first = act ? 3 * e.codon : 99, shifted = act && m.op !== 'sub';
      /* البروتين الأصلي مرجعا */
      const ORG = e.before.aas, by = 42, R = Math.min(15, P * 1.05), cx = i => X(3 * i + 1);
      T('البروتين الأصلي', w - 8, 14, { size: 12.5, weight: 800, align: 'right' }); chain(ORG, by, R * 0.86, (a, i) => false, C); const low = (a, i) => i % 2 ? (/ /.test(nameOf(a)) ? 20 : 13) : / /.test(nameOf(a)) ? 6 : 0, wideX = 3 * P + 16; ORG.forEach((a, i) => label2(g, K, nameOf(a), cx(i), by + 25 + low(a, i), wideX, C, 0.95)); stop(cx(5), by, R * 0.86, C); T('انتهاء', cx(5), by + 38, { size: 11.5 });
      /* شريط يضيء منطقة الإزاحة */
      if (act) { const xa = X(shifted ? hit : first) - P / 2 - 1, xb = shifted ? X(ids.length - 1) + P / 2 + 1 : X(first + 2) + P / 2 + 1, z = g.createLinearGradient(xa, 0, xb, 0), cc = e.kind === 'silent' ? '#2fae72' : '#e2563f'; z.addColorStop(0, tone(cc, 0.1, 0.34)); z.addColorStop(1, tone(cc, 0.1, shifted ? 0.1 : 0.34)); g.fillStyle = z; round(g, xa, ty - 14, xb - xa, 90, 10); g.fill(); }
      /* الجين والرسول */
      const letters = e.gene; ids.forEach((id, i) => { const x = xs[id], j = jit(x), sel = id === pos && !act || act && i === hit && m.op !== 'del', dead = r.stopped && i >= r.end; g.save(); if (dead) g.globalAlpha *= 0.42; nuc(g, K, x, ty + j, 1, letters[i], bw, { k: k0, glow: sel ? 0.6 + 0.4 * sin(t * 4) : 0 }); nuc(g, K, x, ry + j, -1, rna[i], bw, { k: k0, glow: act && i === hit && m.op !== 'del' ? 0.7 : 0 }); g.restore(); });
      const n = ids.length, L0 = X(0) - P * 0.7, L1 = X(n - 1) + P * 0.7, ln = y => { const o = []; for (let i = 0; i <= 40; i++) { const x = mix(L0, L1, i / 40); o.push([x, y + jit(x)]); } return o; }; tube(g, ln(ty), COL.old, 7); tube(g, ln(ry), COL.rna, 7);
      endMark(g, C, 3, L0 - 7, ty, COL.old); endMark(g, C, 5, L1 + 8, ty, COL.old); endMark(g, C, 5, L0 - 7, ry, COL.rna); endMark(g, C, 3, L1 + 8, ry, COL.rna); T('قالب DNA', w - 8, ty - 44, { size: 12, weight: 800, align: 'right' }); T('mRNA', 8, ry + 38, { size: 12, weight: 800, align: 'left' });
      /* المؤشر */
      const mx = act && m.op === 'del' ? X(hit) - P / 2 : act ? xs[ids[hit]] : op === 'ins' ? X(pos) - P / 2 : X(pos), py = ty - 13 + 1.6 * sin(t * 3); g.fillStyle = C.amber; g.beginPath(); g.moveTo(mx, py + 5); g.lineTo(mx - 7, py - 7); g.lineTo(mx + 7, py - 7); g.closePath(); g.fill(); chip(g, K, C, act ? (m.op === 'ins' ? 'أضيفت ' + m.base : m.op === 'del' ? 'حذفت ' + GENE[m.pos] : GENE[m.pos] + ' صارت ' + m.base) : op === 'ins' ? 'أضف هنا' : 'القاعدة ' + GENE[pos], mx, ty - 31, C.amber, { w: w, size: 11.5 });
      if (act && m.op === 'del') { g.strokeStyle = C.red; g.lineWidth = 2; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(mx, ty - 2); g.lineTo(mx, ry + 4); g.stroke(); g.setLineDash([]); }
      /* أقواس الكودونات والبروتين الناتج */
      const yb = ry + 13, py2 = ry + 76, A = r.aas; r.codons.forEach((c, i) => { const xa = X(3 * i) - P * 0.42, xb = X(3 * i + 2) + P * 0.42, ch = act && c !== e.before.codons[i]; g.strokeStyle = ch ? (e.kind === 'silent' ? C.green : C.red) : C.muted; g.lineWidth = ch ? 2.6 : 1.8; g.beginPath(); g.moveTo(xa, yb - 4); g.lineTo(xa, yb); g.lineTo(xb, yb); g.lineTo(xb, yb - 4); g.stroke(); g.save(); g.strokeStyle = C.line; g.lineWidth = 1.2; g.setLineDash([2, 4]); g.beginPath(); g.moveTo(cx(i), yb + 3); g.lineTo(cx(i), py2 - R - 3); g.stroke(); g.restore(); });
      T('البروتين بعد الترجمة', w - 8, ry + 38, { size: 12.5, weight: 800, align: 'right' }); chain(A, py2, R, (a, i) => a !== ORG[i], C, !r.stopped); A.forEach((a, i) => label2(g, K, nameOf(a), cx(i), py2 + 28 + low(a, i), wideX, C)); if (r.stopped) { stop(cx(A.length), py2, R, C); T('انتهاء', cx(A.length), py2 + 28 + (A.length % 2 ? 13 : 0), { size: 11.5, color: A.length < ORG.length ? C.red : C.ink }); }
      /* ما ضاع من البروتين */
      if (r.stopped) for (let i = A.length + 1; i <= ORG.length; i++) { g.save(); g.strokeStyle = C.muted; g.setLineDash([3, 4]); g.lineWidth = 1.5; g.beginPath(); g.arc(cx(i), py2, R * 0.8, 0, TAU); g.stroke(); g.restore(); if (i === ORG.length) T('لم يترجم', cx(i) - (ORG.length > A.length + 1 ? 1.5 * P * (ORG.length - A.length - 1) : 0), py2 + 34, { size: 11.5, color: C.muted }); }
      flash = Math.max(0, flash - dt * 0.7); const vc = { none: C.muted, silent: '#2fae72', missense: '#e8913a', nonsense: '#e14b4b', ins: '#a855d0', del: '#a855d0' }[e.kind], vv = vc[0] === '#' ? vc : '#7f9aa0', pw = Math.min(w - 40, 236), py3 = h - 24; g.save(); if (flash > 0) { g.shadowColor = tone(vv, 0.2, flash); g.shadowBlur = 24; } round(g, (w - pw) / 2, py3 - 16, pw, 32, 16); const z = g.createLinearGradient(0, py3 - 16, 0, py3 + 16); z.addColorStop(0, tone(vv, 0.12, dk ? 0.55 : 0.32)); z.addColorStop(1, tone(vv, -0.2, dk ? 0.5 : 0.24)); g.fillStyle = z; g.fill(); g.shadowColor = 'transparent'; g.strokeStyle = tone(vv, 0.05); g.lineWidth = 1.6; g.stroke(); g.restore(); T(KIND[e.kind], w / 2, py3 + 0.5, { size: 14.5, weight: 800, max: pw - 20 });
      function chain(list, y, rad, bad, C, more) { g.save(); g.strokeStyle = dk ? '#cfe0dc' : '#5b7a80'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx(0), y); g.lineTo(cx(Math.max(0, list.length - 1)), y); g.stroke(); if (more) { g.setLineDash([1, 8]); g.beginPath(); g.moveTo(cx(list.length - 1) + rad + 6, y); g.lineTo(Math.min(w - 5, cx(list.length - 1) + rad + 34), y); g.stroke(); } g.restore(); list.forEach((a, i) => { ball(g, cx(i), y, rad, AA[a][1]); if (bad(a, i)) { g.strokeStyle = C.red; g.lineWidth = 2.4; g.beginPath(); g.arc(cx(i), y, rad + 3.6, 0, TAU); g.stroke(); } }); }
      function stop(x, y, rad, C) { g.save(); g.beginPath(); for (let i = 0; i < 8; i++) { const a = TAU * (i + 0.5) / 8; g[i ? 'lineTo' : 'moveTo'](x + rad * cos(a), y + rad * sin(a)); } g.closePath(); const z = g.createLinearGradient(0, y - rad, 0, y + rad); z.addColorStop(0, '#f58a80'); z.addColorStop(1, '#b52b2b'); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 5; g.fillStyle = z; g.fill(); g.shadowColor = 'transparent'; g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.stroke(); g.fillStyle = '#fff'; g.fillRect(x - rad * 0.45, y - 1.6, rad * 0.9, 3.2); g.restore(); }
    }
    K.conclusion(box, 'الطفرات الحساسة تغير الشفرة لتصبح لحمض أميني آخر، وغير الحساسة تغيرها إلى كودون توقف. والإضافة والحذف يسببان الإزاحة، لأنهما يغيران ترتيب الأحماض الأمينية.', 285); K.sketch(box);
    e = effect(GENE, null); ready = true; ctl(); sync();
  }

  window.BioLabs22.define('10-3', (el, K) => {
    const b = K.lab(el, { title: 'المترجم الحي: من الجين إلى البروتين', goal: 'انسخ جينا وترجمه كودونا كودونا، ثم غير قاعدة واحدة وراقب ما يحدث للبروتين.' });
    K.tabs(b, [{ label: 'النسخ والترجمة', mount: x => liveTab(x, K) }, { label: 'الطفرات', mount: x => mutTab(x, K) }]);
  });
})();
