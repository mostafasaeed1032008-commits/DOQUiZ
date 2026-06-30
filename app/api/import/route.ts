import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { categories, subcategories, quizzes } from '@/lib/schema';
import { sql } from 'drizzle-orm';
import { validateImportJson, toQuestionObjects } from '@/lib/validators';

export async function POST(req: NextRequest) {
  const body = await req.json();
  const raw: string = body.json ?? '';

  const validation = validateImportJson(raw);
  if (!validation.valid || !validation.payload) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const payload = validation.payload;

  // Resolve or create category
  let cat = db
    .select()
    .from(categories)
    .where(sql`LOWER(TRIM(${categories.name})) = LOWER(TRIM(${payload.category}))`)
    .get();

  if (!cat) {
    cat = db
      .insert(categories)
      .values({ name: payload.category })
      .returning()
      .get()!;
  }

  // Resolve or create subcategory
  let sub: { id: number } | null = null;
  if (payload.subcategory) {
    let found = db
      .select()
      .from(subcategories)
      .where(
        sql`${subcategories.categoryId} = ${cat.id} AND LOWER(TRIM(${subcategories.name})) = LOWER(TRIM(${payload.subcategory}))`
      )
      .get();

    if (!found) {
      found = db
        .insert(subcategories)
        .values({ name: payload.subcategory, categoryId: cat.id })
        .returning()
        .get()!;
    }
    sub = found;
  }

  // Insert quiz
  const questions = toQuestionObjects(payload);
  const quiz = db
    .insert(quizzes)
    .values({
      categoryId: cat.id,
      subcategoryId: sub?.id ?? null,
      title: payload.quiz_title,
      durationMinutes: payload.duration_minutes,
      questions: JSON.stringify(questions),
    })
    .returning()
    .get();

  return NextResponse.json(
    {
      quiz: { ...quiz, questions },
      category: cat,
      subcategory: sub,
      categoryCreated: !cat.id, // will be false since we already fetched/created
    },
    { status: 201 }
  );
}

export async function PUT(req: NextRequest) {
  // Validate only — don't persist
  const body = await req.json();
  const raw: string = body.json ?? '';
  const validation = validateImportJson(raw);

  if (!validation.valid || !validation.payload) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const payload = validation.payload;

  // Check if category exists
  const existingCat = db
    .select()
    .from(categories)
    .where(sql`LOWER(TRIM(${categories.name})) = LOWER(TRIM(${payload.category}))`)
    .get();

  let existingSub = null;
  if (payload.subcategory && existingCat) {
    existingSub = db
      .select()
      .from(subcategories)
      .where(
        sql`${subcategories.categoryId} = ${existingCat.id} AND LOWER(TRIM(${subcategories.name})) = LOWER(TRIM(${payload.subcategory}))`
      )
      .get();
  }

  return NextResponse.json({
    valid: true,
    payload: {
      ...payload,
      questionCount: payload.questions.length,
    },
    categoryExists: !!existingCat,
    subcategoryExists: !!existingSub,
  });
}
