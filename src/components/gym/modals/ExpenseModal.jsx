// src/components/gym/modals/ExpenseModal.jsx
import { useState, useEffect } from 'react';
import { X, TrendingDown } from 'lucide-react';
import { getTodayISO } from '../../../utils/formatters';

const CATEGORIES = [
  'Manutenção de Aparelhos',
  'Aluguel do Galpão',
  'Energia & Água',
  'Folha / Instrutores',
  'Marketing / Tráfego',
  'Softwares & Sistemas',
  'Limpeza & Insumos',
  'Outras Operações',
];

export default function ExpenseModal({
  isOpen,
  onClose,
  onRegisterExpense,
}) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [amount, setAmount] = useState('450.00');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || Number(amount) <= 0) return;

    setIsSubmitting(true);
    setError('');
    try {
      await onRegisterExpense({
        title: title.trim(),
        category,
        amount: Number(amount),
        month_key: getTodayISO().slice(0, 7),
      });
      setTitle('');
      onClose();
    } catch (err) {
      setError(err?.message || 'Não foi possível salvar. Tente de novo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md bg-[#161616] border border-white/10 rounded-[26px] p-6 shadow-2xl text-white space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#EF4444]/15 border border-[#EF4444]/30 flex items-center justify-center text-[#EF4444]">
              <TrendingDown className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white">
                Nova Despesa Fixa / Operacional
              </h3>
              <p className="text-xs text-[var(--g-mut)]">
                Lançamento no DRE e balanço da academia.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--g-mut)] hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {error && (
            <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-red-300">
              {error}
            </p>
          )}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--g-mut)] mb-1">
              Título da Despesa *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Troca de cabos da polia dupla"
              className="w-full bg-[#1F1F1F] border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-[#CCFF00]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--g-mut)] mb-1">
                Categoria
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-[#1F1F1F] border border-white/10 rounded-xl px-3 py-2.5 text-white focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--g-mut)] mb-1">
                Valor Total (R$) *
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full bg-[#1F1F1F] border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-white/[0.08] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-[var(--g-mut)] hover:text-white"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-[#EF4444] hover:bg-[#DC2626] text-white text-xs font-extrabold uppercase tracking-wider disabled:opacity-50"
            >
              {isSubmitting ? 'Lançando...' : 'Registrar Despesa'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
