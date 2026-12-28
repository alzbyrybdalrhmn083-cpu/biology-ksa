/* منطق تجارب الفصل 9: مخطط السلالة وتحليله (ص 235–238)، والسيادة غير التامة (239)، وABO (241)، وتفوق الجينات (243)، والارتباط بالجنس (245)، وتعدد الجينات (246) */
'use strict';
module.exports = (L, check) => {
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const P = (id, sex, aff, par, more) => L.person(id, sex, aff, par, more), trio = (a, b, k) => [P(1, 'm', a, null, { mate: 2 }), P(2, 'f', b, null, { mate: 1 }), P(3, 'm', k, [1, 2])];
  const g = (Q, mode, id) => L.geno(L.solve(Q, mode)[id]);

  /* ---------- الاستنتاج ---------- */
  check('healthy parents with an affected child: recessive only, both parents Aa (page 236)', !L.solve(trio(0, 0, 1), 'dom') && g(trio(0, 0, 1), 'rec', 1) === 'Aa' && g(trio(0, 0, 1), 'rec', 2) === 'Aa' && g(trio(0, 0, 1), 'rec', 3) === 'aa' && L.verdict(trio(0, 0, 1)).kind === 'rec' && L.verdict(trio(0, 0, 1)).child === 3);
  check('two parents with the trait and a child without it: dominant only, both Aa (page 238, question 4)', !L.solve(trio(1, 1, 0), 'rec') && g(trio(1, 1, 0), 'dom', 1) === 'Aa' && g(trio(1, 1, 0), 'dom', 3) === 'aa' && L.verdict(trio(1, 1, 0)).kind === 'dom');
  check('a trio with one affected parent settles nothing', [0, 1].every(k => L.solve(trio(1, 0, k), 'dom') && L.solve(trio(1, 0, k), 'rec') && L.verdict(trio(1, 0, k)).kind === ''));
  check('two albino parents cannot have a healthy child when the trait is recessive (page 238, question 3)', !L.solve(trio(1, 1, 0), 'rec') && !!L.solve(trio(1, 1, 1), 'rec'));
  check('an unproven second allele stays A_', g(trio(0, 0, 0), 'rec', 3) === 'A_' && g(trio(1, 1, 1), 'dom', 3) === 'A_');
  check('the carrier mark means Aa for a recessive trait and rules out dominance', (() => { const Q = L.mark(trio(0, 0, 0), 1, 'car'); return g(Q, 'rec', 1) === 'Aa' && !L.solve(Q, 'dom'); })());

  /* عائلات عشوائية: قاعدة الطفل المخالف تطابق البحث الكامل، والعائلات المولدة من نمط لا تنفيه */
  const r = rng(9); let bad = 0, wrong = 0, seen = { dom: 0, rec: 0 };
  for (let i = 0; i < 400; i++) {
    let Q = L.start(); const all = () => Q.map(p => p.id); for (let k = 0; k < 9; k++) { const id = all()[Math.floor(r() * Q.length)]; Q = (r() < 0.35 ? L.addMate(Q, id) : L.addChild(Q, id, r() < 0.5 ? 'm' : 'f')) || Q; }
    const mode = i % 2 ? 'dom' : 'rec', al = {}; const R = Q.map(p => Object.assign({}, p)), kin = R.slice().sort((a, b) => L.generation(R, a) - L.generation(R, b) || (a.par ? 1 : 0) - (b.par ? 1 : 0));
    kin.forEach(p => { al[p.id] = p.par ? p.par.map(q => al[q][Math.floor(r() * 2)]) : [r() < 0.5 ? 1 : 0, r() < 0.5 ? 1 : 0]; const n = al[p.id][0] + al[p.id][1]; p.aff = mode === 'dom' ? n > 0 : n === 0; });
    const S = L.solve(R, mode); if (!S || R.some(p => !S[p.id].includes(al[p.id][0] + al[p.id][1]))) wrong++;
    R.forEach(p => { if (r() < 0.3) p.aff = !p.aff; }); if (!!L.solve(R, 'dom') === !!L.proof(R, 'rec') || !!L.solve(R, 'rec') === !!L.proof(R, 'dom')) bad++; if (L.proof(R, 'rec')) seen.rec++; if (L.proof(R, 'dom')) seen.dom++;
  }
  check('400 random families: the true genotypes are always among the deduced ones', wrong === 0, wrong);
  check('400 random families: a mode is ruled out exactly when a child differs from both parents', bad === 0 && seen.dom > 30 && seen.rec > 30, bad + ' ' + JSON.stringify(seen));

  /* ---------- البناء والتخطيط ---------- */
  let F = L.start(); F = L.addChild(F, 1, 'm'); F = L.addChild(F, 2, 'f'); F = L.addMate(F, 3); F = L.addChild(F, 3, 'f');
  check('children are born right to left and numbered per generation (pages 235–236)', (() => { const l = L.layout(F).pos, n = L.names(F); return l[3].x < l[4].x && n[1] === 'I1' && n[2] === 'I2' && n[3] === 'II1' && n[5] === 'II2' && n[4] === 'II3' && n[6] === 'III1'; })());
  check('fathers are always squares and mothers circles, whoever is selected', L.addChild(F, 5, 'm').filter(p => p.par).every(p => p.par.map(q => L.by(F, q).sex).join() === 'm,f'));
  check('no new partner for the first couple, for married people or for the third generation', !L.addMate(F, 1) && !L.addMate(F, 3) && !L.addMate(F, 5) && !L.addMate(F, 6) && !!L.addMate(F, 4));
  check('removing a person removes the partner and children; the first couple stays', L.drop(F, 3).map(p => p.id).join() === '1,2,4' && !L.drop(F, 1) && !L.drop(F, 2) && L.drop(F, 5).find(p => p.id === 3).mate === null && L.drop(F, 5).length === 4);
  check('editing never changes the earlier family', (() => { const s = JSON.stringify(F); L.addChild(F, 1, 'm'); L.mark(F, 1, 'aff'); L.drop(F, 3); return JSON.stringify(F) === s; })());
  check('affected and carrier exclude each other', (() => { const a = L.mark(F, 1, 'car'), b = L.mark(a, 1, 'aff'), c = L.mark(b, 1, 'car'); return a[0].car && !a[0].aff && b[0].aff && !b[0].car && c[0].car && !c[0].aff; })());
  let clash = 0; for (let i = 0; i < 200; i++) { let Q = L.start(); for (let k = 0; k < 25; k++) { const id = Q[Math.floor(r() * Q.length)].id; Q = (r() < 0.4 ? L.addMate(Q, id) : L.addChild(Q, id, 'm')) || Q; } const l = L.layout(Q), xy = Q.map(p => l.pos[p.id]); if (l.total > L.MAXW || xy.some(p => p.x < 0.49 || p.x > l.total - 0.49)) clash++; xy.forEach((a, m) => xy.forEach((b, n) => { if (m < n && a.g === b.g && Math.abs(a.x - b.x) < 0.99) clash++; })); }
  check('200 crowded families: no two symbols overlap and none leaves the canvas', clash === 0, clash);

  /* مهمات البناء من أولها إلى آخرها */
  const play = (i, acts) => acts.reduce((o, a) => { o.P = a(o.P); o.s.push(L.buildStep(i, o.P)); return o; }, { P: L.start(), s: [L.buildStep(i, L.start())] });
  const son = Q => L.addChild(Q, 1, 'm'), aff = id => Q => L.mark(Q, id, 'aff'), car = id => Q => L.mark(Q, id, 'car');
  const b1 = play(0, [son, aff(3), car(1), car(2)]), b2 = play(1, [aff(1), aff(2), son]);
  check('build 1 (cystic fibrosis) and build 2 (tongue rolling) advance step by step', b1.s.join() === '0,0,1,1,2' && b2.s.join() === '0,0,1,2' && L.verdict(b1.P).kind === 'rec' && L.verdict(b2.P).kind === 'dom');
  const b3 = play(2, [aff(1), Q => L.addChild(Q, 1, 'm'), aff(3), Q => L.addChild(Q, 1, 'f'), aff(4), Q => L.addChild(Q, 1, 'm'), Q => L.addMate(Q, 3), Q => L.addChild(Q, 3, 'f'), Q => L.addMate(Q, 4), Q => L.addChild(Q, 4, 'f'), Q => L.addChild(Q, 4, 'f'), aff(9), aff(10)]);
  check('the family of Salim (page 237) can be built and its people are named', b3.s[0] === 0 && b3.s[b3.s.length - 1] === 4 && Object.values(L.salim(b3.P)).sort().join() === ['محمود', 'سميرة', 'زياد', 'سلوى', 'عادل', 'منى', 'باسم', 'رقية', 'روان', 'إسراء'].sort().join(), b3.s.join());
  check('Salim: both modes fit, and recessive would need Samira and Basem to be carriers, as the lab says', L.solve(b3.P, 'dom') && g(b3.P, 'rec', 2) === 'Aa' && L.salim(b3.P)[8] === 'باسم' && g(b3.P, 'rec', 8) === 'Aa');
  check('every unfinished step has a hint', L.BUILD.every((q, i) => q.steps.every(s => s.ask)) && [b1, b2, b3].every((q, i) => typeof L.BUILD[i].steps[0].hint(L.start()) === 'string') && /ترتيب/.test(L.BUILD[2].steps[1].hint(L.addChild(L.start(), 1, 'f'))));

  /* حالات التحليل */
  const [T, U, D] = L.CASES;
  check('Tay-Sachs case: II3 proves it, carriers deduced', L.names(T.people)[L.proof(T.people, 'rec').id] === 'II3' && L.TRUE_FOR(T, 1) === 'Aa' && L.TRUE_FOR(T, 2) === 'Aa' && L.TRUE_FOR(T, 3) === 'A_');
  check('polydactyly case follows figure 9-3: affected I2, II2, II5; healthy II3, II4, II6, II7, III2', D.people.filter(p => p.aff).map(p => L.names(D.people)[p.id]).sort().join() === 'I2,II2,II5' && L.TRUE_FOR(D, 2) === 'Aa' && L.TRUE_FOR(D, 4) === 'Aa' && L.TRUE_FOR(D, 11) === 'aa' && D.people.length === 11);
  check('one right mode and one proving child per case', [T, U].every(c => ['dom', 'rec'].filter(m => L.patternPick(c, m).ok).join() === c.mode && c.people.filter(p => L.proofPick(c, p.id).ok).length === 1));
  check('one right genotype per question; a wrong one gets a biological hint', L.CASES.every(c => c.people.every(p => { const a = L.PICKS.map(v => L.genoPick(c, p.id, v)); return a.filter(x => x.ok).length === 1 && a.every(x => x.text.length > 15 && !/undefined|null/.test(x.text)); })));
  check('the next child of two carriers: 1/4 only', L.CHANCES.filter(v => L.chancePick(v).ok).join() === '1/4');

  /* ---------- السيادة غير التامة ---------- */
  check('red × white gives only pink; pink selfed gives 1:2:1 (page 239)', L.pinkQ('RR', 'rr') === '0:4:0' && L.pinkQ('Rr', 'Rr') === '1:2:1' && L.pinkQ('Rr', 'rr') === '0:2:2' && L.fl.look('Rr') === 'وردي');
  const pairs = (A, B) => [].concat(...A.map(a => B.map(b => [a, b]))), G3 = ['RR', 'Rr', 'rr'], sol = (goal, A, B) => pairs(A, B).filter(p => goal.test(p[0], p[1])).map(p => p.join('×')).sort().join();
  check('flower missions have exactly the intended parents', sol(L.FLOWER[0], G3, G3) === 'RR×rr,rr×RR' && sol(L.FLOWER[1], G3, G3) === 'Rr×Rr' && sol(L.FLOWER[2], G3, G3) === 'Rr×rr,rr×Rr');

  /* ---------- ABO ---------- */
  check('ABO genotypes and phenotypes of figure 9-6', L.ABO.map(L.blood).join() === 'A,A,B,B,AB,O');
  check('IAi × IBi can give all four types; O × O only O; AB × O never AB or O', L.types('IAi', 'IBi').join() === 'A,B,AB,O' && L.types('ii', 'ii').join() === 'O' && L.types('IAIB', 'ii').join() === 'A,B');
  check('children are always one of the six written genotypes, whichever parent gives what', pairs(L.ABO, L.ABO).every(p => L.kidsABO(p[0], p[1]).every(k => L.ABO.includes(k)) && L.kidsABO(p[0], p[1]).sort().join() === L.kidsABO(p[1], p[0]).sort().join()));
  check('blood missions: page 248 has one answer', sol(L.BLOOD[0], L.ABO, L.ABO) === 'IAi×IBi' && sol(L.BLOOD[1], L.ABO, L.ABO) === 'IAIA×IBIB,IBIB×IAIA' && sol(L.BLOOD[2], L.ABO, L.ABO) === 'IAIB×ii,ii×IAIB');

  /* ---------- عمى اللونين ---------- */
  check('figure 9-12: carrier mother × normal father, only a son can be affected', L.kidsV('XBY', 'XBXb').sort().join() === 'XBXB,XBXb,XBY,XbY' && L.kidsV('XBY', 'XBXb').filter(L.blind).join() === 'XbY');
  check('sons and daughters are always 1:1', pairs(L.VF, L.VM).every(p => L.kidsV(p[0], p[1]).filter(L.male).length === 2));
  check('affected father × homozygous normal mother: all sons normal, all daughters carriers (page 248, question 6)', L.kidsV('XbY', 'XBXB').every(k => L.male(k) ? !L.blind(k) : L.carrier(k)));
  check('vision missions have the intended parents', sol(L.VISION[0], L.VF, L.VM) === 'XBY×XBXb' && sol(L.VISION[1], L.VF, L.VM) === 'XbY×XBXb,XbY×XbXb' && sol(L.VISION[2], L.VF, L.VM) === 'XbY×XBXB');
  const all = [[L.FLOWER, G3, G3], [L.BLOOD, L.ABO, L.ABO], [L.VISION, L.VF, L.VM]]; check('every wrong pair of parents gets a hint with no gap in it', all.every(q => q[0].filter(z => z.test).every(z => pairs(q[1], q[2]).every(p => { const a = L.crossTry(z, p[0], p[1]); return a.text.length > 12 && !/undefined/.test(a.text); }))));
  check('closing questions have one right option, all explained', [L.VISION[3], L.DOG[3]].every(q => q.opts.filter(o => o.ok).length === 1 && q.opts.every(o => o.text.length > 15)));

  /* ---------- تفوق الجينات ---------- */
  const nine = pairs(['EE', 'Ee', 'ee'], ['BB', 'Bb', 'bb']).map(p => p.join(''));
  check('dog coats match figure 9-8 for all nine genotypes', nine.every(q => L.COATS[L.coat(q)].includes(q)) && [].concat(...Object.values(L.COATS)).length === 9 && L.COATS['أصفر'].join() === 'eeBB,eeBb,eebb');
  check('allele order on the buttons does not matter', L.dogOf(['e', 'E', 'b', 'B']) === 'EeBb' && L.coat(L.dogOf(['e', 'e', 'B', 'B'])) === 'أصفر' && L.coat(L.dogOf(['e', 'E', 'b', 'b'])) === 'بني');
  check('the three-yellows mission needs all three', !L.DOG[2].test(['eeBB', 'eeBb']) && L.DOG[2].test(['eebb', 'eeBB', 'EEBB', 'eeBb']));

  /* ---------- تعدد الجينات ---------- */
  check('27 genotypes fall 1,3,6,7,6,3,1 over 0–6 dominant alleles, as in figure 9-13', L.ways(3).join() === '1,3,6,7,6,3,1' && L.ways(1).join() === '1,1,1' && L.ways(2).join() === '1,2,3,2,1');
  check('spelling and dose of a genotype', L.spell([0, 1, 1, 1, 0, 0]) === 'AaBBcc' && L.dose([0, 1, 1, 1, 0, 0]) === 3);
  const bell = L.brood(3, 6000, rng(4)); check('6000 children form a bell: middle highest, falling to both ends, none lost', bell.reduce((a, b) => a + b) === 6000 && bell[3] === Math.max(...bell) && bell[0] < bell[1] && bell[1] < bell[2] && bell[2] < bell[3] && bell[3] > bell[4] && bell[4] > bell[5] && bell[5] > bell[6]);
  check('more gene pairs give more phenotype steps', [1, 2, 3].map(k => L.brood(k, 10, rng(k)).length).join() === '3,5,7');
  check('only the middle is the most common degree', L.bellPick('mid', 7).ok && !L.bellPick(0, 7).ok && !L.bellPick(6, 7).ok);
};
