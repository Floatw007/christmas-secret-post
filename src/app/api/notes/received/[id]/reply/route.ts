import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { readSessionCookieToken, requireUserFromRequest } from '@/lib/permissions/guards';
import { handleApiError, parseJsonBody } from '@/lib/permissions/http';
import { replyToReceivedNote } from '@/lib/permissions/wishlist-service';

const replyNoteSchema = z.object({
  answerText: z
    .string()
    .trim()
    .min(1, '请填写你的回复内容')
    .max(150, '回信内容请控制在 150 字以内'),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const db = getDb();
    const token = await readSessionCookieToken();
    const guard = requireUserFromRequest(db, token);
    if (!guard.ok) {
      return NextResponse.json({ error: guard.error }, { status: guard.status });
    }

    const rawBody = await parseJsonBody(request);
    const { answerText } = replyNoteSchema.parse(rawBody);
    const { id } = await context.params;
    const note = replyToReceivedNote(db, guard.user.id, id, answerText);
    return NextResponse.json({ note }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
