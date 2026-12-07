import { createHmac, timingSafeEqual } from 'node:crypto';
import type Database from 'better-sqlite3';

export const SESSION_COOKIE_NAME = 'xmas_session';
export const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60;

const DEV_FALLBACK_SECRET = 'dev-only-christmas-secret-post-session-key';

export type ParticipantRole = 'participant' | 'admin';

export interface SessionTokenPayload {
  sub: string;
  ver: number;
  role: ParticipantRole;
  exp: number;
}

export interface AuthUser {
  id: string;
  username: string;
  codename: string;
  role: ParticipantRole;
  hasOpenedLetter: boolean;
}

/**
 * Resolve the HMAC signing secret; production requires an explicit >=16-char SESSION_SECRET.
 */
export function getSessionSecret(overrideSecret?: string): string {
  const secret = (overrideSecret ?? process.env.SESSION_SECRET ?? '').trim();
  if (secret.length >= 16) {
    return secret;
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('SESSION_SECRET must be configured with at least 16 characters in production.');
  }

  return DEV_FALLBACK_SECRET;
}

function signDigest(encodedPayload: string, secret: string): Buffer {
  return createHmac('sha256', secret).update(encodedPayload).digest();
}

/**
 * Sign a 30-day session token carrying participant id, token version, and role.
 */
export function signSessionToken(
  payload: { sub: string; ver: number; role: ParticipantRole },
  secret?: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): string {
  const signingSecret = getSessionSecret(secret);
  const fullPayload: SessionTokenPayload = {
    sub: payload.sub,
    ver: payload.ver,
    role: payload.role,
    exp: nowSeconds + SESSION_TTL_SECONDS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url');
  const sig = signDigest(encodedPayload, signingSecret).toString('base64url');
  return `${encodedPayload}.${sig}`;
}

/**
 * Verify a signed session token's HMAC signature and expiration timestamp.
 */
export function verifySessionToken(
  token: string,
  secret?: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): SessionTokenPayload | null {
  if (!token) {
    return null;
  }

  const parts = token.split('.');
  if (parts.length !== 2) {
    return null;
  }

  const [encodedPayload, encodedSig] = parts;
  if (!encodedPayload || !encodedSig) {
    return null;
  }

  let signingSecret: string;
  try {
    signingSecret = getSessionSecret(secret);
  } catch {
    return null;
  }

  const expectedSig = signDigest(encodedPayload, signingSecret);
  let actualSig: Buffer;
  try {
    actualSig = Buffer.from(encodedSig, 'base64url');
  } catch {
    return null;
  }

  if (actualSig.length !== expectedSig.length || !timingSafeEqual(actualSig, expectedSig)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as Partial<SessionTokenPayload>;
    if (
      typeof parsed.sub !== 'string' ||
      typeof parsed.ver !== 'number' ||
      (parsed.role !== 'participant' && parsed.role !== 'admin') ||
      typeof parsed.exp !== 'number'
    ) {
      return null;
    }

    if (parsed.exp <= nowSeconds) {
      return null;
    }

    return {
      sub: parsed.sub,
      ver: parsed.ver,
      role: parsed.role,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

/**
 * Authenticate a session token against the database, checking token_version to revoke old sessions.
 * Never returns password_hash or real_name.
 */
export function authenticateSession(
  db: Database.Database,
  token: string | undefined,
  secret?: string,
): AuthUser | null {
  if (!token) {
    return null;
  }

  const payload = verifySessionToken(token, secret);
  if (!payload) {
    return null;
  }

  const row = db
    .prepare(
      `SELECT id, username, codename, role, token_version, has_opened_letter
       FROM participants
       WHERE id = ?
       LIMIT 1`,
    )
    .get(payload.sub) as
    | {
        id: string;
        username: string;
        codename: string;
        role: ParticipantRole;
        token_version: number;
        has_opened_letter: number;
      }
    | undefined;

  if (!row || row.token_version !== payload.ver || row.role !== payload.role) {
    return null;
  }

  return {
    id: row.id,
    username: row.username,
    codename: row.codename,
    role: row.role,
    hasOpenedLetter: row.has_opened_letter === 1,
  };
}

/**
 * Build HttpOnly cookie options for xmas_session.
 */
export function buildSessionCookieOptions(maxAge = SESSION_TTL_SECONDS) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    maxAge,
    secure: process.env.NODE_ENV === 'production' && process.env.COOKIE_SECURE !== 'false',
  };
}
