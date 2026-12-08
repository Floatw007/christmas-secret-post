import { describe, expect, it } from 'vitest';
import { type AiProfile } from '@/lib/ai/profile';
import { type QuestionnaireAnswers } from '@/lib/ai/questionnaire';
import { createDatabase, ensureInitialAdmin } from '@/lib/db';
import {
  adminGetDistributionTable,
  adminListProfiles,
  adminListSecretNotes,
  adminPublishAllReadyProfiles,
  adminRegenerateProfile,
  adminSetProfileStatus,
  adminUpdateProfile,
} from '@/lib/permissions/admin-review-service';
import {
  adminCreateParticipant,
  adminSavePairings,
  adminUpdateSettings,
  DomainError,
} from '@/lib/permissions/service';
import {
  getMyRecipient,
  getMyWishlist,
  getReceivedNotes,
  markLetterOpened,
  replyToReceivedNote,
  sendSecretNote,
  submitMyWishlist,
} from '@/lib/permissions/wishlist-service';

const ANSWERS: QuestionnaireAnswers = {
  gift_vibe: ['实用日常', '居家氛围'],
  daily_scenes: ['宅家追剧打游戏', '阅读手作画画'],
  interest_tags: ['文具手账'],
  interest_detail: '',
  aesthetic_style: '暖系复古可爱',
  color_prefs: [],
  scent_food_pref: ['喜欢香薰与护手霜'],
  size_avoid_tags: ['别送衣物鞋帽'],
  absolute_taboos: '对花生过敏，请勿送坚果零食',
  recent_wishlist_hint: '想要一盏适合床头看书的小夜灯或木质香氛蜡烛',
  vibe_keywords: '松弛、喜欢木质香、爱看书',
};

function makeProfile(personaTitle: string, bioSummary?: string): AiProfile {
  return {
    persona_title: personaTitle,
    bio_summary:
      bioSummary ??
      '这是一位喜欢在冬夜里点起木质香氛看书的朋友，生活节奏柔和松弛，偏爱暖色调与有陪伴感的精致小物。',
    trait_stickers: ['木质香控', '冬夜阅读党', '暖系复古', '松弛感'],
    gift_ideas: [
      {
        title: '雪松木质香氛护手霜礼盒',
        reason: '融合喜欢的木质调香氛偏好，秋冬日常高频实用。',
        price_hint: '80~140 元',
        tag: '治愈',
      },
      {
        title: '复古黄铜阅读小台灯',
        reason: '契合床头阅读需求，暖系复古造型很有圣诞木屋氛围。',
        price_hint: '100~150 元',
        tag: '氛围',
      },
      {
        title: '融蜡灯专用冬日松针香薰蜡烛',
        reason: '居家追剧阅读时点亮仪式感满满，且完全避开服饰与坚果。',
        price_hint: '90~130 元',
        tag: '实用',
      },
      {
        title: '立体圣诞书签与热红茶包组合',
        reason: '轻巧不占地，阅读时搭配热茶正合适。',
        price_hint: '80~110 元',
        tag: '吃喝',
      },
    ],
    taboo_alert: '对花生等坚果类食品过敏，且不要送衣物鞋帽。',
    wrapping_tip: '搭配深红与松绿和纸胶带，贴一枚金色火漆封口贴。',
  };
}

describe('wishlist submission, admin review, recipient isolation & secret notes', () => {
  it('enforces edit quota, preserves attempts on LLM failure, gates publication on PII scan, and blocks anonymity leaks', async () => {
    const db = createDatabase(':memory:');
    try {
      ensureInitialAdmin(db, {
        username: 'postmaster',
        password: 'admin-password',
        realName: '组织者大王',
        codename: '圣诞邮局长',
      });
      const adminRow = db
        .prepare(`SELECT id FROM participants WHERE username = 'postmaster'`)
        .get() as { id: string };
      const bob = adminCreateParticipant(db, { realName: '王小明', username: 'bob' });
      const carol = adminCreateParticipant(db, { realName: '李小美', username: 'carol' });

      // 3-way loop: admin -> bob -> carol -> admin
      adminSavePairings(db, [
        { giverId: adminRow.id, receiverId: bob.participant.id },
        { giverId: bob.participant.id, receiverId: carol.participant.id },
        { giverId: carol.participant.id, receiverId: adminRow.id },
      ]);

      // Before submission
      expect(getMyRecipient(db, bob.participant.id)).toEqual({ status: 'waiting_questionnaire' });

      // LLM failure must NOT consume edit attempt
      await expect(
        submitMyWishlist(db, carol.participant.id, ANSWERS, {
          generateProfileFn: async () => {
            throw new DomainError(502, 'mock llm failure');
          },
        }),
      ).rejects.toMatchObject({ status: 502 });
      expect(getMyWishlist(db, carol.participant.id).submitted).toBe(false);

      // 1st submission includes realName leak -> piiWarning=true
      const res1 = await submitMyWishlist(db, carol.participant.id, ANSWERS, {
        generateProfileFn: async () =>
          makeProfile('雪夜读诗人', '李小美平时最喜欢在冬夜里点起香薰看小说，偏爱温暖复古小物。'),
      });
      expect(res1.editCount).toBe(1);
      expect(res1.remainingEdits).toBe(2);

      // Still pending_review -> Bob cannot view, open, or send note
      expect(getMyRecipient(db, bob.participant.id)).toEqual({ status: 'pending_review' });
      expect(() => markLetterOpened(db, bob.participant.id)).toThrowError(DomainError);
      expect(() => sendSecretNote(db, bob.participant.id, '你喜欢什么颜色？')).toThrowError(
        DomainError,
      );

      // Publish all skips pii_warning by default
      const batchResult = adminPublishAllReadyProfiles(db);
      expect(batchResult.publishedCount).toBe(0);
      expect(batchResult.skippedPiiWarningCount).toBe(1);
      expect(batchResult.skippedParticipantCodenames).toEqual([carol.participant.codename]);

      // Admin edits profile to remove realName -> piiWarning clears -> single publish succeeds
      const sanitized = adminUpdateProfile(
        db,
        carol.participant.id,
        makeProfile('雪夜读诗人', '这位朋友最喜欢在冬夜里点起香薰看小说，偏爱温暖复古小物。'),
      );
      expect(sanitized.piiWarning).toBe(false);
      expect(sanitized.piiMatches).toEqual([]);

      adminSetProfileStatus(db, carol.participant.id, 'published');

      // Bob views recipient -> strictly anonymous
      const bobRecipientBeforeOpen = getMyRecipient(db, bob.participant.id);
      expect(bobRecipientBeforeOpen.status).toBe('ready');
      if (bobRecipientBeforeOpen.status === 'ready') {
        expect(bobRecipientBeforeOpen.recipientCodename).toBe(carol.participant.codename);
        expect(bobRecipientBeforeOpen.hasOpenedLetter).toBe(false);
        expect(bobRecipientBeforeOpen.remainingNoteStamps).toBe(2);
      }

      markLetterOpened(db, bob.participant.id);
      const bobRecipientAfterOpen = getMyRecipient(db, bob.participant.id);
      if (bobRecipientAfterOpen.status === 'ready') {
        expect(bobRecipientAfterOpen.hasOpenedLetter).toBe(true);
      }

      const recipientSerialized = JSON.stringify(bobRecipientAfterOpen);
      expect(recipientSerialized).not.toContain('李小美');
      expect(recipientSerialized).not.toContain('carol');
      expect(recipientSerialized).not.toContain(carol.participant.id);
      expect(recipientSerialized).not.toContain('组织者大王');
      expect(recipientSerialized).not.toContain('王小明');
      expect(recipientSerialized).not.toContain('床头看书'); // raw Q7 not returned directly

      // Secret notes: Bob asks Carol (up to 2), Carol replies without seeing Bob's identity
      expect(() => sendSecretNote(db, bob.participant.id, '请问李小美喜欢啥？')).toThrowError(
        DomainError,
      );
      const note1 = sendSecretNote(db, bob.participant.id, '偏爱甜香还是木质调香薰呀？');
      const note2 = sendSecretNote(db, bob.participant.id, '家里已经有融蜡灯了吗？');
      expect(() => sendSecretNote(db, bob.participant.id, '第3条应该失败')).toThrowError(
        DomainError,
      );

      const carolInbox = getReceivedNotes(db, carol.participant.id);
      expect(carolInbox.notes).toHaveLength(2);
      const inboxSerialized = JSON.stringify(carolInbox);
      expect(inboxSerialized).not.toContain('王小明');
      expect(inboxSerialized).not.toContain('bob');
      expect(inboxSerialized).not.toContain(bob.participant.id);
      expect(inboxSerialized).not.toContain(bob.participant.codename);

      // Cross-user unauthorized reply MUST return 403
      expect(() =>
        replyToReceivedNote(db, adminRow.id, note1.id, '越权回复'),
      ).toThrowError(expect.objectContaining({ status: 403 }));

      // Carol replies to note1; duplicate reply returns 409
      const replied1 = replyToReceivedNote(db, carol.participant.id, note1.id, '更偏爱木质调！');
      expect(replied1.answerText).toBe('更偏爱木质调！');
      expect(() =>
        replyToReceivedNote(db, carol.participant.id, note1.id, '再改一次'),
      ).toThrowError(expect.objectContaining({ status: 409 }));

      // Admin inspection & distribution table
      expect(adminListProfiles(db)).toHaveLength(3);
      expect(adminGetDistributionTable(db)).toHaveLength(3);
      expect(adminListSecretNotes(db)).toHaveLength(2);

      // Admin regenerate resets status to pending_review without touching edit_count
      const regen = await adminRegenerateProfile(db, carol.participant.id, {
        generateProfileFn: async () => makeProfile('冬日香薰小精灵'),
      });
      expect(regen.profileStatus).toBe('pending_review');
      expect(regen.editCount).toBe(1);

      // Carol edits 2nd & 3rd time, then 4th is blocked (403)
      await submitMyWishlist(db, carol.participant.id, ANSWERS, {
        generateProfileFn: async () => makeProfile('第2次生成'),
      });
      await submitMyWishlist(db, carol.participant.id, ANSWERS, {
        generateProfileFn: async () => makeProfile('第3次生成'),
      });
      await expect(
        submitMyWishlist(db, carol.participant.id, ANSWERS, {
          generateProfileFn: async () => makeProfile('第4次应失败'),
        }),
      ).rejects.toMatchObject({ status: 403 });

      // Global lock blocks Bob's 1st submission too
      adminUpdateSettings(db, { questionnaireLocked: true });
      await expect(
        submitMyWishlist(db, bob.participant.id, ANSWERS, {
          generateProfileFn: async () => makeProfile('锁定时应失败'),
        }),
      ).rejects.toMatchObject({ status: 403 });

      void note2;
    } finally {
      db.close();
    }
  });
});
