// src/pages/master/OverviewPage.jsx
// Visão geral do SaaS: receita (com tendência de 6 meses), riscos, o que pede atenção hoje
// e as últimas ações do painel.
import { useMemo, useState } from 'react';
import { useHeracles } from '../../context/HeraclesContext';
import { Link } from 'react-router-dom';
import { ArrowRight, LogIn, MessageCircle, RotateCcw, ShieldCheck, ChevronRight, TrendingUp, TrendingDown } from 'lucide-react';
import KpiCard from './components/KpiCard';
import StatusBadge from './components/StatusBadge';
import AcademyHealthCard from './components/AcademyHealthCard';
import BackupReminderCard from './components/BackupReminderCard';
import { ACTION_LABELS, describeLog } from './AuditPage';
import {
  formatBRL,
  formatDateBR,
  formatRelativeDays,
  buildWhatsAppUrl,
  buildB2BOwnerWhatsAppMessage,
} from '../../utils/formatters';
import { addMoney } from '../../utils/money';

const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

// receita recebida por mês (faturas pagas), últimos 6 meses
function useRevenueSeries(invoices) {
  return useMemo(() => {
    const now = new Date();
    const series = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const total = invoices
        .filter((inv) => inv.status !== 'pending' && inv.paid_at && String(inv.paid_at).slice(0, 7) === key)
        .reduce(addMoney('amount'), 0);
      series.push({ key, label: MONTHS[d.getMonth()], total });
    }
    return series;
  }, [invoices]);
}

function RevenueChart({ series }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(1, ...series.map((s) => s.total));
  const last = series[series.length - 1]?.total || 0;
  const prev = series[series.length - 2]?.total || 0;
  const delta = prev ? ((last - prev) / prev) * 100 : null;
  const shown = hover ?? series.length - 1;

  return (
    <div className="ms-card p-5 flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="text-xs font-semibold text-[#8E8E93]">Recebido por mês</span>
          <div className="font-display-heracles text-3xl leading-none text-white num-tabular mt-2">
            {formatBRL(series[shown]?.total || 0)}
          </div>
          <span className="text-xs text-[#8E8E93]">
            {series[shown]?.label} · faturas pagas{shown === series.length - 1 ? ' até hoje (mês em andamento)' : ''}
          </span>
        </div>
        {delta !== null && (
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${
              delta >= 0 ? 'border-[#22C55E]/30 bg-[#22C55E]/10 text-[#4ADE80]' : 'border-[#EF4444]/30 bg-[#EF4444]/10 text-[#FCA5A5]'
            }`}
            title="Mês em andamento comparado ao mês anterior inteiro"
          >
            {delta >= 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
            {delta >= 0 ? '+' : ''}
            {delta.toFixed(0)}% vs mês anterior
          </span>
        )}
      </div>

      <div className="flex items-end gap-2 sm:gap-3 h-36" role="img" aria-label={`Receita recebida nos últimos 6 meses: ${series.map((s) => `${s.label} ${formatBRL(s.total)}`).join(', ')}`}>
        {series.map((s, i) => {
          const isLast = i === series.length - 1;
          const on = shown === i;
          return (
            <button
              key={s.key}
              type="button"
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              aria-label={`${s.label}: ${formatBRL(s.total)}`}
              className="flex-1 h-full flex flex-col justify-end items-center gap-2 group focus:outline-none"
            >
              <span
                className={`w-full rounded-t-[8px] rounded-b-[3px] transition-[background-color,transform] duration-300 origin-bottom ${
                  isLast ? 'bg-[#CCFF00]' : on ? 'bg-white/40' : 'bg-white/[0.14] group-hover:bg-white/25'
                } group-focus-visible:outline group-focus-visible:outline-2 group-focus-visible:outline-[#CCFF00]`}
                style={{ height: `${Math.max(4, (s.total / max) * 100)}%` }}
              />
              <span className={`text-[11px] ${on ? 'text-white' : 'text-[#8E8E93]'}`}>{s.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function OverviewPage({ metrics = {}, invoices = [], auditLog = [], onSelectAcademy, onOperate, onRenew, health, onExportBackup }) {
  const billingCms = useHeracles().store?.cms_settings;
  const m = {
    mrr: metrics?.mrr || 0,
    arr: metrics?.arr || 0,
    atRiskRevenue: metrics?.atRiskRevenue || 0,
    atRiskCount: metrics?.atRiskCount || 0,
    expiringIn7DaysCount: metrics?.expiringIn7DaysCount || 0,
    totalStudents: metrics?.totalStudents || 0,
    statusCounts: metrics?.statusCounts || { all: 0, active: 0, trial: 0, overdue: 0, suspended: 0 },
    mrrByPlan: metrics?.mrrByPlan || { spartan: 0, titan: 0, olympus: 0 },
    attentionItems: metrics?.attentionItems || [],
  };
  const series = useRevenueSeries(invoices);
  const planTotal = Math.max(1, m.mrrByPlan.spartan + m.mrrByPlan.titan + m.mrrByPlan.olympus);

  return (
    <div className="space-y-6">
      {onExportBackup && <BackupReminderCard auditLog={auditLog} onExportBackup={onExportBackup} />}

      <section aria-label="Números principais" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard title="Receita mensal (MRR)" value={m.mrr} isCurrency highlightAccent subtitle={`${formatBRL(m.arr)} por ano`} />
        <KpiCard
          title="Receita em risco"
          value={m.atRiskRevenue}
          isCurrency
          badge={m.atRiskCount > 0 ? `${m.atRiskCount} ${m.atRiskCount === 1 ? 'academia' : 'academias'}` : 'Nenhuma'}
          badgeTone={m.atRiskCount > 0 ? 'warn' : 'ok'}
          subtitle="Atrasadas ou suspensas"
        />
        <KpiCard
          title="Vencem em 7 dias"
          value={m.expiringIn7DaysCount}
          subtitle={m.expiringIn7DaysCount > 0 ? 'Licenças para renovar esta semana' : 'Nenhuma licença vence esta semana'}
        />
        <KpiCard title="Alunos na plataforma" value={m.totalStudents} subtitle={`Em ${m.statusCounts.all} academias`} />
      </section>

      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Atenção agora */}
        <div className="ms-card p-5 xl:col-span-7 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#F59E0B]" aria-hidden="true" />
              Atenção agora
            </h2>
            <Link to="/master/academias" className="text-xs font-semibold text-[#8E8E93] hover:text-[#CCFF00] inline-flex items-center gap-1 min-h-[32px]">
              Todas as academias <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          {m.attentionItems.length === 0 ? (
            <div className="flex-1 grid place-items-center rounded-2xl border border-white/[0.06] bg-white/[0.02] p-8 text-center">
              <div>
                <ShieldCheck className="w-8 h-8 text-[#22C55E] mx-auto mb-2" aria-hidden="true" />
                <p className="text-sm font-semibold text-white">Tudo em dia</p>
                <p className="text-xs text-[#8E8E93] mt-0.5">Nenhuma licença atrasada, vencendo ou trial terminando.</p>
              </div>
            </div>
          ) : (
            <ul className="space-y-2">
              {m.attentionItems.map((item) => {
                const isOverdue = item.status === 'overdue';
                const isTrial = item.status === 'trial';
                const rel = formatRelativeDays(item.daysUntilDue);
                const waUrl = item.owner_phone ? buildWhatsAppUrl(item.owner_phone, buildB2BOwnerWhatsAppMessage(item, billingCms)) : null;
                return (
                  <li
                    key={item.id}
                    className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-white text-sm">{item.name}</span>
                        <StatusBadge status={item.status} />
                        <span className="text-xs text-[#B8B8BE] num-tabular">{formatBRL(item.monthly_fee)}/mês</span>
                      </div>
                      <p className="text-xs text-[#8E8E93] mt-0.5">
                        {isOverdue ? 'Venceu' : isTrial ? 'Trial termina' : 'Vence'} {rel} ({formatDateBR(item.due_date)})
                        {item.city_state ? ` · ${item.city_state}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {(isOverdue || isTrial) && waUrl && (
                        <a href={waUrl} target="_blank" rel="noreferrer" className="ms-btn-ghost !h-9 !px-3 text-[#4ADE80]">
                          <MessageCircle className="w-4 h-4" aria-hidden="true" />
                          {isTrial ? 'Chamar' : 'Cobrar'}
                        </a>
                      )}
                      {!isTrial && (
                        <button type="button" onClick={() => onRenew(item.id, 30)} className="ms-btn-ghost !h-9 !px-3" title="Registrar pagamento e renovar 30 dias">
                          <RotateCcw className="w-4 h-4 text-[#4ADE80]" aria-hidden="true" />
                          +30 dias
                        </button>
                      )}
                      <button type="button" onClick={() => onOperate(item.id)} className="ms-btn-primary !h-9 !px-3">
                        <LogIn className="w-4 h-4" aria-hidden="true" />
                        Operar
                      </button>
                      <button type="button" onClick={() => onSelectAcademy(item)} className="ms-icon-btn !w-9 !h-9" aria-label={`Abrir ${item.name}`}>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="xl:col-span-5">
          <RevenueChart series={series} />
        </div>
      </section>

      {health && <AcademyHealthCard health={health} onOperate={onOperate} />}

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="ms-card p-5 space-y-3">
          <h2 className="text-sm font-bold text-white">Academias por status</h2>
          <ul className="space-y-2.5 text-sm">
            {[
              ['Ativas', m.statusCounts.active, '#22C55E'],
              ['Trial', m.statusCounts.trial, '#3B82F6'],
              ['Atrasadas', m.statusCounts.overdue, '#F59E0B'],
              ['Suspensas', m.statusCounts.suspended, '#EF4444'],
            ].map(([label, n, c]) => (
              <li key={label} className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[#B8B8BE]">
                  <span className="w-2 h-2 rounded-full" style={{ background: c }} aria-hidden="true" />
                  {label}
                </span>
                <span className="font-semibold text-white num-tabular">{n}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="ms-card p-5 space-y-3">
          <h2 className="text-sm font-bold text-white">Receita mensal por plano</h2>
          <ul className="space-y-3 text-sm">
            {[
              ['Spartan', m.mrrByPlan.spartan],
              ['Titan', m.mrrByPlan.titan],
              ['Olympus', m.mrrByPlan.olympus],
            ].map(([label, v]) => (
              <li key={label}>
                <div className="flex items-center justify-between">
                  <span className="text-[#B8B8BE]">{label}</span>
                  <span className="font-semibold text-white num-tabular">{formatBRL(v)}</span>
                </div>
                <div className="mt-1.5 h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                  <div className="h-full rounded-full bg-[#CCFF00]" style={{ width: `${(v / planTotal) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="ms-card p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-white">Últimas ações</h2>
            <Link to="/master/registro" className="text-xs font-semibold text-[#8E8E93] hover:text-[#CCFF00] min-h-[32px] inline-flex items-center">
              Ver registro
            </Link>
          </div>
          {auditLog.length === 0 ? (
            <p className="text-xs text-[#8E8E93]">Nada registrado ainda.</p>
          ) : (
            <ul className="space-y-2.5">
              {auditLog.slice(0, 4).map((e) => (
                <li key={e.id} className="text-xs leading-snug">
                  <span className="text-white font-semibold">{ACTION_LABELS[e.action]?.label || e.action}</span>
                  <span className="text-[#8E8E93]"> · {describeLog(e) || e.actor_name}</span>
                  <span className="block text-[11px] text-[#8E8E93] num-tabular">
                    {new Date(e.at).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} · {e.actor_name}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
