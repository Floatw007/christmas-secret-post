import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { readSessionCookieToken, requireAdminFromRequest } from '@/lib/permissions/guards';
import { handleApiError } from '@/lib/permissions/http';
import { adminResetPassword } from '@/lib/permissions/service';

const resetPasswordSchema = z
  .object({
    password: z.string().trim().min(4).max(64).optional(),
  })
  .optional();

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const db = getDb();
    const token = await readSessionCookieToken();
    const guard = requireAdminFromRequest(db, token);
    if (!guard.ok) {
      return NextResponse.json({ error: guard.error }, { status: guard.status });
    }

    const rawText = await request.text();
    const parsedBody = rawText.trim()
      ? resetPasswordSchema.parse(JSON.parse(rawText))
      : undefined;

    const { id } = await context.params;
    const result = adminResetPassword(db, id, parsedBody?.password);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: '请求体必须是合法的 JSON。' }, { status: 400 });
    }
    return handleApiError(error);
  }
}
