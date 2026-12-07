import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { readSessionCookieToken, requireAdminFromRequest } from '@/lib/permissions/guards';
import { handleApiError } from '@/lib/permissions/http';
import { adminListProfiles } from '@/lib/permissions/admin-review-service';

export async function GET() {
  try {
    const db = getDb();
    const token = await readSessionCookieToken();
    const guard = requireAdminFromRequest(db, token);
    if (!guard.ok) {
      return NextResponse.json({ error: guard.error }, { status: guard.status });
    }

    const profiles = adminListProfiles(db);
    return NextResponse.json({ profiles }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
