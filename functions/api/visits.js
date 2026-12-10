export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const hit = url.searchParams.get('hit') === '1';
  let count = Number((await env.VISITS_KV.get('total')) || 0);
  if (hit) {
    count += 1;
    await env.VISITS_KV.put('total', String(count));
  }
  return Response.json({ count });
}