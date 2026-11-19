// LGPD: pedidos de exclusão de dados feitos pelos alunos no app (some quando não há pedidos)
import React, { useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { useHeracles } from '../../context/HeraclesContext';
import { formatDateBR } from '../../utils/formatters';

export const DELETE_CONFIRM_TEXT =
  'Excluir os dados pessoais deste aluno?\n\nApaga nome, CPF, telefone, saúde, avaliações, treinos e ficha, e encerra o acesso ao app. Os pagamentos ficam no caixa, sem o nome. Não dá para desfazer.';

export default function DataRequestsCard({ academyId }) {
  const { store, anonymizeStudent } = useHeracles();
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const pending = (store?.students || []).filter(
    (s) => s.academy_id === academyId && s.data_deletion_requested_at && !s.anonymized_at
  );
  if (pending.length === 0) return null;

  const run = async (id) => {
    if (!window.confirm(DELETE_CONFIRM_TEXT)) return;
    setBusyId(id);
    setError('');
    try {
      await anonymizeStudent(id);
    } catch (err) {
      setError(err?.message || 'Não foi possível excluir.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section aria-labelledby="lgpd-title" className="rounded-3xl border border-[#EF4444]/30 bg-[#EF4444]/[0.05] p-5 space-y-3">
      <h2 id="lgpd-title" className="text-sm font-extrabold text-white inline-flex items-center gap-2">
        <ShieldAlert className="w-4 h-4 text-[#EF4444]" /> Pedidos de exclusão de dados (LGPD)
        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#EF4444]/15 text-[#EF4444] num-tabular">{pending.length}</span>
      </h2>
      <p className="text-xs text-[var(--g-mut)]">A lei pede resposta em até 15 dias. Confira se não há pendência de pagamento antes de excluir.</p>
      {error && <p role="alert" className="text-xs font-semibold text-[#EF4444]">{error}</p>}
      <ul className="divide-y divide-white/[0.06]">
        {pending.map((s) => (
          <li key={s.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
            <div className="min-w-0">
              <div className="font-bold text-white truncate">{s.name}</div>
              <div className="text-[var(--g-mut)]">Pedido em {formatDateBR(s.data_deletion_requested_at)}</div>
            </div>
            <button
              type="button"
              disabled={busyId === s.id}
              onClick={() => run(s.id)}
              className="shrink-0 px-3 py-1.5 rounded-lg bg-[#EF4444] hover:bg-[#DC2626] text-white font-bold disabled:opacity-50"
            >
              {busyId === s.id ? 'Excluindo…' : 'Excluir dados'}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
