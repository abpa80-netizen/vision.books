/**
 * Authenticated Supabase mutations for VISION BOOKS prospects.
 * Firebase Authentication is used only to verify administrator identity.
 * All prospect reads/writes are performed against Supabase.
 */
import firebaseConfig from '../../firebase-applet-config.json' with { type: 'json' };

const FIREBASE_PROJECT_ID = 'gen-lang-client-0082810984';
const FIRESTORE_DATABASE_ID = 'ai-studio-visionbooks-9cb3cfb7-c9bc-4a0d-8b7d-f55452ff70c4';
const MASTER_ADMIN_EMAIL = 'barkissac80@gmail.com';

async function verifyFirebaseAdmin(req: any): Promise<boolean> {
  const authorization = typeof req.headers.authorization === 'string' ? req.headers.authorization : '';
  const match = authorization.match(/^Bearer\\s+(.+)$/i);
  if (!match || !firebaseConfig.apiKey) return false;

  const lookup = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`, {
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

  const adminDocUrl = new URL(
    `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/${FIRESTORE_DATABASE_ID}/documents/admins/${encodeURIComponent(firebaseUser.localId)}`
  );
  const adminDoc = await fetch(adminDocUrl, {
    headers: { Authorization: `Bearer ${match[1]}` },
    signal: AbortSignal.timeout(10000),
  });
  return adminDoc.ok;
}

function getSupabaseConfig(): { baseUrl: URL; key: string } | null {
  const rawUrl = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!rawUrl || !key) return null;
  try {
    const baseUrl = new URL(rawUrl);
    if (baseUrl.protocol !== 'https:' || !baseUrl.hostname.endsWith('.supabase.co')) return null;
    return { baseUrl, key };
  } catch {
    return null;
  }
}

const allowedFields = new Set([
  'first_name',
  'whatsapp',
  'email',
  'source',
  'status',
  'interestedCategory',
  'followup_j1',
  'followup_j2',
  'followup_j3',
  'followup_generated_at',
  'followup_updated_at',
  'followup_status_j1',
  'followup_status_j2',
  'followup_status_j3',
]);

function validateUpdates(input: any): Record<string, unknown> | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const entries = Object.entries(input);
  if (!entries.length || entries.some(([key]) => !allowedFields.has(key))) return null;

  const updates: Record<string, unknown> = {};
  for (const [key, value] of entries) {
    if (key === 'status' && !['nouveau', 'contacté', 'converti'].includes(String(value))) return null;
    if (key.startsWith('followup_status_') && !['a_envoyer', 'envoye', 'en_attente'].includes(String(value))) return null;
    if (value !== null && typeof value !== 'string') return null;
    if (typeof value === 'string' && value.length > 5000) return null;
    updates[key] = value;
  }
  return updates;
}

export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('Vary', 'Authorization');

  if (!['PUT', 'DELETE'].includes(req.method)) {
    res.setHeader('Allow', 'PUT, DELETE');
    return res.status(405).json({ error: 'Méthode non autorisée.' });
  }

  try {
    if (!(await verifyFirebaseAdmin(req))) {
      return res.status(403).json({ error: 'Accès administrateur requis.' });
    }
  } catch (error) {
    console.error('[supabase-leads] Admin verification failed:', error instanceof Error ? error.message : 'Unknown error');
    return res.status(403).json({ error: 'Vérification administrateur impossible.' });
  }

  const config = getSupabaseConfig();
  if (!config) return res.status(503).json({ error: 'Configuration Supabase indisponible.' });

  const rawId = req.query?.id;
  const id = Array.isArray(rawId) ? rawId[0] : rawId;
  if (typeof id !== 'string' || !/^lead-[a-zA-Z0-9-]{8,100}$/.test(id)) {
    return res.status(400).json({ error: 'Identifiant de prospect invalide.' });
  }

  const endpoint = new URL('/rest/v1/leads', config.baseUrl);
  endpoint.search = new URLSearchParams({ id: `eq.${id}`, select: '*' }).toString();
  const headers = {
    apikey: config.key,
    Authorization: `Bearer ${config.key}`,
    Accept: 'application/json',
  };

  try {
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

    const updates = validateUpdates(req.body);
    if (!updates) return res.status(400).json({ error: 'Données de mise à jour invalides.' });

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
    return res.status(502).json({ error: 'Une erreur est survenue pendant la mise à jour du prospect.' });
  }
}
