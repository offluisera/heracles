// Confirmação do "Entrar como": mostra quem, pede um motivo (vai para o registro) e avisa o limite de 30 min.
import React, { useEffect, useRef, useState } from 'react';
import { LogIn, X, Clock } from 'lucide-react';

export default function ImpersonateDialog({ user, academyName, onCancel, onConfirm }) {
  const [reason, setReason] = useState('');
  const inputRef = useRef(null);
  const cancelRef = useRef(onCancel);
  cancelRef.current = onCancel;

  // só reinicia quando troca a pessoa (não a cada render, senão apagaria o motivo digitado)
  useEffect(() => {
    if (!user) return undefined;
    setReason('');
    const t = setTimeout(() => inputRef.current?.focus(), 40);
    const onKey = (e) => e.key === 'Escape' && cancelRef.current();
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [user]);

  if (!user) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="imp-title"
      className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={onCancel}
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          onConfirm(reason.trim());
        }}
        className="ms-card w-full max-w-md p-6 space-y-5"
      >
        <header className="flex items-start justify-between gap-4">
          <div>
            <h2 id="imp-title" className="text-lg font-bold text-white">
              Entrar como {user.name.split(' (')[0]}?
            </h2>
            <p className="text-sm text-[#8E8E93] mt-1">
              {academyName ? `${academyName} · ` : ''}
              {user.email}
            </p>
          </div>
          <button type="button" onClick={onCancel} aria-label="Fechar" className="ms-icon-btn">
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="flex items-start gap-2.5 rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/[0.07] p-3 text-xs text-[#FCD34D]">
          <Clock className="w-4 h-4 shrink-0 mt-px" aria-hidden="true" />
          <span>
            Você vê o sistema como essa pessoa por até 30 minutos. Tudo o que fizer fica no registro com seu
            nome.
          </span>
        </div>

        <div>
          <label htmlFor="imp-reason" className="block text-xs font-semibold text-[#B8B8BE] mb-1.5">
            Motivo <span className="font-normal text-[#8E8E93]">(opcional, vai para o registro)</span>
          </label>
          <input
            id="imp-reason"
            ref={inputRef}
            value={reason}
            maxLength={200}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Ex.: ajudar a configurar o plano dos alunos"
            className="ms-input w-full rounded-xl bg-[#0E0E0E] border border-white/[0.10] px-3.5 py-2.5 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-[#CCFF00] focus:ring-4 focus:ring-[#CCFF00]/10"
          />
        </div>

        <footer className="flex items-center justify-end gap-2">
          <button type="button" onClick={onCancel} className="ms-btn-ghost">
            Cancelar
          </button>
          <button type="submit" className="ms-btn-primary">
            <LogIn className="w-4 h-4" aria-hidden="true" />
            Entrar como
          </button>
        </footer>
      </form>
    </div>
  );
}
