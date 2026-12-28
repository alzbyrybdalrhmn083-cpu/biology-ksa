/* منطق تجارب الفصل 10: ارتباط القواعد والاتجاه (ص 270–275)، شوكة التضاعف (ص 274–276)، الأجيال (ص 274)،
 * الشفرة الوراثية كاملة 64 كودونا (ص 279)، النسخ والترجمة (ص 278–282)، والطفرات (ص 285) */
'use strict';
module.exports = (L, check) => {
  const B4 = ['A', 'T', 'G', 'C'], rev = s => s.split('').reverse().join('');
  /* ---------- الأزواج ---------- */
  check('base pairs: A-T, C-G, both ways', L.over('ATGC', L.DNA) === 'TACG' && B4.every(b => L.DNA[L.DNA[b]] === b));
  check('hydrogen bonds: 2 in A-T, 3 in C-G', B4.map(L.bonds).join('') === '2233');
  const picks = [].concat(...B4.map(t => B4.map(b => [t, b, L.pairPick(t, b)])));
  check('one right base per template base; 12 wrong picks each get a biology hint', picks.filter(p => p[2].ok).length === 4 && picks.every(p => p[2].ok === (p[1] === L.DNA[p[0]])) && picks.filter(p => !p[2].ok).every(p => /\(ص 27[05]\)/.test(p[2].text) && !p[2].text.includes(L.DNA[p[0]] + '.')));
  check('hints match the ring count', picks.filter(p => /كلتاهما بحلقتين/.test(p[2].text)).every(p => 'AG'.includes(p[0]) && 'AG'.includes(p[1])) && picks.filter(p => /كلتاهما بحلقة/.test(p[2].text)).every(p => 'TC'.includes(p[0]) && 'TC'.includes(p[1])));
  check('the two templates are complementary', L.over(L.TOP, L.DNA) === L.LOW);
  const top = L.ADD.filter(q => !q.side), low = L.ADD.filter(q => q.side), n = L.TOP.length;
  check('new strands grow at the 3 end: left to right on the 3-5 template, right to left on the other', top.map(q => q.i).join() === [...Array(n).keys()].join() && low.map(q => q.i).join() === [...Array(n).keys()].reverse().join() && L.ADD.every(q => q.t === (q.side ? L.LOW : L.TOP)[q.i]));
  check('both products carry the parent sequence', rev(low.map(q => L.DNA[q.t]).join('')) === L.TOP && top.map(q => L.DNA[q.t]).join('') === L.LOW);
  check('the student places 4 then 3 bases, the enzyme does the rest', L.ADD.map((_, i) => L.isHand(i) ? 1 : 0).join('') === '11110001110000');
  check('each product is one old and one new strand', L.MADE.filter(o => L.madePick(o.value).ok).map(o => o.value).join() === 'semi');

  /* ---------- الشوكة ---------- */
  const P = Array.from({ length: L.P_MAX * 4 + 1 }, (_, i) => i / 4), run = off => P.map(p => L.forkState(p, off)), all = run(null), bad = [];
  all.forEach((s, i) => { if (!i) return; const q = all[i - 1]; if (s.fork < q.fork || s.lead < q.lead || s.lead > s.fork || s.frags.length < q.frags.length) bad.push(i); s.frags.forEach((f, k) => { const g = q.frags[k]; if (f.right > s.fork || f.left < f.right - L.FRAG || f.left < 0 || (g && (g.right !== f.right || f.left > g.left || (g.joined && !f.joined) || (!g.primer && f.primer)))) bad.push(i + 'f' + k); if (f.joined && f.primer) bad.push('j' + i); }); });
  check('fork: leading strand and fragments only grow, never pass the fork', !bad.length, bad.slice(0, 5).join());
  check('leading strand grows toward the fork, each fragment away from it', all[40].lead < all[60].lead && L.forkState(12, null).frags[0].left > L.forkState(14, null).frags[0].left && L.forkState(12, null).frags[0].right === L.forkState(14, null).frags[0].right);
  const end = L.forkState(L.P_MAX, null); check('later fragments start nearer the fork and meet the one before', end.frags.length === 3 && end.frags.every((f, k) => f.right === (k + 1) * L.FRAG && f.done && f.left === k * L.FRAG));
  check('a primer is replaced before ligase joins, and only the newest one remains', end.frags.map(f => +f.primer).join('') === '001' && end.frags.map(f => +f.joined).join('') === '110');
  check('no helicase: nothing starts', run('helicase').every(s => !s.fork && !s.lead && !s.frags.length && !s.leadPrimer));
  check('no primase: open strands only', run('primase').every(s => !s.lead && !s.frags.length && !s.leadPrimer) && L.forkState(20, 'primase').fork === 20);
  check('no DNA polymerase: primers but no DNA', run('pol').every(s => !s.lead && s.frags.every(f => !f.len && f.primer)) && L.forkState(25, 'pol').frags.length === 3);
  check('no ligase: complete fragments that never join, leading strand intact', run('ligase').every((s, i) => s.lead === all[i].lead && s.frags.every(f => !f.joined)) && !L.forkState(L.P_MAX, 'ligase').frags[0].primer);
  const ids = L.ENZ.map(e => e.id); check('enzymes in the book order, one right pick per step, every wrong pick explains the role', L.STEPS.map(s => s.need).join() === 'helicase,primase,pol,ligase' && L.STEPS.every((s, i) => ids.filter(id => L.enzymePick(i, id).ok).join() === s.need && ids.every(id => L.enzymePick(i, id).text.length > 30)));
  check('lagging strand is the lower one, for the direction reason', L.SIDE.filter(o => L.sidePick(o.value).ok).map(o => o.value).join() === 'low' && L.WHY.filter(o => L.whyPick(o.value).ok).map(o => o.value).join() === 'end');
  check('every missing enzyme has its effect with a page', ['none'].concat(ids).every(k => /\(ص 27[456]\)/.test(L.OFF_TEXT[k])));

  /* ---------- الأجيال ---------- */
  const G = [0, 1, 2, 3, 4, 5].map(L.generation);
  check('molecules double: 1, 2, 4, 8, 16, 32', G.map(m => m.length).join() === '1,2,4,8,16,32');
  check('exactly two original strands survive, in two molecules from the first round on', G.every((m, g) => [].concat(...m).filter(x => !x).length === 2 && L.withOld(m) === (g ? 2 : 1)));
  check('semiconservative: every molecule has exactly one strand of the last round', G.slice(1).every((m, g) => m.every(d => d.filter(x => x === g + 1).length === 1)));
  check('round answers follow the model, one right option each', L.ROUNDS.every((r, i) => { const m = G[i + 1], v = i === 2 ? m.length - L.withOld(m) : L.withOld(m); return r.answer === v && r.opts.filter(o => L.roundPick(i, o).ok).join() === String(v); }));

  /* ---------- الشفرة ---------- */
  const STD = 'FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG', ONE = { Phe: 'F', Leu: 'L', Ile: 'I', Met: 'M', Val: 'V', Ser: 'S', Pro: 'P', Thr: 'T', Ala: 'A', Tyr: 'Y', His: 'H', Gln: 'Q', Asn: 'N', Lys: 'K', Asp: 'D', Glu: 'E', Cys: 'C', Trp: 'W', Arg: 'R', Gly: 'G', Stop: '*' }, U = ['U', 'C', 'A', 'G'];
  const codons = []; U.forEach(a => U.forEach(b => U.forEach(c => codons.push(a + b + c)))); const wrong = codons.filter((c, i) => ONE[L.CODE[c]] !== STD[i]);
  check('all 64 codons match the standard genetic code', codons.length === 64 && Object.keys(L.CODE).length === 64 && !wrong.length, wrong.join());
  check('20 amino acids, 3 stops, one start codon, each with a distinct Arabic name', Object.keys(L.AA).length === 21 && codons.filter(c => L.CODE[c] === 'Stop').join() === 'UAA,UAG,UGA' && codons.filter(c => L.CODE[c] === 'Met').join() === 'AUG' && new Set(Object.values(L.AA).map(a => a[0])).size === 21);
  /* ---------- النسخ والترجمة ---------- */
  check('transcription of the book example (p. 298): 3-TACAAACTAGAA-5 gives 5-AUGUUUGAUCUU-3', L.transcribe('TACAAACTAGAA') === 'AUGUUUGAUCUU');
  check('book sequence p. 279: start, His, Ser, Trp, stop', (r => r.aas.join() === 'Met,His,Ser,Trp' && r.stopped)(L.translate('AUGCAUUCUUGGUAA')));
  check('the lab gene: five amino acids then a stop', L.MRNA === 'AUGUUUAAGUGGCACUAA' && (r => r.aas.join() === 'Met,Phe,Lys,Trp,His' && r.stopped && r.end === 18)(L.translate(L.MRNA)));
  check('translation waits for AUG, reads in threes, ignores leftovers and stops at the first stop', L.translate('GGAUGUUUA').aas.join() === 'Met,Phe' && !L.translate('GGAUGUUUA').stopped && L.translate('GGGCCC').start === -1 && !L.translate('GGGCCC').aas.length && L.translate('AUGUGAUUU').aas.join() === 'Met' && L.translate('').start === -1);
  check('RNA pairing: U replaces T, one right answer, T is explained', B4.every(t => ['A', 'U', 'G', 'C', 'T'].filter(b => L.rnaPick(t, b).ok).join() === L.RNA[t]) && L.RNA.A === 'U' && B4.every(t => /ثايمين/.test(L.rnaPick(t, 'T').text)));
  check('anticodon pairs with the codon base by base', L.over('AUG', L.ANTI) === 'UAC' && L.over('UUU', L.ANTI) === 'AAA');
  let miss = []; codons.forEach(c => codons.forEach(x => { const r = L.codonPick(c, x); if (r.ok !== (c === x) || !!r.stop !== (c === x && L.CODE[c] === 'Stop') || (c !== x && !!r.near !== (L.CODE[c] === L.CODE[x])) || (!r.ok && !r.near && (x.slice(0, r.at) !== c.slice(0, r.at) || x[r.at] === c[r.at]))) miss.push(c + x); }));
  check('dictionary: 64 x 64 picks, the hint names the first wrong base, synonyms are recognised', !miss.length, miss.slice(0, 5).join());

  /* ---------- الطفرات ---------- */
  const at = (op, pos, base) => { const m = { op, pos, base }; return Object.assign(L.effect(L.GENE, m), { m }); }, every = [];
  for (let p = L.POS_MIN; p <= L.POS_MAX; p++) { every.push(at('del', p)); B4.forEach(b => { every.push(at('sub', p, b)); every.push(at('ins', p, b)); }); }
  check('length: same after substitution, +1 after insertion, -1 after deletion', every.every(e => e.gene.length - 18 === { sub: 0, ins: 1, del: -1 }[e.m.op]));
  const sub = every.filter(e => e.m.op === 'sub'), by = k => sub.filter(e => e.kind === k);
  check('48 substitutions: 12 no change, 3 silent, 30 missense, 3 nonsense', ['none', 'silent', 'missense', 'nonsense'].map(k => by(k).length).join() === '12,3,30,3');
  check('silent: another codon, the same protein, always the third base', by('silent').every(e => e.before.codons[e.codon] !== e.after.codons[e.codon] && e.after.aas.join() === e.before.aas.join() && e.m.pos % 3 === 2 && !e.changed));
  check('missense: exactly one amino acid differs, same length', by('missense').every(e => e.changed === 1 && e.after.aas.length === 5 && e.after.stopped));
  check('nonsense: an early stop at the mutated codon, shorter protein', by('nonsense').every(e => e.after.stopped && e.after.aas.length === e.codon && L.CODE[e.after.codons[e.codon]] === 'Stop') && by('nonsense').map(e => e.after.codons[e.codon]).sort().join() === 'UAG,UAG,UGA');
  const fr = every.filter(e => e.m.op !== 'sub'); check('insertion and deletion are always frameshifts; codons before the change are untouched', fr.every(e => e.kind === e.m.op && e.after.codons.slice(0, e.codon).join() === e.before.codons.slice(0, e.codon).join()) && fr.every(e => !(e.after.stopped && e.after.aas.length === 5)));
  check('deletion example: base 7 removed gives Met Phe Ser Gly Thr with no stop', (e => e.after.aas.join() === 'Met,Phe,Ser,Gly,Thr' && !e.after.stopped)(at('del', 6)));
  check('insertion example: early stop after two amino acids', (e => e.after.aas.join() === 'Met,Ser' && e.after.stopped)(at('ins', 4, 'G')));
  check('the start codon always survives', every.every(e => e.after.start === 0 && e.after.aas[0] === 'Met'));
  check('no base chosen means no mutation', L.effect(L.GENE, null).kind === 'none' && L.effect(L.GENE, { op: 'sub', pos: 5, base: null }).kind === 'none');
  check('every explanation has its page and shows the codon change', every.every(e => { const x = L.explain(e.m, e); return e.kind === 'none' ? x.length > 10 : /\(ص (279|285)\)/.test(x) && (e.m.op !== 'sub' || (x.includes(e.before.codons[e.codon]) && x.includes(e.after.codons[e.codon]))); }));
  check('five missions, each reachable and labelled', L.QUESTS.length === 5 && L.QUESTS.every(q => every.some(e => e.kind === q.kind) && L.KIND[q.kind] && q.ask && q.hint) && L.nextQuest([1, 0, 1]) === 1 && L.nextQuest([1, 1]) === -1);
};
