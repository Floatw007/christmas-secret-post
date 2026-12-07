import { NextResponse } from 'next/server';
import { z } from 'zod';
import { aiProfileSchema } from '@/lib/ai/profile';
import { getDb } from '@/lib/db';
import { readSessionCookieToken, requireAdminFromRequest } from '@/lib/permissions/guards';
import { handleApiError, parseJsonBody } from '@/lib/permissions/http';
import {
  adminSetProfileStatus,
  adminUpdateProfile,
  type AdminProfileReviewDto,
} from '@/lib/permissions/admin-review-service';

const patchProfileSchema = z
  .object({
    profile: aiProfileSchema.optional(),
    status: z.enum(['pending_review', 'published']).optional(),
  })
  .refine((data) => data.profile !== undefined || data.status !== undefined, {
    message: '请至少提供 profile 或 status 更新项。',
  });

export async function PATCH(
  request: Request,
  context: { params: Promise<{ participantId: string }> },
) {
  try {
    const db = getDb();
    const token = await readSessionCookieToken();
    const guard = requireAdminFromRequest(db, token);
    if (!guard.ok) {
      return NextResponse.json({ error: guard.error }, { status: guard.status });
    }

    const rawBody = await parseJsonBody(request);
    const { profile, status } = patchProfileSchema.parse(rawBody);
    const { participantId } = await context.params;

    let updated: AdminProfileReviewDto | undefined;
    if (profile !== undefined) {
      updated = adminUpdateProfile(db, participantId, profile);
    }
    if (status !== undefined) {
      updated = adminSetProfileStatus(db, participantId, status);
    }

    return NextResponse.json({ profile: updated }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
