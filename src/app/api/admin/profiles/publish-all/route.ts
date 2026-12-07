import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { readSessionCookieToken, requireAdminFromRequest } from '@/lib/permissions/guards';
import { handleApiError } from '@/lib/permissions/http';
import { adminPublishAllReadyProfiles } from '@/lib/permissions/admin-review-service';

const publishAllSchema = z
  .object({
    includeWarned: z.boolean().optional(),
  })
  .optional();

export async function POST(request: Request) {
  try {
    const db = getDb();
    const token = await readSessionCookieToken();
    const guard = requireAdminFromRequest(db, token);
    if (!guard.ok) {
      return NextResponse.json({ error: guard.error }, { status: guard.status });
    }

    const rawText = await request.text();
    const parsed = rawText.trim()
      ? publishAllSchema.parse(JSON.parse(rawText))
      : undefined;

    const result = adminPublishAllReadyProfiles(db, {
      includeWarned: parsed?.includeWarned ?? false,
    });
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: '请求体必须是合法的 JSON。' }, { status: 400 });
    }
    return handleApiError(error);
  }
}
