/* =====================================================================
 * منصة «أحياء ١» — js/book3d/divider-ornaments.js
 * زخارف فواصل الفصول: لوحات إجرائية بروح «أشكال الفن في الطبيعة» (هيكل، 1904)
 * تُرسم بـ Canvas 2D بخط حبر رفيع وتذهيب، بعشوائية مبذورة (نتيجة ثابتة في كل مرة)،
 * وتُحفظ في ذاكرة مؤقتة صغيرة (لوحة واحدة لكل فصل ومقاس) — لا صور ولا خطوط خارجية.
 *  1 الحمض النووي: حلقة لولب مزدوج بأشعة أزواج القواعد
 *  2 التصنيف: شجرة قرابة شعاعية بنظام L (تفرع ثنائي + الزاوية الذهبية)
 *  3 الفيروسات والبكتيريا: محفظة عشرينية الأوجه، فاجات، سلاسل عصيات
 *  4 الطلائعيات: شبكة شعاعية لراديولاريا + حلقة دياتوم
 *  5 الفطريات: خياشيم شعاعية + شبكة غزل فطري
 *  6 الحيوانات: تناظر جانبي + الطبقات الجنينية الثلاث
 *  7 الديدان والرخويات: حلزون لوغاريتمي بحجرات (النوتي) + حلقات مقسمة
 *  8 المفصليات: تبليط سداسي للعين المركبة + صفائح هيكل خارجي
 *  9 المرجعيات: تناظر خماسي (دولار الرمل)
 * ===================================================================== */
(function () {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, GOLDEN = PI * (3 - Math.sqrt(5));
  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  /* ألوان الحبر لكل فصل (مأخوذة من لوحات الخلفيات الحية — النسخة الفاتحة الداكنة بما يكفي للورق الكريمي) */
  const INK = {
    1: { ink: '#0B5E55', soft: '#2E8C80', tint: 'rgba(46,230,197,0.10)' },
    2: { ink: '#1E4F8A', soft: '#2F6FB5', tint: 'rgba(111,184,255,0.10)' },
    3: { ink: '#2E6A16', soft: '#3F8F1F', tint: 'rgba(166,240,90,0.12)' },
    4: { ink: '#13675A', soft: '#1C8C7A', tint: 'rgba(124,255,216,0.10)' },
    5: { ink: '#3E6420', soft: '#4E7F2A', tint: 'rgba(255,180,92,0.10)' },
    6: { ink: '#1F5688', soft: '#2A6FB0', tint: 'rgba(102,224,255,0.10)' },
    7: { ink: '#53309A', soft: '#6B3FC4', tint: 'rgba(176,124,255,0.10)' },
    8: { ink: '#6E4E12', soft: '#8C6418', tint: 'rgba(255,211,110,0.12)' },
    9: { ink: '#216E6E', soft: '#2C8C8C', tint: 'rgba(159,243,255,0.12)' }
  };
  const GOLD = '#B08A3A', GOLD_HI = '#D9B866';

  function ring(x, r, lw) { x.lineWidth = lw; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); }
  function dot(x, px, py, r) { x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); }
  function rosette(x, n, r0, r1, lw) { x.lineWidth = lw; for (let i = 0; i < n; i++) { const a = i / n * TAU; x.beginPath(); x.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); x.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); x.stroke(); } }
  /* إطار مشترك: حلقتان مذهبتان وتدريج دقيق (يوحّد اللوحات التسع) */
  function frame(x, R, c) {
    x.strokeStyle = GOLD; ring(x, R, R * 0.012); ring(x, R * 0.965, R * 0.004);
    x.strokeStyle = c.soft; x.globalAlpha = 0.55; rosette(x, 180, R * 0.93, R * 0.955, R * 0.0025); x.globalAlpha = 1;
  }

  const MOTIFS = {
    /* 1) لولب مزدوج يلتف حول دائرة، وأزواج قواعد، وأشعة */
    1(x, R, c, rnd) {
      const r0 = R * 0.58, A = R * 0.085, k = 10, N = 720;
      x.fillStyle = c.tint; x.beginPath(); x.arc(0, 0, R * 0.9, 0, TAU); x.fill();
      x.strokeStyle = c.soft; x.globalAlpha = 0.6;
      for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, l = (i % 2 ? 0.78 : 0.86); x.lineWidth = R * 0.004; x.beginPath(); x.moveTo(Math.cos(a) * R * 0.71, Math.sin(a) * R * 0.71); x.lineTo(Math.cos(a) * R * l, Math.sin(a) * R * l); x.stroke(); x.fillStyle = i % 4 ? c.soft : GOLD; dot(x, Math.cos(a) * R * (l + 0.02), Math.sin(a) * R * (l + 0.02), R * 0.009); }
      x.globalAlpha = 1;
      for (let i = 0; i < k * 6; i++) {
        const a = i / (k * 6) * TAU, s = Math.sin(a * k), ra = r0 + A * s, rb = r0 - A * s;
        x.strokeStyle = (i % 3) ? c.soft : GOLD; x.lineWidth = R * 0.006; x.globalAlpha = 0.35 + 0.65 * Math.abs(Math.cos(a * k));
        x.beginPath(); x.moveTo(Math.cos(a) * ra, Math.sin(a) * ra); x.lineTo(Math.cos(a) * rb, Math.sin(a) * rb); x.stroke();
      }
      x.globalAlpha = 1;
      [1, -1].forEach(sg => {
        x.strokeStyle = sg > 0 ? c.ink : GOLD; x.lineWidth = R * 0.016; x.beginPath();
        for (let i = 0; i <= N; i++) { const a = i / N * TAU, r = r0 + sg * A * Math.sin(a * k); if (i) x.lineTo(Math.cos(a) * r, Math.sin(a) * r); else x.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
        x.closePath(); x.stroke();
      });
      x.strokeStyle = c.ink; ring(x, R * 0.38, R * 0.006); ring(x, R * 0.35, R * 0.003);
      for (let i = 0; i < 12; i++) { x.save(); x.rotate(i / 12 * TAU); x.strokeStyle = i % 2 ? c.soft : GOLD; x.lineWidth = R * 0.005; x.beginPath(); x.ellipse(R * 0.2, 0, R * 0.13, R * 0.04, 0, 0, TAU); x.stroke(); x.restore(); }
      x.fillStyle = GOLD; dot(x, 0, 0, R * 0.035);
    },
    /* 2) شجرة قرابة شعاعية: تفرع ثنائي متكرر بنظام L، أوراق على حلقة خارجية، وحلقات مستويات التصنيف الثمانية */
    2(x, R, c, rnd) {
      x.strokeStyle = c.soft; x.globalAlpha = 0.4; for (let i = 1; i <= 8; i++) ring(x, R * (0.1 + i * 0.09), R * 0.0025); x.globalAlpha = 1;
      const DEPTH = 7, leaves = [];
      function branch(a0, a1, d, r) {
        const am = (a0 + a1) / 2 + (rnd() - 0.5) * (a1 - a0) * 0.08, rr = R * (0.1 + (d + 1) * 0.09);
        x.strokeStyle = d < 2 ? GOLD : c.ink; x.lineWidth = R * (0.014 - d * 0.0015);
        x.beginPath(); x.arc(0, 0, r, Math.min(a0, a1) + (a1 - a0) * 0.25, Math.min(a0, a1) + (a1 - a0) * 0.75); x.stroke();
        if (d >= DEPTH) { leaves.push(am); return; }
        [[a0, am], [am, a1]].forEach(s => {
          const ac = (s[0] + s[1]) / 2;
          x.strokeStyle = d < 2 ? GOLD : c.ink; x.lineWidth = R * (0.012 - d * 0.0013);
          x.beginPath(); x.moveTo(Math.cos(ac) * r, Math.sin(ac) * r); x.lineTo(Math.cos(ac) * rr, Math.sin(ac) * rr); x.stroke();
          if (d < 3 || rnd() > 0.12) branch(s[0], s[1], d + 1, rr); else leaves.push(ac);
        });
      }
      branch(-PI / 2, -PI / 2 + TAU, 0, R * 0.1);
      leaves.forEach((a, i) => { const r = R * 0.86; x.fillStyle = i % 5 === 0 ? GOLD : c.soft; dot(x, Math.cos(a) * r, Math.sin(a) * r, R * (0.012 + 0.006 * Math.sin(i * GOLDEN))); });
      x.fillStyle = GOLD; dot(x, 0, 0, R * 0.04); x.strokeStyle = c.ink; ring(x, R * 0.06, R * 0.004);
    },
    /* 3) محفظة عشرينية الأوجه في المركز، فاجات شعاعية، وسلاسل عصيات على الحافة */
    3(x, R, c, rnd) {
      const t = (1 + Math.sqrt(5)) / 2, V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
      const ry = 0.42, rx = 0.33, S = R * 0.15;
      const P = V.map(v => { let [a, b, d] = v; const c1 = Math.cos(ry), s1 = Math.sin(ry); [a, d] = [a * c1 + d * s1, -a * s1 + d * c1]; const c2 = Math.cos(rx), s2 = Math.sin(rx); [b, d] = [b * c2 - d * s2, b * s2 + d * c2]; return [a * S, b * S, d]; });
      x.fillStyle = c.tint; x.beginPath(); x.arc(0, 0, R * 0.3, 0, TAU); x.fill();
      for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) {
        const dd = Math.hypot(V[i][0] - V[j][0], V[i][1] - V[j][1], V[i][2] - V[j][2]); if (Math.abs(dd - 2) > 0.01) continue;
        const front = P[i][2] + P[j][2] > -0.6; x.strokeStyle = front ? c.ink : c.soft; x.globalAlpha = front ? 1 : 0.35; x.lineWidth = R * (front ? 0.009 : 0.004);
        x.beginPath(); x.moveTo(P[i][0], P[i][1]); x.lineTo(P[j][0], P[j][1]); x.stroke();
      }
      x.globalAlpha = 1; x.fillStyle = GOLD; P.forEach(p => { if (p[2] > -0.6) dot(x, p[0], p[1], R * 0.012); });
      for (let i = 0; i < 8; i++) {
        x.save(); x.rotate(i / 8 * TAU + PI / 8); x.translate(0, -R * 0.52);
        x.strokeStyle = c.ink; x.lineWidth = R * 0.006; x.beginPath();
        for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + PI / 6, px = Math.cos(a) * R * 0.055, py = Math.sin(a) * R * 0.055 - R * 0.05; if (k) x.lineTo(px, py); else x.moveTo(px, py); }
        x.closePath(); x.stroke();
        x.beginPath(); x.moveTo(0, 0); x.lineTo(0, R * 0.12); x.stroke();
        for (let k = 0; k < 6; k++) { const yy = R * 0.01 + k * R * 0.02; x.beginPath(); x.moveTo(-R * 0.014, yy); x.lineTo(R * 0.014, yy); x.stroke(); }
        x.strokeStyle = GOLD; [-1, 1].forEach(s => { x.beginPath(); x.moveTo(0, R * 0.12); x.lineTo(s * R * 0.05, R * 0.15); x.lineTo(s * R * 0.07, R * 0.2); x.stroke(); x.beginPath(); x.moveTo(0, R * 0.12); x.lineTo(s * R * 0.025, R * 0.19); x.stroke(); });
        x.restore();
      }
      const n = 26;
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU, r = R * 0.8; x.save(); x.translate(Math.cos(a) * r, Math.sin(a) * r); x.rotate(a + PI / 2);
        const L = R * 0.075, w = R * 0.034; x.strokeStyle = i % 3 ? c.ink : GOLD; x.lineWidth = R * 0.006;
        x.beginPath(); x.moveTo(-L / 2, -w); x.lineTo(L / 2, -w); x.arc(L / 2, 0, w, -PI / 2, PI / 2); x.lineTo(-L / 2, w); x.arc(-L / 2, 0, w, PI / 2, PI * 1.5); x.stroke();
        x.globalAlpha = 0.5; x.beginPath(); x.moveTo(-L * 0.3, 0); x.quadraticCurveTo(0, w * 0.6, L * 0.3, 0); x.stroke(); x.globalAlpha = 1; x.restore();
      }
    },
    /* 4) راديولاريا: كرتان شبكيتان بمسام سداسية وأشواك شعاعية، وحلقة دياتوم مخططة */
    4(x, R, c, rnd) {
      x.fillStyle = c.tint; x.beginPath(); x.arc(0, 0, R * 0.62, 0, TAU); x.fill();
      x.strokeStyle = c.soft; x.lineWidth = R * 0.004;
      for (let i = 0; i < 90; i++) { const a = i / 90 * TAU; x.beginPath(); x.moveTo(Math.cos(a) * R * 0.66, Math.sin(a) * R * 0.66); x.lineTo(Math.cos(a) * R * 0.78, Math.sin(a) * R * 0.78); x.stroke(); }
      x.strokeStyle = c.ink; ring(x, R * 0.66, R * 0.008); ring(x, R * 0.78, R * 0.008);
      for (let i = 0; i < 30; i++) { const a = (i + 0.5) / 30 * TAU; x.fillStyle = i % 2 ? GOLD : c.ink; dot(x, Math.cos(a) * R * 0.72, Math.sin(a) * R * 0.72, R * 0.008); }
      [[0.5, 18, 5], [0.3, 12, 3]].forEach((q, li) => {
        const rr = R * q[0], n = q[1];
        for (let ring2 = 0; ring2 < q[2]; ring2++) {
          const r1 = rr * (1 - ring2 / q[2]), m = Math.max(6, Math.round(n * (1 - ring2 / q[2])));
          for (let i = 0; i < m; i++) { const a = (i + (ring2 % 2) * 0.5) / m * TAU, hx = Math.cos(a) * r1, hy = Math.sin(a) * r1, hs = rr / q[2] * 0.42;
            x.strokeStyle = li ? GOLD : c.ink; x.lineWidth = R * 0.004; x.beginPath();
            for (let k = 0; k <= 6; k++) { const b = k / 6 * TAU; if (k) x.lineTo(hx + Math.cos(b) * hs, hy + Math.sin(b) * hs); else x.moveTo(hx + Math.cos(b) * hs, hy + Math.sin(b) * hs); }
            x.stroke(); }
        }
      });
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * TAU, len = i % 2 ? 0.88 : 0.95; x.fillStyle = i % 2 ? c.ink : GOLD;
        x.beginPath(); x.moveTo(Math.cos(a - 0.03) * R * 0.5, Math.sin(a - 0.03) * R * 0.5); x.lineTo(Math.cos(a) * R * len, Math.sin(a) * R * len); x.lineTo(Math.cos(a + 0.03) * R * 0.5, Math.sin(a + 0.03) * R * 0.5); x.closePath(); x.fill();
      }
      x.fillStyle = GOLD; dot(x, 0, 0, R * 0.05); x.strokeStyle = c.ink; ring(x, R * 0.08, R * 0.004);
    },
    /* 5) خياشيم شعاعية (منظر سفلي لقلنسوة) وغزل فطري متفرع خارجها */
    5(x, R, c, rnd) {
      x.strokeStyle = c.soft;
      for (let i = 0; i < 30; i++) {
        let a = (i + rnd() * 0.6) / 30 * TAU, r = R * 0.62, px = Math.cos(a) * r, py = Math.sin(a) * r, d = a + (rnd() - 0.5) * 0.6;
        x.lineWidth = R * 0.004; x.globalAlpha = 0.65; x.beginPath(); x.moveTo(px, py);
        for (let s = 0; s < 18; s++) { d += (rnd() - 0.5) * 0.7; px += Math.cos(d) * R * 0.02; py += Math.sin(d) * R * 0.02; if (Math.hypot(px, py) > R * 0.86) break; x.lineTo(px, py); if (rnd() < 0.12) { x.moveTo(px, py); } }
        x.stroke();
        x.globalAlpha = 1; x.fillStyle = rnd() < 0.3 ? GOLD : c.soft; dot(x, px, py, R * 0.007);
      }
      x.globalAlpha = 1; x.fillStyle = c.tint; x.beginPath(); x.arc(0, 0, R * 0.6, 0, TAU); x.fill();
      x.strokeStyle = c.ink; ring(x, R * 0.6, R * 0.012);
      const n = 120;
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU, l = i % 4 === 0 ? 0.14 : i % 2 === 0 ? 0.24 : 0.34;
        x.strokeStyle = i % 8 === 0 ? GOLD : c.ink; x.lineWidth = R * (i % 4 === 0 ? 0.006 : 0.0035);
        x.beginPath(); x.moveTo(Math.cos(a) * R * l, Math.sin(a) * R * l);
        x.quadraticCurveTo(Math.cos(a + 0.03) * R * 0.45, Math.sin(a + 0.03) * R * 0.45, Math.cos(a) * R * 0.585, Math.sin(a) * R * 0.585); x.stroke();
      }
      x.fillStyle = c.ink; dot(x, 0, 0, R * 0.12); x.fillStyle = GOLD; dot(x, 0, 0, R * 0.06);
      x.strokeStyle = GOLD; ring(x, R * 0.14, R * 0.005);
    },
    /* 6) تناظر جانبي حول محور رأسي + الطبقات الجنينية الثلاث (خارجية/وسطى/داخلية) */
    6(x, R, c, rnd) {
      x.strokeStyle = GOLD; x.lineWidth = R * 0.004; x.setLineDash([R * 0.02, R * 0.015]); x.beginPath(); x.moveTo(0, -R * 0.9); x.lineTo(0, R * 0.9); x.stroke(); x.setLineDash([]);
      [[0.5, c.ink, 0.016], [0.4, c.soft, 0.012], [0.3, GOLD, 0.012]].forEach(q => { x.strokeStyle = q[1]; ring(x, R * q[0], R * q[2]); });
      x.fillStyle = c.tint; x.beginPath(); x.arc(0, 0, R * 0.5, 0, TAU); x.fill();
      for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; x.strokeStyle = c.ink; x.lineWidth = R * 0.004; x.beginPath(); x.arc(Math.cos(a) * R * 0.45, Math.sin(a) * R * 0.45, R * 0.045, 0, TAU); x.stroke(); }
      x.beginPath(); x.moveTo(0, R * 0.3); x.bezierCurveTo(R * 0.12, R * 0.05, R * 0.06, -R * 0.12, 0, -R * 0.06); x.bezierCurveTo(-R * 0.06, -R * 0.12, -R * 0.12, R * 0.05, 0, R * 0.3); x.strokeStyle = GOLD; x.lineWidth = R * 0.008; x.stroke();
      /* زخرفة جانبية متطابقة (مرآة): أطراف متفرعة كأجنحة/زعانف */
      [1, -1].forEach(s => {
        x.save(); x.scale(s, 1);
        for (let k = 0; k < 7; k++) {
          const a = -PI * 0.42 + k * PI * 0.14, r0 = R * 0.56, r1 = R * (0.78 + 0.06 * Math.cos(k * 0.9));
          x.strokeStyle = k % 2 ? c.soft : c.ink; x.lineWidth = R * 0.007; x.beginPath(); x.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
          x.quadraticCurveTo(Math.cos(a + 0.12) * (r0 + r1) / 2, Math.sin(a + 0.12) * (r0 + r1) / 2, Math.cos(a) * r1, Math.sin(a) * r1); x.stroke();
          x.fillStyle = k % 3 ? c.ink : GOLD; dot(x, Math.cos(a) * r1, Math.sin(a) * r1, R * 0.014);
        }
        x.restore();
      });
    },
    /* 7) صدفة النوتي: حلزون لوغاريتمي r = a·e^{bθ} (نمو ×3 لكل دورة) بحجرات وحواجز، وحلقات مقسمة حوله */
    7(x, R, c, rnd) {
      const n = 22;
      for (let i = 0; i < n; i++) { const a = i / n * TAU; x.save(); x.rotate(a); x.strokeStyle = i % 2 ? c.soft : c.ink; x.lineWidth = R * 0.006; x.beginPath(); x.ellipse(R * 0.84, 0, R * 0.045, R * 0.095, 0, 0, TAU); x.stroke(); x.restore(); }
      x.strokeStyle = GOLD; ring(x, R * 0.75, R * 0.006); ring(x, R * 0.93, R * 0.004);
      const b = Math.log(3) / TAU, T = TAU * 3, a0 = 1, raw = th => { const r = a0 * Math.exp(b * th); return [Math.cos(th) * r, Math.sin(th) * r]; };
      /* توسيط الصدفة وتحجيمها لتملأ الدائرة الداخلية */
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let th = T - TAU; th <= T; th += 0.02) { const p = raw(th); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
      const sc = R * 1.3 / Math.max(x1 - x0, y1 - y0), ox = -(x0 + x1) / 2, oy = -(y0 + y1) / 2;
      const pt = th => { const p = raw(th); return [(p[0] + ox) * sc, (p[1] + oy) * sc]; };
      const path = (t0, t1) => { for (let th = t0; th <= t1 + 1e-6; th += 0.02) { const p = pt(th); if (th === t0) x.moveTo(p[0], p[1]); else x.lineTo(p[0], p[1]); } };
      /* الحجرة الأخيرة المفتوحة (مسكن الحيوان) مظللة */
      x.fillStyle = c.tint; x.beginPath(); path(T - TAU, T); for (let th = T; th >= T - TAU; th -= 0.02) { const p = pt(th - TAU); x.lineTo(p[0], p[1]); } x.closePath(); x.fill();
      x.strokeStyle = c.ink; x.lineWidth = R * 0.014; x.beginPath(); path(0.4, T); x.stroke();
      x.lineWidth = R * 0.007; x.strokeStyle = c.soft; x.beginPath(); path(0.4, T - TAU); x.stroke();
      /* الحواجز (septa) المقوسة بين الحجرات — تتباعد مع النمو */
      for (let th = TAU + 0.5; th < T - 0.35; th += 0.36) {
        const p = pt(th), q = pt(th - TAU), mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, dx = q[0] - p[0], dy = q[1] - p[1];
        x.strokeStyle = (Math.round(th / 0.36) % 4) ? c.ink : GOLD; x.lineWidth = R * 0.006;
        x.beginPath(); x.moveTo(p[0], p[1]); x.quadraticCurveTo(mx - dy * 0.22, my + dx * 0.22, q[0], q[1]); x.stroke();
      }
      /* الأنبوب السيفوني: نقاط تتبع مركز الحجرات */
      x.fillStyle = GOLD; for (let th = TAU + 0.5; th < T - 0.35; th += 0.36) { const p = pt(th), q = pt(th - TAU); dot(x, p[0] * 0.55 + q[0] * 0.45, p[1] * 0.55 + q[1] * 0.45, R * 0.008); }
      const e = pt(T), e2 = pt(T - TAU); x.strokeStyle = GOLD; x.lineWidth = R * 0.01; x.beginPath(); x.moveTo(e[0], e[1]); x.lineTo(e2[0], e2[1]); x.stroke();
    },
    /* 8) عين مركبة: تبليط سداسي داخل دائرة بأحجام تتناقص نحو الحافة + صفائح هيكل خارجي متراكبة */
    8(x, R, c, rnd) {
      const r = R * 0.55, hs = R * 0.042;
      x.save(); x.beginPath(); x.arc(0, 0, r, 0, TAU); x.clip();
      x.fillStyle = c.tint; x.fillRect(-r, -r, 2 * r, 2 * r);
      for (let q = -14; q <= 14; q++) for (let p = -14; p <= 14; p++) {
        const cx = (p + q / 2) * hs * Math.sqrt(3), cy = q * hs * 1.5, d = Math.hypot(cx, cy) / r; if (d > 1.05) continue;
        const s = hs * (1 - 0.35 * d * d) * 0.95; x.strokeStyle = (p * 7 + q * 3) % 11 === 0 ? GOLD : c.ink; x.lineWidth = R * 0.0035;
        x.beginPath(); for (let k = 0; k <= 6; k++) { const a = k / 6 * TAU + PI / 6, px = cx * (1 - 0.12 * d) + Math.cos(a) * s, py = cy * (1 - 0.12 * d) + Math.sin(a) * s; if (k) x.lineTo(px, py); else x.moveTo(px, py); } x.stroke();
        x.fillStyle = c.soft; x.globalAlpha = 0.5; dot(x, cx * (1 - 0.12 * d), cy * (1 - 0.12 * d), s * 0.25); x.globalAlpha = 1;
      }
      x.restore();
      x.strokeStyle = c.ink; ring(x, r, R * 0.012);
      const n = 16;
      for (let i = 0; i < n; i++) {
        const a0 = i / n * TAU, a1 = (i + 1.15) / n * TAU;
        x.strokeStyle = i % 2 ? c.ink : GOLD; x.lineWidth = R * 0.008;
        x.beginPath(); x.arc(0, 0, R * 0.66, a0, a1); x.arc(0, 0, R * 0.82, a1, a0, true); x.closePath(); x.stroke();
        x.lineWidth = R * 0.003; x.beginPath(); x.arc(0, 0, R * 0.74, a0 + 0.04, a1 - 0.04); x.stroke();
      }
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + PI / 6; x.strokeStyle = GOLD; x.lineWidth = R * 0.006; x.beginPath(); x.moveTo(Math.cos(a) * R * 0.84, Math.sin(a) * R * 0.84); x.lineTo(Math.cos(a) * R * 0.92, Math.sin(a) * R * 0.92); x.stroke(); x.fillStyle = GOLD; dot(x, Math.cos(a) * R * 0.93, Math.sin(a) * R * 0.93, R * 0.012); }
    },
    /* 9) تناظر خماسي: بتلات دولار الرمل بصفوف أقدام أنبوبية، وحلقات خماسية */
    9(x, R, c, rnd) {
      x.fillStyle = c.tint; x.beginPath(); x.arc(0, 0, R * 0.8, 0, TAU); x.fill();
      x.strokeStyle = c.ink; ring(x, R * 0.8, R * 0.012);
      for (let i = 0; i < 5; i++) {
        x.save(); x.rotate(i / 5 * TAU - PI / 2);
        x.strokeStyle = c.ink; x.lineWidth = R * 0.01; x.beginPath(); x.moveTo(R * 0.08, 0);
        x.bezierCurveTo(R * 0.25, -R * 0.17, R * 0.5, -R * 0.15, R * 0.62, 0); x.bezierCurveTo(R * 0.5, R * 0.15, R * 0.25, R * 0.17, R * 0.08, 0); x.stroke();
        for (let k = 0; k < 14; k++) { const t = 0.12 + k / 14 * 0.78, px = R * (0.08 + t * 0.54), w = Math.sin(t * PI) * R * 0.11; x.fillStyle = k % 4 === 0 ? GOLD : c.soft; dot(x, px, -w, R * 0.008); dot(x, px, w, R * 0.008); }
        x.strokeStyle = GOLD; x.lineWidth = R * 0.004; x.beginPath(); x.moveTo(R * 0.1, 0); x.lineTo(R * 0.6, 0); x.stroke();
        x.restore();
      }
      x.strokeStyle = c.soft; x.lineWidth = R * 0.005; x.beginPath();
      for (let k = 0; k <= 5; k++) { const a = k / 5 * TAU - PI / 2 + PI / 5, rr = R * 0.7; if (k) x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else x.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.stroke();
      for (let k = 0; k < 5; k++) { const a = k / 5 * TAU - PI / 2 + PI / 5; x.fillStyle = GOLD; dot(x, Math.cos(a) * R * 0.7, Math.sin(a) * R * 0.7, R * 0.02); }
      x.fillStyle = c.ink; dot(x, 0, 0, R * 0.05); x.fillStyle = GOLD; dot(x, 0, 0, R * 0.022);
    }
  };

  const cache = new Map();
  /* لوحة زخرفية مربعة بمقاس size (بكسل) — تُرسم مرة واحدة لكل فصل ومقاس */
  function plate(n, size) {
    n = MOTIFS[n] ? n : 1;
    const key = n + '|' + size;
    if (cache.has(key)) return cache.get(key);
    const cv = document.createElement('canvas'); cv.width = cv.height = size;
    const x = cv.getContext('2d'), R = size * 0.48, c = INK[n];
    x.translate(size / 2, size / 2); x.lineCap = 'round'; x.lineJoin = 'round';
    MOTIFS[n](x, R * 0.94, c, rng(1000 + n * 97));
    frame(x, R, c);
    if (cache.size > 12) { const first = cache.keys().next().value; cache.delete(first); }
    cache.set(key, cv);
    return cv;
  }
  function inkFor(n) { return INK[n] || INK[1]; }
  /* الفصل ← رقم الزخرفة: ch1..ch8 ← 1..8، والمرجعيات ← 9 */
  function motifFor(chapterId) { const m = /^ch(\d+)$/i.exec(String(chapterId || '')); const k = m ? parseInt(m[1], 10) : 9; return k >= 1 && k <= 9 ? k : 9; }
  function clear() { cache.clear(); }

  window.BioDividerOrnaments = { plate: plate, inkFor: inkFor, motifFor: motifFor, clear: clear, GOLD: GOLD, GOLD_HI: GOLD_HI, count: 9 };
})();
