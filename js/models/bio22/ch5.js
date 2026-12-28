/* =====================================================================
 * biology-ksa — js/models/bio22/ch5.js
 * مجسما الفصل 5 من «الأحياء 2-2» (التكاثر والنمو في الإنسان)
 *   b22_5_1  الحيوان المنوي والبويضة خليتين (الشكل 5-2 ص 131، ونص ص 132)، وتكوين الأمشاج (الشكل 5-5 ص 133)، ونمو الحوصلة (الشكل 5-4 ص 132)
 *   b22_5_2  الأغشية الجنينية والمشيمة (الشكلان 5-9 ص 138 و5-10 ص 139)، والإخصاب (الشكل 5-7 ص 136)، والأسبوع الأول (الشكل 5-8 ص 137)، ومراحل الحمل الثلاث (ص 140–141)
 * عرض تخطيطي على مستوى الخلية والنسيج فقط. كل اسم وتعليق من نص الكتاب مع صفحته. يحمل كسولا عبر registry.js.
 * في كل مجسم موضوع رئيس يملأ الصفحة، ومشاهد أخرى تحل محله في خطواتها (scenes) أو عند اختيار جزء منها من القائمة.
 * ===================================================================== */
(function () {
  'use strict';
  const D = window.BioModels21.define, U = window.BioModels22, THREE = window.THREE, S3 = window.BioStage3D;
  const LOW = U.LOW, { abs, min, max, sqrt, hypot, sin, cos, exp, PI } = Math;
  const { cl, sst, ell, rc, smin, smax, uni, net, geom, lin, tint, section, framer, mix, ease } = U;

  /* ================= أدوات الفصل ================= */
  /* مشاهد تتبادل الموضع نفسه: كل مجموعة تسجل بأسماء مشاهدها، والمخفية تصغر إلى نقطة فلا تدخل في صندوق المجسم */
  /* هندسة مؤجلة: تبنى عند أول ظهور لمشهدها فقط، فيبقى فتح الدرس سريعا */
  function defer(f) { const g = new THREE.BufferGeometry(); let r = null; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(9), 3)); g.userData.mk = () => r || (r = f()); return g; }
  function scenes(B, first) {
    const list = []; let now = '';
    const set = name => {
      if (name === now) return; now = name;
      list.forEach(q => {
        const on = q.s.indexOf(name) >= 0; q.g.scale.setScalar(on ? 1 : 1e-3);
        q.g.traverse(o => { if (o.isMesh && !o.userData.calloutLine && !o.userData.pin) o.visible = on; if (on && o.isMesh && o.geometry.userData.mk) { const p = o.geometry; o.geometry = p.userData.mk(); p.dispose(); } });
        const p = q.g.parent; p.userData.sceneOff = !on && !list.some(r => r !== q && r.g.parent === p && r.s.indexOf(name) >= 0);
      });
      B.root.updateMatrixWorld(true);
    };
    return {
      add(p, s) { const g = new THREE.Group(); p.add(g); list.push({ g, s }); return g; },
      set, get now() { return now; }, of: key => { const q = list.find(r => r.g.parent.userData.key === key); return !q || q.s.indexOf(first) >= 0 ? first : q.s[0]; },
      mute() { B.parts.forEach(p => { p.userData.labelOff = !!p.userData.sceneOff || !!p.userData.mute; }); list.forEach(q => { (q.g.userData.tags || []).forEach(c => { c.userData.labelOff = q.s.indexOf(now) < 0 || q.g.parent.userData.labelOff || (c.userData.only && c.userData.only() === false); }); }); }
    };
  }
  /* اختيار جزء من القائمة يظهر مشهده (مستمع واحد للملف كله) */
  if (window.BioKSA && window.BioKSA.on) window.BioKSA.on('model:state', s => { const m = S3.state && S3.state.model, f = m && m.root.userData.onActive5; if (f) f(s.activePart || 'all'); });
  /* تسمية بنقطة تثبيت محددة تماما (مثلث خفي عند النقطة)، ولكل مشهد تسميته التي تسكت وحدها */
  function tag(K, g, text, at, only) {
    const c = new THREE.Group(), q = new THREE.OctahedronGeometry(0.004, 0); q.translate(at[0], at[1], at[2]); g.add(c);
    let src = null; g.parent.traverse(o => { if (!src && o.isMesh && !o.userData.calloutLine) src = o; });
    const d = new THREE.Mesh(q, src.material); d.visible = false; d.userData.pin = true; c.add(d); K.lab(c, text, at, [at[0] < 0 ? -2 : 2, at[1], 0.5]);
    c.userData.key = g.parent.userData.key; c.userData.mats = []; c.userData.only = only; (g.userData.tags = g.userData.tags || []).push(c); return c;
  }
  /* مجموعة فرعية بموضع ودوران وحجم، ومعها محول نقاط محلية إلى فضاء المجسم */
  const place = (g, T) => { const s = new THREE.Group(); s.position.set(T.p[0], T.p[1], T.p[2] || 0); if (T.r) s.rotation.set(T.r[0], T.r[1], T.r[2]); s.scale.setScalar(T.s || 1); g.add(s); s.updateMatrix(); return s; };
  const via = (s, p) => { const v = new THREE.Vector3(p[0], p[1], p[2] || 0).applyMatrix4(s.matrix); return [v.x, v.y, v.z]; };
  const curve = (p, closed) => new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(q[0], q[1], q[2] || 0)), !!closed, 'centripetal');
  const two = (hi, lo, p) => { const a = lin(hi), b = lin(lo); return (C, ao) => C.copy(b).lerp(a, cl(0.06 + 0.98 * Math.pow(cl(ao, 0, 1), p || 1.3), 0, 1)); };
  const vcm = (K, glow, o) => U.vc(K, Object.assign({ r: 0.42, m: 0.04, glow: new THREE.Color(glow).multiplyScalar(0.55).getHex() }, o || {}));
  const noise = (x, y, z) => sin(x * 7.3 + 1.9 * sin(y * 4.7)) * sin(y * 6.1 + 1.7 * sin(z * 5.3)) * 0.6 + sin(x * 15.1 + y * 9.7 + 2 * sin(z * 11)) * 0.4;
  /* تكرارات بلون لكل نسخة */
  function instC(K, g, geo, m, list) {
    const im = K.inst(g, geo, m, list), a = new Float32Array(list.length * 3); list.forEach((q, i) => lin(q.c === undefined ? 0xffffff : q.c).toArray(a, i * 3));
    im.instanceColor = new THREE.InstancedBufferAttribute(a, 3); im.frustumCulled = false; return im;
  }
  const fib = n => Array.from({ length: n }, (_, i) => { const y = 1 - 2 * (i + 0.5) / n, r = sqrt(1 - y * y), a = i * 2.39996; return [cos(a) * r, y, sin(a) * r]; });
  /* كرة خلية بسيطة غير منتظمة تماما، بلون محايد يضرب في لون النسخة */
  const lump = (K, w, h, seed, amp) => tint(K.organic(new THREE.SphereGeometry(1, w, h), amp === undefined ? 0.07 : amp, 2.1, seed || 1), (C, ao, x, y, z) => C.setScalar(0.86 + 0.14 * sin(x * 5 + y * 3) * sin(z * 4)));

  /* ---- الحيوان المنوي: طول الرأس = 1، والمحور x من القمة إلى الذيل (الشكل 5-2) ---- */
  const HO = uni(0.12, ell(0, 0, 0, 0.5, 0.33, 0.215), rc([0.36, 0, 0], [0.56, 0, 0], 0.15, 0.125));
  const NU = ell(0.085, 0, -0.005, 0.345, 0.235, 0.135);
  const spermHead = (() => {
    let c = null;
    return () => {
      if (!c) {
        const sh = (x, y, z) => { const h = HO(x, y, z); return h > 0.2 ? h : smax(smax(h, -h - 0.05, 0.01), max(z - 0.035 - 0.012 * sin(x * 9 + 1), x - 0.56), 0.012); };
        const hO = lin(0x7fb2d6), hOd = lin(0x2b4c74), hI = lin(0x86b9d8), hId = lin(0x34618a), rim = lin(0xbfdff0);
        const head = net(sh, [-0.56, -0.4, -0.27], [0.62, 0.4, 0.1], 0.026, (C, ao, x, y, z) => { if (z > 0.012) C.copy(rim); else if (HO(x, y, z) < -0.022) C.copy(hId).lerp(hI, cl(0.15 + ao, 0, 1)); else C.copy(hOd).lerp(hO, cl(0.1 + ao, 0, 1)); }, 0.07, 1.05);
        /* الجسم القمعي: قلنسوة تغطي مقدم النواة، مفتوحة من الأمام */
        const ac = (x, y, z) => { const h = HO(x, y, z), n = NU(x, y, z); return h > 0.2 ? h : smax(smax(smax(h + 0.062, 0.022 - n, 0.012), x - 0.09 - 0.05 * cos(y * 9), 0.02), z - 0.062, 0.012); };
        const aA = lin(0xff9a1c), aB = lin(0x8f480a), aC = lin(0xffb840);
        const acro = net(ac, [-0.5, -0.32, -0.2], [0.18, 0.32, 0.1], 0.024, (C, ao, x, y, z) => { if (z > 0.04) C.copy(aC).lerp(aA, 0.35 + 0.35 * noise(x * 3, y * 3, 1)); else C.copy(aB).lerp(aA, cl(0.1 + ao, 0, 1)); }, 0.06, 1.1);
        const nA = lin(0x8258f5), nB = lin(0x35188c), nuc = net(NU, [-0.32, -0.3, -0.2], [0.5, 0.3, 0.2], 0.026, (C, ao, x, y, z) => C.copy(nA).lerp(nB, 0.28 + 0.26 * noise(x * 2.4, y * 2.4, z * 2.4)), 0.05, 1.5);
        /* وجوه المقطع عند المستوى الأوسط */
        const cn = section(NU, [-0.32, -0.3], [0.5, 0.3], -0.004, 0.022, 0.012, 0xc9b6ff, 0x7a5ae0, 0x6243c4);
        const ca = section((x, y, z) => { const h = HO(x, y, z), n = NU(x, y, z); return max(h + 0.062, 0.022 - n, x - 0.09 - 0.05 * cos(y * 9)); }, [-0.5, -0.34], [0.2, 0.34], -0.006, 0.02, 0.01, 0xffc460, 0xffa52e, 0xf28f18);
        const cm = section((x, y, z) => max(HO(x, y, z), -HO(x, y, z) - 0.044, x - 0.54), [-0.54, -0.38], [0.58, 0.38], -0.004, 0.018, 0.4, 0xbfdff0, 0xbfdff0, 0xbfdff0);
        c = { head: U.merge([head, cm]), acro: U.merge([acro, ca]), nuc: U.merge([nuc, cn]) };
      }
      return { head: c.head.clone(), acro: c.acro.clone(), nuc: c.nuc.clone() };
    };
  })();
  /* القطعة الوسطى: التفاف حلزوني حول محور، والجهة الأمامية مفتوحة في جزء منها */
  function midGeo(K) {
    const n = LOW ? 84 : 168, m = LOW ? 12 : 22, L = 1.2, P = [], C0 = [], I = [], a = lin(0xff8a5c), b = lin(0x9c2f1c), k = new THREE.Color();
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      const u = i / n, x = 0.53 + L * u, an = j / m * 2 * PI, h = 0.5 + 0.5 * cos(an + u * 2 * PI * 13), e = sst(0, 0.05, u) * sst(1, 0.96, u), r = (0.124 + 0.026 * Math.pow(h, 0.6) * e) * (1 - 0.16 * u);
      P.push(x, cos(an) * r, sin(an) * r); k.copy(b).lerp(a, cl(0.15 + 0.85 * h, 0, 1)); C0.push(k.r, k.g, k.b);
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = i * (m + 1) + j, r = q + m + 1; I.push(q, q + 1, r, r, q + 1, r + 1); }
    /* وجه المقطع: محور فاتح بين حزامين */
    const g = geom(P, null, C0, I), Q = [], N = [], C1 = [], J = [], y = [-0.115, -0.05, -0.05, 0.05, 0.05, 0.115], cc = [b, a, lin(0x7ce0c8), lin(0x7ce0c8), a, b];
    for (let i = 0; i <= 10; i++) { const u = i / 10; y.forEach((v, j) => { Q.push(0.53 + L * u, v * (1 - 0.16 * u), -0.004); N.push(0, 0, 1); C1.push(cc[j].r, cc[j].g, cc[j].b); }); if (i) [0, 2, 4].forEach(j => { const q = (i - 1) * 6 + j, w = q + 6; J.push(q, w, q + 1, q + 1, w, w + 1); }); }
    return U.merge([g, geom(Q, N, C1, J)]);
  }
  /* ذيل متموج: محور يتحرك بموجة تسري من القطعة الوسطى إلى الطرف، وتحسب أنابيبه في كل إطار (نحو ألف رأس) */
  function rig(pts, n, amp, waves) {
    const cu = curve(pts), P = cu.getSpacedPoints(n), X = new Float32Array(n + 1), Y = new Float32Array(n + 1), Z = new Float32Array(n + 1), TX = new Float32Array(n + 1), TY = new Float32Array(n + 1), NB = P.map((p, i) => { const a = P[max(0, i - 1)], b = P[min(n, i + 1)], l = hypot(b.x - a.x, b.y - a.y) || 1; return [-(b.y - a.y) / l, (b.x - a.x) / l]; }), tubes = [];
    const R = {
      step(t) {
        for (let i = 0; i <= n; i++) { const u = i / n, w = amp * sst(0, 0.35, u) * (0.55 + 0.6 * u) * sin(u * waves * 2 * PI - t); X[i] = P[i].x + NB[i][0] * w; Y[i] = P[i].y + NB[i][1] * w; Z[i] = P[i].z; }
        for (let i = 0; i <= n; i++) { const a = max(0, i - 1), b = min(n, i + 1), x = X[b] - X[a], y = Y[b] - Y[a], l = hypot(x, y) || 1; TX[i] = x / l; TY[i] = y / l; }
        tubes.forEach(q => {
          const p = q.g.attributes.position.array, o = q.g.attributes.normal.array; let k = 0;
          for (let i = q.i0; i <= q.i1; i++) for (let j = 0; j <= q.m; j++) { const c = q.cs[j], s = q.sn[j], r = q.r[i - q.i0], x = -TY[i] * c, y = TX[i] * c; o[k] = x; o[k + 1] = y; o[k + 2] = s; p[k] = X[i] + x * r; p[k + 1] = Y[i] + y * r; p[k + 2] = Z[i] + s * r; k += 3; }
          q.g.attributes.position.needsUpdate = q.g.attributes.normal.needsUpdate = true;
        });
      },
      tube(rf, m, tone, u0, u1, open) {
        const i0 = Math.round((u0 || 0) * n), i1 = Math.round((u1 === undefined ? 1 : u1) * n), nr = i1 - i0 + 1, nv = nr * (m + 1), col = new Float32Array(nv * 3), I = [], C = new THREE.Color(), r = [];
        for (let i = 0; i < nr; i++) { const u = (i + i0) / n; r.push(rf(u)); for (let j = 0; j <= m; j++) { tone(C, u, j / m * 2 * PI); C.toArray(col, (i * (m + 1) + j) * 3); } }
        for (let i = 0; i < nr - 1; i++) for (let j = 0; j < m; j++) { const u = (i + i0 + 0.5) / n, a = (j + 0.5) / m * 2 * PI; if (open && open(u, a)) continue; const q = i * (m + 1) + j, w = q + m + 1; I.push(q, q + 1, w, w, q + 1, w + 1); }
        const g = geom(new Float32Array(nv * 3), new Float32Array(nv * 3), col, I); tubes.push({ g, r, i0, i1, m, cs: Array.from({ length: m + 1 }, (_, j) => cos(j / m * 2 * PI)), sn: Array.from({ length: m + 1 }, (_, j) => sin(j / m * 2 * PI)) }); return g;
      },
      at: u => { const i = Math.round(u * n); return [X[i], Y[i], Z[i]]; }
    };
    return R;
  }
  /* ذيل كامل: خيط داخلي وطبقة ليفية مفتوحة قرب بدايتها */
  function flagellum(K, pts, amp, waves, fine) {
    const n = K.seg(fine ? 190 : 110), r = rig(pts, n, amp, waves), a = lin(0x7ce0c8), b = lin(0x1c7a72), s1 = lin(0x4fb7e6), s2 = lin(0x1d5f96);
    const core = r.tube(u => 0.052 * (u > 0.72 ? mix(1, 0.32, sst(0.72, 1, u)) : 1) * sst(1.0001, 0.985, u) + 1e-4, LOW ? 6 : 9, (C, u, an) => C.copy(b).lerp(a, 0.5 + 0.5 * cos(an * 4)));
    const sheath = r.tube(u => 0.098 * mix(1, 0.6, u / 0.74) * (1 + (fine ? 0.05 : 0) * sin(u * 2 * PI * 46)), LOW ? 8 : 14, (C, u) => C.copy(s2).lerp(s1, 0.6 + 0.4 * sin(u * 2 * PI * 46)), 0, 0.74, (u, an) => fine && u > 0.12 && u < 0.34 && an > 0.45 && an < PI - 0.45);
    r.step(1.2); return { core, sheath, step: r.step, at: r.at };
  }
  /* حيوان منوي مبسط مدمج في هندسة واحدة (للمشاهد التي يظهر فيها أكثر من واحد) */
  function smallSperm(K, pts, amp, waves) {
    const f = rig(pts, LOW ? 26 : 44, amp, waves), t1 = lin(0x4fb7e6), t2 = lin(0x2a78b4), tail = f.tube(u => mix(0.07, 0.018, u), LOW ? 5 : 7, (C, u) => C.copy(t1).lerp(t2, u)); f.step(1);
    const hA = lin(0x7fb2d6), hB = lin(0xffb63d), hd = tint(U.moved(new THREE.SphereGeometry(1, LOW ? 12 : 20, LOW ? 9 : 14), null, null, [0.5, 0.33, 0.215]), (C, ao, x) => C.copy(hB).lerp(hA, sst(-0.16, -0.04, x)));
    const mA = lin(0xff8a5c), mB = lin(0xa8402a), md = tint(U.moved(new THREE.CylinderGeometry(0.085, 0.13, 1.25, LOW ? 6 : 10, 14, true), [1.06, 0, 0], [0, 0, -PI / 2]), (C, ao, x, y) => C.copy(mB).lerp(mA, 0.5 + 0.5 * sin(x * 30 + y * 12)));
    return { body: U.merge([hd, md]), tail, step: f.step };
  }

  /* ---- البويضة: طبقة خارجية ثم غشاء ثم سيتوبلازم في وعاء مفتوح من الأمام، نصف القطر = 1 ---- */
  const SCOOP = ell(-0.02, 0.01, 1.06, 0.83, 0.81, 0.66), wob = (x, y, z) => 0.012 * sin(x * 4 + 1) * sin(y * 5 + z * 3);
  function ooGeo(cell, pal) {
    const p = pal || [0xe59a48, 0x8f4a1c, 0xffc878, 0xd77f36, 0xffd796], a = lin(p[0]), b = lin(p[1]), c = lin(p[2]), d = lin(p[3]), e = lin(p[4]);
    const F = (x, y, z) => hypot(x, y, z) - 1 + wob(x, y, z), g = net((x, y, z) => smax(F(x, y, z), -SCOOP(x, y, z), 0.05), [-1.08, -1.08, -1.08], [1.08, 1.08, 0.75], cell, (C, ao, x, y, z) => {
      if (SCOOP(x, y, z) < 0.03) { const q = noise(x * 1.8, y * 1.8, z * 1.8), r = -F(x, y, z); C.copy(d).lerp(c, cl(0.55 + 0.45 * q, 0, 1)); C.lerp(b, 0.45 * (1 - cl(0.2 + ao, 0, 1))); C.lerp(e, sst(0.05, 0.02, r)); } else C.copy(b).lerp(a, cl(0.1 + ao, 0, 1));
    }, 0.2, 1.5);
    return U.merge([g, tint(section(F, [-1.05, -1.05], [1.05, 1.05], -0.004, 0.045, 0.035, p[4], p[2], p[3]), (C, ao, x, y) => { const q = 0.5 + 0.5 * sin(x * 31 + 3 * sin(y * 17)) * sin(y * 29 + 3 * sin(x * 13)); C.copy(d).lerp(c, 0.25 + 0.6 * q).lerp(b, 0.35 * sst(0.55, 0.95, hypot(x, y))).lerp(e, sst(0.06, 0.02, -F(x, y, 0))); })]);
  }
  function zonaGeo(cell, zc) {
    const F = (x, y, z) => { const r = hypot(x, y, z); return max(r - 1.25, 1.1 - r); }, a = lin(0x7fc3d6), b = lin(0x2c6d84), c = lin(0xa5dcea);
    const g = net((x, y, z) => { const d = F(x, y, z); return d > 0.3 ? d : smax(d, z - zc - 0.03 * sin(Math.atan2(y, x) * 5), 0.03); }, [-1.32, -1.32, -1.32], [1.32, 1.32, zc + 0.12], cell, (C, ao, x, y, z) => { if (z > zc - 0.06) C.copy(c); else C.copy(b).lerp(a, cl(0.1 + ao, 0, 1)); }, 0.12, 1.5);
    return U.merge([g, section(F, [-1.3, -1.3], [1.3, 1.3], -0.004, 0.05, 0.02, 0x6fb9cc, 0xa5dcea, 0x92d0e0)]);
  }
  /* حبيبات السيتوبلازم على قاع الوعاء */
  const grains = (n, seed, K) => { const R = K.rng(seed), L = []; for (let i = 0; i < n * 3 && L.length < n; i++) { const a = R() * 6.283, r = 0.24 + 0.56 * sqrt(R()), x = cos(a) * r, y = sin(a) * r, z = 1.06 - 0.66 * sqrt(max(0, 1 - Math.pow((x + 0.02) / 0.83, 2) - Math.pow((y - 0.01) / 0.81, 2))); if (hypot(x, y, z) > 0.95) continue; L.push({ p: [x, y, z + 0.004], s: 0.018 + 0.03 * R(), c: [0xffb765, 0xfff2d0, 0xe98b4a, 0xffd486][i % 4] }); } return L; };
  /* كروموسوم من كروماتيدين، وعصا من كروماتيد واحد */
  const arm = (K, s) => U.tubeGeo(K, [[s * 0.2, 0.5], [s * 0.1, 0.22], [s * 0.055, 0.02], [s * 0.1, -0.22], [s * 0.22, -0.46]], 0.1, U.bothEnds(0.35, 0.35), 16, 9);
  const white = g => { g.deleteAttribute('uv'); return tint(g, C => C.setScalar(1)); };
  const dyad = K => U.merge([white(arm(K, 1)), white(arm(K, -1))]), rod = K => white(U.tubeGeo(K, [[0.07, 0.5], [-0.04, 0.2], [-0.06, -0.05], [0.09, -0.46]], 0.1, U.bothEnds(0.35, 0.35), 16, 9));
  /* سهم منحن بين مرحلتين */
  const arrow = (K, a, b, w, r) => { const m = [(a[0] + b[0]) / 2 + (w || 0), (a[1] + b[1]) / 2, 0.02], c = curve([a, m, b]), T = c.getTangentAt(0.97), e = c.getPointAt(0.84), q = K.alignY([T.x, T.y, T.z]), t = U.tubeGeo(K, [a, [mix(a[0], m[0], 0.7), mix(a[1], m[1], 0.7), 0.01], [e.x, e.y, e.z]], r || 0.02, x => 0.55 + 0.45 * x, 14, 8), h = U.moved(new THREE.ConeGeometry((r || 0.02) * 3, (r || 0.02) * 6.5, LOW ? 10 : 18), [mix(e.x, b[0], 0.45), mix(e.y, b[1], 0.45), 0.02], q); t.deleteAttribute('uv'); h.deleteAttribute('uv'); return U.merge([t, h]); };
  /* تقسيم سطح متصل إلى جزأين فوق y=h وتحته بلا فجوة */
  function splitY(g, h) {
    const p = g.attributes.position.array, ix = g.index.array, I = [[], []]; for (let i = 0; i < ix.length; i += 3) { const y = (p[ix[i] * 3 + 1] + p[ix[i + 1] * 3 + 1] + p[ix[i + 2] * 3 + 1]) / 3; I[y < h ? 1 : 0].push(ix[i], ix[i + 1], ix[i + 2]); }
    return I.map(t => { const m = new Map(), A = [[], [], []], J = []; t.forEach(v => { let q = m.get(v); if (q === undefined) { q = A[0].length / 3; m.set(v, q); ['position', 'normal', 'color'].forEach((n, k) => { const a = g.attributes[n].array; A[k].push(a[v * 3], a[v * 3 + 1], a[v * 3 + 2]); }); } J.push(q); }); return geom(A[0], A[1], A[2], J); });
  }
  /* كيس غشائي مفتوح من الأمام: جسم دوراني حول المحور z له سطح خارجي وحافة مدورة وسطح داخلي */
  function sac(K, c, r, th, zc, sq, ho, hi, lo, rim) {
    const n = LOW ? 26 : 44, m = K.seg(96), P = [], N = [], C0 = [], I = [], a = lin(ho), b = lin(hi), d = lin(lo), e = lin(rim), C = new THREE.Color(), f1 = Math.acos(-zc * sq / r), ri = r - th, f2 = Math.acos(-zc * sq / ri), pr = [], rr = LOW ? 4 : 7, rm = r - th / 2;
    for (let i = 0; i <= n; i++) pr.push([r * sin(f1 * i / n), -r * cos(f1 * i / n), 0]);
    for (let i = 1; i < rr; i++) { const q = PI * i / rr, f = (f1 + f2) / 2; pr.push([rm * sin(f) + th / 2 * cos(q), -rm * cos(f) + th * 0.5 * sin(q), 2]); }
    for (let i = n; i >= 0; i--) pr.push([ri * sin(f2 * i / n), -ri * cos(f2 * i / n), 1]);
    pr.forEach(q => { for (let j = 0; j <= m; j++) { const an = j / m * 2 * PI, w = 1 + 0.012 * sin(an * 3 + 1) + 0.008 * sin(an * 7 + q[1] * 4), x = q[0] * cos(an) * w, y = q[0] * sin(an) * w, z = q[1] / sq; P.push(c[0] + x, c[1] + y, z);
      const u = cl((q[1] / r + 1) * 0.75, 0, 1), v = 0.05 * sin(x * 13 + 3 * sin(y * 7)) * sin(y * 11 + 2 * sin(x * 9)); if (q[2] === 2) C.copy(e); else C.copy(d).lerp(q[2] ? b : a, cl(0.42 + 0.58 * u + v, 0, 1)); C0.push(C.r, C.g, C.b); } });
    for (let i = 0; i < pr.length - 1; i++) for (let j = 0; j < m; j++) { const q = i * (m + 1) + j, w = q + m + 1; I.push(q, q + 1, w, w, q + 1, w + 1); }
    const g = geom(P, null, C0, I), nn = g.attributes.normal; for (let i = 0; i < pr.length; i++) { const p = i * (m + 1), q = p + m, x = nn.getX(p) + nn.getX(q), y = nn.getY(p) + nn.getY(q), z = nn.getZ(p) + nn.getZ(q), l = hypot(x, y, z) || 1; nn.setXYZ(p, x / l, y / l, z / l); nn.setXYZ(q, x / l, y / l, z / l); } return g;
  }

  /* =================================================================
   * 5-1 الحيوان المنوي والبويضة (ص 131–133)
   * ================================================================= */
  const EX1 = { order: [], axis: [0, 1, 0], gap: 0.03, fixed: ['egg', 'head', 'tail', 'ovary', 'luteum', 'oocyte', 'primary', 'm1', 'm2', 'mature', 'zygote'],
    out: { follicle: [0, 1, 0], cyto: [-1, 0.35, 0], chrom: [1, 0.5, 0], polar: [1, 1, 0], acro: [-1, -0.3, 0], nucleus: [-0.3, -1, 0], mid: [0.2, -1, 0], fiber: [1, -0.6, 0] } };
  D('b22_5_1', {
    name: 'الحيوان المنوي والبويضة', chapter: 5, lesson: '5-1', sourcePage: 131, explode: EX1,
    alt: 'مجسم للخليتين الجنسيتين: بويضة مفتوحة يظهر فيها السيتوبلازم والكروموسومات والجسم القطبي وتحيط بها خلايا الحوصلة، وحيوان منوي مكبر برأس مفتوح تظهر فيه النواة والجسم القمعي ثم القطعة الوسطى والذيل المتموج، ثم مراحل تكوين كل منهما بالانقسام المنصف. الحجمان غير متناسبين، والذيل مختصر الطول.'
  }, (K, B) => {
    const sc = scenes(B, 'home'), R = K.rng(7), H = ['home'], SP = ['sperm'], OV = ['ovary'], SG = ['sg'], OG = ['og'], T = (g, t, a, o) => tag(K, g, t, a, o);
    const head = K.part(B, 'head', 'الرأس', 131, 'مقدمة الحيوان المنوي، طوله في الشكل 5-2 نحو 5μm، وفيه النواة والجسم القمعي.', [-1, 0, 0], 0.4);
    const acro = K.part(B, 'acro', 'الجسم القمعي', 131, 'يظهر في مقدمة رأس الحيوان المنوي كما في الشكل 5-2.', [-1, 0, 0], 0.4);
    const nucl = K.part(B, 'nucleus', 'النواة', 131, 'توجد في رأس الحيوان المنوي كما في الشكل 5-2.', [0, -1, 0], 0.4);
    const mid = K.part(B, 'mid', 'القطعة الوسطى', 131, 'منطقة وسطى بين الرأس والذيل، طولها في الشكل 5-2 نحو 6μm.', [0, -1, 0], 0.4);
    const tail = K.part(B, 'tail', 'الذيل', 131, 'الحيوان المنوي خلية سوطية لها ذيل طوله في الشكل 5-2 نحو 55μm، وقد اختصر طوله هنا.', [1, 0, 0], 0.4);
    const fiber = K.part(B, 'fiber', 'الطبقة الليفية للذيل', 131, 'طبقة تحيط بالذيل كما في الشكل 5-2، فتحت هنا قرب بدايتها ليظهر ما بداخلها.', [1, 0, 0], 0.4);
    const egg = K.part(B, 'egg', 'البويضة', 132, 'خلية ناضجة تنمو من خلية بيضية أولية، وعادة ما تنمو واحدة كل 28 يوما.', [0, 1, 0], 0.4);
    const cyto = K.part(B, 'cyto', 'السيتوبلازم', 133, 'انقسامه غير متساو، فينتقل معظم سيتوبلازم الخلية الأم إلى الخلية الكبيرة التي تصبح البويضة.', [-1, 0, 0], 0.4);
    const chrom = K.part(B, 'chrom', 'الكروموسومات', 133, 'تنفصل في أثناء الانقسام المنصف. العدد هنا للتوضيح فقط.', [1, 0, 0], 0.4);
    const polar = K.part(B, 'polar', 'الجسم القطبي', 133, 'الخلية الصغيرة الناتجة عن الانقسام غير المتساوي للسيتوبلازم، وهو يتحلل.', [1, 1, 0], 0.4);
    const foll = K.part(B, 'follicle', 'الحوصلة', 132, 'تحيط بالبويضة الناضجة وتوفر لها الحماية والغذاء.', [0, 1, 0], 0.4);

    /* ---- البويضة وخلايا الحوصلة ---- */
    const ET = { p: [0.02, 0.62, 0], s: 0.66 }, EH = {}, eg = (part, s, T0) => place(sc.add(part, s), T0);
    const gOo = ooGeo(LOW ? 0.05 : 0.05), gZo = zonaGeo(LOW ? 0.06 : 0.055, 0.34);
    EH.z = eg(egg, H, ET); K.add(EH.z, gZo, vcm(K, 0x2c5a68, { r: 0.3 }));
    EH.c = eg(cyto, H, ET); K.add(EH.c, gOo, vcm(K, 0x7a4a20, { r: 0.5 }));
    const gr = instC(K, EH.c, lump(K, LOW ? 6 : 10, LOW ? 5 : 7, 2, 0), vcm(K, 0x6a4020, { r: 0.35 }), grains(LOW ? 50 : 110, 5, K)); void gr;
    EH.p = eg(polar, H, ET); K.add(EH.p, tint(U.moved(K.organic(new THREE.SphereGeometry(1, K.seg(30), K.seg(22)), 0.05, 3, 4), [0.755, 0.79, 0.33], [0, 0, 0.8], [0.12, 0.2, 0.15]), two(0x9ad06a, 0x3f6e22)), vcm(K, 0x3a5a20));
    EH.k = eg(chrom, H, ET); const gD = dyad(K), gR = rod(K), cMat = () => vcm(K, 0x4a2a70, { r: 0.3 });
    const CP = [[-0.13, 0.1, 0.35, 0xe8537a], [0.12, 0.12, 0.2, 0x7a5ae8], [-0.06, -0.14, -0.4, 0x7a5ae8], [0.15, -0.1, 0.9, 0xe8537a]];
    instC(K, EH.k, gD, cMat(), CP.map(c => ({ p: [c[0], c[1], 0.49], r: [0, 0.15, c[2]], s: 0.23, c: c[3] })));
    EH.f = eg(foll, H, ET);
    const fc = [], pc = [0xec8fa6, 0xdd6f92, 0xf2a596, 0xcf7ab0]; [[LOW ? 130 : 210, 1.36, 0.135], [LOW ? 130 : 262, 1.55, 0.13]].forEach((q, l) => fib(q[0]).forEach((v, i) => { const j = 0.94 + 0.12 * R(), r = q[1] * (0.985 + 0.03 * R()); if (v[2] * r > 0.31 + 0.05 * sin(i) - 0.1 * l) return; fc.push({ p: [v[0] * r, v[1] * r, v[2] * r], q: K.alignY(v), s: [q[2] * j, q[2] * 1.2 * j, q[2] * j], c: pc[(i * 7 + l) % 4] }); }));
    instC(K, EH.f, lump(K, LOW ? 8 : 12, LOW ? 5 : 8, 3, 0.1), vcm(K, 0x7a3a50, { r: 0.45 }), fc);

    /* ---- الحيوان المنوي في مشهدين: مع البويضة، ثم منفردا مكبرا ---- */
    const gM = midGeo(K), tails = [];
    const sperm = (s, T0, pts, amp, wv, sp) => {
      const g = spermHead(), q = {}; [['h', head, g.head, 0x2a4a68, { r: 0.32, double: true }], ['a', acro, g.acro, 0x6a4210, { r: 0.36 }], ['n', nucl, g.nuc, 0x3a2a80, { r: 0.34 }], ['m', mid, gM, 0x6a2a1a, { r: 0.38 }]].forEach(e => { q[e[0]] = eg(e[1], s, T0); K.add(q[e[0]], e[2], vcm(K, e[3], e[4])); });
      const f = flagellum(K, pts, amp, wv, true); q.t = eg(tail, s, T0); q.f = eg(fiber, s, T0); K.add(q.t, f.core, vcm(K, 0x1a5a50, { r: 0.35 })).frustumCulled = false; K.add(q.f, f.sheath, vcm(K, 0x1a4a70, { r: 0.4, double: true })).frustumCulled = false;
      tails.push({ s: s[0], f, sp }); return Object.assign(q, { fl: f });
    };
    const HS = sperm(H, { p: [-0.86, -0.98, 0], r: [0, 0, 0.1], s: 0.66 }, [[1.68, 0], [2.0, 0], [2.5, 0.05], [3.0, 0.0], [3.5, -0.1], [3.9, -0.1]], 0.2, 1.5, 3.2);
    const BS = sperm(SP, { p: [-0.62, 1.08, 0], r: [0, 0, -0.5], s: 1.12 }, [[1.68, 0], [1.9, 0], [2.2, -0.12], [2.25, -0.5], [1.75, -0.78], [1.2, -0.86], [0.85, -1.12], [1.0, -1.5], [1.5, -1.68], [2.05, -1.72]], 0.075, 2.6, 3.2);

    /* ---- نمو الحوصلة في مقطع تخطيطي من المبيض (الشكل 5-4) ---- */
    const ov = K.part(B, 'ovary', 'المبيض', 132, 'حجمه حجم بذرة اللوز، ويوجد داخله خلايا بيضية غير ناضجة.', [0, 0, -1], 0.4), lut = K.part(B, 'luteum', 'الجسم الأصفر', 132, 'ما يتبقى من الحوصلة بعد تمزقها، ويفرز البروجستيرون وقليلا من الإستروجين.', [1, -1, 0], 0.4);
    const ooc = K.part(B, 'oocyte', 'الخلية البيضية الأولية', 132, 'خلية تناسلية أنثوية غير مكتملة النمو، تنتج في المبيضين.', [-1, 0, 0], 0.4);
    const FL = [[-0.12, -1.06, 0.1], [-0.42, -0.86, 0.12], [-0.64, -0.46, 0.17], [-0.62, 0.06, 0.23], [-0.4, 0.62, 0.29], [0.16, 0.93, 0.33]], RU = [0.66, 0.26, 0.25], CL = [0.34, -0.52, 0.36];
    const oS = sc.add(ov, OV), fS = sc.add(foll, OV), lS = sc.add(lut, OV), cS = sc.add(ooc, OV), eS = sc.add(egg, OV);
    const cav = (x, y, z) => { let d = 9; for (const f of FL) d = min(d, hypot(x - f[0], y - f[1], z - 0.02) - f[2]); d = min(d, hypot(x - RU[0], y - RU[1], z - 0.02) - RU[2], hypot(x - CL[0], y - CL[1], z - 0.02) - CL[2]); return smin(d, rc([0.7, 0.28, 0.02], [1.15, 0.36, 0.05], 0.13, 0.2)(x, y, z), 0.05); };
    const ovO = (x, y, z) => ell(0, 0, -0.05, 1.0, 1.42, 0.62)(x, y, z) + 0.02 * sin(x * 5 + 1) * sin(y * 4);
    const vA = lin(0xe9b0a2), vB = lin(0x7f3d44), vC = lin(0xe5a493), vD = lin(0xb8635f), vE = lin(0xf0c0ac);
    K.add(oS, defer(() => net((x, y, z) => { const o = ovO(x, y, z); return o > 0.3 ? o : smax(smax(o, z - 0.02 - 0.012 * noise(x, y, 0), 0.05), -cav(x, y, z) + 0.0, 0.02); }, [-1.1, -1.5, -0.72], [1.1, 1.5, 0.1], 0.047, (C, ao, x, y, z) => { if (z > -0.04) { const n = sin(x * 17 + 3 * sin(y * 6)) * sin(y * 13 + 3 * sin(x * 7)); C.copy(vC).lerp(vD, 0.4 + 0.4 * n).lerp(vE, sst(0.09, 0.04, -ovO(x, y, z))); } else C.copy(vB).lerp(vA, cl(0.1 + ao, 0, 1)); }, 0.14, 1.45)), vcm(K, 0x6a3a38, { r: 0.5 }));
    /* جدار الحوصلات: قشرة خلوية متعرجة من الداخل، والناضجة بتجويف */
    const wallT = i => max(0.042, 0.2 * FL[i][2]), fA = lin(0xf08aa8), fB = lin(0x7a2348), fC = lin(0xffd0d8), fw = (x, y, z) => 0.012 * sin(x * 34 + 2 * sin(y * 21)) * sin(y * 31 + z * 27);
    const folF = (x, y, z) => { let d = 9; for (let i = 0; i < FL.length; i++) { const f = FL[i], r = hypot(x - f[0], y - f[1], z - 0.02); d = min(d, max(r - f[2] + 0.006, f[2] - wallT(i) - r)); if (i > 3) d = smin(d, hypot(x - f[0] + 0.45 * f[2], y - f[1] + 0.3 * f[2], z + 0.02) - 0.34 * f[2], 0.04); } const r = hypot(x - RU[0], y - RU[1], z - 0.02); d = min(d, smax(max(r - 0.244, 0.19 - r), -rc([0.7, 0.28, 0.02], [1.15, 0.36, 0.05], 0.12, 0.16)(x, y, z), 0.02)); return max(d + fw(x, y, z), z - 0.075); };
    K.add(fS, defer(() => net(folF, [-0.86, -1.2, -0.36], [0.98, 1.32, 0.12], 0.029, (C, ao, x, y, z) => { if (z > 0.055) C.copy(fC).lerp(fA, 0.4 + 0.3 * noise(x * 3, y * 3, 1)); else C.copy(fB).lerp(fA, cl(0.1 + ao, 0, 1)); }, 0.07, 1.05)), vcm(K, 0x7a3a50, { r: 0.42 }));
    const occ = FL.map((f, i) => { const r = i < 4 ? f[2] * 0.52 : f[2] * 0.3, o = i > 3 ? [-0.45 * f[2], -0.3 * f[2], 0.05] : [0, 0, 0.02]; return { p: [f[0] + o[0], f[1] + o[1], o[2]], s: r, c: 0xffd48f }; });
    instC(K, cS, lump(K, K.seg(28), K.seg(20), 3, 0.03), vcm(K, 0x7a4a20, { r: 0.36 }), occ); instC(K, cS, lump(K, K.seg(16), K.seg(12), 3, 0), vcm(K, 0x3a2a80), occ.map(o => ({ p: [o.p[0], o.p[1], o.p[2] + o.s * 0.78], s: o.s * 0.36, c: 0x8b6cff })));
    const lA = lin(0xffbc14), lB = lin(0x94500a), lC = lin(0xffd450), clR = (x, y) => { const a = Math.atan2(y - CL[1], x - CL[0]); return 0.03 * sin(a * 7 + 0.6) + 0.018 * sin(a * 13); };
    K.add(lS, defer(() => net((x, y, z) => { const r = hypot(x - CL[0], y - CL[1], z - 0.02), w = clR(x, y); return smax(smax(r - 0.35 - 0.3 * w, 0.13 + 1.6 * w - hypot(x - CL[0], y - CL[1], (z - 0.1) * 1.4), 0.04), z - 0.08 - 0.02 * sin(x * 21) * sin(y * 19), 0.03); }, [CL[0] - 0.42, CL[1] - 0.42, -0.4], [CL[0] + 0.42, CL[1] + 0.42, 0.14], LOW ? 0.034 : 0.026, (C, ao, x, y, z) => { C.copy(lB).lerp(lA, cl(0.08 + ao, 0, 1)); if (z > 0.05) C.lerp(lC, 0.25 + 0.3 * noise(x * 4, y * 4, 2)); }, 0.07, 1.4)), vcm(K, 0x7a5a10, { r: 0.45 }));
    const rel = new THREE.Group(); eS.add(rel); const ec = fib(LOW ? 26 : 44).map((v, i) => ({ p: [v[0] * 1.12, v[1] * 1.12, v[2] * 1.12], s: 0.3, c: pc[i % 4] })).filter(q => q.p[2] < 0.75); rel.scale.setScalar(0.115);
    instC(K, rel, lump(K, 10, 8, 3, 0.05), vcm(K, 0x6a3a48), ec.concat([{ p: [0, 0, 0.1], s: 1, c: 0xffd48f }]));

    /* ---- تكوين الأمشاج بالانقسام المنصف (الشكل 5-5) ---- */
    const prim = K.part(B, 'primary', 'خلية منوية أولية', 133, 'خلية ينتج عنها الحيوانات المنوية، ويبدأ إنتاجها في مرحلة البلوغ.', [0, 1, 0], 0.4), m1 = K.part(B, 'm1', 'المرحلة الأولى من الانقسام المنصف', 133, 'تنفصل فيها الكروموسومات. وفي الأنثى ينقسم السيتوبلازم انقساما غير متساو.', [0, 1, 0], 0.4), m2 = K.part(B, 'm2', 'المرحلة الثانية من الانقسام المنصف', 133, 'لا تتم في الأنثى إلا عند إخصاب البويضة.', [0, -1, 0], 0.4);
    const mat = K.part(B, 'mature', 'خلايا منوية ناضجة', 133, 'ينتج الانقسام المنصف أربعة حيوانات منوية.', [0, -1, 0], 0.4), zyg = K.part(B, 'zygote', 'اللاقحة (الزيجوت)', 133, 'تنتج عند إخصاب البويضة في المرحلة الثانية من الانقسام المنصف.', [0, -1, 0], 0.4);
    /* خلية مفتوحة من الأمام بلون محايد يلون لكل نسخة */
    const gC = defer(() => net((x, y, z) => smax(hypot(x, y, z) - 1 + wob(x, y, z), -SCOOP(x, y, z), 0.06), [-1.08, -1.08, -1.08], [1.08, 1.08, 0.75], LOW ? 0.085 : 0.088, (C, ao, x, y, z) => { const r = hypot(x, y, z); if (SCOOP(x, y, z) < 0.03) C.setScalar(cl(0.62 + 0.12 * noise(x * 2, y * 2, z * 2) + 0.45 * sst(0.93, 0.99, r), 0, 1.1)); else C.setScalar(0.25 + 0.55 * cl(ao, 0, 1)); }, 0.2, 1.3));
    const cellI = (g, L) => instC(K, g, gC, vcm(K, 0x4a4a50, { r: 0.45 }), L.map(q => ({ p: q.p, s: q.r, c: q.c })));
    const BL = 0x4fb4dc, W4 = [-0.87, -0.3, 0.3, 0.87], blue = 0x4f63e8, red = 0xe8407a;
    const gG = [{ p: [0, 1.36, 0], r: 0.44, c: BL }], g1 = [-0.56, 0.56].map(x => ({ p: [x, 0.4, 0], r: 0.33, c: BL, m: gG[0] })), g2 = W4.map((x, i) => ({ p: [x, -0.42, 0], r: 0.235, c: BL, m: g1[i >> 1] }));
    const ia = cellI(sc.add(prim, SG), gG), ib = cellI(sc.add(m1, SG), g1), ic = cellI(sc.add(m2, SG), g2); void ia;
    /* الكروموسومات: زوجان متماثلان ثم كروموسومان ثم كروماتيدان */
    const kD = [], kR = []; [[-0.2, 0.16, 0.2, red], [0.02, 0.2, -0.1, blue], [-0.02, -0.18, 0.3, blue], [0.22, -0.16, -0.2, red]].forEach(c => kD.push({ h: gG[0], o: c }));
    g1.forEach((h, i) => { kD.push({ h, o: [-0.16, 0.12, 0.2, i ? blue : red] }, { h, o: [0.16, -0.1, -0.2, i ? red : blue] }); }); g2.forEach((h, i) => { kR.push({ h, o: [-0.16, 0.1, 0.3, i > 1 ? blue : red] }, { h, o: [0.17, -0.08, -0.2, i > 1 ? red : blue] }); });
    const kSet = L => L.map(q => ({ p: [q.h.p[0] + q.o[0] * q.h.r, q.h.p[1] + q.o[1] * q.h.r, q.h.p[2] + 0.56 * q.h.r], r: [0, 0, q.o[2]], s: 0.36 * q.h.r * (q.k || 1), c: q.o[3] }));
    const kg = sc.add(chrom, SG), iD = instC(K, kg, gD, cMat(), kSet(kD)), iR = instC(K, kg, gR, cMat(), kSet(kR));
    const ar = (part, s, L) => { const g = sc.add(part, s), gm = U.merge(L.map(a => arrow(K, a[0], a[1], a[2]))); return K.add(g, tint(gm, C => C.copy(lin(0xe9c46a))), vcm(K, 0x6a5010, { r: 0.5 })); };
    ar(m1, SG, [[[-0.26, 0.95], [-0.44, 0.76], -0.03], [[0.26, 0.95], [0.44, 0.76], 0.03]]); ar(m2, SG, [[[-0.68, 0.06], [-0.8, -0.15], -0.02], [[-0.44, 0.06], [-0.34, -0.15], 0.02], [[0.44, 0.06], [0.34, -0.15], -0.02], [[0.68, 0.06], [0.8, -0.15], 0.02]]);
    const sm = smallSperm(K, [[1.66, 0], [2.2, 0], [2.9, 0], [3.6, 0], [4.2, 0]], 0.2, 1.4), sL = W4.map(x => ({ p: [x, -0.95, 0.02], r: [0, 0.5, -PI / 2], s: 0.215 })), sT = [], sg = sc.add(mat, SG);
    sT.push(K.inst(sg, sm.body, vcm(K, 0x4a4a50, { r: 0.36 }), sL), K.inst(sg, sm.tail, vcm(K, 0x1a4a70), sL)); sT.forEach(m => { m.frustumCulled = false; });
    /* تكوين البويضة: خلية كبيرة وجسم قطبي في كل مرحلة */
    const YE = 0xf7ac5a, PK = 0x9ad06a, o0 = { p: [-0.1, 1.24, 0], r: 0.52, c: YE }, o1 = { p: [-0.1, 0.02, 0], r: 0.5, c: YE, m: o0 }, p1 = { p: [0.66, 0.2, 0.05], r: 0.17, c: PK, m: o0, v: [0.28, 1.36] }, o2 = { p: [-0.1, -1.24, 0], r: 0.5, c: YE, m: o1 }, p2 = { p: [0.66, -1.06, 0.05], r: 0.16, c: PK, m: o1, v: [0.3, 0.1] };
    const jo = sc.add(ooc, OG); cellI(jo, [o0]); const j1 = cellI(sc.add(egg, OG), [o1]), j2 = cellI(sc.add(zyg, OG), [o2]), jp = cellI(sc.add(polar, OG), [p1, p2]);
    const qD = [], qR = []; [[-0.22, 0.16, 0.2, red], [0.0, 0.2, -0.1, blue], [-0.04, -0.18, 0.3, blue], [0.2, -0.16, -0.2, red]].forEach(c => qD.push({ h: o0, o: c })); qD.push({ h: o1, o: [-0.12, 0.12, 0.2, red] }, { h: o1, o: [0.12, -0.08, -0.2, blue] }, { h: p1, o: [-0.18, 0.12, 0.2, blue] }, { h: p1, o: [0.18, -0.1, -0.2, red] });
    qR.push({ h: o2, o: [-0.2, 0.14, 0.2, red] }, { h: o2, o: [-0.08, -0.16, -0.2, blue] }, { h: o2, o: [0.1, 0.16, 0.1, 0x18b89a] }, { h: o2, o: [0.22, -0.12, -0.3, 0x18b89a] }, { h: p2, o: [-0.16, 0.1, 0.2, red] }, { h: p2, o: [0.18, -0.1, -0.2, blue] });
    const kh = sc.add(chrom, OG), hD = instC(K, kh, gD, cMat(), kSet(qD)), hR = instC(K, kh, gR, cMat(), kSet(qR));
    ar(m1, OG, [[[-0.1, 0.68], [-0.1, 0.54], 0], [[0.3, 0.82], [0.56, 0.44], 0.08]]); ar(m2, OG, [[[-0.1, -0.52], [-0.1, -0.71], 0], [[0.3, -0.38], [0.56, -0.83], 0.08]]);
    const wL = [{ p: [-0.92, 0.0, 0.1], r: [0, PI, 0], s: 0.2 }], wg = sc.add(mat, OG), wS = [K.inst(wg, sm.body, vcm(K, 0x4a4a50, { r: 0.36 }), wL), K.inst(wg, sm.tail, vcm(K, 0x1a4a70), wL)]; wS.forEach(m => { m.frustumCulled = false; });

    /* ---- التسميات: ما يظهر متأخرا في خطوته تنتظر تسميته ظهوره ---- */
    let el = 60, seen = 0; const late = s => () => el >= s, LT = [2.2, 2.3, 4, 5.6, 6.1];
    T(EH.f.parent, 'الحوصلة', via(EH.f, [-1.12, 1.08, 0.2])); T(EH.z.parent, 'البويضة', via(EH.z, [-1.16, 0.1, 0.34])); T(EH.c.parent, 'السيتوبلازم', via(EH.c, [-0.5, -0.42, 0.72])); T(EH.k.parent, 'الكروموسومات', via(EH.k, [0.15, 0.1, 0.52])); T(EH.p.parent, 'الجسم القطبي', via(EH.p, [0.75, 0.79, 0.52]));
    T(HS.h.parent, 'الرأس', via(HS.h, [-0.05, -0.3, 0.04])); T(HS.m.parent, 'القطعة الوسطى', via(HS.m, [1.1, 0, 0.14])); T(HS.t.parent, 'الذيل', via(HS.t, HS.fl.at(0.86)));
    T(BS.h.parent, 'الرأس (5μm)', via(BS.h, [0.3, 0.26, 0.04])); T(BS.a.parent, 'الجسم القمعي', via(BS.a, [-0.38, 0.06, 0.07])); T(BS.n.parent, 'النواة', via(BS.n, [0.12, -0.08, 0.13])); T(BS.m.parent, 'القطعة الوسطى (6μm)', via(BS.m, [1.0, 0.04, 0.14])); T(BS.f.parent, 'الطبقة الليفية للذيل', via(BS.f, BS.fl.at(0.5).map((v, i) => v + (i === 2 ? 0.11 : 0)))); T(BS.t.parent, 'الذيل (55μm)', via(BS.t, BS.fl.at(0.88)));
    T(oS, 'المبيض', [-0.86, -0.3, 0.02]); T(fS, 'الحوصلة', [0.44, 1.02, 0.08]); T(lS, 'الجسم الأصفر', [0.56, -0.62, 0.09]); T(cS, 'الخلية البيضية الأولية', [occ[3].p[0], occ[3].p[1], 0.13]); T(eS, 'البويضة', [1.22, 0.4, 0.12]);
    T(ia.parent, 'خلية منوية أولية', [-0.36, 1.42, 0.26]); T(ib.parent, 'المرحلة الأولى من الانقسام المنصف', [0.8, 0.46, 0.23], late(2.2)); T(ic.parent, 'المرحلة الثانية من الانقسام المنصف', [-1.02, -0.4, 0.19], late(4)); T(sg, 'خلايا منوية ناضجة', [0.87, -0.98, 0.08], late(5.6)); T(kg, 'الكروموسومات', [0.1, 1.29, 0.27]);
    T(kh, 'الكروموسومات', [-0.2, 1.33, 0.32]); T(j1.parent, 'البويضة', [-0.5, -0.12, 0.29], late(2.3)); T(j2.parent, 'اللاقحة (الزيجوت)', [-0.48, -1.4, 0.3], late(6.1)); T(jp.parent, 'الجسم القطبي', [0.72, 0.24, 0.17], late(2.3)); T(wg, 'حيوان منوي', [-0.96, 0.02, 0.14], late(4));
    T(jo, 'الخلية البيضية الأولية', [0.24, 1.5, 0.31]);

    /* ================= الحركة والخطوات ================= */
    B.root.rotation.set(0.04, 0.08, 0);
    const fr = framer(B); let step = -1, last = null, t0 = 0;
    /* خلية ابنة تخرج من موضع أمها إلى موضعها */
    const born = (q, k) => { const e = ease(k), m = q.m, v = q.v || m.p; return { p: [mix(v[0], q.p[0], e), mix(v[1], q.p[1], e), mix(-0.12, q.p[2], e)], r: q.r * mix(0.35, 1, e) * sst(0, 0.06, k) }; };
    const show = (im, L, st) => L.forEach((q, i) => { const b = st.get(q); U.setInst(im, i, b.p, null, b.r); });
    const chr = (im, L, st) => L.forEach((q, i) => { const h = st.get(q.h) || q.h; U.setInst(im, i, [h.p[0] + q.o[0] * h.r, h.p[1] + q.o[1] * h.r, h.p[2] + 0.56 * h.r], [0, 0, q.o[2]], 0.36 * h.r); });
    const pose = (t, e0) => {
      el = e0; const lv = LT.filter(s => el >= s).length; if (lv !== seen) { seen = lv; sc.mute(); }
      tails.forEach(q => { if (q.s === sc.now) q.f.step(t * q.sp); });
      if (sc.now === 'sg') {
        const st = new Map([[gG[0], gG[0]]]); g1.forEach(q => st.set(q, born(q, cl((el - 0.8) / 1.5, 0, 1)))); g2.forEach(q => st.set(q, born(q, cl((el - 2.6) / 1.5, 0, 1)))); show(ib, g1, st); show(ic, g2, st); chr(iD, kD, st); chr(iR, kR, st);
        const k = ease(cl((el - 4.3) / 1.4, 0, 1)); sm.step(t * 4); sL.forEach((q, i) => sT.forEach(m => U.setInst(m, i, [q.p[0], mix(-0.5, q.p[1], k), q.p[2]], [0, 0.5 + 0.2 * sin(t * 0.8 + i), -PI / 2 + 0.05 * sin(t + i * 2)], q.s * k)));
      } else if (sc.now === 'og') {
        const st = new Map([[o0, o0]]), a = cl((el - 0.8) / 1.6, 0, 1), b = cl((el - 4.6) / 1.6, 0, 1); [o1, p1].forEach(q => st.set(q, born(q, a))); [o2, p2].forEach(q => st.set(q, born(q, b))); show(j1, [o1], st); show(j2, [o2], st);
        /* الجسمان القطبيان يتحللان: ينكمشان قليلا بعد تكونهما */
        [p1, p2].forEach((q, i) => { const s = st.get(q), w = 1 - 0.22 * sst(i ? 7 : 3.5, i ? 11 : 9, el); st.set(q, { p: s.p, r: s.r * w }); }); show(jp, [p1, p2], st); chr(hD, qD, st); chr(hR, qR, st);
        const k = ease(cl((el - 2.6) / 1.6, 0, 1)); sm.step(t * 4); wS.forEach(m => U.setInst(m, 0, [mix(-1.5, -0.68, k), 0.02, 0.1], [0, PI, 0.06 * sin(t * 2)], 0.2 * sst(0, 0.15, k)));
      } else if (sc.now === 'ovary') { const k = (el * 0.16) % 1, e = ease(cl(k * 1.7, 0, 1)); rel.position.set(mix(0.66, 1.2, e), mix(0.27, 0.4, e) + 0.015 * sin(t * 2), 0.06); rel.rotation.z = -0.8 * e; rel.scale.setScalar(0.115 * sst(0, 0.08, k) * sst(1, 0.95, k)); }
    };
    const MAP = ['sperm', 'sperm', 'sperm', 'home', 'ovary', 'sg', 'og'];
    const SPN = ['head', 'acro', 'nucleus', 'mid', 'tail', 'fiber'], EGN = ['egg', 'cyto', 'chrom', 'polar', 'follicle'];
    const NAMES = { '-1': ['follicle', 'egg', 'cyto', 'chrom', 'polar', 'head', 'mid', 'tail'], 0: ['head', 'mid', 'tail'], 1: ['head', 'acro', 'nucleus'], 2: ['mid', 'tail', 'fiber'], 3: EGN, 4: ['ovary', 'follicle', 'luteum', 'oocyte', 'egg'], 5: ['primary', 'm1', 'm2', 'mature', 'chrom'], 6: ['oocyte', 'egg', 'polar', 'zygote', 'chrom', 'mature'] };
    const FIT = { home: [[0, 0.04, 0], 1.85], sperm: [[0.12, -0.02, 0], 1.95], ovary: [[0.08, 0, 0], 1.75], sg: [[0, 0.0, 0], 2.0], og: [[-0.05, 0, 0], 2.0] }, VIEW = { 1: [[-0.55, 1.06, 0], 0.82], 2: [[0.3, -0.12, 0], 1.75], 3: [[0.02, 0.62, 0], 1.45] };
    const go = (i, a) => {
      step = i; const act = a || 'all'; sc.set(MAP[i] || (act !== 'all' ? sc.of(act) : 'home')); t0 = last === null ? 0 : last; el = last === null ? 60 : 0; seen = LT.filter(s => el >= s).length;
      const n = i >= 0 ? NAMES[i] : NAMES[{ home: -1, sperm: 1, ovary: 4, sg: 5, og: 6 }[sc.now]]; B.parts.forEach(p => { p.userData.mute = n.indexOf(p.userData.key) < 0 && p.userData.key !== act; });
      sc.mute(); const v = VIEW[i] || FIT[sc.now]; fr.go(v[0], v[1] * (LOW ? 0.83 : 1)); if (!B.upd || last === null) pose(1.2, B.upd ? 0 : 60);
    };
    K.idle(B, t => { last = t; pose(t, t - t0 || 0); fr.tick(t); });
    B.root.userData.onActive5 = k => { if (step < 0) go(-1, k); };
    K.views(B, {
      xray: ['follicle', 'egg', 'head', 'fiber'],
      cutaway: { parts: ['egg', 'cyto', 'follicle', 'polar', 'head', 'acro', 'nucleus', 'mid'], normal: [0, 0, -1], point: [0, 0, 0.0] },
      steps: [
        { caption: 'الحيوان المنوي خلية سوطية تتكون من رأس ومنطقة وسطى وذيل.', sourcePage: 131, parts: SPN },
        { caption: 'في رأس الحيوان المنوي النواة، ويظهر الجسم القمعي في مقدمته.', sourcePage: 131, parts: ['head', 'acro', 'nucleus', 'mid'] },
        { caption: 'القطعة الوسطى طولها نحو 6μm، والذيل نحو 55μm وتحيط به طبقة ليفية. ويزود السكر الذي تفرزه الحوصلة المنوية الحيوانات المنوية بالطاقة.', sourcePage: 131, parts: ['mid', 'tail', 'fiber', 'head', 'acro', 'nucleus'] },
        { caption: 'تحاط البويضة الناضجة بحوصلة توفر لها الحماية والغذاء، وعادة ما تنمو خلية بيضية واحدة كل 28 يوما.', sourcePage: 132, parts: EGN, hide: SPN },
        { caption: 'تنضج خلال كل دورة حيض حوصلة واحدة تنتج عنها بويضة ناضجة، ثم تتمزق الحوصلة وتتحرر البويضة، ويشكل ما تبقى من الحوصلة الجسم الأصفر.', sourcePage: 132, parts: ['ovary', 'follicle', 'luteum', 'oocyte', 'egg'] },
        { caption: 'تكوين الحيوانات المنوية: تمر الخلية المنوية الأولية بمرحلتي الانقسام المنصف، فتنتج أربعة حيوانات منوية.', sourcePage: 133, parts: ['primary', 'm1', 'm2', 'mature', 'chrom'] },
        { caption: 'تكوين البويضة: ينقسم السيتوبلازم انقساما غير متساو فتنتج بويضة كبيرة وجسم قطبي يتحلل، ولا تتم المرحلة الثانية إلا عند إخصاب البويضة.', sourcePage: 133, parts: ['oocyte', 'egg', 'polar', 'zygote', 'm1', 'm2', 'chrom', 'mature'] }
      ],
      onStep: i => go(i)
    });
    go(-1);
  });

  /* =================================================================
   * 5-2 الأغشية الجنينية والمشيمة ومراحل النمو (ص 136–142)
   * ================================================================= */
  const EX2 = { order: [], axis: [0, 1, 0], gap: 0.03, fixed: ['chorion', 'fluid', 'uart', 'uvein', 'fcap', 'o2', 'nut', 'waste', 'rbc', 'sperm', 'acro', 'snuc', 'zona', 'plasm', 'enuc', 'zygote', 'morula', 'blast', 'icm', 'endo', 'uterus'],
    out: { amnion: [0.3, -1, 0], embryo: [1, -0.5, 0], yolk: [-1, 0.4, 0], allant: [1, 0.35, 0], cord: [-1, -0.6, 0], pfetal: [0, 0, 1], villi: [-0.6, 1, 0], pmat: [0, 1, 0], mart: [-0.6, 1, 0], mvein: [0.7, 1, 0] } };
  D('b22_5_2', {
    name: 'الأغشية الجنينية والمشيمة', chapter: 5, lesson: '5-2', sourcePage: 138, explode: EX2,
    alt: 'مجسم تخطيطي للجنين داخل الأغشية الجنينية الأربعة: الكوريوني والرهلي وكيس المح والممبار، ويصله الحبل السري بالمشيمة ذات الجزأين، ثم خطوات الإخصاب والانقسامات والتوتة والكبسولة البلاستولية والانغراس، وتبادل المواد عبر الخملات الكوريونية، ومراحل الحمل الثلاث.'
  }, (K, B) => {
    const sc = scenes(B, 'memb'), R = K.rng(19), ME = ['memb'], EX = ['exch'], FE = ['fert'], CV = ['cleave'], T = (g, t, a, o) => tag(K, g, t, a, o), tmp = new THREE.Color();
    const cho = K.part(B, 'chorion', 'الغشاء الكوريوني', 138, 'يوجد خارج الغشاء الرهلي، ويسهم مع الممبار في تكوين المشيمة.', [0, -1, 0], 0.4);
    const amn = K.part(B, 'amnion', 'الغشاء الرهلي (الأمنيوني)', 138, 'طبقة رقيقة تشكل كيسا يحيط بالجنين.', [0, -1, 0], 0.4);
    const flu = K.part(B, 'fluid', 'السائل الرهلي (الأمنيوني)', 138, 'يحمي الجنين من الصدمات ويعزله عن باقي أجزاء جسم الأم.', [0, 0, 1], 0.4);
    const yol = K.part(B, 'yolk', 'كيس المح', 138, 'لا يحتوي على مح في الإنسان، ولكنه أول موقع لتكوين خلايا الدم الحمراء للجنين.', [-1, 0, 0], 0.4);
    const all = K.part(B, 'allant', 'الممبار', 138, 'يسهم مع الغشاء الكوريوني في تكوين المشيمة.', [1, 0, 0], 0.4);
    const emb = K.part(B, 'embryo', 'الجنين', 138, 'ينمو داخل الرحم محاطا بمجموعة من الأغشية. الشكل هنا تخطيطي مبسط.', [1, 0, 0], 0.4);
    const cor = K.part(B, 'cord', 'الحبل السري', 138, 'أنبوب يربط بين الجنين والأم ويحتوي على الكثير من الأوعية الدموية.', [-1, 0, 0], 0.4);
    const pfe = K.part(B, 'pfetal', 'جزء المشيمة من الجنين', 138, 'أحد سطحي المشيمة، وهو السطح الذي من الجنين.', [0, 0, 1], 0.4);
    const vil = K.part(B, 'villi', 'الخملات الكوريونية', 138, 'امتدادات صغيرة من الغشاء الكوريوني تتكون بعد أسبوعين من الإخصاب، وتنمو في جدار الرحم.', [0, 1, 0], 0.4);
    const pma = K.part(B, 'pmat', 'جزء المشيمة من الأم', 138, 'السطح الآخر للمشيمة، وهو من الأم. ويكتمل نمو المشيمة في الأسبوع العاشر.', [0, 1, 0], 0.4);
    const mar = K.part(B, 'mart', 'شريان دموي للأم', 139, 'يحمل دم الأم إلى منطقة التبادل كما في الشكل 5-10.', [0, 1, 0], 0.4);
    const mve = K.part(B, 'mvein', 'وريد دموي للأم', 139, 'يعيد دم الأم من منطقة التبادل كما في الشكل 5-10.', [0, 1, 0], 0.4);

    /* ---- الأغشية الأربعة والمشيمة (الشكل 5-9): أكياس مفتوحة من الأمام ---- */
    const S = [0, -0.42], AM = [0.12, -0.55], cell = LOW ? 0.036 : 0.036;
    const duo = (ho, hi, lo, rim, f) => { const a = lin(ho), b = lin(hi), c = lin(lo), d = lin(rim); return (C, ao, x, y, z) => { const k = f(x, y, z); C.copy(c).lerp(k ? b : a, cl(0.1 + ao, 0, 1)); if (k === 2) C.copy(d); }; };
    const cG = sc.add(cho, ME), aG = sc.add(amn, ME), fG = sc.add(flu, ME), yG = sc.add(yol, ME), lG = sc.add(all, ME), eG = sc.add(emb, ME), oG = sc.add(cor, ME), pG = sc.add(pfe, ME), vG = sc.add(vil, ME), mG = sc.add(pma, ME), arG = sc.add(mar, ME), veG = sc.add(mve, ME);
    K.add(cG, sac(K, S, 1.25, 0.075, 0.2, 1.12, 0xc8577a, 0xe07a98, 0x5e1c38, 0xf0a0b4), vcm(K, 0x6a2a40, { r: 0.4 }));
    K.add(aG, sac(K, AM, 0.92, 0.05, 0.26, 1.12, 0x3f8fb0, 0x4fa6c4, 0x174258, 0xa8e0ee), vcm(K, 0x1e4a60, { r: 0.3 }));
    const fm = K.add(fG, U.moved(new THREE.SphereGeometry(0.87, K.seg(40), K.seg(28)), [AM[0], AM[1], -0.02], null, [1, 1, 0.62]), U.MM(K, 0x7fd0ec, { op: 0.16, r: 0.1, flatBump: true })); fm.userData.noOcclude = true;
    /* المشيمة: هلال من الأم فيه حيز الدم، تنمو إليه الخملات من الصفيحة الكوريونية */
    const pol = (x, y) => [hypot(x, y - S[1]), Math.atan2(x, y - S[1])], disc = (r0, r1, a1, zb, zf) => (x, y, z) => { const p = pol(x, y); return max(p[0] - r1, r0 - p[0], (abs(p[1]) - a1) * 1.4, zb - z, z - zf); };
    const mO = (x, y, z) => { const p = pol(x, y), q = p[1] / 0.86, zz = (z + 0.18) / 0.62; return smax(smax(p[0] - 1.86 + 0.24 * q * q + 0.02 * sin(p[1] * 16) + 0.1 * zz * zz, 1.245 - p[0], 0.05), (hypot(q, zz * 0.9) - 1) * 0.8, 0.1); };
    const mH = (x, y, z) => { const p = pol(x, y); return smax(smax(p[0] - 1.63 + 0.16 * p[1] * p[1] + 0.022 * sin(p[1] * 19), 1.2 - p[0], 0.03), max((abs(p[1]) - 0.68) * 1.3, -0.4 - z), 0.06); };
    const mA = lin(0xb03a48), mB = lin(0x4c0f1e), mC = lin(0xd9808a), mD = lin(0xb4545f), mE = lin(0x7e1626);
    K.add(mG, net((x, y, z) => { const o = mO(x, y, z); return o > 0.3 ? o : smax(smax(o, z - 0.16, 0.03), -mH(x, y, z), 0.03); }, [-1.5, 0.2, -0.86], [1.5, 1.52, 0.24], cell * 1.2, (C, ao, x, y, z) => { if (mH(x, y, z) < 0.03) C.copy(mB).lerp(mE, cl(0.2 + ao, 0, 1)); else if (z > 0.1) { const n = sin(x * 19 + 3 * sin(y * 9)) * sin(y * 17 + 3 * sin(x * 8)); C.copy(mD).lerp(mC, 0.5 + 0.5 * n); } else C.copy(mB).lerp(mA, cl(0.1 + ao, 0, 1)); }, 0.12, 1.45), vcm(K, 0x5a1a26, { r: 0.45 }));
    K.add(pG, net((x, y, z) => { const p = pol(x, y); return smax(max(abs(p[0] - 1.275) - 0.04, (abs(p[1]) - 0.76) * 1.2), max(z - 0.19, -0.46 - z), 0.04); }, [-1.0, 0.36, -0.52], [1.0, 0.96, 0.24], cell * 1.05, two(0xf5a3b8, 0x8a2f52), 0.08, 1.5), vcm(K, 0x7a3a50));
    const trees = [], ptP = (a, r, z) => [r * sin(a), S[1] + r * cos(a), z];
    (LOW ? [-0.56, -0.28, 0, 0.28, 0.56] : [-0.58, -0.35, -0.12, 0.12, 0.35, 0.58]).forEach((a, i) => { const z0 = -0.02 - 0.1 * (i % 2), h = 0.29 - 0.05 * abs(a), j = 0.03 * (R() - 0.5); trees.push([ptP(a, 1.28, z0), ptP(a + j, 1.28 + h * 0.5, z0), 0.046, 0.034]); [[-0.075, 0.95, 0.05], [0.07, 1, -0.03], [-0.01, 1.08, 0.08], [0.1, 0.66, 0.08], [-0.1, 0.62, -0.04]].forEach((b, n) => { const r0 = n > 2 ? 0.28 : 0.5; trees.push([ptP(a + j, 1.28 + h * r0, z0), ptP(a + j + b[0], 1.28 + h * b[1], z0 + b[2]), 0.027, 0.03]); }); });
    const tf = trees.map(q => rc(q[0], q[1], q[2], q[3])), tB = trees.map(q => [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2, (q[0][2] + q[1][2]) / 2, 0.13]);
    K.add(vG, net((x, y, z) => { let d = 9; for (let i = 0; i < tf.length; i++) { const b = tB[i], e = hypot(x - b[0], y - b[1], z - b[2]) - b[3]; if (e < d + 0.03) d = smin(d, e > 0.15 ? e : tf[i](x, y, z), 0.022); } return d; }, [-1.0, 0.3, -0.24], [1.0, 1.24, 0.12], LOW ? 0.025 : 0.02, two(0xff8fa6, 0x9c2440), 0.05, 1.0), vcm(K, 0x7a2a40, { r: 0.38 }));
    const uT = (p, r, c, c2, n, m, f) => { const g = U.tubeGeo(K, p, r, f || null, n || 40, m || 10); g.deleteAttribute('uv'); const a = lin(c); void c2; return tint(g, C => C.copy(a)); };
    const coil = (a0, a1, n, w) => Array.from({ length: n * 6 + 1 }, (_, i) => { const u = i / (n * 6), q = mix(a0, a1, u); return ptP(q + w * sin(u * n * 2 * PI) * (1 - u * 0.3), mix(1.98, 1.6, u), 0.1 + 0.03 * cos(u * n * 2 * PI)); });
    K.add(arG, U.merge([-0.42, 0.06].map(a => uT(coil(a, a + 0.05, 3, 0.035), 0.036, 0xe0303a, 0, 60, 10))), vcm(K, 0x6a1010, { r: 0.3 })); K.add(veG, U.merge([-0.16, 0.38].map(a => uT(coil(a, a - 0.03, 1, 0.02), 0.045, 0x3f6be0, 0, 30, 10))), vcm(K, 0x102a6a, { r: 0.3 }));
    /* الجنين: شكل تخطيطي منحن أملس */
    const E0 = uni(0.09, ell(-0.08, 0.36, 0, 0.23, 0.25, 0.2), ell(-0.23, 0.23, 0, 0.12, 0.14, 0.13), rc([0.04, 0.28, 0], [0.2, 0.06, 0], 0.17, 0.18), rc([0.2, 0.06, 0], [0.2, -0.2, 0], 0.18, 0.15), rc([0.2, -0.2, 0], [0.04, -0.4, 0], 0.15, 0.09), rc([0.04, -0.4, 0], [-0.14, -0.4, 0], 0.09, 0.055), rc([-0.14, -0.4, 0], [-0.2, -0.27, 0], 0.055, 0.03), ell(0.01, -0.03, 0, 0.18, 0.18, 0.16));
    const E1 = uni(0.035, E0, rc([0.12, 0.03, 0.14], [-0.03, -0.05, 0.19], 0.055, 0.045), rc([0.12, -0.22, 0.12], [-0.02, -0.29, 0.16], 0.05, 0.042), rc([0.12, 0.03, -0.14], [-0.03, -0.05, -0.19], 0.055, 0.045), rc([0.12, -0.22, -0.12], [-0.02, -0.29, -0.16], 0.05, 0.042));
    const eA = lin(0xe28a66), eB = lin(0x7a2c26), back = (x, y) => { const a = Math.atan2(y + 0.05, x + 0.12); return x > 0.12 && y < 0.3 ? sin(a * 22) * sst(0.22, 0.32, x + 0.12 * sst(-0.1, -0.4, y)) : 0; };
    const eT = place(eG, { p: [0.2, -0.6, 0.12], r: [0, -0.18, 0], s: 1.08 }), eg = net((x, y, z) => E1(x, y, z) - 0.008 * back(x, y), [-0.42, -0.56, -0.28], [0.46, 0.68, 0.28], LOW ? 0.036 : 0.026, (C, ao, x, y, z) => { C.copy(eB).lerp(eA, cl(0.1 + ao, 0, 1)); C.lerp(eB, 0.25 * max(0, -back(x, y))); C.lerp(tmp.setRGB(0.05, 0.05, 0.1), 0.85 * sst(0.045, 0.03, hypot(x + 0.2, y - 0.33)) * (z > 0 ? 1 : 0)); }, 0.09, 1.05);
    K.add(eT, eg, vcm(K, 0x7a4438, { r: 0.45 }));
    /* الحبل السري: وريد وشريانان ملتفة على أنبوب */
    const cordG = (pts, r, n, tw) => { const cu = curve(pts), N = LOW ? 40 : 80, hel = (ph, q) => { const L = []; for (let i = 0; i <= N; i++) { const t = i / N, p = cu.getPointAt(t), g = cu.getTangentAt(t), a = ph + t * tw * 2 * PI, u = [-g.y, g.x]; const l = hypot(u[0], u[1]) || 1; L.push([p.x + u[0] / l * cos(a) * q, p.y + u[1] / l * cos(a) * q, p.z + sin(a) * q]); } return L; }; return U.merge([uT(pts, r, 0xe9b8a4, 0, n, 12), uT(hel(0, r * 0.62), r * 0.55, 0xe0303a, 0, n, 8), uT(hel(2.3, r * 0.68), r * 0.42, 0x3f6be0, 0, n, 7), uT(hel(4.1, r * 0.68), r * 0.42, 0x3f6be0, 0, n, 7)]); };
    K.add(oG, cordG([[-0.02, 0.84, 0.0], [-0.06, 0.55, 0.06], [-0.24, 0.24, 0.12], [-0.42, -0.12, 0.14], [-0.44, -0.48, 0.16], [-0.24, -0.72, 0.18], [0.06, -0.68, 0.16]], 0.072, 90, 3.4), vcm(K, 0x5a3a38, { r: 0.35 }));
    K.add(yG, U.merge([net(uni(0.05, ell(-0.7, 0.2, 0.05, 0.19, 0.17, 0.16), rc([-0.56, 0.24, 0.05], [-0.2, 0.36, 0.08], 0.032, 0.026)), [-0.96, -0.02, -0.18], [-0.1, 0.46, 0.26], 0.028, (C, ao, x, y, z) => { const v = abs(sin(x * 24 + 3 * sin(y * 13)) * sin(y * 21 + 3 * sin(x * 15))); C.copy(lin(0xa8640c)).lerp(lin(0xffc02a), cl(0.1 + ao, 0, 1)).lerp(tmp.copy(lin(0xd0342c)), 0.75 * sst(0.16, 0.04, v)); }, 0.07, 1.4)]), vcm(K, 0x6a4a10, { r: 0.35 }));
    K.add(lG, net(uni(0.04, ell(0.36, 0.56, 0.05, 0.15, 0.08, 0.08), rc([0.26, 0.54, 0.05], [0.0, 0.42, 0.09], 0.04, 0.032)), [-0.08, 0.34, -0.08], [0.56, 0.7, 0.18], 0.024, two(0x46c98a, 0x135a3a), 0.05, 1.5), vcm(K, 0x1a5a3a, { r: 0.35 }));

    /* ---- منطقة التبادل في المشيمة (الشكل 5-10) ---- */
    const uar = K.part(B, 'uart', 'شرايين سرية', 139, 'أوعية في الحبل السري تنقل من الجنين الفضلات وثاني أكسيد الكربون إلى المشيمة.', [-1, -1, 0], 0.4), uve = K.part(B, 'uvein', 'وريد سري', 139, 'وعاء في الحبل السري ينقل الأكسجين والمواد المغذية إلى الجنين.', [1, -1, 0], 0.4);
    const fca = K.part(B, 'fcap', 'الشعيرات الدموية الجنينية', 139, 'يتم بوساطتها تبادل الأكسجين والمواد المغذية والفضلات.', [0, 0, 1], 0.4);
    const oxy = K.part(B, 'o2', 'الأكسجين', 138, 'ينتقل من الأم إلى الجنين.', [0, 0, 1], 0.4), nut = K.part(B, 'nut', 'المواد المغذية', 138, 'تنتقل من الأم إلى الجنين.', [0, 0, 1], 0.4), was = K.part(B, 'waste', 'الفضلات وثاني أكسيد الكربون', 138, 'تنتقل من الجنين إلى الأم.', [0, 0, 1], 0.4);
    const rbc = K.part(B, 'rbc', 'خلايا الدم', 138, 'لا تنتقل بين الأم والجنين لعدم وجود اتصال بين جهازي الدوران فيهما.', [0, 0, 1], 0.4);
    const xM = sc.add(pma, EX), xP = sc.add(pfe, EX), xV = sc.add(vil, EX), xC = sc.add(fca, EX), xA = sc.add(uar, EX), xU = sc.add(uve, EX), xO = sc.add(oxy, EX), xN = sc.add(nut, EX), xW = sc.add(was, EX), xR = sc.add(rbc, EX), xD = sc.add(cor, EX), xT = sc.add(mar, EX), xE = sc.add(mve, EX);
    const rb = (cx, cy, cz, a, b, c, r) => (x, y, z) => { x = abs(x - cx) - a + r; y = abs(y - cy) - b + r; z = abs(z - cz) - c + r; return hypot(max(x, 0), max(y, 0), max(z, 0)) + min(max(x, y, z), 0) - r; };
    const box = rb(0, 0.42, -0.28, 1.3, 1.15, 0.42, 0.41), hol = rb(0, 0.32, 0.1, 1.06, 0.8, 0.6, 0.42), wv = (x, y, z) => 0.03 * sin(x * 7 + 1) * sin(y * 6 + z * 5);
    const mouth = uni(0.05, rc([-0.72, 0.95, 0.05], [-0.72, 1.8, 0.05], 0.15, 0.15), rc([0.72, 0.95, 0.05], [0.72, 1.8, 0.05], 0.18, 0.18));
    const cavF = (x, y, z) => smin(hol(x, y, z) + wv(x, y, z), mouth(x, y, z), 0.08), wallN = () => net((x, y, z) => { const o = box(x, y, z) + 1.3 * wv(x + 2, y, z); return o > 0.3 ? o : smax(o, -cavF(x, y, z), 0.05); }, [-1.4, -0.84, -0.78], [1.4, 1.68, 0.24], cell * 1.55, (C, ao, x, y, z) => { if (cavF(x, y, z) < 0.05) C.copy(mB).lerp(mE, cl(0.15 + ao, 0, 1)); else if (z > 0.02) { const n = sin(x * 17 + 3 * sin(y * 9)) * sin(y * 15 + 3 * sin(x * 8)); C.copy(mD).lerp(mC, 0.5 + 0.5 * n); } else C.copy(mB).lerp(mA, cl(0.1 + ao, 0, 1)); if (y < -0.47 && z > -0.62) C.lerp(tmp.copy(lin(0x8a2f52)).lerp(lin(0xf5a3b8), cl(0.1 + ao, 0, 1)), 0.9); }, 0.18, 1.4);
    let wsR = null; const ws = i => (wsR || (wsR = splitY(wallN(), -0.47)))[i]; K.add(xM, defer(() => ws(0)), vcm(K, 0x5a1a26, { r: 0.45 })); K.add(xP, defer(() => ws(1)), vcm(K, 0x7a3a50));
    /* ثلاث خملات متفرعة مفتوحة من الأمام، وفي كل طرف عروة شعيرات */
    const TW = [[0, [[0, 0.72, 0.2], [-0.32, 0.36, 0.165], [0.33, 0.42, 0.165]], 0.24], [-0.8, [[-0.86, 0.5, 0.165], [-0.62, 0.0, 0.0]], 0.17], [0.8, [[0.86, 0.52, 0.165], [0.62, 0.0, 0.0]], 0.17]];
    const vs = []; TW.forEach(w => { const top = w[1][0]; vs.push(rc([w[0], -0.6, 0], [mix(w[0], top[0], 0.4), 0.05, 0], w[2], w[2] * 0.9), rc([mix(w[0], top[0], 0.4), 0.05, 0], top, w[2] * 0.9, top[2])); w[1].slice(1).forEach(b => { if (b[2]) vs.push(rc([w[0], -0.12, 0], b, w[2] * 0.7, b[2])); }); });
    const vO = uni(0.06, ...vs), vT = lin(0xf58ba4), vL = lin(0x8a1f40), vI = lin(0xf9bcc4), vJ = lin(0xa8495e), vE = lin(0xffd6dc);
    K.add(xV, defer(() => net((x, y, z) => { const o = vO(x, y, z) + 0.01 * sin(x * 23) * sin(y * 21 + z * 9); return o > 0.3 ? o : smax(smax(o, -o - 0.06, 0.015), max(z - 0.07 - 0.02 * sin(y * 11 + x * 6), -0.62 - y), 0.015); }, [-1.12, -0.66, -0.32], [1.12, 1.0, 0.14], 0.03, (C, ao, x, y, z) => { if (z > 0.055) C.copy(vE); else if (vO(x, y, z) < -0.03) C.copy(vJ).lerp(vI, cl(0.1 + ao, 0, 1)); else C.copy(vL).lerp(vT, cl(0.1 + ao, 0, 1)); }, 0.08, 1.15)), vcm(K, 0x7a2a40, { r: 0.4 }));
    /* العروات: تصعد من الشريان السري (أزرق) وتعود إلى الوريد السري (أحمر) */
    const cb = lin(0x3f6be0), cr = lin(0xe5323c), cm = lin(0x9a3f9a), loops = [], lp = (x0, m, tip, w) => { const p = [[x0 - 0.07, -0.68, 0.02], [x0 - 0.075, -0.25, 0.03]]; if (m) p.push([m[0] - w, m[1], 0.03]); p.push([tip[0] - w, tip[1] - 0.03, 0.03], [tip[0] - w * 0.5, tip[1] + 0.09, 0.04], [tip[0] + w * 0.5, tip[1] + 0.09, 0.04], [tip[0] + w, tip[1] - 0.03, 0.03]); if (m) p.push([m[0] + w, m[1], 0.03]); p.push([x0 + 0.075, -0.25, 0.03], [x0 + 0.07, -0.68, 0.02]); loops.push(curve(p)); };
    lp(0, [0, 0.25], [0, 0.72], 0.085); lp(-0.04, [-0.12, 0.05], [-0.32, 0.36], 0.065); lp(0.04, [0.12, 0.08], [0.33, 0.42], 0.065); lp(-0.8, [-0.83, 0.1], [-0.86, 0.5], 0.075); lp(0.8, [0.83, 0.1], [0.86, 0.52], 0.075);
    const lc = u => tmp.copy(cb).lerp(cm, sst(0.3, 0.5, u)).lerp(cr, sst(0.5, 0.7, u));
    const lG2 = loops.map((c, i) => { const n = LOW ? 40 : 72, m = LOW ? 6 : 10, g = new THREE.TubeGeometry(c, n, i ? 0.03 : 0.036, m, false); g.deleteAttribute('uv'); return tint(g, (C, u) => C.copy(lc(u)), (x, y, z, k) => Math.floor(k / (m + 1)) / n); });
    /* وصلات أفقية دقيقة بين فرعي العروة */
    loops.forEach(c => [0.3, 0.37].forEach((u, i) => { const a = c.getPointAt(u), b = c.getPointAt(1 - u), g = U.tubeGeo(K, [[a.x, a.y, a.z], [(a.x + b.x) / 2, (a.y + b.y) / 2 + 0.05 * (i ? 1 : -1), 0.05], [b.x, b.y, b.z]], 0.016, null, 10, 6); g.deleteAttribute('uv'); lG2.push(tint(g, C => C.copy(cm))); }));
    K.add(xC, defer(() => U.merge(lG2)), vcm(K, 0x4a1a3a, { r: 0.3 }));
    /* جذع الحبل السري أسفل الصفيحة ووعاؤه */
    const cd = lin(0xf0c4ae), cdD = lin(0x8a4a3c); K.add(xD, defer(() => net((x, y, z) => { const r = hypot(x - 0.05 * sin(y * 3), z) - 0.27 - 0.12 * sst(-0.95, -0.7, y) + 0.008 * sin(y * 22); return smax(smax(smax(r, -r - 0.075, 0.02), z - 0.05, 0.02), max(-1.72 - y, y + 0.7), 0.02); }, [-0.48, -1.78, -0.42], [0.48, -0.66, 0.1], 0.036, (C, ao) => C.copy(cdD).lerp(cd, cl(0.1 + ao, 0, 1)), 0.1, 1.15)), vcm(K, 0x6a4438));
    const tw = (ph, n) => Array.from({ length: 13 }, (_, i) => { const u = i / 12, y = mix(-1.76, -0.82, u), a = ph + u * n; return [0.05 * sin(y * 3) + cos(a) * 0.14, y, 0.02 + 0.07 * sin(a)]; });
    const feed = (s, r, c, y) => [-0.8, 0.8].map(x => uT([[s, -0.85, 0.06], [mix(s, x, 0.35), y, 0.06], [mix(s, x, 0.8), y + 0.03, 0.05], [x + (s < 0 ? -0.07 : 0.07), -0.62, 0.03]], r, c, 0, 24, 8));
    const aP1 = tw(2.6, 2.4), aP2 = tw(4.4, 2.0), vP = tw(-0.4, 1.6);
    K.add(xA, defer(() => U.merge([uT(aP1.concat([[-0.12, -0.78, 0.05], [-0.07, -0.66, 0.02]]), 0.055, 0x3f6be0, 0, 50, 10), uT(aP2.concat([[-0.16, -0.8, 0.05], [-0.1, -0.7, 0.02]]), 0.055, 0x3f6be0, 0, 50, 10), ...feed(-0.09, 0.03, 0x3f6be0, -0.74)])), vcm(K, 0x102a6a, { r: 0.3 }));
    K.add(xU, defer(() => U.merge([uT(vP.concat([[0.12, -0.78, 0.06], [0.07, -0.66, 0.02]]), 0.078, 0xe5323c, 0, 50, 12), ...feed(0.09, 0.034, 0xe5323c, -0.66)])), vcm(K, 0x6a1010, { r: 0.3 }));
    /* وعاءا الأم يفتحان في الحيز بين الخملات */
    const mv = (x, c, r, s) => { const g = defer(() => net((X, Y, Z) => { const d = hypot(X - x, Z - 0.05) - r + 0.01 * sin(Y * 14 * s); return smax(smax(smax(d, -d - 0.08, 0.02), max(1.06 - Y, Y - 1.76), 0.03), Z - 0.15, 0.03); }, [x - r - 0.1, 0.95, -0.22], [x + r + 0.1, 1.82, 0.2], 0.034, two(c[0], c[1]), 0.08, 1.2)); return g; };
    K.add(xT, mv(-0.72, [0xe5323c, 0x6a0c14], 0.2, 1), vcm(K, 0x6a1010, { r: 0.32 })); K.add(xE, mv(0.72, [0x4a78ea, 0x142a6e], 0.23, 0.6), vcm(K, 0x102a6a, { r: 0.32 }));
    const nR = LOW ? 14 : 24, nM = LOW ? 10 : 18, disk = (() => { const g = new THREE.LatheGeometry([[0.001, 0.12], [0.35, 0.16], [0.7, 0.3], [0.93, 0.2], [1, 0], [0.93, -0.2], [0.7, -0.3], [0.35, -0.16], [0.001, -0.12]].reverse().map(p => new THREE.Vector2(p[0], p[1])), LOW ? 9 : 14); g.computeVertexNormals(); return white(g); })();
    const zero = (n, c) => Array.from({ length: n }, () => ({ p: [0, 0, 0], s: 1e-4, c })), iB = instC(K, xR, disk, vcm(K, 0x5a1015, { r: 0.32 }), zero(nR, 0xe23a40).concat(zero(nR, 0xb03468)));
    const ball = lump(K, LOW ? 9 : 14, LOW ? 7 : 10, 2, 0), iO = instC(K, xO, ball, vcm(K, 0x1a5a70, { r: 0.25 }), zero(nM, 0x38c8ff)), iN = instC(K, xN, lump(K, 8, 6, 2, 0.15), vcm(K, 0x6a5010, { r: 0.3 }), zero(nM, 0xffc52e)), iW = instC(K, xW, lump(K, 8, 6, 5, 0.12), vcm(K, 0x3a4a20, { r: 0.3 }), zero(nM * 2, 0x8fbf4a)); [iB, iO, iN, iW].forEach(m => { m.userData.noOcclude = true; });
    /* مساران: من شريان الأم إلى جدار الخملة ثم العروة فالوريد السري، والعكس للفضلات */
    const tips = [[-0.0, 0.72, 0.2], [-0.32, 0.36, 0.165], [0.33, 0.42, 0.165], [-0.86, 0.5, 0.165], [0.86, 0.52, 0.165]];
    const inP = tips.map((q, i) => { const c = loops[i], s = q[0] > 0.2 ? 1 : -1; return curve([[-0.72, 1.7, 0.08], [-0.72, 1.12, 0.12], [mix(-0.72, q[0], 0.6), 0.98, 0.16], [q[0] + s * 0.06, q[1] + q[2] + 0.06, 0.13], ...[0.52, 0.6, 0.72, 0.85, 0.97].map(u => { const p = c.getPointAt(u); return [p.x, p.y, p.z + 0.04]; }), [0.12, -0.8, 0.1], [0.14, -1.2, 0.12], [0.12, -1.7, 0.1]]); });
    const outP = tips.map((q, i) => { const c = loops[i]; return curve([[-0.14, -1.7, 0.12], [-0.1, -1.2, 0.12], [-0.12, -0.8, 0.1], ...[0.03, 0.15, 0.28, 0.4, 0.47].map(u => { const p = c.getPointAt(u); return [p.x, p.y, p.z + 0.04]; }), [q[0] + 0.05, q[1] + q[2] + 0.07, 0.13], [mix(0.72, q[0], 0.5), 0.98, 0.16], [0.72, 1.14, 0.12], [0.72, 1.7, 0.08]]); });
    const maP = [curve([[-0.72, 1.7, 0.08], [-0.72, 1.05, 0.1], [-0.58, 0.55, 0.1], [-0.5, -0.1, 0.05], [-0.4, -0.32, 0.05], [-0.42, 0.0, 0.08], [-0.52, 0.6, 0.1], [-0.2, 1.0, 0.12], [0.4, 0.95, 0.12], [0.72, 1.12, 0.1], [0.72, 1.7, 0.08]]), curve([[-0.72, 1.7, 0.05], [-0.68, 1.0, 0.14], [-0.2, 1.02, 0.1], [0.3, 0.8, 0.1], [0.58, 0.4, 0.08], [0.48, -0.1, 0.05], [0.42, -0.3, 0.06], [0.52, 0.1, 0.08], [0.6, 0.8, 0.12], [0.74, 1.15, 0.1], [0.72, 1.7, 0.08]])];

    /* ---- الإخصاب (الشكل 5-7): بويضة مفتوحة وحيوانات منوية حول طبقتها الخارجية ---- */
    const spe = K.part(B, 'sperm', 'الحيوان المنوي', 136, 'أحادي المجموعة الكروموسومية يحتوي 23 كروموسوما، ويستطيع البقاء في الجهاز التناسلي الأنثوي مدة 48 ساعة.', [-1, 0, 0], 0.4), acr = K.part(B, 'acro', 'الجسم القمعي', 137, 'داخله ليسوسومات تحوي إنزيمات هاضمة تضعف الغشاء البلازمي للبويضة.', [-1, 0, 0], 0.4), snu = K.part(B, 'snuc', 'نواة الحيوان المنوي', 136, 'يتم الإخصاب عندما تندمج مع نواة البويضة.', [-1, 0, 0], 0.4);
    const zon = K.part(B, 'zona', 'الطبقة الخارجية للبويضة', 136, 'تضعفها العديد من الحيوانات المنوية، بينما ينجح حيوان منوي واحد في اختراقها.', [0, 1, 0], 0.4), pls = K.part(B, 'plasm', 'الغشاء البلازمي للبويضة', 137, 'تضعفه إنزيمات الجسم القمعي فيخترقه حيوان منوي واحد، ثم تكون البويضة حاجزا يمنع اختراق غيره.', [0, -1, 0], 0.4), enu = K.part(B, 'enuc', 'نواة البويضة', 136, 'تحتوي 23 كروموسوما، وباندماجها تصبح اللاقحة ثنائية المجموعة وفيها 46 كروموسوما.', [1, 0, 0], 0.4);
    const zyg = K.part(B, 'zygote', 'اللاقحة', 137, 'البويضة المخصبة، وتدخل بعد 30 ساعة من الإخصاب في سلسلة من الانقسامات المتساوية.', [0, 1, 0], 0.4), mor = K.part(B, 'morula', 'التوتة (الموريولا)', 137, 'كرة مصمتة من الخلايا، تدخل الرحم في اليوم الثالث.', [0, 1, 0], 0.4), bla = K.part(B, 'blast', 'الكبسولة البلاستولية', 137, 'كرة مجوفة تتكون في اليوم الخامس، وتنغرس في بطانة الرحم في اليوم السادس.', [0, 1, 0], 0.4), icm = K.part(B, 'icm', 'الكتلة الخلوية الداخلية', 137, 'خلايا تتجمع في أحد قطبي الكبسولة وتكون فيما بعد الجنين، وقد تنقسم فتكون توأما.', [0, 1, 0], 0.4), end = K.part(B, 'endo', 'بطانة الرحم', 137, 'تنغرس فيها الكبسولة البلاستولية في اليوم السادس، ويكتمل الانغراس في اليوم العاشر.', [0, -1, 0], 0.4);
    const ER = 0.98, ET = { p: [0.12, 0, 0], s: ER }, zF = place(sc.add(zon, FE), ET), pF = place(sc.add(pls, FE), ET), zMat = vcm(K, 0x2c5a68, { r: 0.3 });
    K.add(zF, defer(() => zonaGeo(LOW ? 0.055 : 0.05, 0.3)), zMat); K.add(pF, defer(() => ooGeo(0.05)), vcm(K, 0x7a4a20, { r: 0.5 })); instC(K, pF, ball, vcm(K, 0x6a4020, { r: 0.35 }), grains(LOW ? 60 : 130, 9, K));
    const nF = place(sc.add(enu, FE), ET), nuG = (a, b) => { const g = K.organic(new THREE.SphereGeometry(1, K.seg(40), K.seg(28)), 0.03, 3, 2), p = lin(a), q = lin(b); g.deleteAttribute('uv'); return tint(g, (C, ao, x, y, z) => C.copy(q).lerp(p, cl(0.55 + 0.55 * noise(x * 1.6, y * 1.6, z * 1.6), 0, 1))); };
    const eN = K.add(nF, nuG(0xe0608e, 0x8a2250), vcm(K, 0x5a1a3a, { r: 0.3 })), zN = K.add(nF, nuG(0xa06cf0, 0x4a2090), vcm(K, 0x3a1a70, { r: 0.3 })), NP = [0.16, 0.0, 0.52]; eN.scale.setScalar(0.17);
    const hp = spermHead(), HSC = 0.42, hS = new THREE.Group(), hA = new THREE.Group(), hN = new THREE.Group(), spG = sc.add(spe, FE); spG.add(hS); sc.add(acr, FE).add(hA); sc.add(snu, FE).add(hN);
    const hf = rig([[1.66, 0], [2.2, 0], [2.9, 0], [3.6, 0], [4.2, 0]], LOW ? 40 : 70, 0.2, 1.4), hs1 = lin(0x4fb7e6), hs2 = lin(0x2a78b4), hTail = hf.tube(u => mix(0.075, 0.02, u), LOW ? 6 : 10, (C, u) => C.copy(hs1).lerp(hs2, u));
    K.add(hS, U.merge([hp.head, midGeo(K)]), vcm(K, 0x3a3a48, { r: 0.35, double: true })); K.add(hS, hTail, vcm(K, 0x1a4a70)).frustumCulled = false; const aM = K.add(hA, hp.acro, vcm(K, 0x6a4210, { r: 0.36 })), sN = K.add(hN, hp.nuc, vcm(K, 0x2a2a80, { r: 0.32 }));
    const sm = smallSperm(K, [[1.66, 0], [2.2, 0], [2.9, 0], [3.6, 0], [4.2, 0]], 0.22, 1.4), SA = LOW ? [2.35, 1.55, 0.75, -0.75, -1.5, -2.3] : [2.45, 1.95, 1.4, 0.8, 0.2, -0.45, -1.1, -1.7, -2.3], sI = [sm.body, sm.tail].map((g, i) => { const m = K.inst(spG, g, vcm(K, i ? 0x1a4a70 : 0x4a4a50, { r: 0.36 }), SA.map(() => ({ p: [0, 0, 0], s: 0.2 }))); m.frustumCulled = false; return m; });
    const enz = instC(K, hA.parent, ball, vcm(K, 0x6a4210, { r: 0.3 }), zero(LOW ? 10 : 18, 0xffb02e)); enz.userData.noOcclude = true;

    /* ---- من اللاقحة إلى الكبسولة: خلايا متلاصقة تظهر حدودها وأنويتها ---- */
    const gC = defer(() => net((x, y, z) => smax(hypot(x, y, z) - 1 + wob(x, y, z), -SCOOP(x, y, z), 0.06), [-1.08, -1.08, -1.08], [1.08, 1.08, 0.75], 0.075, (C, ao, x, y, z) => { const r = hypot(x, y, z); if (SCOOP(x, y, z) < 0.03) C.copy(lin(0xc96d28)).lerp(lin(0xffb75e), cl(0.55 + 0.4 * noise(x * 2, y * 2, z * 2), 0, 1)).lerp(lin(0xffdba0), sst(0.93, 0.98, r)); else C.copy(lin(0x8f4a1c)).lerp(lin(0xe59a48), cl(0.1 + ao, 0, 1)); }, 0.2, 1.4));
    const zC = sc.add(zyg, CV), iC = K.inst(zC, gC, vcm(K, 0x7a4a20, { r: 0.45 }), zero(8)), iK = K.inst(zC, nuG(0xa06cf0, 0x4a2090), vcm(K, 0x3a1a70, { r: 0.3 }), zero(8)); iC.frustumCulled = iK.frustumCulled = false;
    const zS = K.add(sc.add(zon, CV), new THREE.SphereGeometry(1.36, K.seg(56), K.seg(38)), U.MM(K, 0x8fd6e8, { op: 0.17, r: 0.15, flatBump: true })); zS.userData.noOcclude = true;
    /* مواضع الخلايا وأحجامها عند كل انقسام؛ الخلية i ابنة الخلية i>>1 في المرحلة السابقة */
    const oct = (s, z) => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(q => [q[0] * s, q[1] * s, z]);
    const f8 = oct(0.5, 0.42), b8 = [[0, 0.72, -0.35], [0.72, 0, -0.35], [0, -0.72, -0.35], [-0.72, 0, -0.35]];
    const CL = [[[0, 0, 0, 1.12]], [[-0.56, 0.08, 0, 0.74], [0.56, -0.08, 0, 0.74]], [[-0.55, 0.55, 0.05, 0.62], [-0.52, -0.55, -0.02, 0.62], [0.55, 0.52, -0.02, 0.62], [0.55, -0.55, 0.05, 0.62]], [f8[0], b8[0], f8[3], b8[3], f8[1], b8[1], f8[2], b8[2]].map(p => [p[0], p[1], p[2], 0.5])];
    const vor = (P, x, y, z) => { let a = 9, b = 9, k = 0; for (let i = 0; i < P.length; i++) { const d = hypot(x - P[i][0], y - P[i][1], z - P[i][2]); if (d < a) { b = a; a = d; k = i; } else if (d < b) b = d; } return [a, b - a, k]; };
    const mP = fib(26).map(v => { const j = 0.95 + 0.1 * R(); return [v[0] * 0.78 * j, v[1] * 0.78 * j, v[2] * 0.78 * j]; }).concat(fib(9).map(v => [v[2] * 0.36, v[0] * 0.36, v[1] * 0.36]), [[0, 0, 0]]);
    const vorT = (P, hi, lo, core, nr) => { const a = lin(hi), b = lin(lo), n = lin(core); return (C, ao, x, y, z) => { const q = vor(P, x, y, z); C.copy(b).lerp(a, cl(0.1 + ao, 0, 1)).lerp(b, 0.8 * sst(0.05, 0.015, q[1]));
      if (nr) C.lerp(n, 0.85 * sst(nr, nr * 0.72, q[0])); }; };
    const wedge = (x, y, z) => smax(smax(-x - 0.05, -y - 0.02, 0.03), 0.02 - z, 0.03), mT = vorT(mP, 0xe8923c, 0x6a2a0c, 0x7a4fd8, 0.0), mTc = vorT(mP, 0xffb75e, 0x8a3c10, 0x7a4fd8, 0.15);
    const morF = (x, y, z) => { if (hypot(x, y, z) > 1.45) return hypot(x, y, z) - 1.2; let d = 9; for (let i = 0; i < 26; i++) { const p = mP[i], e = hypot(x - p[0], y - p[1], z - p[2]) - 0.335; if (e < d + 0.05) d = smin(d, e, 0.05); } return smax(min(d, hypot(x, y, z) - 0.72), -wedge(x, y, z), 0.02); };
    K.add(sc.add(mor, ['morula']), defer(() => net(morF, [-1.2, -1.2, -1.2], [1.2, 1.2, 1.2], LOW ? 0.05 : 0.04, (C, ao, x, y, z) => { if (wedge(x, y, z) < 0.03) mTc(C, 0.9, x, y, z); else mT(C, ao, x, y, z); }, 0.12, 1.2)), vcm(K, 0x7a4a20, { r: 0.42 }));
    const bP = fib(72), bT = vorT(bP, 0x55b8c9, 0x12505f, 0x7a4fd8, 0.1), bO = (x, y, z) => { const r = hypot(x, y, z); if (r > 1.35) return r - 1.1; if (r < 0.6) return 0.85 - r; const q = vor(bP, x / r, y / r, z / r); return max(r - 1.02 - 0.045 * sst(0, 0.16, q[1]), 0.88 - 0.03 * sst(0, 0.16, q[1]) - r); };
    const bG = defer(() => net((x, y, z) => { const d = bO(x, y, z); return d > 0.3 ? d : smax(d, z - 0.28, 0.02); }, [-1.12, -1.12, -1.12], [1.12, 1.12, 0.36], 0.036, (C, ao, x, y, z) => { const r = hypot(x, y, z); bT(C, ao, x / r, y / r, z / r); if (z > 0.25) C.lerp(lin(0x9fe0ea), 0.7); }, 0.12, 1.2));
    const iP = [[0, 0.62, 0], [-0.22, 0.66, 0.08], [0.22, 0.67, 0.06], [-0.1, 0.46, 0.12], [0.13, 0.48, 0.1], [-0.32, 0.52, -0.05], [0.33, 0.54, -0.06], [0, 0.66, 0.24], [-0.16, 0.6, -0.22], [0.18, 0.58, -0.22], [0.02, 0.4, -0.1], [-0.17, 0.74, 0.26], [0.18, 0.75, 0.24]], iT = vorT(iP, 0xff8f5e, 0x8c2c14, 0x7a4fd8, 0.0);
    const iG = defer(() => net((x, y, z) => { let d = 9; for (const p of iP) d = smin(d, hypot(x - p[0], y - p[1], z - p[2]) - 0.165, 0.03); return max(d, hypot(x, y, z) - 0.9); }, [-0.56, 0.2, -0.44], [0.56, 0.96, 0.48], LOW ? 0.036 : 0.028, iT, 0.07, 1.3));
    const BT = { blast: { p: [0, 0, 0], s: 1.2 }, impl: { p: [0, 0.1, 0.08], s: 0.6 } }, bk = {};
    ['blast', 'impl'].forEach(s => { bk[s] = [place(sc.add(bla, [s]), BT[s]), place(sc.add(icm, [s]), BT[s])]; if (s === 'impl') bk[s].forEach(g => { g.rotation.z = PI - 0.25; g.updateMatrix(); }); K.add(bk[s][0], bG, bla.userData.m5 || (bla.userData.m5 = vcm(K, 0x1a4a58, { r: 0.4 }))); K.add(bk[s][1], iG, icm.userData.m5 || (icm.userData.m5 = vcm(K, 0x7a3a20, { r: 0.42 }))); });
    /* بطانة الرحم: نسيج بغدد وأوعية، تغوص فيه الكبسولة */
    const enO = rb(0, -0.5, -0.25, 1.35, 0.98, 0.6, 0.4), surf = x => 0.36 + 0.05 * sin(x * 4 + 1) - 0.0, gl = [-1.0, -0.55, 0.62, 1.05].map((x, i) => { const p = []; for (let k = 0; k <= 8; k++) p.push([x + 0.07 * sin(k * 1.7 + i * 2), mix(0.5, -1.0, k / 8), 0.12]); return p.slice(1).map((q, k) => rc(p[k], q, 0.055, 0.055)); }).reduce((a, b) => a.concat(b), []);
    const dent = (x, y, z) => hypot(x, y - 0.1, z - 0.08) - 0.66, glF = (x, y, z) => { let d = 9; for (let i = 0; i < gl.length; i++) d = min(d, gl[i](x, y, z)); return d; }, nA = lin(0xe48a8c), nB = lin(0x7a2230), nC = lin(0xf0b0a4), nD = lin(0xd07c80), nG = lin(0xa03a5a);
    K.add(sc.add(end, ['impl']), defer(() => U.merge([net((x, y, z) => { const o = max(enO(x, y, z), y - surf(x) + 0.03 * sin(z * 7)); return o > 0.3 ? o : smax(smax(o, z - 0.14, 0.04), -min(dent(x, y, z), glF(x, y, z)), 0.03); }, [-1.45, -1.55, -0.9], [1.45, 0.5, 0.22], cell * 1.4, (C, ao, x, y, z) => { if (glF(x, y, z) < 0.03) { C.copy(nB).lerp(nG, cl(ao, 0, 1)); return; } if (z > 0.08) { const n = sin(x * 21 + 3 * sin(y * 11)) * sin(y * 19 + 3 * sin(x * 10)); C.copy(nD).lerp(nC, 0.5 + 0.45 * n).lerp(nA, sst(0.12, 0.05, surf(x) - y)); } else C.copy(nB).lerp(nA, cl(0.1 + ao, 0, 1)); }, 0.14, 1.4),
      uT([[-0.25, -1.45, 0.13], [-0.3, -1.1, 0.15], [-0.18, -0.8, 0.15], [-0.32, -0.62, 0.15], [-0.62, -0.42, 0.15], [-0.78, -0.1, 0.14]], 0.036, 0xe0303a, 0, 50, 9), uT([[0.3, -1.45, 0.13], [0.24, -1.1, 0.15], [0.36, -0.82, 0.15], [0.42, -0.55, 0.15], [0.72, -0.35, 0.15], [0.82, -0.05, 0.14]], 0.04, 0x3f6be0, 0, 50, 9), uT([[-0.18, -0.8, 0.15], [0.0, -0.62, 0.16], [0.2, -0.66, 0.16], [0.36, -0.82, 0.15]], 0.02, 0x9a3f9a, 0, 24, 7)])), vcm(K, 0x6a2a34, { r: 0.46 }));

    /* ---- مراحل الحمل الثلاث: رحم مفتوح ينمو فيه الجنين (تخطيطي) ---- */
    const TR = ['tri'], ute = K.part(B, 'uterus', 'الرحم', 138, 'ينمو الجنين داخل رحم الأم، ويستغرق الحمل 266 يوما تقريبا منذ لحظة الإخصاب.', [0, 1, 0], 0.4);
    const grp = [ute, flu, emb, cor, pma, amn].map(p => { const g = new THREE.Group(); sc.add(p, TR).add(g); return g; });
    const uO = (x, y, z) => ell(0, 0.06, 0, 1.2, 1.4, 0.95)(x, y, z), uI = ell(0, 0.08, 0, 1.0, 1.18, 0.78);
    K.add(grp[0], defer(() => net((x, y, z) => { const o = smin(uO(x, y, z), rc([0, -1.2, 0], [0, -1.55, 0], 0.3, 0.24)(x, y, z), 0.2); return o > 0.3 ? o : smax(smax(o, -smin(uI(x, y, z), rc([0, -1.0, 0], [0, -1.8, 0], 0.05, 0.05)(x, y, z), 0.12), 0.03), max(z - 0.16, -1.62 - y), 0.03); }, [-1.28, -1.7, -1.02], [1.28, 1.52, 0.24], cell * 1.5, (C, ao, x, y, z) => { if (z > 0.11) { const n = sin(x * 13 + y * 25 + 2 * sin(x * 9)); C.copy(lin(0xb84a58)).lerp(lin(0xd9737c), 0.5 + 0.4 * n).lerp(nC, sst(0.07, 0.03, uI(x, y, z))); } else if (uI(x, y, z) < 0.05) C.copy(nB).lerp(nA, cl(0.1 + ao, 0, 1)); else C.copy(lin(0x5a1522)).lerp(lin(0xb84a58), cl(0.1 + ao, 0, 1)); }, 0.18, 1.4)), vcm(K, 0x5a1a26, { r: 0.45 }));
    const aB = (x, y, z) => ell(0, 0.08, 0, 0.965, 1.145, 0.75)(x, y, z), plW = (x, y, z) => { let a = Math.atan2((y - 0.08) / 1.18, x) - 2.3; if (a < -PI) a += 2 * PI; return hypot(a / 0.72, z / 0.62); }, plI = (x, y, z) => { const w = plW(x, y, z), d = aB(x, y, z); return smax(d - 0.02, -d - 0.27 * sqrt(max(0, 1 - w * w)) + 0.02 + 0.3 * max(0, w - 0.97), 0.05); };
    K.add(grp[5], defer(() => net((x, y, z) => { const d = aB(x, y, z); return smax(max(d, -d - 0.085), z - 0.2, 0.02); }, [-1.0, -1.12, -0.8], [1.0, 1.28, 0.26], LOW ? 0.036 : 0.04, duo(0x3f8fb0, 0x58acc8, 0x1a4a66, 0xa8e0ee, (x, y, z) => z > 0.18 ? 2 : aB(x, y, z) < -0.04 ? 1 : 0), 0.18, 1.3)), vcm(K, 0x1e4a60, { r: 0.3 }));
    K.add(grp[4], defer(() => net((x, y, z) => smax(plI(x, y, z) + 0.012 * noise(x * 2, y * 2, z * 2), z - 0.22, 0.03), [-1.04, -0.2, -0.8], [0.4, 1.28, 0.28], cell * 1.1, (C, ao, x, y, z) => { const n = noise(x * 2.2, y * 2.2, z * 2.2); C.copy(mB).lerp(mA, cl(0.15 + ao, 0, 1)).lerp(mC, 0.35 * cl(n + 0.3, 0, 1)); }, 0.1, 1.4)), vcm(K, 0x5a1a26, { r: 0.45 }));
    const f2 = K.add(grp[1], U.moved(new THREE.SphereGeometry(1, K.seg(44), K.seg(30)), [0, 0.08, 0], null, [0.92, 1.1, 0.5]), U.MM(K, 0x7fd0ec, { op: 0.14, r: 0.1, flatBump: true })); f2.userData.noOcclude = true;
    const limb = s => [rc([0.08, -0.36, 0.1 * s], [-0.27, -0.16, 0.15 * s], 0.125, 0.085), rc([-0.27, -0.16, 0.15 * s], [-0.13, -0.47, 0.15 * s], 0.082, 0.055), rc([-0.13, -0.49, 0.15 * s], [-0.25, -0.54, 0.16 * s], 0.05, 0.038)], hand = s => [rc([0.1, 0.13, 0.19 * s], [-0.08, -0.05, 0.25 * s], 0.07, 0.055), rc([-0.08, -0.05, 0.25 * s], [-0.24, 0.1, 0.17 * s], 0.052, 0.04), ell(-0.26, 0.13, 0.15 * s, 0.05, 0.055, 0.045)];
    const FF = uni(0.05, ell(-0.02, 0.45, 0, 0.27, 0.275, 0.235), ell(-0.15, 0.34, 0, 0.15, 0.15, 0.15), rc([0.06, 0.24, 0], [0.18, 0.02, 0], 0.15, 0.225), rc([0.18, 0.02, 0], [0.1, -0.3, 0], 0.225, 0.2), ...limb(1), ...limb(-1), ...hand(1), ...hand(-1));
    const fT = new THREE.Group(); grp[2].add(fT); K.add(fT, defer(() => net(FF, [-0.36, -0.64, -0.36], [0.48, 0.78, 0.36], LOW ? 0.036 : 0.026, (C, ao) => C.copy(lin(0x7a2c26)).lerp(lin(0xe08c6a), cl(0.08 + ao, 0, 1)), 0.09, 1.35)), vcm(K, 0x7a4438, { r: 0.48 }));
    K.add(grp[3], cordG([[-0.52, 0.66, 0.0], [-0.6, 0.36, 0.12], [-0.72, 0.02, 0.22], [-0.62, -0.32, 0.3], [-0.38, -0.36, 0.34], [-0.2, -0.16, 0.3], [-0.02, -0.08, 0.12]], 0.055, 90, 2.6), vcm(K, 0x5a3a38, { r: 0.35 }));

    /* ---- التسميات: ما يظهر متأخرا تنتظر تسميته ظهوره ---- */
    let step = -1, el = 60, seen = 0; const LT = [1.5, 5], late = s => () => el >= s, at2 = (...n) => () => n.indexOf(step) >= 0;
    T(cG, 'الغشاء الكوريوني', [-1.16, -0.75, 0.2]); T(aG, 'الغشاء الرهلي', [0.96, -0.9, 0.24]); T(fG, 'السائل الرهلي', [0.68, -0.25, 0.4], () => step !== 8); T(yG, 'كيس المح', [-0.78, 0.18, 0.2]); T(lG, 'الممبار', [0.4, 0.57, 0.13]); T(eG, 'الجنين', [0.42, -0.62, 0.33]); T(oG, 'الحبل السري', [-0.45, -0.25, 0.23]);
    T(vG, 'الخملات الكوريونية', [-0.32, 1.02, 0.03], () => step === 8); T(pG, 'جزء المشيمة من الجنين', [0.62, 0.7, 0.19], () => step === 8); T(mG, 'المشيمة', [0.84, 1.08, 0.16], () => step !== 8); T(mG, 'جزء المشيمة من الأم', [0.84, 1.08, 0.16], () => step === 8); T(arG, 'شريان دموي للأم', [-0.72, 1.32, 0.15], () => step === 8); T(veG, 'وريد دموي للأم', [0.6, 1.4, 0.15], () => step === 8);
    T(xV, 'الخملات الكوريونية', [-0.99, 0.55, 0.06], at2(9, -1)); T(xC, 'الشعيرات الدموية الجنينية', [0.93, 0.5, 0.06]); T(xA, 'شرايين سرية', [-0.16, -1.4, 0.13], at2(10, -1)); T(xU, 'وريد سري', [0.14, -1.4, 0.14], at2(9, -1)); T(xT, 'شريان دموي للأم', [-0.86, 1.62, 0.12], at2(9, -1)); T(xE, 'وريد دموي للأم', [0.89, 1.62, 0.12], at2(10, -1)); T(xR, 'خلايا الدم', [-0.5, -0.1, 0.12]); T(xD, 'الحبل السري', [0.24, -1.6, 0.05], () => false);
    T(xM, 'جزء المشيمة من الأم', [1.16, 0.95, 0.14]); T(xP, 'جزء المشيمة من الجنين', [1.0, -0.6, 0.14], () => false);
    T(zF.parent, 'الطبقة الخارجية للبويضة', via(zF, [0.82, 0.84, 0.3])); T(pF.parent, 'الغشاء البلازمي للبويضة', via(pF, [0.72, -0.62, 0.36])); T(nF.parent, 'نواة البويضة', via(nF, [0.2, 0.06, 0.68]), () => step !== 2 || el < 4); T(nF.parent, 'اندماج النواتين', via(nF, [0.2, 0.06, 0.72]), () => step === 2 && el >= 4);
    T(spG, 'الحيوان المنوي', [-0.55, 1.42, 0.15], () => step < 1); T(hA.parent, 'الجسم القمعي', [-1.18, 0.1, 0.3], () => step === 0); T(hN.parent, 'نواة الحيوان المنوي', [-0.98, 0.1, 0.36], () => step < 1);
    T(zC, 'اللاقحة', [-0.5, 0.75, 0.6], () => el < 1.5); T(zC, 'انقسامات متساوية', [-0.78, 0.5, 0.75], late(5)); T(mor.children[mor.children.length - 1], 'التوتة (الموريولا)', [-0.62, 0.62, 0.74]); const sb = bk.blast[0].parent, si = bk.impl[0].parent;
    T(sb, 'الكبسولة البلاستولية', [-1.15, -0.2, 0.34]); T(bk.blast[1].parent, 'الكتلة الخلوية الداخلية', [0.12, 0.74, 0.42]); T(si, 'الكبسولة البلاستولية', [0.57, 0.26, 0.25]); T(bk.impl[1].parent, 'الكتلة الخلوية الداخلية', [-0.12, -0.26, 0.3]); T(end.children[end.children.length - 1], 'بطانة الرحم', [-1.1, -0.7, 0.16]);
    const G2 = k => grp[k].parent; [[0, 'الرحم', [-1.12, 0.1, 0.16]], [4, 'المشيمة', [-0.6, 0.75, 0.2]], [1, 'السائل الرهلي', [0.62, -0.45, 0.42]], [2, 'الجنين', [0.2, 0.05, 0.42]], [3, 'الحبل السري', [-0.71, -0.02, 0.28]]].forEach(q => { const c = T(G2(q[0]), q[1], q[2]); grp[q[0]].add(c); });

    /* ================= الحركة والخطوات ================= */
    B.root.rotation.set(0.04, 0.08, 0);
    const fr = framer(B), pt = K.V3(0, 0, 0); let last = null, t0 = 0, gFrom = 0.62;
    const mole = (im, P, t, sp, sz, off, base) => { const n = nM; for (let i = 0; i < n; i++) { const f = (i / n + t * sp + (off || 0)) % 1, c = P[i % P.length]; c.getPointAt(f, pt); U.setInst(im, (base || 0) + i, [pt.x + 0.025 * sin(i * 2.3 + t), pt.y + 0.02 * cos(i * 1.7 + t), pt.z + 0.02], [t + i, i, t * 0.5], sz * sst(0, 0.04, f) * sst(1, 0.96, f)); } };
    const SZ = [0.56, 0.78, 1], FZ = [0.62, 0.95, 1.38];
    const pose = (t, e0) => {
      el = e0; const lv = LT.filter(s => el >= s).length + (step === 2 && el >= 4 ? 10 : 0); if (lv !== seen) { seen = lv; sc.mute(); }
      const now = sc.now;
      if (now === 'memb') { eT.position.set(0.2, -0.6 + 0.012 * sin(t * 1.1), 0.12); eT.rotation.z = 0.025 * sin(t * 0.8); }
      else if (now === 'exch') {
        for (let i = 0; i < nR; i++) { const f = (i / nR + t * 0.045) % 1; maP[i % 2].getPointAt(f, pt); U.setInst(iB, i, [pt.x + 0.04 * sin(i * 2.1), pt.y + 0.03 * cos(i * 3), pt.z + 0.04 * sin(i * 1.3)], [0.8 + sin(i + t * 0.6), i, t * 0.4 + i], 0.062 * sst(0, 0.03, f) * sst(1, 0.97, f));
          const g = (i / nR * 3.7 + t * 0.07) % 1; loops[i % 5].getPointAt(g, pt); U.setInst(iB, nR + i, [pt.x, pt.y, pt.z + 0.038], [1.2, i, t * 0.4 + i], 0.03 * sst(0, 0.05, g) * sst(1, 0.95, g)); }
        const a = step === 10 ? 0 : 1, b = step === 9 ? 0 : 1; mole(iO, inP, t, 0.07, 0.05 * a); mole(iN, inP, t, 0.07, 0.046 * a, 0.03); mole(iW, outP, t, 0.07, 0.046 * b); mole(iW, outP, t, 0.07, 0.036 * b, 0.028, nM);
      } else if (now === 'fert') {
        /* الاقتراب، ثم اختراق حيوان منوي واحد، ثم اندماج النواتين */
        const go1 = step === 1 ? ease(cl((el - 0.6) / 3.2, 0, 1)) : step === 2 ? 1 : 0, ap = step <= 0 ? ease(cl(el / 1.6, 0, 1)) : 1, hx = mix(mix(-1.75, -1.24, ap), -0.62, go1), hz = mix(0.24, 0.62, sst(0.2, 0.8, go1)), ro = PI + 0.05 * sin(t * 2.2) * (1 - go1);
        hf.step(t * mix(5, 1.2, go1)); sm.step(t * 5); const pl = [hS, hA, hN]; pl.forEach(g => { g.position.set(hx, 0.1, hz); g.rotation.set(PI, 0, ro); g.scale.setScalar(HSC); });
        aM.scale.setScalar(step === 2 ? 1e-3 : max(1e-3, 1 - 0.999 * sst(0.25, 0.6, go1)));
        const m = step === 2 ? ease(cl((el - 0.7) / 3, 0, 1)) : 0, mg = step === 2 ? sst(3.4, 4.8, el) : 0, nx = 0.12 + NP[0] * ER, nz = NP[2] * ER;
        if (step === 2) { hS.scale.setScalar(HSC * (1 - 0.999 * sst(0.8, 3, el))); hN.position.set(mix(hx, nx - 0.2 + 0.18 * mg, m), mix(0.1, 0.03, m), mix(hz, nz + 0.05, m)); hN.scale.setScalar(max(1e-3, HSC * 1.05 * (1 - mg))); }
        eN.position.set(NP[0] + 0.03 * (1 - m), NP[1], NP[2]); eN.scale.setScalar(max(1e-3, 0.17 * (1 - 0.9 * mg) * (mg > 0.98 ? 0.001 : 1))); zN.position.set(NP[0] - 0.06, NP[1] + 0.01, NP[2] + 0.02); zN.scale.setScalar(max(1e-3, 0.225 * mg)); zN.rotation.set(0.3 * sin(t * 0.5), t * 0.2, 0);
        const away = step === 2 ? 0.3 : 0.26 * sst(0.55, 1, go1); SA.forEach((a, i) => { const w = 0.06 * sin(t * 1.3 + i * 2) * (1 - away), r = 1.28 * ER + 0.165 + away + 0.35 * (1 - ap) + max(0, w), an = a + 0.02 * sin(t + i), T1 = a + 0.13 * sin(i * 3.1); sI.forEach(im => U.setInst(im, i, [0.12 + cos(an) * r, sin(an) * r, 0.02 + 0.1 * sin(i * 2.7)], [0, 0, T1 + 0.05 * sin(t * 2 + i)], 0.29)); });
        for (let i = 0; i < enz.count; i++) { const f = (t * 0.5 + i / enz.count) % 1, a = (i * 2.4) % 1.6 - 0.8, on = (step <= 0 ? ap : step === 1 ? 1 - sst(0.5, 0.8, go1) : 0); U.setInst(enz, i, [hx + 0.2 + 0.3 * f, 0.1 + a * 0.28 * (0.4 + f), hz + 0.06 + 0.05 * sin(i)], null, max(1e-4, 0.02 * sst(0, 0.15, f) * sst(1, 0.6, f) * on)); }
        zF.scale.setScalar(ER * (1 + 0.02 * sst(0.6, 1, go1) * (1 + 0.3 * sin(t * 2)) * (step === 1 ? 1 : 0)));
      } else if (now === 'cleave') {
        const ph = cl((el - 1.2) / 1.7, 0, 3), a = min(2, Math.floor(ph)), k = ease(cl((ph - a) * 1.25, 0, 1));
        for (let i = 0; i < 8; i++) { const n1 = 2 << a; let q = null; if (i < n1) { const p = CL[a][i >> 1], c = CL[a + 1][i]; q = [mix(p[0], c[0], k), mix(p[1], c[1], k), mix(p[2], c[2], k), mix(p[3], c[3], k)]; if (k === 0 && i % 2) q = null; } const s = q ? q[3] * 1.0 : 1e-4, b = q ? 1 + 0.01 * sin(t * 1.4 + i) : 1; U.setInst(iC, i, q ? q : [0, 0, 0], [0, 0, i * 0.7], s * b); U.setInst(iK, i, q ? [q[0], q[1], q[2] + 0.5 * s] : [0, 0, 0], [0, t * 0.2, i], q ? s * 0.26 : 1e-4); }
      } else if (now === 'morula') mor.children[mor.children.length - 1].rotation.set(0.05 * sin(t * 0.5), 0.12 * sin(t * 0.4), 0);
      else if (now === 'impl') { const k = ease(cl((el - 0.4) / 2.6, 0, 1)); bk.impl.forEach(g => { g.position.y = mix(1.05, 0.1, k); g.scale.setScalar(0.6 + 0.004 * sin(t * 1.5)); }); }
      else if (now === 'tri') { const i = max(0, step < 11 ? 2 : step - 11), k = ease(cl((el - 0.2) / 2.2, 0, 1)), s = mix(gFrom, SZ[i], k), fz = mix(FZ[max(0, i - 1)], FZ[i], i ? k : 1); grp.forEach(g => g.scale.setScalar(s)); fT.scale.setScalar(fz * 0.86); fT.position.set(0.02 + 0.03 * fz, 0.0, 0.02); fT.rotation.z = 0.02 * sin(t * 0.9); }
    };
    const MAP = ['fert', 'fert', 'fert', 'cleave', 'morula', 'blast', 'impl', 'memb', 'memb', 'exch', 'exch', 'tri', 'tri', 'tri'];
    const MEM = ['chorion', 'amnion', 'fluid', 'yolk', 'allant', 'embryo', 'cord', 'pfetal', 'pmat', 'villi', 'mart', 'mvein'], EXN = ['villi', 'fcap', 'uart', 'uvein', 'mart', 'mvein', 'o2', 'nut', 'waste', 'rbc', 'pmat', 'pfetal', 'cord'], FN = ['sperm', 'acro', 'snuc', 'zona', 'plasm', 'enuc'];
    const TRN = ['uterus', 'fluid', 'embryo', 'cord', 'pmat', 'amnion'], TRL = ['uterus', 'fluid', 'embryo', 'cord', 'pmat'];
    const NAMES = { memb: ['chorion', 'amnion', 'yolk', 'allant', 'embryo', 'cord', 'pfetal', 'pmat'], fert: FN, cleave: ['zygote'], morula: ['morula'], blast: ['blast', 'icm'], impl: ['blast', 'icm', 'endo'], exch: ['villi', 'fcap', 'uart', 'uvein', 'mart', 'mvein', 'rbc'], tri: TRL };
    const FIT = { memb: [[0, -0.08, 0], 1.85], fert: [[0.05, 0, 0], 2.28], cleave: [[0, 0, 0], 1.6], morula: [[0, 0, 0], 1.45], blast: [[0, 0, 0], 1.55], impl: [[0, -0.25, 0], 1.75], exch: [[0, 0, 0], 2.0], tri: [[0, -0.02, 0], 1.8] }, VIEW = { 8: [[0, 0.72, 0], 1.3], 11: [[0, 0, 0], 1.3], 12: [[0, -0.02, 0], 1.6] };
    const go = (i, a) => {
      const was = step; step = i; const act = a || 'all'; sc.set(MAP[i] || (act !== 'all' ? sc.of(act) : 'memb')); t0 = last === null ? 0 : last; el = last === null ? 60 : 0; seen = -1; gFrom = i === 12 && was === 11 ? SZ[0] : i === 13 && was === 12 ? SZ[1] : i > 11 ? SZ[i - 12] : i === 11 ? SZ[0] * 0.85 : SZ[2];
      const n = i === 8 ? ['pfetal', 'pmat', 'villi', 'mart', 'mvein', 'cord'] : i === 7 ? ['chorion', 'amnion', 'fluid', 'yolk', 'allant', 'embryo'] : NAMES[sc.now]; B.parts.forEach(p => { p.userData.mute = n.indexOf(p.userData.key) < 0 && p.userData.key !== act; });
      sc.mute(); const v = VIEW[i] || FIT[sc.now]; fr.go(v[0], v[1] * (LOW ? 0.83 : 1)); if (!B.upd || last === null) pose(1.2, B.upd ? 0 : 60);
    };
    K.idle(B, t => { last = t; pose(t, t - t0 || 0); fr.tick(t); });
    B.root.userData.onActive5 = k => { if (step < 0) go(-1, k); };
    K.views(B, {
      xray: ['chorion', 'amnion', 'pmat', 'zona', 'uterus', 'villi'],
      cutaway: { parts: ['chorion', 'amnion', 'pfetal', 'pmat', 'villi', 'embryo', 'yolk', 'allant', 'blast', 'icm', 'morula', 'endo', 'uterus'], normal: [0, 0, -1], point: [0, 0, 0.02] },
      steps: [
        { caption: 'الإخصاب: يلتقي الحيوان المنوي بالبويضة في أعلى قناة البيض، وتضعف العديد من الحيوانات المنوية الطبقة المحيطة بالبويضة بإنزيمات الجسم القمعي.', sourcePage: 136, parts: FN },
        { caption: 'يخترق حيوان منوي واحد غشاء البويضة، فتكون البويضة حاجزا منيعا يمنع الحيوانات المنوية الأخرى من اختراقها.', sourcePage: 137, parts: FN },
        { caption: 'تندمج نواة الحيوان المنوي مع نواة البويضة، وفي كل منهما 23 كروموسوما، فتصبح اللاقحة ثنائية المجموعة الكروموسومية وفيها 46 كروموسوما.', sourcePage: 136, parts: FN },
        { caption: 'بعد 30 ساعة من الإخصاب تدخل البويضة المخصبة (اللاقحة) في سلسلة من الانقسامات المتساوية وهي تتحرك في قناة البيض.', sourcePage: 137, parts: ['zygote', 'zona'] },
        { caption: 'في اليوم الثالث تدخل البويضة المخصبة الرحم، وتسمى عندها التوتة (الموريولا)، وهي كرة مصمتة من الخلايا.', sourcePage: 137, parts: ['morula'] },
        { caption: 'في اليوم الخامس تصبح كرة مجوفة تسمى الكبسولة البلاستولية، تتجمع في أحد قطبيها كتلة خلوية داخلية تكون فيما بعد الجنين.', sourcePage: 137, parts: ['blast', 'icm'] },
        { caption: 'تنغرس الكبسولة البلاستولية في بطانة الرحم في اليوم السادس، ويكتمل انغراسها في اليوم العاشر.', sourcePage: 137, parts: ['blast', 'icm', 'endo'] },
        { caption: 'تتكون أربعة أغشية تحيط بالجنين: الغشاء الكوريوني، والغشاء الرهلي، وكيس المح، والممبار.', sourcePage: 138, parts: MEM },
        { caption: 'بعد أسبوعين من الإخصاب تنمو الخملات الكوريونية في جدار الرحم وتبدأ المشيمة بالتكون، ويكتمل نموها في الأسبوع العاشر. ولها سطحان: سطح من الجنين وآخر من الأم.', sourcePage: 138, parts: MEM },
        { caption: 'ينتقل الأكسجين والمواد المغذية من الأم إلى الجنين عبر الخملات الكوريونية والحبل السري.', sourcePage: 138, parts: EXN },
        { caption: 'تنتقل فضلات عمليات الأيض وثاني أكسيد الكربون من الجنين إلى الأم، ولا تنتقل خلايا الدم بينهما.', sourcePage: 138, parts: EXN },
        { caption: 'الشهور الثلاثة الأولى: يبدأ تكون الأنسجة والأعضاء والأجهزة جميعها، وفي نهايتها يستطيع الجنين أن يتحرك قليلا.', sourcePage: 140, parts: TRN },
        { caption: 'الشهور الثلاثة الثانية: مرحلة النمو، ويمكن سماع نبض القلب في الأسبوع العشرين تقريبا، وتشعر الأم بحركة تشبه الركل.', sourcePage: 141, parts: TRN },
        { caption: 'الشهور الثلاثة الأخيرة: ينمو الجنين بشكل سريع، وتتراكم الدهون تحت جلده فتوفر له العزل للحفاظ على درجة حرارة جسمه.', sourcePage: 141, parts: TRN }
      ],
      onStep: i => go(i)
    });
    go(-1);
  });
})();
