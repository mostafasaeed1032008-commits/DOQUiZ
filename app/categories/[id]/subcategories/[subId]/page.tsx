'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import styles from './page.module.css';

interface Quiz {
  id: number;
  title: string;
  durationMinutes: number;
  questions: unknown[];
}

interface Subcategory {
  id: number;
  name: string;
  categoryId: number;
  quizzes: Quiz[];
}

export default function SubcategoryPage() {
  const { id, subId } = useParams<{ id: string; subId: string }>();
  const router = useRouter();
  const [sub, setSub] = useState<Subcategory | null>(null);
  const [catName, setCatName] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [subRes, catRes] = await Promise.all([
      fetch(`/api/subcategories/${subId}`),
      fetch(`/api/categories/${id}`),
    ]);
    if (!subRes.ok) { router.push(`/categories/${id}`); return; }
    const subData = await subRes.json();
    const catData = await catRes.json();
    setSub(subData);
    setCatName(catData.name);
    setLoading(false);
  }, [id, subId, router]);

  useEffect(() => { load(); }, [load]);

  if (loading) return <div className="loading-page"><div className="spinner" /></div>;
  if (!sub) return null;

  return (
    <div>
      <div className="page-header">
        <div className="breadcrumb" style={{ marginBottom: 6 }}>
          <Link href="/">الرئيسية</Link>
          <span>›</span>
          <Link href={`/categories/${id}`}>{catName}</Link>
          <span>›</span>
          <span style={{ color: 'var(--text-secondary)' }}>{sub.name}</span>
        </div>
        <h1 dir="auto">{sub.name}</h1>
      </div>

      {sub.quizzes.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📭</div>
          <h2>لا توجد اختبارات بعد</h2>
          <p>استورد اختباراً وأشر إلى هذا التصنيف الفرعي</p>
          <Link href="/import" className="btn btn-primary" style={{ marginTop: 8 }}>📥 استيراد اختبار</Link>
        </div>
      ) : (
        <div className="card-list">
          {sub.quizzes.map((quiz) => (
            <Link key={quiz.id} href={`/quizzes/${quiz.id}`} className={`card ${styles.quizCard}`}>
              <div>
                <p className={styles.quizTitle} dir="auto">{quiz.title}</p>
                <p className={styles.quizMeta}>{quiz.questions.length} سؤال · {quiz.durationMinutes} دقيقة</p>
              </div>
              <span className={styles.arrow}>›</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
