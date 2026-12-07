import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { readSessionCookieToken, requireUserFromRequest } from '@/lib/permissions/guards';
import { handleApiError, parseJsonBody } from '@/lib/permissions/http';
import { getMyWishlist, submitMyWishlist } from '@/lib/permissions/wishlist-service';

export async function GET() {
  try {
    const db = getDb();
    const token = await readSessionCookieToken();
    const guard = requireUserFromRequest(db, token);
    if (!guard.ok) {
      return NextResponse.json({ error: guard.error }, { status: guard.status });
    }

    const data = getMyWishlist(db, guard.user.id);
    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: Request) {
  try {
    const db = getDb();
    const token = await readSessionCookieToken();
    const guard = requireUserFromRequest(db, token);
    if (!guard.ok) {
      return NextResponse.json({ error: guard.error }, { status: guard.status });
    }

    const rawBody = await parseJsonBody(request);
    const result = await submitMyWishlist(db, guard.user.id, rawBody);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
