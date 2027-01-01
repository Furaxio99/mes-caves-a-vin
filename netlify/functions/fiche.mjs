// Cherche des photos et des prix pour un vin. La clé Tavily est gardée dans Netlify (variable TAVILY_KEY), jamais ici.
const PERMIS = ['https://appassets.androidplatform.net', 'https://mes-caves-a-vin.netlify.app'];
export default async req => {
  const o = req.headers.get('origin') || '', H = { 'Content-Type': 'application/json', Vary: 'Origin', 'X-Robots-Tag': 'noindex', ...(PERMIS.includes(o) ? { 'Access-Control-Allow-Origin': o } : {}) };
  const rep = (c, j, h = {}) => new Response(JSON.stringify(j), { status: c, headers: { ...H, ...h } });
  if (req.method !== 'GET') return rep(405, {});
  const cle = process.env.TAVILY_KEY, q = (new URL(req.url).searchParams.get('q') || '').replace(/\s+/g, ' ').trim().slice(0, 160);
  if (!cle) return rep(501, { erreur: 'pas de clé' });
  if (o ? !PERMIS.includes(o) : req.headers.get('sec-fetch-site') !== 'same-origin' && !(req.headers.get('referer') || '').startsWith(PERMIS[1] + '/')) return rep(403, {});
  if (q.length < 6 || !/^vin /.test(q)) return rep(400, {});
  try {
    const r = await fetch('https://api.tavily.com/search', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + cle }, body: JSON.stringify({ query: q, search_depth: 'basic', max_results: 8, include_images: true, country: 'france' }), signal: AbortSignal.timeout(9000) });
    if (!r.ok) return rep(r.status === 429 || r.status === 432 ? 429 : 502, {});
    const j = await r.json();
    return rep(200, { images: (j.images || []).map(x => (typeof x === 'string' ? x : x.url)).slice(0, 6), results: (j.results || []).map(x => ({ title: x.title, url: x.url, content: String(x.content || '').slice(0, 900) })) }, { 'Cache-Control': 'private, max-age=86400' });
  } catch { return rep(504, {}); }
};
export const config = { path: '/fiche', rateLimit: { windowLimit: 15, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
