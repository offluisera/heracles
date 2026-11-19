import React, { useState, useEffect, useRef } from 'react';
import { AlertTriangle, X } from 'lucide-react';

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmWord,
  confirmButtonText = 'Confirmar Ação',
  isDanger = true,
}) {
  const [typedInput, setTypedInput] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setTypedInput('');
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isConfirmed = confirmWord
    ? typedInput.trim().toUpperCase() === confirmWord.trim().toUpperCase()
    : true;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isConfirmed) return;
    onConfirm();
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
    >
      <div
        className="w-full max-w-md bg-[#161616] border border-white/[0.12] p-6 shadow-2xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <div
              className={`p-2 border ${
                isDanger
                  ? 'bg-[#EF4444]/10 border-[#EF4444]/30 text-[#EF4444]'
                  : 'bg-[#F59E0B]/10 border-[#F59E0B]/30 text-[#F59E0B]'
              }`}
            >
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h2
              id="confirm-dialog-title"
              className="text-lg font-bold text-white tracking-tight"
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#8E8E93] hover:text-white p-1 transition-colors"
            aria-label="Fechar diálogo de confirmação"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-[#8E8E93] leading-relaxed mb-5">
          {description}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {confirmWord && (
            <div className="space-y-1.5">
              <label
                htmlFor="confirm-input-field"
                className="block text-xs font-semibold text-white/80"
              >
                Para prosseguir, digite{' '}
                <span className="font-mono text-white bg-black/50 px-1.5 py-0.5 border border-white/[0.15]">
                  {confirmWord}
                </span>{' '}
                abaixo:
              </label>
              <input
                id="confirm-input-field"
                ref={inputRef}
                type="text"
                value={typedInput}
                onChange={(e) => setTypedInput(e.target.value)}
                placeholder={confirmWord}
                className="w-full bg-[#101010] border border-white/[0.15] px-3 py-2 text-sm text-white focus:border-[#CCFF00] focus:outline-none font-mono"
              />
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold uppercase tracking-wider text-white/80 hover:text-white bg-[#1F1F1F] border border-white/[0.08]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!isConfirmed}
              className={`px-4 py-2 text-xs font-extrabold uppercase tracking-wider transition-colors border ${
                isDanger
                  ? 'bg-[#EF4444] text-white border-[#EF4444] hover:bg-[#DC2626] disabled:opacity-40 disabled:hover:bg-[#EF4444]'
                  : 'bg-[#CCFF00] text-[#101010] border-[#CCFF00] hover:bg-[#B8E600] disabled:opacity-40 disabled:hover:bg-[#CCFF00]'
              }`}
            >
              {confirmButtonText}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

