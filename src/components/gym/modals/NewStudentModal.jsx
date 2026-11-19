// src/components/gym/modals/NewStudentModal.jsx
import React, { useState, useEffect, useRef } from 'react';
import { X, UserPlus, CreditCard, CheckCircle2 } from 'lucide-react';
import { cleanCPF, formatBRL } from '../../../utils/formatters';
import { useHeracles } from '../../../context/HeraclesContext';
import { checkCoupon, findByReferralCode } from '../../../utils/growth';

export default function NewStudentModal({
  isOpen,
  onClose,
  plans: allPlans = [],
  onCreateStudent,
}) {
  const modalRef = useRef(null);
  // só planos ativos aparecem na matrícula
  const plans = allPlans.filter((p) => p.active !== false);
  const defaultPlan = plans[0] || { id: 'plan_gold', price: 149.9, name: 'Plano Gold' };

  const [form, setForm] = useState({
    name: '',
    cpf: '',
    phone: '',
    birth_date: '1998-05-15',
    plan_id: defaultPlan.id,
    medical_notes: '',
    first_payment_received: true,
    payment_method: 'pix',
    coupon_code: '',
    referral_code: '',
  });
  const { store, session } = useHeracles();

  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // prévia do desconto (cupom + indicação)
  const academyId = session?.academyId;
  const academy = (store?.academies || []).find((a) => a.id === academyId) || {};
  const plan = plans.find((p) => p.id === form.plan_id) || defaultPlan;
  const price = Number(plan.price || 0);
  const couponCheck = form.coupon_code.trim()
    ? checkCoupon((store?.coupons || []).filter((c) => c.academy_id === academyId), form.coupon_code, price)
    : null;
  const referrer = form.referral_code.trim()
    ? findByReferralCode((store?.students || []).filter((x) => x.academy_id === academyId), form.referral_code)
    : null;
  const friend = referrer && academy.referral_active !== false ? Number(academy.referral_friend_discount || 0) : 0;
  const totalDiscount = Math.min(price, (couponCheck?.ok ? couponCheck.discount : 0) + friend);
  const fieldCls = 'w-full bg-[#1F1F1F] border border-white/10 rounded-xl px-3.5 py-2.5 text-white font-mono uppercase focus:outline-none focus:border-[#CCFF00]';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cpfDigits = cleanCPF(form.cpf);
    if (cpfDigits.length !== 11) {
      setError('CPF inválido. Digite exatamente 11 dígitos.');
      return;
    }

    if (!form.phone.trim()) {
      setError('Telefone / WhatsApp é obrigatório.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onCreateStudent({
        ...form,
        cpf: cpfDigits,
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Falha ao matricular aluno.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-student-title"
    >
      <div
        ref={modalRef}
        className="w-full max-w-lg bg-[#161616] border border-white/10 rounded-[26px] p-6 shadow-2xl text-white space-y-5"
      >
        <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#CCFF00]/15 border border-[#CCFF00]/30 flex items-center justify-center text-[#CCFF00]">
              <UserPlus className="w-4 h-4" />
            </div>
            <div>
              <h3 id="modal-student-title" className="text-base font-extrabold text-white">
                Nova Matrícula
              </h3>
              <p className="text-xs text-[var(--g-mut)]">
                Cadastre o aluno e ative o acesso com PIN instantâneo.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--g-mut)] hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3 bg-[#EF4444]/15 border border-[#EF4444]/30 rounded-xl text-xs text-[#EF4444] font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--g-mut)] mb-1">
              Nome Completo *
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ex: Ana Clara Menezes"
              className="w-full bg-[#1F1F1F] border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-[#CCFF00]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--g-mut)] mb-1">
                CPF (11 dígitos) *
              </label>
              <input
                type="text"
                required
                value={form.cpf}
                onChange={(e) => setForm({ ...form, cpf: e.target.value })}
                placeholder="000.000.000-00"
                className="w-full bg-[#1F1F1F] border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-[#CCFF00]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--g-mut)] mb-1">
                WhatsApp / Telefone *
              </label>
              <input
                type="tel"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="(11) 98765-4321"
                className="w-full bg-[#1F1F1F] border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-[#CCFF00]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--g-mut)] mb-1">
                Data de Nascimento
              </label>
              <input
                type="date"
                value={form.birth_date}
                onChange={(e) => setForm({ ...form, birth_date: e.target.value })}
                className="w-full bg-[#1F1F1F] border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--g-mut)] mb-1">
                Plano Escolhido *
              </label>
              <select
                value={form.plan_id}
                onChange={(e) => setForm({ ...form, plan_id: e.target.value })}
                className="w-full bg-[#1F1F1F] border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none"
              >
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — R$ {Number(p.price).toFixed(2)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="ns-coupon" className="block text-[11px] font-bold uppercase tracking-wider text-[var(--g-mut)] mb-1">Cupom</label>
              <input
                id="ns-coupon"
                type="text"
                value={form.coupon_code}
                onChange={(e) => setForm({ ...form, coupon_code: e.target.value.toUpperCase() })}
                placeholder="Opcional"
                className={fieldCls}
              />
              {couponCheck && (
                <span className={`block mt-1 text-[10px] font-semibold ${couponCheck.ok ? 'text-[#22C55E]' : 'text-[#EF4444]'}`}>
                  {couponCheck.ok ? `-${formatBRL(couponCheck.discount)}` : couponCheck.reason}
                </span>
              )}
            </div>
            <div>
              <label htmlFor="ns-ref" className="block text-[11px] font-bold uppercase tracking-wider text-[var(--g-mut)] mb-1">Indicado por (código)</label>
              <input
                id="ns-ref"
                type="text"
                value={form.referral_code}
                onChange={(e) => setForm({ ...form, referral_code: e.target.value.toUpperCase() })}
                placeholder="Opcional"
                className={fieldCls}
              />
              {form.referral_code.trim() && (
                <span className={`block mt-1 text-[10px] font-semibold ${referrer ? 'text-[#22C55E]' : 'text-[#EF4444]'}`}>
                  {referrer ? `${referrer.name}${friend ? ` · -${formatBRL(friend)}` : ''}` : 'Código não encontrado'}
                </span>
              )}
            </div>
          </div>

          {totalDiscount > 0 && (
            <p className="text-[11px] text-[#22C55E] font-semibold">
              {form.first_payment_received
                ? `1º pagamento: ${formatBRL(price - totalDiscount)} (de ${formatBRL(price)})`
                : `Desconto de ${formatBRL(totalDiscount)} fica guardado para a 1ª mensalidade.`}
            </p>
          )}

          {/* Opção de Primeiro Pagamento */}
          <div className="p-3.5 bg-[#1F1F1F] border border-white/10 rounded-xl space-y-2.5">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={form.first_payment_received}
                onChange={(e) =>
                  setForm({ ...form, first_payment_received: e.target.checked })
                }
                className="w-4 h-4 rounded text-[#CCFF00] bg-black/40 border-white/20 focus:ring-0"
              />
              <span className="font-bold text-white text-xs">
                Primeiro pagamento recebido no ato da matrícula
              </span>
            </label>

            {form.first_payment_received && (
              <div className="flex items-center gap-2 pt-1">
                <span className="text-[11px] text-[var(--g-mut)]">Forma:</span>
                {['pix', 'dinheiro', 'cartao'].map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setForm({ ...form, payment_method: method })}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase transition-all ${
                      form.payment_method === method
                        ? 'bg-[#CCFF00] text-[#101010]'
                        : 'bg-white/5 text-[var(--g-mut)] hover:text-white'
                    }`}
                  >
                    {method}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--g-mut)] mb-1">
              Observações Médicas / Restrições
            </label>
            <input
              type="text"
              value={form.medical_notes}
              onChange={(e) => setForm({ ...form, medical_notes: e.target.value })}
              placeholder="Ex: Sem restrições, condromalácia patelar grau 1..."
              className="w-full bg-[#1F1F1F] border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none"
            />
          </div>

          <div className="pt-3 border-t border-white/[0.08] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-[var(--g-mut)] hover:text-white hover:bg-white/5"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold uppercase tracking-wider transition-all disabled:opacity-50"
            >
              {isSubmitting ? 'Matriculando...' : 'Confirmar Matrícula'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
