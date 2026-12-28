/* =====================================================================
 * biology-ksa — js/models/bio22/ch6.js
 * مجسم الفصل 6 من «الأحياء 2-2» (جهاز المناعة)
 *   b22_6_1  الجسم المضاد بسلاسله الثقيلة والخفيفة وموقعي الارتباط (الشكل 6-5، ص 159)،
 *            ثم ارتباطه بمخلوق دقيق (ص 159)، ثم خريطة الجهاز الليمفي على جسم تخطيطي شفاف (الشكل 6-3، ص 156)
 * كل اسم وتعليق من نص الكتاب مع صفحته. يحمل كسولا عبر registry.js.
 * الجسم المضاد هو المشهد الرئيس، والمشاهد الأخرى تحل محله في خطواتها (scenes) أو عند اختيار جزء منها من القائمة.
 * ===================================================================== */
(function () {
  'use strict';
  const D = window.BioModels21.define, U = window.BioModels22, THREE = window.THREE, S3 = window.BioStage3D;
  const LOW = U.LOW, { abs, min, max, sqrt, hypot, sin, cos, pow, PI } = Math;
  const { cl, sst, ell, rc, smin, smax, uni, net, geom, lin, tint, section, framer, mix, both } = U;

  /* ================= أدوات الفصل ================= */
  /* تقسيم سطح واحد متصل إلى أجزاء مسماة: fn(مركز المثلث) → رقم الجزء */
  function split(g, fn, n) {
    const p = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array, ix = g.index.array, out = [];
    for (let i = 0; i < n; i++) out.push({ P: [], N: [], C: [], I: [], m: new Map() });
    for (let i = 0; i < ix.length; i += 3) {
      const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3, o = out[fn((p[a] + p[b] + p[c]) / 3, (p[a + 1] + p[b + 1] + p[c + 1]) / 3, (p[a + 2] + p[b + 2] + p[c + 2]) / 3)];
      for (let j = 0; j < 3; j++) { const v = ix[i + j]; let q = o.m.get(v); if (q === undefined) { q = o.P.length / 3; o.m.set(v, q); for (let e = 0; e < 3; e++) { o.P.push(p[v * 3 + e]); o.N.push(N[v * 3 + e]); o.C.push(C[v * 3 + e]); } } o.I.push(q); }
    }
    g.dispose(); return out.map(o => geom(o.P, o.N, o.C, o.I));
  }
  /* مشاهد تتبادل الموضع نفسه؛ المخفي منها يصغر إلى نقطة فلا يدخل في صندوق المجسم */
  function scenes(B, first) {
    const list = [];
    let now = '';
    const set = name => {
      if (name === now) return; now = name;
      list.forEach(q => {
        const on = q.s.indexOf(name) >= 0, k = q.k && q.k[name];
        q.g.scale.setScalar(on ? (k ? k[0] : 1) : 1e-3); q.g.position.set(0, 0, 0); if (on && k) q.g.position.set(k[1], k[2], k[3] || 0);
        q.g.traverse(o => { if (o.isMesh && !o.userData.calloutLine && !o.userData.pin) o.visible = on; });
        const p = q.g.parent; p.userData.sceneOff = !on && !list.some(r => r !== q && r.g.parent === p && r.s.indexOf(name) >= 0);
      });
      B.root.updateMatrixWorld(true);
    };
    return {
      add(p, s, k) { const g = new THREE.Group(); p.add(g); list.push({ g, s, k }); return g; },
      set, get now() { return now; }, of: key => { const q = list.find(r => r.g.parent.userData.key === key); return q ? (q.s.indexOf(first) >= 0 ? first : q.s[0]) : first; },
      mute() { B.parts.forEach(p => { p.userData.labelOff = !!p.userData.sceneOff || !!p.userData.mute; }); list.forEach(q => { if (q.g.userData.tag) q.g.userData.tag.userData.labelOff = q.s.indexOf(now) < 0 || q.g.parent.userData.labelOff; }); }
    };
  }
  /* اختيار جزء من القائمة يظهر مشهده (مستمع واحد للملف كله) */
  if (window.BioKSA && window.BioKSA.on) window.BioKSA.on('model:state', s => { const m = S3.state && S3.state.model, f = m && m.root.userData.onActive; if (f) f(s.activePart || 'all'); });
  /* تسمية بنقطة تثبيت محددة: مثلث خفي عند النقطة (يصلح للمشاهد المخفية وقت البناء)؛ own: للجزء تسمية في أكثر من مشهد */
  function tag(K, g, text, at, pos, own) {
    const c = new THREE.Group(), q = new THREE.OctahedronGeometry(0.004, 0); q.translate(at[0], at[1], at[2]); g.add(c);
    const src = (() => { let m = null; g.parent.traverse(o => { if (!m && o.isMesh && !o.userData.calloutLine) m = o; }); return m; })();
    const d = new THREE.Mesh(q, src.material); d.visible = false; d.userData.pin = true; c.add(d); K.lab(c, text, at, pos);
    if (own) { c.userData.key = g.parent.userData.key; c.userData.mats = []; g.userData.tag = c; }
  }
  const curve = (p, closed) => new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(q[0], q[1], q[2] || 0)), !!closed, 'centripetal');
  function rand(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  /* كتلة بروتينية: لب بيضاوي تغطيه نتوءات بحجم الحمض الأميني. ax: محاور متعامدة، r: أنصاف الأقطار */
  function lump(c, ax, r, n, sr, seed) {
    const R = rand(seed), core = ell(0, 0, 0, r[0] * 0.88, r[1] * 0.88, r[2] * 0.88), S = new Float64Array(n * 4), [a, b, w] = ax, far = max(r[0], r[1], r[2]) + sr;
    for (let i = 0; i < n; i++) {
      const y = 1 - 2 * (i + 0.5) / n, q = sqrt(1 - y * y), t = i * 2.39996 + 0.5 * (R() - 0.5), k = 0.84 + 0.12 * R();
      S.set([q * cos(t) * r[0] * k, y * r[1] * k, q * sin(t) * r[2] * k, sr * (0.8 + 0.5 * R())], i * 4);
    }
    return (x, y, z) => {
      x -= c[0]; y -= c[1]; z -= c[2]; const q = sqrt(x * x + y * y + z * z); if (q > far + 0.2) return q - far;
      const px = x * a[0] + y * a[1] + z * a[2], py = x * b[0] + y * b[1] + z * b[2], pz = x * w[0] + y * w[1] + z * w[2]; let d = core(px, py, pz);
      for (let i = 0; i < S.length; i += 4) { const e = px - S[i], f = py - S[i + 1], g = pz - S[i + 2], l = e * e + f * f + g * g, m = d + 0.05 + S[i + 3]; if (m <= 0 || l >= m * m) continue; d = smin(d, sqrt(l) - S[i + 3], 0.045); }
      return d;
    };
  }

  /* ================= الجسم المضاد ================= */
  const AB = (() => {
    const O = [0.17, 0.16], u = [0.674, 0.738], v = [0.738, -0.674], TIP = 1.74;
    /* من إحداثيات الذراع (على امتدادها s، وعرضيا t) إلى المجسم */
    const P = (s, t, z) => [O[0] + u[0] * s + v[0] * t, O[1] + u[1] * s + v[1] * t, z || 0];
    const axU = [[...v, 0], [...u, 0], [0, 0, 1]], tw = a => [[cos(a), sin(a), 0], [-sin(a), cos(a), 0], [0, 0, 1]];
    const DOM = {
      VH: [P(1.42, -0.27, 0.03), axU, [0.27, 0.36, 0.31]], CH1: [P(0.68, -0.25, -0.05), axU, [0.26, 0.36, 0.3]],
      VL: [P(1.42, 0.27, -0.03), axU, [0.26, 0.35, 0.3]], CL: [P(0.66, 0.27, 0.05), axU, [0.25, 0.35, 0.29]],
      CH2: [[0.33, -0.44, 0.06], tw(0.12), [0.27, 0.38, 0.31]], CH3: [[0.27, -1.2, -0.04], tw(-0.06), [0.29, 0.38, 0.33]]
    };
    let sd = 3; const L = k => lump(DOM[k][0], DOM[k][1], DOM[k][2], 58, 0.082, sd += 17);
    const vh = L('VH'), ch1 = L('CH1'), c2 = L('CH2'), c3 = L('CH3'), vl = L('VL'), clF = L('CL');
    /* المفصل: خيط مرن بين الذراع والساق */
    const HG = [P(0.36, -0.22, -0.02), [0.23, 0.33, 0.03], [0.13, 0.18, 0.06], [0.15, 0.02, 0.07], [0.26, -0.16, 0.06]], hs = HG.slice(1).map((q, i) => rc(HG[i], q, 0.095, 0.09));
    const hinge = (x, y, z) => { let d = 9; hs.forEach(f => { d = min(d, f(x, y, z)); }); return d + 0.008 * sin(x * 40 + y * 33) * sin(z * 38 + y * 21); };
    const knobL = uni(0.05, rc([0, 0.34, 0], [0, -0.07, 0], 0.15, 0.085), rc([0, 0.12, 0], [0.1, 0.02, 0.05], 0.07, 0.06));
    const local = (x, y) => { x -= O[0]; y -= O[1]; return [x * v[0] + y * v[1], x * u[0] + y * u[1] - TIP]; };
    const pocket = (x, y, z) => { const q = local(x, y); return hypot(q[0], q[1], z) > 0.8 ? 0.5 : knobL(q[0], q[1], z) - 0.018; };
    const H0 = (x, y, z) => { let d = smin(smin(vh(x, y, z), ch1(x, y, z), 0.09), smin(c2(x, y, z), c3(x, y, z), 0.09), 0.05); return smin(d, hinge(x, y, z), 0.05); };
    const L0 = (x, y, z) => smin(vl(x, y, z), clF(x, y, z), 0.09);
    /* لا تتداخل السلسلتان: يقطع كل سطح عند المنتصف بينه وبين جاره */
    const apart = (d, e) => max(d, (d - e) * 0.5 + 0.006);
    const heavy = (x, y, z) => { const d = H0(x, y, z); if (d > 0.12) return d; let r = d; r = apart(r, L0(x, y, z)); if (abs(x) < 0.4) r = apart(r, H0(-x, y, -z)); return smax(r, -pocket(x, y, z), 0.02); };
    const light = (x, y, z) => { const d = L0(x, y, z); if (d > 0.12) return d; return smax(apart(d, H0(x, y, z)), -pocket(x, y, z), 0.02); };
    const tipD = (x, y, z) => { const q = local(x, y); return hypot(q[0], q[1] - 0.02, z); };
    /* خيط السلسلة داخل كل كتلة: طبقتان من الأشرطة المتعاكسة */
    const fold = (k, flip) => {
      const [c, ax, r] = DOM[k], out = [], at = (a, b, z) => [0, 1, 2].map(i => c[i] + ax[0][i] * a * r[0] + ax[1][i] * b * r[1] + ax[2][i] * z * r[2]);
      const col = [[-0.62, 1], [-0.22, 1], [0.2, 1], [0.6, 1], [0.55, -1], [0.1, -1], [-0.4, -1]];
      col.forEach((q, i) => { const up = (i % 2 ? -1 : 1) * (flip ? -1 : 1), z = 0.42 * q[1]; [-0.62, -0.1, 0.42].forEach((b, j) => out.push(at(q[0] + 0.07 * sin(i * 2 + j * 2), b * up, z + 0.08 * sin(i + j * 2)))); });
      return flip === 2 ? out.reverse() : out;
    };
    return { O, u, v, P, TIP, DOM, HG, heavy, light, tipD, knobL, fold };
  })();

  /* ================= الجسم التخطيطي وأعضاؤه ================= */
  const BODY = (() => {
    const torso = uni(0.2, ell(0, 0.5, -0.02, 0.43, 0.5, 0.25), ell(0, 0.02, -0.01, 0.345, 0.5, 0.205), ell(0, -0.42, -0.02, 0.42, 0.36, 0.25));
    const arm = U.shaft([[0.47, 0.76, -0.03, 0.125], [0.6, 0.45, -0.03, 0.1], [0.69, 0.1, -0.02, 0.08], [0.77, -0.24, 0.02, 0.078], [0.83, -0.52, 0.05, 0.052]]);
    const hand = uni(0.04, rc([0.84, -0.58, 0.055], [0.86, -0.74, 0.07], 0.07, 0.062, [0.62, 1, 1]), rc([0.86, -0.74, 0.07], [0.85, -0.92, 0.08], 0.058, 0.034, [0.6, 1, 1]), rc([0.82, -0.62, 0.1], [0.79, -0.76, 0.14], 0.03, 0.022));
    const leg = U.shaft([[0.215, -0.55, -0.01, 0.2], [0.235, -1.05, 0, 0.165], [0.24, -1.5, 0.01, 0.125], [0.24, -1.68, 0.01, 0.12]]);
    const head = uni(0.1, ell(0, 1.47, -0.02, 0.215, 0.27, 0.255), ell(0, 1.31, 0.045, 0.155, 0.185, 0.175)), neck = rc([0, 1.24, -0.03], [0, 0.95, -0.04], 0.118, 0.14), trap = rc([0, 0.98, -0.05], [0.43, 0.82, -0.04], 0.1, 0.1);
    const half = (x, y, z) => { let d = smin(torso(x, y, z), trap(x, y, z), 0.16); d = smin(d, smin(arm(x, y, z), hand(x, y, z), 0.05), 0.09); d = smin(d, leg(x, y, z), 0.1); return smin(d, smin(head(x, y, z), neck(x, y, z), 0.07), 0.1); };
    return (x, y, z) => half(abs(x), y, z);
  })();

  const HERO = ['heavyA', 'heavyB', 'lightA', 'lightB', 'sites', 'chains', 'antigen'];
  const EX = { order: [], axis: [0, 1, 0], gap: 0.02,
    fixed: ['chains', 'antigen', 'antibodies', 'microbe', 'macrophage', 'body', 'heart', 'vein', 'vessel', 'node', 'tonsil', 'thymus', 'spleen', 'diffuse', 'appendix', 'marrow', 'lymph', 'cells'],
    out: { heavyA: [1, 0, 0], heavyB: [-1, 0, 0], lightA: [0.7, -0.7, 0], lightB: [-0.7, -0.7, 0], sites: [0, 1, 0] } };

  D('b22_6_1', {
    name: 'الجسم المضاد والجهاز الليمفي', chapter: 6, lesson: '6-1', sourcePage: 159, explode: EX,
    alt: 'مجسم لجسم مضاد على شكل حرف Y يتكون من سلسلتين ثقيلتين وسلسلتين خفيفتين، وفي طرفي ذراعيه موقعا ارتباط يستقر فيهما مولد الضد، ثم أجسام مضادة مرتبطة بمخلوق دقيق قرب خلية أكولة كبيرة، ثم خريطة الجهاز الليمفي على جسم تخطيطي شفاف: اللوزتان والغدة الزعترية والطحال ونخاع العظم والعقد والأوعية الليمفية.'
  }, (K, B) => {
    const V = K.V3, sc = scenes(B, 'ab'), M = o => U.vc(K, Object.assign({ r: 0.42, m: 0.02 }, o || {})), T = (g, t, a, p, own) => tag(K, g, t, a, p, own), R = rand(41);
    const AS = ['ab'], MP = ['map'], MC = ['microbe'];
    const inst = (g, geo, m, n) => { const im = K.inst(g, geo, m, Array.from({ length: n }, () => ({ p: [0, 0, 0], s: 0.01 }))); im.frustumCulled = false; im.userData.noOcclude = true; return im; };

    /* ---------------- 1) الجسم المضاد ---------------- */
    const hA = K.part(B, 'heavyA', 'السلسلة الثقيلة الأولى', 159, 'سلسلة بروتينية معقدة، وفي كل جسم مضاد سلسلتان ثقيلتان.', [1, 0, 0], 0.4), hB = K.part(B, 'heavyB', 'السلسلة الثقيلة الثانية', 159, 'تستطيع أي سلسلة ثقيلة أن تتحد مع أي سلسلة خفيفة.', [-1, 0, 0], 0.4);
    const lA = K.part(B, 'lightA', 'السلسلة الخفيفة الأولى', 159, 'سلسلة بروتينية بسيطة، وفي كل جسم مضاد سلسلتان خفيفتان.', [1, -1, 0], 0.4), lB = K.part(B, 'lightB', 'السلسلة الخفيفة الثانية', 159, 'تنتج الخلايا البائية أنواعا متنوعة من السلاسل الخفيفة باستعمال المادة الوراثية DNA.', [-1, -1, 0], 0.4);
    const st = K.part(B, 'sites', 'موقع ارتباط مولد الضد', 159, 'موقعان عند طرفي ذراعي الجسم المضاد، يرتبط بهما مولد الضد كما في الشكل 6-5.', [0, 1, 0], 0.4);
    const ag = K.part(B, 'antigen', 'مولد الضد', 157, 'مادة غريبة عن الجسم تؤدي إلى الاستجابة المناعية، ويمكنها الارتباط مع الجسم المضاد أو الخلية التائية.', [0, 1, 0], 0.4);
    const ch = K.part(B, 'chains', 'السلاسل البروتينية', 159, 'يتكون الجسم المضاد من نوعين من السلاسل البروتينية: السلاسل الثقيلة والسلاسل الخفيفة.', [0, 0, 1], 0.4);
    const COL = { H: [0x2a5fd6, 0x0c1c5c], h: [0x5f4fd8, 0x1e1468], L: [0x16a884, 0x053c34], G: [0xf5ae1e, 0x8a4606] }, two = k => COL[k].map(lin);
    const skin = (k, D0) => { const [a, b] = two(k), [g, gd] = two('G'), tmp = new THREE.Color(); return (C, ao, x, y, z) => {
      const s = cl(0.06 + 1.02 * pow(cl(ao * 1.08, 0, 1), 1.35), 0, 1), n = 0.5 + 0.5 * sin(x * 9 + 2 * sin(y * 7)) * sin(y * 8 + z * 9); C.copy(b).lerp(a, s * (0.86 + 0.14 * n));
      const q = sst(0.36, 0.27, D0(x, y, z)); if (q > 0) C.lerp(tmp.copy(gd).lerp(g, s), q); }; };
    /* النصف الثاني نسخة تدور 180 درجة حول محور الساق */
    const spin = g => { const o = g.clone(); ['position', 'normal'].forEach(n => { const a = o.attributes[n].array; for (let i = 0; i < a.length; i += 3) { a[i] = -a[i]; a[i + 2] = -a[i + 2]; } }); return o; };
    const recol = (g, from, to) => { const c = g.attributes.color.array, a = lin(COL[from][0]), b = lin(COL[to][0]); for (let i = 0; i < c.length; i += 3) { c[i] *= b.r / a.r; c[i + 1] *= b.g / a.g; c[i + 2] *= b.b / a.b; } return g; };
    const bucket = (x, y, z) => AB.tipD(x, y, z) < 0.33 ? 1 : 0;
    const gH = split(net(AB.heavy, [-0.2, -1.72, -0.5], [1.7, 2.02, 0.5], 0.037, skin('H', AB.tipD), 0.1, 1.55), bucket, 2), gL = split(net(AB.light, [0.35, -0.2, -0.5], [2.0, 1.72, 0.5], 0.037, skin('L', AB.tipD), 0.1, 1.55), bucket, 2);
    const ghA = sc.add(hA, AS), ghB = sc.add(hB, AS), glA = sc.add(lA, AS), glB = sc.add(lB, AS), gs = sc.add(st, AS);
    const mv = [glA, glB].map(g => { const q = new THREE.Group(); g.add(q); return q; }), sv = [0, 1].map(() => { const q = new THREE.Group(); gs.add(q); return q; });
    K.add(ghA, gH[0], M()); K.add(ghB, recol(spin(gH[0]), 'H', 'h'), M()); const mL = [M(), M()]; K.add(mv[0], gL[0], mL[0]); K.add(mv[1], spin(gL[0]), mL[1]);
    const siteM = M({ r: 0.32, glow: 0x7a4a08 }); K.add(gs, U.merge([gH[1], spin(gH[1])]), siteM); K.add(sv[0], spin(gL[1]), siteM); K.add(sv[1], gL[1], siteM); sv.reverse();
    /* وجوه المقطع: السلاسل مصمتة من الداخل */
    const ZC = -0.03, rot = f => (x, y, z) => f(-x, y, -z), cap = (f, lo, hi, k) => { const [a, b] = two(k), g = lin(COL.G[0]); return tint(section((x, y, z) => f(x, y, z) + 0.006, lo, hi, ZC, 0.05, 0.05, 0xffffff, 0xffffff, 0xffffff), (C, ao, x, y, z) => { const d = -f(x, y, z), n = 0.5 + 0.5 * sin(x * 21 + 2 * sin(y * 17)) * sin(y * 23 + 2 * sin(x * 15)); C.copy(b).lerp(a, 0.16 + 0.2 * n).lerp(new THREE.Color(1, 1, 1), 0.02 + 0.34 * sst(0.055, 0.02, d)); if (AB.tipD(abs(x), y, z) < 0.33) C.lerp(g, 0.6); }); };
    const LH = [[-0.2, -1.9], [1.7, 2.02]], LL = [[0.35, -0.2], [2.0, 1.72]], flipB = b => [[-b[1][0], b[0][1]], [-b[0][0], b[1][1]]], FH = flipB(LH), FL = flipB(LL);
    K.add(ghA, cap(AB.heavy, LH[0], LH[1], 'H'), M({ double: true, r: 0.6 })); K.add(ghB, cap(rot(AB.heavy), FH[0], FH[1], 'h'), M({ double: true, r: 0.6 }));
    K.add(mv[0], cap(AB.light, LL[0], LL[1], 'L'), M({ double: true, r: 0.6 })); K.add(mv[1], cap(rot(AB.light), FL[0], FL[1], 'L'), M({ double: true, r: 0.6 }));
    /* خيوط السلاسل داخل الكتل */
    const gc = sc.add(ch, AS), thread = (pts, n, c0, c1) => { const m = K.seg(6) + 1, g = U.tubeGeo(K, pts, 0.026, null, n, 6), N = g.attributes.position.count / m - 1, a = lin(c0), b = lin(c1); return tint(g, (C, t) => C.copy(a).lerp(b, t), (x, y, z, i) => Math.floor(i / m) / N); };
    const tH = thread([...AB.fold('VH'), ...AB.fold('CH1'), ...AB.HG.slice(1, 4), ...AB.fold('CH2', 1), ...AB.fold('CH3', 1)], 300, 0xcfe0ff, 0x6ea2ff), tL = thread([...AB.fold('VL'), ...AB.fold('CL')], 150, 0xd2fff0, 0x4fe6bd);
    const cv = [0, 1].map(() => { const q = new THREE.Group(); gc.add(q); return q; }), mT = M({ r: 0.3, glow: 0x2a3a5a });
    K.add(gc, U.merge([tH, recol(spin(tH), 'H', 'h')]), mT); K.add(cv[0], tL, mT); K.add(cv[1], spin(tL), mT);

    /* مولد الضد: كتلة لها نتوء يطابق موقع الارتباط، ونوع آخر لا يطابقه. المحور y المحلي يبتعد عن الموقع */
    const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], bA = lump([0, 0.46, 0], I3, [0.27, 0.22, 0.25], 40, 0.075, 5), bA2 = lump([0.17, 0.62, 0.05], I3, [0.14, 0.14, 0.14], 18, 0.06, 9), agF = (x, y, z) => smin(smin(bA(x, y, z), bA2(x, y, z), 0.06), AB.knobL(x, y, z), 0.05);
    const bX = lump([0, 0.5, 0], I3, [0.24, 0.24, 0.24], 34, 0.07, 21), bxF = (x, y, z) => { let d = bX(x, y, z); [[0.24, 0.12, 0], [-0.24, 0.12, 0.02], [0, 0.1, 0.2], [0, 0.95, 0], [0.42, 0.55, 0], [-0.42, 0.55, 0]].forEach(p => { d = smin(d, rc([p[0] * 0.5, 0.5 + (p[1] - 0.5) * 0.5, p[2] * 0.5], p, 0.07, 0.085)(x, y, z), 0.05); }); return d; };
    const duo = (a, b) => { const p = lin(a), q = lin(b); return (C, ao) => C.copy(q).lerp(p, cl(0.05 + 1.02 * pow(ao, 1.3), 0, 1)); };
    const agG = net(agF, [-0.5, -0.25, -0.5], [0.5, 0.95, 0.5], 0.042, duo(0xf0541a, 0x641804), 0.09, 1.5), bxG = net(bxF, [-0.6, -0.1, -0.45], [0.6, 1.15, 0.45], 0.05, duo(0xa63fd0, 0x380a56), 0.09, 1.4);
    const gA = sc.add(ag, AS), agM = M({ r: 0.36, glow: 0x5a1c06 }), dock = [1, -1].map(s => { const q = new THREE.Group(); gA.add(q); q.quaternion.setFromUnitVectors(V(0, 1, 0), V(s * AB.u[0], AB.u[1], 0)); K.add(q, agG, agM); return q; }), other = new THREE.Group();
    gA.add(other); other.quaternion.copy(dock[1].quaternion); K.add(other, bxG, M({ r: 0.36, glow: 0x3a0c56 }));
    const seat = (q, s, d, a) => { const k = AB.TIP + d, w = 0.35 * d * sin(a || 0); q.position.set(s * (AB.O[0] + AB.u[0] * k + AB.v[0] * w), AB.O[1] + AB.u[1] * k + AB.v[1] * w, 0.12 * d * cos(a || 0)); };
    /* المولد الأيسر صورة تدور حول محورها ليطابق الجيب المنسوخ */
    dock[1].children.forEach(c => { c.rotation.y = PI; });

    /* ---------------- 2) أجسام مضادة على مخلوق دقيق وأمامه الخلية الأكولة ---------------- */
    const abP = K.part(B, 'antibodies', 'الأجسام المضادة', 157, 'بروتينات تنتجها الخلايا الليمفية البائية (البلازمية)، تتفاعل بشكل خاص مع مولدات الضد الغريبة.', [0, 0, 1], 0.4), mic = K.part(B, 'microbe', 'المخلوق الحي الدقيق', 159, 'ترتبط به الأجسام المضادة، فتعرضه أكثر لعملية البلعمة.', [0, 1, 0], 0.4), mac = K.part(B, 'macrophage', 'الخلية الأكولة الكبيرة', 157, 'تحيط بمسبب المرض وتهضمه، ثم تعرض قطعة منه تسمى مولد الضد المعالج على غشائها.', [0, -1, 0], 0.4);
    const gm = sc.add(mic, MC), gmx = new THREE.Group(); gm.add(gmx); const rodA = [-0.62, 0, 0], rodB = [0.62, 0, 0], rod = rc(rodA, rodB, 0.42, 0.42), wob = (x, y, z) => 0.028 * sin(x * 9 + 2 * sin(y * 7)) * sin(y * 11 + z * 8);
    K.add(gmx, net((x, y, z) => rod(x, y, z) + wob(x, y, z), [-1.2, -0.6, -0.6], [1.2, 0.6, 0.6], 0.075, (C, ao, x, y, z) => { const n = 0.5 + 0.5 * sin(x * 13 + 3 * sin(y * 6)) * sin(z * 12 + y * 9); C.copy(lin(0x173d10)).lerp(lin(0x6da52a), cl(0.1 + 0.5 * ao + 0.4 * n * n, 0, 1)); }, 0.12, 1.3), M({ r: 0.5 }));
    /* مواضع مولدات الضد على السطح */
    const SP = []; for (let i = 0; i < 26; i++) { const y = 1 - 2 * (i + 0.5) / 26, a = i * 2.39996, q = sqrt(1 - y * y), n = V(y, q * cos(a), q * sin(a)), x = cl(y * 1.35, -1, 1) * 0.62; SP.push({ n: n.set(abs(x) < 0.61 ? 0.12 * y : y, n.y, n.z).normalize().clone(), p: V(x, 0, 0) }); }
    SP.forEach(s => s.p.addScaledVector(s.n, 0.41)); const knob = net(uni(0.03, ell(0, 0.06, 0, 0.055, 0.05, 0.055), rc([0, -0.03, 0], [0, 0.05, 0], 0.045, 0.03)), [-0.1, -0.1, -0.1], [0.1, 0.15, 0.1], 0.03, duo(0xf0541a, 0x641804), 0.05, 1.2);
    const gmA = sc.add(ag, MC), gmAx = new THREE.Group(); gmA.add(gmAx); K.add(gmAx, U.merge(SP.map(s => U.moved(knob.clone(), [s.p.x, s.p.y, s.p.z], K.alignY([s.n.x, s.n.y, s.n.z])))), M({ r: 0.36, glow: 0x5a1c06 })); knob.dispose();
    /* جسم مضاد مبسط للنسخ: طرف ذراعه اليمنى عند الأصل ويتجه إلى أسفل */
    const miniF = (() => { const e = k => { const [c, ax, r] = AB.DOM[k], g = ell(0, 0, 0, r[0] * 1.02, r[1] * 1.02, r[2]); return (x, y, z) => { x -= c[0]; y -= c[1]; z -= c[2]; return g(x * ax[0][0] + y * ax[0][1], x * ax[1][0] + y * ax[1][1], z); }; }, h = uni(0.12, e('VH'), e('CH1'), e('CH2'), e('CH3'), ...AB.HG.slice(1).map((q, i) => rc(AB.HG[i], q, 0.09, 0.09))), l = uni(0.12, e('VL'), e('CL')); return { h: (x, y, z) => min(h(x, y, z), h(-x, y, -z)), l: (x, y, z) => min(l(x, y, z), l(-x, y, -z)) }; })();
    const cH = lin(COL.H[0]), cL = lin(COL.L[0]), cHd = lin(COL.H[1]), mini = net((x, y, z) => min(miniF.h(x, y, z), miniF.l(x, y, z)), [-2.05, -1.95, -0.5], [2.05, 2.05, 0.5], 0.15, (C, ao, x, y, z) => C.copy(cHd).lerp(miniF.l(x, y, z) < miniF.h(x, y, z) ? cL : cH, cl(0.2 + 0.85 * ao, 0, 1)), 0.2, 1.25);
    { const t = AB.P(AB.TIP + 0.02, 0, 0), q = new THREE.Quaternion().setFromUnitVectors(V(AB.u[0], AB.u[1], 0), V(0, -1, 0)); mini.translate(-t[0], -t[1], 0); mini.applyQuaternion ? mini.applyQuaternion(q) : mini.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q)); }
    const gab = sc.add(abP, MC), gabx = new THREE.Group(); gab.add(gabx); const ON = SP.filter(s => s.n.z > -0.55 && s.n.y > -0.45), nAb = ON.length, iAb = inst(gabx, mini, M({ r: 0.4 }), nAb);
    /* الخلية الأكولة: جسم مموج وأقدام تمتد حول المخلوق */
    const gma = sc.add(mac, MC), mcF = (() => { const f = uni(0.42, ell(0, -1.5, -0.1, 1.5, 0.62, 0.8), rc([-1.1, -1.2, 0], [-1.62, -0.35, 0.05], 0.36, 0.2), rc([-1.62, -0.35, 0.05], [-1.5, 0.22, 0.08], 0.2, 0.13), rc([1.1, -1.2, 0], [1.62, -0.42, 0.05], 0.36, 0.2), rc([1.62, -0.42, 0.05], [1.56, 0.12, 0.08], 0.2, 0.13), rc([0, -1.2, -0.5], [0.1, -0.35, -0.75], 0.4, 0.2)); return (x, y, z) => f(x, y, z) + 0.035 * sin(x * 5 + 2 * sin(y * 4)) * sin(y * 5.5 + z * 6) + 0.024 * sin(x * 12 + 2.5 * sin(y * 7)) * sin(z * 11 - y * 8); })();
    const mA = lin(0x7450c8), mD = lin(0x24125c), mN = lin(0x3a1488); K.add(gma, net(mcF, [-2.1, -2.3, -1.3], [2.1, 0.55, 0.95], LOW ? 0.105 : 0.075, (C, ao, x, y, z) => { C.copy(mD).lerp(mA, cl(0.04 + ao - 0.22 * (0.5 + 0.5 * sin(x * 7 + 3 * sin(y * 5)) * sin(y * 8 + z * 7)), 0, 1)); C.lerp(mN, 0.75 * sst(0.5, 0.36, hypot((x + 0.25) / 1.35, y + 1.55 + 0.1 * sin(x * 4)))); }, 0.16, 1.2), M({ r: 0.46, glow: 0x1c0f40 }));

    /* ---------------- 3) خريطة الجهاز الليمفي ---------------- */
    const SK = { map: [1.06, 0, -0.03, 0] }, on = p => sc.add(p, MP, SK);
    const ton = K.part(B, 'tonsil', 'اللوزتان', 157, 'تشكلان حلقة حماية خاصة بالنسيج الليمفي بين تجويفي الفم والأنف، تساعد على الحماية من البكتيريا والمواد الضارة الأخرى.', [0, 1, 0], 0.4), thy = K.part(B, 'thymus', 'الغدة الزعترية (الثيموسية)', 157, 'تقع فوق القلب، وفيها تنضج الخلايا التائية وتتمايز بعد أن تنتج في نخاع العظم.', [0, 0, 1], 0.4);
    const spl = K.part(B, 'spleen', 'الطحال', 157, 'يخزن الدم ويحطم خلايا الدم الحمراء التالفة والهرمة، ويحتوي على نسيج ليمفي يستجيب لوجود المواد الغريبة في الدم.', [1, 0, 0], 0.4), mar = K.part(B, 'marrow', 'نخاع العظم', 157, 'تنتج فيه الخلايا الليمفية، ومنها التائية والبائية.', [0, -1, 0], 0.4);
    const nod = K.part(B, 'node', 'العقد الليمفية', 157, 'ترشح السائل الليمفي وتخلصه من المواد الغريبة.', [0, 0, 1], 0.4), ves = K.part(B, 'vessel', 'الأوعية الليمفية', 156, 'تجمع السائل الليمفي وتعيده إلى الأوردة بالقرب من القلب.', [0, 0, 1], 0.4), vei = K.part(B, 'vein', 'مدخل الوعاء الليمفي إلى الوريد', 156, 'يعود عنده الليمف مرة أخرى إلى الأوردة بالقرب من القلب.', [0, 0, 1], 0.4);
    const dif = K.part(B, 'diffuse', 'نسيج ليمفي منتشر', 157, 'يوجد في الأغشية المخاطية للقنوات الهضمية والتنفسية والبولية والتناسلية.', [0, 0, 1], 0.4), app = K.part(B, 'appendix', 'الزائدة الدودية', 156, 'من الأعضاء الظاهرة على الجهاز الليمفي في الشكل 6-3.', [-1, 0, 0], 0.4);
    const lym = K.part(B, 'lymph', 'الليمف', 156, 'سائل يرشح من الشعيرات الدموية لغمر خلايا الجسم، ويدور عبر خلايا النسيج.', [0, 0, 1], 0.4), cel = K.part(B, 'cells', 'الخلايا التائية', 157, 'نوع من الخلايا الليمفية ينتج في نخاع العظم، وينضج ويتمايز في الغدة الزعترية.', [0, 0, 1], 0.4);
    const hea = K.part(B, 'heart', 'القلب', 157, 'تقع الغدة الزعترية فوقه، ويعود الليمف إلى الأوردة بالقرب منه.', [0, 0, 1], 0.4), bod = K.part(B, 'body', 'الجسم', 156, 'رسم تخطيطي لجسم الإنسان يبين مواقع أعضاء الجهاز الليمفي.', [0, 0, -1], 0.4);

    /* الجسم: زجاجي تظهر حوافه ويشف وسطه */
    const bm = M({ op: 0.5, r: 0.5, glow: 0x20303a }); bm.depthWrite = false;
    bm.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float fz = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))); diffuseColor.a *= 0.16 + 1.5 * fz * fz;'); }; bm.customProgramCacheKey = () => 'ch6glass';
    const gb = K.add(on(bod), net(BODY, [-1.02, -1.86, -0.42], [1.02, 1.82, 0.42], 0.062, duo(0xc4dbe6, 0x5d7f92), 0.2, 1.3), bm); gb.userData.noOcclude = true; gb.renderOrder = 5;

    /* الأعضاء */
    const N = (f, lo, hi, c, a, b, ao) => net(f, lo, hi, c, duo(a, b), ao || c * 2.4, 1.45);
    const lum = (a, f, s) => (x, y, z) => a * sin(x * f + 2 * sin(y * f * 0.8 + s)) * sin(y * f * 1.1 + z * f);
    const wrap = (f, n) => (x, y, z) => { const d = f(x, y, z); return d > 0.06 ? d : d + n(x, y, z); };
    K.add(on(ton), both(N(wrap(ell(0.075, 1.245, 0.03, 0.036, 0.056, 0.034), lum(0.006, 62, 1)), [0.02, 1.16, -0.03], [0.14, 1.33, 0.09], 0.017, 0xf2705a, 0x7a1f1a)), M({ glow: 0x5a1a10 }));
    K.add(on(thy), N(wrap(uni(0.025, ell(0.068, 0.62, 0.135, 0.06, 0.15, 0.045), ell(-0.062, 0.63, 0.135, 0.056, 0.135, 0.043), rc([0.06, 0.72, 0.125], [0.052, 0.82, 0.1], 0.032, 0.018), rc([-0.056, 0.72, 0.125], [-0.05, 0.8, 0.1], 0.03, 0.017)), lum(0.009, 46, 2)), [-0.16, 0.42, 0.04], [0.17, 0.87, 0.22], 0.024, 0xe8708f, 0x641c38), M({ glow: 0x5a2036 }));
    const hrtF = uni(0.05, rc([-0.03, 0.4, 0.07], [0.13, 0.2, 0.12], 0.135, 0.05), ell(-0.05, 0.42, 0.04, 0.13, 0.12, 0.1), rc([0.0, 0.45, 0.05], [0.02, 0.56, 0.03], 0.05, 0.045)); K.add(on(hea), N(hrtF, [-0.24, 0.08, -0.12], [0.24, 0.64, 0.24], 0.035, 0xc25a5c, 0x4a1216), M({ r: 0.4 }));
    K.add(on(spl), N(wrap(U.cut(0.05, ell(0.285, 0.15, -0.04, 0.085, 0.165, 0.11), ell(0.18, 0.13, 0.04, 0.07, 0.1, 0.07)), lum(0.004, 30, 0)), [0.12, -0.06, -0.2], [0.42, 0.36, 0.12], 0.028, 0xa8407e, 0x3f0f36), M({ r: 0.34, glow: 0x4a1038 }));
    /* القناة الهضمية باهتة، وعليها النسيج الليمفي المنتشر بالأخضر */
    const gd = on(dif), haus = t => 1 + 0.13 * sin(t * 150), CLN = [[-0.22, -0.46, 0.06], [-0.235, -0.3, 0.06], [-0.225, -0.13, 0.07], [-0.12, -0.09, 0.12], [0.02, -0.13, 0.13], [0.14, -0.08, 0.1], [0.22, -0.12, 0.04], [0.235, -0.32, 0.03], [0.2, -0.5, 0.03], [0.08, -0.56, 0.03], [0.02, -0.66, 0.0]];
    const SMI = []; for (let i = 0; i <= 26; i++) { const r = i / 26, y = -0.17 - 0.34 * r, s = i % 4; SMI.push([(s === 1 || s === 2 ? 0.13 : -0.13) * (1 - 0.18 * abs(2 * r - 1)) + 0.012 * sin(i * 3), y + 0.012 * sin(i * 2), 0.09 + 0.03 * sin(i * 1.9)]); }
    const gut = duo(0xd98a5e, 0x6a2c1a); K.add(gd, U.merge([tint(U.tubeGeo(K, CLN, 0.052, haus, LOW ? 100 : 110, 9), gut, (x, y, z) => 0.55 + 0.45 * sst(-0.02, 0.1, z)), tint(U.tubeGeo(K, SMI, 0.029, null, LOW ? 170 : 170, 7), gut, (x, y, z) => 0.5 + 0.5 * sst(0.05, 0.12, z))]), M({ op: 0.62, r: 0.5 }));
    const smC = curve(SMI), pat = new THREE.SphereGeometry(1, 9, 6), PT = []; for (let i = 0; i < 20; i++) { const p = i < 12 ? smC.getPointAt(0.05 + i * 0.08) : curve(CLN).getPointAt(0.08 + (i - 12) * 0.115); PT.push(tint(U.moved(pat.clone(), [p.x, p.y, p.z + (i < 12 ? 0.022 : 0.045)], [0, 0, i], i < 12 ? [0.026, 0.015, 0.012] : [0.026, 0.018, 0.013]), duo(0x4fd07e, 0x156b3a))); } pat.dispose();
    K.add(gd, U.merge(PT), M({ glow: 0x0f5a2c }));
    K.add(on(app), tint(U.tubeGeo(K, [[-0.205, -0.475, 0.09], [-0.17, -0.53, 0.115], [-0.18, -0.6, 0.12], [-0.15, -0.65, 0.115]], 0.021, t => 1.1 - 0.35 * t - 0.6 * sst(0.94, 1, t), 26, 9), duo(0xff8a5c, 0x8a2c14), () => 0.85), M({ glow: 0x6a2410 }));
    /* عظم الفخذ مفتوح من الأمام يكشف النخاع */
    const shp = U.uni(0.05, U.shaft([[0.245, -0.66, -0.02, 0.05], [0.25, -0.9, 0, 0.042], [0.24, -1.3, 0, 0.042], [0.235, -1.52, 0, 0.056]]), ell(0.13, -0.545, -0.01, 0.052, 0.052, 0.052), rc([0.14, -0.55, -0.01], [0.235, -0.63, -0.02], 0.032, 0.04), ell(0.275, -0.6, -0.03, 0.044, 0.05, 0.044), ell(0.2, -1.57, -0.01, 0.052, 0.055, 0.06), ell(0.275, -1.57, -0.01, 0.052, 0.055, 0.06));
    const femF = (x, y, z) => { const d = shp(x, y, z); if (d > 0.1) return d; return smax(d, -max(max(shp(x, y, z) + 0.014, 0.004 - z), abs(y + 1.08) - 0.4 - 0.01 * sin(x * 60)), 0.006); };
    const gmr = on(mar); K.add(gmr, both(net(femF, [0.05, -1.68, -0.12], [0.36, -0.46, 0.1], 0.0235, duo(0xf1e4c6, 0x8a7048), 0.05, 1.4)), M({ r: 0.55 }));
    K.add(gmr, both(tint(U.tubeGeo(K, [[0.25, -0.68, 0.004], [0.25, -0.9, 0.008], [0.243, -1.3, 0.008], [0.238, -1.48, 0.004]], 0.033, K && (t => sqrt(max(0.02, 1 - pow(abs(2 * t - 1), 10)))), 40, 10), (C, ao, x, y, z) => C.copy(lin(0x8c1424)).lerp(lin(0xf0484e), 0.5 + 0.5 * sin(x * 160 + 3 * sin(y * 60)) * sin(y * 110)), null)), M({ r: 0.36, glow: 0x6a1018 }));
    /* الأوعية الليمفية */
    const X = (p, s) => p.map(q => [q[0] * s, q[1], q[2]]), GN = lin(0x2fb872), GD = lin(0x10583a), DUCT = [[0.02, -0.34, -0.05], [0.0, -0.05, -0.08], [-0.012, 0.3, -0.09], [0.02, 0.62, -0.07], [0.09, 0.85, -0.02], [0.165, 0.86, 0.02], [0.18, 0.8, 0.03]];
    const LEG = [[0.27, -1.66, 0.09], [0.2, -1.4, 0.1], [0.18, -1.0, 0.11], [0.19, -0.7, 0.13], [0.13, -0.5, 0.04], [0.05, -0.38, -0.03], [0.02, -0.34, -0.05]], LEG2 = [[0.33, -1.64, 0.05], [0.35, -1.2, 0.08], [0.29, -0.85, 0.12], [0.21, -0.68, 0.13]];
    const ARM = [[0.83, -0.55, 0.09], [0.76, -0.25, 0.08], [0.67, 0.08, 0.05], [0.58, 0.4, 0.04], [0.42, 0.56, 0.05], [0.33, 0.72, 0.04], [0.22, 0.83, 0.03], [0.18, 0.8, 0.03]], ARM2 = [[0.79, -0.5, 0.0], [0.72, -0.2, 0.0], [0.65, 0.14, 0.0], [0.53, 0.42, 0.0], [0.42, 0.56, 0.05]], NEC = [[0.12, 1.42, 0.12], [0.15, 1.27, 0.06], [0.125, 1.1, 0.04], [0.135, 0.96, 0.03], [0.17, 0.87, 0.03], [0.18, 0.8, 0.03]], NEC2 = [[0.17, 1.5, -0.04], [0.155, 1.3, -0.02], [0.13, 1.12, -0.02], [0.135, 0.96, 0.03]], CHE = [[0.27, 0.2, 0.15], [0.32, 0.36, 0.14], [0.37, 0.48, 0.1], [0.42, 0.56, 0.05]], SID = [[0.3, -0.2, 0.08], [0.24, -0.42, 0.13], [0.2, -0.6, 0.14], [0.19, -0.7, 0.13]];
    const tv = (p, r, n) => tint(U.tubeGeo(K, p, r, t => 1 + 0.12 * sin(t * p.length * 14), n || p.length * 6, 6), C => C.copy(GD).lerp(GN, 0.75)), vs = [tv(DUCT, 0.018, 46)];
    [1, -1].forEach(s => [[LEG, 0.014], [LEG2, 0.01], [ARM, 0.013], [ARM2, 0.0095], [NEC, 0.012], [NEC2, 0.009], [CHE, 0.009], [SID, 0.009]].forEach(q => vs.push(tv(X(q[0], s), q[1]))));
    K.add(on(ves), U.merge(vs), M({ r: 0.34, glow: 0x14603c }));
    /* الأوردة قرب القلب */
    const bl = (p, r) => tint(U.tubeGeo(K, p, r, null, 30, 10), duo(0x4f7df0, 0x1b2f86), () => 0.75);
    K.add(on(vei), U.merge([bl([[0.44, 0.76, 0.0], [0.3, 0.8, 0.01], [0.16, 0.775, 0.03], [0.02, 0.7, 0.04], [-0.075, 0.6, 0.05], [-0.085, 0.45, 0.05]], 0.028), bl([[-0.44, 0.76, 0.0], [-0.3, 0.8, 0.01], [-0.18, 0.775, 0.03], [-0.1, 0.68, 0.04], [-0.078, 0.58, 0.05]], 0.028)]), M({ r: 0.32, glow: 0x1c2c74 }));
    /* العقد: حبات فاصولياء على مسار الأوعية */
    const bean = net((x, y, z) => U.cut(0.25, ell(0, 0, 0, 0.62, 1, 0.55), ell(0.78, 0, 0, 0.35, 0.4, 0.5))(x, y, z), [-0.8, -1.15, -0.7], [0.8, 1.15, 0.7], 0.22, duo(0x3fc87c, 0x0f5534), 0.3, 1.25);
    const ND = []; const nd = (x, y, z, s, r) => ND.push([x, y, z, s, r], [-x, y, z, s, -r]);
    [[0.126, 1.1, 0.05, 0.034, 0.2], [0.14, 0.97, 0.045, 0.036, -0.3], [0.15, 1.22, 0.05, 0.029, 0.3], [0.19, 0.9, 0.03, 0.028, 0.9], [0.42, 0.56, 0.06, 0.044, 0.5], [0.47, 0.49, 0.04, 0.036, -0.4], [0.36, 0.66, 0.05, 0.036, 0.8], [0.36, 0.45, 0.11, 0.031, 0.2], [0.665, 0.09, 0.05, 0.03, 0.3], [0.19, -0.69, 0.14, 0.045, 0.4], [0.245, -0.75, 0.13, 0.036, -0.5], [0.165, -0.59, 0.12, 0.034, 0.9], [0.21, -0.83, 0.12, 0.032, 0.1], [0.2, -1.42, 0.1, 0.03, 0.2], [0.065, 0.2, -0.06, 0.027, 0.1], [0.075, 0.02, -0.05, 0.03, -0.2], [0.07, -0.18, -0.05, 0.03, 0.3]].forEach(q => nd(...q));
    const nm = K.inst(on(nod), bean, M({ r: 0.36, glow: 0x14603c }), ND.map(q => ({ p: [q[0], q[1], q[2]], r: [0, q[0] < 0 ? PI : 0, q[4]], s: q[3] }))); nm.frustumCulled = false;
    /* الليمف المتحرك والخلايا التائية المهاجرة */
    const PTH = []; [1, -1].forEach(s => { PTH.push(curve([...X(LEG, s), ...DUCT.slice(1)]), curve(X(ARM, s)), curve(X(NEC, s))); }); const wt = [5, 3, 2, 5, 3, 2], nLy = LOW ? 40 : 60, drop = new THREE.SphereGeometry(1, LOW ? 7 : 9, LOW ? 5 : 7), iLy = inst(on(lym), drop, U.MM(K, 0xb8f04a, { flatBump: true, r: 0.2, ei: 0.45 }), nLy), lyP = []; for (let i = 0, k = 0; i < nLy; i++) { let m = i % 20; k = 0; while (m >= wt[k]) { m -= wt[k]; k++; } lyP.push([PTH[k], (m + Math.floor(i / 20) / Math.ceil(nLy / 20)) / wt[k]]); }
    const MIG = [1, -1].map(s => curve([[s * 0.25, -1.0, 0.05], [s * 0.24, -0.72, 0.12], [s * 0.13, -0.36, 0.16], [s * 0.05, 0.05, 0.2], [s * 0.03, 0.35, 0.22], [s * 0.05, 0.56, 0.2], [s * 0.06, 0.66, 0.19]])), nC = LOW ? 10 : 14, cg = net((x, y, z) => hypot(x, y, z) - 1 + 0.07 * sin(x * 6 + 2 * sin(y * 5)) * sin(y * 6 + z * 5), [-1.2, -1.2, -1.2], [1.2, 1.2, 1.2], 0.3, duo(0x8fd0ff, 0x2458a8), 0.3, 1.1), iC = inst(on(cel), cg, M({ r: 0.35, glow: 0x1f4a86 }), nC);

    /* ---------------- التسميات ---------------- */
    T(ghA, 'سلسلة ثقيلة', [0.5, -1.1, 0.15], [1.9, -1.2, 0.6]); T(ghB, 'سلسلة ثقيلة', [-0.36, -0.5, 0.3], [-1.9, -0.9, 0.6]); T(glA, 'سلسلة خفيفة', AB.P(0.75, 0.4, 0.22), [2.1, 0.1, 0.6]); { const p = AB.P(0.75, 0.4, 0); T(glB, 'سلسلة خفيفة', [-p[0], p[1], 0.22], [-2.1, 0.1, 0.6]); }
    { const p = AB.P(1.66, 0.16, 0.24); T(gs, 'موقع ارتباط مولد الضد', p, [2.3, 1.0, 0.6]); } T(dock[0], 'مولد الضد', [0.1, 0.5, 0.2], [0.6, 0.9, 0.5]);
    T(gab, 'الأجسام المضادة', [0.35, 1.0, 0.3], [1.8, 1.4, 0.5]); T(gm, 'المخلوق الحي الدقيق', [-0.3, 0.05, 0.42], [-2, 0.6, 0.6]); T(gma, 'الخلية الأكولة الكبيرة', [0.8, -1.5, 0.6], [2, -1.6, 0.6]); T(gmA, 'مولد الضد', [0, 0, 0.44], [2, 0.3, 0.6], true);
    const g1 = p => p.children[0]; T(g1(ton), 'اللوزتان', [0.08, 1.245, 0.06], [1.4, 1.35, 0.4]); T(g1(thy), 'الغدة الزعترية', [-0.06, 0.62, 0.18], [-1.4, 0.75, 0.4]); T(g1(spl), 'الطحال', [0.31, 0.16, 0.06], [1.4, 0.15, 0.4]); T(g1(mar), 'نخاع العظم', [0.245, -1.1, 0.04], [1.4, -1.1, 0.4]);
    T(g1(nod), 'عقدة ليمفية', [0.42, 0.56, 0.09], [1.4, 0.7, 0.4]); T(g1(ves), 'وعاء ليمفي', [-0.72, -0.12, 0.08], [-1.4, 0, 0.4]); T(g1(vei), 'مدخل وعاء ليمفي', [0.18, 0.79, 0.06], [1.4, 1.0, 0.4]); T(g1(dif), 'نسيج ليمفي منتشر', [0.12, -0.35, 0.13], [1.4, -0.4, 0.4]); T(g1(app), 'الزائدة الدودية', [-0.17, -0.58, 0.135], [-1.4, -0.6, 0.4]); T(g1(hea), 'القلب', [0.1, 0.26, 0.17], [1.4, 0.4, 0.4]); T(g1(cel), 'الخلايا التائية', [-0.09, -0.2, 0.17], [-1.4, -0.2, 0.4]); T(g1(lym), 'الليمف', [-0.18, -1.0, 0.13], [-1.4, -1.1, 0.4]);

    /* ================= الحركة والخطوات ================= */
    B.root.rotation.set(0.04, 0.16, 0);
    const fr = framer(B), pt = V(0, 0, 0), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), UP = V(0, 1, 0), TINT = [[1, 1, 1], [1.9, 0.62, 0.5], [1.2, 0.55, 1.5], [2.2, 1.0, 0.2]].map(c => new THREE.Color(c[0], c[1], c[2]));
    let step = -1, last = null, t0 = 0;
    const pose = t => {
      const e = t - t0;
      if (sc.now === 'ab') {
        /* الخطوة الثالثة: تنفصل السلسلة الخفيفة وترتبط مكانها سلسلة من نوع آخر */
        const cy = e / 4.2, f = cy % 1, k = Math.floor(cy), out = step === 2 ? sst(0.18, 0.42, f) * sst(0.92, 0.68, f) : step === 1 ? 0.62 + 0.06 * sin(t * 0.9) : 0, d = out * 0.62;
        [1, -1].forEach((s, i) => { [mv[i], sv[i], cv[i]].forEach(g => g.position.set(s * AB.v[0] * d, AB.v[1] * d, 0)); mL[i].color.copy(step === 2 ? TINT[(f > 0.55 ? k + 1 + i : k + i) % 4] : TINT[0]); });
        /* مولد الضد يقترب ويستقر ثم يبتعد */
        const w = step === 3 ? (e / 6.5) % 1 : (t / 11) % 1, go = step === 3 ? sst(0.02, 0.34, w) * sst(1, 0.86, w) : sst(0, 0.3, w) * sst(1, 0.8, w), miss = step === 3 ? sst(0.1, 0.42, w) * sst(0.62, 0.48, w) : 0;
        seat(dock[0], 1, (1 - go) * (step === 3 ? 0.75 : 0.5), t * 0.9); seat(dock[1], -1, 0, 0);
        dock[1].scale.setScalar(step === 3 ? 1e-3 : 1); other.scale.setScalar(step === 3 ? 1 : 1e-3); seat(other, -1, 0.2 + (1 - miss) * 0.55, t * 1.1); if (step === 3) other.rotateY(0.012 * sin(t));
      } else if (sc.now === 'microbe') {
        const y = 0.12 - 0.2 * (0.5 - 0.5 * cos(t * 0.45)), r = 0.06 * sin(t * 0.4); [gmx, gmAx, gabx].forEach(g => { g.position.set(0, y, 0); g.rotation.set(0.25 + 0.05 * sin(t * 0.5), 0, r); });
        for (let i = 0; i < nAb; i++) { const s = ON[i], a = i * 2.1 + 0.18 * sin(t * 0.7 + i), k = step === 4 ? sst(i * 0.13, i * 0.13 + 0.9, e) : 1; q1.setFromUnitVectors(UP, s.n); q2.setFromAxisAngle(UP, a); q1.multiply(q2); q2.setFromAxisAngle(pt.set(0, 0, 1), 0.1 * sin(t * 0.8 + i * 1.7)); q1.multiply(q2); pt.copy(s.p).addScaledVector(s.n, 0.075 + (1 - k) * 0.8); U.setInst(iAb, i, [pt.x, pt.y, pt.z], q1, 0.2 * (0.02 + 0.98 * k)); }
      } else {
        for (let i = 0; i < nLy; i++) { const s = (lyP[i][1] + t * 0.028 / (lyP[i][0].len || (lyP[i][0].len = lyP[i][0].getLength())) * 3) % 1; lyP[i][0].getPointAt(s, pt); U.setInst(iLy, i, [pt.x, pt.y, pt.z + 0.012], null, 0.0165 * sst(0, 0.04, s) * sst(1, 0.97, s)); }
        for (let i = 0; i < nC; i++) { const s = (i / nC + t * 0.05) % 1, j = i * 2.4; MIG[i % 2].getPointAt(min(1, s * 1.1), pt); U.setInst(iC, i, [pt.x + 0.02 * sin(j), pt.y + 0.02 * cos(j * 1.3), pt.z], [t * 0.4 + i, i, 0], 0.03 * sst(0, 0.06, s) * sst(1, 0.92, s)); }
      }
    };
    const MAP = ['ab', 'ab', 'ab', 'ab', 'microbe', 'map', 'map', 'map', 'map', 'map'];
    const NAMES = [['heavyA', 'heavyB', 'lightA', 'lightB', 'sites'], ['heavyA', 'heavyB', 'lightA', 'lightB'], ['heavyA', 'lightA', 'lightB'], ['sites', 'antigen'], ['antibodies', 'microbe', 'macrophage', 'antigen'], ['tonsil', 'thymus', 'spleen', 'marrow', 'node', 'vessel', 'appendix', 'diffuse'], ['marrow', 'thymus', 'cells'], ['vessel', 'vein', 'heart', 'node'], ['tonsil', 'node'], ['spleen', 'diffuse', 'appendix']];
    const FIT = LOW ? { ab: [[0, 0.1, 0], 1.95], microbe: [[0, -0.35, 0], 1.75], map: [[0, 0, 0], 1.5] } : { ab: null, microbe: [[0, -0.35, 0], 1.95], map: [[0, 0, 0], 2.05] }, VIEW = { 7: [[0, 0.6, 0], 0.85], 8: [[0, 1.15, 0], 0.72], 9: [[0, -0.12, 0], 0.78], 6: [[0, -0.3, 0], 1.6] }; if (LOW) VIEW[3] = [[-0.15, 0.25, 0], 2.55];
    const go = (i, act) => {
      step = i; act = act || 'all'; if (last !== null) t0 = last; sc.set(MAP[i] || (act !== 'all' ? sc.of(act) : 'ab'));
      const n = i < 0 ? (sc.now === 'map' ? NAMES[5] : sc.now === 'microbe' ? NAMES[4] : [...NAMES[0], 'antigen']) : NAMES[i];
      B.parts.forEach(p => { p.userData.mute = n.indexOf(p.userData.key) < 0 && p.userData.key !== act; }); sc.mute();
      cel.children[0].visible = i === 6 || act === 'cells'; lym.children[0].visible = i !== 6;
      const v = VIEW[i] || FIT[sc.now]; fr.go(v ? v[0] : null, v ? v[1] * (LOW ? 0.92 : 1) : 0);
      if (!B.upd || last === null) { pose(i === 2 ? 2.3 : i === 3 ? 3 : i === 4 ? 9 : 4.6); }
    };
    K.idle(B, t => { last = t; pose(t); fr.tick(t); });
    B.root.userData.onActive = k => { if (step < 0) go(-1, k); };
    const ALLM = ['tonsil', 'thymus', 'spleen', 'marrow', 'node', 'vessel', 'vein', 'diffuse', 'appendix', 'lymph', 'heart', 'body'];
    K.views(B, {
      xray: ['heavyA', 'heavyB', 'lightA', 'lightB', 'sites', 'body'],
      cutaway: { parts: ['heavyA', 'heavyB', 'lightA', 'lightB', 'sites'], normal: [0, 0, -1], point: [0, 0, 0] },
      steps: [
        { caption: 'يتكون الجسم المضاد من نوعين من السلاسل البروتينية هما: السلاسل الثقيلة والسلاسل الخفيفة، وفي طرفي ذراعيه موقعا ارتباط مولد الضد.', sourcePage: 159, parts: ['heavyA', 'heavyB', 'lightA', 'lightB', 'sites', 'chains'] },
        { caption: 'السلاسل الثقيلة معقدة والسلاسل الخفيفة بسيطة، وتنتجها الخلايا البائية باستعمال المادة الوراثية DNA.', sourcePage: 159, parts: ['heavyA', 'heavyB', 'lightA', 'lightB', 'sites', 'chains'] },
        { caption: 'تستطيع أي سلسلة ثقيلة أن تتحد مع أي سلسلة خفيفة، فمن 16000 نوع من الثقيلة و1200 نوع من الخفيفة ينتج 19200000 نوع مختلف من الأجسام المضادة.', sourcePage: 159, parts: ['heavyA', 'heavyB', 'lightA', 'lightB', 'sites', 'chains'] },
        { caption: 'تتحد الأجسام المضادة بشكل خاص مع نوع محدد من مولدات الضد: البرتقالي يطابق موقع الارتباط فيستقر فيه، والبنفسجي لا يطابقه فيبتعد.', sourcePage: 159, parts: ['sites', 'antigen', 'heavyA', 'heavyB', 'lightA', 'lightB', 'chains'], show: ['antigen'] },
        { caption: 'ترتبط الأجسام المضادة مع المخلوقات الحية الدقيقة، معرضة إياها أكثر لعملية البلعمة، وتحفز الاستجابة الالتهابية.', sourcePage: 159, parts: ['antibodies', 'microbe', 'macrophage', 'antigen'], show: ['antigen'] },
        { caption: 'يضم الجهاز الليمفي أعضاء وخلايا تعمل على ترشيح السائل الليمفي والدم، وتدمير المخلوقات الدقيقة الغريبة.', sourcePage: 156, parts: ALLM },
        { caption: 'تنتج الخلايا التائية في نخاع العظم، ثم تنضج وتتمايز في الغدة الزعترية التي تقع فوق القلب.', sourcePage: 157, parts: ['marrow', 'thymus', 'cells', 'heart', 'body'], show: ['cells'] },
        { caption: 'يجمع الليمف بوساطة الأوعية الليمفية، وترشحه العقد الليمفية من المواد الغريبة، ثم يعود إلى الأوردة بالقرب من القلب.', sourcePage: 156, parts: ['vessel', 'vein', 'node', 'lymph', 'heart', 'body'] },
        { caption: 'تشكل اللوزتان حلقة حماية خاصة بالنسيج الليمفي بين تجويفي الفم والأنف.', sourcePage: 157, parts: ['tonsil', 'node', 'vessel', 'lymph', 'body'] },
        { caption: 'يخزن الطحال الدم ويحطم خلايا الدم الحمراء التالفة، وينتشر النسيج الليمفي في الأغشية المخاطية للقنوات الهضمية وغيرها.', sourcePage: 157, parts: ['spleen', 'diffuse', 'appendix', 'body'] }
      ],
      onStep: i => go(i)
    });
    go(-1);
  });
})();
