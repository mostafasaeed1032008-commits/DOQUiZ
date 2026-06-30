'use client';

import Link from 'next/link';
import { AnswerSnapshot } from '@/lib/schema';
import styles from './ResultsView.module.css';

interface Attempt {
  id: number;
  quizId: number | null;
  quizTitle: string;
  categoryName: string;
  subcategoryName: string | null;
  dateTaken: number;
  durationMinutesAllotted: number;
  timeTakenSeconds: number;
  autoSubmitted: number;
  score: number;
  totalQuestions: number;
  percentage: number;
  answers: string; // JSON
}

interface ResultsViewProps {
  attempt: Attempt;
  showBackToQuiz?: boolean;
  quizId?: number | null;
}

function fmtTime(secs: number) {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}د ${s}ث`;
}

function scoreColor(pct: number) {
  if (pct >= 80) return '#22c55e';
  if (pct >= 60) return '#f59e0b';
  return '#ef4444';
}

export default function ResultsView({ attempt, showBackToQuiz, quizId }: ResultsViewProps) {
  const answers: AnswerSnapshot[] = JSON.parse(attempt.answers);
  const pct = Math.round(attempt.percentage);
  const color = scoreColor(attempt.percentage);

  const date = new Date(attempt.dateTaken * 1000).toLocaleString('ar-EG', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  return (
    <div className={styles.wrap}>
      {/* Summary header */}
      <div className={styles.summary}>
        <div className={styles.scoreCircle} style={{ '--score-color': color } as React.CSSProperties}>
          <span className={styles.scoreNum}>{attempt.score}/{attempt.totalQuestions}</span>
          <span className={styles.scorePct}>{pct}%</span>
        </div>
        <div className={styles.meta}>
          <h1 className={styles.quizTitle}>{attempt.quizTitle}</h1>
          <p className={styles.breadcrumb}>
            {attempt.categoryName}
            {attempt.subcategoryName && ` › ${attempt.subcategoryName}`}
          </p>
          <div className={styles.metaGrid}>
            <div className={styles.metaItem}>
              <span className={styles.metaLabel}>الوقت المستغرق</span>
              <span className={styles.metaVal}>{fmtTime(attempt.timeTakenSeconds)}</span>
            </div>
            <div className={styles.metaItem}>
              <span className={styles.metaLabel}>التاريخ</span>
              <span className={styles.metaVal}>{date}</span>
            </div>
            {attempt.autoSubmitted === 1 && (
              <div className={styles.autoTag}>⏰ تم التسليم تلقائياً</div>
            )}
          </div>
        </div>
      </div>

      {/* Question-by-question review */}
      <div className={styles.questions}>
        {answers.map((ans, i) => {
          const skipped = ans.selected_index === null;
          const correct = ans.is_correct;
          let status: 'correct' | 'wrong' | 'skipped' = 'skipped';
          if (!skipped) status = correct ? 'correct' : 'wrong';

          return (
            <div key={i} className={`${styles.qCard} ${styles[status]}`}>
              <div className={styles.qHeader}>
                <span className={styles.qNum}>س{i + 1}</span>
                <span className={styles.qStatus}>
                  {status === 'correct' && '✓ صحيح'}
                  {status === 'wrong' && '✗ خطأ'}
                  {status === 'skipped' && '— محذوف'}
                </span>
              </div>
              <p className={styles.qText} dir="auto">{ans.question_text}</p>
              <div className={styles.options}>
                {ans.options.map((opt, j) => {
                  const isCorrect = j === ans.correct_index;
                  const isSelected = j === ans.selected_index;
                  let cls = styles.option;
                  if (isCorrect) cls += ` ${styles.optCorrect}`;
                  if (isSelected && !isCorrect) cls += ` ${styles.optWrong}`;
                  return (
                    <div key={j} className={cls}>
                      <span className={styles.optLabel}>{String.fromCharCode(0x0627 + j)}</span>
                      <span dir="auto">{opt}</span>
                      {isCorrect && <span className={styles.optTag}>✓</span>}
                      {isSelected && !isCorrect && <span className={styles.optTag}>✗</span>}
                    </div>
                  );
                })}
              </div>
              {ans.explanation && (
                <div className={styles.explanation}>
                  <span className={styles.expLabel}>💡 التفسير: </span>
                  <span dir="auto">{ans.explanation}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Actions */}
      <div className={styles.actions}>
        {showBackToQuiz && quizId && (
          <Link href={`/quizzes/${quizId}`} className="btn btn-secondary">
            ← العودة للاختبار
          </Link>
        )}
        <Link href="/" className="btn btn-primary">
          🏠 الرئيسية
        </Link>
      </div>
    </div>
  );
}
