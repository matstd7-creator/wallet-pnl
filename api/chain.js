// Reads public block-explorer data (Blockscout) for a wallet, server-side, so the browser isn't blocked.
// No API key needed. Used when Zerion credits run out ("read the blockchains directly").
export const HOSTS = {
  ethereum: 'eth.blockscout.com', base: 'base.blockscout.com', optimism: 'optimism.blockscout.com',
  arbitrum: 'arbitrum.blockscout.com', polygon: 'polygon.blockscout.com', 'zksync-era': 'zksync.blockscout.com',
  scroll: 'scroll.blockscout.com', linea: 'explorer.linea.build', gnosis: 'gnosis.blockscout.com',
  zora: 'explorer.zora.energy', ink: 'explorer.inkonchain.com', unichain: 'unichain.blockscout.com',
  soneium: 'soneium.blockscout.com', mode: 'explorer.mode.network', celo: 'celo.blockscout.com',
  mantle: 'explorer.mantle.xyz', lisk: 'blockscout.lisk.com', zetachain: 'zetachain.blockscout.com',
  blast: 'blast.blockscout.com', 'binance-smart-chain': 'bsc.blockscout.com', avalanche: 'avalanche.blockscout.com',
  sonic: 'sonic.blockscout.com', berachain: 'berachain.blockscout.com', abstract: 'abstract.blockscout.com',
  cronos: 'cronos.blockscout.com', taiko: 'blockscoutapi.mainnet.taiko.xyz', worldchain: 'worldchain-mainnet.explorer.alchemy.com',
};
const SUB = /^(|\/counters|\/transactions|\/token-transfers|\/internal-transactions|\/token-balances)$/;
const hits = new Map();
function limited(ip) { const now = Date.now(), h = (hits.get(ip) || []).filter(t => now - t < 60_000); h.push(now); hits.set(ip, h); return h.length > 600; }

export default async function handler(req, res) {
  const { chain, addr, sub = '', ...query } = req.query || {};
  if (req.query?.list) return res.status(200).json(Object.keys(HOSTS));
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (limited(ip)) return res.status(429).json({ error: 'Too many requests' });
  const host = HOSTS[chain];
  if (!host) return res.status(400).json({ error: 'Unknown chain' });
  if (!/^0x[0-9a-fA-F]{40}$/.test(String(addr || ''))) return res.status(400).json({ error: 'Invalid address' });
  if (!SUB.test(String(sub))) return res.status(400).json({ error: 'Endpoint not allowed' });
  for (const [k, v] of Object.entries(query)) if (!/^[a-z_]+$/.test(k) || String(v).length > 200 || !/^[\w.,:+-]*$/.test(String(v))) return res.status(400).json({ error: `Bad parameter ${k}` });
  const url = `https://${host}/api/v2/addresses/${addr}${sub}${Object.keys(query).length ? '?' + new URLSearchParams(query) : ''}`;
  try {
    const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), 15000);
    const r = await fetch(url, { headers: { accept: 'application/json' }, signal: ac.signal });
    clearTimeout(tm);
    const body = await r.text();
    res.setHeader('Content-Type', 'application/json');
    if (r.ok) res.setHeader('Cache-Control', `public, s-maxage=${sub === '/token-balances' || sub === '' ? 60 : 600}`);
    return res.status(r.status).send(body || '{}');
  } catch (e) {
    return res.status(502).json({ error: `Couldn't reach the ${chain} explorer` });
  }
}
