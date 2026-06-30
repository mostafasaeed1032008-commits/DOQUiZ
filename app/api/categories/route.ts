import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { categories, subcategories, quizzes } from '@/lib/schema';
import { eq, sql } from 'drizzle-orm';

export async function GET() {
  const cats = db.select().from(categories).orderBy(categories.createdAt).all();

  // Get quiz counts per category (direct + via subcategories)
  const result = cats.map((cat) => {
    const directCount = db
      .select({ count: sql<number>`count(*)` })
      .from(quizzes)
      .where(eq(quizzes.categoryId, cat.id))
      .get();

    const subs = db
      .select()
      .from(subcategories)
      .where(eq(subcategories.categoryId, cat.id))
      .all();

    const subQuizCount = subs.reduce((acc, sub) => {
      const c = db
        .select({ count: sql<number>`count(*)` })
        .from(quizzes)
        .where(eq(quizzes.subcategoryId, sub.id))
        .get();
      return acc + (c?.count ?? 0);
    }, 0);

    return {
      ...cat,
      quizCount: (directCount?.count ?? 0) + subQuizCount,
      subcategoryCount: subs.length,
    };
  });

  return NextResponse.json(result);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const name = (body.name ?? '').trim();
  if (!name) {
    return NextResponse.json({ error: 'الاسم مطلوب' }, { status: 400 });
  }

  // Case-insensitive unique check
  const existing = db
    .select()
    .from(categories)
    .where(sql`LOWER(TRIM(${categories.name})) = LOWER(TRIM(${name}))`)
    .get();

  if (existing) {
    return NextResponse.json({ error: 'هذا التصنيف موجود بالفعل' }, { status: 409 });
  }

  const result = db
    .insert(categories)
    .values({
      name,
      icon: body.icon?.trim() || null,
      color: body.color?.trim() || null,
    })
    .returning()
    .get();

  return NextResponse.json(result, { status: 201 });
}
