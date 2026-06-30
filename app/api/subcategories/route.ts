import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { subcategories } from '@/lib/schema';
import { eq, sql } from 'drizzle-orm';

export async function POST(req: NextRequest) {
  const body = await req.json();
  const name = (body.name ?? '').trim();
  const categoryId = parseInt(body.categoryId);

  if (!name) return NextResponse.json({ error: 'الاسم مطلوب' }, { status: 400 });
  if (!categoryId) return NextResponse.json({ error: 'categoryId مطلوب' }, { status: 400 });

  const existing = db
    .select()
    .from(subcategories)
    .where(
      sql`${subcategories.categoryId} = ${categoryId} AND LOWER(TRIM(${subcategories.name})) = LOWER(TRIM(${name}))`
    )
    .get();

  if (existing) return NextResponse.json({ error: 'هذا التصنيف الفرعي موجود بالفعل' }, { status: 409 });

  const result = db
    .insert(subcategories)
    .values({ name, categoryId })
    .returning()
    .get();

  return NextResponse.json(result, { status: 201 });
}
