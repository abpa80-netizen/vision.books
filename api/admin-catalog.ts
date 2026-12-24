import firebaseConfig from '../firebase-applet-config.json' with { type: 'json' };

const FIREBASE_PROJECT_ID = 'gen-lang-client-0082810984';
const FIRESTORE_DATABASE_ID = 'ai-studio-visionbooks-9cb3cfb7-c9bc-4a0d-8b7d-f55452ff70c4';
const MASTER_ADMIN_EMAIL = 'barkissac80@gmail.com';
const TABLES = new Set(['products', 'categories', 'lead_magnets', 'testimonials', 'blog_posts', 'site_settings', 'vip_packs']);

async function verifyFirebaseAdmin(req: any): Promise<boolean> {
  const authorization = typeof req.headers.authorization === 'string' ? req.headers.authorization : '';
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match || !firebaseConfig.apiKey) return false;

  const lookup = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken: match[1] }),
    signal: AbortSignal.timeout(10000),
  });
  if (!lookup.ok) return false;
  const identity = await lookup.json();
  const account = Array.isArray(identity.users) ? identity.users[0] : null;
  if (!account?.localId || !account?.email) return false;
  if (String(account.email).toLowerCase() === MASTER_ADMIN_EMAIL) return true;

  const adminDocUrl = new URL(
    `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/${FIRESTORE_DATABASE_ID}/documents/admins/${encodeURIComponent(account.localId)}`
  );
  const adminDoc = await fetch(adminDocUrl, {
    headers: { Authorization: `Bearer ${match[1]}` },
    signal: AbortSignal.timeout(10000),
  });
  return adminDoc.ok;
}

function getSupabaseConfig() {
  const rawUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!rawUrl || !serviceKey) throw new Error('Configuration Supabase indisponible.');
  const baseUrl = new URL(rawUrl);
  if (baseUrl.protocol !== 'https:' || !baseUrl.hostname.endsWith('.supabase.co')) {
    throw new Error('URL Supabase invalide.');
  }
  return { baseUrl, serviceKey };
}

export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  if (!(await verifyFirebaseAdmin(req))) {
    return res.status(403).json({ error: 'Accès administrateur requis.' });
  }

  let config: ReturnType<typeof getSupabaseConfig>;
  try {
    config = getSupabaseConfig();
  } catch (error: any) {
    return res.status(503).json({ error: error.message || 'Configuration Supabase indisponible.' });
  }

  const headers: Record<string, string> = {
    apikey: config.serviceKey,
    Authorization: `Bearer ${config.serviceKey}`,
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };

  try {
    if (req.method === 'GET') {
      const readTable = async (table: string) => {
        const url = new URL(`/rest/v1/${table}`, config.baseUrl);
        url.search = new URLSearchParams({ select: '*', order: table === 'site_settings' ? 'key.asc' : 'created_at.desc' }).toString();
        const response = await fetch(url, { headers, signal: AbortSignal.timeout(12000) });
        if (!response.ok) throw new Error(`Lecture Supabase impossible pour ${table} (${response.status}).`);
        return response.json();
      };
      const [products, categories, leadMagnets, testimonials, blogPosts, settingsRows, vipPacks] = await Promise.all([
        readTable('products'), readTable('categories'), readTable('lead_magnets'),
        readTable('testimonials'), readTable('blog_posts'), readTable('site_settings'), readTable('vip_packs'),
      ]);
      return res.status(200).json({
        source: 'supabase', products, categories, leadMagnets, testimonials, blogPosts,
        settings: Object.fromEntries(settingsRows.map((row: any) => [row.key, row.value])),
        vipPack: vipPacks.find((pack: any) => pack.id === 'default') || vipPacks[0] || null,
      });
    }

    const table = String(req.body?.table || '');
    if (!TABLES.has(table)) return res.status(400).json({ error: 'Table non autorisée.' });
    const url = new URL(`/rest/v1/${table}`, config.baseUrl);
    const payload = req.body?.record && typeof req.body.record === 'object' ? { ...req.body.record } : {};

    if (req.method === 'POST') {
      if (!payload.id) return res.status(400).json({ error: 'Identifiant obligatoire.' });
      url.searchParams.set('on_conflict', 'id');
      const response = await fetch(url, {
        method: 'POST',
        headers: { ...headers, Prefer: 'resolution=merge-duplicates,return=representation' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(12000),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        console.error('[supabase-admin-catalog] Upsert failed:', table, response.status, body);
        return res.status(502).json({ error: 'Enregistrement Supabase impossible.' });
      }
      return res.status(200).json(Array.isArray(body) ? body[0] : body);
    }

    const id = String(req.body?.id || payload.id || '');
    if (!id) return res.status(400).json({ error: 'Identifiant obligatoire.' });
    url.searchParams.set('id', `eq.${id}`);

    if (req.method === 'PUT') {
      delete payload.id;
      const response = await fetch(url, {
        method: 'PATCH',
        headers: { ...headers, Prefer: 'return=representation' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(12000),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        console.error('[supabase-admin-catalog] Update failed:', table, response.status, body);
        return res.status(502).json({ error: 'Mise à jour Supabase impossible.' });
      }
      return res.status(200).json(Array.isArray(body) ? body[0] : body);
    }

    if (req.method === 'DELETE') {
      const response = await fetch(url, {
        method: 'DELETE',
        headers: { ...headers, Prefer: 'return=representation' },
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) return res.status(502).json({ error: 'Suppression Supabase impossible.' });
      return res.status(200).json({ success: true, id });
    }

    res.setHeader('Allow', 'GET, POST, PUT, DELETE');
    return res.status(405).json({ error: 'Méthode non autorisée.' });
  } catch (error: any) {
    console.error('[supabase-admin-catalog] Request failed:', error?.message || 'Unknown error');
    return res.status(502).json({ error: 'Opération Supabase impossible.' });
  }
}
