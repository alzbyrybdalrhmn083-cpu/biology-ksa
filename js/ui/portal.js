/**
 * البوابة الموحّدة لمنصة biology-ksa
 * - الواجهة الافتتاحية (الهيرو + حلزون DNA + بطاقات المقررات بأغلفتها)
 * - استوديو المقرر (الكتاب ثلاثي الأبعاد العائم + بطاقات الفصول الثمانية المصوّرة)
 * - تبويبات علوية مستقلة تشمل (الكتب الإلكترونية، الاختبارات، الأدوات، المكتبة، عن المعلم)
 * - تبديل سلس بدون قلتش مع أنميشن تفتّح دائري بين الوضع الداكن والفاتح
 */
(() => {
  'use strict';

  const STYLE_ID = 'prtl-merged-styles';
  const ROOT_ID = 'bio-portal-root';
  const NAV_ID = 'prtl-floating-nav';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const TABS = [
    { id: 'home', label: 'الرئيسية' },
    { id: 'courses', label: 'مقرراتي' },
    { id: 'ebooks', label: 'الكتب الإلكترونية' },
    { id: 'exams', label: 'الاختبارات والتحصيلي' },
    { id: 'tools', label: 'أدوات الأحياء' },
    { id: 'about', label: 'عن الموقع' },
    { id: 'teacher', label: 'عن المعلم' }
  ];

  /* المقررات من سجلّ المقررات (js/courses): بطاقة الرئيسية، قائمة «مقرراتي»، والكتاب العائم */
  const Courses = window.BioCourses;
  const bookCache = new Map();
  function toBook(c) {
    if (bookCache.has(c.id)) return bookCache.get(c.id);
    const t = c.theme || {};
    const b = {
      id: c.id,
      code: c.code || '',
      title: c.title,
      subtitle: c.subtitle || '',
      desc: c.desc || '',
      coverUrl: (c.cover && c.cover.imageUrl) || '',
      icon: c.icon || '📘',
      spineColor: t.spineColor,
      accentColor: t.accentColor,
      backColor: t.backColor,
      chapterImages: (c.assets && c.assets.chapterImages) || '',
      available: !!c.available,
      preparing: !!c.preparing
    };
    bookCache.set(c.id, b);
    return b;
  }
  const BOOKS = Courses.list().map(toBook);

  const ICONS = {
    search: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`,
    arrowLeft: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>`,
    arrowRight: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`,
    home: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/></svg>`,
    book: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>`,
    chapters: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="7" x="3" y="3" rx="1.5"/><rect width="7" height="7" x="14" y="3" rx="1.5"/><rect width="7" height="7" x="14" y="14" rx="1.5"/><rect width="7" height="7" x="3" y="14" rx="1.5"/></svg>`,
    sun: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5"/></svg>`,
    moon: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>`,
    full: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>`,
    drag: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>`
  };

  const tabRenderers = new Map();
  let activeTabCleanup = null;

  function detectInitialTheme() {
    try {
      const saved = localStorage.getItem('bio.theme');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch (_) {}
    return 'dark';
  }

  const state = {
    theme: detectInitialTheme(),
    activeTab: 'home',
    courseStep: 'chapters',
    portalVisible: true,
    selectedId: Courses.activeId(),
    chapters: [],
    pages: [],
    lastLesson: null,
    hero3d: null,
    helix: null,
    entering: false
  };

  const toAr = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const getBook = () => BOOKS.find(b => b.id === state.selectedId) || BOOKS[0];

  function applyTheme(nextTheme) {
    state.theme = nextTheme === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.theme = state.theme;
    try { localStorage.setItem('bio.theme', state.theme); } catch (_) {}

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', state.theme === 'dark' ? '#04130f' : '#F6F5F0');

    const innerIcon = document.getElementById('themeIcon');
    if (innerIcon) innerIcon.setAttribute('href', state.theme === 'dark' ? '#i-sun' : '#i-moon');

    if (state.helix) state.helix.recolor();
    updateHeaderActions();
    updateNavThemeIcon();
  }

  /* شاشة الكتاب ثلاثي الأبعاد: الداكن إجباري دون المساس بثيم المستخدم المحفوظ */
  function setBookDarkLock(on) {
    const html = document.documentElement;
    html.classList.toggle('bio-book-dark', on);
    const t = on ? 'dark' : state.theme;
    if (html.dataset.theme !== t) {
      html.dataset.theme = t;
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', t === 'dark' ? '#04130f' : '#F6F5F0');
      if (state.helix) state.helix.recolor();
      window.BioKSA?.emit('theme:change', { theme: t });
    }
  }

  function animateThemeChange(nextTheme, e) {
    const html = document.documentElement;
    if (reducedMotion || !document.startViewTransition) {
      html.classList.add('prtl-no-trans');
      applyTheme(nextTheme);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => html.classList.remove('prtl-no-trans'));
      });
      return;
    }

    const btn = e && e.currentTarget ? e.currentTarget.getBoundingClientRect() : null;
    const x = btn ? btn.left + btn.width / 2 : window.innerWidth / 2;
    const y = btn ? btn.top + btn.height / 2 : 36;
    const maxR = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    html.classList.add('prtl-no-trans');
    const transition = document.startViewTransition(() => {
      applyTheme(nextTheme);
    });

    transition.ready.then(() => {
      html.classList.remove('prtl-no-trans');
      html.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${maxR}px at ${x}px ${y}px)`
          ]
        },
        {
          duration: 480,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)'
        }
      );
    }).catch(() => {
      html.classList.remove('prtl-no-trans');
    });
  }

  function toggleFullscreen() {
    const rootEl = document.documentElement;
    const active = document.fullscreenElement || document.webkitFullscreenElement;
    const req = rootEl.requestFullscreen || rootEl.webkitRequestFullscreen;
    const exit = document.exitFullscreen || document.webkitExitFullscreen;
    if (active && exit) return exit.call(document);
    if (req) {
      const res = req.call(rootEl);
      if (res && res.catch) res.catch(() => {});
    }
  }

  /* =====================================================================
     محرك حلزون الـ DNA المضيء
     ===================================================================== */
  function createHelix(canvas) {
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    let frame = 0;
    let active = false;
    let phase = 0;
    let colors = ['#34d399', '#67e8f9', '#e9c979'];

    function recolor() {
      const css = getComputedStyle(document.documentElement);
      colors = ['--ed-em', '--ed-cyan', '--ed-gold'].map(v => css.getPropertyValue(v).trim() || '#34d399');
      draw();
    }

    function draw() {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const count = 24;
      const radius = Math.min(w * 0.22, 100);
      const dots = [];

      for (let i = 0; i < count; i++) {
        const angle = phase + i * 0.43;
        const y = h * 0.06 + (h * 0.88 * i) / (count - 1);
        const a = { x: w / 2 + Math.cos(angle) * radius, y, z: Math.sin(angle), c: colors[0] };
        const b = { x: w / 2 - Math.cos(angle) * radius, y, z: -Math.sin(angle), c: colors[1] };

        ctx.globalAlpha = 0.28;
        ctx.strokeStyle = colors[2];
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(a.x, y);
        ctx.lineTo(b.x, y);
        ctx.stroke();

        dots.push(a, b);
      }

      dots.sort((p, q) => p.z - q.z).forEach(d => {
        const size = 5.5 + d.z * 3;
        ctx.fillStyle = d.c;
        ctx.globalAlpha = 0.13;
        ctx.beginPath();
        ctx.arc(d.x, d.y, size * 2.35, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = 0.62 + d.z * 0.38;
        ctx.beginPath();
        ctx.arc(d.x, d.y, size, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    }

    function tick() {
      if (!active) return;
      phase += 0.012;
      draw();
      frame = requestAnimationFrame(tick);
    }

    function toggle(on) {
      active = !!on;
      cancelAnimationFrame(frame);
      if (!active) return;
      recolor();
      if (!reducedMotion) frame = requestAnimationFrame(tick);
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) cancelAnimationFrame(frame);
      else if (active && state.portalVisible && state.activeTab === 'home') toggle(true);
    });
    window.addEventListener('resize', () => { if (active) draw(); });

    return { toggle, recolor, draw };
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = `
      /* منع القلتش البصري أثناء تبديل المظهر وتفعيل التفتّح الدائري */
      html.prtl-no-trans *,
      html.prtl-no-trans *::before,
      html.prtl-no-trans *::after {
        transition: none !important;
      }
      ::view-transition-old(root),
      ::view-transition-new(root) {
        animation: none;
        mix-blend-mode: normal;
      }
      ::view-transition-new(root) {
        z-index: 99999;
      }

      #${ROOT_ID} {
        position: fixed;
        inset: 0;
        z-index: 9990;
        direction: rtl;
        font-family: var(--ed-font);
        color: var(--ed-ink);
        background-color: var(--ed-bg);
        overflow-y: auto;
        overflow-x: hidden;
        opacity: 1;
        transform: scale(1);
        transition: opacity 0.42s var(--ed-ease), transform 0.45s var(--ed-ease), visibility 0.42s;
      }
      #${ROOT_ID}.is-hidden {
        opacity: 0;
        transform: scale(1.02);
        visibility: hidden;
        pointer-events: none;
      }

      .prtl-aurora {
        position: fixed;
        inset: 0;
        z-index: 0;
        pointer-events: none;
        background:
          radial-gradient(60vmax 45vmax at 90% -5%, rgba(16, 185, 129, 0.24), transparent 65%),
          radial-gradient(50vmax 40vmax at -5% 25%, rgba(34, 211, 238, 0.13), transparent 65%),
          radial-gradient(45vmax 35vmax at 55% 110%, rgba(233, 201, 121, 0.12), transparent 65%);
      }
      html.bio-book-dark #ui-btn-theme,
      html.bio-book-dark #prtlNavTheme,
      html.bio-book-dark #prtlNavTheme + .prtl-nav-sep,
      html.bio-book-dark .prtl-nav-sep:has(+ #prtlNavTheme) { display: none !important; }
      :root[data-theme="light"] .prtl-aurora {
        background:
          radial-gradient(60vmax 45vmax at 90% -5%, rgba(15, 110, 101, 0.09), transparent 65%),
          radial-gradient(50vmax 40vmax at -5% 25%, rgba(184, 116, 37, 0.08), transparent 65%),
          radial-gradient(45vmax 35vmax at 55% 110%, rgba(15, 110, 101, 0.06), transparent 65%);
      }

      .prtl-container {
        position: relative;
        z-index: 1;
        max-width: 1240px;
        min-height: 100vh;
        margin: 0 auto;
        padding: 16px 24px 56px;
        display: flex;
        flex-direction: column;
      }

      /* ========== الشريط العلوي الموحد ========== */
      .prtl-hud {
        position: sticky;
        top: 12px;
        z-index: 40;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 8px 12px;
        border-radius: 999px;
        background: var(--ed-glass);
        border: 1px solid var(--ed-line);
        -webkit-backdrop-filter: blur(16px) saturate(1.4);
        backdrop-filter: blur(16px) saturate(1.4);
        box-shadow: var(--ed-shadow);
      }
      .prtl-brand {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-shrink: 0;
        cursor: pointer;
      }
      .prtl-brand-mark {
        width: 38px;
        height: 38px;
        border-radius: 50%;
        display: grid;
        place-items: center;
        font-size: 17px;
        background: linear-gradient(135deg, rgba(52, 211, 153, 0.28), rgba(233, 201, 121, 0.28));
        border: 1px solid var(--ed-line);
      }
      :root[data-theme="light"] .prtl-brand-mark {
        background: linear-gradient(135deg, rgba(15, 110, 101, 0.14), rgba(184, 116, 37, 0.14));
      }
      .prtl-brand-text b {
        display: block;
        font-family: var(--ed-head);
        font-size: 14px;
        font-weight: 700;
        color: var(--ed-ink);
        line-height: 1.3;
      }
      .prtl-brand-text small {
        display: block;
        font-size: 11px;
        color: var(--ed-ink-soft);
      }

      .prtl-tabs {
        display: flex;
        align-items: center;
        gap: 2px;
        padding: 4px;
        border-radius: 999px;
        background: var(--ed-surface);
        border: 1px solid var(--ed-line);
        overflow-x: auto;
        scrollbar-width: none;
      }
      .prtl-tabs::-webkit-scrollbar { display: none; }
      .prtl-tab {
        appearance: none;
        white-space: nowrap;
        padding: 6px 12px;
        border-radius: 999px;
        border: none;
        background: transparent;
        color: var(--ed-ink-soft);
        font-family: inherit;
        font-size: 12.5px;
        font-weight: 600;
        cursor: pointer;
        transition: color 0.2s, background-color 0.2s, box-shadow 0.2s;
      }
      .prtl-tab:hover {
        color: var(--ed-ink);
        background: var(--ed-surface-2);
      }
      .prtl-tab.is-active {
        background: linear-gradient(120deg, var(--ed-em), var(--ed-cyan));
        color: var(--ed-on-em);
        font-weight: 700;
        box-shadow: 0 6px 18px -6px var(--ed-em);
      }
      :root[data-theme="light"] .prtl-tab.is-active {
        background: var(--ed-em);
        color: #FFFFFF;
        box-shadow: 0 4px 14px -4px rgba(15, 110, 101, 0.45);
      }

      .prtl-tools {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-shrink: 0;
      }
      .prtl-hud-btn {
        appearance: none;
        width: 38px;
        height: 38px;
        border-radius: 50%;
        border: 1px solid var(--ed-line);
        background: var(--ed-surface);
        color: var(--ed-ink);
        display: grid;
        place-items: center;
        cursor: pointer;
        transition: background-color 0.2s, transform 0.2s var(--ed-ease), color 0.2s, border-color 0.2s;
      }
      .prtl-hud-btn:hover {
        background: var(--ed-surface-2);
        color: var(--ed-em);
        border-color: var(--ed-line-strong);
      }
      .prtl-hud-btn:active { transform: scale(0.92); }

      /* الأزرار العامة */
      .prtl-btn {
        appearance: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 11px 24px;
        border-radius: 999px;
        font-family: inherit;
        font-size: 14px;
        font-weight: 700;
        cursor: pointer;
        border: 1px solid transparent;
        transition: transform 0.25s var(--ed-ease), box-shadow 0.25s, border-color 0.25s;
      }
      .prtl-btn:hover:not(:disabled) { transform: translateY(-2px); }
      .prtl-btn:active:not(:disabled) { transform: scale(0.97); }
      .prtl-btn:disabled { opacity: 0.45; cursor: not-allowed; }
      .prtl-btn.sm { padding: 8px 15px; font-size: 12.5px; }

      .prtl-btn-primary {
        background: linear-gradient(120deg, var(--ed-em), var(--ed-cyan));
        color: var(--ed-on-em);
        box-shadow: 0 14px 34px -14px var(--ed-em);
      }
      :root[data-theme="light"] .prtl-btn-primary {
        background: var(--ed-em);
        color: #FFFFFF;
        box-shadow: 0 10px 24px -10px rgba(15, 110, 101, 0.5);
      }
      .prtl-btn-ghost {
        background: var(--ed-surface);
        color: var(--ed-ink);
        border-color: var(--ed-line);
      }
      .prtl-btn-ghost:hover:not(:disabled) {
        border-color: var(--ed-em);
        color: var(--ed-em);
      }

      .is-hidden { display: none !important; }
      @keyframes prtlEnter {
        from { opacity: 0; transform: translateY(14px); }
        to { opacity: 1; transform: translateY(0); }
      }

      /* =====================================================================
         1) الواجهة الافتتاحية (الهيرو + حلزون DNA + المقررات)
         ===================================================================== */
      .prtl-home { animation: prtlEnter 0.45s var(--ed-ease) backwards; }

      .prtl-hero {
        display: grid;
        grid-template-columns: 1.1fr 0.9fr;
        align-items: center;
        gap: 32px;
        min-height: min(620px, calc(100vh - 115px));
        padding-top: 18px;
      }
      .prtl-pill {
        display: inline-block;
        padding: 5px 16px;
        border-radius: 999px;
        border: 1px solid var(--ed-line);
        background: var(--ed-surface);
        color: var(--ed-gold);
        font-size: 13.5px;
        font-weight: 600;
      }
      .prtl-hero h1 {
        font-family: var(--ed-head);
        font-size: clamp(2.3rem, 5.4vw, 4.15rem);
        font-weight: 800;
        margin: 16px 0 14px;
        line-height: 1.3;
        color: var(--ed-ink);
      }
      .prtl-grad {
        background: linear-gradient(100deg, var(--ed-gold), var(--ed-em) 50%, var(--ed-cyan));
        -webkit-background-clip: text;
        background-clip: text;
        color: transparent;
      }
      .prtl-hero-copy > p {
        color: var(--ed-ink-soft);
        font-size: 16.5px;
        line-height: 1.85;
        max-width: 34rem;
        margin: 0;
      }

      .prtl-hero-actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 12px;
        margin: 26px 0 24px;
      }

      /* بطاقة الأستاذ وليد */
      .prtl-teacher {
        display: inline-flex;
        align-items: center;
        gap: 12px;
        padding: 7px 9px 7px 18px;
        border-radius: 999px;
        background: var(--ed-surface);
        border: 1px solid var(--ed-line);
        cursor: pointer;
        transition: border-color 0.2s, transform 0.2s var(--ed-ease);
      }
      .prtl-teacher:hover {
        border-color: var(--ed-em);
        transform: translateY(-1px);
      }
      .prtl-avatar {
        width: 46px;
        height: 46px;
        border-radius: 50%;
        display: grid;
        place-items: center;
        font-family: var(--ed-head);
        font-weight: 800;
        font-size: 17px;
        color: #1d1503;
        background: linear-gradient(135deg, #f6e3ab, #c9a24a);
        position: relative;
        overflow: hidden;
        flex-shrink: 0;
      }
      .prtl-avatar img {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        border-radius: 50%;
        object-fit: cover;
        object-position: 50% 20%;
      }
      .prtl-teacher > span:last-child {
        display: flex;
        flex-direction: column;
        line-height: 1.45;
      }
      .prtl-teacher small { color: var(--ed-gold); font-size: 11.5px; font-weight: 600; }
      .prtl-teacher b { font-size: 14.5px; color: var(--ed-ink); }

      /* مسرح الـ DNA والبطاقات العائمة */
      .prtl-stage {
        position: relative;
        height: 500px;
        perspective: 1000px;
        --px: 0;
        --py: 0;
      }
      .prtl-halo {
        position: absolute;
        inset: 8% 4%;
        border-radius: 50%;
        border: 1px solid var(--ed-line);
        background: radial-gradient(circle, rgba(52, 211, 153, 0.17), transparent 68%);
      }
      :root[data-theme="light"] .prtl-halo {
        background: radial-gradient(circle, rgba(15, 110, 101, 0.1), transparent 68%);
      }
      .prtl-stage canvas {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        transform: translate(calc(var(--px) * -10px), calc(var(--py) * -10px));
      }
      .prtl-float {
        position: absolute;
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 11px 17px;
        border-radius: 18px;
        background: var(--ed-glass);
        backdrop-filter: blur(12px);
        border: 1px solid var(--ed-line);
        box-shadow: var(--ed-shadow);
        font-size: 13.5px;
        font-weight: 600;
        color: var(--ed-ink);
        white-space: nowrap;
        translate: calc(var(--px) * 22px) calc(var(--py) * 22px);
        animation: prtlBob 6s ease-in-out infinite;
      }
      .prtl-float span { font-size: 19px; }
      .prtl-f1 { top: 14%; right: 0; }
      .prtl-f2 { top: 47%; left: 0; animation-delay: -2s; }
      .prtl-f3 { bottom: 10%; right: 6%; animation-delay: -4s; }
      @keyframes prtlBob { 50% { transform: translateY(-14px); } }

      /* ========== قسم المقررات الدراسية (كل كتاب وتحته اسمه) ========== */
      .prtl-sec-head {
        text-align: center;
        margin: 46px 0 28px;
        scroll-margin-top: 90px;
      }
      .prtl-sec-head h2 {
        margin: 0 0 6px;
        font-family: var(--ed-head);
        font-size: clamp(1.5rem, 3vw, 2.1rem);
        font-weight: 800;
        color: var(--ed-ink);
      }
      .prtl-sec-head p { margin: 0; color: var(--ed-ink-soft); font-size: 14.5px; }

      .prtl-courses {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 18px;
      }
      .prtl-course {
        appearance: none;
        position: relative;
        text-align: right;
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding: 20px;
        min-height: 345px;
        border-radius: 26px;
        background: var(--ed-surface);
        border: 1px solid var(--ed-line);
        box-shadow: var(--ed-shadow);
        color: var(--ed-ink);
        font-family: inherit;
        overflow: hidden;
        transition: transform 0.3s var(--ed-ease), border-color 0.3s, box-shadow 0.3s;
      }
      .prtl-course::before {
        content: "";
        position: absolute;
        inset: 0;
        background: radial-gradient(260px circle at var(--mx, 80%) var(--my, 0%), rgba(52, 211, 153, 0.2), transparent 70%);
        pointer-events: none;
      }
      :root[data-theme="light"] .prtl-course::before {
        background: radial-gradient(260px circle at var(--mx, 80%) var(--my, 0%), rgba(15, 110, 101, 0.09), transparent 70%);
      }
      .prtl-course.is-open { cursor: pointer; }
      .prtl-course:focus-visible, .prtl-book-item:focus-visible, .prtl-ch-card:focus-visible {
        outline: 3px solid var(--ed-em); outline-offset: 3px;
      }
      .prtl-course.is-open:hover {
        border-color: var(--ed-em);
        transform: translateY(-6px);
      }
      .prtl-course.is-soon {
        box-shadow: none;
        border-style: dashed;
        cursor: default;
      }
      .prtl-course.is-soon .prtl-course-cover-box,
      .prtl-course.is-soon h3 { opacity: 0.58; }

      .prtl-badge {
        position: absolute;
        top: 16px;
        inset-inline-start: 16px;
        z-index: 2;
        font-size: 11.5px;
        padding: 2px 11px;
        border-radius: 999px;
        border: 1px solid var(--ed-line);
        color: var(--ed-gold);
        background: var(--ed-solid);
        font-weight: 600;
      }
      .prtl-badge.on {
        background: var(--ed-em);
        color: var(--ed-on-em);
        border-color: transparent;
        font-weight: 700;
      }

      .prtl-course-cover-box {
        height: 186px;
        margin-top: 16px;
        border-radius: 18px;
        background: var(--ed-bg-subtle);
        border: 1px solid var(--ed-line);
        display: grid;
        place-items: center;
        padding: 12px;
        position: relative;
        overflow: hidden;
      }
      .prtl-course-img {
        height: 160px;
        width: auto;
        max-width: 128px;
        object-fit: cover;
        border-radius: 5px 10px 10px 5px;
        box-shadow: -8px 12px 24px rgba(0, 0, 0, 0.34);
        transition: transform 0.35s var(--ed-ease);
      }
      .prtl-course.is-open:hover .prtl-course-img {
        transform: scale(1.06) rotate(-1.5deg);
      }
      .prtl-course-fallback {
        width: 118px;
        height: 158px;
        border-radius: 5px 10px 10px 5px;
        background: var(--ed-solid);
        border: 1px solid var(--ed-line);
        box-shadow: -6px 10px 20px rgba(0, 0, 0, 0.22);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 10px;
        text-align: center;
      }
      .prtl-course-fallback .emo { font-size: 36px; line-height: 1; }
      .prtl-course-fallback small {
        font-size: 10.5px;
        font-weight: 700;
        color: var(--ed-gold);
        letter-spacing: 0.04em;
      }

      .prtl-course-info {
        display: flex;
        flex-direction: column;
        gap: 5px;
        flex: 1;
        padding-top: 4px;
      }
      .prtl-course-info h3 {
        margin: 0;
        font-family: var(--ed-head);
        font-size: 19px;
        font-weight: 800;
        color: var(--ed-ink);
      }
      .prtl-course-meta {
        margin: 0;
        color: var(--ed-ink-soft);
        font-size: 12.5px;
        line-height: 1.5;
      }
      .prtl-bar {
        height: 6px;
        border-radius: 99px;
        background: var(--ed-surface-2);
        overflow: hidden;
        margin-top: auto;
      }
      .prtl-bar i {
        display: block;
        height: 100%;
        width: 0;
        border-radius: inherit;
        background: linear-gradient(to left, var(--ed-em), var(--ed-cyan));
        transition: width 0.5s var(--ed-ease);
      }
      .prtl-course-go {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-top: 4px;
        color: var(--ed-em);
        font-size: 13px;
        font-weight: 700;
      }
      .prtl-footer {
        text-align: center;
        color: var(--ed-ink-soft);
        font-size: 13px;
        margin-top: 56px;
        padding-top: 22px;
        border-top: 1px solid var(--ed-line);
      }

      /* =====================================================================
         2) استوديو المقرر (الكتاب ثلاثي الأبعاد + الفصول الثمانية المصوّرة)
         ===================================================================== */
      .prtl-main {
        flex: 1;
        display: grid;
        grid-template-columns: minmax(0, 1.08fr) minmax(340px, 0.92fr);
        gap: 44px;
        align-items: center;
        padding: 28px 0 12px;
        animation: prtlEnter 0.35s var(--ed-ease) backwards;
      }
      .prtl-main.is-chapters {
        align-items: start;
        grid-template-columns: minmax(0, 1.32fr) minmax(300px, 0.68fr);
        gap: 36px;
      }
      .prtl-stage-wrap {
        position: sticky;
        top: 86px;
        display: flex;
        flex-direction: column;
        align-items: center;
      }
      .prtl-stage-frame {
        position: relative;
        width: 100%;
        height: 490px;
        border-radius: 28px;
        background: var(--ed-stage-bg);
        border: 1px solid var(--ed-line);
        box-shadow: var(--ed-shadow);
        overflow: hidden;
      }
      .prtl-main.is-chapters .prtl-stage-frame { height: 400px; }
      .prtl-canvas-mount { width: 100%; height: 100%; }
      .prtl-stage-hint {
        position: absolute;
        bottom: 16px;
        left: 50%;
        transform: translateX(-50%);
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 5px 12px;
        border-radius: 999px;
        background: var(--ed-glass);
        backdrop-filter: blur(8px);
        border: 1px solid var(--ed-line);
        font-size: 11.5px;
        font-weight: 600;
        color: var(--ed-ink-soft);
        pointer-events: none;
        white-space: nowrap;
      }
      .prtl-stage-caption { margin-top: 14px; text-align: center; }
      .prtl-stage-caption strong { display: block; font-size: 15.5px; font-weight: 700; color: var(--ed-ink); }
      .prtl-stage-caption span { font-size: 12.5px; color: var(--ed-ink-soft); }

      .prtl-kicker {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 12.5px;
        font-weight: 700;
        color: var(--ed-em);
        margin-bottom: 10px;
      }
      .prtl-kicker-line { width: 24px; height: 2px; background: var(--ed-gold); border-radius: 2px; }
      .prtl-title {
        margin: 0 0 12px;
        font-family: var(--ed-head);
        font-size: clamp(28px, 3.6vw, 40px);
        font-weight: 800;
        line-height: 1.24;
        color: var(--ed-ink);
      }
      .prtl-desc {
        margin: 0 0 24px;
        font-size: 15px;
        line-height: 1.8;
        color: var(--ed-ink-soft);
        max-width: 540px;
      }

      .prtl-book-list {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
        margin-bottom: 24px;
      }
      .prtl-book-item {
        appearance: none;
        text-align: right;
        padding: 15px 16px;
        border-radius: 18px;
        border: 1px solid var(--ed-line);
        background: var(--ed-surface);
        font-family: inherit;
        cursor: pointer;
        display: flex;
        flex-direction: column;
        gap: 5px;
        transition: border-color 0.2s, transform 0.2s, box-shadow 0.2s;
        box-shadow: var(--ed-shadow-sm);
      }
      .prtl-book-item:hover { border-color: var(--ed-line-strong); transform: translateY(-2px); }
      .prtl-book-item.is-selected {
        border-color: var(--ed-em);
        box-shadow: 0 0 0 1px var(--ed-em), var(--ed-shadow-sm);
      }
      .prtl-book-item-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
      .prtl-book-item strong { font-size: 16px; font-weight: 700; color: var(--ed-ink); }
      .prtl-pill-sm { font-size: 11px; font-weight: 700; padding: 2px 9px; border-radius: 999px; }
      .prtl-pill-open { background: var(--ed-em-soft); color: var(--ed-em); }
      .prtl-pill-soon { background: var(--ed-surface-2); color: var(--ed-ink-muted); }
      .prtl-book-item span.prtl-sub { font-size: 12px; color: var(--ed-ink-soft); line-height: 1.45; }
      .prtl-cta-row { display: flex; align-items: center; flex-wrap: wrap; gap: 12px; }

      .prtl-ch-head {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 12px;
        margin-bottom: 20px;
      }
      .prtl-ch-head h2 { margin: 0; font-family: var(--ed-head); font-size: 25px; font-weight: 800; color: var(--ed-ink); }
      .prtl-ch-head p { margin: 4px 0 0; font-size: 13.5px; color: var(--ed-ink-soft); }

      .prtl-ch-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
      .prtl-ch-card {
        appearance: none;
        text-align: right;
        width: 100%;
        padding: 0;
        border-radius: 20px;
        border: 1px solid var(--ed-line);
        background: var(--ed-surface);
        color: var(--ed-ink);
        font-family: inherit;
        cursor: pointer;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        box-shadow: var(--ed-shadow-sm);
        transition: border-color 0.24s, transform 0.24s var(--ed-ease), box-shadow 0.24s;
      }
      .prtl-ch-card:hover {
        border-color: var(--ed-em);
        transform: translateY(-4px);
        box-shadow: var(--ed-shadow);
      }
      .prtl-ch-media {
        position: relative;
        width: 100%;
        height: 158px;
        background: linear-gradient(135deg, var(--ed-bg-subtle) 0%, var(--ed-em-soft) 100%);
        overflow: hidden;
      }
      .prtl-ch-media.is-fallback::after {
        content: attr(data-num);
        position: absolute;
        left: 16px;
        bottom: -10px;
        font-size: 68px;
        font-weight: 700;
        color: var(--ed-em-soft);
        line-height: 1;
        pointer-events: none;
      }
      .prtl-ch-img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: center 18%;
        display: block;
        transition: transform 0.45s var(--ed-ease);
      }
      .prtl-ch-card:hover .prtl-ch-img { transform: scale(1.05); }
      .prtl-ch-media.is-fallback .prtl-ch-img { display: none; }
      .prtl-ch-num {
        position: absolute;
        top: 10px;
        right: 10px;
        min-width: 34px;
        height: 30px;
        padding: 0 10px;
        border-radius: 999px;
        background: var(--ed-glass);
        backdrop-filter: blur(8px);
        border: 1px solid var(--ed-line);
        color: var(--ed-em);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 12.5px;
        font-weight: 700;
      }
      .prtl-ch-card:hover .prtl-ch-num {
        background: var(--ed-em);
        color: var(--ed-on-em);
        border-color: var(--ed-em);
      }
      .prtl-ch-body { flex: 1; padding: 14px 16px 16px; display: flex; flex-direction: column; }
      .prtl-ch-body h3 { margin: 0 0 6px; font-size: 15px; font-weight: 700; color: var(--ed-ink); line-height: 1.4; }
      .prtl-ch-lessons {
        font-size: 12px;
        color: var(--ed-ink-soft);
        line-height: 1.55;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
      .prtl-ch-meta {
        margin-top: auto;
        padding-top: 12px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 11.5px;
        font-weight: 700;
        color: var(--ed-em);
      }
      .prtl-ch-arrow { transition: transform 0.2s; opacity: 0.72; }
      .prtl-ch-card:hover .prtl-ch-arrow { transform: translateX(-4px); opacity: 1; }

      /* حاوية التبويبات الخارجية */
      .prtl-tab-view {
        flex: 1;
        padding: 28px 0 16px;
        animation: prtlEnter 0.3s var(--ed-ease) backwards;
      }
      .prtl-notice {
        grid-column: 1 / -1;
        display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap;
        margin-block: 8px 20px; padding-block: 14px; padding-inline: 20px;
        border-radius: 18px; background: var(--ed-surface); color: var(--ed-ink);
        border: 1px solid var(--ed-line-strong, var(--ed-line)); border-inline-start: 4px solid var(--ed-gold);
        box-shadow: var(--ed-shadow-sm, none);
      }
      .prtl-notice strong { display: block; font-size: 16px; margin-block-end: 4px; }
      .prtl-notice p { margin: 0; color: var(--ed-ink-soft); font-size: 14px; line-height: 1.8; }
      .prtl-placeholder {
        max-width: 620px;
        margin: 56px auto;
        padding: 36px 32px;
        border-radius: 26px;
        background: var(--ed-surface);
        border: 1px solid var(--ed-line);
        text-align: center;
        box-shadow: var(--ed-shadow);
      }
      .prtl-placeholder h2 { margin: 0 0 10px; font-family: var(--ed-head); font-size: 22px; color: var(--ed-ink); }
      .prtl-placeholder p { margin: 0 0 22px; font-size: 14.5px; color: var(--ed-ink-soft); line-height: 1.75; }

      /* الشريط العائم للعودة من داخل الكتاب المفتوح */
      #${NAV_ID} {
        position: fixed;
        top: 14px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 8000;
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 4px 6px;
        border-radius: 999px;
        background: var(--ed-glass);
        backdrop-filter: blur(14px);
        border: 1px solid var(--ed-line);
        box-shadow: var(--ed-shadow);
        direction: rtl;
        font-family: var(--ed-font);
        transition: opacity 0.28s, transform 0.28s;
      }
      #${NAV_ID}.is-hidden { opacity: 0; pointer-events: none; transform: translate(-50%, -8px); }
      .prtl-nav-btn {
        appearance: none;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 12px;
        border-radius: 999px;
        border: none;
        background: transparent;
        color: var(--ed-ink);
        font-family: inherit;
        font-size: 12.5px;
        font-weight: 600;
        cursor: pointer;
        transition: background-color 0.18s, color 0.18s;
      }
      .prtl-nav-btn:hover { background: var(--ed-em-soft); color: var(--ed-em); }
      .prtl-nav-sep { width: 1px; height: 15px; background: var(--ed-line); }

      @media (max-width: 1140px) {
        .prtl-hud { flex-wrap: wrap; border-radius: 24px; padding: 10px 14px; }
        .prtl-tabs { order: 3; width: 100%; justify-content: flex-start; }
        .prtl-courses { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
      @media (max-width: 960px) {
        .prtl-hero,
        .prtl-main,
        .prtl-main.is-chapters { grid-template-columns: 1fr; gap: 28px; }
        .prtl-hero { text-align: center; min-height: 0; }
        .prtl-hero-copy > p { margin-inline: auto; }
        .prtl-hero-actions { justify-content: center; }
        .prtl-teacher { text-align: right; }
        .prtl-stage { height: 370px; width: min(440px, 100%); margin-inline: auto; }
        .prtl-stage-wrap { order: -1; position: static; }
        .prtl-stage-frame, .prtl-main.is-chapters .prtl-stage-frame { height: 350px; }
      }
      @media (max-width: 600px) {
        .prtl-container { padding: 12px 14px 36px; }
        .prtl-courses, .prtl-book-list, .prtl-ch-grid { grid-template-columns: 1fr; }
        .prtl-float { font-size: 12px; padding: 8px 12px; }
        #${NAV_ID} { top: auto; bottom: 72px; }
      }
    `;
    document.head.appendChild(s);
  }

  function syncChapters() {
    const BK = window.BioKSA;
    if (!BK) return false;
    const st = BK.getState() || {};
    const pages = Array.isArray(st.pages) ? st.pages : [];
    if (!pages.length) return false;

    state.pages = pages;
    if (st.lesson) {
      state.lastLesson = {
        lesson: st.lesson,
        pageIndex: st.pageIndex || 0,
        chapterTitle: st.chapterTitle || ''
      };
    }

    const map = new Map();
    pages.forEach((p, idx) => {
      const title = p.chapterTitle || (p.lesson && p.lesson.chapterTitle) || 'فصل دراسي';
      const key = p.chapterId || title;
      if (!map.has(key)) map.set(key, { key, title, firstIndex: idx, lessons: [] });
      map.get(key).lessons.push({ index: idx, lesson: p.lesson });
    });

    state.chapters = Array.from(map.values());
    return true;
  }

  function cleanupActiveTab() {
    if (typeof activeTabCleanup === 'function') {
      try { activeTabCleanup(); } catch (_) {}
      activeTabCleanup = null;
    }
  }

  function renderTabsBar() {
    const bar = document.getElementById('prtl-tabs');
    if (!bar) return;
    bar.innerHTML = TABS.map(t => `
      <button type="button" class="prtl-tab ${state.activeTab === t.id ? 'is-active' : ''}" data-tab-id="${t.id}">
        ${t.label}
      </button>
    `).join('');
    bar.querySelectorAll('[data-tab-id]').forEach(btn => {
      btn.onclick = () => switchTab(btn.dataset.tabId);
    });
  }

  function updateHeaderActions() {
    const tools = document.getElementById('prtl-tools');
    if (!tools) return;
    const isDark = state.theme === 'dark';
    tools.innerHTML = `
      <button type="button" class="prtl-hud-btn" id="prtlSearchBtn" title="بحث سريع في الدروس والمصطلحات (/)" aria-label="بحث سريع في الدروس والمصطلحات">
        ${ICONS.search}
      </button>
      <button type="button" class="prtl-hud-btn" id="prtlThemeToggle" title="${isDark ? 'التبديل للوضع الفاتح' : 'التبديل للوضع الداكن'}" aria-label="تبديل المظهر">
        ${isDark ? ICONS.sun : ICONS.moon}
      </button>
      <button type="button" class="prtl-hud-btn" id="prtlFullToggle" title="ملء الشاشة" aria-label="ملء الشاشة">
        ${ICONS.full}
      </button>
      ${state.lastLesson ? `
        <button type="button" class="prtl-btn prtl-btn-primary sm" id="prtlQuickResume">
          <span>متابعة</span>${ICONS.arrowLeft}
        </button>
      ` : ''}
    `;
    tools.querySelector('#prtlThemeToggle').onclick = e => animateThemeChange(isDark ? 'light' : 'dark', e);
    tools.querySelector('#prtlFullToggle').onclick = toggleFullscreen;
    tools.querySelector('#prtlSearchBtn').onclick = openPortalSearch;
    const res = tools.querySelector('#prtlQuickResume');
    if (res) res.onclick = () => enterOpenBook(null);
  }

  /* البحث السريع من الواجهة الرئيسية: يفتح نافذة البحث فوق البوابة ثم يدخل الدرس المختار */
  function openPortalSearch() {
    if (!window.BioShell || typeof window.BioShell.openSearch !== 'function') return;
    window.BioShell.openSearch({
      overPortal: true,
      onPick: idx => { syncChapters(); enterOpenBook(idx); }
    });
  }

  function updateNavThemeIcon() {
    const btn = document.getElementById('prtlNavTheme');
    if (!btn) return;
    btn.innerHTML = state.theme === 'dark' ? ICONS.sun : ICONS.moon;
    btn.title = state.theme === 'dark' ? 'التبديل للوضع الفاتح' : 'التبديل للوضع الداكن';
  }

  function switchTab(tabId) {
    if (!TABS.some(t => t.id === tabId)) return;
    cleanupActiveTab();
    state.activeTab = tabId;
    syncChapters();
    renderTabsBar();
    updateHeaderActions();

    const homeView = document.getElementById('prtl-home-view');
    const coursesView = document.getElementById('prtl-main');
    const tabView = document.getElementById('prtl-tab-view');
    const root = document.getElementById(ROOT_ID);
    if (!homeView || !coursesView || !tabView) return;

    homeView.classList.add('is-hidden');
    coursesView.classList.add('is-hidden');
    tabView.classList.add('is-hidden');

    if (tabId === 'home') {
      if (state.hero3d) state.hero3d.pause();
      homeView.classList.remove('is-hidden');
      renderHomeCourses();
      if (state.helix) requestAnimationFrame(() => state.helix.toggle(true));
    } else if (tabId === 'courses') {
      if (state.helix) state.helix.toggle(false);
      coursesView.classList.remove('is-hidden');
      renderCoursesPanel();
      if (state.hero3d) requestAnimationFrame(() => state.hero3d.resume());
    } else {
      if (state.helix) state.helix.toggle(false);
      if (state.hero3d) state.hero3d.pause();
      tabView.classList.remove('is-hidden');
      renderExternalTab(tabId, tabView);
    }

    if (root) root.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderHomeCourses() {
    const grid = document.getElementById('prtl-courses-grid');
    if (!grid) return;

    const totalLessons = state.pages.length;
    const totalChapters = state.chapters.length;

    const resumeBtn = document.getElementById('prtlHeroResume');
    if (resumeBtn) resumeBtn.classList.toggle('is-hidden', !state.lastLesson);

    const activeId = Courses.activeId();
    grid.innerHTML = BOOKS.map(b => {
      /* أعداد الفصول والدروس معروفة للمقرر النشط فقط (بياناته هي المحمّلة) */
      const counted = b.available && !b.preparing && b.id === activeId && totalLessons;
      const meta = b.available
        ? (counted ? `الفصول: ${toAr(totalChapters)} · الدروس: ${toAr(totalLessons)}` : b.subtitle)
        : 'يجري إعداده';
      const badge = !b.available ? 'قريباً' : (b.preparing ? 'قيد الإعداد' : 'متاح');
      const label = `${b.title} — ${b.subtitle} — ${badge}${counted ? ` — ${toAr(totalChapters)} فصول و${toAr(totalLessons)} درساً` : ''}`;
      return `
        <button type="button" class="prtl-course ${b.available ? 'is-open' : 'is-soon'}" data-course-id="${b.id}" ${b.available ? '' : 'disabled'} aria-label="${label}">
          <span class="prtl-badge ${b.available && !b.preparing ? 'on' : ''}">${badge}</span>
          <div class="prtl-course-cover-box">
            ${b.coverUrl ? `<img class="prtl-course-img" src="${b.coverUrl}" alt="${b.title}" loading="lazy"
                 onerror="this.style.display='none';this.nextElementSibling.style.display='flex';">` : ''}
            <div class="prtl-course-fallback" style="display:${b.coverUrl ? 'none' : 'flex'};">
              <span class="emo">${b.icon}</span>
              <small>${b.code}</small>
            </div>
          </div>
          <div class="prtl-course-info">
            <h3>${b.title}</h3>
            <p class="prtl-course-meta">${meta}</p>
            ${b.available ? `
              <div class="prtl-bar"><i style="width:${state.lastLesson && b.id === activeId ? '18%' : '0%'}"></i></div>
              <span class="prtl-course-go"><span>ابدأ التعلّم</span>${ICONS.arrowLeft}</span>
            ` : ''}
          </div>
        </button>`;
    }).join('');

    if (!reducedMotion && window.matchMedia('(pointer: fine)').matches) {
      grid.querySelectorAll('.prtl-course.is-open').forEach(card => {
        card.addEventListener('pointermove', e => {
          const r = card.getBoundingClientRect();
          card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
          card.style.setProperty('--my', (e.clientY - r.top) + 'px');
        });
      });
    }

    grid.querySelectorAll('[data-course-id]').forEach(card => {
      card.onclick = () => {
        const id = card.dataset.courseId;
        const book = BOOKS.find(x => x.id === id);
        if (!book || !book.available) return;
        state.selectedId = id;
        Courses.setActive(id);
        state.courseStep = 'chapters';
        if (state.hero3d) state.hero3d.setBook(book, false);
        updateCaption();
        switchTab('courses');
      };
    });
  }

  function renderExternalTab(tabId, container) {
    const fn = tabRenderers.get(tabId);
    if (typeof fn === 'function') {
      container.innerHTML = '';
      const cleanup = fn(container, {
        pages: state.pages,
        chapters: state.chapters,
        books: BOOKS,
        toAr,
        enterBook: enterOpenBook,
        switchTab
      });
      if (typeof cleanup === 'function') activeTabCleanup = cleanup;
      return;
    }

    const tabMeta = TABS.find(t => t.id === tabId);
    container.innerHTML = `
      <div class="prtl-placeholder">
        <div class="prtl-kicker" style="justify-content:center;"><span class="prtl-kicker-line"></span><span>قسم جاهز للتركيب</span></div>
        <h2>${tabMeta ? tabMeta.label : ''}</h2>
        <p>هذا التبويب مربوط بالشريط العلوي وجاهز لبناء ملفه المستقل في الخطوة القادمة.</p>
        <button type="button" class="prtl-btn prtl-btn-primary sm" id="prtlBackHome">العودة إلى الرئيسية</button>
      </div>`;
    const btn = container.querySelector('#prtlBackHome');
    if (btn) btn.onclick = () => switchTab('home');
  }

  function selectBook(bookId, spin) {
    if (state.selectedId === bookId) return;
    state.selectedId = bookId;
    const book = getBook();
    if (book.available) Courses.setActive(book.id);
    if (state.hero3d) state.hero3d.setBook(book, spin !== false);
    updateCaption();
    renderCoursesPanel();
  }

  function updateCaption() {
    const cap = document.getElementById('prtl-stage-caption');
    if (!cap) return;
    const b = getBook();
    cap.innerHTML = `<strong>${b.title}</strong><span>${b.subtitle}</span>`;
  }

  function renderCoursesPanel() {
    const panel = document.getElementById('prtl-panel');
    const main = document.getElementById('prtl-main');
    if (!panel || !main) return;

    main.classList.toggle('is-chapters', state.courseStep === 'chapters');
    updateHeaderActions();

    const book = getBook();
    const totalLessons = state.pages.length;
    const totalChapters = state.chapters.length;

    if (state.courseStep === 'books') {
      panel.innerHTML = `
        <div class="prtl-panel">
          <div class="prtl-kicker"><span class="prtl-kicker-line"></span><span>مقرراتي التفاعلية · نظام المسارات</span></div>
          <h1 class="prtl-title">${book.title}</h1>
          <p class="prtl-desc">${book.desc}</p>

          <div class="prtl-book-list">
            ${BOOKS.map(b => `
              <button type="button" class="prtl-book-item ${b.id === state.selectedId ? 'is-selected' : ''}" data-book-id="${b.id}">
                <div class="prtl-book-item-top">
                  <strong>${b.title}</strong>
                  <span class="prtl-pill-sm ${b.available && !b.preparing ? 'prtl-pill-open' : 'prtl-pill-soon'}">
                    ${b.preparing ? 'قيد الإعداد' : (b.available && totalLessons && b.id === Courses.activeId() ? `${toAr(totalLessons)} درساً` : (b.available ? 'متاح الآن' : 'قريباً'))}
                  </span>
                </div>
                <span class="prtl-sub">${b.subtitle}</span>
              </button>
            `).join('')}
          </div>

          <div class="prtl-cta-row">
            <button type="button" class="prtl-btn prtl-btn-primary" id="prtlChooseChapters" ${book.available ? '' : 'disabled'}>
              <span>${book.available ? 'استعراض فصول الكتاب' : 'سيتوفر هذا المقرر قريباً'}</span>
              ${book.available ? ICONS.arrowLeft : ''}
            </button>
            <button type="button" class="prtl-btn prtl-btn-ghost" id="prtlGoHomeFromBooks">
              ${ICONS.arrowRight}<span>الرئيسية</span>
            </button>
          </div>
        </div>`;

      panel.querySelectorAll('[data-book-id]').forEach(btn => {
        btn.onclick = () => selectBook(btn.dataset.bookId, true);
      });
      const chBtn = panel.querySelector('#prtlChooseChapters');
      if (chBtn && book.available) chBtn.onclick = () => switchCourseStep('chapters');
      const homeBtn = panel.querySelector('#prtlGoHomeFromBooks');
      if (homeBtn) homeBtn.onclick = () => switchTab('home');
      return;
    }

    panel.innerHTML = `
      <div class="prtl-panel">
        <div class="prtl-ch-head">
          <div>
            <div class="prtl-kicker"><span class="prtl-kicker-line"></span><span>${book.title} · ${totalChapters ? toAr(totalChapters) + ' أقسام' : 'فهرس المقرر'}</span></div>
            <h2>اختر الفصل الدراسي</h2>
            <p>اضغط على أي فصل للدخول المباشر إلى الكتاب التفاعلي ثلاثي الأبعاد.</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="prtl-btn prtl-btn-ghost sm" id="prtlSwitchShelf">
              ${ICONS.arrowRight}<span>الكتب</span>
            </button>
            <button type="button" class="prtl-btn prtl-btn-primary sm" id="prtlStartBook">
              <span>${book.preparing ? 'افتح الكتاب' : 'البدء من أول درس'}</span>
              ${ICONS.arrowLeft}
            </button>
          </div>
        </div>

        <div class="prtl-ch-grid">
          ${state.chapters.length ? state.chapters.map((ch, idx) => {
            const isRef = /مرجع|ملحق|دليل|مصطلح/i.test(ch.title) && idx === state.chapters.length - 1;
            const num = isRef ? 'ملحق' : (idx < 9 ? '٠' + toAr(idx + 1) : toAr(idx + 1));
            const fileKey = isRef ? 'ref' : 'ch' + (idx + 1);
            const imgBase = `${book.chapterImages}${fileKey}`;
            const preview = ch.lessons.slice(0, 3).map(x => x.lesson.title).join(' · ');
            return `
              <button type="button" class="prtl-ch-card" data-pidx="${ch.firstIndex}">
                <div class="prtl-ch-media${book.chapterImages ? '' : ' is-fallback'}" data-num="${num}">
                  ${book.chapterImages ? `<img class="prtl-ch-img" src="${imgBase}.png" data-alt-src="${imgBase}.jpg" alt="${ch.title}" loading="lazy">` : ''}
                  <span class="prtl-ch-num">${num}</span>
                </div>
                <div class="prtl-ch-body">
                  <h3>${ch.title}</h3>
                  <div class="prtl-ch-lessons">${preview}</div>
                  <div class="prtl-ch-meta">
                    <span>${toAr(ch.lessons.length)} دروس تفاعلية</span>
                    <span class="prtl-ch-arrow">${ICONS.arrowLeft}</span>
                  </div>
                </div>
              </button>`;
          }).join('') : (book.preparing
            ? `<div class="prtl-notice" role="status"><div><strong>محتوى «${book.title}» قيد الإعداد</strong><p>نعمل على تجهيز الفصول والدروس والمجسمات ثلاثية الأبعاد لهذا المقرر. يمكنك فتح الكتاب الآن، وستظهر الدروس فور اكتمالها.</p></div></div>`
            : `<div style="color:var(--ed-ink-soft);padding:16px 0;">جاري تجهيز فهرس الفصول...</div>`)}
        </div>
      </div>`;

    const shelfBtn = panel.querySelector('#prtlSwitchShelf');
    if (shelfBtn) shelfBtn.onclick = () => switchCourseStep('books');
    const startBtn = panel.querySelector('#prtlStartBook');
    if (startBtn) startBtn.onclick = () => enterOpenBook(book.preparing ? null : 0);
    panel.querySelectorAll('.prtl-ch-img').forEach(img => {
      img.addEventListener('error', () => {
        const alt = img.dataset.altSrc;
        if (alt) {
          delete img.dataset.altSrc;
          img.src = alt;
        } else {
          img.closest('.prtl-ch-media')?.classList.add('is-fallback');
        }
      });
    });
    panel.querySelectorAll('[data-pidx]').forEach(card => {
      card.onclick = () => enterOpenBook(Number(card.dataset.pidx));
    });
  }

  function switchCourseStep(nextStep) {
    state.courseStep = nextStep;
    syncChapters();
    renderCoursesPanel();
    const root = document.getElementById(ROOT_ID);
    if (root) root.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function navigateToLesson(pageIndex) {
    if (pageIndex === null || pageIndex === undefined) return;
    const pageObj = state.pages[pageIndex];
    if (!pageObj) return;

    const selects = Array.from(document.querySelectorAll('select')).filter(el => !el.closest('#' + ROOT_ID));
    const lessonSel = selects.find(el => el.options && el.options.length === state.pages.length);
    if (lessonSel) {
      lessonSel.selectedIndex = pageIndex;
      lessonSel.dispatchEvent(new Event('change', { bubbles: true }));
      return;
    }

    const targetLesson = pageObj.lesson;
    if (targetLesson && targetLesson.id) window.location.hash = '#' + targetLesson.id;
    window.BioKSA?.setState({ pageIndex, lesson: targetLesson, chapterTitle: pageObj.chapterTitle });
    window.BioKSA?.emit('lesson:change', {
      lesson: targetLesson,
      chapterTitle: pageObj.chapterTitle,
      pageIndex,
      totalPages: state.pages.length,
      dir: 0
    });
  }

  function enterOpenBook(pageIndex) {
    if (state.entering) return;
    state.entering = true;
    cleanupActiveTab();

    if (pageIndex !== null && pageIndex !== undefined) navigateToLesson(pageIndex);
    if (state.activeTab === 'courses' && state.hero3d) state.hero3d.playEnterAnimation();

    setTimeout(() => {
      state.portalVisible = false;
      const root = document.getElementById(ROOT_ID);
      const nav = document.getElementById(NAV_ID);
      if (root) root.classList.add('is-hidden');
      if (nav) nav.classList.remove('is-hidden');
      setBookDarkLock(true);

      setTimeout(() => {
        if (!state.portalVisible) {
          if (state.hero3d) state.hero3d.pause();
          if (state.helix) state.helix.toggle(false);
        }
        state.entering = false;
      }, 450);
    }, state.activeTab === 'courses' ? 240 : 40);
  }

  function openPortal(tabId, courseStep) {
    state.entering = false;
    state.portalVisible = true;
    if (courseStep) state.courseStep = courseStep;
    setBookDarkLock(false);

    const root = document.getElementById(ROOT_ID);
    const nav = document.getElementById(NAV_ID);
    if (nav) nav.classList.add('is-hidden');
    if (root) {
      root.classList.remove('is-hidden');
      root.scrollTop = 0;
    }
    if (state.hero3d) state.hero3d.resetCamera();
    switchTab(tabId || 'home');
  }

  function registerTab(tabId, renderFn) {
    tabRenderers.set(tabId, renderFn);
    if (state.portalVisible && state.activeTab === tabId) {
      const tabView = document.getElementById('prtl-tab-view');
      if (tabView) renderExternalTab(tabId, tabView);
    }
  }

  function mountLayout() {
    applyTheme(state.theme);
    injectStyles();

    let root = document.getElementById(ROOT_ID);
    if (!root) {
      root = document.createElement('div');
      root.id = ROOT_ID;
      document.body.appendChild(root);
    }

    root.innerHTML = `
      <div class="prtl-aurora" aria-hidden="true"></div>
      <div class="prtl-container">
        <header class="prtl-hud">
          <div class="prtl-brand" id="prtlBrandHome">
            <span class="prtl-brand-mark">🧬</span>
            <span class="prtl-brand-text">
              <b>مناهج الأحياء</b>
              <small>المملكة العربية السعودية</small>
            </span>
          </div>
          <nav class="prtl-tabs" id="prtl-tabs" aria-label="أقسام المنصة"></nav>
          <div class="prtl-tools" id="prtl-tools"></div>
        </header>

        <!-- 1) الواجهة الرئيسية المدمجة -->
        <section class="prtl-home" id="prtl-home-view">
          <div class="prtl-hero">
            <div class="prtl-hero-copy">
              <span class="prtl-pill">✦ منصة تفاعلية للمرحلة الثانوية</span>
              <h1>الأحياء كما<br><span class="prtl-grad">لم ترها من قبل</span></h1>
              <p>شرح منظم، ومجسمات ثلاثية الأبعاد، وبطاقات استذكار واختبارات تتابع إنجازك خطوة بخطوة.</p>

              <div class="prtl-hero-actions">
                <button type="button" class="prtl-btn prtl-btn-primary" id="prtlToCourses">استكشف المقررات</button>
                <button type="button" class="prtl-btn prtl-btn-ghost is-hidden" id="prtlHeroResume">تابع من حيث توقفت</button>
              </div>

              <div class="prtl-teacher" id="prtlTeacherBadge" role="button" tabindex="0">
                <span class="prtl-avatar">و<img src="assets/images/teacher-portrait.webp" alt="الأستاذ وليد أمير العبدلي" width="46" height="46" decoding="async"></span>
                <span><small>إعداد وتصميم</small><b>الأستاذ وليد أمير العبدلي</b></span>
              </div>
            </div>

            <div class="prtl-stage" id="prtl-dna-stage" aria-hidden="true">
              <div class="prtl-halo"></div>
              <canvas id="prtl-helix"></canvas>
              <div class="prtl-float prtl-f1"><span>🔬</span> مختبر ثلاثي الأبعاد</div>
              <div class="prtl-float prtl-f2"><span>🃏</span> بطاقات استذكار</div>
              <div class="prtl-float prtl-f3"><span>🎯</span> اختبارات تفاعلية</div>
            </div>
          </div>

          <div class="prtl-sec-head" id="prtl-courses-sec">
            <h2>المقررات الدراسية</h2>
            <p>اختر مقررك وابدأ رحلتك</p>
          </div>
          <div class="prtl-courses" id="prtl-courses-grid"></div>

          <footer class="prtl-footer">مناهج الأحياء السعودية · إعداد وتصميم الأستاذ وليد أمير العبدلي</footer>
        </section>

        <!-- 2) استوديو المقرر (الكتاب العائم 3D + الفصول الثمانية المصوّرة) -->
        <main class="prtl-main is-hidden" id="prtl-main">
          <div id="prtl-panel"></div>

          <div class="prtl-stage-wrap">
            <div class="prtl-stage-frame">
              <div class="prtl-canvas-mount" id="prtl-book-canvas"></div>
              <div class="prtl-stage-hint">${ICONS.drag}<span>اسحب لتدوير الكتاب · انقر للدخول</span></div>
            </div>
            <div class="prtl-stage-caption" id="prtl-stage-caption"></div>
          </div>
        </main>

        <!-- 3) حاوية التبويبات المستقلة -->
        <section class="prtl-tab-view is-hidden" id="prtl-tab-view"></section>
      </div>`;

    root.querySelector('#prtlBrandHome').onclick = () => switchTab('home');
    root.querySelector('#prtlToCourses').onclick = () => {
      document.getElementById('prtl-courses-sec')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
    };
    root.querySelector('#prtlHeroResume').onclick = () => enterOpenBook(null);
    root.querySelector('#prtlTeacherBadge').onclick = () => switchTab('teacher');

    // تشغيل حلزون الـ DNA وحركة الـ Parallax مع الماوس
    const helixCanvas = document.getElementById('prtl-helix');
    state.helix = createHelix(helixCanvas);
    if (state.helix) state.helix.toggle(true);

    const dnaStage = document.getElementById('prtl-dna-stage');
    if (dnaStage && !reducedMotion && window.matchMedia('(pointer: fine)').matches) {
      window.addEventListener('pointermove', e => {
        if (!state.portalVisible || state.activeTab !== 'home') return;
        dnaStage.style.setProperty('--px', (e.clientX / window.innerWidth - 0.5).toFixed(3));
        dnaStage.style.setProperty('--py', (e.clientY / window.innerHeight - 0.5).toFixed(3));
      }, { passive: true });
    }

    // تركيب محرك الكتاب ثلاثي الأبعاد لاستوديو المقرر
    const mountEl = document.getElementById('prtl-book-canvas');
    if (mountEl && window.HeroBook3D) {
      state.hero3d = window.HeroBook3D.mount(mountEl, getBook());
      state.hero3d.pause();

      let downX = 0, downY = 0;
      mountEl.addEventListener('pointerdown', e => { downX = e.clientX; downY = e.clientY; });
      mountEl.addEventListener('pointerup', e => {
        if (Math.hypot(e.clientX - downX, e.clientY - downY) < 6) {
          const b = getBook();
          if (b.available && state.courseStep === 'books') switchCourseStep('chapters');
        }
      });
    }

    // شريط العودة العائم داخل الكتاب المفتوح
    if (!document.getElementById(NAV_ID)) {
      const nav = document.createElement('div');
      nav.id = NAV_ID;
      nav.className = 'is-hidden';
      nav.innerHTML = `
        <button type="button" class="prtl-nav-btn" id="prtlGoHome">${ICONS.home}<span>الرئيسية</span></button>
        <span class="prtl-nav-sep"></span>
        <button type="button" class="prtl-nav-btn" id="prtlGoBooks">${ICONS.book}<span>مقرراتي</span></button>
        <span class="prtl-nav-sep"></span>
        <button type="button" class="prtl-nav-btn" id="prtlGoChapters">${ICONS.chapters}<span>الفصول</span></button>
        <span class="prtl-nav-sep"></span>
        <button type="button" class="prtl-nav-btn" id="prtlNavTheme" aria-label="تبديل المظهر"></button>
      `;
      document.body.appendChild(nav);
      nav.querySelector('#prtlGoHome').onclick = () => openPortal('home');
      nav.querySelector('#prtlGoBooks').onclick = () => openPortal('courses', 'books');
      nav.querySelector('#prtlGoChapters').onclick = () => openPortal('courses', 'chapters');
      nav.querySelector('#prtlNavTheme').onclick = e => animateThemeChange(state.theme === 'dark' ? 'light' : 'dark', e);
      updateNavThemeIcon();
    }

    renderTabsBar();
    updateHeaderActions();
    updateCaption();
    renderHomeCourses();
  }

  /* رابط يطلب مقرراً غير موجود أو غير متاح: رسالة عربية واضحة بدل التعطّل (والمقرر الافتراضي يعمل) */
  function showCourseIssue() {
    const issue = Courses.requestIssue();
    const home = document.getElementById('prtl-home-view');
    if (!issue || !home) return;
    const box = document.createElement('div');
    box.className = 'prtl-notice';
    box.id = 'prtl-course-notice';
    box.setAttribute('role', 'alert');
    const txt = document.createElement('div');
    const strong = document.createElement('strong');
    strong.textContent = issue.title;
    const p = document.createElement('p');
    p.textContent = issue.message;
    txt.append(strong, p);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'prtl-btn prtl-btn-ghost sm';
    btn.textContent = 'حسناً';
    btn.onclick = () => box.remove();
    box.append(txt, btn);
    home.prepend(box);
    Courses.clearRequestIssue();
  }

  function boot() {
    mountLayout();

    document.addEventListener('keydown', e => {
      if (e.key !== '/' || !state.portalVisible || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target, tag = t && t.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
      const modal = document.getElementById('ui-search');
      if (modal && !modal.hidden) return;
      e.preventDefault();
      openPortalSearch();
    });

    showCourseIssue();

    const BK = window.BioKSA;
    if (BK) {
      /* تبديل المقرر النشط: تفريغ فصول المقرر السابق حتى تصل بيانات الجديد */
      BK.on('course:change', p => {
        state.pages = [];
        state.chapters = [];
        state.lastLesson = null;
        if (p && p.course && state.selectedId !== p.course.id) {
          state.selectedId = p.course.id;
          if (state.hero3d) state.hero3d.setBook(getBook(), false);
          updateCaption();
        }
        if (state.portalVisible) {
          if (state.activeTab === 'home') renderHomeCourses();
          else if (state.activeTab === 'courses') renderCoursesPanel();
        }
      });
      BK.on('data:ready', () => {
        if (syncChapters() && state.portalVisible) {
          if (state.activeTab === 'home') renderHomeCourses();
          else if (state.activeTab === 'courses') renderCoursesPanel();
          else switchTab(state.activeTab);
        }
      });
      BK.on('lesson:change', p => {
        if (p && p.lesson) state.lastLesson = p;
        if (!state.chapters.length && syncChapters() && state.portalVisible) {
          if (state.activeTab === 'home') renderHomeCourses();
          else if (state.activeTab === 'courses') renderCoursesPanel();
        }
      });
    }

    let tries = 0;
    const poll = setInterval(() => {
      tries++;
      if (syncChapters()) {
        if (state.portalVisible) {
          if (state.activeTab === 'home') renderHomeCourses();
          else if (state.activeTab === 'courses') renderCoursesPanel();
        }
        clearInterval(poll);
      } else if (tries > 40) {
        clearInterval(poll);
      }
    }, 150);
  }

  window.BioPortal = {
    showHome: () => openPortal('home'),
    showBooks: () => openPortal('courses', 'books'),
    showChapters: () => openPortal('courses', 'chapters'),
    openTab: tabId => openPortal(tabId),
    enter: idx => enterOpenBook(idx),
    setTheme: t => applyTheme(t),
    registerTab
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();