import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { quizAttempts } from '@/lib/schema';
import { eq } from 'drizzle-orm';

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = parseInt(params.id);
  const attempt = db
    .select()
    .from(quizAttempts)
    .where(eq(quizAttempts.id, id))
    .get();

  if (!attempt) return NextResponse.json({ error: 'غير موجود' }, { status: 404 });
  return NextResponse.json(attempt);
}
