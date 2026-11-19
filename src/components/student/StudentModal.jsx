// src/components/student/StudentModal.jsx
// Modal / bottom-sheet no padrão V28 (sobe de baixo no celular, centralizado no desktop)
import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export default function StudentModal({ open, onClose, title, children }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-3 pb-24 md:pb-3"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[420px] max-h-[calc(100dvh-7.5rem)] md:max-h-[calc(100dvh-1.5rem)] overflow-y-auto no-scrollbar rounded-[28px] bg-[var(--g-bg)] border border-white/10 shadow-2xl p-5 space-y-4 mb-[env(safe-area-inset-bottom)]"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold tracking-tight text-white">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/10 text-[var(--g-mut)] hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
