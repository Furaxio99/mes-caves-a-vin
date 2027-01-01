// Liste commune : les vins ajoutés par l'un sont proposés aux autres. Seuls le nom, l'appellation, la région, le pays et la couleur sont gardés.
import { getStore } from '@netlify/blobs';
const PERMIS = ['https://appassets.androidplatform.net', 'https://mes-caves-a-vin.netlify.app'];
const COULEURS = ['rouge', 'blanc', 'rose', 'effervescent', 'moelleux'], MAX = 5000;
const net = x => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').sort().join(' ');
const texte = (x, n) => (typeof x === 'string' ? x.normalize('NFC').replace(/œ/g, 'oe').replace(/Œ/g, 'Oe').replace(/’/g, "'").replace(/\s+/g, ' ').trim() : '').slice(0, n);
const sain = x => /^[\p{Script=Latin}0-9 '.,&°/-]*$/u.test(x) && !/https?|www|\.(com|fr|net|org)\b|\d{5}/i.test(x);
export const lireVin = v => {
  const L = [texte(v?.nom, 80), texte(v?.appellation, 60), texte(v?.region, 40), texte(v?.pays, 30), texte(v?.couleur, 12)];
  return L[0].length >= 4 && /\p{L}{3}/u.test(L[0]) && L[1].length >= 3 && COULEURS.includes(L[4]) && L.every(sain) ? L : null;
};
export default async req => {
  const o = req.headers.get('origin') || '', H = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', Vary: 'Origin', 'X-Robots-Tag': 'noindex', ...(PERMIS.includes(o) ? { 'Access-Control-Allow-Origin': o } : {}) };
  const rep = (c, j) => new Response(JSON.stringify(j), { status: c, headers: H });
  try {
    const S = getStore({ name: 'vins-communs', consistency: 'strong' });
    if (req.method === 'GET') return rep(200, { vins: (await S.get('liste', { type: 'json' })) || [] });
    if (req.method !== 'POST') return rep(405, {});
    if (!PERMIS.includes(o)) return rep(403, {});
    const t = await req.text(); if (t.length > 8000) return rep(400, {});
    let j; try { j = JSON.parse(t); } catch { return rep(400, {}); }
    const N = (Array.isArray(j?.vins) ? j.vins : []).slice(0, 20).map(lireVin).filter(Boolean); if (!N.length) return rep(400, {});
    for (let k = 0; k < 5; k++) {
      const a = await S.getWithMetadata('liste', { type: 'json' }), L = Array.isArray(a?.data) ? a.data : [], vus = new Set(L.map(v => net(v[0]))), P = [];
      for (const v of N) { const c = net(v[0]); if (!vus.has(c)) { vus.add(c); P.push(v); } }
      if (!P.length) return rep(200, { plus: 0 }); if (L.length + P.length > MAX) return rep(507, {});
      const r = await S.setJSON('liste', [...L, ...P], a ? { onlyIfMatch: a.etag } : { onlyIfNew: true });
      if (r?.modified !== false) return rep(200, { plus: P.length });
    }
    return rep(503, {});
  } catch (e) { console.error(e); return rep(500, {}); }
};
export const config = { path: '/commun', rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
