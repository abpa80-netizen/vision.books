import { createPublicKey, createVerify } from 'node:crypto';

const PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'gen-lang-client-0082810984';
const ADMIN_EMAIL = 'barkissac80@gmail.com';
const CERT_URL = 'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

let certCache: { keys: Record<string, string>; expiresAt: number } | null = null;

async function getCertificates(): Promise<Record<string, string>> {
  if (certCache && certCache.expiresAt > Date.now()) return certCache.keys;
  const response = await fetch(CERT_URL);
  if (!response.ok) throw new Error('Impossible de vérifier la signature Firebase.');
  const keys = await response.json() as Record<string, string>;
  const cacheControl = response.headers.get('cache-control') || '';
  const maxAge = Number(cacheControl.match(/max-age=(\\d+)/)?.[1] || 300);
  certCache = { keys, expiresAt: Date.now() + Math.min(maxAge, 3600) * 1000 };
  return keys;
}

function decodePart(part: string): any {
  return JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));
}

export async function requireAdmin(req: any, res: any): Promise<boolean> {
  const authorization = typeof req.headers?.authorization === 'string' ? req.headers.authorization : '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7).trim() : '';
  if (!token) {
    res.status(401).json({ error: 'Connexion administrateur requise.' });
    return false;
  }

  try {
    const parts = token.split('.');
    if (parts.length !== 3) throw new Error('Token invalide');
    const header = decodePart(parts[0]);
    const claims = decodePart(parts[1]);
    if (header.alg !== 'RS256' || typeof header.kid !== 'string') throw new Error('Signature invalide');

    const now = Math.floor(Date.now() / 1000);
    const issuer = 'https://securetoken.google.com/' + PROJECT_ID;
    if (claims.aud !== PROJECT_ID || claims.iss !== issuer || !claims.sub ||
        claims.sub.length > 128 || claims.exp <= now || claims.iat > now + 60 ||
        claims.auth_time > now + 60 || claims.email_verified !== true ||
        String(claims.email || '').toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
      res.status(403).json({ error: 'Accès réservé à l’administrateur autorisé.' });
      return false;
    }

    const certificates = await getCertificates();
    const certificate = certificates[header.kid];
    if (!certificate) throw new Error('Clé de signature inconnue');
    const verifier = createVerify('RSA-SHA256');
    verifier.update(parts[0] + '.' + parts[1]);
    verifier.end();
    if (!verifier.verify(createPublicKey(certificate), Buffer.from(parts[2], 'base64url'))) {
      throw new Error('Signature Firebase invalide');
    }
    return true;
  } catch (error) {
    console.warn('[admin-auth] Firebase token rejected:', error);
    res.status(401).json({ error: 'Session invalide ou expirée. Reconnectez-vous.' });
    return false;
  }
}
