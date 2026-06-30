'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import styles from './page.module.css';

interface Attempt {
  id: number;
  quizTitle: string;
  categoryName: string;
  subcategoryName: string | null;
  dateTaken: number;
  score: number;
  totalQuestions: number;
  percentage: number;
  autoSubmitted: number;
  timeTakenSeconds: number;
}

function scoreColor(pct: number) {
  if (pct >= 80) return '#22c55e';
  if (pct >= 60) return '#f59e0b';
  return '#ef4444';
}

function fmtDate(ts: number) {
  return new Date(ts * 1000).toLocaleString('ar-EG', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

export default function HistoryPage() {
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'date' | 'score'>('date');
  const [categories, setCategories] = useState<string[]>([]);

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (categoryFilter) params.set('category', categoryFilter);
    if (dateFilter !== 'all') params.set('date', dateFilter);
    const res = await fetch(`/api/attempts?${params}`);
    const data: Attempt[] = await res.json();
    setAttempts(data);

    // Extract unique categories
    const cats = [...new Set(data.map((a) => a.categoryName))];
    setCategories(cats);
    setLoading(false);
  }, [categoryFilter, dateFilter]);

  useEffect(() => { load(); }, [load]);

  const sorted = [...attempts].sort((a, b) => {
    if (sortBy === 'score') return b.percentage - a.percentage;
    return b.dateTaken - a.dateTaken;
  });

  const totalExams = attempts.length;
  const avgPct =
    attempts.length > 0
      ? Math.round(attempts.reduce((s, a) => s + a.percentage, 0) / attempts.length)
      : 0;

  if (loading) return <div className="loading-page"><div className="spinner" /></div>;

  return (
    <div>
      <div className="page-header">
        <h1>السجل</h1>
        {totalExams > 0 && (
          <p>{totalExams} اختبار · متوسط {avgPct}%</p>
        )}
      </div>

      {/* Summary strip */}
      {totalExams > 0 && (
        <div className={styles.summaryStrip}>
          <div className={styles.summaryItem}>
            <p className={styles.summaryVal}>{totalExams}</p>
            <p className={styles.summaryLabel}>إجمالي الاختبارات</p>
          </div>
          <div className={styles.summaryItem} style={{ color: scoreColor(avgPct) }}>
            <p className={styles.summaryVal}>{avgPct}%</p>
            <p className={styles.summaryLabel}>المتوسط العام</p>
          </div>
        </div>
      )}

      {/* Filters */}
      {attempts.length > 0 && (
        <div className={styles.filters}>
          <select
            className={`form-select ${styles.filterSelect}`}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            id="category-filter"
          >
            <option value="">جميع التصنيفات</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            className={`form-select ${styles.filterSelect}`}
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            id="date-filter"
          >
            <option value="all">كل الأوقات</option>
            <option value="week">هذا الأسبوع</option>
            <option value="month">هذا الشهر</option>
          </select>
          <select
            className={`form-select ${styles.filterSelect}`}
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'date' | 'score')}
            id="sort-filter"
          >
            <option value="date">ترتيب: التاريخ</option>
            <option value="score">ترتيب: النتيجة</option>
          </select>
        </div>
      )}

      {sorted.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📊</div>
          <h2>{categoryFilter || dateFilter !== 'all' ? 'لا توجد نتائج للفلتر المحدد' : 'لا توجد محاولات بعد'}</h2>
          {!categoryFilter && dateFilter === 'all' && (
            <p>ابدأ اختباراً لتظهر النتائج هنا</p>
          )}
        </div>
      ) : (
        <div className={styles.list}>
          {sorted.map((attempt) => {
            const color = scoreColor(attempt.percentage);
            return (
              <Link key={attempt.id} href={`/history/${attempt.id}`} className={styles.row}>
                <div
                  className={styles.scoreDot}
                  style={{ background: color }}
                />
                <div className={styles.rowBody}>
                  <p className={styles.rowTitle} dir="auto">{attempt.quizTitle}</p>
                  <p className={styles.rowBreadcrumb}>
                    {attempt.categoryName}
                    {attempt.subcategoryName && ` › ${attempt.subcategoryName}`}
                    {' · '}{fmtDate(attempt.dateTaken)}
                  </p>
                </div>
                <div className={styles.rowScore} style={{ color }}>
                  {attempt.score}/{attempt.totalQuestions}
                  <span className={styles.rowPct}>{Math.round(attempt.percentage)}%</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
