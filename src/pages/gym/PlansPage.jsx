// src/pages/gym/PlansPage.jsx
// Planos que a academia vende (Mensal, Trimestral...). Diretor e master editam; a equipe só vê.
import React, { useMemo, useState } from 'react';
import { Plus, Pencil, Archive, RotateCcw, X, Tags } from 'lucide-react';
import { useHeracles } from '../../context/HeraclesContext';
import { formatBRL } from '../../utils/formatters';

const EMPTY = { name: '', price: '', duration_days: 30 };
const PRESETS = [
  { label: 'Mensal', days: 30 },
  { label: 'Trimestral', days: 90 },
  { label: 'Semestral', days: 180 },
  { label: 'Anual', days: 365 },
];

const perMonth = (p) => (Number(p.price) / Math.max(1, Number(p.duration_days))) * 30;

export default function PlansPage() {
  const { store, session, savePlan } = useHeracles();
  const canEdit = session?.role === 'gym_admin' || session?.role === 'super_admin';
  const plans = store?.plans || [];
  const usingDefaults = plans.some((p) => p.is_default);
  const [editing, setEditing] = useState(null); // null | 'new' | plano
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // quantos alunos ativos em cada plano
  const studentsByPlan = useMemo(() => {
    const map = {};
    (store?.students || []).forEach((s) => {
      if (s.active === false) return;
      map[s.plan_id] = (map[s.plan_id] || 0) + 1;
    });
    return map;
  }, [store?.students]);

  const openNew = () => {
    setEditing('new');
    setForm(EMPTY);
    setError('');
  };
  const openEdit = (p) => {
    setEditing(p);
    setForm({ name: p.name, price: String(p.price), duration_days: p.duration_days });
    setError('');
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await savePlan({
        ...(editing !== 'new' ? editing : {}),
        name: form.name,
        price: Number(String(form.price).replace(',', '.')),
        duration_days: Number(form.duration_days),
      });
      setEditing(null);
    } catch (err) {
      setError(err?.message || 'Não foi possível salvar.');
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (p) => {
    try {
      await savePlan({ ...p, active: p.active === false });
    } catch (err) {
      window.alert(err?.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">Planos</h1>
          <p className="text-xs sm:text-sm text-[var(--g-mut)] mt-0.5">
            O que a academia vende. Aparece na matrícula e define o vencimento do aluno.
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={openNew}
            className="px-4 py-2 rounded-2xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Novo plano</span>
          </button>
        )}
      </div>

      {usingDefaults && (
        <p className="text-xs text-[var(--g-mut)] bg-white/[0.04] border border-white/[0.08] rounded-2xl px-4 py-3">
          Estes são os planos padrão do HERACLES. Ao editar ou criar um plano, eles passam a ser da sua academia.
        </p>
      )}

      <ul className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {plans.map((p) => {
          const off = p.active === false;
          const count = studentsByPlan[p.id] || 0;
          return (
            <li
              key={p.id}
              className={`rounded-3xl border p-5 space-y-4 bg-[#161616] ${off ? 'border-white/[0.05] opacity-60' : 'border-white/[0.08]'}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Tags className="w-4 h-4 text-[#CCFF00] shrink-0" />
                    <h2 className="font-bold text-white truncate">{p.name}</h2>
                  </div>
                  <p className="text-[11px] text-[var(--g-mut)] mt-1">
                    {p.duration_days} dias · {count} {count === 1 ? 'aluno' : 'alunos'}
                    {off && ' · arquivado'}
                  </p>
                </div>
                {canEdit && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button type="button" onClick={() => openEdit(p)} aria-label={`Editar ${p.name}`} className="p-2 rounded-xl text-[var(--g-mut)] hover:text-white hover:bg-white/10">
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleActive(p)}
                      aria-label={off ? `Reativar ${p.name}` : `Arquivar ${p.name}`}
                      title={off ? 'Reativar' : 'Arquivar (some da matrícula)'}
                      className="p-2 rounded-xl text-[var(--g-mut)] hover:text-white hover:bg-white/10"
                    >
                      {off ? <RotateCcw className="w-4 h-4" /> : <Archive className="w-4 h-4" />}
                    </button>
                  </div>
                )}
              </div>
              <div className="flex items-end justify-between">
                <span className="text-2xl font-extrabold text-[#CCFF00] num-tabular">{formatBRL(p.price)}</span>
                {p.duration_days > 31 && (
                  <span className="text-[11px] text-[var(--g-mut)] num-tabular">≈ {formatBRL(perMonth(p))}/mês</span>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <p className="text-[11px] text-[var(--g-mut)]">
        Mudar o valor vale para novas matrículas e renovações. Quem já está no plano mantém o valor atual até renovar.
      </p>

      {editing && (
        <div role="dialog" aria-modal="true" aria-labelledby="plan-title" className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <form onSubmit={submit} className="w-full max-w-md rounded-3xl bg-[#161616] border border-white/10 p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h3 id="plan-title" className="text-lg font-bold text-white">
                {editing === 'new' ? 'Novo plano' : `Editar ${editing.name}`}
              </h3>
              <button type="button" onClick={() => setEditing(null)} aria-label="Fechar" className="p-1.5 rounded-xl text-[var(--g-mut)] hover:text-white hover:bg-white/10">
                <X className="w-5 h-5" />
              </button>
            </div>

            <label className="block space-y-1.5">
              <span className="font-semibold text-white">Nome</span>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ex.: Mensal livre"
                maxLength={40}
                autoFocus
                required
                className="w-full h-11 px-3 rounded-xl bg-[#101010] border border-white/10 text-white focus:border-[#CCFF00] outline-none"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1.5">
                <span className="font-semibold text-white">Valor (R$)</span>
                <input
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value.replace(/[^\d.,]/g, '') })}
                  inputMode="decimal"
                  placeholder="149,90"
                  required
                  className="w-full h-11 px-3 rounded-xl bg-[#101010] border border-white/10 text-white num-tabular focus:border-[#CCFF00] outline-none"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="font-semibold text-white">Duração (dias)</span>
                <input
                  type="number"
                  min={1}
                  max={730}
                  value={form.duration_days}
                  onChange={(e) => setForm({ ...form, duration_days: e.target.value })}
                  required
                  className="w-full h-11 px-3 rounded-xl bg-[#101010] border border-white/10 text-white num-tabular focus:border-[#CCFF00] outline-none"
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-1.5" aria-label="Durações comuns">
              {PRESETS.map((pr) => (
                <button
                  key={pr.days}
                  type="button"
                  onClick={() => setForm({ ...form, duration_days: pr.days })}
                  className={`px-3 py-1.5 rounded-full border font-semibold ${Number(form.duration_days) === pr.days ? 'bg-[#CCFF00] text-[#101010] border-[#CCFF00]' : 'border-white/10 text-[var(--g-mut)] hover:text-white'}`}
                >
                  {pr.label}
                </button>
              ))}
            </div>

            {error && <p role="alert" className="text-[#EF4444] font-semibold">{error}</p>}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded-xl text-white hover:bg-white/10 font-bold">
                Cancelar
              </button>
              <button type="submit" disabled={busy} className="px-4 py-2 rounded-xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] font-extrabold disabled:opacity-50">
                {busy ? 'Salvando…' : 'Salvar plano'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
