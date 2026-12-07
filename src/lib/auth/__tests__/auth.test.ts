import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '@/lib/auth/password';
import {
  authenticateSession,
  signSessionToken,
  verifySessionToken,
} from '@/lib/auth/session';
import { createDatabase, ensureInitialAdmin } from '@/lib/db';

const TEST_SECRET = 'unit-test-secret-for-christmas-post-2026';

describe('password hashing & session auth', () => {
  it('hashes and verifies passwords in constant time', () => {
    const hashed = hashPassword('snow-4829');
    expect(hashed.startsWith('scrypt$')).toBe(true);
    expect(verifyPassword('snow-4829', hashed)).toBe(true);
    expect(verifyPassword('snow-4828', hashed)).toBe(false);
    expect(verifyPassword('snow-4829', 'invalid-format')).toBe(false);
    expect(verifyPassword('any', 'scrypt$salt$a')).toBe(false);
    expect(verifyPassword('any', 'scrypt$salt$00')).toBe(false);
  });

  it('rejects tampered or expired session tokens', () => {
    const now = 1_765_000_000;
    const token = signSessionToken(
      { sub: 'user-1', ver: 1, role: 'participant' },
      TEST_SECRET,
      now,
    );

    expect(verifySessionToken(token, TEST_SECRET, now + 60)).toMatchObject({
      sub: 'user-1',
      ver: 1,
      role: 'participant',
    });

    const tampered = `${token.slice(0, -2)}aa`;
    expect(verifySessionToken(tampered, TEST_SECRET, now + 60)).toBeNull();

    // Expired after 30 days
    expect(
      verifySessionToken(token, TEST_SECRET, now + 30 * 24 * 60 * 60 + 1),
    ).toBeNull();
  });

  it('revokes old session tokens when token_version increments and omits sensitive fields', () => {
    const db = createDatabase(':memory:');
    try {
      ensureInitialAdmin(db, {
        username: 'boss',
        password: 'init-password',
        realName: '真名张三',
        codename: '圣诞邮局长',
      });

      const admin = db
        .prepare(`SELECT id, token_version, role FROM participants WHERE username = 'boss'`)
        .get() as { id: string; token_version: number; role: 'admin' };

      const token = signSessionToken(
        { sub: admin.id, ver: admin.token_version, role: admin.role },
        TEST_SECRET,
      );

      const authUser = authenticateSession(db, token, TEST_SECRET);
      expect(authUser).toEqual({
        id: admin.id,
        username: 'boss',
        codename: '圣诞邮局长',
        role: 'admin',
        hasOpenedLetter: false,
      });
      expect(authUser).not.toHaveProperty('password_hash');
      expect(authUser).not.toHaveProperty('real_name');
      expect(authUser).not.toHaveProperty('realName');

      db.prepare(`UPDATE participants SET token_version = token_version + 1 WHERE id = ?`).run(
        admin.id,
      );
      expect(authenticateSession(db, token, TEST_SECRET)).toBeNull();
    } finally {
      db.close();
    }
  });
});
