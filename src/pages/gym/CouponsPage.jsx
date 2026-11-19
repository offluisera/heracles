// Cupons de matrícula e programa de indicação (aluno indica amigo e ganha desconto)
import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Ticket, Gift, X } from 'lucide-react';
import { useHeracles } from '../../context/HeraclesContext';
import { useGymMetrics } from '../../hooks/useGymMetrics';
import { couponLabel, referralCode } from '../../utils/growth';
import { formatBRL, formatDateBR, getTodayISO } from '../../utils/formatters';

function CouponModal({ value, onClose, onSave }) {
  const [form, setForm] = useState({ code: '', kind: 'percent', value: 10, max_uses: 0, active: true, ...value, expires_at: value?.expires_at || '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const input = 'w-full bg-[#101010] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00]';
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onSave({ ...form, expires_at: form.expires_at || null });
      onClose();
    } catch (err) {
      setError(err?.message || 'Não foi possível salvar.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md grid place-items-center p-4" role="dialog" aria-modal="true" aria-labelledby="cpn-title">
      <form onSubmit={submit} className="w-full max-w-sm rounded-3xl bg-[#161616] border border-white/10 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 id="cpn-title" className="text-base font-extrabold text-white">{value?.id ? 'Editar cupom' : 'Novo cupom'}</h2>
          <button type="button" onClick={onClose} aria-label="Fechar" className="p-1 rounded-lg text-[var(--g-mut)] hover:text-white"><X className="w-5 h-5" /></button>
        </div>
        <label className="block space-y-1 text-[11px] font-bold text-white">
          Código
          <input className={`${input} font-mono uppercase tracking-wider`} value={form.code} onChange={(e) => set('code', e.target.value.toUpperCase())} placeholder="VERAO20" maxLength={20} />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block space-y-1 text-[11px] font-bold text-white">
            Tipo
            <select className={input} value={form.kind} onChange={(e) => set('kind', e.target.value)}>
              <option value="percent">% do plano</option>
              <option value="amount">Valor em R$</option>
            </select>
          </label>
          <label className="block space-y-1 text-[11px] font-bold text-white">
            {form.kind === 'percent' ? 'Desconto (%)' : 'Desconto (R$)'}
            <input type="number" min="0" step={form.kind === 'percent' ? '1' : '0.01'} className={input} value={form.value} onChange={(e) => set('value', e.target.value)} />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="block space-y-1 text-[11px] font-bold text-white">
            Limite de usos
            <input type="number" min="0" className={input} value={form.max_uses} onChange={(e) => set('max_uses', e.target.value)} />
            <span className="block text-[10px] font-normal text-[var(--g-mut)]">0 = sem limite</span>
          </label>
          <label className="block space-y-1 text-[11px] font-bold text-white">
            Vale até
            <input type="date" className={input} value={form.expires_at} onChange={(e) => set('expires_at', e.target.value)} />
          </label>
        </div>
        <label className="flex items-center gap-2 text-xs text-white">
          <input type="checkbox" className="accent-[#CCFF00]" checked={form.active !== false} onChange={(e) => set('active', e.target.checked)} /> Ativo
        </label>
        {error && <p role="alert" className="text-xs font-semibold text-[#EF4444]">{error}</p>}
        <div className="flex gap-2">
          <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-bold">Cancelar</button>
          <button type="submit" disabled={busy} className="flex-1 py-2.5 rounded-xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold disabled:opacity-50">{busy ? 'Salvando…' : 'Salvar'}</button>
        </div>
      </form>
    </div>
  );
}

export default function CouponsPage() {
  const { store, saveCoupon, deleteCoupon, updateAcademySettings, showToast } = useHeracles();
  const metrics = useGymMetrics();
  const academy = metrics.academy;
  const coupons = (store?.coupons || []).filter((c) => c.academy_id === academy?.id);
  const [editing, setEditing] = useState(null);
  const [ref, setRef] = useState({ active: true, reward: 0, friend: 0 });
  const today = getTodayISO();

  useEffect(() => {
    setRef({
      active: academy?.referral_active !== false,
      reward: Number(academy?.referral_reward || 0),
      friend: Number(academy?.referral_friend_discount || 0),
    });
  }, [academy?.referral_active, academy?.referral_reward, academy?.referral_friend_discount]);

  const topReferrers = useMemo(
    () =>
      (store?.students || [])
        .filter((s) => s.academy_id === academy?.id && Number(s.referral_count || 0) > 0)
        .sort((a, b) => Number(b.referral_count) - Number(a.referral_count))
        .slice(0, 8),
    [store?.students, academy?.id]
  );

  const saveRef = async (e) => {
    e.preventDefault();
    await updateAcademySettings({ referral_active: ref.active, referral_reward: Math.max(0, Number(ref.reward) || 0), referral_friend_discount: Math.max(0, Number(ref.friend) || 0) });
    showToast('Programa de indicação salvo.');
  };

  const input = 'w-full bg-[#101010] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00]';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">Cupons e indicação</h1>
        <p className="text-xs sm:text-sm text-[var(--g-mut)] mt-0.5">O desconto entra na matrícula (Novo aluno). Se o 1º pagamento não for na hora, ele fica guardado para a próxima mensalidade.</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
        <section className="rounded-3xl bg-[#161616] border border-white/[0.08] p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-extrabold text-white inline-flex items-center gap-2"><Ticket className="w-4 h-4 text-[#CCFF00]" /> Cupons</h2>
            <button type="button" onClick={() => setEditing({})} className="px-3 py-1.5 rounded-xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold inline-flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" /> Cupom
            </button>
          </div>
          {coupons.length === 0 ? (
            <p className="text-xs text-[var(--g-mut)]">Nenhum cupom. Crie um para campanhas (ex.: VERAO20).</p>
          ) : (
            <ul className="divide-y divide-white/[0.06]">
              {coupons.map((c) => {
                const expired = c.expires_at && c.expires_at < today;
                const soldOut = Number(c.max_uses) > 0 && Number(c.uses || 0) >= Number(c.max_uses);
                const state = c.active === false ? 'Desativado' : expired ? 'Vencido' : soldOut ? 'Esgotado' : 'Ativo';
                return (
                  <li key={c.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-extrabold tracking-wider text-white">{c.code}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${state === 'Ativo' ? 'bg-[#22C55E]/15 text-[#22C55E]' : 'bg-white/10 text-[var(--g-mut)]'}`}>{state}</span>
                      </div>
                      <div className="text-[var(--g-mut)]">
                        {couponLabel(c)} · usado {Number(c.uses || 0)}x{Number(c.max_uses) > 0 ? ` de ${c.max_uses}` : ''}
                        {c.expires_at ? ` · até ${formatDateBR(c.expires_at)}` : ''}
                      </div>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button type="button" onClick={() => setEditing(c)} aria-label={`Editar ${c.code}`} className="p-1.5 rounded-lg text-[var(--g-mut)] hover:text-white hover:bg-white/10"><Pencil className="w-4 h-4" /></button>
                      <button type="button" onClick={() => window.confirm(`Apagar o cupom ${c.code}?`) && deleteCoupon(c.id)} aria-label={`Apagar ${c.code}`} className="p-1.5 rounded-lg text-[var(--g-mut)] hover:text-[#EF4444] hover:bg-[#EF4444]/10"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="rounded-3xl bg-[#161616] border border-white/[0.08] p-5 space-y-4">
          <h2 className="text-sm font-extrabold text-white inline-flex items-center gap-2"><Gift className="w-4 h-4 text-[#CCFF00]" /> Indique um amigo</h2>
          <p className="text-xs text-[var(--g-mut)]">Cada aluno tem um código no app (Perfil). Na matrícula do amigo, digite o código: o amigo ganha o desconto e quem indicou ganha crédito na próxima mensalidade.</p>
          <form onSubmit={saveRef} className="space-y-3">
            <label className="flex items-center gap-2 text-xs text-white">
              <input type="checkbox" className="accent-[#CCFF00]" checked={ref.active} onChange={(e) => setRef((r) => ({ ...r, active: e.target.checked }))} /> Programa ligado
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1 text-[11px] font-bold text-white">
                Quem indica ganha (R$)
                <input type="number" min="0" step="0.01" className={input} value={ref.reward} onChange={(e) => setRef((r) => ({ ...r, reward: e.target.value }))} />
              </label>
              <label className="block space-y-1 text-[11px] font-bold text-white">
                Amigo ganha na matrícula (R$)
                <input type="number" min="0" step="0.01" className={input} value={ref.friend} onChange={(e) => setRef((r) => ({ ...r, friend: e.target.value }))} />
              </label>
            </div>
            <button type="submit" className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-extrabold">Salvar indicação</button>
          </form>

          <div className="border-t border-white/[0.06] pt-3 space-y-2">
            <h3 className="text-xs font-extrabold text-white">Quem mais indicou</h3>
            {topReferrers.length === 0 ? (
              <p className="text-xs text-[var(--g-mut)]">Ninguém indicou ainda.</p>
            ) : (
              <ul className="space-y-1.5 text-xs">
                {topReferrers.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-2">
                    <span className="text-white truncate">{s.name} <span className="font-mono text-[var(--g-mut)]">{referralCode(s)}</span></span>
                    <span className="shrink-0 text-[var(--g-mut)] num-tabular">
                      {s.referral_count} {Number(s.referral_count) === 1 ? 'amigo' : 'amigos'}
                      {Number(s.next_discount || 0) > 0 ? ` · ${formatBRL(s.next_discount)} a usar` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      {editing && <CouponModal value={editing} onClose={() => setEditing(null)} onSave={saveCoupon} />}
    </div>
  );
}
