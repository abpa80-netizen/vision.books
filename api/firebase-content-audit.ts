import firebaseConfig from '../firebase-applet-config.json' with { type: 'json' };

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
  const account = Array.isArray(identity.users) ? identity.users[0] : null;
  if (!account?.localId || !account?.email) return false;
  if (String(account.email).toLowerCase() === MASTER_ADMIN_EMAIL) return true;

  const adminDocUrl = new URL(`https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/${FIRESTORE_DATABASE_ID}/documents/admins/${encodeURIComponent(account.localId)}`);
  const adminDoc = await fetch(adminDocUrl, {
    headers: { Authorization: `Bearer ${match[1]}` },
    signal: AbortSignal.timeout(10000),
  });
  return adminDoc.ok;
}

async function countCollection(collectionName: string, idToken: string) {
  let pageToken = '';
  let count = 0;
  const ids: string[] = [];
  do {
    const url = new URL(`https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/${FIRESTORE_DATABASE_ID}/documents/${collectionName}`);
    url.searchParams.set('pageSize', '1000');
    if (pageToken) url.searchParams.set('pageToken', pageToken);
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${idToken}` },
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new Error(`Lecture Firebase impossible pour ${collectionName} (${response.status}) ${detail.slice(0, 160)}`);
    }
    const data = await response.json();
    const documents = Array.isArray(data.documents) ? data.documents : [];
    count += documents.length;
    for (const document of documents) {
      const id = String(document.name || '').split('/').pop();
      if (id) ids.push(id);
    }
    pageToken = data.nextPageToken || '';
  } while (pageToken && count < 10000);

  return { count, ids, truncated: Boolean(pageToken) };
}

export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('Vary', 'Authorization');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Méthode non autorisée.' });
  }

  const authorization = typeof req.headers.authorization === 'string' ? req.headers.authorization : '';
  const match = authorization.match(/^Bearer\\s+(.+)$/i);
  if (!match || !(await verifyFirebaseAdmin(req))) {
    return res.status(403).json({ error: 'Accès administrateur requis.' });
  }

  try {
    const [testimonials, blogPosts] = await Promise.all([
      countCollection('testimonials', match[1]),
      countCollection('blog_posts', match[1]),
    ]);
    return res.status(200).json({
      source: 'firebase',
      checkedAt: new Date().toISOString(),
      testimonials,
      blogPosts,
    });
  } catch (error: any) {
    console.error('[firebase-content-audit] Failed:', error?.message || 'Unknown error');
    return res.status(502).json({ error: error?.message || 'Diagnostic Firebase impossible.' });
  }
}
