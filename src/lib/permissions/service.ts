import { randomUUID } from 'node:crypto';
import type Database from 'better-sqlite3';
import { hashPassword, verifyPassword } from '@/lib/auth/password';
import { signSessionToken, type AuthUser, type ParticipantRole } from '@/lib/auth/session';
import {
  buildWeChatInviteText,
  generateInitialPassword,
  pickUnusedCodename,
} from '@/lib/db/codenames';

export class DomainError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'DomainError';
    this.status = status;
  }
}

export interface PartySettingsDto {
  partyTitle: string;
  partyDate: string;
  budgetHint: string;
  questionnaireLocked: boolean;
  updatedAt: string;
}

export type RecipientStatus =
  | 'unassigned'
  | 'waiting_questionnaire'
  | 'pending_review'
  | 'ready';

export interface MeOverviewDto {
  user: AuthUser;
  questionnaire: {
    submitted: boolean;
    editCount: number;
    remainingEdits: number;
  };
  recipientStatus: RecipientStatus;
  unreadReceivedNotesCount: number;
  partySettings: PartySettingsDto;
}

export interface AdminParticipantDto {
  id: string;
  realName: string;
  username: string;
  codename: string;
  role: ParticipantRole;
  hasOpenedLetter: boolean;
  hasQuestionnaire: boolean;
  profileStatus: 'none' | 'pending_review' | 'published';
  hasAssignedReceiver: boolean;
  createdAt: string;
}

export interface PairingEntryInput {
  giverId: string;
  receiverId: string;
}

export interface PairingEntryDto {
  id: string;
  giverId: string;
  giverRealName: string;
  giverCodename: string;
  receiverId: string;
  receiverRealName: string;
  receiverCodename: string;
  updatedAt: string;
}

export interface PairingDiagnosticsDto {
  totalParticipants: number;
  assignedCount: number;
  isCompleteLoop: boolean;
  unassignedGivers: Array<{ id: string; realName: string; codename: string }>;
  unassignedReceivers: Array<{ id: string; realName: string; codename: string }>;
}

/**
 * Fetch global party settings (row id = 1).
 */
export function getPartySettings(db: Database.Database): PartySettingsDto {
  const row = db
    .prepare(
      `SELECT party_title, party_date, budget_hint, questionnaire_locked, updated_at
       FROM party_settings
       WHERE id = 1`,
    )
    .get() as
    | {
        party_title: string;
        party_date: string;
        budget_hint: string;
        questionnaire_locked: number;
        updated_at: string;
      }
    | undefined;

  if (!row) {
    throw new DomainError(500, '聚会配置尚未初始化。');
  }

  return {
    partyTitle: row.party_title,
    partyDate: row.party_date,
    budgetHint: row.budget_hint,
    questionnaireLocked: row.questionnaire_locked === 1,
    updatedAt: row.updated_at,
  };
}

/**
 * Authenticate username + password and issue a signed 30-day session token.
 */
export function loginWithCredentials(
  db: Database.Database,
  username: string,
  password: string,
  secret?: string,
): { token: string; user: AuthUser } {
  const normalizedUsername = username.trim();
  const row = db
    .prepare(
      `SELECT id, username, codename, password_hash, role, token_version, has_opened_letter
       FROM participants
       WHERE username = ?
       LIMIT 1`,
    )
    .get(normalizedUsername) as
    | {
        id: string;
        username: string;
        codename: string;
        password_hash: string;
        role: ParticipantRole;
        token_version: number;
        has_opened_letter: number;
      }
    | undefined;

  if (!row || !verifyPassword(password, row.password_hash)) {
    throw new DomainError(401, '用户名或口令不正确，请再核对一下微信里的记录。');
  }

  const token = signSessionToken(
    {
      sub: row.id,
      ver: row.token_version,
      role: row.role,
    },
    secret,
  );

  return {
    token,
    user: {
      id: row.id,
      username: row.username,
      codename: row.codename,
      role: row.role,
      hasOpenedLetter: row.has_opened_letter === 1,
    },
  };
}

/**
 * Change the current user's password and bump token_version to revoke older sessions.
 */
export function changeUserPassword(
  db: Database.Database,
  userId: string,
  currentPassword: string,
  newPassword: string,
  secret?: string,
): { token: string } {
  const row = db
    .prepare(
      `SELECT id, password_hash, role, token_version
       FROM participants
       WHERE id = ?
       LIMIT 1`,
    )
    .get(userId) as
    | {
        id: string;
        password_hash: string;
        role: ParticipantRole;
        token_version: number;
      }
    | undefined;

  if (!row) {
    throw new DomainError(404, '账号不存在。');
  }

  if (!verifyPassword(currentPassword, row.password_hash)) {
    throw new DomainError(400, '当前口令不正确。');
  }

  const nextVersion = row.token_version + 1;
  const nextHash = hashPassword(newPassword);

  db.prepare(
    `UPDATE participants
     SET password_hash = ?, token_version = ?
     WHERE id = ?`,
  ).run(nextHash, nextVersion, userId);

  const token = signSessionToken(
    {
      sub: row.id,
      ver: nextVersion,
      role: row.role,
    },
    secret,
  );

  return { token };
}

/**
 * Return the authenticated participant's overview without leaking real_name, peer ids, or sender info.
 */
export function getMeOverview(db: Database.Database, userId: string): MeOverviewDto {
  const userRow = db
    .prepare(
      `SELECT id, username, codename, role, has_opened_letter
       FROM participants
       WHERE id = ?
       LIMIT 1`,
    )
    .get(userId) as
    | {
        id: string;
        username: string;
        codename: string;
        role: ParticipantRole;
        has_opened_letter: number;
      }
    | undefined;

  if (!userRow) {
    throw new DomainError(404, '账号不存在。');
  }

  const questionnaireRow = db
    .prepare(
      `SELECT edit_count
       FROM questionnaires
       WHERE participant_id = ?
       LIMIT 1`,
    )
    .get(userId) as { edit_count: number } | undefined;

  const pairingRow = db
    .prepare(
      `SELECT p.receiver_id, ap.status AS profile_status
       FROM pairings p
       LEFT JOIN ai_profiles ap ON ap.participant_id = p.receiver_id
       WHERE p.giver_id = ?
       LIMIT 1`,
    )
    .get(userId) as
    | {
        receiver_id: string;
        profile_status: 'pending_review' | 'published' | null;
      }
    | undefined;

  let recipientStatus: RecipientStatus = 'unassigned';
  if (pairingRow) {
    if (!pairingRow.profile_status) {
      recipientStatus = 'waiting_questionnaire';
    } else if (pairingRow.profile_status === 'pending_review') {
      recipientStatus = 'pending_review';
    } else {
      recipientStatus = 'ready';
    }
  }

  const unreadNotesRow = db
    .prepare(
      `SELECT COUNT(*) AS cnt
       FROM secret_notes sn
       INNER JOIN pairings p ON p.id = sn.pairing_id
       WHERE p.receiver_id = ?
         AND sn.answer_text IS NULL`,
    )
    .get(userId) as { cnt: number };

  const editCount = questionnaireRow?.edit_count ?? 0;

  return {
    user: {
      id: userRow.id,
      username: userRow.username,
      codename: userRow.codename,
      role: userRow.role,
      hasOpenedLetter: userRow.has_opened_letter === 1,
    },
    questionnaire: {
      submitted: Boolean(questionnaireRow),
      editCount,
      remainingEdits: Math.max(0, 3 - editCount),
    },
    recipientStatus,
    unreadReceivedNotesCount: unreadNotesRow.cnt,
    partySettings: getPartySettings(db),
  };
}

/**
 * Update global party settings (admin only).
 */
export function adminUpdateSettings(
  db: Database.Database,
  input: {
    partyTitle?: string;
    partyDate?: string;
    budgetHint?: string;
    questionnaireLocked?: boolean;
  },
): PartySettingsDto {
  const current = getPartySettings(db);
  const nextTitle = input.partyTitle?.trim() || current.partyTitle;
  const nextDate = input.partyDate?.trim() || current.partyDate;
  const nextBudget = input.budgetHint?.trim() || current.budgetHint;
  const nextLocked =
    typeof input.questionnaireLocked === 'boolean'
      ? input.questionnaireLocked
        ? 1
        : 0
      : current.questionnaireLocked
        ? 1
        : 0;

  db.prepare(
    `UPDATE party_settings
     SET party_title = ?,
         party_date = ?,
         budget_hint = ?,
         questionnaire_locked = ?,
         updated_at = datetime('now')
     WHERE id = 1`,
  ).run(nextTitle, nextDate, nextBudget, nextLocked);

  return getPartySettings(db);
}

/**
 * List all participants for the postmaster admin workspace (never returns password_hash).
 */
export function adminListParticipants(db: Database.Database): AdminParticipantDto[] {
  const rows = db
    .prepare(
      `SELECT
         u.id,
         u.real_name,
         u.username,
         u.codename,
         u.role,
         u.has_opened_letter,
         u.created_at,
         CASE WHEN q.id IS NOT NULL THEN 1 ELSE 0 END AS has_questionnaire,
         ap.status AS profile_status,
         CASE WHEN pr.id IS NOT NULL THEN 1 ELSE 0 END AS has_assigned_receiver
       FROM participants u
       LEFT JOIN questionnaires q ON q.participant_id = u.id
       LEFT JOIN ai_profiles ap ON ap.participant_id = u.id
       LEFT JOIN pairings pr ON pr.giver_id = u.id
       ORDER BY u.created_at ASC, u.real_name ASC`,
    )
    .all() as Array<{
    id: string;
    real_name: string;
    username: string;
    codename: string;
    role: ParticipantRole;
    has_opened_letter: number;
    created_at: string;
    has_questionnaire: number;
    profile_status: 'pending_review' | 'published' | null;
    has_assigned_receiver: number;
  }>;

  return rows.map((row) => ({
    id: row.id,
    realName: row.real_name,
    username: row.username,
    codename: row.codename,
    role: row.role,
    hasOpenedLetter: row.has_opened_letter === 1,
    hasQuestionnaire: row.has_questionnaire === 1,
    profileStatus: row.profile_status ?? 'none',
    hasAssignedReceiver: row.has_assigned_receiver === 1,
    createdAt: row.created_at,
  }));
}

/**
 * Create a new participant account with a unique codename, random initial password, and WeChat invite text.
 */
export function adminCreateParticipant(
  db: Database.Database,
  input: {
    realName: string;
    username: string;
    codename?: string;
    password?: string;
    role?: ParticipantRole;
    appBaseUrl?: string;
  },
): {
  participant: AdminParticipantDto;
  initialPassword: string;
  wechatInviteText: string;
} {
  const realName = input.realName.trim();
  const username = input.username.trim();
  const role: ParticipantRole = input.role ?? 'participant';

  const existingUsername = db
    .prepare(`SELECT id FROM participants WHERE username = ? LIMIT 1`)
    .get(username) as { id: string } | undefined;
  if (existingUsername) {
    throw new DomainError(409, `用户名 "${username}" 已存在，请换一个。`);
  }

  const usedRows = db.prepare(`SELECT codename FROM participants`).all() as Array<{
    codename: string;
  }>;
  const usedCodenames = new Set(usedRows.map((item) => item.codename));

  let codename = input.codename?.trim() || '';
  if (codename) {
    if (usedCodenames.has(codename)) {
      throw new DomainError(409, `圣诞代号 "${codename}" 已被使用，请换一个或留空自动分配。`);
    }
  } else {
    codename = pickUnusedCodename(usedCodenames);
  }

  const initialPassword = input.password?.trim() || generateInitialPassword();
  const id = randomUUID();

  db.prepare(
    `INSERT INTO participants (id, real_name, username, codename, password_hash, role)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(id, realName, username, codename, hashPassword(initialPassword), role);

  const created = adminListParticipants(db).find((item) => item.id === id);
  if (!created) {
    throw new DomainError(500, '成员创建后读取失败。');
  }

  const settings = getPartySettings(db);
  const appBaseUrl = input.appBaseUrl || process.env.APP_BASE_URL || 'http://localhost:3000';

  return {
    participant: created,
    initialPassword,
    wechatInviteText: buildWeChatInviteText({
      appBaseUrl,
      username,
      password: initialPassword,
      partyDate: settings.partyDate,
      budgetHint: settings.budgetHint,
    }),
  };
}

/**
 * Reset a participant's password, increment token_version (revoking active sessions), and build new invite text.
 */
export function adminResetPassword(
  db: Database.Database,
  targetId: string,
  customPassword?: string,
  appBaseUrl?: string,
): {
  username: string;
  codename: string;
  newPassword: string;
  wechatInviteText: string;
} {
  const target = db
    .prepare(
      `SELECT id, username, codename, token_version
       FROM participants
       WHERE id = ?
       LIMIT 1`,
    )
    .get(targetId) as
    | {
        id: string;
        username: string;
        codename: string;
        token_version: number;
      }
    | undefined;

  if (!target) {
    throw new DomainError(404, '未找到该成员。');
  }

  const newPassword = customPassword?.trim() || generateInitialPassword();
  db.prepare(
    `UPDATE participants
     SET password_hash = ?, token_version = ?
     WHERE id = ?`,
  ).run(hashPassword(newPassword), target.token_version + 1, targetId);

  const settings = getPartySettings(db);
  const resolvedBaseUrl = appBaseUrl || process.env.APP_BASE_URL || 'http://localhost:3000';

  return {
    username: target.username,
    codename: target.codename,
    newPassword,
    wechatInviteText: buildWeChatInviteText({
      appBaseUrl: resolvedBaseUrl,
      username: target.username,
      password: newPassword,
      partyDate: settings.partyDate,
      budgetHint: settings.budgetHint,
    }),
  };
}

/**
 * Delete a participant unless they are the currently signed-in admin or already tied to pairings.
 */
export function adminDeleteParticipant(
  db: Database.Database,
  actorId: string,
  targetId: string,
): void {
  if (actorId === targetId) {
    throw new DomainError(400, '不能删除当前正在登录的邮局长账号。');
  }

  const target = db
    .prepare(`SELECT id FROM participants WHERE id = ? LIMIT 1`)
    .get(targetId) as { id: string } | undefined;

  if (!target) {
    throw new DomainError(404, '未找到该成员。');
  }

  const paired = db
    .prepare(
      `SELECT id FROM pairings WHERE giver_id = ? OR receiver_id = ? LIMIT 1`,
    )
    .get(targetId, targetId) as { id: string } | undefined;

  if (paired) {
    throw new DomainError(409, '该成员已在配对关系中，请先解除配对后再删除。');
  }

  db.prepare(`DELETE FROM participants WHERE id = ?`).run(targetId);
}

/**
 * Read current pairings along with loop completeness diagnostics (admin only).
 */
export function adminGetPairings(db: Database.Database): {
  pairings: PairingEntryDto[];
  diagnostics: PairingDiagnosticsDto;
} {
  const pairings = db
    .prepare(
      `SELECT
         p.id,
         p.giver_id,
         g.real_name AS giver_real_name,
         g.codename AS giver_codename,
         p.receiver_id,
         r.real_name AS receiver_real_name,
         r.codename AS receiver_codename,
         p.updated_at
       FROM pairings p
       INNER JOIN participants g ON g.id = p.giver_id
       INNER JOIN participants r ON r.id = p.receiver_id
       ORDER BY g.created_at ASC, g.real_name ASC`,
    )
    .all() as Array<{
    id: string;
    giver_id: string;
    giver_real_name: string;
    giver_codename: string;
    receiver_id: string;
    receiver_real_name: string;
    receiver_codename: string;
    updated_at: string;
  }>;

  const allParticipants = db
    .prepare(
      `SELECT id, real_name, codename
       FROM participants
       ORDER BY created_at ASC, real_name ASC`,
    )
    .all() as Array<{ id: string; real_name: string; codename: string }>;

  const assignedGiverIds = new Set(pairings.map((item) => item.giver_id));
  const assignedReceiverIds = new Set(pairings.map((item) => item.receiver_id));

  const unassignedGivers = allParticipants
    .filter((p) => !assignedGiverIds.has(p.id))
    .map((p) => ({ id: p.id, realName: p.real_name, codename: p.codename }));

  const unassignedReceivers = allParticipants
    .filter((p) => !assignedReceiverIds.has(p.id))
    .map((p) => ({ id: p.id, realName: p.real_name, codename: p.codename }));

  const isCompleteLoop =
    allParticipants.length >= 2 &&
    pairings.length === allParticipants.length &&
    unassignedGivers.length === 0 &&
    unassignedReceivers.length === 0;

  return {
    pairings: pairings.map((row) => ({
      id: row.id,
      giverId: row.giver_id,
      giverRealName: row.giver_real_name,
      giverCodename: row.giver_codename,
      receiverId: row.receiver_id,
      receiverRealName: row.receiver_real_name,
      receiverCodename: row.receiver_codename,
      updatedAt: row.updated_at,
    })),
    diagnostics: {
      totalParticipants: allParticipants.length,
      assignedCount: pairings.length,
      isCompleteLoop,
      unassignedGivers,
      unassignedReceivers,
    },
  };
}

/**
 * Atomically validate and replace pairings in a single SQLite transaction.
 * Preserves unchanged pairs so existing secret_notes are not lost when editing other pairs.
 */
export function adminSavePairings(
  db: Database.Database,
  pairs: PairingEntryInput[],
): {
  pairings: PairingEntryDto[];
  diagnostics: PairingDiagnosticsDto;
} {
  const saveTx = db.transaction((entries: PairingEntryInput[]) => {
    const participantRows = db
      .prepare(`SELECT id FROM participants`)
      .all() as Array<{ id: string }>;
    const validIds = new Set(participantRows.map((row) => row.id));

    const seenGivers = new Set<string>();
    const seenReceivers = new Set<string>();

    for (const pair of entries) {
      if (!validIds.has(pair.giverId) || !validIds.has(pair.receiverId)) {
        throw new DomainError(400, '配对名单中包含不存在的成员 ID。');
      }
      if (pair.giverId === pair.receiverId) {
        throw new DomainError(400, '不能把自己配对给自己。');
      }
      if (seenGivers.has(pair.giverId)) {
        throw new DomainError(400, '同一位送礼人不能被重复分配多个收礼人。');
      }
      if (seenReceivers.has(pair.receiverId)) {
        throw new DomainError(400, '同一位收礼人不能被重复分配给多个送礼人。');
      }
      seenGivers.add(pair.giverId);
      seenReceivers.add(pair.receiverId);
    }

    const existingRows = db
      .prepare(`SELECT id, giver_id, receiver_id FROM pairings`)
      .all() as Array<{ id: string; giver_id: string; receiver_id: string }>;

    const desiredKeys = new Set(
      entries.map((pair) => `${pair.giverId}::${pair.receiverId}`),
    );
    const existingKeys = new Set(
      existingRows.map((row) => `${row.giver_id}::${row.receiver_id}`),
    );

    const deleteStmt = db.prepare(`DELETE FROM pairings WHERE id = ?`);
    for (const existing of existingRows) {
      const key = `${existing.giver_id}::${existing.receiver_id}`;
      if (!desiredKeys.has(key)) {
        deleteStmt.run(existing.id);
      }
    }

    const insertStmt = db.prepare(
      `INSERT INTO pairings (id, giver_id, receiver_id) VALUES (?, ?, ?)`,
    );
    for (const pair of entries) {
      const key = `${pair.giverId}::${pair.receiverId}`;
      if (!existingKeys.has(key)) {
        insertStmt.run(randomUUID(), pair.giverId, pair.receiverId);
      }
    }
  });

  saveTx(pairs);
  return adminGetPairings(db);
}
