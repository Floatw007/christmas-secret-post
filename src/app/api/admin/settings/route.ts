import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { readSessionCookieToken, requireAdminFromRequest } from '@/lib/permissions/guards';
import { handleApiError, parseJsonBody } from '@/lib/permissions/http';
import { adminUpdateSettings, getPartySettings } from '@/lib/permissions/service';

const updateSettingsSchema = z.object({
  partyTitle: z.string().trim().min(1).max(60).optional(),
  partyDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, '日期格式需为 YYYY-MM-DD').optional(),
  budgetHint: z.string().trim().min(1).max(40).optional(),
  questionnaireLocked: z.boolean().optional(),
});

export async function GET() {
  try {
    const db = getDb();
    const token = await readSessionCookieToken();
    const guard = requireAdminFromRequest(db, token);
    if (!guard.ok) {
      return NextResponse.json({ error: guard.error }, { status: guard.status });
    }

    const settings = getPartySettings(db);
    return NextResponse.json({ settings }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const db = getDb();
    const token = await readSessionCookieToken();
    const guard = requireAdminFromRequest(db, token);
    if (!guard.ok) {
      return NextResponse.json({ error: guard.error }, { status: guard.status });
    }

    const rawBody = await parseJsonBody(request);
    const parsed = updateSettingsSchema.parse(rawBody);
    const settings = adminUpdateSettings(db, parsed);
    return NextResponse.json({ settings }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
