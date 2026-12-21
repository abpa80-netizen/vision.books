import { createSign } from 'node:crypto';

const PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'gen-lang-client-0082810984';
const DATABASE_ID = 'ai-studio-visionbooks-9cb3cfb7-c9bc-4a0d-8b7d-f55452ff70c4';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const FIRESTORE_SCOPE = 'https://www.googleapis.com/auth/datastore';

let cachedToken: { value: string; expiresAt: number } | null = null;

function base64Url(value: string | Buffer): string {
  return Buffer.from(value).toString('base64url');
}

async function getAccessToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) return cachedToken.value;

  const rawCredentials = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!rawCredentials) throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is not configured.');

  const credentials = JSON.parse(rawCredentials);
  if (typeof credentials.client_email !== 'string' || typeof credentials.private_key !== 'string') {
    throw new Error('Firebase service account credentials are incomplete.');
  }

  const now = Math.floor(Date.now() / 1000);
  const unsignedToken = [
    base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' })),
    base64Url(JSON.stringify({
      iss: credentials.client_email,
      sub: credentials.client_email,
      aud: TOKEN_URL,
      iat: now,
      exp: now + 3600,
      scope: FIRESTORE_SCOPE,
    })),
  ].join('.');

  const signer = createSign('RSA-SHA256');
  signer.update(unsignedToken);
  signer.end();
  const assertion = unsignedToken + '.' + signer.sign(credentials.private_key).toString('base64url');

  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString(),
  });

  if (!response.ok) {
    const detail = await response.text();
    console.error('[lead-magnets/:id] Google OAuth failed:', response.status, detail.slice(0, 500));
    throw new Error('Firebase authentication failed.');
  }

  const tokenData = await response.json() as { access_token?: string; expires_in?: number };
  if (!tokenData.access_token) throw new Error('Google OAuth did not return an access token.');

  cachedToken = {
    value: tokenData.access_token,
    expiresAt: Date.now() + Math.max(60, Number(tokenData.expires_in) || 3600) * 1000,
  };
  return cachedToken.value;
}

function documentsUrl(): string {
  return 'https://firestore.googleapis.com/v1/projects/' +
    encodeURIComponent(PROJECT_ID) + '/databases/' +
    encodeURIComponent(DATABASE_ID) + '/documents';
}

function decodeValue(value: any): any {
  if (!value || typeof value !== 'object') return null;
  if ('stringValue' in value) return value.stringValue;
  if ('booleanValue' in value) return value.booleanValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return value.doubleValue;
  if ('nullValue' in value) return null;
  if ('timestampValue' in value) return value.timestampValue;
  if ('referenceValue' in value) return value.referenceValue;
  if ('arrayValue' in value) return (value.arrayValue.values || []).map(decodeValue);
  if ('mapValue' in value) {
    return Object.fromEntries(Object.entries(value.mapValue.fields || {}).map(([key, item]) => [key, decodeValue(item)]));
  }
  return null;
}

function decodeDocument(document: any): any {
  const fields = Object.fromEntries(
    Object.entries(document.fields || {}).map(([key, value]) => [key, decodeValue(value)])
  );
  const id = String(document.name || '').split('/').pop() || '';
  return { id, ...fields };
}

async function findBySlug(slug: string, accessToken: string): Promise<any | null> {
  const response = await fetch(documentsUrl() + ':runQuery', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + accessToken,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: 'lead_magnets' }],
        where: {
          fieldFilter: {
            field: { fieldPath: 'slug' },
            op: 'EQUAL',
            value: { stringValue: slug },
          },
        },
        limit: 1,
      },
    }),
  });

  if (!response.ok) {
    const detail = await response.text();
    console.error('[lead-magnets/:id] Firestore slug lookup failed:', response.status, detail.slice(0, 500));
    throw new Error('Lead Magnet lookup failed.');
  }

  const rows = await response.json() as any[];
  const document = rows.find((row) => row.document)?.document;
  return document ? decodeDocument(document) : null;
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Méthode non autorisée.' });
  }

  const rawId = Array.isArray(req.query?.id) ? req.query.id[0] : req.query?.id;
  const idOrSlug = typeof rawId === 'string' ? rawId.trim() : '';
  if (!idOrSlug || idOrSlug.length > 180 || idOrSlug.includes('/')) {
    return res.status(400).json({ error: 'Identifiant de ressource invalide.' });
  }

  try {
    const accessToken = await getAccessToken();
    let document: any | null = null;

    const byId = await fetch(documentsUrl() + '/lead_magnets/' + encodeURIComponent(idOrSlug), {
      headers: { Authorization: 'Bearer ' + accessToken },
    });

    if (byId.ok) {
      document = decodeDocument(await byId.json());
    } else if (byId.status === 404) {
      document = await findBySlug(idOrSlug, accessToken);
    } else {
      const detail = await byId.text();
      console.error('[lead-magnets/:id] Firestore document lookup failed:', byId.status, detail.slice(0, 500));
      throw new Error('Lead Magnet lookup failed.');
    }

    if (!document || (document.active !== true && document.is_active !== true)) {
      return res.status(404).json({ error: 'Cette ressource n’est plus disponible.' });
    }

    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=300');
    return res.status(200).json(document);
  } catch (error) {
    console.error('[api/lead-magnets/:id] Request failed:', error);
    return res.status(500).json({ error: 'Impossible de récupérer cette ressource pour le moment.' });
  }
}
