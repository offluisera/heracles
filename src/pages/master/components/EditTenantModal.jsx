import React, { useState, useEffect } from 'react';
import { X, Edit3, Building2 } from 'lucide-react';

export default function EditTenantModal({ isOpen, onClose, academy, onSubmit }) {
  const [form, setForm] = useState({
    name: '',
    city_state: '',
    cnpj: '',
    owner_name: '',
    owner_phone: '',
    pix_key: '',
    saas_plan: 'titan',
    tolerance_days: 0,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (academy) {
      setForm({
        name: academy.name || '',
        city_state: academy.city_state || '',
        cnpj: academy.cnpj || '',
        owner_name: academy.owner_name || '',
        owner_phone: academy.owner_phone || '',
        pix_key: academy.pix_key || '',
        saas_plan: academy.saas_plan || 'titan',
        tolerance_days: Number(academy.tolerance_days || 0),
      });
      setError('');
    }
  }, [academy]);

  if (!isOpen || !academy) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('O nome da academia é obrigatório.');
      return;
    }
    setError('');
    setIsSubmitting(true);
    try {
      await onSubmit(academy.id, form);
      onClose();
    } catch (err) {
      setError(err?.message || 'Erro ao atualizar dados cadastrais.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-tenant-title"
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto"
    >
      <div
        className="w-full max-w-lg bg-[#161616] border border-white/[0.12] p-6 shadow-2xl relative my-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-4 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-white/[0.05] border border-white/[0.1] text-white">
              <Edit3 className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="edit-tenant-title"
                className="text-base font-bold text-white tracking-tight"
              >
                Editar Academia
              </h2>
              <p className="text-xs text-[#8E8E93]">
                Atualização cadastral e parâmetros contratuais
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#8E8E93] hover:text-white"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-[#EF4444]/10 border border-[#EF4444]/30 text-[#EF4444] text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-white/80">
                Nome da Unidade *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full bg-[#101010] border border-white/[0.15] px-3 py-2 text-xs text-white focus:border-[#CCFF00] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-white/80">
                Cidade / UF
              </label>
              <input
                type="text"
                value={form.city_state}
                onChange={(e) => setForm({ ...form, city_state: e.target.value })}
                className="w-full bg-[#101010] border border-white/[0.15] px-3 py-2 text-xs text-white focus:border-[#CCFF00] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-white/80">
                Proprietário
              </label>
              <input
                type="text"
                value={form.owner_name}
                onChange={(e) => setForm({ ...form, owner_name: e.target.value })}
                className="w-full bg-[#101010] border border-white/[0.15] px-3 py-2 text-xs text-white focus:border-[#CCFF00] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-white/80">
                WhatsApp / Telefone
              </label>
              <input
                type="text"
                value={form.owner_phone}
                onChange={(e) => setForm({ ...form, owner_phone: e.target.value })}
                className="w-full bg-[#101010] border border-white/[0.15] px-3 py-2 text-xs text-white focus:border-[#CCFF00] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-white/80">
                CNPJ
              </label>
              <input
                type="text"
                value={form.cnpj}
                onChange={(e) => setForm({ ...form, cnpj: e.target.value })}
                className="w-full bg-[#101010] border border-white/[0.15] px-3 py-2 text-xs text-white focus:border-[#CCFF00] focus:outline-none font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-white/80">
                Chave PIX
              </label>
              <input
                type="text"
                value={form.pix_key}
                onChange={(e) => setForm({ ...form, pix_key: e.target.value })}
                className="w-full bg-[#101010] border border-white/[0.15] px-3 py-2 text-xs text-white focus:border-[#CCFF00] focus:outline-none font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-white/80">
                Plano SaaS
              </label>
              <select
                value={form.saas_plan}
                onChange={(e) => setForm({ ...form, saas_plan: e.target.value })}
                className="w-full bg-[#101010] border border-white/[0.15] px-3 py-2 text-xs text-white focus:border-[#CCFF00] focus:outline-none"
              >
                <option value="spartan">Spartan (Box / Pequeno porte · R$ 149/mês)</option>
                <option value="titan">Titan (Musculação + Cardio · R$ 249/mês)</option>
                <option value="olympus">Olympus (Grande porte · R$ 399/mês)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-white/80">
                Tolerância de Carência (Dias)
              </label>
              <input
                type="number"
                min="0"
                max="30"
                value={form.tolerance_days}
                onChange={(e) => setForm({ ...form, tolerance_days: Number(e.target.value) })}
                className="w-full bg-[#101010] border border-white/[0.15] px-3 py-2 text-xs text-white focus:border-[#CCFF00] focus:outline-none font-mono"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold uppercase tracking-wider text-white/80 hover:text-white bg-[#1F1F1F] border border-white/[0.08]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-extrabold uppercase tracking-wider bg-[#CCFF00] text-[#101010] hover:bg-[#B8E600] disabled:opacity-50 transition-colors"
            >
              {isSubmitting ? 'Salvando...' : 'Salvar Alterações'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

