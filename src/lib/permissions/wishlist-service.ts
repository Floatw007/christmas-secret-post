import { randomUUID } from 'node:crypto';
import type Database from 'better-sqlite3';
import {
  aiProfileSchema,
  containsIdentityLeak,
  generateAiProfile,
  scanProfileForPii,
  type AiProfile,
  type IdentityTermTarget,
} from '@/lib/ai/profile';
import {
  parseStoredAnswers,
  questionnaireSchema,
  type QuestionnaireAnswers,
} from '@/lib/ai/questionnaire';
import { DomainError, getPartySettings, type PartySettingsDto } from '@/lib/permissions/service';

export type GenerateProfileFn = (input: {
  answers: QuestionnaireAnswers;
  budgetHint: string;
}) => Promise<AiProfile>;

export interface MyWishlistDto {
  submitted: boolean;
  answers: QuestionnaireAnswers | null;
  editCount: number;
  remainingEdits: number;
  questionnaireLocked: boolean;
  profileStatus: 'none' | 'pending_review' | 'published';
  partySettings: PartySettingsDto;
}

export interface SecretNoteDto {
  id: string;
  sequenceNo: number;
  questionText: string;
  answerText: string | null;
  askedAt: string;
  answeredAt: string | null;
}

export type MyRecipientDto =
  | { status: 'unassigned' }
  | { status: 'waiting_questionnaire' }
  | { status: 'pending_review' }
  | {
      status: 'ready';
      recipientCodename: string;
      hasOpenedLetter: boolean;
      profile: AiProfile;
      notes: SecretNoteDto[];
      remainingNoteStamps: number;
    };

function listAllIdentities(db: Database.Database): IdentityTermTarget[] {
  const rows = db
    .prepare(`SELECT real_name, username FROM participants`)
    .all() as Array<{ real_name: string; username: string }>;
  return rows.map((row) => ({
    realName: row.real_name,
    username: row.username,
  }));
}

/**
 * Fetch the authenticated user's own wishlist answers, edit quota, and profile status.
 */
export function getMyWishlist(db: Database.Database, userId: string): MyWishlistDto {
  const partySettings = getPartySettings(db);

  const qRow = db
    .prepare(
      `SELECT answers_json, edit_count
       FROM questionnaires
       WHERE participant_id = ?
       LIMIT 1`,
    )
    .get(userId) as { answers_json: string; edit_count: number } | undefined;

  const pRow = db
    .prepare(
      `SELECT status
       FROM ai_profiles
       WHERE participant_id = ?
       LIMIT 1`,
    )
    .get(userId) as { status: 'pending_review' | 'published' } | undefined;

  let answers: QuestionnaireAnswers | null = null;
  if (qRow) {
    // Normalizes legacy answers (e.g. single-select scent_food_pref) to the current shape
    answers = parseStoredAnswers(qRow.answers_json);
  }

  const editCount = qRow?.edit_count ?? 0;

  return {
    submitted: Boolean(qRow),
    answers,
    editCount,
    remainingEdits: Math.max(0, 3 - editCount),
    questionnaireLocked: partySettings.questionnaireLocked,
    profileStatus: pRow?.status ?? 'none',
    partySettings,
  };
}

/**
 * Validate and save the participant's 8-question wishlist, generate an AI profile (without
 * consuming edit attempts on LLM failure), scan for identity leaks, and enqueue for admin review.
 */
export async function submitMyWishlist(
  db: Database.Database,
  userId: string,
  rawAnswers: unknown,
  options?: { generateProfileFn?: GenerateProfileFn },
): Promise<{
  editCount: number;
  remainingEdits: number;
  profileStatus: 'pending_review';
}> {
  const answers = questionnaireSchema.parse(rawAnswers);
  const settings = getPartySettings(db);

  if (settings.questionnaireLocked) {
    throw new DomainError(403, '邮局长已锁定许愿信填写，如需调整请联系邮局长。');
  }

  const existingBefore = db
    .prepare(`SELECT edit_count FROM questionnaires WHERE participant_id = ? LIMIT 1`)
    .get(userId) as { edit_count: number } | undefined;

  if (existingBefore && existingBefore.edit_count >= 3) {
    throw new DomainError(403, '你的许愿信已修改满 3 次，当前已锁定。');
  }

  const generateFn: GenerateProfileFn =
    options?.generateProfileFn ??
    ((input) => generateAiProfile({ answers: input.answers, budgetHint: input.budgetHint }));

  const generatedProfile = await generateFn({
    answers,
    budgetHint: settings.budgetHint,
  });

  const identities = listAllIdentities(db);
  const piiScan = scanProfileForPii(generatedProfile, identities);
  const answersJson = JSON.stringify(answers);
  const profileJson = JSON.stringify(generatedProfile);

  const commitTx = db.transaction(() => {
    const latestSettings = getPartySettings(db);
    if (latestSettings.questionnaireLocked) {
      throw new DomainError(403, '邮局长已锁定许愿信填写，如需调整请联系邮局长。');
    }

    const currentQ = db
      .prepare(`SELECT id, edit_count FROM questionnaires WHERE participant_id = ? LIMIT 1`)
      .get(userId) as { id: string; edit_count: number } | undefined;

    let nextEditCount: number;
    if (!currentQ) {
      nextEditCount = 1;
      db.prepare(
        `INSERT INTO questionnaires (id, participant_id, answers_json, edit_count)
         VALUES (?, ?, ?, 1)`,
      ).run(randomUUID(), userId, answersJson);
    } else {
      if (currentQ.edit_count >= 3) {
        throw new DomainError(403, '你的许愿信已修改满 3 次，当前已锁定。');
      }
      nextEditCount = currentQ.edit_count + 1;
      db.prepare(
        `UPDATE questionnaires
         SET answers_json = ?, edit_count = ?, updated_at = datetime('now')
         WHERE participant_id = ?`,
      ).run(answersJson, nextEditCount, userId);
    }

    const currentProfile = db
      .prepare(`SELECT id FROM ai_profiles WHERE participant_id = ? LIMIT 1`)
      .get(userId) as { id: string } | undefined;

    const piiFlag = piiScan.hasWarning ? 1 : 0;
    if (!currentProfile) {
      db.prepare(
        `INSERT INTO ai_profiles (id, participant_id, profile_json, status, pii_warning)
         VALUES (?, ?, ?, 'pending_review', ?)`,
      ).run(randomUUID(), userId, profileJson, piiFlag);
    } else {
      db.prepare(
        `UPDATE ai_profiles
         SET profile_json = ?,
             status = 'pending_review',
             pii_warning = ?,
             generated_at = datetime('now'),
             published_at = NULL,
             updated_at = datetime('now')
         WHERE participant_id = ?`,
      ).run(profileJson, piiFlag, userId);
    }

    return nextEditCount;
  });

  const editCount = commitTx();

  return {
    editCount,
    remainingEdits: Math.max(0, 3 - editCount),
    profileStatus: 'pending_review',
  };
}

/**
 * Fetch the giver's assigned recipient letter strictly enforcing anonymity boundaries.
 * Never returns real_name, username, receiver_id, raw answers, pii_warning, or pairing_id.
 */
export function getMyRecipient(db: Database.Database, giverId: string): MyRecipientDto {
  const pairingRow = db
    .prepare(
      `SELECT
         p.id AS pairing_id,
         r.codename AS recipient_codename,
         g.has_opened_letter AS giver_opened,
         ap.profile_json AS profile_json,
         ap.status AS profile_status
       FROM pairings p
       INNER JOIN participants g ON g.id = p.giver_id
       INNER JOIN participants r ON r.id = p.receiver_id
       LEFT JOIN ai_profiles ap ON ap.participant_id = p.receiver_id
       WHERE p.giver_id = ?
       LIMIT 1`,
    )
    .get(giverId) as
    | {
        pairing_id: string;
        recipient_codename: string;
        giver_opened: number;
        profile_json: string | null;
        profile_status: 'pending_review' | 'published' | null;
      }
    | undefined;

  if (!pairingRow) {
    return { status: 'unassigned' };
  }

  if (!pairingRow.profile_status || !pairingRow.profile_json) {
    return { status: 'waiting_questionnaire' };
  }

  if (pairingRow.profile_status !== 'published') {
    return { status: 'pending_review' };
  }

  const parsedProfile = aiProfileSchema.parse(JSON.parse(pairingRow.profile_json));

  const noteRows = db
    .prepare(
      `SELECT id, sequence_no, question_text, answer_text, asked_at, answered_at
       FROM secret_notes
       WHERE pairing_id = ?
       ORDER BY sequence_no ASC`,
    )
    .all(pairingRow.pairing_id) as Array<{
    id: string;
    sequence_no: number;
    question_text: string;
    answer_text: string | null;
    asked_at: string;
    answered_at: string | null;
  }>;

  const notes: SecretNoteDto[] = noteRows.map((row) => ({
    id: row.id,
    sequenceNo: row.sequence_no,
    questionText: row.question_text,
    answerText: row.answer_text,
    askedAt: row.asked_at,
    answeredAt: row.answered_at,
  }));

  return {
    status: 'ready',
    recipientCodename: pairingRow.recipient_codename,
    hasOpenedLetter: pairingRow.giver_opened === 1,
    profile: parsedProfile,
    notes,
    remainingNoteStamps: Math.max(0, 2 - notes.length),
  };
}

/**
 * Record that the giver has completed the wax-seal envelope reveal ritual.
 */
export function markLetterOpened(db: Database.Database, giverId: string): void {
  const row = db
    .prepare(
      `SELECT ap.status AS profile_status
       FROM pairings p
       INNER JOIN ai_profiles ap ON ap.participant_id = p.receiver_id
       WHERE p.giver_id = ?
       LIMIT 1`,
    )
    .get(giverId) as { profile_status: 'pending_review' | 'published' } | undefined;

  if (!row || row.profile_status !== 'published') {
    throw new DomainError(400, '收礼人的神秘来信尚未派发，暂不能拆封。');
  }

  db.prepare(`UPDATE participants SET has_opened_letter = 1 WHERE id = ?`).run(giverId);
}

/**
 * Send an anonymous follow-up note (up to 2 per pairing) after the recipient profile is published.
 */
export function sendSecretNote(
  db: Database.Database,
  giverId: string,
  rawQuestionText: string,
): SecretNoteDto {
  const questionText = rawQuestionText.trim();
  if (!questionText || questionText.length > 100) {
    throw new DomainError(400, '小纸条内容需在 1~100 字之间。');
  }

  const identities = listAllIdentities(db);
  if (containsIdentityLeak(questionText, identities).length > 0) {
    throw new DomainError(400, '为了保护匿名性，小纸条里不要包含任何人的真实姓名或用户名哦。');
  }

  const insertTx = db.transaction(() => {
    const pairing = db
      .prepare(
        `SELECT p.id AS pairing_id, ap.status AS profile_status
         FROM pairings p
         LEFT JOIN ai_profiles ap ON ap.participant_id = p.receiver_id
         WHERE p.giver_id = ?
         LIMIT 1`,
      )
      .get(giverId) as
      | { pairing_id: string; profile_status: 'pending_review' | 'published' | null }
      | undefined;

    if (!pairing || pairing.profile_status !== 'published') {
      throw new DomainError(400, '收礼人的密信尚未派发，暂不能寄出小纸条。');
    }

    const countRow = db
      .prepare(`SELECT COUNT(*) AS cnt FROM secret_notes WHERE pairing_id = ?`)
      .get(pairing.pairing_id) as { cnt: number };

    if (countRow.cnt >= 2) {
      throw new DomainError(400, '每位送礼人的 2 枚匿名小纸条邮票已用完啦。');
    }

    const id = randomUUID();
    const sequenceNo = countRow.cnt + 1;
    db.prepare(
      `INSERT INTO secret_notes (id, pairing_id, sequence_no, question_text)
       VALUES (?, ?, ?, ?)`,
    ).run(id, pairing.pairing_id, sequenceNo, questionText);

    const created = db
      .prepare(
        `SELECT id, sequence_no, question_text, answer_text, asked_at, answered_at
         FROM secret_notes
         WHERE id = ?`,
      )
      .get(id) as {
      id: string;
      sequence_no: number;
      question_text: string;
      answer_text: string | null;
      asked_at: string;
      answered_at: string | null;
    };

    return {
      id: created.id,
      sequenceNo: created.sequence_no,
      questionText: created.question_text,
      answerText: created.answer_text,
      askedAt: created.asked_at,
      answeredAt: created.answered_at,
    };
  });

  return insertTx();
}

/**
 * List secret notes received by the authenticated participant.
 * Never returns giver_id, pairing_id, or any sender identity.
 */
export function getReceivedNotes(
  db: Database.Database,
  receiverId: string,
): { notes: SecretNoteDto[] } {
  const rows = db
    .prepare(
      `SELECT sn.id, sn.sequence_no, sn.question_text, sn.answer_text, sn.asked_at, sn.answered_at
       FROM secret_notes sn
       INNER JOIN pairings p ON p.id = sn.pairing_id
       WHERE p.receiver_id = ?
       ORDER BY sn.sequence_no ASC`,
    )
    .all(receiverId) as Array<{
    id: string;
    sequence_no: number;
    question_text: string;
    answer_text: string | null;
    asked_at: string;
    answered_at: string | null;
  }>;

  return {
    notes: rows.map((row) => ({
      id: row.id,
      sequenceNo: row.sequence_no,
      questionText: row.question_text,
      answerText: row.answer_text,
      askedAt: row.asked_at,
      answeredAt: row.answered_at,
    })),
  };
}

/**
 * Reply to an anonymous note received by the current user (cross-user access returns 403).
 */
export function replyToReceivedNote(
  db: Database.Database,
  receiverId: string,
  noteId: string,
  rawAnswerText: string,
): SecretNoteDto {
  const answerText = rawAnswerText.trim();
  if (!answerText || answerText.length > 150) {
    throw new DomainError(400, '回信内容需在 1~150 字之间。');
  }

  const identities = listAllIdentities(db);
  if (containsIdentityLeak(answerText, identities).length > 0) {
    throw new DomainError(400, '为了保护匿名性，回信中不要包含真实姓名或用户名哦。');
  }

  const row = db
    .prepare(
      `SELECT sn.id, sn.sequence_no, sn.question_text, sn.answer_text, p.receiver_id
       FROM secret_notes sn
       INNER JOIN pairings p ON p.id = sn.pairing_id
       WHERE sn.id = ?
       LIMIT 1`,
    )
    .get(noteId) as
    | {
        id: string;
        sequence_no: number;
        question_text: string;
        answer_text: string | null;
        receiver_id: string;
      }
    | undefined;

  if (!row) {
    throw new DomainError(404, '未找到这条匿名小纸条。');
  }

  if (row.receiver_id !== receiverId) {
    throw new DomainError(403, '无权回复其他人的匿名小纸条。');
  }

  if (row.answer_text !== null) {
    throw new DomainError(409, '这条小纸条已经回复过啦。');
  }

  db.prepare(
    `UPDATE secret_notes
     SET answer_text = ?, answered_at = datetime('now')
     WHERE id = ?`,
  ).run(answerText, noteId);

  const updated = db
    .prepare(
      `SELECT id, sequence_no, question_text, answer_text, asked_at, answered_at
       FROM secret_notes
       WHERE id = ?`,
    )
    .get(noteId) as {
    id: string;
    sequence_no: number;
    question_text: string;
    answer_text: string | null;
    asked_at: string;
    answered_at: string | null;
  };

  return {
    id: updated.id,
    sequenceNo: updated.sequence_no,
    questionText: updated.question_text,
    answerText: updated.answer_text,
    askedAt: updated.asked_at,
    answeredAt: updated.answered_at,
  };
}
