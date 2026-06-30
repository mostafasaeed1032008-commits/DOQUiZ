import { db } from '@/lib/db';
import { quizAttempts } from '@/lib/schema';
import { eq } from 'drizzle-orm';
import { notFound } from 'next/navigation';
import ResultsView from '@/components/ResultsView';

export default async function HistoryAttemptPage({
  params,
}: {
  params: { attemptId: string };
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
      showBackToQuiz={attempt.quizId !== null}
      quizId={attempt.quizId}
    />
  );
}
