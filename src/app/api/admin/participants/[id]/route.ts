import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { readSessionCookieToken, requireAdminFromRequest } from '@/lib/permissions/guards';
import { handleApiError } from '@/lib/permissions/http';
import { adminDeleteParticipant } from '@/lib/permissions/service';

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const db = getDb();
    const token = await readSessionCookieToken();
    const guard = requireAdminFromRequest(db, token);
    if (!guard.ok) {
      return NextResponse.json({ error: guard.error }, { status: guard.status });
    }

    const { id } = await context.params;
    adminDeleteParticipant(db, guard.user.id, id);
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
