// Server-side proxy for the Zerion API. Keeps ZERION_API_KEY on the server.
// Optional APP_PASSWORD stops strangers from using up your Zerion quota.
const PATH = /^(chains\/|wallets\/0x[0-9a-fA-F]{40}\/(positions\/|transactions\/|portfolio|pnl))$/;
const CACHE = { 'chains/': 86400, 'positions/': 60, 'transactions/': 300 };
const hits = new Map();
function limited(ip) {
  const now = Date.now(), h = (hits.get(ip) || []).filter(t => now - t < 60_000);
  h.push(now); hits.set(ip, h); return h.length > 300;
}
export default async function handler(req, res) {
  const key = process.env.ZERION_API_KEY;
  if (!key) return res.status(500).json({ error: 'The server is missing ZERION_API_KEY. Add it in Vercel → Settings → Environment Variables, then redeploy.' });
  const pass = process.env.APP_PASSWORD;
  if (pass && req.headers['x-app-key'] !== pass) return res.status(401).json({ error: 'Password required' });
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (limited(ip)) return res.status(429).json({ error: 'Too many requests, slow down a little.' });
  const { path, ...query } = req.query || {};
  if (!PATH.test(String(path || ''))) return res.status(400).json({ error: 'Endpoint not allowed' });
  for (const [k, v] of Object.entries(query)) {
    // Zerion's own next-page links carry long chain lists and base64 cursors, so allow those characters and lengths.
    if (!/^[a-z_]+(\[[a-z_]+\])?$/.test(k) || String(v).length > 4000 || !/^[\w.,:=+\/%-]*$/.test(String(v))) return res.status(400).json({ error: `Bad parameter ${k}` });
  }
  const url = `https://api.zerion.io/v1/${path}?${new URLSearchParams(query)}`;
  try {
    const r = await fetch(url, { headers: { Authorization: 'Basic ' + Buffer.from(key + ':').toString('base64'), accept: 'application/json' } });
    const body = await r.text();
    const ttl = Object.entries(CACHE).find(([s]) => String(path).endsWith(s))?.[1] ?? 60;
    if (r.ok && r.status === 200) res.setHeader('Cache-Control', `public, s-maxage=${ttl}, stale-while-revalidate=${ttl * 5}`);
    res.setHeader('Content-Type', 'application/json');
    if (r.status === 401 || r.status === 403) return res.status(502).send(JSON.stringify({ error: 'Zerion rejected the API key. Check it in the Zerion dashboard.' }));
    return res.status(r.status).send(body || '{}');
  } catch (e) {
    return res.status(502).json({ error: 'Could not reach Zerion: ' + e.message });
  }
}
