import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { categories, subcategories, quizzes } from '@/lib/schema';
import { eq, sql } from 'drizzle-orm';

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = parseInt(params.id);
  const cat = db.select().from(categories).where(eq(categories.id, id)).get();
  if (!cat) return NextResponse.json({ error: 'غير موجود' }, { status: 404 });

  const subs = db
    .select()
    .from(subcategories)
    .where(eq(subcategories.categoryId, id))
    .orderBy(subcategories.createdAt)
    .all();

  const subsWithCount = subs.map((sub) => {
    const c = db
      .select({ count: sql<number>`count(*)` })
      .from(quizzes)
      .where(eq(quizzes.subcategoryId, sub.id))
      .get();
    return { ...sub, quizCount: c?.count ?? 0 };
  });

  const directQuizzes = db
    .select()
    .from(quizzes)
    .where(eq(quizzes.categoryId, id))
    .all()
    .map((q) => ({ ...q, questions: JSON.parse(q.questions) }));

  return NextResponse.json({ ...cat, subcategories: subsWithCount, directQuizzes });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = parseInt(params.id);
  const body = await req.json();
  const name = (body.name ?? '').trim();
  if (!name) return NextResponse.json({ error: 'الاسم مطلوب' }, { status: 400 });

  const existing = db
    .select()
    .from(categories)
    .where(sql`LOWER(TRIM(${categories.name})) = LOWER(TRIM(${name})) AND ${categories.id} != ${id}`)
    .get();

  if (existing) return NextResponse.json({ error: 'الاسم موجود بالفعل' }, { status: 409 });

  const result = db
    .update(categories)
    .set({ name, icon: body.icon?.trim() || null, color: body.color?.trim() || null })
    .where(eq(categories.id, id))
    .returning()
    .get();

  if (!result) return NextResponse.json({ error: 'غير موجود' }, { status: 404 });
  return NextResponse.json(result);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = parseInt(params.id);
  db.delete(categories).where(eq(categories.id, id)).run();
  return NextResponse.json({ ok: true });
}
