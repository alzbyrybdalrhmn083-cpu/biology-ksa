/**
 * Worker منصة biology-ksa
 * - يعالج /api/visits فقط (عدّاد الزيارات في Cloudflare KV عبر الربط VISITS_KV)
 * - كل المسارات الأخرى تُقدَّم من الملفات الثابتة (ASSETS) كما هي
 * الرد: {"count": number} — GET /api/visits للقراءة، و GET /api/visits?hit=1 لتسجيل زيارة
 */
const COUNTER_KEY = 'total';

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store'
    }
  });
}

async function handleVisits(request, env) {
  if (request.method !== 'GET') return json({ error: 'method not allowed' }, 405);
  if (!env.VISITS_KV) return json({ error: 'VISITS_KV not bound' }, 503);

  const hit = new URL(request.url).searchParams.get('hit') === '1';
  let count = Number(await env.VISITS_KV.get(COUNTER_KEY)) || 0;

  if (hit) {
    count += 1;
    try {
      await env.VISITS_KV.put(COUNTER_KEY, String(count));
    } catch (err) {
      // تجاوز حد الكتابة في KV لا يجب أن يكسر الصفحة: نعيد القيمة المحسوبة
      console.warn('[visits] KV write failed:', err && err.message);
    }
  }
  return json({ count });
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/visits') return handleVisits(request, env);
    if (pathname.startsWith('/api/')) return json({ error: 'not found' }, 404);
    return env.ASSETS.fetch(request);
  }
};
