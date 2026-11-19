// Página pública de status: situação atual e últimos avisos
import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, AlertTriangle, ArrowLeft } from 'lucide-react';
import { useHeracles } from '../context/HeraclesContext';
import { statusLevel, DEFAULT_STATUS_MESSAGE } from '../lib/systemStatus';

const when = (iso) =>
  iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';

export default function StatusPage() {
  const { store } = useHeracles();
  const s = store?.system_status || { level: 'ok' };
  const lvl = statusLevel(s.level);
  const ok = lvl.id === 'ok';
  const history = (s.history || []).filter((h) => h.updated_at).slice(0, 10);

  return (
    <main id="conteudo" className="max-w-2xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6">
      <div>
        <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8E8E93] hover:text-white">
          <ArrowLeft className="w-3.5 h-3.5" /> Voltar ao site
        </Link>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white mt-3">Status do HERACLES</h1>
      </div>

      <section className="rounded-3xl border p-6 flex items-start gap-4" style={{ borderColor: `${lvl.color}55`, background: `${lvl.color}12` }}>
        {ok ? (
          <CheckCircle2 className="w-8 h-8 shrink-0" style={{ color: lvl.color }} aria-hidden="true" />
        ) : (
          <AlertTriangle className="w-8 h-8 shrink-0" style={{ color: lvl.color }} aria-hidden="true" />
        )}
        <div className="space-y-1">
          <h2 className="text-xl font-extrabold text-white">{ok ? 'Todos os sistemas funcionando' : lvl.label}</h2>
          <p className="text-sm text-[#B8B8BE] leading-relaxed">
            {ok ? 'Painel da academia, app do aluno e site estão no ar.' : s.message || DEFAULT_STATUS_MESSAGE[lvl.id]}
          </p>
          {s.updated_at && <p className="text-xs text-[#8E8E93]">Atualizado em {when(s.updated_at)}</p>}
        </div>
      </section>

      <section className="rounded-3xl border border-white/[0.08] bg-[#161616] p-6 space-y-3">
        <h2 className="text-sm font-bold text-white">Últimos avisos</h2>
        {history.length === 0 ? (
          <p className="text-xs text-[#8E8E93]">Nenhum aviso registrado.</p>
        ) : (
          <ol className="space-y-3">
            {history.map((h, i) => {
              const l = statusLevel(h.level);
              return (
                <li key={`${h.updated_at}-${i}`} className="flex items-start gap-3 text-sm">
                  <span className="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0" style={{ background: l.color }} aria-hidden="true" />
                  <div>
                    <div className="font-semibold text-white">{l.label}</div>
                    {h.message && <p className="text-xs text-[#B8B8BE] leading-relaxed">{h.message}</p>}
                    <p className="text-[11px] text-[#8E8E93] num-tabular">{when(h.updated_at)}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </main>
  );
}
