/* ==========================================================================
   biology-ksa — js/courses/bio2-1.js
   إعداد مقرر «الأحياء ٢-١» (السنة الثانية · التعليم الثانوي · نظام المسارات).
   المرحلة الحالية: البطاقة والغلاف فقط؛ بيانات الدروس تصل لاحقاً في data/bio2-1/.
   حتى ذلك الحين preparing: true ← يُفتح الكتاب بحالة «قيد الإعداد» بدل خطأ تحميل.
   عند وصول البيانات: احذف preparing وأضف data.manifestUrl وخريطة chapters.
   ========================================================================== */
(function (global) {
  "use strict";

  global.BioCourses.register({
    id: "bio2-1",
    slug: "bio2-1",
    available: true,
    preparing: true,
    order: 2,

    code: "BIO 201",
    title: "الأحياء ٢-١",
    shortTitle: "أ٢",
    subtitle: "السنة الثانية · التعليم الثانوي · نظام المسارات",
    desc: "تنوع الحيوانات والنباتات، والخلية وطاقتها، بمجسمات ثلاثية الأبعاد وتجارب تفاعلية.",
    icon: "🧬",

    /* أزرق المقرر: تباين النص على ورق الغلاف الكريمي #FBFAF6 ≈ ٨٫٣:١ (يتجاوز WCAG AA)،
       والذهبي الدافئ مشترك مع «أحياء ١» ليبقى الكتابان من عائلة واحدة */
    theme: { spineColor: "#1E4E79", accentColor: "#B87425", backColor: "#eef2f5" },

    /* الغلاف: SVG محلي إجرائي (النصوص محوّلة إلى مسارات بخط Cairo) + نقش ذهبي على جلد أزرق في الكتاب 3D */
    cover: {
      imageUrl: "assets/covers/bio2-1.svg",
      title: "الأحياء ٢-١",
      spineTitle: "الأحياء ٢-١",
      emblem: "life-energy",
      leather: "#1f3d5a",
      leatherTint: { dark: 0x16304a, light: 0x1E4E79 },
      headband: ["#b8954a", "#16304a"],
      headbandSheen: 0xa9c8e8,
      spineLining: 0x0c1824
    },

    book: {
      brand: "الأحياء ٢-١ • المنصة التفاعلية",
      welcomeChapter: "الأحياء ٢-١",
      docTitle: "الأحياء ٢-١"
    },

    chapters: {},
    assets: { chapterImages: "assets/chapters/bio2-1/" }
  });
})(window);
