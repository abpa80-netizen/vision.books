import { createSign } from 'node:crypto';
import firebaseConfig from '../firebase-applet-config.json' with { type: 'json' };

const FIREBASE_PROJECT_ID = 'gen-lang-client-0082810984';
const FIRESTORE_DATABASE_ID = 'ai-studio-visionbooks-9cb3cfb7-c9bc-4a0d-8b7d-f55452ff70c4';
const MASTER_ADMIN_EMAIL = 'barkissac80@gmail.com';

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

  const adminDocUrl = new URL(`https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/${FIRESTORE_DATABASE_ID}/documents/admins/${encodeURIComponent(account.localId)}`);
  const adminDoc = await fetch(adminDocUrl, {
    headers: { Authorization: `Bearer ${match[1]}` },
    signal: AbortSignal.timeout(10000),
  });
  return adminDoc.ok;
}

async function getFirestoreAccessToken(): Promise<string> {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) throw new Error('Compte de service Firebase absent de la configuration serveur.');

  let serviceAccount: any;
  try {
    serviceAccount = JSON.parse(raw);
  } catch {
    throw new Error('Configuration du compte de service Firebase invalide.');
  }

  if (
    serviceAccount.project_id !== FIREBASE_PROJECT_ID ||
    typeof serviceAccount.client_email !== 'string' ||
    typeof serviceAccount.private_key !== 'string'
  ) {
    throw new Error('Le compte de service Firebase ne correspond pas au projet attendu.');
  }

  const now = Math.floor(Date.now() / 1000);
  const encode = (value: string) => Buffer.from(value).toString('base64url');
  const header = encode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = encode(JSON.stringify({
    iss: serviceAccount.client_email,
    scope: 'https://www.googleapis.com/auth/datastore',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  }));
  const unsignedAssertion = `${header}.${claims}`;
  const signer = createSign('RSA-SHA256');
  signer.update(unsignedAssertion);
  signer.end();
  const assertion = `${unsignedAssertion}.${signer.sign(serviceAccount.private_key).toString('base64url')}`;

  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
    signal: AbortSignal.timeout(15000),
  });

  if (!tokenResponse.ok) {
    throw new Error('Authentification du compte de service Firebase refusée. Vérifier ses autorisations Google Cloud IAM.');
  }
  const tokenData = await tokenResponse.json();
  if (typeof tokenData.access_token !== 'string' || !tokenData.access_token) {
    throw new Error('Jeton Google Cloud absent dans la réponse Firebase.');
  }
  return tokenData.access_token;
}

async function countCollection(collectionName: string, accessToken: string) {
  let pageToken = '';
  let count = 0;
  const ids: string[] = [];
  do {
    const url = new URL(`https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/${FIRESTORE_DATABASE_ID}/documents/${collectionName}`);
    url.searchParams.set('pageSize', '1000');
    if (pageToken) url.searchParams.set('pageToken', pageToken);
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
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
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match || !(await verifyFirebaseAdmin(req))) {
    return res.status(403).json({ error: 'Accès administrateur requis.' });
  }

  try {
    // The Firebase ID token authenticates the admin above. A server-side
    // service-account token is used only for this read-only migration audit,
    // so Firestore authorizes it through Google Cloud IAM rather than client rules.
    const firestoreAccessToken = await getFirestoreAccessToken();
    const [testimonials, blogPosts] = await Promise.all([
      countCollection('testimonials', firestoreAccessToken),
      countCollection('blog_posts', firestoreAccessToken),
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
