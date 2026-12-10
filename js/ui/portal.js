/**
 * الواجهة الرئيسية التحريرية والشريط العلوي للتبويبات — منصة biology-ksa
 * التبويبات: مقرراتي | الاختبارات والتحصيلي | أدوات الأحياء | المكتبة والطباعة | عن المعلم
 * يصدّر: window.BioPortal ({ showBooks, showChapters, openTab, enter, registerTab })
 */
(() => {
  'use strict';

  const STYLE_ID = 'prtl-ed-styles';
  const ROOT_ID = 'bio-portal-root';
  const NAV_ID = 'prtl-floating-nav';

  const TABS = [
    { id: 'courses', label: 'مقرراتي' },
    { id: 'exams', label: 'الاختبارات والتحصيلي' },
    { id: 'tools', label: 'أدوات الأحياء' },
    { id: 'library', label: 'المكتبة والطباعة' },
    { id: 'teacher', label: 'عن المعلم' }
  ];

  const BOOKS = [
    {
      id: 'bio1',
      code: 'BIO 101',
      title: 'الأحياء ١',
      subtitle: 'السنة الأولى المشتركة · نظام المسارات',
      desc: 'رحلة علمية تفاعلية في طبيعة الحياة، التصنيف، البكتيريا والفيروسات، الطلائعيات، الفطريات، واللافقاريات مع مجسمات تشريحية وتجارب حية.',
      coverUrl: 'assets/covers/bio1.png',
      spineColor: '#0F6E65',
      accentColor: '#B87425',
      backColor: '#f3f1ea',
      available: true
    },
    {
      id: 'bio2-1',
      code: 'BIO 201',
      title: 'الأحياء ٢-١',
      subtitle: 'السنة الثانية الثانوية · المسار العام',
      desc: 'دراسة الفقاريات، الأسماك والبرمائيات، الزواحف والطيور، والثدييات بأساليب عرض ثلاثية الأبعاد ومختبرات افتراضية.',
      coverUrl: 'assets/covers/bio2-1.png',
      spineColor: '#1E4E79',
      accentColor: '#B87425',
      backColor: '#eef2f5',
      available: false
    },
    {
      id: 'bio2-2',
      code: 'BIO 202',
      title: 'الأحياء ٢-٢',
      subtitle: 'السنة الثانية الثانوية · المسار العام',
      desc: 'أجهزة جسم الإنسان، التنظيم والتكاثر، والوراثة الجزيئية مع محاكيات تفاعلية دقيقة لكل جهاز حيوي.',
      coverUrl: 'assets/covers/bio2-2.png',
      spineColor: '#135E66',
      accentColor: '#B87425',
      backColor: '#eef4f3',
      available: false
    },
    {
      id: 'eco',
      code: 'ECO 101',
      title: 'علم البيئة',
      subtitle: 'نظام المسارات · الأنظمة البيئية والتنوع',
      desc: 'المجتمعات الحيوية، المناطق البيئية، التنوع الحيوي، وسلوك المخلوقات الحية في البيئة السعودية والعالمية.',
      coverUrl: 'assets/covers/eco.png',
      spineColor: '#4D6B3C',
      accentColor: '#B87425',
      backColor: '#f1f3ec',
      available: false
    }
  ];

  const ICONS = {
    arrowLeft: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>`,
    arrowRight: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`,
    book: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>`,
    chapters: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="7" x="3" y="3" rx="1.5"/><rect width="7" height="7" x="14" y="3" rx="1.5"/><rect width="7" height="7" x="14" y="14" rx="1.5"/><rect width="7" height="7" x="3" y="14" rx="1.5"/></svg>`,
    drag: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>`
  };

  const tabRenderers = new Map();
  let activeTabCleanup = null;

  const state = {
    activeTab: 'courses', // 'courses' | 'exams' | 'tools' | 'library' | 'teacher'
    step: 'books',        // 'books' | 'chapters' | 'hidden'
    selectedId: 'bio1',
    chapters: [],
    pages: [],
    lastLesson: null,
    hero3d: null,
    entering: false
  };

  const toAr = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const getBook = () => BOOKS.find(b => b.id === state.selectedId) || BOOKS[0];

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = `
      #${ROOT_ID} {
        position: fixed;
        inset: 0;
        z-index: 9990;
        direction: rtl;
        font-family: var(--ed-font, 'IBM Plex Sans Arabic', 'Cairo', sans-serif);
        color: #14201D;
        background:
          radial-gradient(ellipse 68% 58% at 22% 48%, rgba(15, 110, 101, 0.06), transparent 72%),
          radial-gradient(ellipse 52% 48% at 88% 12%, rgba(184, 116, 37, 0.055), transparent 68%),
          #F6F5F0;
        overflow-y: auto;
        overflow-x: hidden;
        opacity: 1;
        transform: scale(1);
        transition: opacity 0.45s cubic-bezier(0.22, 1, 0.36, 1), transform 0.5s cubic-bezier(0.22, 1, 0.36, 1), visibility 0.45s;
      }
      #${ROOT_ID}.is-hidden {
        opacity: 0;
        transform: scale(1.025);
        visibility: hidden;
        pointer-events: none;
      }

      .prtl-container {
        max-width: 1260px;
        min-height: 100vh;
        margin: 0 auto;
        padding: 18px 32px 48px;
        display: flex;
        flex-direction: column;
      }

      /* الشريط العلوي المتكامل مع التبويبات */
      .prtl-top {
        position: sticky;
        top: 0;
        z-index: 30;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        padding: 12px 18px;
        margin: 0 -18px 8px;
        border-radius: 18px;
        background: rgba(246, 245, 240, 0.86);
        backdrop-filter: blur(14px);
        border: 1px solid rgba(20, 32, 29, 0.08);
      }
      .prtl-brand {
        display: flex;
        align-items: center;
        gap: 11px;
        flex-shrink: 0;
        cursor: pointer;
      }
      .prtl-mark {
        width: 36px;
        height: 36px;
        border-radius: 10px;
        background: #0F6E65;
        color: #FFFFFF;
        display: grid;
        place-items: center;
        font-weight: 700;
        font-size: 14.5px;
      }
      .prtl-brand-text strong {
        display: block;
        font-size: 14.5px;
        font-weight: 700;
        color: #14201D;
        line-height: 1.25;
      }
      .prtl-brand-text span {
        display: block;
        font-size: 11.5px;
        color: #7A8B86;
        font-weight: 500;
      }

      /* شريط التبويبات الوسطي */
      .prtl-tabs {
        display: flex;
        align-items: center;
        gap: 4px;
        padding: 4px;
        border-radius: 999px;
        background: rgba(20, 32, 29, 0.045);
        overflow-x: auto;
        scrollbar-width: none;
      }
      .prtl-tabs::-webkit-scrollbar { display: none; }
      .prtl-tab {
        appearance: none;
        white-space: nowrap;
        padding: 8px 15px;
        border-radius: 999px;
        border: none;
        background: transparent;
        color: #4B5D58;
        font-family: inherit;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.2s ease;
      }
      .prtl-tab:hover {
        color: #14201D;
        background: rgba(255, 255, 255, 0.65);
      }
      .prtl-tab.is-active {
        background: #FFFFFF;
        color: #0F6E65;
        font-weight: 700;
        box-shadow: 0 2px 10px rgba(20, 32, 29, 0.08);
      }

      .prtl-top-actions {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;
      }

      /* الأزرار العامة */
      .prtl-btn {
        appearance: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 9px 17px;
        border-radius: 999px;
        font-family: inherit;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.2s ease;
        border: 1px solid transparent;
      }
      .prtl-btn-primary {
        background: #0F6E65;
        color: #FFFFFF;
        box-shadow: 0 8px 22px -6px rgba(15, 110, 101, 0.42);
      }
      .prtl-btn-primary:hover:not(:disabled) {
        background: #0B5850;
        transform: translateY(-1px);
      }
      .prtl-btn-primary:disabled {
        background: #CBD5D2;
        color: #6B7B76;
        box-shadow: none;
        cursor: not-allowed;
      }
      .prtl-btn-ghost {
        background: #FFFFFF;
        color: #14201D;
        border-color: rgba(20, 32, 29, 0.12);
      }
      .prtl-btn-ghost:hover {
        border-color: #0F6E65;
        color: #0F6E65;
      }

      /* حاوية التبويبات الخارجية */
      .prtl-tab-view {
        flex: 1;
        padding: 28px 0 16px;
        animation: prtlFadeIn 0.3s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .prtl-tab-view.is-hidden,
      .prtl-main.is-hidden {
        display: none;
      }
      .prtl-placeholder {
        max-width: 620px;
        margin: 56px auto;
        padding: 36px 32px;
        border-radius: 24px;
        background: #FFFFFF;
        border: 1px solid rgba(20, 32, 29, 0.08);
        text-align: center;
        box-shadow: 0 12px 32px -12px rgba(20, 32, 29, 0.08);
      }
      .prtl-placeholder h2 { margin: 0 0 10px; font-size: 22px; color: #14201D; }
      .prtl-placeholder p { margin: 0 0 22px; font-size: 14.5px; color: #4B5D58; line-height: 1.75; }

      /* تخطيط مقرراتي (الكتب 3D + الفصول) */
      .prtl-main {
        flex: 1;
        display: grid;
        grid-template-columns: minmax(0, 1.08fr) minmax(340px, 0.92fr);
        gap: 48px;
        align-items: center;
        padding: 24px 0 12px;
      }
      .prtl-main.is-chapters {
        align-items: start;
        grid-template-columns: minmax(0, 1.32fr) minmax(300px, 0.68fr);
        gap: 40px;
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
        background: radial-gradient(circle at 50% 45%, #FFFFFF 0%, rgba(236, 234, 226, 0.65) 75%, rgba(236, 234, 226, 0.2) 100%);
        border: 1px solid rgba(20, 32, 29, 0.07);
        overflow: hidden;
        transition: height 0.35s ease;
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
        background: rgba(255, 255, 255, 0.85);
        backdrop-filter: blur(8px);
        border: 1px solid rgba(20, 32, 29, 0.08);
        font-size: 11.5px;
        font-weight: 600;
        color: #4B5D58;
        pointer-events: none;
      }
      .prtl-stage-caption { margin-top: 14px; text-align: center; }
      .prtl-stage-caption strong { display: block; font-size: 15px; font-weight: 700; color: #14201D; }
      .prtl-stage-caption span { font-size: 12.5px; color: #7A8B86; }

      .prtl-panel { animation: prtlFadeIn 0.34s cubic-bezier(0.22, 1, 0.36, 1); }
      @keyframes prtlFadeIn {
        from { opacity: 0; transform: translateY(8px); }
        to { opacity: 1; transform: translateY(0); }
      }

      .prtl-kicker {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 12.5px;
        font-weight: 700;
        color: #0F6E65;
        margin-bottom: 10px;
      }
      .prtl-kicker-line { width: 24px; height: 2px; background: #B87425; border-radius: 2px; }
      .prtl-title {
        margin: 0 0 12px;
        font-size: clamp(28px, 3.6vw, 42px);
        font-weight: 700;
        line-height: 1.24;
        letter-spacing: -0.02em;
        color: #14201D;
      }
      .prtl-desc {
        margin: 0 0 26px;
        font-size: 15px;
        line-height: 1.8;
        color: #4B5D58;
        max-width: 540px;
      }

      .prtl-book-list {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
        margin-bottom: 26px;
      }
      .prtl-book-item {
        appearance: none;
        text-align: right;
        padding: 15px 16px;
        border-radius: 16px;
        border: 1px solid rgba(20, 32, 29, 0.09);
        background: #FFFFFF;
        font-family: inherit;
        cursor: pointer;
        display: flex;
        flex-direction: column;
        gap: 5px;
        transition: all 0.2s ease;
        box-shadow: 0 2px 8px rgba(20, 32, 29, 0.03);
      }
      .prtl-book-item:hover {
        border-color: rgba(15, 110, 101, 0.35);
        transform: translateY(-2px);
        box-shadow: 0 10px 24px -10px rgba(20, 32, 29, 0.12);
      }
      .prtl-book-item.is-selected {
        border-color: #0F6E65;
        box-shadow: 0 0 0 1px #0F6E65, 0 12px 28px -10px rgba(15, 110, 101, 0.22);
      }
      .prtl-book-item-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
      .prtl-book-item strong { font-size: 16px; font-weight: 700; color: #14201D; }
      .prtl-pill { font-size: 11px; font-weight: 700; padding: 2px 9px; border-radius: 999px; }
      .prtl-pill-open { background: rgba(15, 110, 101, 0.1); color: #0F6E65; }
      .prtl-pill-soon { background: #ECEAE2; color: #6B7B76; }
      .prtl-book-item span.prtl-sub { font-size: 12px; color: #7A8B86; line-height: 1.45; }
      .prtl-cta-row { display: flex; align-items: center; flex-wrap: wrap; gap: 12px; }

      .prtl-ch-head {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 12px;
        margin-bottom: 20px;
      }
      .prtl-ch-head h2 { margin: 0; font-size: 26px; font-weight: 700; color: #14201D; }
      .prtl-ch-head p { margin: 4px 0 0; font-size: 13.5px; color: #4B5D58; }
      .prtl-ch-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
      .prtl-ch-card {
        appearance: none;
        text-align: right;
        width: 100%;
        padding: 0;
        border-radius: 18px;
        border: 1px solid rgba(20, 32, 29, 0.09);
        background: #FFFFFF;
        color: #14201D;
        font-family: inherit;
        cursor: pointer;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        box-shadow: 0 2px 10px rgba(20, 32, 29, 0.04);
        transition: all 0.24s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .prtl-ch-card:hover {
        border-color: #0F6E65;
        transform: translateY(-3px);
        box-shadow: 0 16px 32px -12px rgba(15, 110, 101, 0.22);
      }
      .prtl-ch-media {
        position: relative;
        width: 100%;
        height: 158px;
        background: linear-gradient(135deg, #ECEAE2 0%, #DFEAE6 100%);
        overflow: hidden;
      }
      .prtl-ch-media.is-fallback::after {
        content: attr(data-num);
        position: absolute;
        left: 16px;
        bottom: -10px;
        font-size: 68px;
        font-weight: 700;
        color: rgba(15, 110, 101, 0.11);
        line-height: 1;
        pointer-events: none;
      }
      .prtl-ch-img {
        width: 100%;
        height: 100%;
        object-position: center 18%;
        display: block;
        transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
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
        background: rgba(255, 255, 255, 0.9);
        backdrop-filter: blur(8px);
        border: 1px solid rgba(20, 32, 29, 0.08);
        color: #0F6E65;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 12.5px;
        font-weight: 700;
        box-shadow: 0 4px 12px rgba(20, 32, 29, 0.1);
        transition: background 0.2s ease, color 0.2s ease;
      }
      .prtl-ch-card:hover .prtl-ch-num { background: #0F6E65; color: #FFFFFF; border-color: #0F6E65; }
      .prtl-ch-body { flex: 1; padding: 14px 16px 16px; display: flex; flex-direction: column; }
      .prtl-ch-body h3 { margin: 0 0 6px; font-size: 15px; font-weight: 700; color: #14201D; line-height: 1.4; }
      .prtl-ch-lessons {
        font-size: 12px;
        color: #7A8B86;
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
        font-weight: 600;
        color: #0F6E65;
      }
      .prtl-ch-arrow { transition: transform 0.2s ease; opacity: 0.65; }
      .prtl-ch-card:hover .prtl-ch-arrow { transform: translateX(-4px); opacity: 1; }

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
        padding: 4px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.92);
        backdrop-filter: blur(12px);
        border: 1px solid rgba(20, 32, 29, 0.12);
        box-shadow: 0 8px 24px -6px rgba(20, 32, 29, 0.16);
        direction: rtl;
        font-family: var(--ed-font, 'IBM Plex Sans Arabic', 'Cairo', sans-serif);
        transition: opacity 0.28s ease, transform 0.28s ease;
      }
      [data-theme="dark"] #${NAV_ID} {
        background: rgba(20, 32, 46, 0.88);
        border-color: rgba(238, 244, 242, 0.14);
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.35);
      }
      #${NAV_ID}.is-hidden { opacity: 0; pointer-events: none; transform: translate(-50%, -8px); }
      .prtl-nav-btn {
        appearance: none;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 13px;
        border-radius: 999px;
        border: none;
        background: transparent;
        color: #14201D;
        font-family: inherit;
        font-size: 12.5px;
        font-weight: 600;
        cursor: pointer;
        transition: background 0.18s ease, color 0.18s ease;
      }
      .prtl-nav-btn:hover { background: rgba(15, 110, 101, 0.1); color: #0F6E65; }
      [data-theme="dark"] .prtl-nav-btn { color: #EFF4F2; }
      [data-theme="dark"] .prtl-nav-btn:hover { background: rgba(47, 158, 120, 0.18); color: #6EE7B7; }
      .prtl-nav-sep { width: 1px; height: 15px; background: rgba(20, 32, 29, 0.14); }
      [data-theme="dark"] .prtl-nav-sep { background: rgba(238, 244, 242, 0.16); }

      @media (max-width: 1080px) {
        .prtl-top { flex-wrap: wrap; gap: 10px; }
        .prtl-tabs { order: 3; width: 100%; justify-content: flex-start; }
      }
      @media (max-width: 980px) {
        .prtl-main, .prtl-main.is-chapters { grid-template-columns: 1fr; gap: 28px; }
        .prtl-stage-wrap { order: -1; position: static; }
        .prtl-stage-frame, .prtl-main.is-chapters .prtl-stage-frame { height: 350px; }
      }
      @media (max-width: 600px) {
        .prtl-container { padding: 12px 16px 36px; }
        .prtl-top { margin: 0 0 8px; padding: 10px 12px; }
        .prtl-book-list, .prtl-ch-grid { grid-template-columns: 1fr; }
        .prtl-stage-frame { height: 310px; }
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
    const actions = document.getElementById('prtl-top-actions');
    if (!actions) return;
    actions.innerHTML = `
      ${state.activeTab === 'courses' && state.step === 'chapters' ? `
        <button type="button" class="prtl-btn prtl-btn-ghost" id="prtlBackBooks">${ICONS.arrowRight}<span>الكتب</span></button>
      ` : ''}
      ${state.lastLesson ? `
        <button type="button" class="prtl-btn prtl-btn-primary" id="prtlQuickResume"><span>متابعة القراءة</span>${ICONS.arrowLeft}</button>
      ` : ''}
    `;
    const backBtn = actions.querySelector('#prtlBackBooks');
    if (backBtn) backBtn.onclick = () => switchStep('books');
    const resBtn = actions.querySelector('#prtlQuickResume');
    if (resBtn) resBtn.onclick = () => enterOpenBook(null);
  }

  function switchTab(tabId) {
    if (!TABS.some(t => t.id === tabId)) return;
    cleanupActiveTab();
    state.activeTab = tabId;
    syncChapters();
    renderTabsBar();
    updateHeaderActions();

    const main = document.getElementById('prtl-main');
    const tabView = document.getElementById('prtl-tab-view');
    const root = document.getElementById(ROOT_ID);
    if (!main || !tabView) return;

    if (tabId === 'courses') {
      tabView.classList.add('is-hidden');
      tabView.innerHTML = '';
      main.classList.remove('is-hidden');
      renderCoursesPanel();
      if (state.hero3d) requestAnimationFrame(() => state.hero3d.resume());
    } else {
      main.classList.add('is-hidden');
      if (state.hero3d) state.hero3d.pause();
      tabView.classList.remove('is-hidden');
      renderExternalTab(tabId, tabView);
    }

    if (root) root.scrollTo({ top: 0, behavior: 'smooth' });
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
        <p>هذا القسم مربوط بالشريط العلوي وجاهز لإضافة ملفه المستقل في الخطوة القادمة.</p>
        <button type="button" class="prtl-btn prtl-btn-primary" id="prtlBackCourses">العودة إلى مقرراتي</button>
      </div>`;
    const btn = container.querySelector('#prtlBackCourses');
    if (btn) btn.onclick = () => switchTab('courses');
  }

  function selectBook(bookId, spin) {
    if (state.selectedId === bookId) return;
    state.selectedId = bookId;
    const book = getBook();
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

    main.classList.toggle('is-chapters', state.step === 'chapters');
    updateHeaderActions();

    const book = getBook();
    const totalLessons = state.pages.length;
    const totalChapters = state.chapters.length;

    if (state.step === 'books') {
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
                  <span class="prtl-pill ${b.available ? 'prtl-pill-open' : 'prtl-pill-soon'}">
                    ${b.available && totalLessons ? `${toAr(totalLessons)} درساً` : (b.available ? 'متاح الآن' : 'قريباً')}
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
            ${book.available ? `
              <button type="button" class="prtl-btn prtl-btn-ghost" id="prtlOpenDirect"><span>فتح الكتاب مباشرة</span></button>
            ` : ''}
          </div>
        </div>`;

      panel.querySelectorAll('[data-book-id]').forEach(btn => {
        btn.onclick = () => selectBook(btn.dataset.bookId, true);
      });
      const chBtn = panel.querySelector('#prtlChooseChapters');
      if (chBtn && book.available) chBtn.onclick = () => switchStep('chapters');
      const openBtn = panel.querySelector('#prtlOpenDirect');
      if (openBtn) openBtn.onclick = () => enterOpenBook(0);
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
          <button type="button" class="prtl-btn prtl-btn-primary" id="prtlStartBook">
            <span>البدء من أول درس</span>
            ${ICONS.arrowLeft}
          </button>
        </div>

        <div class="prtl-ch-grid">
          ${state.chapters.length ? state.chapters.map((ch, idx) => {
            const isRef = /مرجع|ملحق|دليل/i.test(ch.title) && idx === state.chapters.length - 1;
            const num = isRef ? 'ملحق' : (idx < 9 ? '٠' + toAr(idx + 1) : toAr(idx + 1));
            const fileKey = isRef ? 'ref' : 'ch' + (idx + 1);
            const imgBase = `assets/chapters/${book.id}/${fileKey}`;
            const preview = ch.lessons.slice(0, 3).map(x => x.lesson.title).join(' · ');
            return `
              <button type="button" class="prtl-ch-card" data-pidx="${ch.firstIndex}">
                <div class="prtl-ch-media" data-num="${num}">
                  <img class="prtl-ch-img" src="${imgBase}.png" data-alt-src="${imgBase}.jpg" alt="${ch.title}" loading="lazy">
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
          }).join('') : `<div style="color:#7A8B86;padding:16px 0;">جاري تجهيز فهرس الفصول...</div>`}
        </div>
      </div>`;

    const startBtn = panel.querySelector('#prtlStartBook');
    if (startBtn) startBtn.onclick = () => enterOpenBook(0);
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

  function switchStep(nextStep) {
    state.step = nextStep;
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
      state.step = 'hidden';
      const root = document.getElementById(ROOT_ID);
      const nav = document.getElementById(NAV_ID);
      if (root) root.classList.add('is-hidden');
      if (nav) nav.classList.remove('is-hidden');

      setTimeout(() => {
        if (state.hero3d && state.step === 'hidden') state.hero3d.pause();
        state.entering = false;
      }, 460);
    }, state.activeTab === 'courses' ? 240 : 40);
  }

  function openPortal(stepName, tabId) {
    state.entering = false;
    state.step = stepName || 'books';
    const root = document.getElementById(ROOT_ID);
    const nav = document.getElementById(NAV_ID);
    if (nav) nav.classList.add('is-hidden');
    if (root) {
      root.classList.remove('is-hidden');
      root.scrollTop = 0;
    }
    if (state.hero3d) state.hero3d.resetCamera();
    switchTab(tabId || 'courses');
  }

  function registerTab(tabId, renderFn) {
    tabRenderers.set(tabId, renderFn);
    if (state.step !== 'hidden' && state.activeTab === tabId) {
      const tabView = document.getElementById('prtl-tab-view');
      if (tabView) renderExternalTab(tabId, tabView);
    }
  }

  function mountLayout() {
    injectStyles();

    let root = document.getElementById(ROOT_ID);
    if (!root) {
      root = document.createElement('div');
      root.id = ROOT_ID;
      document.body.appendChild(root);
    }

    root.innerHTML = `
      <div class="prtl-container">
        <header class="prtl-top">
          <div class="prtl-brand" id="prtlBrandHome">
            <div class="prtl-mark">أ١</div>
            <div class="prtl-brand-text">
              <strong>منصة الأحياء التفاعلية</strong>
              <span>نظام المسارات · Biology KSA</span>
            </div>
          </div>
          <nav class="prtl-tabs" id="prtl-tabs" aria-label="أقسام المنصة"></nav>
          <div class="prtl-top-actions" id="prtl-top-actions"></div>
        </header>

        <main class="prtl-main" id="prtl-main">
          <div id="prtl-panel"></div>

          <div class="prtl-stage-wrap">
            <div class="prtl-stage-frame">
              <div class="prtl-canvas-mount" id="prtl-book-canvas"></div>
              <div class="prtl-stage-hint">${ICONS.drag}<span>اسحب لتدوير الكتاب · انقر للدخول</span></div>
            </div>
            <div class="prtl-stage-caption" id="prtl-stage-caption"></div>
          </div>
        </main>

        <section class="prtl-tab-view is-hidden" id="prtl-tab-view"></section>
      </div>`;

    root.querySelector('#prtlBrandHome').onclick = () => {
      state.step = 'books';
      switchTab('courses');
    };

    const mountEl = document.getElementById('prtl-book-canvas');
    if (mountEl && window.HeroBook3D) {
      state.hero3d = window.HeroBook3D.mount(mountEl, getBook());

      let downX = 0, downY = 0;
      mountEl.addEventListener('pointerdown', e => { downX = e.clientX; downY = e.clientY; });
      mountEl.addEventListener('pointerup', e => {
        if (Math.hypot(e.clientX - downX, e.clientY - downY) < 6) {
          const b = getBook();
          if (b.available && state.step === 'books') switchStep('chapters');
        }
      });
    }

    if (!document.getElementById(NAV_ID)) {
      const nav = document.createElement('div');
      nav.id = NAV_ID;
      nav.className = 'is-hidden';
      nav.innerHTML = `
        <button type="button" class="prtl-nav-btn" id="prtlGoBooks">${ICONS.book}<span>مقرراتي</span></button>
        <span class="prtl-nav-sep"></span>
        <button type="button" class="prtl-nav-btn" id="prtlGoChapters">${ICONS.chapters}<span>الفصول</span></button>
      `;
      document.body.appendChild(nav);
      nav.querySelector('#prtlGoBooks').onclick = () => openPortal('books', 'courses');
      nav.querySelector('#prtlGoChapters').onclick = () => openPortal('chapters', 'courses');
    }

    renderTabsBar();
    updateCaption();
    renderCoursesPanel();
  }

  function boot() {
    mountLayout();

    const BK = window.BioKSA;
    if (BK) {
      BK.on('data:ready', () => {
        if (syncChapters() && state.step !== 'hidden') {
          if (state.activeTab === 'courses') renderCoursesPanel();
          else switchTab(state.activeTab);
        }
      });
      BK.on('lesson:change', p => {
        if (p && p.lesson) state.lastLesson = p;
        if (!state.chapters.length && syncChapters() && state.step !== 'hidden' && state.activeTab === 'courses') {
          renderCoursesPanel();
        }
      });
    }

    let tries = 0;
    const poll = setInterval(() => {
      tries++;
      if (syncChapters()) {
        if (state.step !== 'hidden' && state.activeTab === 'courses') renderCoursesPanel();
        clearInterval(poll);
      } else if (tries > 40) {
        clearInterval(poll);
      }
    }, 150);
  }

  window.BioPortal = {
    showBooks: () => openPortal('books', 'courses'),
    showChapters: () => openPortal('chapters', 'courses'),
    openTab: tabId => openPortal('books', tabId),
    enter: idx => enterOpenBook(idx),
    registerTab
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();