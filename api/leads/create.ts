import { createHash, createSign } from 'node:crypto';

const PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'gen-lang-client-0082810984';
const DATABASE_ID = 'ai-studio-visionbooks-9cb3cfb7-c9bc-4a0d-8b7d-f55452ff70c4';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const FIRESTORE_SCOPE = 'https://www.googleapis.com/auth/datastore';

let cachedToken: { value: string; expiresAt: number } | null = null;

function base64Url(value: string | Buffer): string {
  return Buffer.from(value).toString('base64url');
}

async function getAccessToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) {
    return cachedToken.value;
  }

  const rawCredentials = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!rawCredentials) throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is not configured.');

  const credentials = JSON.parse(rawCredentials);
  if (typeof credentials.client_email !== 'string' ||
      typeof credentials.private_key !== 'string') {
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
    console.error('[leads/create] Google OAuth token request failed:', response.status, detail.slice(0, 500));
    throw new Error('Impossible d’authentifier le service Firebase.');
  }

  const tokenData = await response.json() as { access_token?: string; expires_in?: number };
  if (!tokenData.access_token) throw new Error('Google OAuth did not return an access token.');

  cachedToken = {
    value: tokenData.access_token,
    expiresAt: Date.now() + Math.max(60, Number(tokenData.expires_in) || 3600) * 1000,
  };
  return cachedToken.value;
}

function firestoreValue(value: string | null) {
  return value === null ? { nullValue: null } : { stringValue: value };
}

function documentUrl(documentPath: string): string {
  return 'https://firestore.googleapis.com/v1/projects/' +
    encodeURIComponent(PROJECT_ID) + '/databases/' +
    encodeURIComponent(DATABASE_ID) + '/documents/' + documentPath;
}

function cleanText(value: unknown, maxLength: number, fallback = ''): string {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : fallback;
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Méthode non autorisée.' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const firstName = cleanText(body.first_name, 80);
    const whatsapp = cleanText(body.whatsapp, 32);
    const digits = whatsapp.replace(/[^0-9]/g, '');
    const leadMagnetId = body.lead_magnet_id == null || body.lead_magnet_id === ''
      ? null
      : cleanText(body.lead_magnet_id, 128);

    if (!firstName || digits.length < 8 || digits.length > 16 ||
        (leadMagnetId !== null && !/^[a-zA-Z0-9_-]{1,128}$/.test(leadMagnetId))) {
      return res.status(400).json({ error: 'Veuillez vérifier votre prénom et votre numéro WhatsApp.' });
    }

    const accessToken = await getAccessToken();
    let leadMagnetTitle = cleanText(body.lead_magnet_title, 180, 'Guide offert');

    if (leadMagnetId) {
      const magnetResponse = await fetch(documentUrl('lead_magnets/' + encodeURIComponent(leadMagnetId)), {
        headers: { Authorization: 'Bearer ' + accessToken },
      });
      if (magnetResponse.status === 404) {
        return res.status(400).json({ error: 'Cette ressource n’est plus disponible.' });
      }
      if (!magnetResponse.ok) {
        const detail = await magnetResponse.text();
        console.error('[leads/create] Lead Magnet lookup failed:', magnetResponse.status, detail.slice(0, 500));
        throw new Error('Impossible de vérifier la ressource demandée.');
      }
      const magnetDocument = await magnetResponse.json() as any;
      const magnetFields = magnetDocument.fields || {};
      const isActive = magnetFields.active?.booleanValue === true ||
        magnetFields.is_active?.booleanValue === true;
      if (!isActive) {
        return res.status(400).json({ error: 'Cette ressource n’est plus disponible.' });
      }
      leadMagnetTitle = cleanText(magnetFields.title?.stringValue, 180, leadMagnetTitle);
    }

    // Keep the existing document ID format so existing registrations remain deduplicated.
    // The ID is now computed only on the server; public responses never reveal duplicate status.
    const id = 'lead-' + createHash('sha256')
      .update(digits + '|' + (leadMagnetId || 'no-lead-magnet'))
      .digest('hex');

    const now = new Date();
    const formattedDate = [
      now.getUTCFullYear(),
      String(now.getUTCMonth() + 1).padStart(2, '0'),
      String(now.getUTCDate()).padStart(2, '0'),
    ].join('-') + ' ' + [
      String(now.getUTCHours()).padStart(2, '0'),
      String(now.getUTCMinutes()).padStart(2, '0'),
    ].join(':');

    const lead = {
      id,
      first_name: firstName,
      whatsapp,
      lead_magnet_id: leadMagnetId,
      lead_magnet_title: leadMagnetTitle,
      source: cleanText(body.source, 200, 'Page de capture'),
      created_at: formattedDate,
      date: formattedDate.split(' ')[0],
      time: formattedDate.split(' ')[1],
      status: 'nouveau',
      name: firstName,
      phone: whatsapp,
      createdAt: formattedDate,
      followup_j1: '',
      followup_j2: '',
      followup_j3: '',
      followup_generated_at: '',
      followup_updated_at: '',
      followup_status_j1: 'a_envoyer',
      followup_status_j2: 'a_envoyer',
      followup_status_j3: 'a_envoyer',
    };

    const fields: Record<string, any> = {};
    for (const [key, value] of Object.entries(lead)) {
      fields[key] = firestoreValue(value === null ? null : String(value));
    }

    // createDocument is atomic and refuses to overwrite an existing document.
    // A duplicate and a new registration intentionally receive the same response.
    const createResponse = await fetch(documentUrl('leads') + '?documentId=' + encodeURIComponent(id), {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + accessToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ fields }),
    });

    if (createResponse.status === 409) {
      return res.status(200).json({ success: true, lead });
    }
    if (!createResponse.ok) {
      const detail = await createResponse.text();
      console.error('[leads/create] Firestore create failed:', createResponse.status, detail.slice(0, 700));
      throw new Error('Firestore refused the lead registration.');
    }

    return res.status(200).json({ success: true, lead });
  } catch (error: any) {
    console.error('[api/leads/create] Registration failed:', error);
    return res.status(500).json({ error: 'Impossible de valider votre demande pour le moment. Réessayez plus tard.' });
  }
}
