export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const DASHBOARD_PASSWORD = process.env.DASHBOARD_PASSWORD;
  const authHeader = req.headers['authorization'];
  if (!authHeader || authHeader !== `Bearer ${DASHBOARD_PASSWORD}`) {
    return res.status(401).json({ error: 'Neispravna lozinka.' });
  }

  const SHOPIFY_STORE = process.env.SHOPIFY_STORE;
  const SHOPIFY_TOKEN = process.env.SHOPIFY_TOKEN;
  if (!SHOPIFY_STORE || !SHOPIFY_TOKEN) {
    return res.status(500).json({ error: 'Env varijable nisu postavljene.' });
  }

  const { endpoint } = req.query;
  const allowed = ['orders', 'shop', 'products/count'];
  if (!endpoint || !allowed.some(e => endpoint.startsWith(e))) {
    return res.status(400).json({ error: 'Endpoint nije dozvoljen.' });
  }

  const queryParams = { ...req.query };
  delete queryParams.endpoint;
  const qs = new URLSearchParams(queryParams).toString();
  const url = `https://${SHOPIFY_STORE}/admin/api/2024-01/${endpoint}.json${qs ? '?' + qs : ''}`;

  try {
    const r = await fetch(url, {
      headers: {
        'X-Shopify-Access-Token': SHOPIFY_TOKEN,
        'Content-Type': 'application/json',
      },
    });
    const data = await r.json();
    if (!r.ok) return res.status(r.status).json({ error: data });
    return res.status(200).json(data);
  } catch (err) {
    return res.status(500).json({ error: 'Greška pri komunikaciji sa Shopify.' });
  }
}
