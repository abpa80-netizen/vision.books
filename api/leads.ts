/**
 * Server-side capture of public Lead Magnet requests.
 * The service-role key stays on the server; this endpoint is POST-only.
 */
import firebaseConfig from '../firebase-applet-config.json' with { type: 'json' };

/**
 * Server-side capture and private admin access for Lead Magnet prospects.
 * The Supabase service-role key never leaves the server.
 */
const FIREBASE_PROJECT_ID = 'gen-lang-client-0082810984';
const FIRESTORE_DATABASE_ID = 'ai-studio-visionbooks-9cb3cfb7-c9bc-4a0d-8b7d-f55452ff70c4';
const MASTER_ADMIN_EMAIL = 'barkissac80@gmail.com';

async function verifyFirebaseAdmin(req: any): Promise<boolean> {
  const authorization = typeof req.headers.authorization === 'string' ? req.headers.authorization : '';
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) return false;

  const apiKey = firebaseConfig.apiKey;
  if (!apiKey) return false;

  // Verify the ID token with Firebase Authentication; never trust decoded client claims.
  const lookup = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken: match[1] }),
    signal: AbortSignal.timeout(10000),
  });
  if (!lookup.ok) return false;
  const identity = await lookup.json();
  const firebaseUser = Array.isArray(identity.users) ? identity.users[0] : null;
  if (!firebaseUser?.localId || !firebaseUser?.email) return false;

  if (String(firebaseUser.email).toLowerCase() === MASTER_ADMIN_EMAIL) return true;

  // Preserve delegated admins by checking their Firestore admins/{uid} record
  // with the verified Firebase ID token and the app's configured database.
  const adminDocUrl = new URL(
    `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/${FIRESTORE_DATABASE_ID}/documents/admins/${encodeURIComponent(firebaseUser.localId)}`
  );
  const adminDoc = await fetch(adminDocUrl, {
    headers: { Authorization: `Bearer ${match[1]}` },
    signal: AbortSignal.timeout(10000),
  });
  return adminDoc.ok;
}

export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  // Private admin read: Firebase ID token is verified server-side before
  // the Supabase service-role key is used to retrieve any lead data.
  if (req.method === 'GET') {
    try {
      if (!(await verifyFirebaseAdmin(req))) {
        return res.status(403).json({ error: 'Accès administrateur requis.' });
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

      const leadsUrl = new URL('/rest/v1/leads', baseUrl);
      leadsUrl.search = new URLSearchParams({
        select: '*',
        order: 'created_at.desc',
      }).toString();

      const response = await fetch(leadsUrl, {
        headers: {
          apikey: secretKey,
          Authorization: `Bearer ${secretKey}`,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) {
        console.error('[supabase-leads] Admin read failed:', response.status);
        return res.status(502).json({ error: 'Impossible de charger les prospects.' });
      }

      const leads = await response.json();
      return res.status(200).json({ success: true, leads: Array.isArray(leads) ? leads : [] });
    } catch (error) {
      console.error('[supabase-leads] Admin read failed:', error instanceof Error ? error.message : 'Unknown error');
      return res.status(502).json({ error: 'Impossible de charger les prospects.' });
    }
  }

  if (req.method === 'PUT' || req.method === 'DELETE') {
    try {
      if (!(await verifyFirebaseAdmin(req))) {
        return res.status(403).json({ error: 'Accès administrateur requis.' });
      }

      const rawUrl = process.env.SUPABASE_URL;
      const secretKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
      if (!rawUrl || !secretKey) {
        return res.status(503).json({ error: 'Configuration Supabase indisponible.' });
      }
      const baseUrl = new URL(rawUrl);
      if (baseUrl.protocol !== 'https:' || !baseUrl.hostname.endsWith('.supabase.co')) {
        return res.status(503).json({ error: 'URL Supabase invalide.' });
      }

      const id = typeof req.body?.id === 'string' ? req.body.id : '';
      if (!/^lead-[a-zA-Z0-9-]{8,100}$/.test(id)) {
        return res.status(400).json({ error: 'Identifiant de prospect invalide.' });
      }

      const endpoint = new URL('/rest/v1/leads', baseUrl);
      endpoint.search = new URLSearchParams({ id: `eq.${id}`, select: '*' }).toString();
      const headers = {
        apikey: secretKey,
        Authorization: `Bearer ${secretKey}`,
        Accept: 'application/json',
      };

      if (req.method === 'DELETE') {
        const response = await fetch(endpoint, {
          method: 'DELETE',
          headers: { ...headers, Prefer: 'return=representation' },
          signal: AbortSignal.timeout(15000),
        });
        if (!response.ok) {
          console.error('[supabase-leads] Delete failed:', response.status);
          return res.status(502).json({ error: 'Impossible de supprimer ce prospect dans Supabase.' });
        }
        const rows = await response.json();
        if (!Array.isArray(rows) || rows.length === 0) {
          return res.status(404).json({ error: 'Prospect introuvable dans Supabase.' });
        }
        return res.status(200).json({ success: true, id });
      }

      const allowedFields = new Set([
        'first_name', 'whatsapp', 'email', 'source', 'status', 'interestedCategory',
        'followup_j1', 'followup_j2', 'followup_j3', 'followup_generated_at',
        'followup_updated_at', 'followup_status_j1', 'followup_status_j2', 'followup_status_j3',
      ]);
      const entries = Object.entries(req.body || {}).filter(([key]) => key !== 'id');
      if (!entries.length || entries.some(([key]) => !allowedFields.has(key))) {
        return res.status(400).json({ error: 'Données de mise à jour invalides.' });
      }
      const updates: Record<string, unknown> = {};
      for (const [key, value] of entries) {
        if (key === 'status' && !['nouveau', 'contacté', 'converti'].includes(String(value))) {
          return res.status(400).json({ error: 'Statut de prospect invalide.' });
        }
        if (key.startsWith('followup_status_') && !['a_envoyer', 'envoye', 'en_attente'].includes(String(value))) {
          return res.status(400).json({ error: 'Statut de relance invalide.' });
        }
        if (value !== null && typeof value !== 'string') {
          return res.status(400).json({ error: 'Valeur de mise à jour invalide.' });
        }
        if (typeof value === 'string' && value.length > 5000) {
          return res.status(400).json({ error: 'Valeur de mise à jour trop longue.' });
        }
        updates[key] = value;
      }

      const response = await fetch(endpoint, {
        method: 'PATCH',
        headers: { ...headers, 'Content-Type': 'application/json', Prefer: 'return=representation' },
        body: JSON.stringify(updates),
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) {
        console.error('[supabase-leads] Update failed:', response.status);
        return res.status(502).json({ error: 'Impossible de mettre à jour ce prospect dans Supabase.' });
      }
      const rows = await response.json();
      if (!Array.isArray(rows) || rows.length === 0) {
        return res.status(404).json({ error: 'Prospect introuvable dans Supabase.' });
      }
      return res.status(200).json({ success: true, lead: rows[0] });
    } catch (error) {
      console.error('[supabase-leads] Mutation failed:', error instanceof Error ? error.message : 'Unknown error');
      return res.status(502).json({ error: 'Une erreur est survenue pendant la gestion du prospect.' });
    }
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST, PUT, DELETE');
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
