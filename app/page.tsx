'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import Modal from '@/components/Modal';
import styles from './page.module.css';

interface Category {
  id: number;
  name: string;
  icon: string | null;
  color: string | null;
  quizCount: number;
  subcategoryCount: number;
}

const PRESET_COLORS = [
  '#5b6aff', '#22c55e', '#f59e0b', '#ef4444',
  '#a855f7', '#06b6d4', '#f97316', '#ec4899',
];

export default function HomePage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [editCat, setEditCat] = useState<Category | null>(null);
  const [deleteCat, setDeleteCat] = useState<Category | null>(null);
  const [form, setForm] = useState({ name: '', icon: '', color: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch('/api/categories');
    const data = await res.json();
    setCategories(data);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  function openAdd() {
    setForm({ name: '', icon: '', color: PRESET_COLORS[0] });
    setError('');
    setShowAdd(true);
  }

  function openEdit(cat: Category, e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setForm({ name: cat.name, icon: cat.icon ?? '', color: cat.color ?? '' });
    setError('');
    setEditCat(cat);
  }

  function openDelete(cat: Category, e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setDeleteCat(cat);
  }

  async function handleSave() {
    const name = form.name.trim();
    if (!name) { setError('الاسم مطلوب'); return; }
    setSaving(true);
    setError('');
    try {
      const url = editCat ? `/api/categories/${editCat.id}` : '/api/categories';
      const method = editCat ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, icon: form.icon, color: form.color }),
      });
      if (!res.ok) {
        const d = await res.json();
        setError(d.error ?? 'خطأ');
        return;
      }
      setShowAdd(false);
      setEditCat(null);
      load();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteCat) return;
    await fetch(`/api/categories/${deleteCat.id}`, { method: 'DELETE' });
    setDeleteCat(null);
    load();
  }

  if (loading) {
    return (
      <div className="loading-page">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h1>التصنيفات</h1>
            {categories.length > 0 && (
              <p>{categories.length} تصنيف</p>
            )}
          </div>
          <button className="btn btn-primary btn-sm" onClick={openAdd} id="add-category-btn">
            + إضافة
          </button>
        </div>
      </div>

      {categories.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📚</div>
          <h2>لا توجد تصنيفات بعد</h2>
          <p>ابدأ بإضافة تصنيف أو استورد اختباراً عبر صفحة الاستيراد</p>
          <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
            <button className="btn btn-primary" onClick={openAdd}>+ إضافة تصنيف</button>
            <Link href="/import" className="btn btn-secondary">📥 استيراد اختبار</Link>
          </div>
        </div>
      ) : (
        <div className={styles.grid}>
          {categories.map((cat) => (
            <Link key={cat.id} href={`/categories/${cat.id}`} className={styles.catCard}>
              <div
                className={styles.catTop}
                style={{ background: cat.color ? `${cat.color}22` : undefined }}
              >
                <span className={styles.catIcon}>{cat.icon || '📁'}</span>
                <div className={styles.catMenu}>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={(e) => openEdit(cat, e)}
                    title="تعديل"
                    id={`edit-cat-${cat.id}`}
                  >✏️</button>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={(e) => openDelete(cat, e)}
                    title="حذف"
                    id={`delete-cat-${cat.id}`}
                  >🗑️</button>
                </div>
              </div>
              <div className={styles.catBody}>
                <p className={styles.catName} dir="auto">{cat.name}</p>
                <p className={styles.catMeta}>
                  {cat.quizCount} اختبار
                  {cat.subcategoryCount > 0 && ` · ${cat.subcategoryCount} تصنيف فرعي`}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      {(showAdd || editCat) && (
        <Modal
          title={editCat ? 'تعديل التصنيف' : 'إضافة تصنيف جديد'}
          onClose={() => { setShowAdd(false); setEditCat(null); }}
          actions={
            <>
              <button className="btn btn-secondary" onClick={() => { setShowAdd(false); setEditCat(null); }}>إلغاء</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving} id="save-category-btn">
                {saving ? 'جاري الحفظ...' : 'حفظ'}
              </button>
            </>
          }
        >
          <div className="form-group">
            <label className="form-label">الاسم *</label>
            <input
              className="form-input"
              dir="auto"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="مثال: تشريح"
              autoFocus
              id="category-name-input"
            />
          </div>
          <div className="form-group">
            <label className="form-label">الأيقونة (إيموجي اختياري)</label>
            <input
              className="form-input"
              value={form.icon}
              onChange={(e) => setForm((f) => ({ ...f, icon: e.target.value }))}
              placeholder="مثال: 🧠"
              id="category-icon-input"
            />
          </div>
          <div className="form-group">
            <label className="form-label">اللون</label>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setForm((f) => ({ ...f, color: c }))}
                  style={{
                    width: 28, height: 28, borderRadius: '50%',
                    background: c, border: form.color === c ? '3px solid white' : '2px solid transparent',
                    cursor: 'pointer',
                  }}
                />
              ))}
            </div>
          </div>
          {error && <p style={{ color: 'var(--error)', fontSize: '0.85rem' }}>{error}</p>}
        </Modal>
      )}

      {/* Delete Modal */}
      {deleteCat && (
        <Modal
          title="حذف التصنيف"
          onClose={() => setDeleteCat(null)}
          actions={
            <>
              <button className="btn btn-secondary" onClick={() => setDeleteCat(null)}>إلغاء</button>
              <button className="btn btn-danger" onClick={handleDelete} id="confirm-delete-cat-btn">حذف</button>
            </>
          }
        >
          <p style={{ color: 'var(--text-secondary)' }}>
            هل تريد حذف تصنيف <strong style={{ color: 'var(--text-primary)' }}>{deleteCat.name}</strong>؟
            سيتم حذف جميع التصنيفات الفرعية والاختبارات بداخله.
            <br /><br />
            <span style={{ color: 'var(--success)', fontSize: '0.85rem' }}>
              ✓ السجل التاريخي للمحاولات السابقة لن يتأثر بالحذف.
            </span>
          </p>
        </Modal>
      )}
    </div>
  );
}
