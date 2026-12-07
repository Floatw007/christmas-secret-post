import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { readSessionCookieToken, requireAdminFromRequest } from '@/lib/permissions/guards';
import { handleApiError, parseJsonBody } from '@/lib/permissions/http';
import { adminCreateParticipant, adminListParticipants } from '@/lib/permissions/service';

const createParticipantSchema = z.object({
  realName: z.string().trim().min(1, '请填写成员真实姓名').max(40),
  username: z
    .string()
    .trim()
    .min(2, '用户名至少 2 位')
    .max(32)
    .regex(/^[a-zA-Z0-9._-]+$/, '用户名仅支持字母、数字、点、下划线或连字符'),
  codename: z.string().trim().max(32).optional(),
  password: z.string().trim().min(4).max(64).optional(),
  role: z.enum(['participant', 'admin']).optional(),
});

export async function GET() {
  try {
    const db = getDb();
    const token = await readSessionCookieToken();
    const guard = requireAdminFromRequest(db, token);
    if (!guard.ok) {
      return NextResponse.json({ error: guard.error }, { status: guard.status });
    }

    const participants = adminListParticipants(db);
    return NextResponse.json({ participants }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const db = getDb();
    const token = await readSessionCookieToken();
    const guard = requireAdminFromRequest(db, token);
    if (!guard.ok) {
      return NextResponse.json({ error: guard.error }, { status: guard.status });
    }

    const rawBody = await parseJsonBody(request);
    const parsed = createParticipantSchema.parse(rawBody);
    const result = adminCreateParticipant(db, parsed);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
