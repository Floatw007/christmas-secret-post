import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { readSessionCookieToken, requireUserFromRequest } from '@/lib/permissions/guards';
import { handleApiError } from '@/lib/permissions/http';
import { markLetterOpened } from '@/lib/permissions/wishlist-service';

export async function POST() {
  try {
    const db = getDb();
    const token = await readSessionCookieToken();
    const guard = requireUserFromRequest(db, token);
    if (!guard.ok) {
      return NextResponse.json({ error: guard.error }, { status: guard.status });
    }

    markLetterOpened(db, guard.user.id);
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
