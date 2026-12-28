/* منطق تجارب الفصل 3: فصائل الدم (ص 70)، الحركات التنفسية (ص 74)، الوحدة الكلوية (ص 78–79) */
'use strict';
module.exports = (L, check) => {
  /* ---------- الجدول 3-1 كما في الكتاب ---------- */
  const GIVES = { A: ['A', 'AB'], B: ['B', 'AB'], AB: ['AB'], O: ['A', 'B', 'AB', 'O'] }, TAKES = { A: ['A', 'O'], B: ['B', 'O'], AB: ['A', 'B', 'AB', 'O'], O: ['O'] };
  let n = 0; L.ABO.forEach(d => L.ABO.forEach(r => { n++; const v = L.compatible(d, r); check('ABO ' + d + ' → ' + r + ' matches both rows of table 3-1', v === GIVES[d].includes(r) && v === TAKES[r].includes(d)); }));
  check('16 ABO pairs tested', n === 16);
  check('antigens and antibodies per group', L.ABO.map(t => L.antigens(t).join('') + '/' + L.antibodies(t).join('')).join() === 'A/B,B/A,AB/,/AB');
  const ALL = [].concat(...L.ABO.map(t => [t + '+', t + '-'])); let bad = 0;
  ALL.forEach(d => ALL.forEach(r => { const g = x => x.slice(0, -1), want = GIVES[g(d)].includes(g(r)) && !(d.endsWith('+') && r.endsWith('-')); if (L.compatible(d, r) !== want) bad++; }));
  check('64 ABO×Rh pairs: Rh+ never goes to Rh-, all else follows ABO', bad === 0, bad);
  check('O- gives to all eight, AB+ takes from all eight', ALL.every(t => L.compatible('O-', t) && L.compatible(t, 'AB+')));
  check('the clash names its cause', L.clash('A', 'B').join() === 'A' && L.clash('AB', 'O').join() === 'A,B' && L.clash('A+', 'A-').join() === 'Rh' && L.clash('B+', 'O-').join() === 'B,Rh');
  /* بنك الدم */
  check('the bank has no AB blood and every patient can be served', !L.STOCK.some(b => /AB/.test(b)) && L.canServe(L.STOCK, L.PATIENTS));
  check('one bag is spare, two patients need each other’s attention', L.STOCK.length === L.PATIENTS.length + 1 && !L.canServe(['A+', 'B+'], ['O+']) && !L.canServe([], ['O-']) && L.canServe([], []));
  check('a wrong bag clumps, a bag another patient needs is refused with that patient', L.pickBag(L.STOCK, ['O+', 'O-'], 'A-').kind === 'clump' && (x => x.kind === 'scarce' && x.who === 'O-')(L.pickBag(L.STOCK, L.PATIENTS, 'O-')));
  (function play(stock, people, ok) { if (!people.length) return check('every accepted sequence of bags reaches the last patient', ok); let any = false; stock.forEach(b => { const r = L.pickBag(stock, people, b); if (r.kind === 'ok') { any = true; if (!L.canServe(r.left, people.slice(1)) || r.left.length !== stock.length - 1) ok = false; } }); const b = stock.find(x => L.pickBag(stock, people, x).kind === 'ok'); play(L.pickBag(stock, people, b).left, people.slice(1), ok && any); })(L.STOCK, L.PATIENTS, true);
  /* المشهد: التكتل يحدث في الأزواج غير المتوافقة وحدها */
  [320, 460].forEach(w => {
    let off = []; ALL.concat(L.ABO).forEach((d, i) => (i < 8 ? ALL : L.ABO).forEach(r => {
      const s = L.runScene(L.scene(d, r, w, 158)), mine = s.cells.filter(c => !c.own), held = mine.filter(c => c.bind > 0.9).length, ok = L.compatible(d, r);
      if (ok ? held || s.clump > 0.01 || s.abs.some(a => a.bind) : held < 9 || s.clump < 0.9 || !s.abs.some(a => a.bind > 0.9 && s.by.includes(a.kind)) || s.abs.some(a => a.bind && !s.by.includes(a.kind))) off.push(d + '>' + r);
      if (!s.cells.every(c => isFinite(c.x + c.y) && c.x > -30 && c.x < w + 30 && c.y >= 0 && c.y <= 158) || s.cells.some(c => c.own && c.bind)) off.push('bounds ' + d + '>' + r);
    }));
    check('scene ' + w + ': donor cells clump only when incompatible, own cells never', !off.length, off.slice(0, 6).join(' '));
  });
  check('Rh antibodies form only when Rh+ meets Rh-', L.scene('A+', 'A-', 320, 158).abs.some(a => a.kind === 'Rh') && !L.scene('A-', 'A-', 320, 158).abs.some(a => a.kind === 'Rh') && !L.scene('A-', 'A+', 320, 158).abs.some(a => a.kind === 'Rh'));

  /* ---------- الشهيق والزفير ---------- */
  const run = (s, p) => { const seq = []; for (let i = 0; i < 300; i++) { s = L.breathe(s, p, 1 / 60); const q = L.airPhase(s); if (seq[seq.length - 1] !== q) seq.push(q); } return { s, seq: seq.join('>') }; };
  const inn = run(L.chest(), 1), out = run(inn.s, 0);
  check('contraction: air enters until the chest is full', inn.seq === 'in>full' && inn.s.v === 1, inn.seq);
  check('relaxation: air leaves until rest', out.seq === 'out>rest' && out.s.v === 0, out.seq);
  check('a still diaphragm moves no air', run(L.chest(), 0).seq === 'rest' && run({ v: 0.5, flow: 0 }, 0.5).seq === 'hold');
  let s = L.chest(), ok = true; for (let i = 0; i < 3000; i++) { const p = [1, 0.3, 0.8, -2, 5, 0][Math.floor(i / 41) % 6], a = L.breathe(s, p, 0.05); if (!(a.v >= 0 && a.v <= 1) || (a.flow > 0.001) !== (a.v > s.v + 0.00005) || (a.v > s.v && p <= s.v)) ok = false; s = a; }
  check('air direction always follows the change of chest volume', ok);
  check('steps: only the next cause is accepted, others get a hint', ['in', 'out'].every(k => L.STEPS[k].items.every((_, g, A) => A.every((__, i) => { const r = L.orderPick(k, g, i); return i === g ? r.ok && r.done === (g === A.length - 1) : i < g || (!r.ok && r.hint.length > 10); }))));
  check('exhalation: muscle, diaphragm rises, volume falls, air leaves', /تنبسط/.test(L.STEPS.out.items[0]) && /يرتفع/.test(L.STEPS.out.items[1]) && /يقل/.test(L.STEPS.out.items[2]) && /يندفع/.test(L.STEPS.out.items[3]));
  check('breathing rate rises with CO2', Array.from({ length: 20 }, (_, i) => L.rate(i / 20)).every((v, i, A) => v > 0 && (!i || v > A[i - 1])));
  check('each activity settles at its own CO2 level, faster with more work', ['rest', 'walk', 'fast'].every(k => Math.abs(L.co2Settle(k) - L.LEVEL[k]) < 0.02) && L.co2Settle('rest') < L.co2Settle('walk') && L.co2Settle('walk') < L.co2Settle('fast'));
  check('more CO2 is made at work, and rest brings it down again', L.co2Step(0.2, 'fast', 1) > 0.2 && L.co2Step(0.8, 'rest', 1) < 0.8 && L.co2Step(0, 'rest', 0.1) > 0 && L.co2Step(1, 'fast', 1) <= 1);

  /* ---------- الوحدة الكلوية ---------- */
  const F = Object.fromEntries(L.STUFF.map(x => [x.id, x.fate]));
  check('fates follow the book', JSON.stringify(F) === JSON.stringify({ water: 'back', protein: 'stay', glucose: 'back', urea: 'out', rbc: 'stay', salt: 'back' }));
  const J = (id, k, r) => L.journey(id, k, r).join('>'), all = [0, 1, 2, 3, 4, 5, 6, 7];
  check('proteins and red cells never enter the capsule', ['protein', 'rbc'].every(i => all.every(k => [true, false].every(r => J(i, k, r) === 'artery>glomerulus>capillary>vein'))));
  check('filtered: everything dissolved passes capsule then tubule', ['water', 'glucose', 'urea', 'salt'].every(i => all.every(k => J(i, k).startsWith('artery>glomerulus>capsule>tubule>'))));
  check('glucose returns, urea leaves', all.every(k => J('glucose', k).endsWith('capillary>vein') && J('urea', k).endsWith('duct>ureter')));
  check('most water returns and the excess leaves', all.filter(k => J('water', k).endsWith('vein')).length === 6 && all.filter(k => J('water', k).endsWith('ureter')).length === 2);
  check('without reabsorption everything filtered leaves', ['water', 'glucose', 'urea', 'salt'].every(i => all.every(k => J(i, k, false).endsWith('duct>ureter'))));
  check('each wrong fate has a hint, each answer a page', L.STUFF.every(x => /\(ص 7[89]/.test(x.why) && L.FATES.every(f => f.id === x.fate ? !x.hint[f.id] : x.hint[f.id].length > 15)));
  /* الرقم الهيدروجيني */
  check('book range 6.5–7.5', L.RANGE.join() === '6.5,7.5' && L.pHZone(0.75) === 'ok' && L.pHZone(0.25) === 'ok' && L.pHZone(0.76) === 'low' && L.pHZone(0.24) === 'high');
  check('more H+ means a lower pH', Array.from({ length: 11 }, (_, i) => L.pH(i / 10)).every((v, i, A) => !i || v < A[i - 1]));
  check('secretion raises pH, none lets it fall, a little holds it', L.pH(L.acidStep(0.9, 'high', 1)) > L.pH(0.9) && L.pH(L.acidStep(0.5, 'off', 1)) < L.pH(0.5) && Math.abs(L.acidStep(0.5, 'low', 50) - 0.5) < 1e-9);
  check('too much secretion leaves the range on the other side', (() => { let a = 0.9; const z = []; for (let i = 0; i < 400; i++) { a = L.acidStep(a, 'high', 0.05); const q = L.pHZone(a); if (z[z.length - 1] !== q) z.push(q); } return z.join() === 'low,ok,high'; })());
  check('holding counts only inside the range', L.hold(3, 0.5, 1, 10) === 4 && L.hold(9.8, 0.5, 1, 10) === 10 && L.hold(6, 0.9, 1, 10) === 0);
};
