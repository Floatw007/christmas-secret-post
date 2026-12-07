import { cookies } from 'next/headers';
import type Database from 'better-sqlite3';
import { authenticateSession, SESSION_COOKIE_NAME, type AuthUser } from '@/lib/auth/session';

export type GuardResult =
  | { ok: true; user: AuthUser }
  | { ok: false; status: 401 | 403; error: string };

/**
 * Require a valid authenticated user session from a raw cookie token.
 */
export function requireUserFromRequest(
  db: Database.Database,
  cookieToken: string | undefined,
  secret?: string,
): GuardResult {
  const user = authenticateSession(db, cookieToken, secret);
  if (!user) {
    return {
      ok: false,
      status: 401,
      error: '未登录或登录已失效，请重新登录。',
    };
  }
  return { ok: true, user };
}

/**
 * Require an authenticated postmaster admin session.
 */
export function requireAdminFromRequest(
  db: Database.Database,
  cookieToken: string | undefined,
  secret?: string,
): GuardResult {
  const auth = requireUserFromRequest(db, cookieToken, secret);
  if (!auth.ok) {
    return auth;
  }
  if (auth.user.role !== 'admin') {
    return {
      ok: false,
      status: 403,
      error: '仅圣诞邮局长可执行此操作。',
    };
  }
  return auth;
}

/**
 * Read the xmas_session cookie value inside Next.js App Router route handlers.
 */
export async function readSessionCookieToken(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get(SESSION_COOKIE_NAME)?.value;
}
