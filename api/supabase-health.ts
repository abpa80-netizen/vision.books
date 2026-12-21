/**
 * Read-only connectivity check for the staged Supabase migration.
 * This endpoint returns no database records and never exposes credentials.
 */
export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ ok: false, error: 'Méthode non autorisée.' });
  }

  const rawUrl = process.env.SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!rawUrl || !secretKey) {
    return res.status(503).json({
      ok: false,
      error: 'Configuration Supabase manquante sur cet environnement Preview.',
    });
  }

  let baseUrl: URL;
  try {
    baseUrl = new URL(rawUrl);
  } catch {
    return res.status(503).json({ ok: false, error: 'URL Supabase invalide.' });
  }

  if (baseUrl.protocol !== 'https:' || !baseUrl.hostname.endsWith('.supabase.co')) {
    return res.status(503).json({ ok: false, error: 'URL Supabase invalide.' });
  }

  try {
    const endpoint = new URL('/rest/v1/lead_magnets?select=id&limit=0', baseUrl);
    const response = await fetch(endpoint, {
      method: 'GET',
      headers: {
        apikey: secretKey,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      console.error('[supabase-health] Data API check failed with status:', response.status);
      return res.status(502).json({
        ok: false,
        error: 'Supabase répond, mais la table lead_magnets n’est pas accessible.',
        status: response.status,
      });
    }

    return res.status(200).json({
      ok: true,
      connected: true,
      service: 'supabase',
      table: 'lead_magnets',
      readOnlyCheck: true,
    });
  } catch (error) {
    console.error('[supabase-health] Connection check failed:', error instanceof Error ? error.name : 'UnknownError');
    return res.status(502).json({
      ok: false,
      error: 'Connexion Supabase impossible depuis cet environnement Preview.',
    });
  }
}
