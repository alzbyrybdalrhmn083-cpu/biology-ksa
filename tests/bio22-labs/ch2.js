/* منطق تجارب الفصل 2: جهد الفعل (ص 37–38)، التشابك (ص 41)، الجهاز الذاتي (ص 45–47)، العقاقير (ص 48–52) */
'use strict';
module.exports = (L, check) => {
  /* ---------- جهد الفعل ---------- */
  const rest = L.apStart(), run = (s, pump, sec) => { for (let i = 0; i < Math.round(sec / 0.02); i++) s = L.apStep(s, pump, 0.02); return s; };
  check('rest is stable while the pump works', (s => s.grad === 1 && s.rec === 1 && L.apPhase(s, true) === 'rest')(L.apSettle(rest, true)));
  check('all or none: every strength below threshold fails, every strength from it on fires', [1, 2, 3, 4].every(v => L.apFire(rest, v).kind === 'sub') && [5, 6, 7, 8, 9, 10].every(v => L.apFire(rest, v).kind === 'ap'));
  const peak = v => Math.max(...Array.from({ length: 201 }, (_, i) => L.trace(v, i / 200)));
  check('a stronger stimulus does not give a stronger action potential', [5, 6, 8, 10].every(v => Math.abs(peak(v) - peak(5)) < 1e-9) && peak(5) > 0.95);
  check('a weak stimulus never reaches the threshold line', [1, 2, 3, 4].every(v => peak(v) < L.THR_LINE) && peak(4) > peak(1));
  check('every curve starts and ends negative', [1, 4, 5, 10].every(v => L.trace(v, 0) === 0 && L.trace(v, 1) < 1e-9));
  const seq = (s, pump, sec) => { const o = []; for (let i = 0; i < sec / 0.02; i++) { const p = L.apPhase(s, pump); if (o[o.length - 1] !== p) o.push(p); s = L.apStep(s, pump, 0.02); } return o.join('>'); };
  check('order: sodium in, potassium out, wave passes, pump restores, rest', seq(L.apFire(rest, 7), true, 8) === 'sodium>potassium>pass>restoring>rest', seq(L.apFire(rest, 7), true, 8));
  let na = -1, k = -1, pos = -1; for (let t = 0; t < 2; t += 0.01) { if (na < 0 && L.naGate(t) > 0.5) na = t; if (k < 0 && L.kGate(t) > 0.5) k = t; if (pos < 0 && L.flip(t) > 0.5) pos = t; }
  check('sodium gates open first, the inside turns positive, then potassium gates open', na < pos && pos < k, [na, pos, k].join());
  check('gates are shut before the wave and after it', [-1, 0, 1.4, 3].every(t => L.naGate(t) === 0 && L.kGate(t) === 0 && L.flip(t) === 0));
  check('the wave travels right to left, one place after another', [0.9, 0.6, 0.3, 0].every((x, i, a) => !i || L.arrival(x) > L.arrival(a[i - 1])) && (s => L.apLocal(s, 0.9).inside === 'negative' && L.apLocal(s, 0.1).inside === 'negative' && L.apLocal(s, 0.5).inside === 'positive')(Object.assign({}, L.apFire(rest, 6), { wave: L.arrival(0.5) + 0.4 })));
  check('the whole wave has passed before it ends', L.flip(L.AP.END - L.arrival(0)) === 0);
  check('a weak stimulus changes nothing on the axon', [0.2, 0.6, 1].every(t => [0, 0.5, 1].every(x => L.apLocal(Object.assign(L.apFire(rest, 3), { wave: t }), x).flip === 0)));
  check('pump moves 3 sodium out for 2 potassium in, one positive charge net', JSON.stringify(L.pumped(1)) === '{"naOut":3,"kIn":2,"net":1}' && L.pumped(4).naOut === 12 && L.pumped(4).kIn === 8);
  const off = L.apSettle(rest, false);
  check('without the pump the ions even out and no action potential starts', off.grad === 0 && L.apPhase(off, false) === 'mixed' && L.apFire(off, 10).kind === 'flat');
  check('the pump brings the difference back', L.apFire(L.apSettle(off, true), 6).kind === 'ap');
  check('after an impulse, only a working pump restores the distribution', (a => run(a, false, 6).rec === a.rec && a.rec < 0.2 && run(a, true, 6).rec === 1)(run(L.apFire(rest, 6), true, 3.8)));
  check('a second stimulus is ignored while a wave is running', (s => L.apFire(s, 10) === s)(run(L.apFire(rest, 6), true, 1)));
  let s = rest, ok = true; for (let i = 0; i < 4000; i++) { if (i % 53 === 0) s = L.apFire(s, 1 + i % 10); s = L.apStep(s, Math.floor(i / 210) % 3 !== 1, 0.04); if (!(s.grad >= 0 && s.grad <= 1 && s.rec >= 0 && s.rec <= 1) || typeof L.apPhase(s, true) !== 'string') ok = false; }
  check('state stays in range under any switching', ok);
  let d = L.apMissions({}, rest, true); check('no mission is done at rest', !d.sub && !d.ap && !d.strong && !d.pump);
  d = L.apMissions(d, L.apFire(rest, 2), true); check('mission: below threshold', d.sub && !d.ap);
  d = L.apMissions(d, L.apFire(rest, 6), true); check('mission: action potential, the same strength is not stronger', d.ap === 6 && !d.strong && !L.apMissions(d, L.apFire(rest, 6), true).strong);
  check('mission: a stronger stimulus counts, in either order', L.apMissions(d, L.apFire(rest, 9), true).strong && L.apMissions(L.apMissions(L.apMissions({}, L.apFire(rest, 10), true), L.apFire(rest, 5), true), L.apFire(rest, 10), true).strong);
  check('mission: stopping the pump counts once the difference is gone', !L.apMissions(d, rest, false).pump && L.apMissions(d, off, false).pump);

  /* ---------- أحداث التشابك ---------- */
  const order = 'arrive,fuse,release,bind,open,clear'; check('six synapse events in the book order', L.EVENTS.map(e => e.id).join() === order);
  let st = 0; order.split(',').forEach(id => { st = L.nextEvent(st, id).stage; }); check('the right order completes', st === 6);
  check('only one next event is right at each step, and a wrong one gives a hint', L.EVENTS.every((_, i) => L.EVENTS.filter(e => L.nextEvent(i, e.id).ok).length === 1 && L.EVENTS.every(e => { const r = L.nextEvent(i, e.id); return r.ok ? r.stage === i + 1 : r.stage === i && r.say.length > 25; })));
  const sim = (m, sec, seed) => L.synRun(L.synStart(seed || 5), m, sec), staged = g => sim({ gate: g, auto: true, release: 2 }, 9);
  check('no release before the vesicles fuse', [0, 1, 2].every(g => staged(g).mol.length === 0) && staged(2).ves.filter(v => v.k === 1).length === 2);
  check('released transmitters cross without binding until allowed', (c => c.cleft > 5 && c.bound === 0)(L.synCount(staged(3))));
  check('binding alone opens nothing, then channels open and a new impulse starts', staged(4).rec.some(q => q.by) && staged(4).rec.every(q => q.open < 0.01) && staged(4).post === -1 && staged(5).rec.some(q => q.open > 0.9) && staged(5).post >= 0);
  check('at the last step transmitters leave the synapse', (() => { const S = staged(5); L.synRun(S, { gate: 6, auto: false, release: 2 }, 9); return L.synCount(S).cleft === 0 && S.rec.every(q => !q.by && q.open < 0.05); })());

  /* ---------- الطرائق الأربع على المحاكاة نفسها ---------- */
  const mean = id => { const a = { cleft: 0, bound: 0, drug: 0, plugged: 0 }; let n = 0; [3, 7, 11, 19].forEach(seed => { const S = sim(L.wayMode(id), 14, seed); for (let i = 0; i < 200; i++) { L.synStep(S, L.wayMode(id), 0.05); const c = L.synCount(S); Object.keys(a).forEach(k => { a[k] += c[k]; }); n++; } }); Object.keys(a).forEach(k => { a[k] /= n; }); return a; };
  const N = mean('normal'), R = mean('release'), B = mean('block'), T = mean('trap'), M = mean('mimic'), show = JSON.stringify({ N, R, B, T, M });
  check('normal synapse: dopamine binds and is taken back, no drug', N.bound > 0.4 && N.cleft < 14 && N.drug === 0 && N.plugged === 0, show);
  check('way 1 releases more dopamine', R.cleft > N.cleft * 1.5 && R.bound > N.bound, show);
  check('way 2 stops dopamine from binding', B.plugged >= 5 && B.bound < N.bound * 0.6 && B.drug === 0, show);
  check('way 3 keeps dopamine in the cleft', T.cleft > N.cleft * 2 && T.bound > N.bound, show);
  check('way 4 puts the drug in the place of dopamine', M.drug > 3 && M.bound < N.bound * 0.75, show);
  check('each way changes one thing only', ['release', 'block', 'trap', 'mimic'].every(id => Object.keys(L.WAYS.find(w => w.id === id).m).length === 1));
  check('going back to normal clears the drug', (() => { const S = sim(L.wayMode('mimic'), 10); L.synRun(S, L.wayMode('block'), 5); L.synRun(S, L.wayMode('normal'), 12); return S.mol.every(o => o.type === 'nt') && S.rec.every(q => q.plug === 0) && L.synCount(S).cleft < 25; })());
  let bad = 0; ['normal', 'release', 'block', 'trap', 'mimic'].forEach(id => { const S = L.synStart(2); for (let i = 0; i < 2500; i++) { L.synStep(S, L.wayMode(id), 0.05); if (S.mol.length > 90 || S.mol.some(o => !(o.x > -0.1 && o.x < 1.1 && o.y > -0.6 && o.y < 1.6)) || S.rec.some(q => q.by && q.by.st !== 'bound')) bad++; } });
  check('long runs stay bounded', bad === 0, bad);
  check('four mystery cases cover the four ways, one right answer each, hints without the answer', L.CASES.slice().sort().join() === 'block,mimic,release,trap' && L.CASES.every((id, i) => L.WAYS.filter(w => L.diagnose(i, w.id).ok).length === 1 && !L.diagnose(i, 'normal').say.includes(L.WAYS.find(w => w.id === id).short)));
  check('one book answer on why quitting is hard, each choice explained with its page', L.QUIT.filter(q => q.ok).length === 1 && L.QUIT.every(q => /\(ص 5[12]\)/.test(q.why)));

  /* ---------- الجهاز العصبي الذاتي ---------- */
  check('table 2-1: eight structures, opposite effects', L.ORGANS.length === 8 && L.ORGANS.every(o => o.sym !== o.para && o.s !== o.p));
  check('table 2-1 directions', L.ORGANS.map(o => o.id + (L.activity(o.id, 1) > L.activity(o.id, -1) ? '+' : '-')).join() === 'iris+,saliva-,mucus-,heart+,lung+,stomach-,small-,large-');
  check('the drawn direction agrees with the words', L.ORGANS.every(o => { const up = /يزداد|يزيد|تتسع|تنبسط/; return up.test(o.sym) === (L.activity(o.id, 1) === 1) && up.test(o.para) === (L.activity(o.id, -1) === 1); }));
  check('the response follows the stronger signal and is symmetric', L.side(L.net(9, 1)) === 'sym' && L.side(L.net(1, 9)) === 'para' && L.side(L.net(5, 5)) === 'even' && [[9, 2], [6, 1], [4, 4]].every(p => L.net(p[0], p[1]) === -L.net(p[1], p[0])));
  check('equal signals leave every organ in the middle', L.ORGANS.every(o => L.activity(o.id, L.net(6, 6)) === 0.5 && L.organWord(o, 0) === 'متوازن'));
  check('raising a signal never moves an organ the wrong way', L.ORGANS.every(o => { for (let p = 0; p <= 10; p++) for (let v = 1; v <= 10; v++) { const q = L.activity(o.id, L.net(v, p)) - L.activity(o.id, L.net(v - 1, p)); if (L.activity(o.id, 1) === 1 ? q < 0 : q > 0) return false; } return true; }));
  check('the three states', L.autoState(9, 1) === 'fight' && L.autoState(1, 8) === 'rest' && L.autoState(6, 6) === 'even' && L.autoState(0, 0) === null && L.autoState(6, 3) === null && L.autoState(2, 5) === null);
  check('sorting cards: each organ once, four per system', new Set(L.CARDS.map(c => c.organ)).size === 8 && L.CARDS.filter(c => c.side === 'sym').length === 4);
  check('each card has one right system, and a wrong pick explains', L.CARDS.every((c, i) => L.sortCard(i, c.side).ok && !L.sortCard(i, c.side === 'sym' ? 'para' : 'sym').ok && L.sortCard(i, c.side === 'sym' ? 'para' : 'sym').say.length > 40));
};
