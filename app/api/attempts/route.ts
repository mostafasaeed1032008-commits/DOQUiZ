import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { quizAttempts } from '@/lib/schema';
import { desc } from 'drizzle-orm';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const categoryFilter = searchParams.get('category');
  const dateFilter = searchParams.get('date'); // 'week' | 'month' | 'all'

  let query = db.select().from(quizAttempts);
  const attempts = query.orderBy(desc(quizAttempts.dateTaken)).all();

  let filtered = attempts;

  if (categoryFilter) {
    filtered = filtered.filter(
      (a) => a.categoryName.toLowerCase() === categoryFilter.toLowerCase()
    );
  }

  if (dateFilter && dateFilter !== 'all') {
    const now = Date.now() / 1000;
    const cutoff = dateFilter === 'week' ? now - 7 * 86400 : now - 30 * 86400;
    filtered = filtered.filter((a) => a.dateTaken >= cutoff);
  }

  return NextResponse.json(filtered);
}

export async function POST(req: NextRequest) {
  const body = await req.json();

  const result = db
    .insert(quizAttempts)
    .values({
      quizId: body.quizId ?? null,
      quizTitle: body.quizTitle,
      categoryName: body.categoryName,
      subcategoryName: body.subcategoryName ?? null,
      dateTaken: Math.floor(Date.now() / 1000),
      durationMinutesAllotted: body.durationMinutesAllotted,
      timeTakenSeconds: body.timeTakenSeconds,
      autoSubmitted: body.autoSubmitted ? 1 : 0,
      score: body.score,
      totalQuestions: body.totalQuestions,
      percentage: body.percentage,
      answers: JSON.stringify(body.answers),
    })
    .returning()
    .get();

  return NextResponse.json(result, { status: 201 });
}
