import type { AiProfile } from '@/lib/ai/profile';
import type { QuestionnaireAnswers } from '@/lib/ai/questionnaire';
import type { AuthUser } from '@/lib/auth/session';
import type { PartySettingsDto, RecipientStatus } from '@/lib/permissions/service';
import type { SecretNoteDto } from '@/lib/permissions/wishlist-service';

export interface MeResponse {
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

export interface WishlistResponse {
  submitted: boolean;
  answers: QuestionnaireAnswers | null;
  editCount: number;
  remainingEdits: number;
  questionnaireLocked: boolean;
  profileStatus: 'none' | 'pending_review' | 'published';
  partySettings: PartySettingsDto;
}

export type RecipientResponse =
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

export interface ReceivedNotesResponse {
  notes: SecretNoteDto[];
}
