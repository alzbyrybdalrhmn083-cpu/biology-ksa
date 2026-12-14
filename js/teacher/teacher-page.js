/**
 * صفحة «عن المعلم» — وحدة مستقلة تُركَّب في تبويب "teacher" عبر BioPortal.registerTab
 * - كل ما يظهر مأخوذ من teacher-data.js، والعناصر غير المنشورة لا تُعرض في أي مكان
 * - تحديث <title> والوصف و JSON-LD عند فتح التبويب، واستعادتها عند مغادرته
 * - دوال النموذج (buildModel وما يتبعها) نقية وقابلة للاختبار في Node
 */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BioTeacherPage = api;
})(typeof self !== 'undefined' ? self : this, function (root) {
  'use strict';

  /* السنة الهجرية الاحتياطية إن لم يدعم المتصفح تقويم أم القرى (1 محرم 1448 = 16 يونيو 2026) */
  const FALLBACK_HIJRI_YEAR = 1448;

  /* الأرقام العربية المشرقية مثل بقية المنصة (toAr في portal.js) */
  const toAr = v => String(v).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /** السنة الهجرية الحالية بتقويم أم القرى، مع التحقق من دعم التقويم فعلًا */
  function currentHijriYear(date) {
    try {
      const f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { year: 'numeric', timeZone: 'Asia/Riyadh' });
      if (f.resolvedOptions().calendar !== 'islamic-umalqura') throw new Error('calendar unsupported');
      const part = f.formatToParts(date || new Date()).find(p => p.type === 'year');
      const y = part ? parseInt(part.value, 10) : NaN;
      if (y > 1400 && y < 1600) return y;
    } catch (_) { /* يُستخدم الثابت أدناه */ }
    return FALLBACK_HIJRI_YEAR;
  }

  /** فرق السنوات الهجرية التقويمية (لا يدّعي دقة أكبر من البيانات) */
  function hijriYearsSince(startYear, date) {
    return Math.max(0, currentHijriYear(date) - startYear);
  }

  /** صياغة العدد مع تمييزه بحسب قواعد العربية */
  function hijriYearsPhrase(n) {
    if (n <= 0) return 'هذا العام الهجري';
    if (n === 1) return 'عام هجري واحد';
    if (n === 2) return 'عامان هجريان';
    if (n <= 10) return toAr(n) + ' أعوام هجرية';
    return toAr(n) + ' عامًا هجريًا';
  }

  const KIND = {
    education: { tag: 'مؤهل علمي', icon: 'cap' },
    experience: { tag: 'خبرة تدريسية', icon: 'flask' },
    leadership: { tag: 'قيادة', icon: 'compass' },
    license: { tag: 'رخصة مهنية', icon: 'seal' }
  };

  /* جُمل النبذة: كل جملة مرتبطة بعنصر في البيانات ولا تظهر إلا إذا كان منشورًا */
  const LEDE = [
    ['teacher-since-1434', m => 'معلم أحياء منذ عام ' + m.sinceLabel],
    ['bsc-biology-uqu', () => 'يحمل بكالوريوس أحياء مع إعداد تربوي من جامعة أم القرى'],
    ['head-of-biology', () => 'يرأس قسم الأحياء بثانوية عمر بن الخطاب'],
    ['community-lead-2026', (m, c) => 'يقود مجتمع الأحياء بإدارة تعليم جدة لعام ' + toAr(c.year.gregorian) + 'م']
  ];

  /* شريط الحقائق: مشتق من البيانات فقط */
  const FACTS = [
    ['teacher-since-1434', m => ({ value: 'منذ ' + m.sinceLabel, label: hijriYearsPhrase(m.years) + ' في تدريس الأحياء' })],
    ['head-of-biology', () => ({ value: 'رئيس قسم الأحياء', label: 'ثانوية عمر بن الخطاب' })],
    ['community-lead-2026', (m, c) => ({ value: 'قائد مجتمع الأحياء', label: 'تعليم جدة · ' + toAr(c.year.gregorian) + 'م' })],
    ['bsc-biology-uqu', () => ({ value: 'بكالوريوس أحياء', label: 'جامعة أم القرى · إعداد تربوي' })]
  ];

  /* الخط الزمني: عنوان قصير لكل محطة */
  const JOURNEY_TITLE = {
    'teacher-since-1434': 'بداية تدريس الأحياء',
    'head-of-biology': 'رئاسة قسم الأحياء',
    'community-lead-2026': 'قيادة مجتمع الأحياء'
  };

  /** توزيع البطاقات على صفوف متوازنة (حتى ثلاث في الصف) داخل شبكة من 12 عمودًا */
  function bentoSpans(n) {
    if (n <= 0) return [];
    if (n <= 3) return Array(n).fill(12 / n);
    const rows = Math.ceil(n / 3);
    const base = Math.floor(n / rows);
    const extra = n % rows;
    const spans = [];
    for (let r = 0; r < rows; r++) {
      const count = base + (r >= rows - extra ? 1 : 0);
      for (let i = 0; i < count; i++) spans.push(12 / count);
    }
    return spans;
  }

  /** نموذج العرض الكامل من البيانات (نقي، بلا DOM) */
  function buildModel(D, date) {
    const t = D.teacher;
    const published = D.publishedCredentials(t);
    const byId = Object.fromEntries(published.map(c => [c.id, c]));
    const placeholder = D.isPlaceholderName(t.name);
    const years = hijriYearsSince(t.teachingSince.hijriYear, date);
    const base = { years, sinceLabel: toAr(t.teachingSince.hijriYear) + 'هـ' };

    const lede = LEDE.filter(([id]) => byId[id]).map(([id, fn]) => fn(base, byId[id]));
    const ledeText = lede.length ? lede[0] + (lede.length > 1 ? '، و' + lede.slice(1).join('، و') : '') + '.' : '';

    const journey = published
      .filter(c => c.kind === 'experience' || c.kind === 'leadership')
      .map(c => ({
        id: c.id,
        when: c.kind === 'experience' ? base.sinceLabel : (c.year && c.year.gregorian ? toAr(c.year.gregorian) + 'م' : 'حاليًا'),
        title: JOURNEY_TITLE[c.id] || KIND[c.kind].tag,
        text: toAr(c.label)
      }));

    const spans = bentoSpans(published.length);
    const credentials = published.map((c, i) => ({
      id: c.id,
      kind: c.kind,
      tag: (KIND[c.kind] || KIND.education).tag,
      icon: (KIND[c.kind] || KIND.education).icon,
      label: toAr(c.label),
      span: spans[i]
    }));

    const name = placeholder ? '' : String(t.name).trim();
    const roleShort = 'معلم الأحياء ورئيس قسم الأحياء بثانوية عمر بن الخطاب';
    return {
      placeholder,
      name,
      heading: placeholder ? 'عن المعلم' : name,
      eyebrow: placeholder ? 'ثانوية عمر بن الخطاب · تعليم جدة' : 'عن المعلم · تعليم جدة',
      primaryTitle: t.primaryTitle,
      lede: ledeText,
      facts: FACTS.filter(([id]) => byId[id]).map(([id, fn]) => Object.assign({ id }, fn(base, byId[id]))),
      journey,
      credentials,
      portrait: {
        src: t.portrait.src,
        width: t.portrait.width,
        height: t.portrait.height,
        alt: placeholder ? 'صورة رسمية لمعلم الأحياء ورئيس قسم الأحياء بثانوية عمر بن الخطاب' : 'صورة رسمية للأستاذ ' + name + '، ' + roleShort
      },
      docTitle: placeholder ? 'عن المعلم | مناهج الأحياء' : name + ' — معلم الأحياء | مناهج الأحياء',
      description: ledeText,
      publishedIds: published.map(c => c.id)
    };
  }

  /** JSON-LD (ProfilePage → Person) — يعيد null ما دام الاسم مؤقتًا */
  function buildJsonLd(model, D, pageUrl) {
    if (model.placeholder) return null;
    const pub = D.publishedCredentials(D.teacher);
    const image = pageUrl ? new URL(model.portrait.src, pageUrl).href : model.portrait.src;
    return {
      '@context': 'https://schema.org',
      '@type': 'ProfilePage',
      mainEntity: {
        '@type': 'Person',
        name: model.name,
        jobTitle: model.primaryTitle,
        image,
        description: model.description,
        worksFor: { '@type': 'EducationalOrganization', name: 'ثانوية عمر بن الخطاب (تعليم جدة)' },
        alumniOf: pub.some(c => c.id === 'bsc-biology-uqu') ? { '@type': 'CollegeOrUniversity', name: 'جامعة أم القرى' } : undefined,
        hasCredential: pub.filter(c => c.kind === 'education' || c.kind === 'license').map(c => ({
          '@type': 'EducationalOccupationalCredential',
          name: c.label,
          credentialCategory: c.kind === 'license' ? 'license' : 'degree'
        }))
      }
    };
  }

  /* أيقونات SVG خطية (لا رموز تعبيرية) */
  const ICON = {
    cap: '<path d="M2 9.5 12 5l10 4.5-10 4.5z"/><path d="M6 11.3V16c0 1.4 2.7 3 6 3s6-1.6 6-3v-4.7"/><path d="M22 9.5V15"/>',
    flask: '<path d="M9 3h6"/><path d="M10 3v6.2L4.6 18.4A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.4-2.6L14 9.2V3"/><path d="M7.5 15h9"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
    seal: '<circle cx="12" cy="9.5" r="5.5"/><path d="m9.5 9.6 1.7 1.6 3.3-3.4"/><path d="M8.6 14 7 21l5-2.6L17 21l-1.6-7"/>',
    arrow: '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>'
  };
  const svg = (name, size) => `<svg width="${size || 20}" height="${size || 20}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICON[name]}</svg>`;

  function renderHTML(m) {
    return `
<article class="tch" aria-labelledby="tch-name">
  <section class="tch-hero">
    <div class="tch-hero-copy">
      <p class="tch-eyebrow"><span class="tch-eyebrow-line" aria-hidden="true"></span>${esc(m.eyebrow)}</p>
      <h1 class="tch-name" id="tch-name">${esc(m.heading)}</h1>
      <p class="tch-role">${esc(m.primaryTitle)}</p>
      ${m.lede ? `<p class="tch-lede">${esc(m.lede)}</p>` : ''}
    </div>
    <figure class="tch-portrait">
      <span class="tch-arch" aria-hidden="true"></span>
      <img class="tch-portrait-img" src="${esc(m.portrait.src)}" alt="${esc(m.portrait.alt)}"
           width="${m.portrait.width}" height="${m.portrait.height}" fetchpriority="high" decoding="async">
      <span class="tch-fallback" role="img" aria-label="${esc(m.portrait.alt)}">
        <span class="tch-fallback-tile" aria-hidden="true">أ</span>
      </span>
    </figure>
  </section>

  ${m.facts.length ? `
  <ul class="tch-facts" aria-label="حقائق سريعة">
    ${m.facts.map(f => `<li class="tch-fact"><span class="tch-fact-v">${esc(f.value)}</span><span class="tch-fact-l">${esc(f.label)}</span></li>`).join('')}
  </ul>` : ''}

  ${m.journey.length ? `
  <section class="tch-sec" aria-labelledby="tch-journey-h" data-tch-reveal>
    <header class="tch-sec-head">
      <p class="tch-sec-kicker">المسيرة</p>
      <h2 id="tch-journey-h">التدريس والقيادة</h2>
    </header>
    <ol class="tch-timeline">
      ${m.journey.map(j => `
      <li class="tch-step">
        <span class="tch-step-dot" aria-hidden="true"></span>
        <span class="tch-step-when">${esc(j.when)}</span>
        <h3 class="tch-step-title">${esc(j.title)}</h3>
        <p class="tch-step-text">${esc(j.text)}</p>
      </li>`).join('')}
    </ol>
  </section>` : ''}

  ${m.credentials.length ? `
  <section class="tch-sec" aria-labelledby="tch-cred-h" data-tch-reveal>
    <header class="tch-sec-head">
      <p class="tch-sec-kicker">المؤهلات</p>
      <h2 id="tch-cred-h">المؤهلات والاعتمادات</h2>
    </header>
    <ul class="tch-bento" data-count="${m.credentials.length}">
      ${m.credentials.map(c => `
      <li class="tch-tile tch-tile--${esc(c.kind)}" style="--tch-span:${c.span}" data-id="${esc(c.id)}">
        <span class="tch-tile-icon">${svg(c.icon, 22)}</span>
        <span class="tch-tile-tag">${esc(c.tag)}</span>
        <p class="tch-tile-label">${esc(c.label)}</p>
      </li>`).join('')}
    </ul>
  </section>` : ''}

  <footer class="tch-close" data-tch-reveal>
    <p>تصفّح فصول مقرر أحياء ١ التفاعلية ومجسماتها ثلاثية الأبعاد.</p>
    <button type="button" class="tch-cta" data-tch-go="courses"><span>استكشف المقرر</span>${svg('arrow', 16)}</button>
  </footer>
</article>`;
  }

  /* ===================== التركيب في المتصفح ===================== */
  function mount(container, ctx) {
    const D = root.BioTeacherData;
    if (!D) { container.textContent = ''; return; }
    const doc = container.ownerDocument;
    const m = buildModel(D, new Date());
    container.innerHTML = renderHTML(m);

    // الصورة: بديل أنيق إن غاب الملف أو فشل تحميله
    const fig = container.querySelector('.tch-portrait');
    const img = container.querySelector('.tch-portrait-img');
    const fail = () => fig.classList.add('is-fallback');
    if (img) {
      img.addEventListener('error', fail, { once: true });
      if (img.complete && img.naturalWidth === 0) fail();
    }

    const go = container.querySelector('[data-tch-go]');
    if (go) go.onclick = () => ctx && typeof ctx.switchTab === 'function' && ctx.switchTab(go.dataset.tchGo);

    // ظهور هادئ للأقسام (لا يعمل مع تقليل الحركة، والمحتوى ظاهر دون JS)
    let io = null;
    const art = container.querySelector('.tch');
    const motionOK = root.matchMedia && root.matchMedia('(prefers-reduced-motion: no-preference)').matches;
    if (art && motionOK && 'IntersectionObserver' in root) {
      art.classList.add('tch-anim');
      io = new IntersectionObserver(entries => {
        entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
      art.querySelectorAll('[data-tch-reveal]').forEach(el => io.observe(el));
    }

    // العنوان والوصف و JSON-LD (تُستعاد عند مغادرة التبويب)
    const prevTitle = doc.title;
    const metaDesc = doc.querySelector('meta[name="description"]');
    const prevDesc = metaDesc ? metaDesc.getAttribute('content') : null;
    doc.title = m.docTitle;
    if (metaDesc && m.description) metaDesc.setAttribute('content', m.description);

    let ld = null;
    const data = buildJsonLd(m, D, root.location && root.location.href);
    if (data) {
      ld = doc.createElement('script');
      ld.type = 'application/ld+json';
      ld.id = 'tch-jsonld';
      ld.textContent = JSON.stringify(data).replace(/</g, '\\u003c');
      doc.head.appendChild(ld);
    }

    return function cleanup() {
      if (io) io.disconnect();
      doc.title = prevTitle;
      if (metaDesc && prevDesc !== null) metaDesc.setAttribute('content', prevDesc);
      if (ld) ld.remove();
    };
  }

  if (typeof window !== 'undefined' && root === window) {
    const register = () => window.BioPortal && window.BioPortal.registerTab('teacher', mount);
    if (window.BioPortal) register();
    else window.addEventListener('DOMContentLoaded', register);
  }

  return { buildModel, buildJsonLd, renderHTML, bentoSpans, currentHijriYear, hijriYearsSince, hijriYearsPhrase, toAr };
});
