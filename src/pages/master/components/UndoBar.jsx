// Aviso com "Desfazer" (some sozinho em 7s). Usado depois de renovar uma licença.
import React, { useEffect } from 'react';
import { RotateCcw, X } from 'lucide-react';

export default function UndoBar({ message, onUndo, onClose, ms = 7000 }) {
  useEffect(() => {
    if (!message) return undefined;
    const t = setTimeout(onClose, ms);
    return () => clearTimeout(t);
  }, [message, onClose, ms]);

  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[105] flex items-center gap-3 rounded-full border border-white/[0.12] bg-[#1A1A1A]/95 backdrop-blur-xl pl-5 pr-2 py-2 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.9)] text-sm text-white"
    >
      <span>{message}</span>
      <button type="button" onClick={onUndo} className="ms-btn-ghost !h-9 text-[#CCFF00]">
        <RotateCcw className="w-4 h-4" aria-hidden="true" />
        Desfazer
      </button>
      <button type="button" onClick={onClose} aria-label="Fechar aviso" className="ms-icon-btn">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
