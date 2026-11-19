// Encerrar matrícula: pede o motivo e confirma. O aluno sai das listas e cobranças e perde o login do app.
import React, { useEffect, useState } from 'react';
import { UserX, X } from 'lucide-react';
import { useHeracles } from '../../../context/HeraclesContext';
import { EXIT_REASONS } from '../../../utils/enrollment';

export default function EndEnrollmentModal({ student, isOpen, onClose, onDone }) {
  const { endEnrollment } = useHeracles();
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setReason('');
    setNote('');
    setError('');
    const onKey = (e) => e.key === 'Escape' && !busy && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isOpen || !student) return null;
  const first = String(student.name || '').split(' ')[0];

  const submit = async (e) => {
    e.preventDefault();
    if (!reason) return setError('Escolha o motivo da saída.');
    setBusy(true);
    setError('');
    try {
      await endEnrollment(student.id, { reason, note: note.trim() });
      onDone?.();
    } catch (err) {
      setError(err?.message || 'Não foi possível encerrar.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm grid place-items-center p-4" role="dialog" aria-modal="true" aria-labelledby="end-title">
      <form onSubmit={submit} className="w-full max-w-sm rounded-3xl bg-[#161616] border border-white/10 p-5 space-y-4 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <h2 id="end-title" className="text-base font-extrabold text-white inline-flex items-center gap-2">
            <UserX className="w-5 h-5 text-[#EF4444]" /> Encerrar matrícula
          </h2>
          <button type="button" onClick={onClose} aria-label="Fechar" className="p-1 rounded-lg text-[var(--g-mut)] hover:text-white hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[var(--g-mut)] leading-relaxed">
          {first} sai da lista de alunos e das cobranças, e o login no app deixa de funcionar. Pagamentos, fichas e avaliações ficam guardados. Dá para reativar depois em <strong className="text-white">Alunos → Ex-alunos</strong>.
        </p>

        <fieldset className="space-y-1.5">
          <legend className="text-[11px] font-bold text-white mb-1.5">Por que saiu?</legend>
          <div className="grid grid-cols-1 gap-1.5">
            {EXIT_REASONS.map((r) => (
              <label key={r.id} className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs cursor-pointer ${reason === r.id ? 'border-[#CCFF00] bg-[#CCFF00]/[0.06] text-white' : 'border-white/10 text-[var(--g-mut)] hover:text-white'}`}>
                <input type="radio" name="reason" value={r.id} checked={reason === r.id} onChange={() => setReason(r.id)} className="accent-[#CCFF00]" />
                {r.label}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="block space-y-1.5">
          <span className="text-[11px] font-bold text-white">Observação (opcional)</span>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={200}
            placeholder="Ex.: volta em março"
            className="w-full bg-[#1F1F1F] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder:text-[var(--g-mut)] focus:outline-none focus:border-[#CCFF00]"
          />
        </label>

        {error && <p role="alert" className="text-xs font-semibold text-[#EF4444]">{error}</p>}

        <div className="flex gap-2">
          <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-bold">
            Cancelar
          </button>
          <button type="submit" disabled={busy} className="flex-1 py-2.5 rounded-xl bg-[#EF4444] hover:bg-[#DC2626] text-white text-xs font-extrabold disabled:opacity-50">
            {busy ? 'Encerrando…' : 'Encerrar'}
          </button>
        </div>
      </form>
    </div>
  );
}
