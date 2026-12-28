/* منطق تجارب الفصل 7: نسبة السطح إلى الحجم (ص 172–176)، إشارات الدورة ونقاط الفحص (ص 183–184)، السرطان والموت المبرمج (ص 184–186) */
'use strict';
module.exports = (L, check) => {
  const near = (a, b) => Math.abs(a - b) < 1e-9, page = s => /\(ص 1[78]\d/.test(s);
  /* ---------- الحاسبة ---------- */
  check('book table 7-1: areas 6, 24, 96 and volumes 1, 8, 64', [1, 2, 4].map(L.area).join() === '6,24,96' && [1, 2, 4].map(L.volume).join() === '1,8,64');
  check('book ratios 6:1, 3:1, 3:2 in lowest terms', [1, 2, 4].map(L.ratio).join() === '6:1,3:1,3:2');
  check('review question 6: side 5 gives 150, 125 and 6:5', L.area(5) === 150 && L.volume(5) === 125 && L.ratio(5) === '6:5' && L.ASKED === 5);
  check('only sides the book gives are offered', L.SIDES.join() === '1,2,4,5');
  let bad = []; for (let s = 1; s <= 30; s++) { const [a, v] = L.ratio(s).split(':').map(Number); if (!near(a / v, 6 / s) || !near(L.share(s), L.area(s) / L.volume(s)) || (s > 1 && L.share(s) >= L.share(s - 1))) bad.push(s); }
  check('ratio always equals 6/side and only falls as the cell grows', !bad.length, bad.join());
  check('the hard-to-reach core appears only in the large cells and widens', L.coreSide(1) === 0 && L.coreSide(2) === 0 && L.coreSide(4) > 0 && L.coreSide(5) > L.coreSide(4));
  const quizOk = L.QUIZ.every((q, i) => q.options.every(o => { const r = L.mark(i, o.value); return o.value === q.answer ? r.ok && page(r.text) : !r.ok && r.text && r.text.length > 25 && !/^خطأ/.test(r.text); }) && q.options.filter(o => o.value === q.answer).length === 1);
  check('each question has one right answer with a page, and a hint for every wrong one', quizOk);
  check('quiz answers agree with the arithmetic', L.share(2) < L.share(1) && L.QUIZ[0].answer === 'down' && L.volume(4) / L.volume(2) > L.area(4) / L.area(2) && L.QUIZ[1].answer === 'vol' && L.QUIZ[2].answer === L.ratio(5));
  check('numbers in the explanations match the calculator', /24.*8.*3:1.*6:1/.test(L.QUIZ[0].done) && /64.*8.*96.*24.*3:2/.test(L.QUIZ[1].done) && /150.*125.*6:5/.test(L.QUIZ[2].done));
  /* ---------- السباق ---------- */
  check('the three blocks have the same total volume', L.BLOCKS.every(b => b.cells * L.volume(b.side) === 64));
  check('splitting the same volume gains surface', L.BLOCKS.map(b => b.cells * L.area(b.side)).every((v, i, A) => !i || v > A[i - 1]));
  check('one front for all blocks: it starts at 0, only advances, and slows down', L.front(0) === 0 && L.front(1) === 2 && L.front(0.2) - L.front(0.1) > L.front(0.9) - L.front(0.8));
  bad = []; for (let i = 0; i <= 100; i++) { const p = i / 100, f = L.BLOCKS.map(b => L.filled(b.side, p)); if (f.some(v => v < 0 || v > 1) || f[0] > f[1] || f[1] > f[2]) bad.push(p); }
  check('smaller cells are always at least as full', !bad.length, bad.join());
  check('arrival times match the fill and the smallest cell wins', L.BLOCKS.every(b => near(L.filled(b.side, L.arrive(b.side)), 1) && L.filled(b.side, L.arrive(b.side) * 0.98) < 1) && L.winner() === 1);
  check('race results cite the right page for each cargo', L.CARGO.every(c => [true, false].every(ok => L.raceText(c.value, ok).includes(c.value === 'food' ? '(ص 173)' : '(ص 174)'))));
  /* ---------- الإشارات ---------- */
  check('phases run G1 S G2 M C and fill the ring once', L.PHASES.map(p => p.id).join() === 'G1,S,G2,M,C' && near(L.PHASES.reduce((s, p) => s + p.part, 0), 1));
  check('interphase is most of the ring and cytokinesis the shortest (p. 174, 176)', L.PHASES.slice(0, 3).reduce((s, p) => s + p.part, 0) > 0.6 && L.PHASES.every(p => p.id === 'C' || p.part > L.PHASES[4].part));
  let mono = L.around(0) === 0 && near(L.around(5), 1); for (let i = 1; i <= 500; i++) if (L.around(i / 100) <= L.around((i - 1) / 100)) mono = false;
  check('the cell only moves forward round the ring', mono);
  check('signals follow figure 7-10', L.STEPS.map(s => s.need).join('>') === 'pair>dna>protein>nuclear>end');
  bad = []; L.STEPS.forEach((s, i) => (i ? L.SIGNALS : L.KEYS).forEach(o => { const r = L.signal(i, o.value); if (r.ok !== (o.value === s.need) || !r.text || r.text.length < 25 || (r.ok && (!page(r.text) || r.end !== (i === 4)))) bad.push(i + o.value); if (!r.ok && r.text.includes((i ? L.SIGNALS : L.KEYS).find(q => q.value === s.need).label)) bad.push('gives away ' + i + o.value); }));
  check('one right signal per stage, 14 hints that never name the answer', !bad.length && L.STEPS.reduce((n, s) => n + Object.keys(s.hint).length, 0) === 14, bad.join());
  check('neither cyclin nor CDK alone starts the cycle', !L.signal(0, 'cyc').ok && !L.signal(0, 'cdk').ok && L.signal(0, 'pair').ok);
  /* ---------- نقاط الفحص ---------- */
  check('stop a faulty cell and let a sound one pass, nothing else', L.CHECKS.every((c, i) => L.judge(i, 'stop').ok === c.bad && L.judge(i, 'pass').ok === !c.bad));
  check('every verdict explains itself and right ones cite a page', L.CHECKS.every((c, i) => { const a = L.judge(i, 'stop'), b = L.judge(i, 'pass'), r = a.ok ? a : b, w = a.ok ? b : a; return page(r.text) && w.text && w.text.length > 25; }));
  check('the four checkpoints of p. 184 are covered, in cycle order, with both kinds of cell', ['dna', 'copy', 'sister', 'spindle'].every(v => L.CHECKS.some(c => c.view === v)) && L.CHECKS.every((c, i) => !i || c.at >= L.CHECKS[i - 1].at) && L.CHECKS.filter(c => c.bad).length === 3);
  check('each checkpoint sits in its phase: end of G1, S, G2, M', L.CHECKS.every(c => { const [a, b] = { dna: [0.9, 1], copy: [1, 2], sister: [2, 3], spindle: [3, 4] }[c.view]; return c.at >= a && c.at < b; }));
  check('only DNA damage is repaired; a spindle failure just stops the cycle', L.CHECKS.every(c => !c.fix || (c.bad && c.view !== 'spindle')) && L.CHECKS.some(c => c.view === 'spindle' && c.bad && !c.fix));
  /* ---------- المصائر ---------- */
  const all = {}; [true, false].forEach(repair => [true, false].forEach(death => [true, false].forEach(many => { all[[+repair, +death, +many].join('')] = L.fate({ repair, death, many }); })));
  check('repair first, then programmed death; cancer needs both to fail and more than one change', JSON.stringify(all) === JSON.stringify({ '111': 'fixed', '110': 'fixed', '101': 'fixed', '100': 'fixed', '011': 'removed', '010': 'removed', '001': 'cancer', '000': 'changed' }), JSON.stringify(all));
  check('each fate cites the book', Object.values(L.FATES).every(f => page(f.text)));
  const n0 = L.tissue().cells.length, play = k => { const T = L.tissue(); let ok = true; for (let i = 0; i < L.RUNTIME * 30; i++) { L.stepTissue(T, 1 / 30, k); if (T.cells.some(c => !(c.x >= 0 && c.x <= L.TW && c.y >= 0 && c.y <= L.TH && c.s > 0 && c.s <= 1))) ok = false; } return { T, ok }; }, R = {}; ['fixed', 'removed', 'changed', 'cancer'].forEach(k => { R[k] = play(k); });
  check('the tissue starts full of normal cells with one damaged cell', n0 > 50 && L.count(L.tissue(), 'hit') === 1 && L.count(L.tissue(), 'normal') === n0 - 1);
  check('cells stay inside the tissue in every run', Object.values(R).every(r => r.ok));
  check('repaired: all cells normal, none lost', L.count(R.fixed.T, 'normal') === n0);
  check('removed: the damaged cell is gone and replaced', L.count(R.removed.T, 'normal') === n0 && !R.removed.T.cells.some(c => c.id === R.removed.T.seed));
  check('one change: a single abnormal cell that does not take over', L.count(R.changed.T, 'changed') === 1 && L.count(R.changed.T, 'normal') === n0 - 1);
  check('cancer: cells multiply and crowd out normal ones', L.count(R.cancer.T, 'cancer') >= 20 && L.count(R.cancer.T, 'cancer') <= L.CAP + 10 && L.count(R.cancer.T, 'normal') < n0 - 5 && L.count(R.cancer.T, 'normal') > 10, L.count(R.cancer.T, 'cancer') + '/' + L.count(R.cancer.T, 'normal') + ' of ' + n0);
  check('the simulation is repeatable', JSON.stringify(play('cancer').T) === JSON.stringify(R.cancer.T));
  /* ---------- الموت المبرمج ---------- */
  check('four comparisons, each with a page', L.RESULTS.length === 4 && L.PLACES.every(p => [true, false].every(on => page(L.resultOf(p.value, on).text))) && L.resultOf('hand', true).key === 'hand+');
  bad = []; for (let k = 0; k <= 10; k++) { let prev = 1; for (let i = 0; i <= 100; i++) { const v = L.shrink(i / 100, k / 10, true); if (v > prev + 1e-9 || v < 0) bad.push(k); prev = v; if (L.shrink(i / 100, k / 10, false) !== 1) bad.push('off' + k); } if (prev !== 0 || L.shrink(0, k / 10, true) !== 1) bad.push('end' + k); }
  check('cells only shrink, all are gone at the end, and none change when death is off', !bad.length, bad.join());
};
