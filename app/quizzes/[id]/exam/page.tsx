'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Timer from '@/components/Timer';
import styles from './page.module.css';

interface Question {
  question_text: string;
  options: string[];
  correct_index: number;
  explanation?: string;
}

interface Quiz {
  id: number;
  title: string;
  durationMinutes: number;
  questions: Question[];
  category: { id: number; name: string };
  subcategory: { id: number; name: string } | null;
}

interface ExamSession {
  quizId: number;
  startTime: number; // epoch ms
  answers: Record<number, number>; // questionIndex -> optionIndex
}

const SESSION_KEY = (id: string) => `exam_session_${id}`;

export default function ExamPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [startTime, setStartTime] = useState<number>(0);
  const [endTime, setEndTime] = useState<number>(0);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submitted = useRef(false);

  // Load quiz and restore/init session
  useEffect(() => {
    async function init() {
      const res = await fetch(`/api/quizzes/${id}`);
      if (!res.ok) { router.push('/'); return; }
      const data: Quiz = await res.json();
      setQuiz(data);

      const durationMs = data.durationMinutes * 60 * 1000;

      // Check for existing session
      const stored = localStorage.getItem(SESSION_KEY(id));
      if (stored) {
        try {
          const session: ExamSession = JSON.parse(stored);
          if (
            session.quizId === data.id &&
            Date.now() < session.startTime + durationMs
          ) {
            // Resume session
            setStartTime(session.startTime);
            setEndTime(session.startTime + durationMs);
            setAnswers(session.answers);
            setLoading(false);
            return;
          }
        } catch { /* ignore */ }
      }

      // New session
      const now = Date.now();
      const session: ExamSession = { quizId: data.id, startTime: now, answers: {} };
      localStorage.setItem(SESSION_KEY(id), JSON.stringify(session));
      setStartTime(now);
      setEndTime(now + durationMs);
      setLoading(false);
    }
    init();
  }, [id, router]);

  // Warn on page leave
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (!submitted.current) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, []);

  const saveAnswer = useCallback(
    (qIdx: number, optIdx: number) => {
      setAnswers((prev) => {
        const next = { ...prev, [qIdx]: optIdx };
        // Persist to localStorage
        if (quiz) {
          const session: ExamSession = {
            quizId: quiz.id,
            startTime,
            answers: next,
          };
          localStorage.setItem(SESSION_KEY(id), JSON.stringify(session));
        }
        return next;
      });
    },
    [quiz, startTime, id]
  );

  const doSubmit = useCallback(
    async (auto: boolean) => {
      if (submitted.current || !quiz) return;
      submitted.current = true;
      setSubmitting(true);

      const timeTaken = Math.round((Date.now() - startTime) / 1000);
      const durationSeconds = quiz.durationMinutes * 60;
      const timeTakenSeconds = Math.min(timeTaken, durationSeconds);

      const answerSnapshots = quiz.questions.map((q, i) => {
        const sel = answers[i] ?? null;
        const isCorrect = sel === q.correct_index;
        return {
          question_text: q.question_text,
          options: q.options,
          selected_index: sel,
          correct_index: q.correct_index,
          is_correct: sel !== null && isCorrect,
          explanation: q.explanation,
        };
      });

      const score = answerSnapshots.filter((a) => a.is_correct).length;
      const total = quiz.questions.length;
      const percentage = (score / total) * 100;

      const body = {
        quizId: quiz.id,
        quizTitle: quiz.title,
        categoryName: quiz.category.name,
        subcategoryName: quiz.subcategory?.name ?? null,
        durationMinutesAllotted: quiz.durationMinutes,
        timeTakenSeconds,
        autoSubmitted: auto,
        score,
        totalQuestions: total,
        percentage,
        answers: answerSnapshots,
      };

      const res = await fetch('/api/attempts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const attempt = await res.json();
      localStorage.removeItem(SESSION_KEY(id));
      router.replace(`/quizzes/${id}/results/${attempt.id}`);
    },
    [quiz, startTime, answers, id, router]
  );

  const handleExpire = useCallback(() => {
    doSubmit(true);
  }, [doSubmit]);

  if (loading || !quiz) {
    return <div className="loading-page"><div className="spinner" /></div>;
  }

  const q = quiz.questions[currentQ];
  const answeredCount = Object.keys(answers).length;
  const totalQ = quiz.questions.length;
  const totalMs = quiz.durationMinutes * 60 * 1000;

  return (
    <div className={styles.examWrap}>
      {/* Top bar */}
      <div className={styles.topBar}>
        <span className={styles.qCounter}>س{currentQ + 1} / {totalQ}</span>
        <Timer endTime={endTime} totalMs={totalMs} onExpire={handleExpire} />
      </div>

      {/* Question */}
      <div className={styles.questionCard}>
        <p className={styles.questionText} dir="auto">{q.question_text}</p>
      </div>

      {/* Options */}
      <div className={styles.options}>
        {q.options.map((opt, i) => {
          const selected = answers[currentQ] === i;
          return (
            <button
              key={i}
              className={`${styles.option} ${selected ? styles.selected : ''}`}
              onClick={() => saveAnswer(currentQ, i)}
              id={`option-${currentQ}-${i}`}
            >
              <span className={styles.optLabel}>
                {['أ', 'ب', 'ت', 'ث', 'ج', 'ح'][i]}
              </span>
              <span dir="auto" className={styles.optText}>{opt}</span>
              {selected && <span className={styles.checkmark}>✓</span>}
            </button>
          );
        })}
      </div>

      {/* Question navigator */}
      <div className={styles.navigator}>
        <p className={styles.navLabel}>الأسئلة</p>
        <div className={styles.navGrid}>
          {quiz.questions.map((_, i) => (
            <button
              key={i}
              className={`${styles.navBtn} ${answers[i] !== undefined ? styles.navAnswered : ''} ${i === currentQ ? styles.navCurrent : ''}`}
              onClick={() => setCurrentQ(i)}
              id={`nav-q-${i}`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      </div>

      {/* Navigation + Submit */}
      <div className={styles.bottomBar}>
        <div className={styles.navArrows}>
          <button
            className="btn btn-secondary btn-sm"
            disabled={currentQ === 0}
            onClick={() => setCurrentQ((q) => q - 1)}
            id="prev-btn"
          >← السابق</button>
          <button
            className="btn btn-secondary btn-sm"
            disabled={currentQ === totalQ - 1}
            onClick={() => setCurrentQ((q) => q + 1)}
            id="next-btn"
          >التالي →</button>
        </div>
        <button
          className="btn btn-primary btn-sm"
          onClick={() => setShowConfirm(true)}
          disabled={submitting}
          id="submit-exam-btn"
        >تسليم</button>
      </div>

      {/* Confirm submit dialog */}
      {showConfirm && (
        <div className="modal-overlay" role="dialog" aria-modal="true">
          <div className="modal">
            <h2 className="modal-title">تسليم الاختبار</h2>
            <div className="modal-body">
              <p style={{ color: 'var(--text-secondary)' }}>
                أجبت عن <strong style={{ color: 'var(--text-primary)' }}>{answeredCount}</strong> من <strong style={{ color: 'var(--text-primary)' }}>{totalQ}</strong> سؤالاً.
                {answeredCount < totalQ && (
                  <><br /><span style={{ color: 'var(--warning)', fontSize: '0.88rem' }}>
                    الأسئلة غير المجاب عنها ستحسب خطأً.
                  </span></>
                )}
                <br /><br />هل تريد التسليم الآن؟
              </p>
            </div>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setShowConfirm(false)} disabled={submitting}>إلغاء</button>
              <button className="btn btn-primary" onClick={() => doSubmit(false)} disabled={submitting} id="confirm-submit-btn">
                {submitting ? 'جاري التسليم...' : 'تسليم'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
