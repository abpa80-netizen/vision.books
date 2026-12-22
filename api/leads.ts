/**
 * Server-side capture of public Lead Magnet requests.
 * The service-role key stays on the server; this endpoint is POST-only.
 */
export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Méthode non autorisée.' });
  }

  // Accept only same-origin browser submissions.
  const origin = req.headers.origin;
  const host = req.headers.host;
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) {
        return res.status(403).json({ error: 'Origine non autorisée.' });
      }
    } catch {
      return res.status(403).json({ error: 'Origine non autorisée.' });
    }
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

  const first_name = typeof req.body?.first_name === 'string' ? req.body.first_name.trim().slice(0, 100) : '';
  const whatsapp = typeof req.body?.whatsapp === 'string' ? req.body.whatsapp.trim().slice(0, 32) : '';
  const lead_magnet_id = typeof req.body?.lead_magnet_id === 'string' ? req.body.lead_magnet_id.slice(0, 160) : null;
  const lead_magnet_title = typeof req.body?.lead_magnet_title === 'string' ? req.body.lead_magnet_title.trim().slice(0, 240) : 'Guide offert';
  const source = typeof req.body?.source === 'string' ? req.body.source.trim().slice(0, 240) : 'Page de capture';
  const digits = whatsapp.replace(/[^0-9]/g, '');

  if (!first_name || digits.length < 8 || digits.length > 16) {
    return res.status(400).json({ error: 'Prénom ou numéro WhatsApp invalide.' });
  }

  const now = new Date().toISOString();
  const id = typeof req.body?.id === 'string' && /^lead-[a-zA-Z0-9-]{8,100}$/.test(req.body.id)
    ? req.body.id
    : `lead-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  try {
    const endpoint = new URL('/rest/v1/leads', baseUrl);
    const duplicateQuery = new URLSearchParams({
      select: '*',
      first_name: `eq.${first_name}`,
      whatsapp: `eq.${whatsapp}`,
      limit: '1',
    });
    if (lead_magnet_id) duplicateQuery.set('lead_magnet_id', `eq.${lead_magnet_id}`);
    else duplicateQuery.set('lead_magnet_id', 'is.null');

    const headers = {
      apikey: secretKey,
      Authorization: `Bearer ${secretKey}`,
      Accept: 'application/json',
    };

    const duplicateUrl = new URL(endpoint);
    duplicateUrl.search = duplicateQuery.toString();
    const duplicateResponse = await fetch(duplicateUrl, {
      method: 'GET',
      headers,
      signal: AbortSignal.timeout(10000),
    });
    if (!duplicateResponse.ok) {
      console.error('[supabase-leads] Duplicate check failed:', duplicateResponse.status);
      return res.status(502).json({ error: 'Impossible de vérifier cette inscription.' });
    }

    const duplicates = await duplicateResponse.json();
    if (Array.isArray(duplicates) && duplicates.length > 0) {
      return res.status(200).json({ success: true, duplicate: true, lead: duplicates[0] });
    }

    const payload = {
      id,
      first_name,
      whatsapp,
      lead_magnet_id,
      lead_magnet_title,
      source,
      created_at: now,
      date: now.slice(0, 10),
      time: now.slice(11, 19),
      status: 'nouveau',
      name: first_name,
      phone: whatsapp,
      createdAt: now,
      followup_status_j1: 'a_envoyer',
      followup_status_j2: 'a_envoyer',
      followup_status_j3: 'a_envoyer',
    };

    const insertResponse = await fetch(endpoint, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json', Prefer: 'return=representation' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10000),
    });
    if (!insertResponse.ok) {
      console.error('[supabase-leads] Insert failed:', insertResponse.status);
      return res.status(502).json({ error: 'Impossible d’enregistrer votre inscription.' });
    }

    const inserted = await insertResponse.json();
    return res.status(201).json({ success: true, lead: Array.isArray(inserted) ? inserted[0] : null });
  } catch (error) {
    console.error('[supabase-leads] Request failed:', error instanceof Error ? error.message : 'Unknown error');
    return res.status(502).json({ error: 'Impossible d’enregistrer votre inscription.' });
  }
}
