// Receita e cancelamentos: receita recorrente mensal (MRR), churn e quanto cada academia rende
import React, { useMemo, useState } from 'react';
import KpiCard from './components/KpiCard';
import StatusBadge from './components/StatusBadge';
import PlanBadge from './components/PlanBadge';
import { formatBRL, formatDateBR } from '../../utils/formatters';
import { churnStats, revenueByAcademy } from '../../lib/saasMetrics';

const pct = (v) => `${(v * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;
const dateOf = (iso) => (iso ? formatDateBR(String(iso).slice(0, 10)) : '—');

// barras do recebido por mês (uma série só: sem legenda; o título diz o que é)
function ReceivedBars({ months }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(1, ...months.map((m) => m.received));
  return (
    <figure className="ms-card p-5 space-y-3">
      <figcaption className="flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-bold text-white">Recebido por mês (licenças pagas)</h2>
        <span className="text-xs text-[#8E8E93] num-tabular">
          {hover !== null ? `${months[hover].label}: ${formatBRL(months[hover].received)}` : 'Passe o mouse nas barras'}
        </span>
      </figcaption>
      <div className="relative h-40 flex items-end gap-3 border-b border-white/[0.08]" role="img" aria-label={`Recebido por mês: ${months.map((m) => `${m.label} ${formatBRL(m.received)}`).join(', ')}`}>
        {months.map((m, i) => (
          <div
            key={m.month}
            className="flex-1 h-full flex items-end justify-center cursor-default"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
          >
            <div
              className="w-full max-w-[44px] rounded-t-[4px] transition-opacity"
              style={{
                height: `${Math.max(2, (m.received / max) * 100)}%`,
                background: '#CCFF00',
                opacity: hover === null || hover === i ? 1 : 0.45,
              }}
            />
          </div>
        ))}
      </div>
      <div className="flex gap-3">
        {months.map((m) => (
          <span key={m.month} className="flex-1 text-center text-[11px] text-[#8E8E93] num-tabular">{m.label}</span>
        ))}
      </div>
    </figure>
  );
}

export default function RevenuePage({ academies = [], invoices = [] }) {
  const stats = useMemo(() => churnStats(academies, invoices), [academies, invoices]);
  const rows = useMemo(() => revenueByAcademy(academies, invoices), [academies, invoices]);
  const [sort, setSort] = useState('paidTotal');
  const sorted = [...rows].sort((a, b) => (sort === 'name' ? a.name.localeCompare(b.name) : Number(b[sort] || 0) - Number(a[sort] || 0)));
  const gone = rows.filter((r) => r.churnedAt).sort((a, b) => String(b.churnedAt).localeCompare(String(a.churnedAt)));
  const tm = stats.thisMonth || { newMrr: 0, lostMrr: 0, netMrr: 0 };

  const th = (key, label, align = 'text-right') => (
    <th scope="col" className={`px-3 py-2.5 font-semibold ${align}`}>
      <button type="button" onClick={() => setSort(key)} className={`hover:text-white ${sort === key ? 'text-white' : ''}`}>
        {label}{sort === key ? ' ↓' : ''}
      </button>
    </th>
  );

  return (
    <div className="space-y-6">
      <p className="text-sm text-[#8E8E93]">Saída = licença suspensa (pelo master ou sozinha após 15 dias de atraso).</p>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Receita recorrente (MRR)" value={stats.mrr} isCurrency highlightAccent subtitle={`${stats.billingCount} pagando · ${formatBRL(stats.arr)}/ano`} />
        <KpiCard
          title="Churn de academias (30 dias)"
          value={pct(stats.logoChurn)}
          badge={stats.churned30.length ? `${stats.churned30.length} saíram` : 'ninguém saiu'}
          badgeTone={stats.churned30.length ? 'warn' : 'ok'}
          subtitle="Saíram ÷ pagando"
        />
        <KpiCard title="Churn de receita (30 dias)" value={pct(stats.revenueChurn)} subtitle={`${formatBRL(stats.mrrLost30)} por mês perdidos`} />
        <KpiCard
          title="MRR líquido do mês"
          value={tm.netMrr}
          isCurrency
          subtitle={`+${formatBRL(tm.newMrr)} · −${formatBRL(tm.lostMrr)}`}
          badge={stats.ltv ? `LTV ${formatBRL(stats.ltv)}` : undefined}
        />
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-[1.4fr_1fr] gap-4">
        <ReceivedBars months={stats.byMonth} />
        <section className="ms-card p-5">
          <h2 className="text-sm font-bold text-white mb-3">Entradas e saídas por mês</h2>
          <table className="w-full text-xs">
            <thead className="text-[#8E8E93]">
              <tr>
                <th scope="col" className="text-left font-semibold pb-2">Mês</th>
                <th scope="col" className="text-right font-semibold pb-2">Entraram</th>
                <th scope="col" className="text-right font-semibold pb-2">Saíram</th>
                <th scope="col" className="text-right font-semibold pb-2">MRR líquido</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {stats.byMonth.map((m) => (
                <tr key={m.month}>
                  <td className="py-2 text-white">{m.label}</td>
                  <td className="py-2 text-right num-tabular text-white">{m.joined}</td>
                  <td className="py-2 text-right num-tabular text-white">{m.gone}</td>
                  <td className={`py-2 text-right num-tabular font-semibold ${m.netMrr < 0 ? 'text-[#F87171]' : 'text-white'}`}>{formatBRL(m.netMrr)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      <section className="ms-card overflow-hidden">
        <div className="p-5 pb-3 flex items-baseline justify-between gap-3">
          <h2 className="text-sm font-bold text-white">Quanto cada academia rende</h2>
          <span className="text-xs text-[#8E8E93]">Clique no título da coluna para ordenar</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs min-w-[760px]">
            <thead className="text-[#8E8E93] bg-white/[0.02]">
              <tr>
                {th('name', 'Academia', 'text-left')}
                <th scope="col" className="px-3 py-2.5 font-semibold text-left">Plano</th>
                {th('fee', 'Mensalidade')}
                {th('paidTotal', 'Já pagou')}
                {th('months', 'Meses')}
                {th('perMonth', 'Média/mês')}
                <th scope="col" className="px-3 py-2.5 font-semibold text-right">Último pagamento</th>
                {th('open', 'Em aberto')}
                <th scope="col" className="px-3 py-2.5 font-semibold text-left">Situação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {sorted.map((r) => (
                <tr key={r.id} className="hover:bg-white/[0.02]">
                  <td className="px-3 py-2.5 text-white font-semibold">{r.name}</td>
                  <td className="px-3 py-2.5"><PlanBadge plan={r.plan} /></td>
                  <td className="px-3 py-2.5 text-right num-tabular text-white">{formatBRL(r.fee)}</td>
                  <td className="px-3 py-2.5 text-right num-tabular text-white font-bold">{formatBRL(r.paidTotal)}</td>
                  <td className="px-3 py-2.5 text-right num-tabular text-white">{r.months}</td>
                  <td className="px-3 py-2.5 text-right num-tabular text-white">{formatBRL(r.perMonth)}</td>
                  <td className="px-3 py-2.5 text-right num-tabular text-[#B8B8BE]">{dateOf(r.lastPaid)}</td>
                  <td className={`px-3 py-2.5 text-right num-tabular ${r.open ? 'text-[#FBBF24] font-semibold' : 'text-[#8E8E93]'}`}>{r.open ? formatBRL(r.open) : '—'}</td>
                  <td className="px-3 py-2.5"><StatusBadge status={r.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="ms-card p-5 space-y-3">
        <h2 className="text-sm font-bold text-white">Academias que saíram</h2>
        {gone.length === 0 ? (
          <p className="text-xs text-[#8E8E93]">Nenhuma academia saiu. Quando uma licença é suspensa, ela aparece aqui.</p>
        ) : (
          <ul className="divide-y divide-white/[0.06]">
            {gone.map((r) => (
              <li key={r.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-white font-semibold">{r.name}</span>
                <span className="text-[#B8B8BE] num-tabular">
                  saiu em {dateOf(r.churnedAt)} · ficou {r.months} {r.months === 1 ? 'mês' : 'meses'} · pagou {formatBRL(r.paidTotal)} · −{formatBRL(r.fee)}/mês
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
