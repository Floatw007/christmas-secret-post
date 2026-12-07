import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { DomainError } from '@/lib/permissions/service';

/**
 * Convert Zod validation and DomainError exceptions into consistent JSON error responses.
 */
export function handleApiError(error: unknown) {
  if (error instanceof DomainError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  if (error instanceof ZodError) {
    const firstIssue = error.issues[0]?.message || '请求参数格式不正确。';
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }
  console.error('[API Error]', error);
  return NextResponse.json({ error: '服务器开小差了，请稍后再试。' }, { status: 500 });
}

/**
 * Safely parse JSON request body, throwing DomainError(400) on malformed JSON.
 */
export async function parseJsonBody<T = unknown>(request: Request): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch {
    throw new DomainError(400, '请求体必须是合法的 JSON。');
  }
}
