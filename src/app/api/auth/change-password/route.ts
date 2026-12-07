import { NextResponse } from 'next/server';
import { z } from 'zod';
import { buildSessionCookieOptions, SESSION_COOKIE_NAME } from '@/lib/auth/session';
import { getDb } from '@/lib/db';
import { readSessionCookieToken, requireUserFromRequest } from '@/lib/permissions/guards';
import { handleApiError, parseJsonBody } from '@/lib/permissions/http';
import { changeUserPassword } from '@/lib/permissions/service';

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, '请输入当前口令').max(128),
  newPassword: z.string().trim().min(4, '新口令至少需要 4 个字符').max(128),
});

export async function POST(request: Request) {
  try {
    const db = getDb();
    const token = await readSessionCookieToken();
    const guard = requireUserFromRequest(db, token);
    if (!guard.ok) {
      return NextResponse.json({ error: guard.error }, { status: guard.status });
    }

    const rawBody = await parseJsonBody(request);
    const { currentPassword, newPassword } = changePasswordSchema.parse(rawBody);

    const { token: refreshedToken } = changeUserPassword(
      db,
      guard.user.id,
      currentPassword,
      newPassword,
    );

    const response = NextResponse.json({ ok: true }, { status: 200 });
    response.cookies.set(SESSION_COOKIE_NAME, refreshedToken, buildSessionCookieOptions());
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
