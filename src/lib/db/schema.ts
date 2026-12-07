export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS party_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  party_title TEXT NOT NULL DEFAULT '2026 圣诞秘密邮局',
  party_date TEXT NOT NULL DEFAULT '2026-12-25',
  budget_hint TEXT NOT NULL DEFAULT '80~150 元',
  questionnaire_locked INTEGER NOT NULL DEFAULT 0 CHECK (questionnaire_locked IN (0, 1)),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS participants (
  id TEXT PRIMARY KEY,
  real_name TEXT NOT NULL,
  username TEXT NOT NULL UNIQUE,
  codename TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'participant' CHECK (role IN ('participant', 'admin')),
  token_version INTEGER NOT NULL DEFAULT 1,
  has_opened_letter INTEGER NOT NULL DEFAULT 0 CHECK (has_opened_letter IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS pairings (
  id TEXT PRIMARY KEY,
  giver_id TEXT NOT NULL UNIQUE REFERENCES participants(id) ON DELETE CASCADE,
  receiver_id TEXT NOT NULL UNIQUE REFERENCES participants(id) ON DELETE CASCADE,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK (giver_id <> receiver_id)
);

CREATE TABLE IF NOT EXISTS questionnaires (
  id TEXT PRIMARY KEY,
  participant_id TEXT NOT NULL UNIQUE REFERENCES participants(id) ON DELETE CASCADE,
  answers_json TEXT NOT NULL,
  edit_count INTEGER NOT NULL DEFAULT 1 CHECK (edit_count >= 1 AND edit_count <= 3),
  submitted_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ai_profiles (
  id TEXT PRIMARY KEY,
  participant_id TEXT NOT NULL UNIQUE REFERENCES participants(id) ON DELETE CASCADE,
  profile_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_review' CHECK (status IN ('pending_review', 'published')),
  pii_warning INTEGER NOT NULL DEFAULT 0 CHECK (pii_warning IN (0, 1)),
  generated_at TEXT NOT NULL DEFAULT (datetime('now')),
  published_at TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS secret_notes (
  id TEXT PRIMARY KEY,
  pairing_id TEXT NOT NULL REFERENCES pairings(id) ON DELETE CASCADE,
  sequence_no INTEGER NOT NULL CHECK (sequence_no IN (1, 2)),
  question_text TEXT NOT NULL CHECK (length(question_text) <= 100),
  answer_text TEXT CHECK (answer_text IS NULL OR length(answer_text) <= 150),
  asked_at TEXT NOT NULL DEFAULT (datetime('now')),
  answered_at TEXT,
  UNIQUE (pairing_id, sequence_no)
);

CREATE INDEX IF NOT EXISTS idx_participants_role ON participants(role);
CREATE INDEX IF NOT EXISTS idx_ai_profiles_status ON ai_profiles(status);
CREATE INDEX IF NOT EXISTS idx_secret_notes_pairing ON secret_notes(pairing_id);
`;
