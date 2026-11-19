// LGPD no app do aluno: termos, autorização dos dados de saúde e pedido de exclusão
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useHeracles } from '../../context/HeraclesContext';
import { formatDateBR } from '../../utils/formatters';

export default function MyDataCard({ student }) {
  const { session, setHealthConsent, requestDataDeletion } = useHeracles();
  const [busy, setBusy] = useState(false);
  const isStudent = session?.role === 'student';
  const requested = student.data_deletion_requested_at;

  const run = async (fn) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="gym-card space-y-3" aria-labelledby="mydata-title">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-xl bg-[#CCFF00]/10 border border-[#CCFF00]/25 flex items-center justify-center text-[#CCFF00]">
          <ShieldCheck className="w-4 h-4" />
        </div>
        <div>
          <h2 id="mydata-title" className="text-base font-extrabold tracking-tight text-white">Meus dados</h2>
          <p className="text-[11px] text-[var(--g-mut)]">
            <Link to="/termos" className="underline hover:text-white">Termos de uso</Link> ·{' '}
            <Link to="/privacidade" className="underline hover:text-white">Política de privacidade</Link>
          </p>
        </div>
      </div>

      <label className="flex items-start justify-between gap-3 text-xs">
        <span className="text-white/90">
          Autorizo usar meus dados de saúde para montar o treino
          <span className="block text-[10px] text-[var(--g-mut)]">Observações, avaliações físicas e cargas.</span>
        </span>
        <input
          type="checkbox"
          className="mt-0.5 accent-[#CCFF00] w-4 h-4 shrink-0"
          checked={Boolean(student.health_consent)}
          disabled={!isStudent || busy}
          onChange={(e) => run(() => setHealthConsent(e.target.checked))}
        />
      </label>

      <div className="border-t border-white/[0.06] pt-3">
        {requested ? (
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="text-[#F59E0B] font-semibold">Exclusão pedida em {formatDateBR(requested)}. A academia vai concluir.</span>
            <button type="button" disabled={!isStudent || busy} onClick={() => run(() => requestDataDeletion(true))} className="shrink-0 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 font-bold text-white disabled:opacity-50">
              Cancelar pedido
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={!isStudent || busy}
            onClick={() =>
              window.confirm('Pedir a exclusão dos seus dados? A academia vai apagar seu cadastro, treinos e avaliações e encerrar seu acesso ao app.') &&
              run(() => requestDataDeletion(false))
            }
            className="text-xs font-bold text-[#EF4444]/80 hover:text-[#EF4444] disabled:opacity-50"
          >
            Pedir exclusão dos meus dados
          </button>
        )}
      </div>
    </section>
  );
}
