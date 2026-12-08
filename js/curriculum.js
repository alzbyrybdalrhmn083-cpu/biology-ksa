/**
 * محرك المناهج المعياري + ربط المجسمات المخصصة لكل درس
 */
(() => {
  const nativeFetch = window.fetch.bind(window);
  const courseCache = new Map();
  let activeManifest = null;

  // ربط كل درس بمجسماته الخاصة (يدعم مجسمات متعددة قابلة للتبديل داخل الدرس)
  const LESSON_MODEL_PRESETS = {
    "1-1": {
      model3d: "cell,plant_cell",
      modelTitle: "الخلية الحيوانية والنباتية — وحدة التركيب والوظيفة"
    },
    "1-2": {
      model3d: "microscope,dna",
      modelTitle: "المجهر المركب وجزيء DNA — أدوات الملاحظة والطب الشرعي"
    },
    "1-rev": {
      model3d: "dna,cell",
      modelTitle: "جزيء DNA والخلية — أبحاث السرطان والميلانين"
    },
    "2-1": {
      model3d: "taxonomy_pyramid",
      modelTitle: "هرم مستويات التصنيف الثمانية (الشكل ٢-٤)"
    },
    "2-2": {
      model3d: "bacteria,plant_cell,virus",
      modelTitle: "مقارنة التراكيب: البكتيريا، الخلية النباتية، والفيروس"
    },
    "2-rev": {
      model3d: "cladogram,dna",
      modelTitle: "مخطط العلاقات التركيبية 3D وشريط شفرات DNA"
    }
  };

  function enrichChapters(chapters) {
    return (chapters || []).map((ch) => ({
      ...ch,
      lessons: (ch.lessons || []).map((lesson) => {
        const preset = LESSON_MODEL_PRESETS[lesson.id];
        if (preset && (!lesson.model3d || lesson.model3d === "cell" || lesson.model3d === "dna")) {
          return {
            ...lesson,
            model3d: preset.model3d,
            modelTitle: preset.modelTitle
          };
        }
        return lesson;
      })
    }));
  }

  async function loadModularCourse(courseId) {
    if (courseCache.has(courseId)) return courseCache.get(courseId);

    const manifestRes = await nativeFetch(`data/${courseId}/manifest.json`, { cache: "no-cache" });
    if (!manifestRes.ok) throw new Error(`Manifest not found for ${courseId}`);
    const manifest = await manifestRes.json();
    activeManifest = manifest;

    const rawChapters = await Promise.all(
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
      chapters: enrichChapters(rawChapters)
    };

    courseCache.set(courseId, mergedCourse);
    return mergedCourse;
  }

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
        return nativeFetch(input, init);
      }
    }
    return nativeFetch(input, init);
  };

  /* يظهر زر الكتاب الرقمي تلقائياً فقط عندما تتوفر ملفات PDF مفعّلة في manifest.json */
  async function initOptionalBookButton() {
    try {
      const res = await nativeFetch("data/bio1/manifest.json", { cache: "no-cache" });
      if (!res.ok) return;
      const manifest = await res.json();
      activeManifest = manifest;
      const hasFiles = Boolean(manifest.fullBookUrl) || (manifest.downloads || []).some(d => d.available);
      if (!hasFiles || document.getElementById("bioBookFab")) return;

      const style = document.createElement("style");
      style.textContent = `
        .book-fab{position:fixed;bottom:22px;left:22px;z-index:88;display:inline-flex;align-items:center;gap:8px;padding:11px 18px;border-radius:999px;border:1px solid rgba(52,211,153,.45);background:linear-gradient(135deg,#059669,#047857);color:#fff;font-family:inherit;font-size:14px;font-weight:800;cursor:pointer;box-shadow:0 12px 30px rgba(4,120,87,.35)}
        .book-modal-bg{position:fixed;inset:0;z-index:120;background:rgba(2,12,9,.72);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:18px;direction:rtl}
        .book-modal-bg.hidden{display:none!important}
        .book-modal-card{width:100%;max-width:520px;background:#0a201b;color:#ecfdf5;border:1px solid rgba(52,211,153,.32);border-radius:22px;padding:24px;text-align:right;font-family:inherit}
        [data-theme="light"] .book-modal-card{background:#fff;color:#0b241d}
        .book-dl-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border-radius:14px;background:rgba(16,185,129,.08);border:1px solid rgba(52,211,153,.2);margin-top:10px}
        .book-dl-btn{padding:7px 14px;border-radius:10px;background:#10b981;color:#fff!important;text-decoration:none;font-size:13px;font-weight:800}
      `;
      document.head.appendChild(style);

      const fab = document.createElement("button");
      fab.id = "bioBookFab";
      fab.type = "button";
      fab.className = "book-fab";
      fab.innerHTML = `<span>📥</span><span>الكتاب الرقمي PDF</span>`;
      document.body.appendChild(fab);

      const modal = document.createElement("div");
      modal.className = "book-modal-bg hidden";
      modal.innerHTML = `<div class="book-modal-card"><div style="display:flex;justify-content:space-between;align-items:center;"><h3>الكتاب الرقمي</h3><button type="button" id="bioBookClose" style="background:none;border:none;color:inherit;font-size:20px;cursor:pointer;">✕</button></div><div id="bioBookList"></div></div>`;
      document.body.appendChild(modal);

      fab.onclick = () => {
        const rows = [];
        if (activeManifest.fullBookUrl) {
          rows.push(`<div class="book-dl-row"><span>📘 الكتاب كاملاً</span><a class="book-dl-btn" href="${activeManifest.fullBookUrl}" target="_blank" rel="noopener" download>تنزيل ⬇</a></div>`);
        }
        (activeManifest.downloads || []).filter(d => d.available).forEach(d => {
          rows.push(`<div class="book-dl-row"><span>📄 ${d.label}</span><a class="book-dl-btn" href="${d.file}" download>تحميل ⬇</a></div>`);
        });
        document.getElementById("bioBookList").innerHTML = rows.join("");
        modal.classList.remove("hidden");
      };
      document.getElementById("bioBookClose").onclick = () => modal.classList.add("hidden");
      modal.onclick = (e) => { if (e.target === modal) modal.classList.add("hidden"); };
    } catch (_) {}
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initOptionalBookButton);
  } else {
    initOptionalBookButton();
  }
})();