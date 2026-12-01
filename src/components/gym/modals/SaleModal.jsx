// src/components/gym/modals/SaleModal.jsx
import { useState, useEffect } from 'react';
import { X, ShoppingBag } from 'lucide-react';

export default function SaleModal({
  isOpen,
  onClose,
  onRegisterSale,
}) {
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('15.00');
  const [method, setMethod] = useState('pix');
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
    if (!description.trim() || Number(amount) <= 0) return;

    setIsSubmitting(true);
    setError('');
    try {
      await onRegisterSale({
        description: description.trim(),
        amount: Number(amount),
        payment_method: method,
      });
      setDescription('');
      onClose();
    } catch (err) {
      setError(err?.message || 'Não foi possível salvar. Tente de novo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const quickItems = [
    { name: 'Água Mineral 500ml', price: '4.00' },
    { name: 'Isotônico Gatorade', price: '9.00' },
    { name: 'Dose Whey Protein', price: '12.00' },
    { name: 'Barra Proteica', price: '14.00' },
    { name: 'Diária Avulsa (Day Use)', price: '35.00' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md bg-[#161616] border border-white/10 rounded-[26px] p-6 shadow-2xl text-white space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#CCFF00]/15 border border-[#CCFF00]/30 flex items-center justify-center text-[#CCFF00]">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white">
                Venda Avulsa / Balcão
              </h3>
              <p className="text-xs text-[var(--g-mut)]">
                Lançamento imediato no fluxo de caixa e DRE.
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

        {/* Itens Rápidos */}
        <div className="space-y-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--g-mut)]">
            Itens Frequentes
          </span>
          <div className="flex flex-wrap gap-1.5">
            {quickItems.map((item) => (
              <button
                key={item.name}
                type="button"
                onClick={() => {
                  setDescription(item.name);
                  setAmount(item.price);
                }}
                className="px-2.5 py-1 rounded-lg bg-[#1F1F1F] hover:bg-white/10 border border-white/10 text-[11px] font-medium text-white transition-colors"
              >
                {item.name} (R$ {item.price})
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {error && (
            <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-red-300">
              {error}
            </p>
          )}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--g-mut)] mb-1">
              Descrição do Item *
            </label>
            <input
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex: Creatina 150g Creapure"
              className="w-full bg-[#1F1F1F] border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-[#CCFF00]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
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

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--g-mut)] mb-1">
                Forma de Pagamento
              </label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className="w-full bg-[#1F1F1F] border border-white/10 rounded-xl px-3 py-2.5 text-white focus:outline-none"
              >
                <option value="pix">PIX</option>
                <option value="dinheiro">Dinheiro</option>
                <option value="cartao">Cartão de Crédito/Débito</option>
              </select>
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
              className="px-5 py-2.5 rounded-xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold uppercase tracking-wider disabled:opacity-50"
            >
              {isSubmitting ? 'Registrando...' : 'Lançar Venda'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
