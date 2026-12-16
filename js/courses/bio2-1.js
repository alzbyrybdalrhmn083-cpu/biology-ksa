/* ==========================================================================
   biology-ksa — js/courses/bio2-1.js
   إعداد مقرر «الأحياء ٢-١» (السنة الثانية · التعليم الثانوي · نظام المسارات).
   البيانات: data/bio2-1/ (٩ فصول، ٢٠ درساً) منقولة حرفياً من كتاب الطالب طبعة 1448هـ،
   ومعها رقم الصفحة المطبوعة لكل حقل (sources). خانات المجسمات فارغة (model3d: "")
   حتى تُضاف مجسمات المقرر في مرحلة لاحقة.
   ========================================================================== */
(function (global) {
  "use strict";

  global.BioCourses.register({
    id: "bio2-1",
    slug: "bio2-1",
    available: true,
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

    /* الغلاف: صورة الغلاف الرسمي (طبعة 1448 - 2026) مقصوصة على خط القص بنسبة غلاف «أحياء ١» (593×765 ≈ 0.775)
       + نقش ذهبي على جلد أزرق في الكتاب 3D */
    cover: {
      imageUrl: "assets/covers/bio2-1.png",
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
      docTitle: "الأحياء ٢-١",
      /* دروس متعددة الصفحات (اختياري لكل مقرر؛ «أحياء ١» لا يفعّله): الدرس الذي له blocks يُقسم إلى صفحات
         بالقياس الفعلي (js/book3d/lesson-pager.js). المحتوى ملف لكل فصل يُحمَّل عند الحاجة فقط.
         المخطط وقواعد المحتوى: docs/bio21-content-schema.md */
      pager: true,
      content: {
        ch1: "data/bio2-1/content/ch1.json",
        ch2: "data/bio2-1/content/ch2.json",
        ch3: "data/bio2-1/content/ch3.json",
        ch4: "data/bio2-1/content/ch4.json",
        ch5: "data/bio2-1/content/ch5.json",
        ch6: "data/bio2-1/content/ch6.json",
        ch7: "data/bio2-1/content/ch7.json",
        ch8: "data/bio2-1/content/ch8.json",
        ch9: "data/bio2-1/content/ch9.json"
      }
    },

    /* الفصول: motif = لوحة الفاصل، world = الخلفية الحية (يُعاد استخدام لوحات المحرك الموجودة)،
       caption = العنوان الإنجليزي للفصل كما طُبع في الكتاب */
    chapters: {
      ch1: { motif: 9, world: 9, caption: "Echinoderms and inverteberate chordates" },
      ch2: { motif: 6, world: 6, caption: "Fishes and Amphibians" },
      ch3: { motif: 6, world: 6, caption: "Reptiles and Birds" },
      ch4: { motif: 2, world: 6, caption: "Mammals" },
      ch5: { motif: 2, world: 2, caption: "Introduction to plants" },
      ch6: { motif: 4, world: 2, caption: "Plant Structure and Function" },
      ch7: { motif: 7, world: 2, caption: "Reproduction in Flowering Plants" },
      ch8: { motif: 1, world: 1, caption: "Cell Structure & Functions" },
      ch9: { motif: 4, world: 1, caption: "Cellular Energy" },
      ref: { motif: 9, world: 1, caption: "Glossary" }
    },
    chapterDefaults: { motif: 1, world: 1, caption: "" },

    /* صور بطاقات الفصول: صفحات افتتاح الفصول الرسمية مقصوصة على خط القص (ch1.png … ch9.png)،
       وref.png لبطاقة «مسرد المصطلحات» (ص 266: الشريط الأخضر وكلمة «المصطلحات» بلا الفراغ الأبيض بينهما) */
    assets: { chapterImages: "assets/chapters/bio2-1/" },
    data: { manifestUrl: "data/bio2-1/manifest.json" }
  });
})(window);
