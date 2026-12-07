import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { readSessionCookieToken, requireAdminFromRequest } from '@/lib/permissions/guards';
import { handleApiError } from '@/lib/permissions/http';
import { adminRegenerateProfile } from '@/lib/permissions/admin-review-service';

export async function POST(
  _request: Request,
  context: { params: Promise<{ participantId: string }> },
) {
  try {
    const db = getDb();
    const token = await readSessionCookieToken();
    const guard = requireAdminFromRequest(db, token);
    if (!guard.ok) {
      return NextResponse.json({ error: guard.error }, { status: guard.status });
    }

    const { participantId } = await context.params;
    const profile = await adminRegenerateProfile(db, participantId);
    return NextResponse.json({ profile }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
