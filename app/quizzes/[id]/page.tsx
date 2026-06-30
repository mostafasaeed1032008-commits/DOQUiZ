'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Modal from '@/components/Modal';
import styles from './page.module.css';

interface QuizDetail {
  id: number;
  title: string;
  durationMinutes: number;
  questions: unknown[];
  category: { id: number; name: string };
  subcategory: { id: number; name: string } | null;
  attemptCount: number;
  bestPercentage: number | null;
  lastAttemptDate: number | null;
}

function fmtDate(ts: number) {
  return new Date(ts * 1000).toLocaleDateString('ar-EG', { dateStyle: 'medium' });
}

export default function QuizDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [quiz, setQuiz] = useState<QuizDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [showDelete, setShowDelete] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/quizzes/${id}`);
    if (!res.ok) { router.push('/'); return; }
    setQuiz(await res.json());
    setLoading(false);
  }, [id, router]);

  useEffect(() => { load(); }, [load]);

  async function handleDelete() {
    await fetch(`/api/quizzes/${id}`, { method: 'DELETE' });
    router.push('/');
  }

  function handleStart() {
    // Clear any previous session for this quiz before starting
    if (typeof window !== 'undefined') {
      localStorage.removeItem(`exam_session_${id}`);
    }
    router.push(`/quizzes/${id}/exam`);
  }

  if (loading) return <div className="loading-page"><div className="spinner" /></div>;
  if (!quiz) return null;

  return (
    <div>
      <div className="page-header">
        <div className="breadcrumb" style={{ marginBottom: 6 }}>
          <Link href="/">الرئيسية</Link>
          <span>›</span>
          <Link href={`/categories/${quiz.category.id}`}>{quiz.category.name}</Link>
          {quiz.subcategory && (
            <>
              <span>›</span>
              <Link href={`/categories/${quiz.category.id}/subcategories/${quiz.subcategory.id}`}>
                {quiz.subcategory.name}
              </Link>
            </>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <h1 dir="auto" style={{ flex: 1, marginLeft: 12 }}>{quiz.title}</h1>
          <button className="btn btn-ghost btn-sm" onClick={() => setShowDelete(true)} id="delete-quiz-btn">🗑️</button>
        </div>
      </div>

      <div className="container" style={{ paddingTop: 20 }}>
        {/* Quiz meta */}
        <div className={styles.metaCard}>
          <div className={styles.metaItem}>
            <span className={styles.metaIcon}>❓</span>
            <div>
              <p className={styles.metaVal}>{quiz.questions.length}</p>
              <p className={styles.metaLabel}>سؤال</p>
            </div>
          </div>
          <div className={styles.divider} />
          <div className={styles.metaItem}>
            <span className={styles.metaIcon}>⏱</span>
            <div>
              <p className={styles.metaVal}>{quiz.durationMinutes}</p>
              <p className={styles.metaLabel}>دقيقة</p>
            </div>
          </div>
          {quiz.attemptCount > 0 && (
            <>
              <div className={styles.divider} />
              <div className={styles.metaItem}>
                <span className={styles.metaIcon}>🎯</span>
                <div>
                  <p className={styles.metaVal}>{quiz.attemptCount}</p>
                  <p className={styles.metaLabel}>محاولة</p>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Previous attempts summary */}
        {quiz.attemptCount > 0 && (
          <div className={styles.historyCard}>
            <p className={styles.histTitle}>أداؤ سابق</p>
            <div style={{ display: 'flex', gap: 24 }}>
              <div>
                <p className={styles.histVal} style={{ color: quiz.bestPercentage! >= 80 ? 'var(--success)' : quiz.bestPercentage! >= 60 ? 'var(--warning)' : 'var(--error)' }}>
                  {Math.round(quiz.bestPercentage!)}%
                </p>
                <p className={styles.histLabel}>أفضل نتيجة</p>
              </div>
              {quiz.lastAttemptDate && (
                <div>
                  <p className={styles.histVal}>{fmtDate(quiz.lastAttemptDate)}</p>
                  <p className={styles.histLabel}>آخر محاولة</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Start button */}
        <button className="btn btn-primary btn-lg" onClick={handleStart} id="start-exam-btn">
          ▶ بدء الاختبار
        </button>
      </div>

      {showDelete && (
        <Modal title="حذف الاختبار" onClose={() => setShowDelete(false)}
          actions={
            <>
              <button className="btn btn-secondary" onClick={() => setShowDelete(false)}>إلغاء</button>
              <button className="btn btn-danger" onClick={handleDelete} id="confirm-delete-quiz-btn">حذف</button>
            </>
          }
        >
          <p style={{ color: 'var(--text-secondary)' }}>
            هل تريد حذف اختبار <strong style={{ color: 'var(--text-primary)' }}>{quiz.title}</strong>؟
            <br /><br />
            <span style={{ color: 'var(--success)', fontSize: '0.85rem' }}>✓ جميع المحاولات السابقة ستظل محفوظة في السجل.</span>
          </p>
        </Modal>
      )}
    </div>
  );
}
