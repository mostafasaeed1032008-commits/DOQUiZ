'use client';

import { useEffect, useState } from 'react';

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

let _setToasts: React.Dispatch<React.SetStateAction<ToastMessage[]>> | null = null;

export function showToast(
  message: string,
  type: 'success' | 'error' | 'info' = 'info'
) {
  if (_setToasts) {
    const id = Math.random().toString(36).slice(2);
    _setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      _setToasts?.((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }
}

export default function ToastProvider() {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    _setToasts = setToasts;
    return () => { _setToasts = null; };
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div className="toast-container">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.type}`}>
          {t.message}
        </div>
      ))}
    </div>
  );
}
