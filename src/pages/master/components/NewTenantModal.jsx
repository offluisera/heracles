import React, { useState } from 'react';
import { X, Building2, Plus, Shield } from 'lucide-react';

export default function NewTenantModal({ isOpen, onClose, onSubmit }) {
  const [form, setForm] = useState({
    name: '',
    city_state: '',
    cnpj: '',
    owner_name: '',
    owner_phone: '',
    pix_key: '',
    saas_plan: 'titan',
    tolerance_days: 0,
    admin_email: '',
    admin_password: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('O nome da academia é obrigatório.');
      return;
    }
    setError('');
    setIsSubmitting(true);
    try {
      await onSubmit(form);
      onClose();
    } catch (err) {
      setError(err?.message || 'Erro ao provisionar nova unidade.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-tenant-title"
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto"
    >
      <div
        className="w-full max-w-xl bg-[#161616] border border-white/[0.12] p-6 shadow-2xl relative my-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-4 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-[#CCFF00]/10 border border-[#CCFF00]/30 text-[#CCFF00]">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="new-tenant-title"
                className="text-base font-bold text-white tracking-tight"
              >
                Nova Academia B2B
              </h2>
              <p className="text-xs text-[#8E8E93]">
                Provisionamento de tenant e credencial mestra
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
                Nome da Academia *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ex: Olympus Gym Sul"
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
                placeholder="Ex: Belo Horizonte/MG"
                className="w-full bg-[#101010] border border-white/[0.15] px-3 py-2 text-xs text-white focus:border-[#CCFF00] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-white/80">
                Nome do Proprietário
              </label>
              <input
                type="text"
                value={form.owner_name}
                onChange={(e) => setForm({ ...form, owner_name: e.target.value })}
                placeholder="Ex: Rodrigo Mendes"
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
                placeholder="Ex: (31) 98765-4321"
                className="w-full bg-[#101010] border border-white/[0.15] px-3 py-2 text-xs text-white focus:border-[#CCFF00] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-white/80">
                CNPJ (Opcional)
              </label>
              <input
                type="text"
                value={form.cnpj}
                onChange={(e) => setForm({ ...form, cnpj: e.target.value })}
                placeholder="00.000.000/0001-00"
                className="w-full bg-[#101010] border border-white/[0.15] px-3 py-2 text-xs text-white focus:border-[#CCFF00] focus:outline-none font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-white/80">
                Chave PIX da Unidade
              </label>
              <input
                type="text"
                value={form.pix_key}
                onChange={(e) => setForm({ ...form, pix_key: e.target.value })}
                placeholder="pix@academia.com.br"
                className="w-full bg-[#101010] border border-white/[0.15] px-3 py-2 text-xs text-white focus:border-[#CCFF00] focus:outline-none font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-white/80">
                Plano SaaS Inicial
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

          {/* Credencial inicial do Gestor da Unidade */}
          <div className="pt-3 border-t border-white/[0.08] space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#8E8E93] flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-[#CCFF00]" />
              <span>Acesso Inicial do Administrador da Unidade</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-white/80">
                  E-mail de Acesso
                </label>
                <input
                  type="email"
                  value={form.admin_email}
                  onChange={(e) => setForm({ ...form, admin_email: e.target.value })}
                  placeholder="admin@unidade.com"
                  className="w-full bg-[#101010] border border-white/[0.15] px-3 py-2 text-xs text-white focus:border-[#CCFF00] focus:outline-none font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-white/80">
                  Senha Provisória
                </label>
                <input
                  type="text"
                  value={form.admin_password}
                  onChange={(e) => setForm({ ...form, admin_password: e.target.value })}
                  placeholder="Deixe vazio para gerar padrão"
                  className="w-full bg-[#101010] border border-white/[0.15] px-3 py-2 text-xs text-white focus:border-[#CCFF00] focus:outline-none font-mono"
                />
              </div>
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
              {isSubmitting ? 'Provisionando...' : 'Criar Academia'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

