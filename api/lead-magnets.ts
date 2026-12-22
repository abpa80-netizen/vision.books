/**
 * Public, read-only endpoint for active demo Lead Magnets during the staged migration.
 * Uses the server-side Supabase service key; private raw_content and lead records are excluded.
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

  try {
    const endpoint = new URL('/rest/v1/lead_magnets', baseUrl);
    endpoint.search = new URLSearchParams({
      select: 'id,title,slug,image,description,file_url,active,created_at,subtitle,marketing_content,benefits,downloads_count,updated_at,type,download_url,format,topic,target_audience,hook,key_points,visitor_content,short_pitch,cta_text,share_caption,social_post,landing_text,curiosity_hook,is_demo',
      active: 'eq.true',
      is_demo: 'eq.true',
      order: 'created_at.asc',
    }).toString();

    const response = await fetch(endpoint, {
      method: 'GET',
      headers: { apikey: secretKey, Accept: 'application/json' },
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      console.error('[supabase-lead-magnets] Read failed:', response.status);
      return res.status(502).json({ error: 'Impossible de charger les ressources gratuites.' });
    }

    const leadMagnets = await response.json();
    return res.status(200).json({ source: 'supabase', demo: true, leadMagnets });
  } catch (error) {
    console.error('[supabase-lead-magnets] Request failed:', error instanceof Error ? error.message : 'Unknown error');
    return res.status(502).json({ error: 'Impossible de charger les ressources gratuites.' });
  }
}
