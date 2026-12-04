// Server-side proxy for the DeBank Cloud OpenAPI.
// Keeps DEBANK_ACCESS_KEY on the server; the browser only ever talks to /api/debank.
// Optional: set APP_PASSWORD to stop strangers from spending your DeBank units.

const ALLOWED = new Set([
  'chain/list',
  'user/total_balance',
  'user/all_token_list',
  'user/all_complex_protocol_list',
  'user/all_history_list',
  'user/used_chain_list',
  'token/history_price',
]);

// How long Vercel's edge may cache each endpoint (seconds).
const CACHE = {
  'chain/list': 86400,
  'user/all_history_list': 600,
  'token/history_price': 86400,
};

// Very small per-instance rate limit (best effort; serverless instances are short-lived).
const hits = new Map();
function limited(ip) {
  const now = Date.now(), win = 60_000, max = 240;
  const h = (hits.get(ip) || []).filter(t => now - t < win);
  h.push(now); hits.set(ip, h);
  return h.length > max;
}

export default async function handler(req, res) {
  const key = process.env.DEBANK_ACCESS_KEY;
  if (!key) return res.status(500).json({ error: 'The server is missing DEBANK_ACCESS_KEY. Add it in Vercel → Settings → Environment Variables, then redeploy.' });

  const pass = process.env.APP_PASSWORD;
  if (pass && req.headers['x-app-key'] !== pass) return res.status(401).json({ error: 'Password required' });

  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (limited(ip)) return res.status(429).json({ error: 'Too many requests, slow down a little.' });

  const { path, ...query } = req.query || {};
  if (!ALLOWED.has(path)) return res.status(400).json({ error: 'Endpoint not allowed' });
  if (query.id !== undefined && path.startsWith('user/') && !/^0x[0-9a-fA-F]{40}$/.test(String(query.id)))
    return res.status(400).json({ error: 'Invalid wallet address' });
  for (const [k, v] of Object.entries(query)) if (String(v).length > 200 || !/^[\w.,:-]*$/.test(String(v))) return res.status(400).json({ error: `Bad parameter ${k}` });

  const url = `https://pro-openapi.debank.com/v1/${path}?${new URLSearchParams(query)}`;
  try {
    const r = await fetch(url, { headers: { AccessKey: key, accept: 'application/json' } });
    const body = await r.text();
    const ttl = CACHE[path] ?? 60;
    if (r.ok) res.setHeader('Cache-Control', `public, s-maxage=${ttl}, stale-while-revalidate=${ttl * 5}`);
    res.setHeader('Content-Type', 'application/json');
    if (r.status === 401 || r.status === 403) return res.status(502).send(JSON.stringify({ error: 'DeBank rejected the access key, or your units ran out. Check cloud.debank.com.' }));
    return res.status(r.status).send(body);
  } catch (e) {
    return res.status(502).json({ error: 'Could not reach DeBank: ' + e.message });
  }
}
