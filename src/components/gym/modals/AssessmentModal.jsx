// src/components/gym/modals/AssessmentModal.jsx
// Nova avaliação física: começa com os valores da última avaliação do aluno (só ajustar o que mudou)
import React, { useState, useEffect } from 'react';
import { X, Activity } from 'lucide-react';
import { useHeracles } from '../../../context/HeraclesContext';
import { getTodayISO } from '../../../utils/formatters';

const FIELDS = [
  ['height_cm', 'Altura (cm)', '1'],
  ['body_fat_pct', 'Gordura (%)', '0.1'],
  ['chest_cm', 'Peitoral (cm)', '0.5'],
  ['waist_cm', 'Cintura (cm)', '0.5'],
  ['hip_cm', 'Quadril (cm)', '0.5'],
  ['arm_cm', 'Braço (cm)', '0.5'],
  ['thigh_cm', 'Coxa (cm)', '0.5'],
];
const blank = () => ({ weight_kg: '', height_cm: '', body_fat_pct: '', chest_cm: '', waist_cm: '', hip_cm: '', arm_cm: '', thigh_cm: '', notes: '', assessed_at: getTodayISO() });

export default function AssessmentModal({ isOpen, onClose, student, onSaveAssessment }) {
  const { store } = useHeracles();
  const [form, setForm] = useState(blank);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || !student) return undefined;
    const last = [...(store?.assessments || [])]
      .filter((a) => a.student_id === student.id)
      .sort((a, b) => String(b.assessed_at).localeCompare(String(a.assessed_at)))[0];
    const next = blank();
    if (last) Object.keys(next).forEach((k) => k !== 'notes' && k !== 'assessed_at' && last[k] !== null && last[k] !== undefined && (next[k] = String(last[k])));
    setForm(next);
    setError('');
    const handleKeyDown = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, student?.id]);

  if (!isOpen || !student) return null;
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const num = (v) => (v === '' || v === null || v === undefined ? null : Number(String(v).replace(',', '.')));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!(num(form.weight_kg) > 0)) return setError('Informe o peso.');
    setIsSubmitting(true);
    try {
      await onSaveAssessment(student.id, {
        weight_kg: num(form.weight_kg),
        ...Object.fromEntries(FIELDS.map(([k]) => [k, num(form[k])])),
        notes: form.notes.trim().slice(0, 300),
        assessed_at: form.assessed_at || getTodayISO(),
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Não foi possível salvar.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const input = 'w-full bg-[#1F1F1F] border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#CCFF00]';
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md" role="dialog" aria-modal="true" aria-labelledby="ass-title">
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto no-scrollbar bg-[#161616] border border-white/10 rounded-[26px] p-6 shadow-2xl text-white space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/30 flex items-center justify-center text-[#22C55E]">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <h3 id="ass-title" className="text-base font-extrabold text-white">Avaliação física</h3>
              <p className="text-xs text-[var(--g-mut)]">{student.name}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Fechar" className="p-1.5 rounded-lg text-[var(--g-mut)] hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-[var(--g-mut)]">Peso (kg) *</span>
              <input type="number" step="0.1" required value={form.weight_kg} onChange={(e) => set('weight_kg', e.target.value)} className={input} />
            </label>
            <label className="block space-y-1">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-[var(--g-mut)]">Data</span>
              <input type="date" value={form.assessed_at} max={getTodayISO()} onChange={(e) => set('assessed_at', e.target.value)} className={input} />
            </label>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {FIELDS.map(([k, label, step]) => (
              <label key={k} className="block space-y-1">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[var(--g-mut)]">{label}</span>
                <input type="number" step={step} value={form[k]} onChange={(e) => set(k, e.target.value)} className={input} />
              </label>
            ))}
          </div>
          <label className="block space-y-1">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-[var(--g-mut)]">Observações</span>
            <input value={form.notes} maxLength={300} onChange={(e) => set('notes', e.target.value)} placeholder="Ex.: meta de -3 cm de cintura em 60 dias" className={input} />
          </label>
          <p className="text-[10px] text-[var(--g-mut)]">Os campos vêm com a última avaliação: ajuste só o que mudou. Deixe em branco o que não mediu.</p>
          {error && <p role="alert" className="text-xs font-semibold text-[#EF4444]">{error}</p>}
          <div className="pt-3 border-t border-white/[0.08] flex items-center justify-end gap-3">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-xs font-bold text-[var(--g-mut)] hover:text-white">Cancelar</button>
            <button type="submit" disabled={isSubmitting} className="px-5 py-2.5 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] text-white text-xs font-extrabold uppercase tracking-wider disabled:opacity-50">
              {isSubmitting ? 'Salvando…' : 'Registrar avaliação'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
