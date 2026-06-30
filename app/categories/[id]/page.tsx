'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Modal from '@/components/Modal';
import styles from './page.module.css';

interface Subcategory {
  id: number;
  name: string;
  quizCount: number;
}

interface Quiz {
  id: number;
  title: string;
  durationMinutes: number;
  questions: unknown[];
}

interface Category {
  id: number;
  name: string;
  icon: string | null;
  color: string | null;
  subcategories: Subcategory[];
  directQuizzes: Quiz[];
}

export default function CategoryPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [cat, setCat] = useState<Category | null>(null);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showAddSub, setShowAddSub] = useState(false);
  const [editSub, setEditSub] = useState<Subcategory | null>(null);
  const [deleteSub, setDeleteSub] = useState<Subcategory | null>(null);
  const [showEditCat, setShowEditCat] = useState(false);
  const [showDeleteCat, setShowDeleteCat] = useState(false);
  const [subForm, setSubForm] = useState({ name: '' });
  const [catForm, setCatForm] = useState({ name: '', icon: '', color: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/categories/${id}`);
    if (!res.ok) { router.push('/'); return; }
    const data = await res.json();
    setCat(data);
    setLoading(false);
  }, [id, router]);

  useEffect(() => { load(); }, [load]);

  async function handleSaveSub() {
    const name = subForm.name.trim();
    if (!name) { setError('الاسم مطلوب'); return; }
    setSaving(true); setError('');
    try {
      const url = editSub ? `/api/subcategories/${editSub.id}` : '/api/subcategories';
      const method = editSub ? 'PATCH' : 'POST';
      const body = editSub ? { name } : { name, categoryId: id };
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) { const d = await res.json(); setError(d.error ?? 'خطأ'); return; }
      setShowAddSub(false); setEditSub(null); load();
    } finally { setSaving(false); }
  }

  async function handleDeleteSub() {
    if (!deleteSub) return;
    await fetch(`/api/subcategories/${deleteSub.id}`, { method: 'DELETE' });
    setDeleteSub(null); load();
  }

  async function handleSaveCat() {
    const name = catForm.name.trim();
    if (!name) { setError('الاسم مطلوب'); return; }
    setSaving(true); setError('');
    try {
      const res = await fetch(`/api/categories/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, icon: catForm.icon, color: catForm.color }),
      });
      if (!res.ok) { const d = await res.json(); setError(d.error ?? 'خطأ'); return; }
      setShowEditCat(false); load();
    } finally { setSaving(false); }
  }

  async function handleDeleteCat() {
    await fetch(`/api/categories/${id}`, { method: 'DELETE' });
    router.push('/');
  }

  if (loading) return <div className="loading-page"><div className="spinner" /></div>;
  if (!cat) return null;

  const isEmpty = cat.subcategories.length === 0 && cat.directQuizzes.length === 0;

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div className="breadcrumb" style={{ marginBottom: 6 }}>
          <Link href="/">الرئيسية</Link>
          <span>›</span>
          <span style={{ color: 'var(--text-secondary)' }}>{cat.name}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h1>{cat.icon && <span style={{ marginLeft: 8 }}>{cat.icon}</span>}{cat.name}</h1>
          <div style={{ display: 'flex', gap: 6 }}>
            <button className="btn btn-ghost btn-sm" onClick={() => { setCatForm({ name: cat.name, icon: cat.icon ?? '', color: cat.color ?? '' }); setError(''); setShowEditCat(true); }} id="edit-cat-btn">✏️</button>
            <button className="btn btn-ghost btn-sm" onClick={() => setShowDeleteCat(true)} id="delete-cat-btn">🗑️</button>
          </div>
        </div>
      </div>

      {isEmpty ? (
        <div className="empty-state">
          <div className="empty-icon">📭</div>
          <h2>لا يوجد محتوى بعد</h2>
          <p>أضف تصنيفاً فرعياً أو استورد اختباراً</p>
          <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
            <button className="btn btn-primary" onClick={() => { setSubForm({ name: '' }); setError(''); setShowAddSub(true); }}>+ تصنيف فرعي</button>
            <Link href="/import" className="btn btn-secondary">📥 استيراد</Link>
          </div>
        </div>
      ) : (
        <>
          {/* Subcategories */}
          {cat.subcategories.length > 0 && (
            <section>
              <div className="section-header">
                <span className="section-title">التصنيفات الفرعية</span>
                <button className="btn btn-ghost btn-sm" onClick={() => { setSubForm({ name: '' }); setError(''); setShowAddSub(true); }} id="add-sub-btn">+ إضافة</button>
              </div>
              <div className={styles.subGrid}>
                {cat.subcategories.map((sub) => (
                  <div key={sub.id} className={styles.subRow}>
                    <Link href={`/categories/${id}/subcategories/${sub.id}`} className={styles.subLink}>
                      <span className={styles.subName} dir="auto">{sub.name}</span>
                      <span className={styles.subCount}>{sub.quizCount} اختبار</span>
                    </Link>
                    <div className={styles.subActions}>
                      <button className="btn btn-ghost btn-sm" onClick={() => { setSubForm({ name: sub.name }); setError(''); setEditSub(sub); }} id={`edit-sub-${sub.id}`}>✏️</button>
                      <button className="btn btn-ghost btn-sm" onClick={() => setDeleteSub(sub)} id={`delete-sub-${sub.id}`}>🗑️</button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Direct quizzes */}
          {cat.directQuizzes.length > 0 && (
            <section>
              <div className="section-header">
                <span className="section-title">الاختبارات المباشرة</span>
              </div>
              <div className="card-list">
                {cat.directQuizzes.map((quiz) => (
                  <Link key={quiz.id} href={`/quizzes/${quiz.id}`} className={`card ${styles.quizCard}`}>
                    <p className={styles.quizTitle} dir="auto">{quiz.title}</p>
                    <p className={styles.quizMeta}>{quiz.questions.length} سؤال · {quiz.durationMinutes} د</p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Add subcategory button when not empty */}
          <div style={{ padding: '8px 16px' }}>
            <button className="btn btn-secondary w-full" onClick={() => { setSubForm({ name: '' }); setError(''); setShowAddSub(true); }} id="add-sub-bottom-btn">+ إضافة تصنيف فرعي</button>
          </div>
        </>
      )}

      {/* Add/Edit Sub Modal */}
      {(showAddSub || editSub) && (
        <Modal
          title={editSub ? 'تعديل التصنيف الفرعي' : 'إضافة تصنيف فرعي'}
          onClose={() => { setShowAddSub(false); setEditSub(null); }}
          actions={
            <>
              <button className="btn btn-secondary" onClick={() => { setShowAddSub(false); setEditSub(null); }}>إلغاء</button>
              <button className="btn btn-primary" onClick={handleSaveSub} disabled={saving} id="save-sub-btn">{saving ? 'جاري...' : 'حفظ'}</button>
            </>
          }
        >
          <div className="form-group">
            <label className="form-label">الاسم *</label>
            <input className="form-input" dir="auto" value={subForm.name} onChange={(e) => setSubForm({ name: e.target.value })} autoFocus id="sub-name-input" />
          </div>
          {error && <p style={{ color: 'var(--error)', fontSize: '0.85rem' }}>{error}</p>}
        </Modal>
      )}

      {/* Delete Sub Modal */}
      {deleteSub && (
        <Modal title="حذف التصنيف الفرعي" onClose={() => setDeleteSub(null)}
          actions={
            <>
              <button className="btn btn-secondary" onClick={() => setDeleteSub(null)}>إلغاء</button>
              <button className="btn btn-danger" onClick={handleDeleteSub} id="confirm-delete-sub-btn">حذف</button>
            </>
          }
        >
          <p style={{ color: 'var(--text-secondary)' }}>
            هل تريد حذف <strong style={{ color: 'var(--text-primary)' }}>{deleteSub.name}</strong>؟ سيتم حذف جميع الاختبارات بداخله.
            <br /><br />
            <span style={{ color: 'var(--success)', fontSize: '0.85rem' }}>✓ السجل التاريخي لن يتأثر.</span>
          </p>
        </Modal>
      )}

      {/* Edit Cat Modal */}
      {showEditCat && (
        <Modal title="تعديل التصنيف" onClose={() => setShowEditCat(false)}
          actions={
            <>
              <button className="btn btn-secondary" onClick={() => setShowEditCat(false)}>إلغاء</button>
              <button className="btn btn-primary" onClick={handleSaveCat} disabled={saving} id="save-edit-cat-btn">{saving ? 'جاري...' : 'حفظ'}</button>
            </>
          }
        >
          <div className="form-group">
            <label className="form-label">الاسم *</label>
            <input className="form-input" dir="auto" value={catForm.name} onChange={(e) => setCatForm(f => ({ ...f, name: e.target.value }))} autoFocus id="edit-cat-name-input" />
          </div>
          <div className="form-group">
            <label className="form-label">الأيقونة</label>
            <input className="form-input" value={catForm.icon} onChange={(e) => setCatForm(f => ({ ...f, icon: e.target.value }))} id="edit-cat-icon-input" />
          </div>
          {error && <p style={{ color: 'var(--error)', fontSize: '0.85rem' }}>{error}</p>}
        </Modal>
      )}

      {/* Delete Cat Modal */}
      {showDeleteCat && (
        <Modal title="حذف التصنيف" onClose={() => setShowDeleteCat(false)}
          actions={
            <>
              <button className="btn btn-secondary" onClick={() => setShowDeleteCat(false)}>إلغاء</button>
              <button className="btn btn-danger" onClick={handleDeleteCat} id="confirm-delete-cat-page-btn">حذف</button>
            </>
          }
        >
          <p style={{ color: 'var(--text-secondary)' }}>
            هل تريد حذف تصنيف <strong style={{ color: 'var(--text-primary)' }}>{cat.name}</strong>؟
            سيتم حذف جميع التصنيفات الفرعية والاختبارات بداخله نهائياً.
            <br /><br />
            <span style={{ color: 'var(--success)', fontSize: '0.85rem' }}>✓ السجل التاريخي لن يتأثر.</span>
          </p>
        </Modal>
      )}
    </div>
  );
}
