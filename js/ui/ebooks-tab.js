/**
 * تبويب «الكتب الإلكترونية» لمنصة biology-ksa
 * - يُسجَّل في التبويب الموجود (ebooks) عبر BioPortal.registerTab بدون إنشاء تبويب جديد
 * - الكتب مستضافة على Google Drive (حجمها أكبر من حد ملفات Cloudflare Workers)
 * - أزرار «فتح في نافذة جديدة» و«تحميل» ظاهرة دائماً، والمعاينة داخل الموقع تُحمَّل عند الطلب فقط
 */
(() => {
  'use strict';

  const STYLE_ID = 'ebk-styles';

  // لإضافة كتاب جديد: أضف عنصراً هنا بمعرّف ملف Google Drive (يجب أن تكون المشاركة «أي شخص لديه الرابط»)
  const EBOOKS = [
    {
      id: 'bio1',
      title: 'أحياء ١',
      subtitle: 'كتاب الطالب · السنة الأولى المشتركة · نظام المسارات',
      coverUrl: 'assets/covers/bio1.png',
      driveId: '1zp_ymYYpcLS_2F7m0Lc1mL7RJMX-TDDX',
      sizeLabel: '69 ميجابايت'
    },
    {
      id: 'bio2-1',
      title: 'الأحياء ٢-١',
      subtitle: 'كتاب الطالب · السنة الثانية · التعليم الثانوي · نظام المسارات',
      coverUrl: 'assets/covers/bio2-1.png',
      driveId: '1RfZjtLGhlGCb__REK4Abe3ru0k_13CVe',
      sizeLabel: '50.3 ميجابايت'
    },
    {
      /* لا يوجد ملف PDF على Drive بعد: البطاقة تفتح الكتاب التفاعلي، وإضافة driveId وsizeLabel تعيد أزرار الملف */
      id: 'bio2-2',
      title: 'الأحياء 2-2',
      subtitle: 'كتاب الطالب · السنة الثانية · التعليم الثانوي · نظام المسارات',
      coverUrl: 'assets/covers/bio2-2.png'
    }
  ];

  const driveUrl = {
    view: id => `https://drive.google.com/file/d/${id}/view`,
    preview: id => `https://drive.google.com/file/d/${id}/preview`,
    download: id => `https://drive.google.com/uc?export=download&id=${id}`
  };

  const ICONS = {
    open: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3h7v7"/><path d="M10 14 21 3"/><path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/></svg>',
    download: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>',
    eye: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    close: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>'
  };

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .ebk-wrap { max-width: 1040px; margin: 0 auto; display: grid; gap: 20px; }
      .ebk-head h2 { margin: 0 0 8px; font-family: var(--ed-head); font-size: 28px; }
      .ebk-head p { margin: 0; color: var(--ed-ink-soft); line-height: 1.8; font-size: 15px; }
      .ebk-card {
        padding: 24px; border-radius: 26px; background: var(--ed-surface);
        border: 1px solid var(--ed-line); box-shadow: var(--ed-shadow);
      }
      .ebk-main { display: grid; grid-template-columns: 150px 1fr; gap: 24px; align-items: center; }
      .ebk-cover {
        width: 150px; aspect-ratio: 3 / 4; border-radius: 14px; overflow: hidden;
        background: var(--ed-line); box-shadow: 0 18px 36px -18px rgba(0,0,0,0.55);
      }
      .ebk-cover img { width: 100%; height: 100%; object-fit: cover; display: block; }
      .ebk-info h3 { margin: 0 0 6px; font-family: var(--ed-head); font-size: 24px; color: var(--ed-ink); }
      .ebk-sub { margin: 0 0 4px; color: var(--ed-ink-soft); font-size: 14px; }
      .ebk-meta { margin: 0 0 16px; color: var(--ed-gold); font-size: 12.5px; font-weight: 700; }
      .ebk-actions { display: flex; flex-wrap: wrap; gap: 10px; }
      .ebk-actions a.prtl-btn { text-decoration: none; }
      .ebk-note { margin: 14px 0 0; font-size: 12.5px; color: var(--ed-ink-soft); line-height: 1.7; }
      .ebk-viewer { margin-top: 20px; scroll-margin-top: 110px; }
      .ebk-viewer-bar {
        display: flex; align-items: center; justify-content: space-between; gap: 10px;
        margin-bottom: 10px; font-size: 13px; color: var(--ed-ink-soft);
      }
      .ebk-frame {
        width: 100%; height: min(78vh, 900px); border: 1px solid var(--ed-line);
        border-radius: 16px; background: var(--ed-surface); display: block;
      }
      .ebk-fallback { margin: 10px 0 0; font-size: 12.5px; color: var(--ed-ink-soft); text-align: center; }
      @media (max-width: 640px) {
        .ebk-main { grid-template-columns: 1fr; justify-items: center; text-align: center; }
        .ebk-actions { justify-content: center; }
        .ebk-actions .prtl-btn { flex: 1 1 100%; }
        .ebk-frame { height: 70vh; }
        .ebk-viewer { scroll-margin-top: 190px; }
      }
    `;
    document.head.appendChild(style);
  }

  function courseCard(b) {
    return `
      <article class="ebk-card" data-ebook-course="${b.id}">
        <div class="ebk-main">
          <div class="ebk-cover"><img src="${b.coverUrl}" alt="غلاف ${b.title}" loading="lazy"></div>
          <div class="ebk-info">
            <h3>${b.title}</h3>
            <p class="ebk-sub">${b.subtitle}</p>
            <p class="ebk-meta">متاح · الكتاب التفاعلي</p>
            <div class="ebk-actions">
              <button type="button" class="prtl-btn prtl-btn-primary sm" data-ebk-course-open>${ICONS.open}<span>فتح الكتاب التفاعلي</span></button>
            </div>
            <p class="ebk-note">نسخة PDF قيد الإعداد.</p>
          </div>
        </div>
      </article>`;
  }

  function bookCard(b) {
    if (!b.driveId) return courseCard(b);
    return `
      <article class="ebk-card" data-ebook-id="${b.id}">
        <div class="ebk-main">
          <div class="ebk-cover"><img src="${b.coverUrl}" alt="غلاف ${b.title}" loading="lazy"></div>
          <div class="ebk-info">
            <h3>${b.title}</h3>
            <p class="ebk-sub">${b.subtitle}</p>
            <p class="ebk-meta">ملف PDF · ${b.sizeLabel}</p>
            <div class="ebk-actions">
              <a class="prtl-btn prtl-btn-primary sm" href="${driveUrl.view(b.driveId)}" target="_blank" rel="noopener">${ICONS.open}<span>فتح الكتاب في نافذة جديدة</span></a>
              <a class="prtl-btn prtl-btn-ghost sm" href="${driveUrl.download(b.driveId)}" target="_blank" rel="noopener">${ICONS.download}<span>تحميل</span></a>
              <button type="button" class="prtl-btn prtl-btn-ghost sm" data-ebk-toggle>${ICONS.eye}<span>معاينة داخل الموقع</span></button>
            </div>
          </div>
        </div>
        <div class="ebk-viewer is-hidden" data-ebk-viewer>
          <div class="ebk-viewer-bar">
            <span>معاينة ${b.title}</span>
            <button type="button" class="prtl-btn prtl-btn-ghost sm" data-ebk-close>${ICONS.close}<span>إغلاق المعاينة</span></button>
          </div>
          <div data-ebk-frame-slot></div>
          <p class="ebk-fallback">إذا لم تظهر المعاينة، استخدم زر «فتح الكتاب في نافذة جديدة» أو «تحميل».</p>
        </div>
      </article>`;
  }

  function renderEbooks(container) {
    injectStyles();
    container.innerHTML = `
      <div class="ebk-wrap">
        <div class="ebk-head">
          <div class="prtl-kicker"><span class="prtl-kicker-line"></span><span>المكتبة الرقمية</span></div>
          <h2>الكتب الإلكترونية</h2>
          <p>تصفّح كتب الأحياء الرسمية مباشرة أو حمّلها للرجوع إليها في أي وقت.</p>
        </div>
        ${EBOOKS.map(bookCard).join('')}
      </div>`;

    container.querySelectorAll('[data-ebook-course]').forEach(card => {
      card.querySelector('[data-ebk-course-open]').onclick = () => {
        if (window.BioCourses.setActive(card.dataset.ebookCourse)) window.BioPortal.showChapters();
      };
    });

    container.querySelectorAll('[data-ebook-id]').forEach(card => {
      const book = EBOOKS.find(x => x.id === card.dataset.ebookId);
      const viewer = card.querySelector('[data-ebk-viewer]');
      const slot = card.querySelector('[data-ebk-frame-slot]');
      const toggle = card.querySelector('[data-ebk-toggle]');

      const close = () => {
        slot.innerHTML = '';
        viewer.classList.add('is-hidden');
        toggle.classList.remove('is-hidden');
      };

      toggle.onclick = () => {
        // العارض لا يُحمَّل إلا عند الطلب حتى لا يثقل الصفحة
        slot.innerHTML = `<iframe class="ebk-frame" src="${driveUrl.preview(book.driveId)}" title="معاينة ${book.title}" allow="autoplay" loading="lazy"></iframe>`;
        viewer.classList.remove('is-hidden');
        toggle.classList.add('is-hidden');
        viewer.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
      card.querySelector('[data-ebk-close]').onclick = close;
    });
  }

  if (window.BioPortal) window.BioPortal.registerTab('ebooks', renderEbooks);
  else window.addEventListener('DOMContentLoaded', () => window.BioPortal?.registerTab('ebooks', renderEbooks));
})();
