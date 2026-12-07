import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { readSessionCookieToken, requireUserFromRequest } from '@/lib/permissions/guards';
import { handleApiError, parseJsonBody } from '@/lib/permissions/http';
import { sendSecretNote } from '@/lib/permissions/wishlist-service';

const sendNoteSchema = z.object({
  questionText: z
    .string()
    .trim()
    .min(1, '请写下你想追问的问题')
    .max(100, '小纸条问题请控制在 100 字以内'),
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
    const { questionText } = sendNoteSchema.parse(rawBody);
    const note = sendSecretNote(db, guard.user.id, questionText);
    return NextResponse.json({ note }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
