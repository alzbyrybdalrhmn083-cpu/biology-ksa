/* =====================================================================
 * biology-ksa — js/sims/bio22/ch2.js — تجارب الفصل 2 «الجهاز العصبي»
 *   2-1: جهد الفعل (الصوديوم والبوتاسيوم، عتبة التنبيه، المضخة، ص 37–38) ثم التشابك العصبي (ص 41)
 *   2-2: السمبثاوي مقابل جار السمبثاوي: توازن الإشارتين، ثم تصنيف استجابات الجدول 2-1 (ص 45–47)
 *   2-3: أربع طرائق تؤثر بها العقاقير في التشابك العصبي، تعليمية وقائية (ص 48–52)
 * المنطق دوال خالصة تصدر إلى Node (tests/bio22-labs/ch2.js)، والرسم أسفلها للمتصفح فقط.
 * ===================================================================== */
(function () {
  'use strict';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k;
  const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  function rand(seed) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ---------- 1) جهد الفعل ----------
   * الموضع x على المحور من 1 (يمين، جهة المنبه) إلى 0. tau: الزمن منذ وصول الموجة إلى الموضع.
   * شدة المنبه 1..10 والعتبة 5 قيمتان داخليتان للرسم لا تعرضان رقما، فالكتاب لا يعطي قيمة للعتبة. */
  const AP = { THR: 5, SPEED: 0.42, START: 1.08, END: 3.7, SUB: 1.5, MIN: 0.6, REC: 0.55, MIXOUT: 0.24, MIXIN: 0.34 };
  const PUMP = { na: 3, k: 2 };   /* ص 38: ثلاثة صوديوم إلى الخارج مقابل اثنين بوتاسيوم إلى الداخل */
  const pumped = n => ({ naOut: PUMP.na * n, kIn: PUMP.k * n, net: (PUMP.na - PUMP.k) * n });
  const apStart = () => ({ grad: 1, rec: 1, wave: -1, kind: 'rest', s: 0 });
  const arrival = x => (AP.START - x) / AP.SPEED;
  /* انعكاس الشحنة عند موضع: 0 الداخل سالب، 1 الداخل موجب */
  const flip = tau => tau <= 0 ? 0 : smooth(tau / 0.3) * (1 - smooth((tau - 0.52) / 0.45));
  const naGate = tau => tau <= 0 ? 0 : smooth(tau / 0.12) * (1 - smooth((tau - 0.5) / 0.15));
  const kGate = tau => tau <= 0.4 ? 0 : smooth((tau - 0.4) / 0.15) * (1 - smooth((tau - 1) / 0.18));
  function apFire(s, strength) {
    if (s.wave >= 0) return s;
    const kind = s.grad < AP.MIN || s.rec < 1 ? 'flat' : strength < AP.THR ? 'sub' : 'ap';
    return { grad: s.grad, rec: kind === 'ap' ? 0 : s.rec, wave: 0, kind: kind, s: strength };
  }
  function apStep(s, pump, dt) {
    let grad = clamp(s.grad + (pump ? AP.MIXIN : -AP.MIXOUT) * dt, 0, 1), rec = s.rec, wave = s.wave, kind = s.kind;
    if (wave >= 0) { wave += dt; if (wave >= (kind === 'ap' ? AP.END : AP.SUB)) { wave = -1; kind = kind === 'ap' ? 'after' : 'rest'; } }
    else if (rec < 1 && pump) { rec = Math.min(1, rec + AP.REC * dt); if (rec >= 1) kind = 'rest'; }
    return { grad: grad, rec: rec, wave: wave, kind: kind, s: s.s };
  }
  function apSettle(s, pump) { for (let i = 0; i < 400; i++) s = apStep(s, pump, 0.05); return s; }
  const tauAt = (s, x) => s.kind === 'ap' && s.wave >= 0 ? s.wave - arrival(x) : -1;
  function apLocal(s, x) {
    const tau = tauAt(s, x);
    return { tau: tau, inside: flip(tau) > 0.5 ? 'positive' : 'negative', na: naGate(tau), k: kGate(tau), flip: flip(tau) };
  }
  function apPhase(s, pump) {
    if (s.kind === 'flat') return 'flat';
    if (s.kind === 'sub') return 'sub';
    if (s.kind === 'ap') { const t = s.wave - arrival(0.5); return t < 0.5 ? 'sodium' : t < 1.05 ? 'potassium' : 'pass'; }
    if (!pump) return s.grad < 0.02 ? 'mixed' : 'leaking';
    return s.rec < 1 || s.grad < 1 ? 'restoring' : 'rest';
  }
  /* منحنى شحنة داخل الخلية عند نقطة واحدة (نوعي): u من 0 إلى 1، والقيمة من 0 (سالب) إلى 1 (موجب) */
  const THR_LINE = 0.32;
  function trace(strength, u) {
    const lead = Math.min(strength / AP.THR, 1) * THR_LINE * smooth((u - 0.08) / 0.14);
    if (strength < AP.THR) return lead * (1 - smooth((u - 0.24) / 0.25));
    return Math.max(lead * (1 - smooth((u - 0.3) / 0.24)), smooth((u - 0.19) / 0.12) * (1 - smooth((u - 0.32) / 0.22)));
  }
  const AP_MISSIONS = [{ id: 'sub', label: 'منبه تحت العتبة' }, { id: 'ap', label: 'جهد فعل' }, { id: 'strong', label: 'منبه أقوى' }, { id: 'pump', label: 'إيقاف المضخة' }];
  /* المنبه الأقوى يحسب بعد جهد فعل سابق بمنبه أضعف منه، وإيقاف المضخة بعد زوال فرق التركيز */
  function apMissions(done, s, pump) {
    const d = { sub: !!done.sub, ap: done.ap || 0, strong: !!done.strong, pump: !!done.pump };
    if (s.kind === 'sub') d.sub = true;
    if (s.kind === 'ap') { if (d.ap && s.s > d.ap) d.strong = true; if (!d.ap || s.s < d.ap) d.ap = s.s; }
    if (!pump && s.grad <= 0.02) d.pump = true;
    return d;
  }

  /* ---------- 2) التشابك العصبي ----------
   * محاكاة صغيرة لنهاية المحور (y=0) والشق والخلية المجاورة (y=1). x من 0 إلى 1.
   * gate: آخر حدث مسموح به (1 وصول، 2 التحام، 3 إخراج، 4 ارتباط، 5 فتح القنوات، 6 زوال النواقل) */
  const EVENTS = [
    { id: 'arrive', label: 'يصل جهد الفعل إلى نهاية المحور', say: 'وصل جهد الفعل إلى نهاية محور الخلية العصبية. ماذا يحدث للحويصلات؟', hint: 'لا شيء يبدأ قبل وصول الإشارة الكهربائية إلى نهاية المحور.' },
    { id: 'fuse', label: 'تلتحم الحويصلات بالغشاء البلازمي', say: 'الحويصلات أكياس صغيرة تحمل النواقل العصبية، وقد التحمت بالغشاء البلازمي.', hint: 'النواقل ما زالت داخل الحويصلات، فكيف تصل الحويصلات إلى حافة الخلية؟' },
    { id: 'release', label: 'تتحرر النواقل العصبية بالإخراج الخلوي', say: 'تحررت النواقل بالإخراج الخلوي وبدأت تنتشر عبر التشابك.', hint: 'التحمت الحويصلات بالغشاء، فما الذي يخرج منها الآن؟' },
    { id: 'bind', label: 'ترتبط النواقل بالمستقبلات', say: 'ارتبطت النواقل بالمستقبلات على الزوائد الشجيرية للخلية المجاورة.', hint: 'النواقل تنتشر في الفراغ الآن. أين تصل قبل أن تؤثر في الخلية المجاورة؟' },
    { id: 'open', label: 'تفتح القنوات فينتج جهد فعل جديد', say: 'فتحت القنوات في الخلية المجاورة، فتولد جهد فعل جديد.', hint: 'النواقل مرتبطة بالمستقبلات. ما أثر هذا الارتباط في قنوات الخلية المجاورة؟' },
    { id: 'clear', label: 'تنتشر النواقل بعيدا أو يحللها إنزيم', say: 'لا تبقى النواقل طويلا: بعضها ينتشر بعيدا، وبعضها يحلله إنزيم، وقد يعاد تدويرها.', hint: 'اكتمل نقل الإشارة. ما مصير النواقل التي بقيت في التشابك؟' }
  ];
  function nextEvent(stage, id) {
    if (stage >= EVENTS.length) return { ok: false, stage: stage, say: 'اكتمل الترتيب.' };
    const e = EVENTS[stage]; return e.id === id ? { ok: true, stage: stage + 1, say: e.say } : { ok: false, stage: stage, say: 'ليس الآن. ' + e.hint };
  }
  const SITES = [0.36, 0.64, 0.24, 0.76], RECEPT = [0.09, 0.254, 0.418, 0.582, 0.746, 0.91], UPTAKE = [0.12, 0.5, 0.88], PERIOD = 3.4, PER_VES = 5, CAP = 46, DRUGS = 9;
  const synStart = seed => ({ r: rand(seed || 5), t: 0, clock: PERIOD, imp: -1, n: 0, post: -1, fires: 0, ves: SITES.map(() => ({ k: -1 })), mol: [], rec: RECEPT.map(() => ({ by: null, cool: 0, open: 0, plug: 0 })), flux: 0 });
  /* m: {gate, auto, release (عدد الحويصلات لكل سيال), block, trap, mimic, uptake} */
  function synStep(S, m, dt) {
    const r = S.r, gate = m.gate === undefined ? 6 : m.gate, G = () => (r() + r() + r() - 1.5) * 1.6;
    S.t += dt; S.clock += dt;
    if (m.auto && S.clock >= PERIOD && gate >= 1) { S.clock = 0; S.imp = 0; }
    if (S.imp >= 0 && S.imp < 1) S.imp = Math.min(1, S.imp + dt / 0.8);
    if (S.imp >= 1 && gate >= 2) { S.imp = -1; S.fires++; for (let i = 0; i < (m.release || 2); i++) if (S.ves[i].k < 0) S.ves[i].k = 0; }
    S.ves.forEach((v, i) => {
      if (v.k < 0) return; const was = v.k;
      v.k += dt * (v.k < 1 ? 1.5 : 1.1); if (gate < 3) v.k = Math.min(v.k, 1);
      if (was <= 1 && v.k > 1) for (let j = 0; j < PER_VES; j++) S.mol.push({ x: SITES[i] + (j - 2) * 0.012, y: 0.02, vy: 0.42, type: 'nt', st: 'free', used: false, id: S.n++, a: 1, k: 0 });
      if (v.k >= 2) v.k = -1;
    });
    /* عقار مشابه للناقل يدخل الشق ويحل محله */
    const drugs = S.mol.filter(o => o.type === 'drug' && o.st !== 'gone');
    if (m.mimic) for (let i = drugs.length; i < DRUGS; i++) S.mol.push({ x: r() < 0.5 ? 0 : 1, y: 0.3 + r() * 0.5, vy: 0.2, type: 'drug', st: 'free', used: false, id: S.n++, a: 0, k: 0 });
    else drugs.forEach(o => { free(S, o); o.st = 'gone'; });
    S.rec.forEach((q, i) => {
      const plug = m.block && i !== 3; q.plug = clamp(q.plug + (plug ? dt : -dt) / 0.7, 0, 1); if (plug && q.by) free(S, q.by);
      q.cool = Math.max(0, q.cool - dt); q.open += ((q.by && gate >= 5 ? 1 : 0) - q.open) * Math.min(1, dt * 5);
      if (q.by && gate >= 5 && q.open > 0.6 && S.post < 0) S.post = 0;
    });
    if (S.post >= 0) { S.post += dt / 1.3; if (S.post >= 1) S.post = S.rec.some(q => q.open > 0.6) ? 0 : -1; }
    S.mol.forEach(o => {
      if (o.st === 'gone') { o.a -= dt * 1.6; o.y += o.vy * dt * 0.4; return; }
      o.a = Math.min(1, o.a + dt * 1.5);
      if (o.st === 'bound') { o.k += dt; if (gate >= 6 && o.k > (o.type === 'drug' ? 6 : 1.1)) { free(S, o); o.used = o.type !== 'drug' && !m.trap; o.vy = -0.3; } return; }
      if (o.st === 'up') { o.k += dt / 0.6; o.y = 0.06 - o.k * 0.3; if (o.k >= 1) o.st = 'gone'; return; }
      o.x += G() * Math.sqrt(dt) * 0.085; o.y += o.vy * dt + G() * Math.sqrt(dt) * 0.10;
      if (o.x < 0.02) o.x = 0.04 - o.x; if (o.x > 0.98) o.x = 1.96 - o.x;
      if (o.y > 0.93) { o.y = 0.93; if (gate >= 4 && !o.used) o.vy = m.uptake || m.trap || o.type === 'drug' ? -0.3 : -0.12; if (o.k > 2 && gate >= 6 && !m.trap && o.type === 'nt') o.used = true; }
      if (o.y < 0.07) { o.y = 0.07; o.vy = o.used ? 0 : 0.34; }
      o.k += dt;
      if (gate >= 4 && !o.used && o.y > 0.74) {
        const i = RECEPT.findIndex((x, n) => Math.abs(x - o.x) < 0.062 && !S.rec[n].by && !S.rec[n].cool && S.rec[n].plug < 0.3);
        if (i >= 0) { S.rec[i].by = o; o.st = 'bound'; o.k = 0; o.at = i; o.x = RECEPT[i]; o.y = 0.94; return; }
      }
      if (o.type !== 'nt' || m.trap || gate < 6) return;
      if (o.k > 2.4) o.used = true;
      if (m.uptake) {
        if (!o.used) return; o.vy = -0.5;
        const u = UPTAKE.reduce((a, b) => Math.abs(b - o.x) < Math.abs(a - o.x) ? b : a); o.x += clamp(u - o.x, -0.3 * dt, 0.3 * dt);
        if (o.y < 0.16 && Math.abs(u - o.x) < 0.045) { o.st = 'up'; o.k = 0; o.x = u; }
      } else if (o.used || S.t > 0) {
        /* مصيران في الكتاب: انتشار بعيدا، أو تحليل بإنزيم ثم تدوير */
        if (!o.used && o.k < 1.6) return; o.used = true;
        if (o.id % 2) { o.vy = 0; o.x += (o.x < 0.5 ? -1 : 1) * 0.36 * dt; if (o.x < 0.06 || o.x > 0.94) o.st = 'gone'; }
        else { o.cut = Math.min(1, (o.cut || 0) + dt / 0.5); o.vy = -0.26; if (o.y < 0.14) { o.st = 'gone'; o.vy = -0.6; } }
      }
    });
    const live = S.mol.filter(o => o.type === 'nt' && o.st !== 'gone'); for (let i = 0; i < live.length - CAP; i++) { free(S, live[i]); live[i].st = 'gone'; }
    S.mol = S.mol.filter(o => o.a > 0);
    S.flux += (S.rec.filter(q => q.open > 0.5).length / RECEPT.length - S.flux) * Math.min(1, dt);
    return S;
  }
  function free(S, o) { S.rec.forEach(q => { if (q.by === o) { q.by = null; q.cool = 0.5; } }); if (o.st === 'bound') { o.st = 'free'; o.k = 0; o.y = 0.86; } }
  function synRun(S, m, sec) { for (let i = 0, n = Math.round(sec / 0.04); i < n; i++) synStep(S, m, 0.04); return S; }
  const synCount = S => ({ cleft: S.mol.filter(o => o.type === 'nt' && (o.st === 'free' || o.st === 'bound')).length, bound: S.rec.filter(q => q.by && q.by.type === 'nt').length, drug: S.rec.filter(q => q.by && q.by.type === 'drug').length, plugged: S.rec.filter(q => q.plug > 0.5).length });

  /* ---------- 3) الجهاز العصبي الذاتي: الجدول 2-1، ص 46 ---------- */
  const ORGANS = [
    { id: 'iris', name: 'القزحية', sym: 'تتسع القزحية', para: 'تضيق القزحية', s: 'تتسع', p: 'تضيق' },
    { id: 'saliva', name: 'الغدد اللعابية', sym: 'يقل إفراز اللعاب', para: 'يزداد إفراز اللعاب', s: 'يقل اللعاب', p: 'يزداد اللعاب' },
    { id: 'mucus', name: 'مخاط الفم والأنف', sym: 'ينخفض إفراز المخاط', para: 'يزداد إفراز المخاط', s: 'ينخفض', p: 'يزداد' },
    { id: 'heart', name: 'القلب', sym: 'يزداد معدل نبض القلب', para: 'يقل معدل نبض القلب', s: 'يزداد النبض', p: 'يقل النبض' },
    { id: 'lung', name: 'الرئة', sym: 'تنبسط عضلات القصيبات', para: 'تنقبض عضلات القصيبات', s: 'تنبسط', p: 'تنقبض' },
    { id: 'stomach', name: 'المعدة', sym: 'يقل انقباض العضلات وإفراز العصارة الهضمية', para: 'يزيد انقباض العضلات وإفراز العصارة الهضمية', s: 'يقل الانقباض', p: 'يزيد الانقباض' },
    { id: 'small', name: 'الأمعاء الدقيقة', sym: 'يقل انقباض العضلات وإفراز العصارة الهضمية', para: 'يزيد انقباض العضلات وإفراز العصارة الهضمية', s: 'يقل الانقباض', p: 'يزيد الانقباض' },
    { id: 'large', name: 'الأمعاء الغليظة', sym: 'يقل انقباض العضلات', para: 'يزيد انقباض العضلات', s: 'يقل الانقباض', p: 'يزيد الانقباض' }
  ];
  const UPSYM = { iris: 1, heart: 1, lung: 1 };   /* ما يزيده السمبثاوي، والباقي يزيده جار السمبثاوي */
  /* الاستجابة الكلية تعتمد على شدة الإشارات المتضادة (ص 47): الصافي من -1 إلى 1 */
  const net = (sym, para) => clamp((sym - para) / 10, -1, 1);
  const side = n => n > 0.15 ? 'sym' : n < -0.15 ? 'para' : 'even';
  const organWord = (o, n) => ({ sym: o.s, para: o.p, even: 'متوازن' })[side(n)];
  const activity = (id, n) => clamp(0.5 + (UPSYM[id] ? 0.5 : -0.5) * n, 0, 1);
  const STATES = [
    { id: 'fight', label: 'المواجهة أو الهروب', say: 'استجابة المواجهة أو الهروب: السمبثاوي يعمل في الطوارئ والإجهاد، فتزداد سرعة التنفس والقلب.' },
    { id: 'rest', label: 'الراحة والهضم', say: 'الراحة والهضم: جار السمبثاوي يعيد الجسم إلى الاسترخاء، ويزيد انقباض المعدة والأمعاء.' },
    { id: 'even', label: 'إشارتان متكافئتان', say: 'الإشارتان متكافئتان وتصلان إلى الأعضاء نفسها، فلا تغلب إحداهما الأخرى.' }
  ];
  function autoState(sym, para) { const n = net(sym, para); if (n >= 0.6) return 'fight'; if (n <= -0.6) return 'rest'; return side(n) === 'even' && sym >= 3 && para >= 3 ? 'even' : null; }
  /* بطاقات التصنيف: كل عضو مرة، وأربع لكل جهاز */
  const CARDS = [['heart', 'sym'], ['small', 'para'], ['iris', 'para'], ['lung', 'sym'], ['saliva', 'sym'], ['stomach', 'para'], ['large', 'sym'], ['mucus', 'para']].map(c => ({ organ: c[0], side: c[1] }));
  const sortCard = (i, pick) => {
    const c = CARDS[i], o = ORGANS.find(x => x.id === c.organ), ok = c.side === pick;
    const why = c.side === 'sym' ? 'هذا يحدث وقت الشدة والإجهاد، فهو من عمل السمبثاوي.' : 'هذا يحدث في الراحة، فهو من عمل جار السمبثاوي.';
    return { ok: ok, say: ok ? o[c.side] + '. ' + why : 'فكر: هل يناسب «' + o[c.side] + '» وضعا مخيفا، أم وقت الراحة والهضم؟' };
  };

  /* ---------- 4) أربع طرائق تؤثر بها العقاقير، ص 48 ---------- */
  const WAYS = [
    { id: 'normal', short: 'تشابك طبيعي', m: {}, cleft: 'معتاد', rec: 'ترتبط بالدوبامين', page: 49, say: 'يتحرر الدوبامين ويرتبط بالمستقبلات، ثم تعيد الخلية التي أفرزته امتصاصه.' },
    { id: 'release', short: 'زيادة الإفراز', m: { release: 4 }, cleft: 'أكثر من المعتاد', rec: 'ترتبط بالدوبامين', page: '48–49', say: 'تزيد بعض العقاقير إفراز النواقل العصبية إلى التشابك. مثالها النيكوتين، وهو يضيق الأوعية الدموية ويرفع ضغط الدم.', clue: 'قارن عدد الحويصلات الملتحمة بالغشاء في كل سيال بالتشابك الطبيعي.' },
    { id: 'block', short: 'تثبيط المستقبلات', m: { block: true }, cleft: 'معتاد', rec: 'معظمها مثبط', page: 48, say: 'ثبط العقار المستقبلات على الزوائد الشجيرية، فمنع النواقل العصبية من الارتباط بها.', clue: 'انظر إلى المستقبلات: هل يستطيع الدوبامين الارتباط بها؟' },
    { id: 'trap', short: 'منع المغادرة', m: { trap: true }, cleft: 'يتراكم', rec: 'ترتبط بالدوبامين', page: '48 و52', say: 'يمنع العقار النواقل من مغادرة التشابك. وبعض العقاقير تمنع إعادة الامتصاص، فيزداد الدوبامين في الدماغ.', clue: 'راقب بوابات إعادة الامتصاص في الأعلى: هل تعمل؟' },
    { id: 'mimic', short: 'الحلول محل الناقل', m: { mimic: true }, cleft: 'معتاد', rec: 'يشغلها العقار', page: 48, say: 'يشبه العقار الناقل العصبي في الشكل، فيحل محله على المستقبلات.', clue: 'دقق في الجزيئات المرتبطة بالمستقبلات: هل كلها دوبامين؟' }
  ];
  const wayMode = id => Object.assign({ gate: 6, auto: true, release: 2, uptake: true }, WAYS.find(w => w.id === id).m);
  const CASES = ['trap', 'release', 'mimic', 'block'];
  function diagnose(i, pick) {
    const w = WAYS.find(x => x.id === CASES[i]), ok = pick === w.id;
    return { ok: ok, say: ok ? 'صحيح. ' + w.say : w.clue };
  }
  const QUIT = [
    { id: 'drop', ok: true, label: 'لأن مستوى الدوبامين في الدماغ ينخفض عند التوقف.', why: 'صحيح. ينخفض الدوبامين عند التوقف فيصعب الكف عن العقار، ولذلك يكون الإشراف الطبي ضروريا (ص 52).' },
    { id: 'less', ok: false, label: 'لأن الجسم يصبح أكثر استجابة للعقار.', why: 'العكس: مع التحمل يصبح الجسم أقل استجابة للعقار (ص 51). فكر في الناقل المرتبط بالشعور بالراحة.' },
    { id: 'will', ok: false, label: 'لأن الإدمان ضعف في الإرادة فقط.', why: 'الإدمان اعتماد نفسي وفسيولوجي على العقار (ص 51)، أي أن في الدماغ تغيرا حقيقيا. ما الذي يتغير؟' }
  ];

  const LOGIC = { AP, PUMP, pumped, apStart, apFire, apStep, apSettle, apLocal, apPhase, arrival, flip, naGate, kGate, trace, THR_LINE, AP_MISSIONS, apMissions, EVENTS, nextEvent, RECEPT, synStart, synStep, synRun, synCount, ORGANS, net, side, organWord, activity, STATES, autoState, CARDS, sortCard, WAYS, wayMode, CASES, diagnose, QUIT };
  if (typeof module !== 'undefined' && module.exports) module.exports = LOGIC;
  if (typeof window === 'undefined' || !window.BioLabs22) return;

  /* ===================== أدوات الرسم ===================== */
  const TAU = Math.PI * 2;
  const PAL = {
    dark: { na: '#ffb347', k: '#a98bff', prot: '#4fae8f', mem: '#3f8fb0', head: '#8fdcef', tail: '#2a5d78', nach: '#f59a2e', kch: '#8d6bf2', pump: '#2fc7a0', nerve: '#5aa9e6', soma: '#6f8cff', hot: '#ffe08a', nt: '#35d6c0', drug: '#ff7d92', plug: '#c9546e', post: '#8a7bd8', ves: '#79b8f2', sym: '#ff9b54', para: '#4cc3ff', skin: '#e9b99d', brain: '#f0a9a6', flesh: '#e27a72', mito: '#ff9d5c' },
    light: { na: '#ef9420', k: '#7e5be0', prot: '#3f9c7c', mem: '#4f9fbd', head: '#57b4cf', tail: '#a7cfdd', nach: '#dd7d16', kch: '#7450d6', pump: '#17a582', nerve: '#4a97d8', soma: '#6b83e0', hot: '#ffc93c', nt: '#12a897', drug: '#e2506b', plug: '#b83e5a', post: '#8372cc', ves: '#62a5e4', sym: '#e8772a', para: '#2492d6', skin: '#eec0a4', brain: '#eb9e9b', flesh: '#dc6f68', mito: '#e8803c' }
  };
  const memo = new Map(), rgb = h => { let v = memo.get(h); if (!v) { v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); memo.set(h, v); } return v; };
  const css = (c, a) => 'rgba(' + c.map(v => Math.round(clamp(v, 0, 255))).join(',') + ',' + (a === undefined ? 1 : a) + ')';
  const tone = (h, k, a) => css(rgb(h).map(v => k > 0 ? mix(v, 255, k) : v * (1 + k)), a);
  const blend = (a, b, k, al) => { const A = rgb(a), B = rgb(b); return css(A.map((v, i) => mix(v, B[i], k)), al); };
  function spriteBox() {
    const m = new Map();
    return {
      get: (key, w, h, draw) => { let c = m.get(key); if (!c) { c = document.createElement('canvas'); c.width = Math.ceil(w * 2); c.height = Math.ceil(h * 2); const g = c.getContext('2d'); g.scale(2, 2); draw(g, w, h); m.set(key, c); } return c; },
      clear: () => { m.forEach(c => { c.width = c.height = 0; }); m.clear(); }
    };
  }
  function sphere(g, x, y, r, col) {
    const q = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    q.addColorStop(0, tone(col, 0.75)); q.addColorStop(0.4, col); q.addColorStop(1, tone(col, -0.45)); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  function glow(g, x, y, r, col, a) { if (a <= 0.01) return; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, tone(col, 0.5, a)); q.addColorStop(0.35, tone(col, 0.1, a * 0.5)); q.addColorStop(1, tone(col, 0, 0)); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  function rr(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  /* أنبوب عضوي متغير السماكة: ظل ثم جسم ثم لمعة */
  function tube(g, pts, wf, col, a) {
    const n = pts.length - 1, pass = (k, c, dx, dy) => { g.strokeStyle = c; g.lineCap = 'round'; g.lineJoin = 'round'; for (let i = 0; i < n; i++) { g.lineWidth = Math.max(0.4, (wf(i / n) + wf((i + 1) / n)) / 2 * k); g.beginPath(); g.moveTo(pts[i][0] + dx, pts[i][1] + dy); g.lineTo(pts[i + 1][0] + dx, pts[i + 1][1] + dy); g.stroke(); } };
    g.globalAlpha *= a === undefined ? 1 : a; pass(1, tone(col, -0.45), 0, 0); pass(0.84, tone(col, -0.12), 0, 0); pass(0.56, tone(col, 0.14), -wf(0.5) * 0.05, -wf(0.5) * 0.06); pass(0.2, tone(col, 0.5), -wf(0.5) * 0.12, -wf(0.5) * 0.15);
  }
  const bez = (p, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map(c => u * u * u * p[0][c] + 3 * u * u * t * p[1][c] + 3 * u * t * t * p[2][c] + t * t * t * p[3][c]); });
  function smoothPath(g, P, close) { g.beginPath(); g.moveTo((P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2); for (let i = 1; i < P.length + (close ? 1 : -1); i++) { const a = P[i % P.length], b = P[(i + 1) % P.length]; g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } if (close) g.closePath(); }
  function leader(g, x, y, x2, y2, col) { g.strokeStyle = col; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); g.fillStyle = col; g.beginPath(); g.arc(x2, y2, 2, 0, TAU); g.fill(); }
  function touch(root) { root.querySelectorAll('button').forEach(b => { b.style.minHeight = '44px'; }); root.querySelectorAll('input[type=range]').forEach(i => { i.style.height = '44px'; }); }
  /* شارات المهمات */
  function chips(K, box, items, label) {
    const row = K.row(box); row.setAttribute('role', 'list'); row.setAttribute('aria-label', label);
    const els = items.map((q, i) => row.appendChild(K.h('span', { role: 'listitem', class: 'lab22-sketch', style: 'flex:1 1 40%;text-align:center;font-size:.8rem;padding:4px 8px;border-radius:10px', text: (i + 1) + ' ' + q.label })));
    return done => items.forEach((q, i) => { const d = !!done[q.id], tx = (d ? '✓ ' : (i + 1) + ' ') + q.label; if (els[i].textContent === tx) return; els[i].textContent = tx; els[i].style.color = d ? 'var(--ui-ok)' : ''; els[i].style.borderColor = d ? 'var(--ui-ok)' : ''; els[i].style.borderStyle = d ? 'solid' : ''; });
  }

  /* ===================== 2-1 التبويب 1: جهد الفعل ===================== */
  const AP_SAY = {
    rest: ['وقت الراحة: الصوديوم أكثر في الخارج، والبوتاسيوم أكثر في الداخل، وداخل الخلية سالب. أطلق المنبه.', ''],
    sub: ['المنبه أقل من عتبة التنبيه، فلم تفتح القنوات ولم ينتج جهد فعل. زد الشدة.', 'bad'],
    sodium: ['بلغ المنبه عتبة التنبيه، ففتحت قنوات ودخلت أيونات الصوديوم سريعا.', 'ok'],
    potassium: ['صار الداخل موجبا، ففتحت قنوات أخرى خرجت منها أيونات البوتاسيوم.', 'ok'],
    pass: ['انتقل تغير الشحنات على شكل موجة على طول المحور.', 'ok'],
    restoring: ['تعيد المضخة التوزيع بالنقل النشط: 3 صوديوم إلى الخارج مقابل 2 بوتاسيوم إلى الداخل.', ''],
    leaking: ['توقفت المضخة: تنتشر الأيونات من الأكثر تركيزا إلى الأقل تركيزا.', 'bad'],
    mixed: ['زال عدم التوازن بين الجانبين. جرب إطلاق المنبه الآن، ثم شغل المضخة.', 'bad'],
    flat: ['لم ينتج جهد فعل: لا فرق كافيا في التركيز يدفع الصوديوم إلى الداخل. شغل المضخة أولا.', 'bad']
  };
  function actionLab(box, K) {
    let s = apStart(), pump = true, strength = 3, done = {}, last = '', frozen = false, best = null, hist = [], pk = 0, hold = 0, note = '';
    const sp = spriteBox(); K.onCleanup(sp.clear);
    const H = 414, Y = { out: 88, mem: 176, th: 26, in: 202, bot: 300, tr: 322, trh: 62 };
    const NA = [0.88, 0.64, 0.2], KC = [0.76, 0.34, 0.07], PX = 0.49, r = rand(41);
    const all = [PX].concat(NA, KC).sort((a, b) => a - b), SIGNS = all.map((x, i) => i ? (x + all[i - 1]) / 2 : 0).slice(1).concat(0.955);
    /* أيونات بمواضع أصلية ومواضع مقابلة على الجانب الآخر */
    const ions = [];
    const spot = (inside, x) => [x === undefined ? 0.03 + r() * 0.94 : clamp(x + (r() - 0.5) * 0.18, 0.03, 0.97), inside ? 0.14 + r() * 0.76 : 0.08 + r() * 0.74];
    const add = (type, inside, role, ch) => { let h, tries = 0; do { h = spot(inside, role === 'move' ? ch : undefined); tries++; } while (tries < 40 && ions.some(o => o.inside === inside && Math.hypot((o.h[0] - h[0]) * 3.6, o.h[1] - h[1]) < 0.2)); ions.push({ type: type, inside: inside, role: role, ch: ch, h: h, o: spot(!inside, ch === undefined ? undefined : ch), lag: r(), p: r() * TAU, x: null, y: null, leakCh: type === 'na' ? NA[ions.length % 3] : KC[ions.length % 3] }); };
    NA.forEach(c => { for (let i = 0; i < 4; i++) add('na', false, 'move', c); }); KC.forEach(c => { for (let i = 0; i < 3; i++) add('k', true, 'move', c); });
    for (let i = 0; i < 9; i++) add('na', false, i < 8 ? 'leak' : ''); for (let i = 0; i < 2; i++) add('na', true, '');
    for (let i = 0; i < 9; i++) add('k', true, i < 7 ? 'leak' : ''); add('k', false, '');
    const PROT = [[0.29, 0.62], [0.57, 0.8], [0.9, 0.52]];

    function draw(g, w, h, t, dt, C) {
      if (dt) { const was = s; s = apStep(s, pump, dt); if (was.wave >= 0 && s.wave < 0) endWave(was); report(); }
      const P = PAL[C.theme], dark = C.theme === 'dark', X = x => x * w, wave = s.kind === 'ap' && s.wave >= 0;
      pk += ((pump ? 1 : 0) - pk) * (dt ? 1 - Math.exp(-dt * 6) : 1);
      const yMem = x => Y.mem + Math.sin(x * Math.PI) * -7 + Math.sin(x * 9 + t * 0.6) * 0.8, yo = (x, v) => mix(Y.out + 4, yMem(x) - 12, v), yi = (x, v) => mix(yMem(x) + Y.th + 12, Y.bot - 8, v);

      /* الخلية المصغرة والسيال عليها */
      const cx = w - 46, cy = 32, ax = bez([[cx, cy], [w * 0.6, 14], [w * 0.38, 50], [34, 30]], 40), cell = P.soma;
      for (let i = 0; i < 7; i++) { const a = -1.9 + i * 0.63, l = 21 + (i % 3) * 5, ex = cx + Math.cos(a) * l * 1.05, ey = cy + Math.sin(a) * l * 0.82; tube(g, bez([[cx, cy], [cx + Math.cos(a + 0.3) * l * 0.4, cy + Math.sin(a + 0.3) * l * 0.4], [cx + Math.cos(a) * l * 0.7, cy + Math.sin(a) * l * 0.6], [ex, ey]], 8), u => mix(7, 1.6, u), cell); g.strokeStyle = tone(cell, -0.1); g.lineWidth = 1.3; g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex + Math.cos(a - 0.6) * 6, ey + Math.sin(a - 0.6) * 6); g.moveTo(ex, ey); g.lineTo(ex + Math.cos(a + 0.6) * 6, ey + Math.sin(a + 0.6) * 5); g.stroke(); }
      tube(g, ax, () => 7, cell);
      for (let i = -2; i <= 2; i++) { const e = [15 + Math.abs(i) * 3, 30 + i * 9]; g.strokeStyle = tone(cell, -0.05); g.lineWidth = 2; g.beginPath(); g.moveTo(35, 30); g.quadraticCurveTo(26, 30 + i * 3, e[0], e[1]); g.stroke(); sphere(g, e[0], e[1], 3.6, cell); }
      const so = Array.from({ length: 9 }, (_, i) => { const a = i / 9 * TAU, q = 15 + Math.sin(i * 2.7) * 1.8; return [cx + Math.cos(a) * q * 1.12, cy + Math.sin(a) * q]; }), sg = g.createRadialGradient(cx - 5, cy - 6, 2, cx, cy, 19);
      sg.addColorStop(0, tone(cell, 0.55)); sg.addColorStop(0.55, cell); sg.addColorStop(1, tone(cell, -0.4)); smoothPath(g, so, true); g.fillStyle = sg; g.fill(); sphere(g, cx + 1, cy + 1, 5.8, P.k);
      const front = s.wave * AP.SPEED;
      if (s.wave >= 0 && s.wave < 0.7) glow(g, cx, cy, 30, P.hot, (1 - s.wave / 0.7) * (0.3 + s.s * 0.06));
      if (wave) { const q = ax[clamp(Math.round((front - 0.05) * 40), 0, 40)]; glow(g, q[0], q[1], 24, P.hot, 0.95); }
      if (s.kind === 'sub' && s.wave >= 0) { const q = ax[Math.round(clamp(s.wave / AP.SUB, 0, 1) * 7)]; glow(g, q[0], q[1], 17, P.hot, 0.6 * (1 - s.wave / AP.SUB)); }
      /* مخروط التكبير */
      const mid = ax[20], cone = g.createLinearGradient(0, mid[1], 0, Y.out); cone.addColorStop(0, tone(P.para, 0.2, 0.34)); cone.addColorStop(1, tone(P.para, 0.2, 0.05));
      g.fillStyle = cone; g.beginPath(); g.moveTo(mid[0] - 8, mid[1] + 4); g.lineTo(mid[0] + 8, mid[1] + 4); g.lineTo(w, Y.out); g.lineTo(0, Y.out); g.fill(); g.strokeStyle = tone(P.para, 0.4); g.lineWidth = 1.5; g.beginPath(); g.ellipse(mid[0], mid[1], 9, 9, 0, 0, TAU); g.stroke();

      /* السائل خارج الخلية وداخلها، ولونه يتبع انعكاس الشحنة */
      const loc = Array.from({ length: 17 }, (_, i) => apLocal(s, i / 16)), og = g.createLinearGradient(0, Y.out, 0, Y.mem); og.addColorStop(0, tone(P.na, 0, dark ? 0.05 : 0.08)); og.addColorStop(1, tone(P.na, 0, dark ? 0.16 : 0.2)); g.fillStyle = og; g.fillRect(0, Y.out, w, Y.mem - Y.out + 6);
      const ig = g.createLinearGradient(0, 0, w, 0); loc.forEach((q, i) => ig.addColorStop(i / 16, blend(P.k, P.hot, q.flip, (dark ? 0.2 : 0.22) + q.flip * 0.24))); g.fillStyle = ig; g.fillRect(0, Y.mem + Y.th - 4, w, Y.bot - Y.mem - Y.th + 4);
      const sh = g.createLinearGradient(0, Y.mem + Y.th, 0, Y.bot); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, dark ? 'rgba(2,8,20,.5)' : 'rgba(30,40,90,.10)'); g.fillStyle = sh; g.fillRect(0, Y.mem + Y.th, w, Y.bot - Y.mem - Y.th);

      /* الغشاء: طبقتان من الرؤوس بينهما ذيول */
      const lip = sp.get('lip' + C.theme, 9, 32, q => { q.strokeStyle = tone(P.tail, 0.15); q.lineWidth = 1.3; q.lineCap = 'round'; [[3.2, 5, 14.5], [5.8, 5, 14.5], [3.2, 27, 17], [5.8, 27, 17]].forEach(l => { q.beginPath(); q.moveTo(l[0], l[1]); q.quadraticCurveTo(l[0] + 1, (l[1] + l[2]) / 2, l[0], l[2]); q.stroke(); }); sphere(q, 4.5, 4.5, 3.9, P.head); sphere(q, 4.5, 27.5, 3.9, P.head); });
      const mb = g.createLinearGradient(0, Y.mem - 8, 0, Y.mem + Y.th + 2); mb.addColorStop(0, tone(P.mem, 0.1, 0.75)); mb.addColorStop(0.5, tone(P.mem, -0.55, 0.9)); mb.addColorStop(1, tone(P.mem, -0.2, 0.75));
      g.fillStyle = mb; g.beginPath(); for (let i = 0; i <= 20; i++) g.lineTo(X(i / 20), yMem(i / 20) + 2); for (let i = 20; i >= 0; i--) g.lineTo(X(i / 20), yMem(i / 20) + Y.th - 2); g.fill();
      for (let x = 2; x < w; x += 8) g.drawImage(lip, x - 4.5, yMem(x / w) - 3, 9, 32);

      const leak = 1 - s.grad;
      const channel = (x, col, open) => {
        const px = X(x), py = yMem(x) - 6, hh = Y.th + 12, gap = 1.2 + open * 5.2;
        if (open > 0.05) glow(g, px, py + hh / 2, 32, col, open * 0.7);
        for (let d = -1; d <= 1; d += 2) {
          g.save(); g.translate(px + d * (gap + 5.4), py + hh / 2); g.rotate(d * open * 0.05); const q = g.createLinearGradient(-6, 0, 6, 0); q.addColorStop(0, tone(col, d < 0 ? 0.35 : -0.3)); q.addColorStop(0.5, col); q.addColorStop(1, tone(col, d < 0 ? -0.35 : 0.25));
          g.fillStyle = q; g.beginPath(); g.moveTo(-5.6, -hh / 2 + 5); g.quadraticCurveTo(-4, -hh / 2 - 2, 2, -hh / 2); g.quadraticCurveTo(7, -hh / 2 + 4, 4.6, 0); g.quadraticCurveTo(7, hh / 2 - 4, 2, hh / 2); g.quadraticCurveTo(-4, hh / 2 + 2, -5.6, hh / 2 - 5); g.quadraticCurveTo(-3.4, 0, -5.6, -hh / 2 + 5); g.fill(); g.strokeStyle = tone(col, -0.5, 0.6); g.lineWidth = 0.8; g.stroke(); g.restore();
        }
        /* البوابة */
        if (open < 0.95) { g.strokeStyle = tone(col, 0.45); g.lineWidth = 2.6; g.lineCap = 'round'; const gy = py + hh * 0.72; for (let d = -1; d <= 1; d += 2) { g.beginPath(); g.moveTo(px + d * (gap + 2.4), gy); g.lineTo(px + d * (gap + 2.4) - d * (gap + 2) * (1 - open), gy + 4 * open + 1); g.stroke(); } }
      };
      NA.forEach(x => channel(x, P.nach, Math.max(apLocal(s, x).na, !pump && s.grad > 0.02 && s.wave < 0 ? 0.3 : 0)));
      KC.forEach(x => channel(x, P.kch, Math.max(apLocal(s, x).k, !pump && s.grad > 0.02 && s.wave < 0 ? 0.3 : 0)));

      /* المضخة: دورة 3 مقابل 2 */
      const cyc = pump ? (t * 0.36) % 1 : 0.02, ppx = X(PX), ppy = yMem(PX) + Y.th / 2, tilt = Math.sin(cyc * TAU) * 0.10 * pk;
      if (pk > 0.05) glow(g, ppx, ppy, 40, P.pump, 0.4 * pk);
      for (let d = -1; d <= 1; d += 2) {
        g.save(); g.translate(ppx + d * 10, ppy); g.rotate(d * (cyc < 0.5 ? -0.13 : 0.13) * smooth(Math.sin((cyc % 0.5) * TAU) * 1.4) * pk + tilt * 0.3); g.globalAlpha = mix(0.5, 1, pk);
        const q = g.createRadialGradient(-3, -8, 2, 0, 0, 27); q.addColorStop(0, tone(P.pump, 0.6)); q.addColorStop(0.5, P.pump); q.addColorStop(1, tone(P.pump, -0.5)); g.fillStyle = q; g.beginPath(); g.ellipse(0, 0, 9.4, 25, 0, 0, TAU); g.fill(); g.strokeStyle = tone(P.pump, -0.55, 0.6); g.lineWidth = 0.9; g.stroke(); g.restore();
      }
      const naS = sp.get('na' + C.theme, 16, 16, q => { sphere(q, 8, 8, 6.6, P.na); q.strokeStyle = 'rgba(60,24,0,.85)'; q.lineWidth = 1.7; q.beginPath(); q.moveTo(5, 8); q.lineTo(11, 8); q.moveTo(8, 5); q.lineTo(8, 11); q.stroke(); });
      const kS = sp.get('k' + C.theme, 18, 18, q => { q.translate(9, 9); q.rotate(Math.PI / 4); const a = q.createLinearGradient(-6, -6, 6, 6); a.addColorStop(0, tone(P.k, 0.55)); a.addColorStop(0.5, P.k); a.addColorStop(1, tone(P.k, -0.45)); q.fillStyle = a; rr(q, -5.6, -5.6, 11.2, 11.2, 3); q.fill(); q.rotate(-Math.PI / 4); q.strokeStyle = 'rgba(255,255,255,.95)'; q.lineWidth = 1.7; q.beginPath(); q.moveTo(-3, 0); q.lineTo(3, 0); q.moveTo(0, -3); q.lineTo(0, 3); q.stroke(); });

      /* بروتينات سالبة داخل الخلية */
      PROT.forEach((p, i) => { const x = X(p[0]) + Math.sin(t * 0.4 + i * 2) * 3, y = yi(p[0], p[1]); for (let k = 0; k < 4; k++) sphere(g, x + [-7, 0, 7, 1][k], y + [1, -4, 1, 5][k], 6.4, P.prot); g.strokeStyle = '#fff'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 4, y); g.lineTo(x + 4, y); g.stroke(); });

      /* الأيونات */
      const kk = dt ? 1 - Math.exp(-dt * 13) : 1;
      /* بعد سيال لم تصلحه المضخة تتساوى الأعداد على الجانبين أيضا: يعود نصف المتحرك، ويبقى نصف المتسرب */
      const hg = s.rec < 1 ? 1 : 0; hold = dt ? hold + (hg - hold) * (1 - Math.exp(-dt * 2)) : hg;
      ions.forEach((o, n) => {
        const na = o.type === 'na', home = [X(o.h[0]), o.inside ? yi(o.h[0], o.h[1]) : yo(o.h[0], o.h[1])], other = [X(o.o[0]), o.inside ? yo(o.o[0], o.o[1]) : yi(o.o[0], o.o[1])]; let q = 0, back = false, chx = o.ch;
        if (o.role === 'move') {
          if (wave) q = smooth((tauAt(s, o.ch) - (na ? 0.04 : 0.45) - o.lag * 0.22) / 0.42);
          else if (s.rec < 1) { q = 1 - Math.max(smooth(s.rec * 1.7 - o.lag * 0.7), n % 2 ? smooth(leak * 1.7 - o.lag * 0.7) : 0); back = true; }
        } else if (o.role === 'leak') { q = smooth(leak * 1.7 - o.lag * 0.7) * (n % 2 ? 1 : 1 - hold); back = pump; chx = o.leakCh; }
        const gx = back ? PX : chx, gate = [[X(gx), yMem(gx) - 8], [X(gx), yMem(gx) + Y.th + 8]]; if (o.inside) gate.reverse();
        const L = [home, gate[0], gate[1], other], u = q < 0.4 ? [0, q / 0.4] : q < 0.6 ? [1, (q - 0.4) / 0.2] : [2, (q - 0.6) / 0.4];
        let x = mix(L[u[0]][0], L[u[0] + 1][0], u[1]), y = mix(L[u[0]][1], L[u[0] + 1][1], u[1]); const fr = q < 0.02 || q > 0.98 ? 1 : 0.25;
        x += Math.sin(t * 0.8 + o.p) * 3.4 * fr; y += Math.cos(t * 0.95 + o.p * 1.7) * 2.8 * fr;
        if (o.x === null || !dt) { o.x = x; o.y = y; } else { o.x += (x - o.x) * kk; o.y += (y - o.y) * kk; }
        g.drawImage(na ? naS : kS, o.x - (na ? 8 : 9), o.y - (na ? 8 : 9), na ? 16 : 18, na ? 16 : 18);
      });
      /* حمولة المضخة */
      if (pk > 0.05) {
        const a = cyc / 0.5, b = (cyc - 0.5) / 0.5, yA = yMem(PX) + Y.th + 30, yB = yMem(PX) - 32; g.save();
        if (cyc < 0.5) for (let i = 0; i < 3; i++) { const e = smooth(a), y = mix(yA, yB, e); g.globalAlpha = pk * Math.min(1, a * 6, (1 - a) * 6); g.drawImage(naS, ppx - 8 + (i - 1) * mix(15, 1, Math.sin(e * Math.PI)), y - 8 + (i - 1) * 13 * Math.sin(e * Math.PI), 16, 16); }
        else for (let i = 0; i < 2; i++) { const e = smooth(b), y = mix(yB, yA, e); g.globalAlpha = pk * Math.min(1, b * 6, (1 - b) * 6); g.drawImage(kS, ppx - 9 + (i - 0.5) * mix(17, 1, Math.sin(e * Math.PI)), y - 9 + (i - 0.5) * 15 * Math.sin(e * Math.PI), 18, 18); }
        g.restore();
      }

      /* شحنتا جانبي الغشاء، تضعفان بزوال عدم التوازن */
      const sign = (x, y, plus, a) => { g.globalAlpha = a; g.fillStyle = plus ? tone(P.na, dark ? 0 : -0.1) : tone(P.para, dark ? 0 : -0.15); g.beginPath(); g.arc(x, y, 5.6, 0, TAU); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.8; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 2.6, y); g.lineTo(x + 2.6, y); if (plus) { g.moveTo(x, y - 2.6); g.lineTo(x, y + 2.6); } g.stroke(); g.globalAlpha = 1; };
      SIGNS.forEach(x => { const f = apLocal(s, x).flip, a = clamp(s.grad * 1.2, 0, 1) * (0.35 + 0.65 * Math.abs(f * 2 - 1)); sign(X(x), yMem(x) - 11, f < 0.5, a); sign(X(x), yMem(x) + Y.th + 11, f >= 0.5, a); });

      /* التسميات */
      const T = halo(K, g, C, sp);
      T('خارج الخلية', w - 8, Y.out + 9, C.ink, { align: 'right' }); T('داخل الخلية', w - 8, Y.bot - 9, C.ink, { align: 'right' });
      T('مضخة الصوديوم والبوتاسيوم', ppx, Y.bot - 9, C.teal, { max: w * 0.46 }); g.strokeStyle = tone(P.pump, 0.1, 0.8); g.lineWidth = 1; g.beginPath(); g.moveTo(ppx, Y.bot - 18); g.lineTo(ppx, ppy + 28); g.stroke();
      T('المحور', w * 0.62, 50, C.sky, { size: 11 }); T('المنبه', w - 8, 70, C.amber, { align: 'right', size: 11 });

      /* المنحنى النوعي */
      const x0 = 12, x1 = w - 12, ty = Y.tr, th = Y.trh, cy2 = v => ty + th - 6 - v * (th - 14); rr(g, 6, ty - 4, w - 12, th + 8, 10); g.fillStyle = dark ? 'rgba(4,14,26,.55)' : 'rgba(255,255,255,.72)'; g.fill();
      g.strokeStyle = tone(P.drug, dark ? 0.1 : -0.15); g.lineWidth = 1.3; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(x0, cy2(THR_LINE)); g.lineTo(x1, cy2(THR_LINE)); g.stroke(); g.setLineDash([]);
      const curve = (st, upto, col, lw) => { g.strokeStyle = col; g.lineWidth = lw; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i <= 90; i++) { const u = i / 90; if (u > upto) break; g[i ? 'lineTo' : 'moveTo'](mix(x0, x1, u), cy2(trace(st, u))); } g.stroke(); };
      hist.forEach((v, i) => curve(v, 1, tone(P.para, 0, 0.22 + 0.12 * i), 1.8));
      if (s.wave >= 0 && s.kind !== 'flat') { const u = clamp(s.kind === 'ap' ? 0.2 + (s.wave - arrival(0.5)) * 0.42 : s.wave / AP.SUB * 0.7, 0, 1); curve(s.s, u, C.amber, 2.8); const q = [mix(x0, x1, u), cy2(trace(s.s, u))]; glow(g, q[0], q[1], 13, P.hot, 0.9); sphere(g, q[0], q[1], 3.6, P.hot); }
      else if (best !== null) curve(best, 1, C.amber, 2.6); else curve(0, 1, C.amber, 2.6);
      T('شحنة داخل الخلية', w - 12, ty + 6, C.ink, { align: 'right', size: 11 }); T('عتبة التنبيه', w - 12, cy2(THR_LINE) - 8, C.red, { align: 'right', size: 11 });
      /* المفتاح */
      const ly = h - 12, W3 = w / 3, key = (i, img, str, sz) => { const x = w - W3 * i - 14; if (img) g.drawImage(img, x - sz / 2, ly - sz / 2, sz, sz); else { sphere(g, x - 3, ly + 1, 4.6, P.prot); sphere(g, x + 3, ly - 1, 4.6, P.prot); } T(str, x - 12, ly, C.ink, { align: 'right', size: 11.5, max: W3 - 26 }); };
      key(0, naS, 'صوديوم \u2066Na+\u2069', 15); key(1, kS, 'بوتاسيوم \u2066K+\u2069', 17); key(2, null, 'بروتين سالب', 0);
    }

    box.appendChild(K.h('p', { class: 'lab22-goal', text: 'غير شدة المنبه والمضخة، وحقق الحالات الأربع.' }));
    const mark = chips(K, box, AP_MISSIONS, 'المهمات');
    const cv = K.canvas(box, { height: H, alt: '', draw: draw });
    const NAMES = v => v < 3 ? 'ضعيف جدا' : v < 5 ? 'ضعيف' : v < 7 ? 'متوسط' : v < 9 ? 'قوي' : 'قوي جدا';
    K.slider(box, { label: 'شدة المنبه', min: 1, max: 10, step: 1, value: strength, format: NAMES, onInput: v => { strength = v; } });
    const keys = K.row(box), go = K.button(keys, 'أطلق المنبه', fire, { primary: true }), pb = K.button(keys, '', () => { pump = !pump; note = ''; if (K.reduced()) { frozen = false; s = apSettle(s, pump); } report(); cv.redraw(); });
    go.style.flex = pb.style.flex = '1 1 130px';
    const say = K.feedback(box), stat = K.stats(box, ['داخل الخلية', 'قنوات الصوديوم', 'قنوات البوتاسيوم']);
    K.conclusion(box, 'عتبة التنبيه أقل شدة للمنبه تسبب إنتاج جهد الفعل. ولا يولد المنبه الأقوى بالضرورة جهد فعل أقوى، فجهد الفعل يتبع قانون «الكل أو العدم».', 38);
    K.sketch(box);

    function endWave(was) { if (was.kind === 'flat') return; best = was.s; hist.push(was.s); if (hist.length > 3) hist.shift(); }
    function fire() {
      if (s.wave >= 0 && !frozen) return;
      if (frozen) { s = apSettle(s, pump); frozen = false; }
      s = apFire(s, strength); note = s.kind === 'ap' && done.ap && s.s > done.ap ? 'strong' : s.kind; done = apMissions(done, s, pump);
      /* مع تقليل الحركة: لقطة ثابتة والموجة في منتصف المحور كما في الشكل 2-4 */
      if (K.reduced()) { const k = s; s = Object.assign({}, s, { wave: s.kind === 'ap' ? arrival(0.5) + 0.62 : 0.4 }); endWave(k); frozen = true; }
      cv.el.scrollIntoView({ block: 'nearest', behavior: K.reduced() ? 'auto' : 'smooth' }); report(); cv.redraw();
    }
    function report() {
      const p = apPhase(s, pump), q = apLocal(s, 0.5); done = apMissions(done, s, pump);
      const key = [p, note, q.inside, q.na > 0.4, q.k > 0.4, pump, s.wave >= 0, s.rec < 1, s.grad > 0.1].join(); if (key === last) return; last = key;
      let m = AP_SAY[p]; const idle = p === 'rest' || p === 'mixed';
      /* نتيجة المنبه تبقى مقروءة بعد انتهاء حركته */
      if (note === 'strong' && (p === 'pass' || p === 'rest')) m = ['المنبه أقوى، لكن المنحنى بلغ الارتفاع نفسه: الكل أو العدم.', 'ok']; else if (idle && (note === 'sub' || note === 'flat')) m = AP_SAY[note]; else if (p === 'rest' && note === 'ap') m = ['عادت الخلية إلى وقت الراحة. أطلق منبها أقوى، وقارن ارتفاع المنحنى.', ''];
      say(m[0], m[1]); if (cv) cv.setAlt('مقطع في غشاء محور الخلية العصبية. ' + m[0]);
      stat[0](s.grad <= 0.1 ? 'لا فرق' : q.inside === 'positive' ? 'موجب' : 'سالب'); stat[1](q.na > 0.4 ? 'مفتوحة' : 'مغلقة'); stat[2](q.k > 0.4 ? 'مفتوحة' : 'مغلقة');
      mark(done); go.disabled = !frozen && (s.wave >= 0 || (pump && s.rec < 1)); pb.textContent = pump ? 'أوقف المضخة' : 'شغل المضخة'; pb.setAttribute('aria-pressed', String(!pump));
    }
    report(); touch(box);
  }

  /* ===================== رسم التشابك (2-1 و2-3) ===================== */
  function synapseView(K, sp) {
    const r = rand(9), VES = Array.from({ length: 9 }, (_, i) => ({ x: [0.33, 0.68, 0.12, 0.9, 0.5, 0.34, 0.63, 0.49, 0.13][i], y: [0.55, 0.5, 0.86, 0.72, 0.8, 0.98, 0.26, 0.4, 0.5][i], p: r() * TAU }));
    /* H: ارتفاع اللوحة، حدود: الغشاء قبل التشابكي yp، والشق gap */
    return (g, w, H, t, S, m, C, o) => {
      const P = PAL[C.theme], dark = C.theme === 'dark', cw = Math.min(w, 520), x0 = (w - cw) / 2, bx0 = x0 + cw * 0.08, bx1 = x0 + cw * 0.92, yp = o.yp || 196, gap = 78, mid = w / 2;
      const X = x => mix(bx0 + cw * 0.045, bx1 - cw * 0.045, x), bend = x => -30 * Math.pow(2 * x - 1, 2) + 8, yPre = x => yp + bend(x), yPost = x => yp + gap + bend(x) * 0.9, at = (x, y) => [X(x), mix(yPre(x) + 9, yPost(x) - 9, y)];
      /* الشق */
      const cg = g.createLinearGradient(0, yp - 20, 0, yp + gap); cg.addColorStop(0, tone(P.nt, 0, dark ? 0.03 : 0.05)); cg.addColorStop(0.5, tone(P.nt, 0.1, dark ? 0.12 : 0.14)); cg.addColorStop(1, tone(P.nt, 0, 0.03)); g.fillStyle = cg; g.fillRect(0, yp - 20, w, gap + 20);

      /* الخلية المجاورة */
      const postPath = () => { g.beginPath(); g.moveTo(-10, yPost(0) - 4); g.quadraticCurveTo(bx0 - 14, yPost(0) - 10, X(0), yPost(0)); for (let i = 1; i <= 16; i++) g.lineTo(X(i / 16), yPost(i / 16)); g.quadraticCurveTo(bx1 + 14, yPost(1) - 10, w + 10, yPost(1) - 4); g.lineTo(w + 10, H + 10); g.lineTo(-10, H + 10); g.closePath(); };
      const pg = g.createLinearGradient(0, yp + gap - 14, 0, H); pg.addColorStop(0, tone(P.post, dark ? 0.12 : 0.42)); pg.addColorStop(0.3, tone(P.post, dark ? -0.32 : 0.56)); pg.addColorStop(1, tone(P.post, dark ? -0.66 : 0.72)); postPath(); g.save(); g.shadowColor = tone(P.post, 0, 0.5); g.shadowBlur = 14; g.fillStyle = pg; g.fill(); g.restore();
      g.save(); postPath(); g.clip();
      if (S.post >= 0) for (let i = 0; i < 3; i++) { const f = (S.post + i / 3) % 1; g.strokeStyle = tone(P.hot, dark ? 0.1 : -0.1, (1 - f) * 0.55); g.lineWidth = 9 * (1 - f) + 2; g.beginPath(); g.ellipse(mid, yp + gap - 8, cw * (0.2 + f * 0.5), 12 + f * 90, 0, 0, Math.PI); g.stroke(); }
      g.restore(); postPath(); g.strokeStyle = tone(P.post, dark ? 0.45 : -0.1); g.lineWidth = 3; g.stroke();

      /* نهاية المحور */
      const nk = 17, bulb = () => { g.beginPath(); g.moveTo(mid - nk, -8); g.bezierCurveTo(mid - nk, 50, bx0 - 8, 40, bx0 - 6, yp - 74); g.bezierCurveTo(bx0 - 5, yp - 48, bx0 + 1, yPre(0) - 7, X(0), yPre(0)); for (let i = 1; i <= 16; i++) g.lineTo(X(i / 16), yPre(i / 16)); g.bezierCurveTo(bx1 - 1, yPre(1) - 7, bx1 + 5, yp - 48, bx1 + 6, yp - 78); g.bezierCurveTo(bx1 + 8, 40, mid + nk, 50, mid + nk, -8); g.closePath(); };
      const bg = g.createRadialGradient(mid - cw * 0.16, yp - 104, 8, mid, yp - 60, cw * 0.56); bg.addColorStop(0, tone(P.nerve, dark ? 0.1 : 0.72)); bg.addColorStop(0.55, tone(P.nerve, dark ? -0.42 : 0.5)); bg.addColorStop(1, tone(P.nerve, dark ? -0.68 : 0.2));
      g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 16; g.shadowOffsetY = 5; bulb(); g.fillStyle = bg; g.fill(); g.restore(); bulb(); g.strokeStyle = tone(P.nerve, dark ? 0.35 : -0.1); g.lineWidth = 3.2; g.stroke();
      g.save(); bulb(); g.clip();
      if (S.imp >= 0) { const f = S.imp, y = mix(-8, yp - 20, smooth(f)); glow(g, mid, y, 34 + f * 52, P.hot, 0.95 - 0.25 * f); }
      /* ميتوكندريا */
      g.translate(mid + cw * 0.22, yp - 122); g.rotate(0.35); const mg = g.createLinearGradient(0, -11, 0, 11); mg.addColorStop(0, tone(P.mito, 0.45)); mg.addColorStop(1, tone(P.mito, -0.45)); g.globalAlpha = 0.9; rr(g, -23, -10.5, 46, 21, 11); g.fillStyle = mg; g.fill(); rr(g, -19.5, -7.5, 39, 15, 8); g.fillStyle = tone(P.mito, -0.5); g.fill(); g.strokeStyle = tone(P.mito, 0.3); g.lineWidth = 2.2; g.beginPath(); for (let i = 0; i < 5; i++) { const x = -14 + i * 7, d = i % 2 ? 1 : -1; g.moveTo(x, -6.5 * d); g.quadraticCurveTo(x + 2, 0, x, 3.4 * d); } g.stroke();
      g.restore();

      /* جزيئات: الدوبامين/الناقل، والعقار المشابه له في الشكل */
      const molS = (key, col) => sp.get(key + C.theme, 16, 16, q => { q.fillStyle = tone(col, -0.35); q.lineWidth = 3; q.strokeStyle = tone(col, -0.2); q.beginPath(); q.moveTo(6, 7); q.lineTo(11.5, 11.5); q.stroke(); sphere(q, 6.2, 6.4, 5, col); sphere(q, 11.8, 11.6, 3.1, col); });
      const nt = molS('nt', P.nt), dr = molS('dr', P.drug);
      const ves = (x, y, R, open, a) => {
        g.save(); g.globalAlpha = a; const vs = sp.get('v' + C.theme, 36, 36, q => { const d = q.createRadialGradient(12, 11, 2, 18, 18, 17); d.addColorStop(0, tone(P.ves, 0.75, 0.95)); d.addColorStop(0.6, tone(P.ves, 0.1, 0.72)); d.addColorStop(1, tone(P.ves, -0.4, 0.95)); q.fillStyle = d; q.beginPath(); q.arc(18, 18, 16.5, 0, TAU); q.fill(); q.strokeStyle = tone(P.ves, 0.5); q.lineWidth = 1.8; q.stroke(); [[12, 13], [22, 12], [18, 21], [11, 22], [25, 21]].forEach(p => q.drawImage(nt, p[0] - 5.2, p[1] - 5.2, 10.4, 10.4)); });
        if (open <= 0) g.drawImage(vs, x - R, y - R, R * 2, R * 2);
        else { /* فتحة الإخراج الخلوي */ const f = clamp(open, 0, 1), an = 0.35 + f * 1.15; g.strokeStyle = tone(P.ves, 0.35); g.lineWidth = 3; g.fillStyle = tone(P.nt, 0.2, 0.35 * (1 - f)); g.beginPath(); g.ellipse(x, y + f * R * 0.4, R * (1 + f * 0.25), R * (1 - f * 0.55), 0, Math.PI / 2 + an, Math.PI / 2 - an + TAU); g.fill(); g.stroke(); }
        g.restore();
      };
      const R = 15, siteY = i => yPre(SITES[i]) - R + 2;
      VES.forEach((v, i) => {
        const hx = X(v.x) + Math.sin(t * 0.7 + v.p) * 2.4, hy = yp - 142 * v.y + 12 + Math.cos(t * 0.8 + v.p) * 2; if (i < 4) {
          const k = S.ves[i].k; if (S.ves[i].back === undefined) S.ves[i].back = 1; if (k >= 0) S.ves[i].back = 0; else S.ves[i].back = Math.min(1, S.ves[i].back + 0.02);
          if (k < 0) return ves(hx, hy, R, 0, S.ves[i].back); const e = smooth(Math.min(1, k)); return ves(mix(hx, X(SITES[i]), e), mix(hy, siteY(i), e), R, k > 1 ? k - 1 : k > 0.96 ? 0.02 : 0, k > 1.7 ? (2 - k) / 0.3 : 1);
        } ves(hx, hy, R * 0.94, 0, 1);
      });

      /* بوابات إعادة الامتصاص */
      if (m.uptake) UPTAKE.forEach((x, i) => {
        const px = X(x), py = yPre(x), busy = S.mol.some(q => q.st === 'up' && Math.abs(q.x - x) < 0.02); if (busy) glow(g, px, py, 24, P.pump, 0.7);
        for (let d = -1; d <= 1; d += 2) { const q = g.createLinearGradient(px + d * 6 - 5, 0, px + d * 6 + 5, 0); q.addColorStop(0, tone(P.pump, 0.4)); q.addColorStop(1, tone(P.pump, -0.4)); g.fillStyle = q; g.save(); g.translate(px + d * 8, py - 1); g.rotate(d * -0.16); rr(g, -4.6, -14, 9.2, 28, 4.6); g.fill(); g.restore(); }
        if (m.trap) { const q = g.createRadialGradient(px - 3, py + 9, 1, px, py + 12, 11); q.addColorStop(0, tone(P.plug, 0.5)); q.addColorStop(1, tone(P.plug, -0.25)); g.fillStyle = q; rr(g, px - 11, py + 7, 22, 12, 6); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(px - 4, py + 10); g.lineTo(px + 4, py + 16); g.moveTo(px + 4, py + 10); g.lineTo(px - 4, py + 16); g.stroke(); }
      });

      /* المستقبلات: قناة بفتحة مطابقة لشكل الناقل */
      RECEPT.forEach((x, i) => {
        const q = S.rec[i], px = X(x), py = yPost(x), op = q.open; if (op > 0.05) glow(g, px, py + 6, 30, P.hot, op * 0.65);
        for (let d = -1; d <= 1; d += 2) {
          g.save(); g.translate(px + d * (6.2 + op * 3.2), py + 5); const c = g.createLinearGradient(-6, 0, 6, 0); c.addColorStop(0, tone(P.kch, d < 0 ? 0.5 : -0.2)); c.addColorStop(1, tone(P.kch, d < 0 ? -0.2 : 0.3)); g.fillStyle = c;
          g.beginPath(); g.moveTo(d * 5, -17); g.quadraticCurveTo(d * 8, -4, d * 5, 16); g.quadraticCurveTo(0, 20, -d * 4.6, 15); g.lineTo(-d * 4.6, -4); g.quadraticCurveTo(-d * 4, -8, d * 0.4, -10); g.quadraticCurveTo(d * 1, -15, d * 5, -17); g.fill(); g.strokeStyle = tone(P.kch, -0.5, 0.55); g.lineWidth = 0.8; g.stroke(); g.restore();
        }
        if (op > 0.25) for (let n = 0; n < 2; n++) { const f = (t * 0.9 + n / 2 + i * 0.17) % 1; g.globalAlpha = op * Math.sin(f * Math.PI); sphere(g, px + Math.sin(f * 5 + i) * 4 * f, py - 4 + f * 40, 4, P.na); g.globalAlpha = 1; }
        if (q.plug > 0.02) { const y = py - 9 - (1 - q.plug) * 30; g.globalAlpha = q.plug; const c = g.createLinearGradient(0, y - 8, 0, y + 6); c.addColorStop(0, tone(P.plug, 0.45)); c.addColorStop(1, tone(P.plug, -0.3)); g.fillStyle = c; rr(g, px - 14, y - 7, 28, 11, 5.5); g.fill(); rr(g, px - 5, y, 10, 12, 4); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(px - 5, y - 1.5); g.lineTo(px + 5, y - 1.5); g.stroke(); g.globalAlpha = 1; }
      });
      S.mol.forEach(q => {
        const p = q.st === 'up' ? [X(q.x), yPre(q.x) + 9 + (q.y - 0.06) * 110] : at(q.x, q.y), by = q.st === 'bound'; if (by) p[1] = yPost(q.x) - 10; const a = clamp(q.a, 0, 1), im = q.type === 'drug' ? dr : nt, sz = 14.5; g.save(); g.globalAlpha = a; g.translate(p[0], p[1]);
        if (q.cut) { /* تحلل بإنزيم إلى جزأين */ const d = q.cut * 6; sphere(g, -d, -d * 0.4, 4.2, P.nt); sphere(g, d, d * 0.4, 2.9, P.nt); if (q.cut < 1) glow(g, 0, 0, 14, P.hot, (1 - q.cut) * 0.8); }
        else { g.rotate(by ? 0 : Math.sin(t * 0.8 + q.id) * 0.9); g.drawImage(im, -sz / 2, -sz / 2, sz, sz); }
        g.restore();
      });
      return { X: X, yPre: yPre, yPost: yPost, x0: x0, cw: cw, mid: mid, bx0: bx0, bx1: bx1 };
    };
  }
  /* نص بهالة تحفظ قراءته فوق الرسم، يرسم مرة ثم يعاد صورة */
  const halo = (K, g, C, sp) => (str, x, y, col, o) => {
    const f = Object.assign({ size: 11.5, weight: 800, color: col }, o || {}), al = f.align || 'center', key = ['T', str, col, f.size, al, f.max ? Math.round(f.max) : 0, document.fonts ? document.fonts.status : ''].join('|'), W = 230, ox = al === 'right' ? W - 8 : al === 'left' ? 8 : W / 2;
    const c = sp.get(key, W, 26, q => { q.shadowColor = C.theme === 'dark' ? 'rgba(4,14,24,.95)' : 'rgba(255,255,255,.95)'; q.shadowBlur = 10; K.text(q, str, ox, 13, f); K.text(q, str, ox, 13, f); }); g.drawImage(c, x - ox, y - 13, W, 26);
  };
  const keyItem = (g, T, C, x, y, img, str, max) => { g.drawImage(img, x - 15, y - 7.5, 15, 15); T(str, x - 19, y, C.ink, { align: 'right', size: 11.5, max: max }); };

  /* ---------- 2-1 التبويب 2: رتب أحداث التشابك ---------- */
  function synapseLab(box, K) {
    const sp = spriteBox(); K.onCleanup(sp.clear); const view = synapseView(K, sp), H = 372;
    let stage = 0, S = synStart(3);
    const mode = () => ({ gate: stage, auto: stage === 6, release: 2 });
    function draw(g, w, h, t, dt, C) {
      if (dt) synStep(S, mode(), dt);
      const T = halo(K, g, C, sp), G = view(g, w, h, t, S, {}, C, { yp: 200 }), P = PAL[C.theme];
      T('محور الخلية العصبية', w - 10, 14, C.sky, { align: 'right' }); T('حويصلة', 10, 14, C.ink, { align: 'left' }); leader(g, 32, 23, G.X(0.2) - 6, 90, C.muted);
      T('التشابك العصبي', w - 8, 33, C.teal, { align: 'right' }); leader(g, w - 13, 42, w - 13, 232, C.teal); T('الخلية المجاورة (زوائد شجيرية)', w / 2, h - 34, C.ink); T('مستقبل', w - 8, 312, C.ink, { align: 'right', size: 11 }); leader(g, w - 26, 304, G.X(0.91) + 4, G.yPost(0.91) + 16, C.violet);
      const nt = sp.get('nt' + C.theme, 16, 16, () => { }); keyItem(g, T, C, w - 10, h - 13, nt, 'ناقل عصبي', w * 0.4); if (stage >= 5) { sphere(g, w * 0.5 - 8, h - 13, 5, P.na); T('أيونات تدخل', w * 0.5 - 18, h - 13, C.ink, { align: 'right' }); }
    }
    box.appendChild(K.h('p', { class: 'lab22-goal', text: 'رتب الأحداث: اختر في كل خطوة ما يحدث بعد ذلك، وشاهد أثره.' }));
    const cv = K.canvas(box, { height: H, alt: '', draw: draw }), say = K.feedback(box);
    const list = box.appendChild(K.h('div', { role: 'group', 'aria-label': 'أحداث التشابك العصبي', style: 'display:flex;flex-direction:column;gap:6px' }));
    const btns = [2, 5, 0, 4, 1, 3].map(i => { const e = EVENTS[i], num = K.h('span', { 'aria-hidden': 'true', style: 'flex:none;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-size:.8rem;box-shadow:inset 0 0 0 2px var(--ui-border)', text: '؟' }); const b = list.appendChild(K.h('button', { type: 'button', class: 'lab22-btn', style: 'display:flex;align-items:center;gap:10px;text-align:start;width:100%;line-height:1.5', onclick: () => pick(e.id) }, num, K.h('span', { text: e.label }))); return { e: e, b: b, num: num, i: i }; });
    const again = K.button(box, 'أعد من البداية', reset); again.style.display = 'none';
    K.conclusion(box, 'التشابك فراغ صغير بين محور خلية عصبية وشجيرات خلية أخرى. تعبره النواقل العصبية، وهي أكثر من 25 نوعا، ثم ترتبط بالمستقبلات فينتج جهد فعل جديد.', 41);
    K.sketch(box);
    function pick(id) {
      const n = nextEvent(stage, id); if (n.ok) { stage = n.stage; if (stage === 1) { S.imp = 0; S.clock = 0; } if (K.reduced()) still(); const q = btns.find(b => b.e.id === id); q.num.textContent = stage; q.num.style.background = 'var(--ui-accent)'; q.num.style.color = '#031018'; q.b.setAttribute('aria-pressed', 'true'); q.b.style.opacity = 0.75; q.b.setAttribute('aria-disabled', 'true'); }
      else if (btns.find(b => b.e.id === id).i < stage) return;
      if (n.ok) cv.el.scrollIntoView({ block: 'nearest', behavior: K.reduced() ? 'auto' : 'smooth' });
      say((n.ok && stage === 6 ? 'أحسنت، اكتمل الترتيب. ' : '') + n.say, n.ok ? 'ok' : 'bad'); again.style.display = stage === 6 ? '' : 'none'; sync();
    }
    /* لقطة ثابتة لكل خطوة عند تقليل الحركة */
    function still() { const m = Object.assign(mode(), { auto: false }); synRun(S, m, [0, 0.55, 1.6, 0.8, 2.4, 0.6, 1.6][stage]); }
    function reset() { stage = 0; S = synStart(3); btns.forEach(q => { q.num.textContent = '؟'; q.num.style.background = ''; q.num.style.color = ''; q.b.removeAttribute('aria-pressed'); q.b.removeAttribute('aria-disabled'); q.b.style.opacity = 1; }); again.style.display = 'none'; say('الخلية ساكنة. ما أول حدث؟', ''); sync(); btns[0].b.focus({ preventScroll: true }); }
    function sync() { cv.setAlt('نهاية محور فوق فراغ التشابك والخلية المجاورة. ' + (stage ? EVENTS[stage - 1].say : 'الخلية ساكنة.')); cv.redraw(); }
    say('الخلية ساكنة. ما أول حدث؟', ''); sync(); touch(box);
  }

  /* ===================== 2-2 أعضاء الجدول 2-1 ===================== */
  /* a: نشاط العضو 0..1، وph أطوار متراكمة تناسب المعدل فلا تقفز الحركة */
  const ORG = {
    iris(g, R, a, ph, P) {
      const eye = k => { g.beginPath(); g.moveTo(-R * 0.98, R * 0.06); g.quadraticCurveTo(0, -R * 1.0 * k, R * 0.98, R * 0.06); g.quadraticCurveTo(0, R * 0.98 * k, -R * 0.98, R * 0.06); g.closePath(); };
      g.fillStyle = tone(P.skin, -0.12); g.fillRect(-R * 1.1, -R * 1.1, R * 2.2, R * 2.2); const sk = g.createRadialGradient(0, -R * 0.2, R * 0.4, 0, 0, R * 1.3); sk.addColorStop(0, tone(P.skin, -0.2)); sk.addColorStop(1, tone(P.skin, 0.2)); g.fillStyle = sk; g.fillRect(-R * 1.1, -R * 1.1, R * 2.2, R * 2.2);
      g.save(); eye(1); const w = g.createRadialGradient(0, 0, R * 0.2, 0, 0, R); w.addColorStop(0, '#fff'); w.addColorStop(0.75, '#f1e9e6'); w.addColorStop(1, '#d5b7ae'); g.fillStyle = w; g.fill(); g.clip();
      const Ri = R * 0.5, Rp = mix(0.13, 0.37, a) * R + Math.sin(ph.slow) * R * 0.008, ir = g.createRadialGradient(0, 0, Rp, 0, 0, Ri); ir.addColorStop(0, '#c98b3c'); ir.addColorStop(0.45, '#4f8f83'); ir.addColorStop(1, '#1d4650'); g.fillStyle = ir; g.beginPath(); g.arc(0, 0, Ri, 0, TAU); g.fill();
      for (let i = 0; i < 44; i++) { const q = i / 44 * TAU; g.strokeStyle = i % 2 ? 'rgba(255,235,190,.34)' : 'rgba(6,30,36,.4)'; g.lineWidth = R * 0.018; g.beginPath(); g.moveTo(Math.cos(q) * Rp, Math.sin(q) * Rp); g.lineTo(Math.cos(q + 0.05) * Ri * 0.95, Math.sin(q + 0.05) * Ri * 0.95); g.stroke(); }
      g.strokeStyle = 'rgba(10,30,36,.8)'; g.lineWidth = R * 0.04; g.beginPath(); g.arc(0, 0, Ri, 0, TAU); g.stroke(); g.fillStyle = '#05080c'; g.beginPath(); g.arc(0, 0, Rp, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); g.arc(-R * 0.17, -R * 0.19, R * 0.085, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(R * 0.16, R * 0.18, R * 0.05, 0, TAU); g.fill();
      const ls = g.createLinearGradient(0, -R * 0.6, 0, 0); ls.addColorStop(0, 'rgba(50,20,16,.5)'); ls.addColorStop(1, 'rgba(50,20,16,0)'); g.fillStyle = ls; g.fillRect(-R, -R, R * 2, R); g.restore();
      g.strokeStyle = tone(P.skin, -0.62); g.lineCap = 'round'; g.lineWidth = R * 0.07; g.beginPath(); g.moveTo(-R * 0.98, R * 0.06); g.quadraticCurveTo(0, -R, R * 0.98, R * 0.06); g.stroke(); g.lineWidth = R * 0.03; g.beginPath(); g.moveTo(-R * 0.98, R * 0.06); g.quadraticCurveTo(0, R * 0.98, R * 0.98, R * 0.06); g.stroke();
      g.lineWidth = R * 0.035; for (let i = 0; i < 11; i++) { const u = 0.08 + i * 0.084, x = mix(-R * 0.98, R * 0.98, u), y = R * 0.06 - 4 * u * (1 - u) * R * 0.53; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (u - 0.5) * R * 0.18, y - R * 0.1, x + (u - 0.5) * R * 0.42, y - R * 0.2); g.stroke(); }
    },
    saliva(g, R, a, ph, P) {
      /* عناقيد غدية وقناة وقطرات */
      const col = '#e79a86', duct = bez([[-R * 0.1, -R * 0.05], [R * 0.05, R * 0.2], [R * 0.02, R * 0.3], [R * 0.02, R * 0.52]], 10);
      [[-0.46, -0.42], [0.42, -0.44], [-0.02, -0.66], [-0.6, -0.02], [0.56, 0]].forEach(p => tube(g, bez([[p[0] * R, p[1] * R], [p[0] * R * 0.6, p[1] * R * 0.4], [0, -R * 0.1], [-R * 0.05, R * 0.05]], 8), () => R * 0.09, '#d8bfa0')); tube(g, duct, () => R * 0.15, '#d8bfa0');
      [[-0.46, -0.42], [0.42, -0.44], [-0.02, -0.66], [-0.6, -0.02], [0.56, 0], [0, -0.24]].forEach((p, n) => { for (let i = 0; i < 7; i++) { const q = i ? i / 6 * TAU + n : 0, d = i ? R * 0.17 : 0, k = 1 + a * 0.10 * Math.sin(ph.drip * TAU + n); sphere(g, p[0] * R + Math.cos(q) * d, p[1] * R + Math.sin(q) * d, R * 0.125 * k, col); } });
      const n = Math.round(mix(1, 4, a)); for (let i = 0; i < n; i++) { const f = (ph.drip + i / n) % 1, s = R * mix(0.05, 0.105, a) * Math.min(1, f * 4), y = R * mix(0.52, 1.02, f * f); g.fillStyle = 'rgba(150,215,250,.95)'; g.beginPath(); g.moveTo(R * 0.02, y - s * 2); g.quadraticCurveTo(R * 0.02 + s * 1.3, y, R * 0.02, y + s); g.quadraticCurveTo(R * 0.02 - s * 1.3, y, R * 0.02, y - s * 2); g.fill(); g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(R * 0.02 - s * 0.25, y - s * 0.1, s * 0.25, 0, TAU); g.fill(); }
    },
    mucus(g, R, a, ph) {
      /* بطانة مخاطية: خلايا مهدبة وخلايا تفرز المخاط */
      const top = R * 0.05, th = mix(0.12, 0.58, a) * R, col = '#e58f88'; const mg = g.createLinearGradient(0, top - th - R * 0.1, 0, top); mg.addColorStop(0, 'rgba(205,240,190,.95)'); mg.addColorStop(1, 'rgba(120,200,160,.72)');
      g.fillStyle = mg; g.beginPath(); g.moveTo(-R * 1.1, top); for (let i = 0; i <= 20; i++) { const x = mix(-R * 1.1, R * 1.1, i / 20); g.lineTo(x, top - th - R * 0.13 + Math.sin(i * 0.9 + ph.slow) * R * 0.035 * (0.4 + a)); } g.lineTo(R * 1.1, top); g.fill();
      for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(mix(-0.8, 0.8, (i * 0.37 + ph.drip * 0.12) % 1) * R, top - R * 0.13 - th * (0.25 + (i * 0.29) % 0.6), R * 0.06, R * 0.03, 0, 0, TAU); g.fill(); }
      const n = 7, cw = R * 2.2 / n; for (let i = 0; i < n; i++) {
        const x = -R * 1.1 + i * cw, gob = i % 3 === 1, q = g.createLinearGradient(x, 0, x + cw, 0); q.addColorStop(0, tone(col, 0.35)); q.addColorStop(0.5, tone(col, gob ? 0.25 : 0.05)); q.addColorStop(1, tone(col, -0.3)); g.fillStyle = q; rr(g, x + 0.6, top, cw - 1.2, R * 1.2, cw * 0.25); g.fill(); sphere(g, x + cw / 2, R * 0.72, cw * 0.24, '#8d4a86');
        if (gob) { const s = mix(0.5, 1, a); g.fillStyle = 'rgba(190,240,190,.95)'; g.beginPath(); g.ellipse(x + cw / 2, top + R * 0.2, cw * 0.34 * s, R * 0.18 * s, 0, 0, TAU); g.fill(); const f = ph.drip % 1; g.globalAlpha = Math.sin(f * Math.PI) * a; sphere(g, x + cw / 2, top - f * th, cw * 0.17, '#bfeab6'); g.globalAlpha = 1; }
        else { g.strokeStyle = tone(col, 0.6); g.lineWidth = Math.max(1, R * 0.022); g.lineCap = 'round'; for (let k = 0; k < 4; k++) { const cx = x + cw * (0.2 + k * 0.2); g.beginPath(); g.moveTo(cx, top); g.quadraticCurveTo(cx, top - R * 0.07, cx + Math.sin(ph.slow * 3 + i + k * 0.4) * R * 0.05, top - R * 0.14); g.stroke(); } }
      }
    },
    heart(g, R, a, ph) {
      const f = ph.beat % 1, b = Math.exp(-Math.pow((f - 0.12) / 0.09, 2)) + 0.45 * Math.exp(-Math.pow((f - 0.34) / 0.08, 2)), k = R * (0.80 - b * 0.07); g.save(); g.translate(0, R * 0.06); g.scale(k, k); const red = '#d8424c', blue = '#4a78c8';
      tube(g, bez([[0.05, -0.15], [0.02, -0.95], [0.42, -1.05], [0.5, -0.62]], 12), () => 0.24, red); tube(g, bez([[-0.18, -0.2], [-0.1, -0.6], [0.05, -0.68], [0.34, -0.72]], 10), () => 0.2, blue); tube(g, [[-0.5, -0.95], [-0.48, -0.6], [-0.42, -0.25]], () => 0.2, blue);
      const body = () => { g.beginPath(); g.moveTo(-0.1, -0.42); g.bezierCurveTo(-0.5, -0.72, -0.92, -0.3, -0.72, 0.16); g.bezierCurveTo(-0.55, 0.58, -0.05, 0.86, 0.26, 0.98); g.bezierCurveTo(0.62, 0.72, 0.92, 0.24, 0.8, -0.16); g.bezierCurveTo(0.7, -0.56, 0.22, -0.62, -0.1, -0.42); g.closePath(); };
      const q = g.createRadialGradient(-0.2, -0.2, 0.05, 0.05, 0.1, 1.05); q.addColorStop(0, tone(red, 0.5)); q.addColorStop(0.4, red); q.addColorStop(1, tone(red, -0.58)); body(); g.fillStyle = q; g.fill();
      g.save(); body(); g.clip(); g.strokeStyle = 'rgba(255,205,150,.55)'; g.lineCap = 'round'; g.lineWidth = 0.05; [[[-0.05, -0.4], [0.12, 0], [0.12, 0.4], [0.28, 0.9]], [[0.1, 0], [0.35, 0.1], [0.45, 0.25], [0.55, 0.45]], [[-0.4, -0.5], [-0.5, 0], [-0.4, 0.3], [-0.1, 0.6]]].forEach(p => { g.beginPath(); g.moveTo(p[0][0], p[0][1]); g.bezierCurveTo(p[1][0], p[1][1], p[2][0], p[2][1], p[3][0], p[3][1]); g.stroke(); });
      g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.ellipse(-0.36, -0.16, 0.2, 0.1, -0.7, 0, TAU); g.fill(); g.restore(); g.restore();
    },
    lung(g, R, a, ph) {
      /* المعدل للتنفس، واتساع القصيبات للعضلات */
      const b = 0.5 + 0.5 * Math.sin(ph.breath * TAU), k = R * mix(0.93, 1, b), bw = mix(0.075, 0.17, a) * R, pink = '#ee9a9a'; for (let d = -1; d <= 1; d += 2) {
        g.save(); g.scale(d * k / R, k / R); g.beginPath(); g.moveTo(R * 0.16, -R * 0.55); g.bezierCurveTo(R * 0.4, -R * 0.95, R * 0.72, -R * 0.35, R * 0.82, R * 0.2); g.bezierCurveTo(R * 0.92, R * 0.75, R * 0.72, R * 0.72, R * 0.44, R * 0.6); g.bezierCurveTo(R * 0.18, R * 0.55, R * 0.12, R * 0.4, R * 0.15, R * 0.1); g.closePath();
        const q = g.createRadialGradient(R * 0.35, -R * 0.3, R * 0.05, R * 0.45, 0, R * 0.95); q.addColorStop(0, tone(pink, 0.5)); q.addColorStop(0.5, pink); q.addColorStop(1, tone(pink, -0.45)); g.fillStyle = q; g.fill(); g.strokeStyle = tone(pink, -0.4, 0.6); g.lineWidth = R * 0.02; g.beginPath(); g.moveTo(R * 0.2, R * 0.02); g.quadraticCurveTo(R * 0.5, 0, R * 0.8, R * 0.22); g.stroke(); g.restore();
        const br = (x1, y1, x2, y2, w) => { tube(g, bez([[d * x1 * R, y1 * R], [d * mix(x1, x2, 0.4) * R, mix(y1, y2, 0.2) * R], [d * mix(x1, x2, 0.7) * R, mix(y1, y2, 0.6) * R], [d * x2 * R, y2 * R]], 7), () => w + R * 0.05, '#f3d9c0'); }; br(0, -0.32, 0.36, -0.02, bw); br(0.32, -0.06, 0.56, 0.3, bw * 0.72); br(0.34, -0.05, 0.6, -0.12, bw * 0.6); br(0.38, 0.05, 0.36, 0.38, bw * 0.6);
      }
      tube(g, [[0, -R * 0.98], [0, -R * 0.6], [0, -R * 0.3]], () => R * 0.22, '#f3d9c0'); g.strokeStyle = 'rgba(120,70,50,.4)'; g.lineWidth = R * 0.03; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-R * 0.09, -R * (0.88 - i * 0.12)); g.quadraticCurveTo(0, -R * (0.85 - i * 0.12), R * 0.09, -R * (0.88 - i * 0.12)); g.stroke(); }
      for (let d = -1; d <= 1; d += 2) { g.strokeStyle = '#7a2f3a'; g.lineCap = 'round'; g.lineWidth = Math.max(0.8, bw * 0.62); g.beginPath(); g.moveTo(0, -R * 0.4); g.quadraticCurveTo(d * R * 0.1, -R * 0.22, d * R * 0.35, -R * 0.03); g.quadraticCurveTo(d * R * 0.5, R * 0.1, d * R * 0.55, R * 0.27); g.stroke(); }
    },
    stomach(g, R, a, ph) {
      const p = bez([[R * 0.16, -R * 1.05], [R * 0.05, -R * 0.55], [R * 0.95, -R * 0.9], [R * 0.42, R * 0.1]], 16).concat(bez([[R * 0.42, R * 0.1], [R * 0.2, R * 0.6], [-R * 0.25, R * 0.62], [-R * 0.72, R * 0.26]], 14).slice(1)), base = u => u < 0.14 ? 0.24 : u < 0.8 ? 0.24 + 0.52 * smooth((u - 0.12) / 0.22) - 0.36 * smooth((u - 0.6) / 0.3) : 0.4 - 0.14 * smooth((u - 0.8) / 0.12);
      const wv = u => { let c = 0; for (let i = 0; i < 2; i++) { const z = 0.28 + ((ph.gut + i / 2) % 1) * 0.74; c += Math.exp(-Math.pow((u - z) / 0.045, 2)); } return 1 - c * mix(0.06, 0.44, a) * smooth((u - 0.2) / 0.12); };
      g.save(); g.translate(-R * 0.05, R * 0.02); tube(g, p, u => R * base(u) * wv(u), '#e58a78'); g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.ellipse(R * 0.27, -R * 0.36, R * 0.1, R * 0.2, -0.3, 0, TAU); g.fill();
      const n = Math.round(mix(2, 9, a)); for (let i = 0; i < n; i++) { const f = (ph.drip * 0.6 + i * 0.618) % 1, q = p[Math.round(mix(9, 24, (i * 0.37) % 1))]; g.globalAlpha = Math.sin(f * Math.PI); sphere(g, q[0] + Math.sin(i * 5) * R * 0.14, q[1] + (f - 0.4) * R * 0.25, R * 0.05, '#ffe27a'); } g.restore();
    },
    small(g, R, a, ph) {
      const p = []; const rows = 5; for (let j = 0; j < rows; j++) { const y = mix(-0.66, 0.62, j / (rows - 1)) * R, hw = R * [0.5, 0.7, 0.74, 0.66, 0.42][j], d = j % 2 ? -1 : 1; for (let i = 0; i <= 12; i++) { const u = i / 12; p.push([d * mix(-hw, hw, u), y + Math.sin(u * Math.PI * 2 + j) * R * 0.05]); } }
      tube(g, p, u => R * 0.27 * (1 - mix(0.05, 0.42, a) * Math.pow(0.5 + 0.5 * Math.sin((u * 9 - ph.gut * 1.6) * TAU), 5)), '#eda084'); const n = Math.round(mix(2, 9, a)); for (let i = 0; i < n; i++) { const f = (ph.drip * 0.6 + i * 0.618) % 1, q = p[Math.round(((i * 0.29 + ph.gut * 0.05) % 1) * (p.length - 1))]; g.globalAlpha = Math.sin(f * Math.PI); sphere(g, q[0], q[1], R * 0.045, '#ffe27a'); } g.globalAlpha = 1;
    },
    large(g, R, a, ph) {
      const p = [[-0.62, 0.72], [-0.66, 0.4], [-0.66, 0.05], [-0.64, -0.3], [-0.5, -0.58], [-0.2, -0.56], [0.15, -0.52], [0.48, -0.6], [0.66, -0.32], [0.68, 0.02], [0.66, 0.34], [0.5, 0.6], [0.24, 0.52], [0.06, 0.66], [0.04, 0.92]], q = []; for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 5; k++) { const f = k / 5, a0 = p[Math.max(0, i - 1)], b0 = p[i], c0 = p[i + 1], d0 = p[Math.min(p.length - 1, i + 2)]; q.push([0, 1].map(z => R * 0.5 * (2 * b0[z] + (c0[z] - a0[z]) * f + (2 * a0[z] - 5 * b0[z] + 4 * c0[z] - d0[z]) * f * f + (3 * b0[z] - a0[z] - 3 * c0[z] + d0[z]) * f * f * f))); }
      const c = mix(0.05, 0.4, a); tube(g, q, u => R * 0.36 * (0.86 + 0.14 * Math.abs(Math.sin(u * 15 * Math.PI))) * (1 - c * Math.exp(-Math.pow((u - ((ph.gut * 0.7) % 1.2 - 0.1)) / 0.05, 2)) - c * Math.exp(-Math.pow((u - ((ph.gut * 0.7 + 0.6) % 1.2 - 0.1)) / 0.05, 2))), '#d98a86');
      g.strokeStyle = 'rgba(120,40,46,.35)'; g.lineWidth = R * 0.025; for (let i = 5; i < q.length - 3; i += 5) { const d = [q[i + 1][0] - q[i - 1][0], q[i + 1][1] - q[i - 1][1]], l = Math.hypot(d[0], d[1]) || 1, nx = -d[1] / l * R * 0.14, ny = d[0] / l * R * 0.14; g.beginPath(); g.moveTo(q[i][0] - nx, q[i][1] - ny); g.quadraticCurveTo(q[i][0] + d[0] * 0.5, q[i][1] + d[1] * 0.5, q[i][0] + nx, q[i][1] + ny); g.stroke(); }
    }
  };
  const phases = () => ({ slow: 0.6, beat: 0.12, breath: 0.2, gut: 0.3, drip: 0.45 });
  function advance(ph, n, dt) { ph.slow += dt * 1.2; ph.beat += dt * mix(0.55, 1.9, activity('heart', n)); ph.breath += dt * mix(0.16, 0.5, activity('lung', n)); ph.gut += dt * mix(0.07, 0.34, activity('stomach', n)); ph.drip += dt * mix(0.16, 0.7, activity('saliva', n)); }
  /* عدسة زجاجية فيها العضو */
  function lens(g, x, y, R, id, a, ph, P, C, ring) {
    g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 9; g.shadowOffsetY = 3; g.fillStyle = C.bg0; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); g.restore();
    g.save(); g.beginPath(); g.arc(x, y, R, 0, TAU); g.clip(); const q = g.createRadialGradient(x - R * 0.3, y - R * 0.4, R * 0.1, x, y, R * 1.1); q.addColorStop(0, C.theme === 'dark' ? '#2b4a63' : '#ffffff'); q.addColorStop(1, C.theme === 'dark' ? '#0b1a2b' : '#d3e3ee'); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2);
    g.translate(x, y); ORG[id](g, R * (id === 'iris' || id === 'mucus' ? 1 : 0.88), a, ph, P); g.translate(-x, -y); g.globalAlpha = 1;
    const s = g.createLinearGradient(x, y - R, x, y); s.addColorStop(0, 'rgba(255,255,255,.13)'); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.beginPath(); g.ellipse(x, y - R * 0.55, R * 0.72, R * 0.36, 0, 0, TAU); g.fill(); g.restore();
    g.strokeStyle = ring; g.lineWidth = Math.max(2.4, R * 0.05); g.beginPath(); g.arc(x, y, R, 0, TAU); g.stroke();
  }

  /* ---------- 2-2 التبويب 1: توازن الإشارتين ---------- */
  function balanceLab(box, K) {
    let sym = 2, para = 5, n = net(sym, para), done = {}, last = '', tick = 0; const ph = phases(), H = 436, sp = spriteBox(); K.onCleanup(sp.clear);
    const LEFT = ['iris', 'mucus', 'lung', 'small'], RIGHT = ['saliva', 'heart', 'stomach', 'large'];
    function body(g, cx, P, C) {
      const dark = C.theme === 'dark', top = 22; g.save(); g.translate(cx, top);
      const sil = () => { g.beginPath(); g.moveTo(-15, 88); g.bezierCurveTo(-15, 100, -20, 106, -44, 116); g.bezierCurveTo(-62, 124, -64, 150, -62, 200); g.lineTo(-54, 330); g.bezierCurveTo(-52, 380, -46, 398, -40, 412); g.lineTo(40, 412); g.bezierCurveTo(46, 398, 52, 380, 54, 330); g.lineTo(62, 200); g.bezierCurveTo(64, 150, 62, 124, 44, 116); g.bezierCurveTo(20, 106, 15, 100, 15, 88); g.bezierCurveTo(30, 78, 36, 56, 35, 36); g.bezierCurveTo(34, 8, 18, -6, 0, -6); g.bezierCurveTo(-18, -6, -34, 8, -35, 36); g.bezierCurveTo(-36, 56, -30, 78, -15, 88); g.closePath(); };
      const q = g.createLinearGradient(-64, 0, 64, 0); q.addColorStop(0, tone(P.para, dark ? -0.2 : 0.3, 0.42)); q.addColorStop(0.35, tone(P.para, dark ? -0.6 : 0.6, 0.5)); q.addColorStop(0.75, tone(P.para, dark ? -0.7 : 0.7, 0.45)); q.addColorStop(1, tone(P.para, dark ? -0.3 : 0.35, 0.45)); sil(); g.fillStyle = q; g.fill(); g.strokeStyle = tone(P.para, dark ? 0.35 : -0.1, 0.55); g.lineWidth = 1.6; g.stroke();
      /* الحبل الشوكي والفقرات */
      const cord = bez([[0, 58], [3, 140], [-3, 250], [0, 372]], 24); for (let i = 5; i < 24; i++) { const c = cord[i]; const v = g.createLinearGradient(c[0] - 9, 0, c[0] + 9, 0); v.addColorStop(0, '#fff3dc'); v.addColorStop(1, '#b99a72'); g.fillStyle = v; g.globalAlpha = dark ? 0.75 : 0.95; rr(g, c[0] - 9, c[1] - 5, 18, 10, 4.5); g.fill(); } g.globalAlpha = 1; tube(g, cord, u => mix(9, 5, u), '#f4c15a');
      /* الدماغ */
      const bg = g.createRadialGradient(-9, 14, 3, 0, 28, 33); bg.addColorStop(0, tone(P.brain, 0.5)); bg.addColorStop(0.6, P.brain); bg.addColorStop(1, tone(P.brain, -0.45)); const br = Array.from({ length: 16 }, (_, i) => { const a = i / 16 * TAU, k = i % 2 ? 1 : 0.93; return [Math.cos(a) * 28 * k, 28 + Math.sin(a) * 23 * k]; }); sphere(g, 0, 50, 11, P.brain); smoothPath(g, br, true); g.fillStyle = bg; g.fill(); g.strokeStyle = tone(P.brain, -0.5, 0.75); g.lineWidth = 1.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 5); g.quadraticCurveTo(2, 26, 0, 48); for (let d = -1; d <= 1; d += 2) for (let j = 0; j < 3; j++) { const y = 14 + j * 11; g.moveTo(d * 4, y); g.bezierCurveTo(d * 9, y - 6, d * 12, y + 6, d * 17, y); g.quadraticCurveTo(d * 21, y - 3, d * 23, y + 2); } g.stroke();
      g.restore();
    }
    function draw(g, w, h, t, dt, C) {
      const P = PAL[C.theme], goal = net(sym, para); n = dt ? n + (goal - n) * (1 - Math.exp(-dt * 3.2)) : goal; if (dt) advance(ph, n, dt); tick++; const T = halo(K, g, C, sp), W = Math.min(w, 620), xo = (w - W) / 2, R = 33, colx = Math.max(46, W * 0.14), cx = w / 2;
      const amb = g.createRadialGradient(cx, 210, 20, cx, 210, w * 0.6); const ac = n >= 0 ? P.sym : P.para; amb.addColorStop(0, tone(ac, 0, Math.abs(n) * 0.26)); amb.addColorStop(1, tone(ac, 0, 0)); g.fillStyle = amb; g.fillRect(0, 0, w, h);
      g.drawImage(sp.get('body' + C.theme, 150, 440, q => body(q, 75, P, C)), cx - 75, 0, 150, 440); const spine = u => [cx, 22 + mix(60, 360, u)], pos = (i, sd) => [sd < 0 ? xo + colx : w - xo - colx, 40 + i * 104];
      /* عصبان لكل عضو: الإشارتان تصلان إلى الأعضاء نفسها */
      [[LEFT, -1], [RIGHT, 1]].forEach(z => z[0].forEach((id, i) => {
        const p = pos(i, z[1]), from = spine([0.06, 0.2, 0.42, 0.68][i]); [[sym, P.sym, -8], [para, P.para, 8]].forEach((q, k) => {
          const b = bez([[from[0] + z[1] * 3, from[1] + q[2] * 0.7], [from[0] + z[1] * 30, from[1] + q[2] * 0.7], [p[0] - z[1] * (R + 30), p[1] + q[2]], [p[0] - z[1] * (R + 1), p[1] + q[2]]], 26), s = q[0] / 10;
          const line = (lw, c) => { g.strokeStyle = c; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); b.forEach((v, j) => g[j ? 'lineTo' : 'moveTo'](v[0], v[1])); g.stroke(); }; line(1.6 + s * 3.4, tone(q[1], -0.35, 0.35 + s * 0.6)); line(0.8 + s * 1.7, tone(q[1], 0.25, 0.25 + s * 0.75));
          const m = Math.ceil(q[0] / 3.4); for (let j = 0; j < m; j++) { const f = ((K.reduced() ? 0.2 : t * mix(0.25, 0.55, s)) + j / m + i * 0.21 + k * 0.4) % 1, v = b[Math.round(f * 26)]; glow(g, v[0], v[1], 8 + s * 4, q[1], Math.sin(f * Math.PI) * 0.95); }
        });
      }));
      [[LEFT, -1], [RIGHT, 1]].forEach(z => z[0].forEach((id, i) => {
        const p = pos(i, z[1]), o = ORGANS.find(x => x.id === id), sd = side(n), col = sd === 'sym' ? P.sym : sd === 'para' ? P.para : tone(P.pump, 0), paint = q => { q.clearRect(0, 0, 90, 90); lens(q, 45, 45, R, id, activity(id, n), ph, P, C, col); };
        /* العدسات صور يتجدد ثلثها في كل إطار */
        const num = i * 2 + (z[1] > 0 ? 1 : 0), im = sp.get('L' + id, 90, 90, paint); if (!dt || (tick + num) % 3 === 0) paint(im.getContext('2d')); g.drawImage(im, p[0] - 45, p[1] - 45, 90, 90);
        T(o.name, p[0], p[1] + R + 11, C.ink, { max: colx * 2 - 4, size: 11.5 }); T(organWord(o, n), p[0], p[1] + R + 25, sd === 'sym' ? C.orange : sd === 'para' ? C.sky : C.green, { size: 11.5, max: colx * 2 - 4 });
      }));
      T('الدماغ', cx, 12, C.ink, { size: 11 }); T('الحبل الشوكي', cx, h - 18, C.ink, { size: 11 });
    }
    box.appendChild(K.h('p', { class: 'lab22-goal', text: 'اضبط شدة الإشارتين حتى يصل الجسم إلى الحالات الثلاث.' }));
    const mark = chips(K, box, STATES, 'الحالات'), cv = K.canvas(box, { height: H, alt: '', draw: draw });
    const a = K.slider(box, { label: 'إشارة السمبثاوي', min: 0, max: 10, value: sym, format: word, onInput: v => { sym = v; report(); } }), b = K.slider(box, { label: 'إشارة جار السمبثاوي', min: 0, max: 10, value: para, format: word, onInput: v => { para = v; report(); } });
    a.input.style.accentColor = '#e8772a'; b.input.style.accentColor = '#2492d6';
    const keys = K.row(box), sc = (label, s, p) => { const q = K.button(keys, label, () => { sym = s; para = p; a.set(s); b.set(p); report(); cv.el.scrollIntoView({ block: 'nearest', behavior: K.reduced() ? 'auto' : 'smooth' }); }); q.style.flex = '1 1 120px'; }; sc('حلم مفزع', 9, 1); sc('هدوء بعد الخوف', 1, 8);
    const say = K.feedback(box); K.conclusion(box, 'يوصل الجهازان السيالات العصبية إلى الأعضاء نفسها، وتعتمد الاستجابة الكلية على شدة الإشارات المتضادة.', 47); K.sketch(box);
    function word(v) { return v === 0 ? 'لا إشارة' : v < 4 ? 'ضعيفة' : v < 7 ? 'متوسطة' : 'قوية'; }
    function report() {
      const st = autoState(sym, para), sd = side(net(sym, para)), key = st + sd; if (st) done[st] = true; mark(done);
      if (key !== last) { last = key; const x = STATES.find(q => q.id === st); say(x ? x.say : sd === 'sym' ? 'إشارة السمبثاوي أقوى قليلا: يميل الجسم إلى الاستعداد. زد الفرق بين الإشارتين.' : sd === 'para' ? 'إشارة جار السمبثاوي أقوى قليلا: يميل الجسم إلى الراحة. زد الفرق بين الإشارتين.' : 'الإشارتان ضعيفتان ومتقاربتان. قو إحداهما ولاحظ الأعضاء.', x ? 'ok' : ''); cv.setAlt('دماغ وحبل شوكي متصلان بثمانية أعضاء. ' + ORGANS.map(o => o.name + ': ' + organWord(o, net(sym, para))).join('، ')); }
      cv.redraw();
    }
    report(); touch(box);
  }

  /* ---------- 2-2 التبويب 2: صنف الاستجابات ---------- */
  function sortLab(box, K) {
    let cur = 0, ok = false, n = 0, miss = 0; const ph = phases(), H = 226, got = {}, sp = spriteBox(); K.onCleanup(sp.clear);
    const want = () => CARDS[cur].side === 'sym' ? 1 : -1; n = -want() * 0.2;
    function draw(g, w, h, t, dt, C) {
      const P = PAL[C.theme], c = CARDS[cur], goal = want(), T = halo(K, g, C, sp); n = dt ? n + (goal - n) * (1 - Math.exp(-dt * 1.6)) : goal; if (dt) advance(ph, n, dt); const col = ok ? (c.side === 'sym' ? P.sym : P.para) : tone(P.pump, 0), x = w / 2, y = h / 2 - 8, R = 88;
      glow(g, x, y, 150, ok ? (c.side === 'sym' ? P.sym : P.para) : P.pump, 0.28); lens(g, x, y, R, c.organ, activity(c.organ, n), ph, P, C, col); T(ORGANS.find(o => o.id === c.organ).name, x, h - 14, C.ink, { size: 13 });
      T((cur + 1) + ' من ' + CARDS.length, w - 12, 16, C.muted, { align: 'right', size: 12 });
    }
    box.appendChild(K.h('p', { class: 'lab22-goal', text: 'شاهد استجابة العضو، ثم حدد أي الجهازين سببها.' }));
    const cv = K.canvas(box, { height: H, alt: '', draw: draw }), what = box.appendChild(K.h('b', { style: 'text-align:center;font-size:1rem', role: 'status' })), keys = K.row(box);
    const pick = v => { if (ok) return; const r = sortCard(cur, v); if (r.ok) { ok = true; got[CARDS[cur].organ] = true; } else miss++; say(r.say, r.ok ? 'ok' : 'bad'); sync(); if (r.ok) next.focus({ preventScroll: true }); };
    const bs = [['السمبثاوي', 'sym', '#e8772a'], ['جار السمبثاوي', 'para', '#2492d6']].map(q => { const b = K.button(keys, q[0], () => pick(q[1])); b.style.flex = '1 1 120px'; b.style.minHeight = '50px'; b.style.borderInlineStart = '5px solid ' + q[2]; return b; });
    const next = K.button(box, 'الاستجابة التالية', () => { cur = CARDS.findIndex(c => !got[c.organ]); if (cur < 0) { cur = 0; Object.keys(got).forEach(k => delete got[k]); miss = 0; } ok = false; n = K.reduced() ? want() : -want() * 0.2; say('هل يحدث هذا في الشدة والإجهاد، أم في الراحة؟', ''); sync(); cv.redraw(); bs[0].focus({ preventScroll: true }); }, { primary: true });
    const say = K.feedback(box), wrap = box.appendChild(K.h('div', {})), body = K.h('tbody', {}); wrap.appendChild(K.h('span', { class: 'lab22-label', text: 'جدولك: الجهاز العصبي الذاتي' }));
    wrap.appendChild(K.h('table', {}, K.h('thead', {}, K.h('tr', {}, K.h('th', { scope: 'col', text: 'التركيب' }), K.h('th', { scope: 'col', text: 'السمبثاوي' }), K.h('th', { scope: 'col', text: 'جار السمبثاوي' }))), body));
    const rows = ORGANS.map(o => { const a = K.h('td', {}), b = K.h('td', {}); body.appendChild(K.h('tr', {}, K.h('th', { scope: 'row', text: o.name }), a, b)); return { o: o, a: a, b: b }; });
    K.conclusion(box, 'ينظم السمبثاوي عمل الأعضاء وقت الشدة والإجهاد، وينظم جار السمبثاوي عملها عندما يكون الجسم في حالة راحة.', '45–46'); K.sketch(box);
    function sync() {
      const c = CARDS[cur], o = ORGANS.find(x => x.id === c.organ), all = Object.keys(got).length === CARDS.length; what.textContent = o[c.side]; next.style.display = ok ? '' : 'none'; next.textContent = all ? 'أعد التصنيف' : 'الاستجابة التالية'; bs.forEach((b, i) => { b.disabled = ok; const hit = ok && (i ? 'para' : 'sym') === c.side; b.setAttribute('aria-pressed', String(hit)); b.style.opacity = hit ? 1 : ''; });
      rows.forEach(r => { const d = got[r.o.id]; r.a.textContent = d ? r.o.sym : '؟'; r.b.textContent = d ? r.o.para : '؟'; r.a.style.color = r.b.style.color = d ? '' : 'var(--ui-muted)'; });
      if (all && ok) say('أكملت الجدول 2-1' + (miss ? '، وصححت ' + (miss === 1 ? 'محاولة واحدة.' : 'محاولات سابقة.') : ' دون خطأ.') + ' لاحظ أن أثر الجهازين متضاد في كل عضو.', 'ok'); cv.setAlt(o.name + ': ' + o[c.side]); cv.redraw();
    }
    say('هل يحدث هذا في الشدة والإجهاد، أم في الراحة؟', ''); sync(); touch(box);
  }

  /* ===================== 2-3 العقاقير والتشابك ===================== */
  function drugScene(K, sp, get) {
    const view = synapseView(K, sp);
    return (g, w, h, t, dt, C) => {
      const s = get(), m = wayMode(s.way), T = halo(K, g, C, sp), P = PAL[C.theme]; if (dt) synStep(s.S, m, dt); const G = view(g, w, h, t, s.S, m, C, { yp: 200 });
      T('غشاء قبل تشابكي', w - 8, 14, C.sky, { align: 'right', size: 11, max: w * 0.4 }); T('حويصلة', 10, 14, C.ink, { align: 'left', size: 11 }); leader(g, 32, 23, G.X(0.2) - 6, 90, C.muted); T('شق تشابكي', w - 8, 32, C.teal, { align: 'right', size: 11 }); leader(g, w - 13, 41, w - 13, 232, C.teal); T('غشاء بعد تشابكي', w / 2, h - 36, C.ink, { size: 11 });
      T('مستقبل', w - 8, 314, C.ink, { align: 'right', size: 11 }); leader(g, w - 26, 306, G.X(0.91) + 4, G.yPost(0.91) + 16, C.violet); T('إعادة امتصاص', 6, 226, C.green, { align: 'left', size: 11 }); leader(g, 30, 217, G.X(0.12) - 8, G.yPre(0.12) + 6, C.green);
      const nt = sp.get('nt' + C.theme, 16, 16, () => { }), dr = sp.get('dr' + C.theme, 16, 16, () => { }); keyItem(g, T, C, w - 10, h - 13, nt, 'دوبامين', 90); if (s.way === 'mimic') keyItem(g, T, C, w * 0.6, h - 13, dr, s.quiz ? 'جزيء آخر' : 'عقار مشابه', 90); if (s.way === 'block' || s.way === 'trap') { const x = w * 0.6; g.fillStyle = P.plug; rr(g, x - 17, h - 18, 17, 10, 5); g.fill(); T(s.quiz ? 'مادة أخرى' : 'عقار', x - 22, h - 13, C.ink, { align: 'right' }); }
    };
  }
  function waysLab(box, K) {
    const sp = spriteBox(); K.onCleanup(sp.clear); const s = { way: 'normal', S: synStart(7) }, seen = {}; synRun(s.S, wayMode('normal'), 6);
    box.appendChild(K.h('p', { class: 'lab22-goal', text: 'ابدأ بالتشابك الطبيعي، ثم اكتشف ما يغيره العقار في كل طريقة.' }));
    const cv = K.canvas(box, { height: 372, alt: '', draw: drugScene(K, sp, () => s) });
    const ch = K.choice(box, { label: 'ماذا يفعل العقار في التشابك؟', value: 'normal', options: WAYS.map((w, i) => ({ value: w.id, label: (i ? i + ' ' : '') + w.short })), onChange: v => { s.way = v; if (v !== 'normal') seen[v] = true; if (K.reduced()) synRun(s.S, wayMode(v), 8.4); report(); cv.el.scrollIntoView({ block: 'nearest', behavior: K.reduced() ? 'auto' : 'smooth' }); } });
    ch.buttons.forEach((b, i) => { b.style.flex = i ? '1 1 40%' : '1 1 100%'; });
    const say = K.feedback(box), stat = K.stats(box, ['الدوبامين في الشق', 'المستقبلات', 'طرائق اكتشفتها']);
    K.conclusion(box, 'تؤثر العقاقير في الجهاز العصبي بأربع طرائق مختلفة، ويؤدي تعاطيها إلى عواقب سلبية كبيرة.', 52); K.sketch(box);
    function report() { const w = WAYS.find(x => x.id === s.way); say(w.say + ' (ص ' + w.page + ')', ''); stat[0](w.cleft); stat[1](w.rec); stat[2](Object.keys(seen).length + ' من 4'); cv.setAlt('تشابك عصبي، ' + w.short + '. ' + w.say); cv.redraw(); }
    report(); touch(box);
  }
  function caseLab(box, K) {
    const sp = spriteBox(); K.onCleanup(sp.clear); let cur = 0, ok = false; const s = { way: CASES[0], S: null, quiz: true }, load = () => { s.way = CASES[cur]; s.S = synRun(synStart(11 + cur), wayMode(s.way), 9.2); }; load();
    box.appendChild(K.h('p', { class: 'lab22-goal', text: 'كل حالة تشابك غيره عقار. راقب الرسم وحدد الطريقة.' }));
    const cv = K.canvas(box, { height: 372, alt: '', draw: drugScene(K, sp, () => s) }), title = box.appendChild(K.h('b', {})), g = box.appendChild(K.h('div', { role: 'group', 'aria-label': 'الطرائق الأربع', style: 'display:grid;grid-template-columns:1fr 1fr;gap:6px' }));
    const bs = WAYS.slice(1).map(w => K.button(g, w.short, () => { if (ok) return; const r = diagnose(cur, w.id); say(r.say, r.ok ? 'ok' : 'bad'); if (r.ok) { ok = true; sync(); if (cur === CASES.length - 1) finish(); else next.focus({ preventScroll: true }); } }));
    const say = K.feedback(box), next = K.button(box, 'الحالة التالية', () => { cur++; ok = false; load(); say('ما الذي تغير عن التشابك الطبيعي؟', ''); sync(); cv.redraw(); cv.el.scrollIntoView({ block: 'nearest', behavior: K.reduced() ? 'auto' : 'smooth' }); }, { primary: true }), after = box.appendChild(K.h('div', { class: 'lab22-box' }));
    K.conclusion(box, 'أفضل طريقة لتفادي الإدمان هي عدم استخدام العقاقير حتى تحت الضغط. وشجع من يتعاطاها على البحث عن علاج.', 52); K.sketch(box);
    function sync() { title.textContent = 'الحالة ' + (cur + 1) + ' من ' + CASES.length + ': كيف يؤثر العقار؟'; next.style.display = ok && cur < CASES.length - 1 ? '' : 'none'; bs.forEach((b, i) => { b.disabled = ok; const hit = ok && WAYS[i + 1].id === s.way; b.setAttribute('aria-pressed', String(hit)); b.style.opacity = hit ? 1 : ''; }); cv.setAlt('حالة تشابك عصبي ' + (cur + 1) + ': ' + { trap: 'بوابات إعادة الامتصاص مسدودة والدوبامين متراكم في الشق', release: 'أربع حويصلات تلتحم في كل سيال', mimic: 'جزيئات أخرى تشغل المستقبلات', block: 'أغطية على المستقبلات والدوبامين لا يرتبط بها' }[s.way]); }
    function finish() {
      if (after.firstChild) return; let why = null;
      const c = K.choice(after, { label: 'سؤال أخير: لماذا يصعب التوقف عن العقار بعد الإدمان؟', options: QUIT.map(q => ({ value: q.id, label: q.label })), onChange: v => { const q = QUIT.find(x => x.id === v); why(q.why, q.ok ? 'ok' : 'bad'); } }); c.buttons.forEach(b => { b.style.width = '100%'; b.style.textAlign = 'start'; b.style.fontWeight = '600'; b.style.padding = '8px 13px'; });
      why = K.feedback(after); why('اختر السبب الذي يذكره الكتاب.', ''); touch(after);
    }
    say('ما الذي تغير عن التشابك الطبيعي؟', ''); sync(); touch(box);
  }

  const define = window.BioLabs22.define;
  define('2-1', (el, K) => {
    const body = K.lab(el, { title: 'مختبر السيال العصبي', goal: 'اكتشف كيف ينتقل السيال على المحور، ثم كيف يعبر إلى خلية أخرى.' });
    K.tabs(body, [{ label: 'جهد الفعل', mount: b => actionLab(b, K) }, { label: 'التشابك العصبي', mount: b => synapseLab(b, K) }]); touch(body);
  });
  define('2-2', (el, K) => {
    const body = K.lab(el, { title: 'مختبر الجهاز العصبي الذاتي', goal: 'قارن أثر السمبثاوي وجار السمبثاوي في الأعضاء نفسها.' });
    K.tabs(body, [{ label: 'توازن الإشارتين', mount: b => balanceLab(b, K) }, { label: 'صنف الاستجابات', mount: b => sortLab(b, K) }]); touch(body);
  });
  define('2-3', (el, K) => {
    const body = K.lab(el, { title: 'كيف تغير العقاقير التشابك العصبي؟', goal: 'ميز أربع طرائق تؤثر بها العقاقير في الجهاز العصبي، واعرف لماذا يصعب التوقف عنها.' });
    K.tabs(body, [{ label: 'الطرائق الأربع', mount: b => waysLab(b, K) }, { label: 'اكتشف الطريقة', mount: b => caseLab(b, K) }]); touch(body);
  });
})();
