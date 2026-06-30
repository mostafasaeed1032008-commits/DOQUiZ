'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import styles from './page.module.css';

interface Preview {
  payload: {
    category: string;
    subcategory: string | null;
    quiz_title: string;
    duration_minutes: number;
    questionCount: number;
  };
  categoryExists: boolean;
  subcategoryExists: boolean;
}

const EXAMPLE = JSON.stringify(
  {
    category: 'تشريح',
    subcategory: 'الجهاز العصبي',
    quiz_title: 'امتحان الأعصاب القحفية',
    duration_minutes: 20,
    questions: [
      {
        question: 'كم عدد الأعصاب القحفية؟',
        options: ['10', '12', '14', '16'],
        correct_index: 1,
        explanation: 'يوجد 12 زوج من الأعصاب القحفية تخرج مباشرة من المخ',
      },
    ],
  },
  null,
  2
);

export default function ImportPage() {
  const router = useRouter();
  const [json, setJson] = useState('');
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<Preview | null>(null);
  const [validating, setValidating] = useState(false);
  const [importing, setImporting] = useState(false);
  const [showExample, setShowExample] = useState(false);

  async function handleValidate() {
    if (!json.trim()) { setError('الحقل فارغ'); return; }
    setValidating(true);
    setError('');
    setPreview(null);
    try {
      const res = await fetch('/api/import', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ json }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? 'خطأ غير محدد'); return; }
      setPreview(data);
    } finally {
      setValidating(false);
    }
  }

  async function handleImport() {
    setImporting(true);
    try {
      const res = await fetch('/api/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ json }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? 'خطأ'); return; }
      router.push(`/quizzes/${data.quiz.id}`);
    } finally {
      setImporting(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1>استيراد اختبار</h1>
        <p>الصق JSON الاختبار واضغط على مراجعة</p>
      </div>

      <div className="container" style={{ paddingTop: 16 }}>
        {/* JSON textarea */}
        <div className="form-group">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label className="form-label">جسم الاختبار (JSON)</label>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => setShowExample(!showExample)}
              id="show-example-btn"
            >
              {showExample ? 'إخفاء المثال' : 'عرض مثال'}
            </button>
          </div>

          {showExample && (
            <div className={styles.example}>
              <pre dir="ltr">{EXAMPLE}</pre>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => { setJson(EXAMPLE); setShowExample(false); setPreview(null); setError(''); }}
                id="use-example-btn"
              >استخدام المثال</button>
            </div>
          )}

          <textarea
            className={`form-textarea ${styles.jsonArea}`}
            dir="ltr"
            value={json}
            onChange={(e) => { setJson(e.target.value); setPreview(null); setError(''); }}
            placeholder='{"category": "...", "quiz_title": "...", ...}'
            spellCheck={false}
            id="json-input"
          />
        </div>

        {/* Error */}
        {error && (
          <div className={styles.errorBox}>
            <span>⚠️</span>
            <p dir="auto">{error}</p>
          </div>
        )}

        {/* Validate button */}
        {!preview && (
          <button
            className="btn btn-primary w-full"
            onClick={handleValidate}
            disabled={validating || !json.trim()}
            id="validate-btn"
          >
            {validating ? 'جاري التحقق...' : 'مراجعة ومعاينة'}
          </button>
        )}

        {/* Preview card */}
        {preview && (
          <div className={styles.previewCard}>
            <p className={styles.previewTitle}>معاينة الاختبار</p>

            <div className={styles.previewGrid}>
              <div className={styles.previewRow}>
                <span className={styles.previewLabel}>العنوان</span>
                <span className={styles.previewVal} dir="auto">{preview.payload.quiz_title}</span>
              </div>
              <div className={styles.previewRow}>
                <span className={styles.previewLabel}>التصنيف</span>
                <span className={styles.previewVal}>
                  <span dir="auto">{preview.payload.category}</span>
                  {!preview.categoryExists && <span className="badge badge-accent" style={{ marginRight: 6 }}>جديد</span>}
                </span>
              </div>
              {preview.payload.subcategory && (
                <div className={styles.previewRow}>
                  <span className={styles.previewLabel}>تصنيف فرعي</span>
                  <span className={styles.previewVal}>
                    <span dir="auto">{preview.payload.subcategory}</span>
                    {!preview.subcategoryExists && <span className="badge badge-accent" style={{ marginRight: 6 }}>جديد</span>}
                  </span>
                </div>
              )}
              <div className={styles.previewRow}>
                <span className={styles.previewLabel}>عدد الأسئلة</span>
                <span className={styles.previewVal}>{preview.payload.questionCount}</span>
              </div>
              <div className={styles.previewRow}>
                <span className={styles.previewLabel}>المدة</span>
                <span className={styles.previewVal}>{preview.payload.duration_minutes} دقيقة</span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-secondary" onClick={() => setPreview(null)} id="re-edit-btn">تعديل</button>
              <button
                className="btn btn-primary"
                style={{ flex: 1 }}
                onClick={handleImport}
                disabled={importing}
                id="confirm-import-btn"
              >
                {importing ? 'جاري الاستيراد...' : 'تأكيد الاستيراد ✓'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
