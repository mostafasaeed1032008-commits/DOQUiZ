import { db } from '@/lib/db';
import { quizAttempts } from '@/lib/schema';
import { eq } from 'drizzle-orm';
import { notFound } from 'next/navigation';
import ResultsView from '@/components/ResultsView';

export default async function ResultsPage({
  params,
}: {
  params: { id: string; attemptId: string };
}) {
  const attempt = db
    .select()
    .from(quizAttempts)
    .where(eq(quizAttempts.id, parseInt(params.attemptId)))
    .get();

  if (!attempt) notFound();

  return (
    <ResultsView
      attempt={attempt}
      showBackToQuiz
      quizId={attempt.quizId}
    />
  );
}
