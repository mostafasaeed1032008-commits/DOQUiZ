import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { quizzes } from '@/lib/schema';

export async function GET() {
  const result = db.select().from(quizzes).all();
  return NextResponse.json(result);
}
