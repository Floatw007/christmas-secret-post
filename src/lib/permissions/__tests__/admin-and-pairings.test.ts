import { describe, expect, it } from 'vitest';
import { createDatabase, ensureInitialAdmin } from '@/lib/db';
import { requireAdminFromRequest } from '@/lib/permissions/guards';
import {
  adminCreateParticipant,
  adminDeleteParticipant,
  adminGetPairings,
  adminResetPassword,
  adminSavePairings,
  DomainError,
  getMeOverview,
  loginWithCredentials,
} from '@/lib/permissions/service';

const TEST_SECRET = 'unit-test-secret-for-christmas-post-2026';

describe('admin permissions, pairings & anonymity boundary', () => {
  it('blocks non-admin access, manages participants, and revokes sessions on password reset', () => {
    const db = createDatabase(':memory:');
    try {
      ensureInitialAdmin(db, {
        username: 'postmaster',
        password: 'admin-password',
        realName: '组织者',
        codename: '圣诞邮局长',
      });

      const adminLogin = loginWithCredentials(db, 'postmaster', 'admin-password', TEST_SECRET);
      expect(requireAdminFromRequest(db, adminLogin.token, TEST_SECRET).ok).toBe(true);

      const aliceCreated = adminCreateParticipant(db, {
        realName: '林小红',
        username: 'alice',
      });
      expect(aliceCreated.participant.codename.length).toBeGreaterThan(0);
      expect(aliceCreated.initialPassword).toMatch(/^[a-z]+-[2-9]{4}$/);
      expect(aliceCreated.wechatInviteText).toContain('alice');
      expect(aliceCreated.wechatInviteText).not.toContain('林小红');

      expect(() =>
        adminCreateParticipant(db, {
          realName: '另一个人',
          username: 'alice',
        }),
      ).toThrowError(DomainError);

      const aliceLogin = loginWithCredentials(
        db,
        'alice',
        aliceCreated.initialPassword,
        TEST_SECRET,
      );
      const nonAdminGuard = requireAdminFromRequest(db, aliceLogin.token, TEST_SECRET);
      expect(nonAdminGuard).toEqual({
        ok: false,
        status: 403,
        error: '仅圣诞邮局长可执行此操作。',
      });

      const reset = adminResetPassword(db, aliceCreated.participant.id);
      expect(reset.newPassword).not.toBe(aliceCreated.initialPassword);
      expect(requireAdminFromRequest(db, aliceLogin.token, TEST_SECRET)).toMatchObject({
        ok: false,
        status: 401,
      });

      expect(() =>
        adminDeleteParticipant(db, adminLogin.user.id, adminLogin.user.id),
      ).toThrowError(DomainError);
    } finally {
      db.close();
    }
  });

  it('validates pairings atomically and prevents anonymity leaks in getMeOverview', () => {
    const db = createDatabase(':memory:');
    try {
      ensureInitialAdmin(db, {
        username: 'postmaster',
        password: 'admin-password',
        realName: '组织者真名',
        codename: '圣诞邮局长',
      });

      const adminRow = db
        .prepare(`SELECT id FROM participants WHERE username = 'postmaster'`)
        .get() as { id: string };
      const bob = adminCreateParticipant(db, { realName: '王小明', username: 'bob' });
      const carol = adminCreateParticipant(db, { realName: '李小美', username: 'carol' });

      // Self pairing rejected
      expect(() =>
        adminSavePairings(db, [{ giverId: bob.participant.id, receiverId: bob.participant.id }]),
      ).toThrowError(DomainError);

      // Duplicate receiver rejected
      expect(() =>
        adminSavePairings(db, [
          { giverId: bob.participant.id, receiverId: carol.participant.id },
          { giverId: adminRow.id, receiverId: carol.participant.id },
        ]),
      ).toThrowError(DomainError);

      // Duplicate giver rejected
      expect(() =>
        adminSavePairings(db, [
          { giverId: bob.participant.id, receiverId: carol.participant.id },
          { giverId: bob.participant.id, receiverId: adminRow.id },
        ]),
      ).toThrowError(DomainError);

      // Unknown id rejected
      expect(() =>
        adminSavePairings(db, [{ giverId: bob.participant.id, receiverId: 'non-existent-id' }]),
      ).toThrowError(DomainError);

      // Valid 3-way loop
      const saved = adminSavePairings(db, [
        { giverId: adminRow.id, receiverId: bob.participant.id },
        { giverId: bob.participant.id, receiverId: carol.participant.id },
        { giverId: carol.participant.id, receiverId: adminRow.id },
      ]);
      expect(saved.diagnostics.isCompleteLoop).toBe(true);
      expect(saved.diagnostics.assignedCount).toBe(3);

      // Failed transaction rolls back and preserves existing pairings
      expect(() =>
        adminSavePairings(db, [
          { giverId: adminRow.id, receiverId: bob.participant.id },
          { giverId: bob.participant.id, receiverId: bob.participant.id },
        ]),
      ).toThrowError(DomainError);

      const afterRollback = adminGetPairings(db);
      expect(afterRollback.diagnostics.isCompleteLoop).toBe(true);
      expect(afterRollback.pairings).toHaveLength(3);

      // Bob's receiver (Carol) submits questionnaire -> pending_review
      db.prepare(
        `INSERT INTO questionnaires (id, participant_id, answers_json) VALUES (?, ?, ?)`,
      ).run('q-carol', carol.participant.id, JSON.stringify({ q1: ['实用日常'] }));
      db.prepare(
        `INSERT INTO ai_profiles (id, participant_id, profile_json, status) VALUES (?, ?, ?, 'pending_review')`,
      ).run('p-carol', carol.participant.id, JSON.stringify({ persona_title: '雪夜读书人' }));

      const me = getMeOverview(db, bob.participant.id);
      expect(me.recipientStatus).toBe('pending_review');
      expect(me.user.codename).toBe(bob.participant.codename);

      const serialized = JSON.stringify(me);
      expect(serialized).not.toContain('王小明');
      expect(serialized).not.toContain('李小美');
      expect(serialized).not.toContain('组织者真名');
      expect(serialized).not.toContain(carol.participant.id);
      expect(serialized).not.toContain(carol.participant.codename);
      expect(serialized).not.toContain(adminRow.id);
    } finally {
      db.close();
    }
  });
});
