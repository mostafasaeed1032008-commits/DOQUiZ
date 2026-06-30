import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { quizzes, quizAttempts, categories, subcategories } from '@/lib/schema';
import { eq, desc } from 'drizzle-orm';

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = parseInt(params.id);
  const quiz = db.select().from(quizzes).where(eq(quizzes.id, id)).get();
  if (!quiz) return NextResponse.json({ error: 'غير موجود' }, { status: 404 });

  const cat = db.select().from(categories).where(eq(categories.id, quiz.categoryId)).get();
  const sub = quiz.subcategoryId
    ? db.select().from(subcategories).where(eq(subcategories.id, quiz.subcategoryId)).get()
    : null;

  const attempts = db
    .select()
    .from(quizAttempts)
    .where(eq(quizAttempts.quizId, id))
    .orderBy(desc(quizAttempts.dateTaken))
    .all();

  const bestAttempt =
    attempts.length > 0
      ? attempts.reduce((best, a) => (a.percentage > best.percentage ? a : best))
      : null;

  return NextResponse.json({
    ...quiz,
    questions: JSON.parse(quiz.questions),
    category: cat,
    subcategory: sub,
    attemptCount: attempts.length,
    bestPercentage: bestAttempt?.percentage ?? null,
    lastAttemptDate: attempts[0]?.dateTaken ?? null,
  });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = parseInt(params.id);
  db.delete(quizzes).where(eq(quizzes.id, id)).run();
  return NextResponse.json({ ok: true });
}
