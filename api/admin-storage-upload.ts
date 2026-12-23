import firebaseConfig from '../firebase-applet-config.json' with { type: 'json' };

const FIREBASE_PROJECT_ID = 'gen-lang-client-0082810984';
const FIRESTORE_DATABASE_ID = 'ai-studio-visionbooks-9cb3cfb7-c9bc-4a0d-8b7d-f55452ff70c4';
const MASTER_ADMIN_EMAIL = 'barkissac80@gmail.com';
const BUCKET = 'public-assets';

async function verifyFirebaseAdmin(req: any): Promise<{ uid: string } | null> {
  const authorization = typeof req.headers.authorization === 'string' ? req.headers.authorization : '';
  const match = authorization.match(/^Bearer\\s+(.+)$/i);
  if (!match || !firebaseConfig.apiKey) return null;

  const lookup = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken: match[1] }),
    signal: AbortSignal.timeout(10000),
  });
  if (!lookup.ok) return null;
  const identity = await lookup.json();
  const account = Array.isArray(identity.users) ? identity.users[0] : null;
  if (!account?.localId || !account?.email) return null;
  if (String(account.email).toLowerCase() === MASTER_ADMIN_EMAIL) return { uid: account.localId };

  const adminDocUrl = new URL(
    `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/${FIRESTORE_DATABASE_ID}/documents/admins/${encodeURIComponent(account.localId)}`
  );
  const adminDoc = await fetch(adminDocUrl, {
    headers: { Authorization: `Bearer ${match[1]}` },
    signal: AbortSignal.timeout(10000),
  });
  return adminDoc.ok ? { uid: account.localId } : null;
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

const ALLOWED: Record<string, Set<string>> = {
  images: new Set(['image/jpeg', 'image/png', 'image/webp']),
  documents: new Set([
    'application/pdf', 'audio/mpeg', 'audio/mp3', 'application/epub+zip',
    'application/zip',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ]),
};

export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Méthode non autorisée.' });
  }

  try {
    const admin = await verifyFirebaseAdmin(req);
    if (!admin) return res.status(403).json({ error: 'Accès administrateur requis.' });

    const folder = String(req.body?.folder || '');
    const contentType = String(req.body?.contentType || '');
    const originalName = String(req.body?.filename || '');
    if (!ALLOWED[folder] || !ALLOWED[folder].has(contentType) || !originalName) {
      return res.status(400).json({ error: 'Type de fichier ou dossier non autorisé.' });
    }

    const safeName = originalName.normalize('NFKD').replace(/[^a-zA-Z0-9._-]/g, '-').slice(-100) || 'upload';
    const objectPath = `${folder}/${admin.uid}/${Date.now()}-${safeName}`;
    const config = getSupabaseConfig();
    const signUrl = new URL(
      `/storage/v1/object/upload/sign/${BUCKET}/${objectPath.split('/').map(encodeURIComponent).join('/')}`,
      config.baseUrl
    );
    const signed = await fetch(signUrl, {
      method: 'POST',
      headers: {
        apikey: config.serviceKey,
        Authorization: `Bearer ${config.serviceKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ upsert: false }),
      signal: AbortSignal.timeout(12000),
    });
    const signedBody = await signed.json().catch(() => ({}));
    if (!signed.ok) {
      console.error('[supabase-storage-sign] Failed:', signed.status, signedBody);
      return res.status(502).json({ error: 'Impossible de préparer le téléversement Supabase.' });
    }

    const signedPath = signedBody.signedURL || signedBody.url;
    if (!signedPath || typeof signedPath !== 'string') {
      return res.status(502).json({ error: 'Réponse de signature Supabase invalide.' });
    }
    const uploadUrl = new URL(signedPath, config.baseUrl).toString();
    const publicUrl = new URL(
      `/storage/v1/object/public/${BUCKET}/${objectPath.split('/').map(encodeURIComponent).join('/')}`,
      config.baseUrl
    ).toString();

    return res.status(200).json({ uploadUrl, publicUrl, path: objectPath, contentType });
  } catch (error: any) {
    console.error('[supabase-storage-sign] Request failed:', error?.message || 'Unknown error');
    return res.status(503).json({ error: error?.message || 'Service de stockage indisponible.' });
  }
}
