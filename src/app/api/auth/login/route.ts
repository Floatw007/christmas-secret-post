import { NextResponse } from 'next/server';
import { z } from 'zod';
import { buildSessionCookieOptions, SESSION_COOKIE_NAME } from '@/lib/auth/session';
import { getDb } from '@/lib/db';
import { handleApiError, parseJsonBody } from '@/lib/permissions/http';
import { loginWithCredentials } from '@/lib/permissions/service';

const loginSchema = z.object({
  username: z.string().trim().min(1, '请输入用户名').max(64),
  password: z.string().min(1, '请输入口令').max(128),
});

export async function POST(request: Request) {
  try {
    const rawBody = await parseJsonBody(request);
    const { username, password } = loginSchema.parse(rawBody);

    const db = getDb();
    const { token, user } = loginWithCredentials(db, username, password);

    const response = NextResponse.json({ user }, { status: 200 });
    response.cookies.set(SESSION_COOKIE_NAME, token, buildSessionCookieOptions());
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
