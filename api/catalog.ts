/**
 * Public, read-only catalogue endpoint for the staged Supabase migration.
 * Only active demo records are exposed; private paid audio URLs are never selected.
 */
export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Méthode non autorisée.' });
  }

  const rawUrl = process.env.SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!rawUrl || !secretKey) {
    return res.status(503).json({ error: 'Configuration Supabase indisponible.' });
  }

  let baseUrl: URL;
  try {
    baseUrl = new URL(rawUrl);
  } catch {
    return res.status(503).json({ error: 'URL Supabase invalide.' });
  }

  if (baseUrl.protocol !== 'https:' || !baseUrl.hostname.endsWith('.supabase.co')) {
    return res.status(503).json({ error: 'URL Supabase invalide.' });
  }

  const headers = { apikey: secretKey, Accept: 'application/json' };
  const requestTable = async (table: string, query: string) => {
    const endpoint = new URL('/rest/v1/' + table + '?' + query, baseUrl);
    const response = await fetch(endpoint, {
      method: 'GET',
      headers,
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) {
      console.error('[supabase-catalog] Read failed:', table, response.status);
      throw new Error('Lecture du catalogue indisponible.');
    }
    return response.json();
  };

  try {
    const [categories, products] = await Promise.all([
      requestTable(
        'categories',
        'select=id,name,slug,icon,description,is_active,created_at,updated_at&is_active=eq.true&is_demo=eq.true&order=created_at.asc'
      ),
      requestTable(
        'products',
        'select=id,title,author,slug,cover,category,normal_price,sale_price,short_description,full_description,key_points,bonus,cta_text,audio_url,product_details,product_url,is_best_seller,is_active,format,urgency_active,urgency_end_date,urgency_text,urgency_badge,created_at,updated_at&is_active=eq.true&is_demo=eq.true&order=is_best_seller.desc,created_at.desc'
      ),
    ]);

    return res.status(200).json({
      source: 'supabase',
      demo: true,
      categories,
      products,
    });
  } catch (error) {
    console.error('[supabase-catalog] Request failed:', error instanceof Error ? error.message : 'Unknown error');
    return res.status(502).json({ error: 'Impossible de charger le catalogue de démonstration.' });
  }
}
