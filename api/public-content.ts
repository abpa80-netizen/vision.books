/**
 * Public read-only content endpoint for published site content.
 * Uses the server-side Supabase service key; admin-only drafts and private data are excluded.
 */
export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Méthode non autorisée.' });
  }

  const rawUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!rawUrl || !serviceKey) {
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

  const headers = { apikey: serviceKey, Accept: 'application/json' };
  const read = async (table: string, query: string) => {
    const url = new URL('/rest/v1/' + table + '?' + query, baseUrl);
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error('Lecture Supabase impossible pour ' + table + '.');
    return response.json();
  };

  try {
    const [testimonials, blogPosts, settingsRows, vipPacks] = await Promise.all([
      read('testimonials', 'select=id,name,role,company,avatar_url,content,rating,audiobook_title,is_active,created_at,updated_at&is_active=eq.true&order=created_at.desc'),
      read('blog_posts', 'select=id,title,slug,excerpt,content,category,author,date,read_time,image_url,is_published,created_at,updated_at&is_published=eq.true&order=created_at.desc'),
      read('site_settings', 'select=key,value&key=in.(whatsapp_number,platform_name,tagline,support_email,currency)&order=key.asc'),
      read('vip_packs', 'select=*&is_active=eq.true&show_on_home=eq.true&order=created_at.desc&limit=1'),
    ]);
    return res.status(200).json({
      source: 'supabase',
      testimonials,
      blogPosts,
      settings: Object.fromEntries(settingsRows.map((row: any) => [row.key, row.value])),
      vipPack: vipPacks[0] || null,
    });
  } catch (error: any) {
    console.error('[supabase-public-content] Read failed:', error?.message || 'Unknown error');
    return res.status(502).json({ error: 'Impossible de charger les contenus du site.' });
  }
}
