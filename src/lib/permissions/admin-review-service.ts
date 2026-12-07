import { randomUUID } from 'node:crypto';
import type Database from 'better-sqlite3';
import {
  aiProfileSchema,
  generateAiProfile,
  scanProfileForPii,
  type AiProfile,
  type IdentityTermTarget,
} from '@/lib/ai/profile';
import { parseStoredAnswers } from '@/lib/ai/questionnaire';
import { DomainError, getPartySettings } from '@/lib/permissions/service';
import { type GenerateProfileFn } from '@/lib/permissions/wishlist-service';

export interface AdminProfileReviewDto {
  participantId: string;
  realName: string;
  username: string;
  codename: string;
  hasQuestionnaire: boolean;
  editCount: number;
  profileStatus: 'none' | 'pending_review' | 'published';
  profile: AiProfile | null;
  piiWarning: boolean;
  piiMatches: string[];
  generatedAt: string | null;
  publishedAt: string | null;
}

export interface DistributionRowDto {
  id: string;
  codename: string;
  realName: string;
  username: string;
  hasAssignedGiver: boolean;
  hasAssignedReceiver: boolean;
}

export interface AdminSecretNoteDto {
  id: string;
  sequenceNo: number;
  giverRealName: string;
  giverCodename: string;
  receiverRealName: string;
  receiverCodename: string;
  questionText: string;
  answerText: string | null;
  askedAt: string;
  answeredAt: string | null;
}

function getAllIdentities(db: Database.Database): IdentityTermTarget[] {
  const rows = db
    .prepare(`SELECT real_name, username FROM participants`)
    .all() as Array<{ real_name: string; username: string }>;
  return rows.map((row) => ({
    realName: row.real_name,
    username: row.username,
  }));
}

/**
 * List all participants with their questionnaire progress, AI profiles, and PII warnings (admin only).
 */
export function adminListProfiles(db: Database.Database): AdminProfileReviewDto[] {
  const identities = getAllIdentities(db);
  const rows = db
    .prepare(
      `SELECT
         u.id AS participant_id,
         u.real_name,
         u.username,
         u.codename,
         q.edit_count,
         ap.profile_json,
         ap.status AS profile_status,
         ap.pii_warning,
         ap.generated_at,
         ap.published_at
       FROM participants u
       LEFT JOIN questionnaires q ON q.participant_id = u.id
       LEFT JOIN ai_profiles ap ON ap.participant_id = u.id
       ORDER BY u.created_at ASC, u.real_name ASC`,
    )
    .all() as Array<{
    participant_id: string;
    real_name: string;
    username: string;
    codename: string;
    edit_count: number | null;
    profile_json: string | null;
    profile_status: 'pending_review' | 'published' | null;
    pii_warning: number | null;
    generated_at: string | null;
    published_at: string | null;
  }>;

  return rows.map((row) => {
    let profile: AiProfile | null = null;
    let piiMatches: string[] = [];
    if (row.profile_json) {
      profile = aiProfileSchema.parse(JSON.parse(row.profile_json));
      piiMatches = scanProfileForPii(profile, identities).matchedTerms;
    }

    return {
      participantId: row.participant_id,
      realName: row.real_name,
      username: row.username,
      codename: row.codename,
      hasQuestionnaire: row.edit_count !== null,
      editCount: row.edit_count ?? 0,
      profileStatus: row.profile_status ?? 'none',
      profile,
      piiWarning: row.pii_warning === 1 || piiMatches.length > 0,
      piiMatches,
      generatedAt: row.generated_at,
      publishedAt: row.published_at,
    };
  });
}

/**
 * Admin manually edits a participant's AI profile text and refreshes its PII scan flag.
 */
export function adminUpdateProfile(
  db: Database.Database,
  participantId: string,
  profileInput: unknown,
): AdminProfileReviewDto {
  const existing = db
    .prepare(`SELECT id FROM ai_profiles WHERE participant_id = ? LIMIT 1`)
    .get(participantId) as { id: string } | undefined;

  if (!existing) {
    throw new DomainError(404, '该成员尚未生成 AI 画像。');
  }

  const profile = aiProfileSchema.parse(profileInput);
  const identities = getAllIdentities(db);
  const scan = scanProfileForPii(profile, identities);

  db.prepare(
    `UPDATE ai_profiles
     SET profile_json = ?,
         pii_warning = ?,
         updated_at = datetime('now')
     WHERE participant_id = ?`,
  ).run(JSON.stringify(profile), scan.hasWarning ? 1 : 0, participantId);

  const updated = adminListProfiles(db).find((item) => item.participantId === participantId);
  if (!updated) {
    throw new DomainError(500, '画像更新后读取失败。');
  }
  return updated;
}

/**
 * Admin publishes or reverts a single participant's AI profile.
 */
export function adminSetProfileStatus(
  db: Database.Database,
  participantId: string,
  status: 'pending_review' | 'published',
): AdminProfileReviewDto {
  const existing = db
    .prepare(`SELECT id FROM ai_profiles WHERE participant_id = ? LIMIT 1`)
    .get(participantId) as { id: string } | undefined;

  if (!existing) {
    throw new DomainError(404, '该成员尚未生成 AI 画像。');
  }

  if (status === 'published') {
    db.prepare(
      `UPDATE ai_profiles
       SET status = 'published',
           published_at = COALESCE(published_at, datetime('now')),
           updated_at = datetime('now')
       WHERE participant_id = ?`,
    ).run(participantId);
  } else {
    db.prepare(
      `UPDATE ai_profiles
       SET status = 'pending_review',
           published_at = NULL,
           updated_at = datetime('now')
       WHERE participant_id = ?`,
    ).run(participantId);
  }

  const updated = adminListProfiles(db).find((item) => item.participantId === participantId);
  if (!updated) {
    throw new DomainError(500, '画像状态更新后读取失败。');
  }
  return updated;
}

/**
 * Publish all pending_review profiles in one transaction, skipping pii_warning=1 by default.
 */
export function adminPublishAllReadyProfiles(
  db: Database.Database,
  options?: { includeWarned?: boolean },
): {
  publishedCount: number;
  skippedPiiWarningCount: number;
  skippedParticipantCodenames: string[];
} {
  const includeWarned = options?.includeWarned ?? false;

  const publishTx = db.transaction(() => {
    const pendingRows = db
      .prepare(
        `SELECT ap.participant_id, ap.pii_warning, u.codename
         FROM ai_profiles ap
         INNER JOIN participants u ON u.id = ap.participant_id
         WHERE ap.status = 'pending_review'`,
      )
      .all() as Array<{
      participant_id: string;
      pii_warning: number;
      codename: string;
    }>;

    const skippedParticipantCodenames: string[] = [];
    const publishIds: string[] = [];

    for (const row of pendingRows) {
      if (!includeWarned && row.pii_warning === 1) {
        skippedParticipantCodenames.push(row.codename);
      } else {
        publishIds.push(row.participant_id);
      }
    }

    const publishStmt = db.prepare(
      `UPDATE ai_profiles
       SET status = 'published',
           published_at = COALESCE(published_at, datetime('now')),
           updated_at = datetime('now')
       WHERE participant_id = ?`,
    );

    for (const id of publishIds) {
      publishStmt.run(id);
    }

    return {
      publishedCount: publishIds.length,
      skippedPiiWarningCount: skippedParticipantCodenames.length,
      skippedParticipantCodenames,
    };
  });

  return publishTx();
}

/**
 * Re-run AI profile generation from a participant's stored questionnaire without affecting edit_count.
 */
export async function adminRegenerateProfile(
  db: Database.Database,
  participantId: string,
  options?: { generateProfileFn?: GenerateProfileFn },
): Promise<AdminProfileReviewDto> {
  const qRow = db
    .prepare(`SELECT answers_json FROM questionnaires WHERE participant_id = ? LIMIT 1`)
    .get(participantId) as { answers_json: string } | undefined;

  if (!qRow) {
    throw new DomainError(404, '该成员尚未提交许愿问卷，无法生成画像。');
  }

  const answers = parseStoredAnswers(qRow.answers_json);
  if (!answers) {
    throw new DomainError(409, '该成员的许愿问卷格式已过旧，请让 TA 重新提交一次许愿卡。');
  }
  const settings = getPartySettings(db);

  const generateFn: GenerateProfileFn =
    options?.generateProfileFn ??
    ((input) => generateAiProfile({ answers: input.answers, budgetHint: input.budgetHint }));

  const regenerated = await generateFn({
    answers,
    budgetHint: settings.budgetHint,
  });

  const identities = getAllIdentities(db);
  const scan = scanProfileForPii(regenerated, identities);
  const profileJson = JSON.stringify(regenerated);

  const existingProfile = db
    .prepare(`SELECT id FROM ai_profiles WHERE participant_id = ? LIMIT 1`)
    .get(participantId) as { id: string } | undefined;

  if (!existingProfile) {
    db.prepare(
      `INSERT INTO ai_profiles (id, participant_id, profile_json, status, pii_warning)
       VALUES (?, ?, ?, 'pending_review', ?)`,
    ).run(randomUUID(), participantId, profileJson, scan.hasWarning ? 1 : 0);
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
    ).run(profileJson, scan.hasWarning ? 1 : 0, participantId);
  }

  const updated = adminListProfiles(db).find((item) => item.participantId === participantId);
  if (!updated) {
    throw new DomainError(500, '重新生成画像后读取失败。');
  }
  return updated;
}

/**
 * Return the offline gift distribution lookup table (codename <-> realName, admin only).
 */
export function adminGetDistributionTable(db: Database.Database): DistributionRowDto[] {
  const rows = db
    .prepare(
      `SELECT
         u.id,
         u.codename,
         u.real_name,
         u.username,
         CASE WHEN g.id IS NOT NULL THEN 1 ELSE 0 END AS has_assigned_receiver,
         CASE WHEN r.id IS NOT NULL THEN 1 ELSE 0 END AS has_assigned_giver
       FROM participants u
       LEFT JOIN pairings g ON g.giver_id = u.id
       LEFT JOIN pairings r ON r.receiver_id = u.id
       ORDER BY u.codename ASC, u.created_at ASC`,
    )
    .all() as Array<{
    id: string;
    codename: string;
    real_name: string;
    username: string;
    has_assigned_receiver: number;
    has_assigned_giver: number;
  }>;

  return rows.map((row) => ({
    id: row.id,
    codename: row.codename,
    realName: row.real_name,
    username: row.username,
    hasAssignedGiver: row.has_assigned_giver === 1,
    hasAssignedReceiver: row.has_assigned_receiver === 1,
  }));
}

/**
 * Read-only inspection list of all anonymous secret notes across pairings (admin only).
 */
export function adminListSecretNotes(db: Database.Database): AdminSecretNoteDto[] {
  const rows = db
    .prepare(
      `SELECT
         sn.id,
         sn.sequence_no,
         g.real_name AS giver_real_name,
         g.codename AS giver_codename,
         r.real_name AS receiver_real_name,
         r.codename AS receiver_codename,
         sn.question_text,
         sn.answer_text,
         sn.asked_at,
         sn.answered_at
       FROM secret_notes sn
       INNER JOIN pairings p ON p.id = sn.pairing_id
       INNER JOIN participants g ON g.id = p.giver_id
       INNER JOIN participants r ON r.id = p.receiver_id
       ORDER BY sn.asked_at DESC, sn.sequence_no ASC`,
    )
    .all() as Array<{
    id: string;
    sequence_no: number;
    giver_real_name: string;
    giver_codename: string;
    receiver_real_name: string;
    receiver_codename: string;
    question_text: string;
    answer_text: string | null;
    asked_at: string;
    answered_at: string | null;
  }>;

  return rows.map((row) => ({
    id: row.id,
    sequenceNo: row.sequence_no,
    giverRealName: row.giver_real_name,
    giverCodename: row.giver_codename,
    receiverRealName: row.receiver_real_name,
    receiverCodename: row.receiver_codename,
    questionText: row.question_text,
    answerText: row.answer_text,
    askedAt: row.asked_at,
    answeredAt: row.answered_at,
  }));
}
