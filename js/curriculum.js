/**
 * محرك المناهج المعياري + نظام تنزيل الكتب الرقمية
 * - يقرأ الفصول المنفصلة من data/<course>/manifest.json بالتوازي ويقدمها بسلاسة لواجهة المنصة
 * - يضيف نافذة وزر تنزيل الكتاب الرقمي (PDF) بتصميم متناسق مع الوضع الليلي والنهاري
 */
(() => {
  const nativeFetch = window.fetch.bind(window);
  const courseCache = new Map();
  let activeManifest = null;

  async function loadModularCourse(courseId) {
    if (courseCache.has(courseId)) return courseCache.get(courseId);

    const manifestRes = await nativeFetch(`data/${courseId}/manifest.json`, { cache: "no-cache" });
    if (!manifestRes.ok) throw new Error(`Manifest not found for ${courseId}`);
    const manifest = await manifestRes.json();
    activeManifest = manifest;

    const chapters = await Promise.all(
      (manifest.chapterFiles || []).map(async (filePath) => {
        const res = await nativeFetch(filePath, { cache: "no-cache" });
        if (!res.ok) throw new Error(`Failed loading ${filePath}`);
        return res.json();
      })
    );

    const mergedCourse = {
      id: manifest.id,
      title: manifest.title,
      edition: manifest.edition || "",
      chapters
    };

    courseCache.set(courseId, mergedCourse);
    return mergedCourse;
  }

  // اعتراض طلبات data/<course>.json وتحويلها تلقائياً للمعمارية المنفصلة
  window.fetch = async function (input, init) {
    const urlStr = typeof input === "string" ? input : (input && input.url ? input.url : "");
    const match = urlStr.match(/data\/([a-z0-9_-]+)\.json(\?.*)?$/i);

    if (match) {
      const courseId = match[1];
      try {
        const merged = await loadModularCourse(courseId);
        return new Response(JSON.stringify(merged), {
          status: 200,
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      } catch (err) {
        // رجوع تلقائي للملف التقليدي إذا لم يكن للمقرر manifest بعد
        return nativeFetch(input, init);
      }
    }
    return nativeFetch(input, init);
  };

  /* ===== واجهة تنزيل الكتاب الرقمي PDF ===== */
  function injectBookDownloadUI() {
    if (document.getElementById("bioBookFab")) return;

    const style = document.createElement("style");
    style.id = "bio-book-dl-styles";
    style.textContent = `
      .book-fab {
        position: fixed;
        bottom: 22px;
        left: 22px;
        z-index: 88;
        display: inline-flex;
        align-items: center;
        gap: 9px;
        padding: 11px 18px;
        border-radius: 999px;
        border: 1px solid rgba(52, 211, 153, 0.45);
        background: linear-gradient(135deg, #059669, #047857);
        color: #ffffff;
        font-family: inherit;
        font-size: 14px;
        font-weight: 800;
        cursor: pointer;
        box-shadow: 0 12px 30px rgba(4, 120, 87, 0.35);
        transition: transform 0.2s ease, box-shadow 0.2s ease;
      }
      .book-fab:hover {
        transform: translateY(-3px);
        box-shadow: 0 16px 36px rgba(16, 185, 129, 0.45);
      }
      .book-modal-bg {
        position: fixed;
        inset: 0;
        z-index: 120;
        background: rgba(2, 12, 9, 0.72);
        backdrop-filter: blur(8px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 18px;
        direction: rtl;
      }
      .book-modal-bg.hidden { display: none !important; }
      .book-modal-card {
        width: 100%;
        max-width: 520px;
        background: #0a201b;
        color: #ecfdf5;
        border: 1px solid rgba(52, 211, 153, 0.32);
        border-radius: 22px;
        padding: 24px;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
        font-family: inherit;
        text-align: right;
      }
      [data-theme="light"] .book-modal-card {
        background: #ffffff;
        color: #0b241d;
        border-color: rgba(5, 150, 105, 0.28);
      }
      .book-modal-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 14px;
      }
      .book-modal-tag {
        font-size: 12px;
        font-weight: 800;
        padding: 4px 12px;
        border-radius: 999px;
        background: rgba(16, 185, 129, 0.14);
        color: #10b981;
      }
      .book-modal-close {
        background: none;
        border: none;
        color: inherit;
        opacity: 0.7;
        font-size: 20px;
        cursor: pointer;
      }
      .book-modal-card h3 {
        font-size: 21px;
        margin: 0 0 6px;
        color: #10b981;
      }
      .book-modal-sub {
        font-size: 14px;
        opacity: 0.8;
        margin: 0 0 18px;
      }
      .book-dl-list {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .book-dl-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 12px 14px;
        border-radius: 14px;
        background: rgba(16, 185, 129, 0.08);
        border: 1px solid rgba(52, 211, 153, 0.2);
      }
      .book-dl-row span {
        font-size: 14.5px;
        font-weight: 700;
      }
      .book-dl-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 7px 14px;
        border-radius: 10px;
        background: #10b981;
        color: #ffffff !important;
        text-decoration: none;
        font-size: 13px;
        font-weight: 800;
        white-space: nowrap;
        transition: opacity 0.2s;
      }
      .book-dl-btn:hover { opacity: 0.88; }
      .book-dl-soon {
        font-size: 12.5px;
        opacity: 0.65;
        font-weight: 700;
        white-space: nowrap;
      }
      @media (max-width: 640px) {
        .book-fab { bottom: 14px; left: 14px; padding: 9px 14px; font-size: 13px; }
      }
    `;
    document.head.appendChild(style);

    const fab = document.createElement("button");
    fab.id = "bioBookFab";
    fab.type = "button";
    fab.className = "book-fab";
    fab.innerHTML = `<span>📥</span><span>الكتاب الرقمي PDF</span>`;
    document.body.appendChild(fab);

    const modal = document.createElement("div");
    modal.id = "bioBookModal";
    modal.className = "book-modal-bg hidden";
    modal.innerHTML = `
      <div class="book-modal-card" role="dialog" aria-modal="true">
        <div class="book-modal-top">
          <span class="book-modal-tag">مكتبة الكتب الرقمية · وزارة التعليم</span>
          <button type="button" class="book-modal-close" id="bioBookClose">✕</button>
        </div>
        <h3 id="bioBookTitle">كتاب الأحياء ١ — النسخة الرقمية</h3>
        <p class="book-modal-sub" id="bioBookEdition">طبعة 1448هـ — 2026م · نظام المسارات</p>
        <div class="book-dl-list" id="bioBookList"></div>
      </div>
    `;
    document.body.appendChild(modal);

    async function openBookModal() {
      if (!activeManifest) {
        try {
          const res = await nativeFetch("data/bio1/manifest.json", { cache: "no-cache" });
          if (res.ok) activeManifest = await res.json();
        } catch (_) {}
      }

      const listEl = document.getElementById("bioBookList");
      const items = [];

      if (activeManifest && activeManifest.fullBookUrl) {
        items.push(`
          <div class="book-dl-row" style="border-color:#10b981;">
            <span>📘 كتاب الأحياء ١ كاملاً (جميع الفصول)</span>
            <a class="book-dl-btn" href="${activeManifest.fullBookUrl}" target="_blank" rel="noopener" download>تنزيل PDF ⬇</a>
          </div>
        `);
      }

      const downloads = (activeManifest && activeManifest.downloads) || [
        { label: "الفصل الأول: دراسة الحياة (ص 10 – 35)", file: "assets/books/ch1.pdf", available: true }
      ];

      downloads.forEach((d) => {
        items.push(`
          <div class="book-dl-row">
            <span>📄 ${d.label}</span>
            ${d.available
              ? `<a class="book-dl-btn" href="${d.file}" download>تحميل ⬇</a>`
              : `<span class="book-dl-soon">قريباً</span>`}
          </div>
        `);
      });

      listEl.innerHTML = items.join("");
      modal.classList.remove("hidden");
    }

    fab.addEventListener("click", openBookModal);
    document.getElementById("bioBookClose").addEventListener("click", () => modal.classList.add("hidden"));
    modal.addEventListener("click", (e) => {
      if (e.target === modal) modal.classList.add("hidden");
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", injectBookDownloadUI);
  } else {
    injectBookDownloadUI();
  }
})();