import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { subcategories, quizzes } from '@/lib/schema';
import { eq, sql } from 'drizzle-orm';

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = parseInt(params.id);
  const sub = db.select().from(subcategories).where(eq(subcategories.id, id)).get();
  if (!sub) return NextResponse.json({ error: 'غير موجود' }, { status: 404 });

  const qList = db
    .select()
    .from(quizzes)
    .where(eq(quizzes.subcategoryId, id))
    .all()
    .map((q) => ({ ...q, questions: JSON.parse(q.questions) }));

  return NextResponse.json({ ...sub, quizzes: qList });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = parseInt(params.id);
  const body = await req.json();
  const name = (body.name ?? '').trim();
  if (!name) return NextResponse.json({ error: 'الاسم مطلوب' }, { status: 400 });

  const sub = db.select().from(subcategories).where(eq(subcategories.id, id)).get();
  if (!sub) return NextResponse.json({ error: 'غير موجود' }, { status: 404 });

  const existing = db
    .select()
    .from(subcategories)
    .where(
      sql`${subcategories.categoryId} = ${sub.categoryId} AND LOWER(TRIM(${subcategories.name})) = LOWER(TRIM(${name})) AND ${subcategories.id} != ${id}`
    )
    .get();

  if (existing) return NextResponse.json({ error: 'الاسم موجود بالفعل' }, { status: 409 });

  const result = db
    .update(subcategories)
    .set({ name })
    .where(eq(subcategories.id, id))
    .returning()
    .get();

  return NextResponse.json(result);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = parseInt(params.id);
  db.delete(subcategories).where(eq(subcategories.id, id)).run();
  return NextResponse.json({ ok: true });
}
