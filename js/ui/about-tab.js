(() => {
  'use strict';

  const COUNTER_KEY = 'bio_ksa_visits_v1';
  const SESSION_FLAG = 'bio_ksa_counted_session';

  async function fetchVisits() {
    const alreadyCounted = sessionStorage.getItem(SESSION_FLAG) === '1';

    // 1) الأولوية لـ Cloudflare Pages Function (/api/visits) عند النشر على Cloudflare
    try {
      const res = await fetch(alreadyCounted ? '/api/visits' : '/api/visits?hit=1', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (typeof data.count === 'number') {
          sessionStorage.setItem(SESSION_FLAG, '1');
          localStorage.setItem(COUNTER_KEY, String(data.count));
          return { count: data.count, live: true };
        }
      }
    } catch (_) {}

    // 2) بديل محلي آمن أثناء التجربة على Live Server (127.0.0.1)
    let local = Number(localStorage.getItem(COUNTER_KEY) || 0);
    if (!alreadyCounted) {
      local += 1;
      localStorage.setItem(COUNTER_KEY, String(local));
      sessionStorage.setItem(SESSION_FLAG, '1');
    }
    return { count: local, live: false };
  }

  function renderAbout(container, ctx) {
    const lessonsCount = (ctx.pages && ctx.pages.length) || 0;
    const chaptersCount = (ctx.chapters && ctx.chapters.length) || 0;

    container.innerHTML = `
      <div style="max-width:960px;margin:0 auto;display:grid;gap:20px;">
        <div style="padding:32px;border-radius:26px;background:var(--ed-surface);border:1px solid var(--ed-line);box-shadow:var(--ed-shadow);">
          <div class="prtl-kicker"><span class="prtl-kicker-line"></span><span>عن المشروع التعليمي</span></div>
          <h2 style="margin:0 0 12px;font-family:var(--ed-head);font-size:28px;">منصة مناهج الأحياء السعودية التفاعلية</h2>
          <p style="margin:0;color:var(--ed-ink-soft);line-height:1.9;font-size:15.5px;">
            مبادرة تعليمية تفاعلية تهدف لتحويل مقررات الأحياء في نظام المسارات من نصوص جامدة إلى تجربة بصرية حية؛
            تجمع بين الكتاب ثلاثي الأبعاد، والمجسمات التشريحية، والتجارب الافتراضية، وبطاقات الاستذكار والاختبارات الفورية
            في مكان واحد سريع ومجاني للطلاب والمعلمين.
          </p>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;">
          <div style="padding:22px;border-radius:22px;background:var(--ed-surface);border:1px solid var(--ed-line);text-align:center;">
            <small style="color:var(--ed-gold);font-weight:700;">إجمالي الزيارات</small>
            <strong id="aboutVisitsNum" style="display:block;margin-top:8px;font-family:var(--ed-head);font-size:32px;color:var(--ed-em);">…</strong>
            <span id="aboutVisitsMode" style="font-size:11.5px;color:var(--ed-ink-soft);">جاري التحديث</span>
          </div>
          <div style="padding:22px;border-radius:22px;background:var(--ed-surface);border:1px solid var(--ed-line);text-align:center;">
            <small style="color:var(--ed-gold);font-weight:700;">الأقسام والفصول</small>
            <strong style="display:block;margin-top:8px;font-family:var(--ed-head);font-size:32px;color:var(--ed-ink);">${ctx.toAr(chaptersCount)}</strong>
            <span style="font-size:11.5px;color:var(--ed-ink-soft);">فصل وملحق مصوّر</span>
          </div>
          <div style="padding:22px;border-radius:22px;background:var(--ed-surface);border:1px solid var(--ed-line);text-align:center;">
            <small style="color:var(--ed-gold);font-weight:700;">الدروس التفاعلية</small>
            <strong style="display:block;margin-top:8px;font-family:var(--ed-head);font-size:32px;color:var(--ed-ink);">${ctx.toAr(lessonsCount)}</strong>
            <span style="font-size:11.5px;color:var(--ed-ink-soft);">درس متاح حالياً</span>
          </div>
        </div>
      </div>`;

    fetchVisits().then(({ count, live }) => {
      const numEl = container.querySelector('#aboutVisitsNum');
      const modeEl = container.querySelector('#aboutVisitsMode');
      if (numEl) numEl.textContent = ctx.toAr(count);
      if (modeEl) modeEl.textContent = live ? 'عدّاد مباشر لجميع الزوار' : 'عدّاد معاينة محلي (يتفعّل عالمياً بعد ربط Cloudflare KV)';
    });
  }

  // تسجيل زيارة تلقائياً عند أول دخول للموقع حتى لو ما فتح المستخدم تبويب "عن الموقع"
  fetchVisits();

  if (window.BioPortal) window.BioPortal.registerTab('about', renderAbout);
  else window.addEventListener('DOMContentLoaded', () => window.BioPortal?.registerTab('about', renderAbout));
})();