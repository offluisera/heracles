// src/pages/gym/ReportsPage.jsx
// Relatório do mês: receita, despesas, quem entrou, quem pagou atrasado, quem está em atraso e quem saiu.
// "Baixar PDF" usa a impressão do navegador (Salvar como PDF), sem biblioteca extra.
import React, { useMemo, useState } from 'react';
import { FileDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { useHeracles } from '../../context/HeraclesContext';
import { useGymMetrics } from '../../hooks/useGymMetrics';
import { formatBRL, formatDateBR, getTodayISO } from '../../utils/formatters';
import { exitReasonLabel } from '../../utils/enrollment';

const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const CATEGORY_LABEL = { fixed: 'Custo fixo', maintenance: 'Manutenção de aparelhos', personnel: 'Equipe e instrutores', other: 'Outros' };
const METHOD_LABEL = { pix: 'PIX', cash: 'Dinheiro', dinheiro: 'Dinheiro', card: 'Cartão', cartao: 'Cartão', credit: 'Crédito', debit: 'Débito', boleto: 'Boleto' };

const monthLabel = (key) => {
  const [y, m] = key.split('-').map(Number);
  const name = MONTHS[m - 1];
  return `${name[0].toUpperCase()}${name.slice(1)} de ${y}`;
};
const shiftMonth = (key, delta) => {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};
const dayDiff = (a, b) => Math.round((new Date(`${a.slice(0, 10)}T12:00:00`) - new Date(`${b.slice(0, 10)}T12:00:00`)) / 86400000);
const inMonth = (iso, key) => Boolean(iso) && String(iso).slice(0, 7) === key;

function groupSum(list, keyFn, valFn) {
  const map = new Map();
  list.forEach((x) => {
    const k = keyFn(x);
    map.set(k, (map.get(k) || 0) + valFn(x));
  });
  return [...map.entries()].sort((a, b) => b[1] - a[1]);
}

export default function ReportsPage() {
  const { store } = useHeracles();
  const metrics = useGymMetrics();
  const academy = metrics.academy;
  const currentKey = getTodayISO().slice(0, 7);
  const [monthKey, setMonthKey] = useState(currentKey);
  const isCurrent = monthKey === currentKey;
  const tolerance = Number(academy?.tolerance_days || 0);

  const r = useMemo(() => {
    const aid = academy?.id;
    const students = (store?.students || []).filter((s) => s.academy_id === aid);
    const byId = Object.fromEntries(students.map((s) => [s.id, s]));
    const pays = (store?.payments || []).filter((p) => p.academy_id === aid && (p.month_key === monthKey || inMonth(p.paid_at, monthKey)));
    const exps = (store?.expenses || []).filter((e) => e.academy_id === aid && (e.month_key === monthKey || inMonth(e.paid_at, monthKey)));

    const revenue = pays.reduce((a, p) => a + Number(p.amount || 0), 0);
    const expenses = exps.reduce((a, e) => a + Number(e.amount || 0), 0);
    const tuition = pays.filter((p) => p.student_id);

    const late = tuition
      .filter((p) => p.reference_due_date && p.paid_at && dayDiff(p.paid_at, p.reference_due_date) > tolerance)
      .map((p) => ({ ...p, days: dayDiff(p.paid_at, p.reference_due_date), name: p.student_name || byId[p.student_id]?.name || 'Aluno' }))
      .sort((a, b) => b.days - a.days);

    const joined = students
      .filter((s) => inMonth(s.created_at, monthKey) || pays.some((p) => p.student_id === s.id && /matr[ií]cula/i.test(p.description || '')))
      .sort((a, b) => String(a.name).localeCompare(String(b.name)));

    const left = students
      .filter((s) => s.active === false && inMonth(s.inactive_at, monthKey))
      .sort((a, b) => String(a.inactive_at).localeCompare(String(b.inactive_at)));
    const leftByReason = groupSum(left, (s) => exitReasonLabel(s.inactive_reason), () => 1);

    const today = getTodayISO();
    const overdueNow = isCurrent
      ? metrics.students.filter((s) => s.sem.paymentStatus === 'overdue').sort((a, b) => a.sem.daysUntilDue - b.sem.daysUntilDue)
      : [];
    const atRisk = overdueNow.filter((s) => dayDiff(today, s.due_date) > 30);

    return {
      revenue,
      expenses,
      profit: revenue - expenses,
      tuitionCount: tuition.length,
      ticket: tuition.length ? tuition.reduce((a, p) => a + Number(p.amount || 0), 0) / tuition.length : 0,
      byMethod: groupSum(pays, (p) => METHOD_LABEL[p.payment_method] || p.payment_method || 'Outros', (p) => Number(p.amount || 0)),
      byCategory: groupSum(exps, (e) => CATEGORY_LABEL[e.category] || e.category || 'Outros', (e) => Number(e.amount || 0)),
      late,
      joined,
      left,
      leftByReason,
      lostRevenue: left.reduce((a, s) => a + Number(s.plan_price || 0), 0),
      sales: pays.filter((p) => p.kind === 'sale'),
      topProducts: groupSum(pays.filter((p) => p.kind === 'sale').flatMap((p) => p.items || []), (i) => i.name, (i) => Number(i.price) * Number(i.qty)).slice(0, 6),
      overdueNow,
      atRisk,
      activeNow: metrics.students.filter((s) => s.sem.paymentStatus !== 'overdue').length,
    };
  }, [store?.students, store?.payments, store?.expenses, academy?.id, monthKey, isCurrent, tolerance, metrics.students]);

  const Section = ({ title, children, count }) => (
    <section className="rp-card rounded-3xl bg-[#161616] border border-white/[0.08] p-5 space-y-3 break-inside-avoid">
      <h2 className="text-sm font-extrabold text-white">
        {title}
        {count != null && <span className="ml-2 text-[var(--g-mut)] font-semibold num-tabular">({count})</span>}
      </h2>
      {children}
    </section>
  );
  const Empty = ({ children }) => <p className="text-xs text-[var(--g-mut)]">{children}</p>;
  const Row = ({ left, right, sub }) => (
    <li className="flex items-center justify-between gap-3 py-2 text-xs">
      <div className="min-w-0">
        <div className="font-semibold text-white truncate">{left}</div>
        {sub && <div className="text-[var(--g-mut)]">{sub}</div>}
      </div>
      <div className="font-bold text-white num-tabular shrink-0">{right}</div>
    </li>
  );

  return (
    <div id="report-print" className="space-y-6">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">Relatório do mês</h1>
          <p className="text-xs sm:text-sm text-[var(--g-mut)] mt-0.5">
            {academy?.name} · {monthLabel(monthKey)}
            <span className="rp-only"> · gerado em {formatDateBR(getTodayISO())}</span>
          </p>
        </div>
        <div className="rp-hide flex items-center gap-2">
          <div className="inline-flex items-center rounded-2xl bg-[#1F1F1F] border border-white/10">
            <button type="button" onClick={() => setMonthKey((k) => shiftMonth(k, -1))} aria-label="Mês anterior" className="p-2 text-[var(--g-mut)] hover:text-white">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 text-xs font-bold text-white min-w-[9rem] text-center">{monthLabel(monthKey)}</span>
            <button type="button" onClick={() => setMonthKey((k) => shiftMonth(k, 1))} disabled={isCurrent} aria-label="Próximo mês" className="p-2 text-[var(--g-mut)] hover:text-white disabled:opacity-30">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <button type="button" onClick={() => window.print()} className="px-4 py-2 rounded-2xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold inline-flex items-center gap-1.5 active:scale-95 transition-transform">
            <FileDown className="w-4 h-4" /> Baixar PDF
          </button>
        </div>
      </div>

      <section aria-label="Resumo" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          ['Receita', formatBRL(r.revenue)],
          ['Despesas', formatBRL(r.expenses)],
          ['Resultado', formatBRL(r.profit)],
          ['Ticket médio', formatBRL(r.ticket)],
        ].map(([label, value]) => (
          <div key={label} className="rp-card rounded-3xl bg-[#161616] border border-white/[0.08] p-4">
            <div className="text-[11px] text-[var(--g-mut)] font-semibold">{label}</div>
            <div className={`text-xl font-extrabold num-tabular mt-1 ${label === 'Resultado' && r.profit < 0 ? 'text-[#EF4444]' : 'text-white'}`}>{value}</div>
          </div>
        ))}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Section title="Receita por forma de pagamento">
          {r.byMethod.length ? (
            <ul className="divide-y divide-white/[0.06]">
              {r.byMethod.map(([k, v]) => <Row key={k} left={k} right={formatBRL(v)} />)}
            </ul>
          ) : <Empty>Nenhum recebimento no mês.</Empty>}
        </Section>

        <Section title="Despesas por categoria">
          {r.byCategory.length ? (
            <ul className="divide-y divide-white/[0.06]">
              {r.byCategory.map(([k, v]) => <Row key={k} left={k} right={formatBRL(v)} />)}
            </ul>
          ) : <Empty>Nenhuma despesa no mês.</Empty>}
        </Section>

        <Section title="Balcão" count={r.sales.length}>
          {r.sales.length ? (
            <>
              <p className="text-xs text-[var(--g-mut)]">Vendas no mês: <strong className="text-white num-tabular">{formatBRL(r.sales.reduce((a, p) => a + Number(p.amount || 0), 0))}</strong></p>
              <ul className="divide-y divide-white/[0.06]">
                {r.topProducts.map(([k, v]) => <Row key={k} left={k} right={formatBRL(v)} />)}
              </ul>
            </>
          ) : <Empty>Nenhuma venda no balcão no mês.</Empty>}
        </Section>

        <Section title="Novos alunos" count={r.joined.length}>
          {r.joined.length ? (
            <ul className="divide-y divide-white/[0.06]">
              {r.joined.map((s) => <Row key={s.id} left={s.name} sub={s.plan_name} right={formatBRL(s.plan_price || 0)} />)}
            </ul>
          ) : <Empty>Nenhuma matrícula no mês.</Empty>}
        </Section>

        <Section title="Pagaram com atraso" count={r.late.length}>
          {r.late.length ? (
            <ul className="divide-y divide-white/[0.06]">
              {r.late.map((p) => (
                <Row key={p.id} left={p.name} sub={`Venceu ${formatDateBR(p.reference_due_date)} · pagou ${formatDateBR(p.paid_at)}`} right={`${p.days} dias`} />
              ))}
            </ul>
          ) : <Empty>Ninguém pagou depois da tolerância de {tolerance} dias.</Empty>}
        </Section>

        {isCurrent && (
          <Section title="Em atraso agora" count={r.overdueNow.length}>
            {r.overdueNow.length ? (
              <ul className="divide-y divide-white/[0.06]">
                {r.overdueNow.map((s) => (
                  <Row key={s.id} left={s.name} sub={`Venceu ${formatDateBR(s.due_date)} · ${Math.abs(s.sem.daysUntilDue)} dias`} right={formatBRL(s.plan_price || 0)} />
                ))}
              </ul>
            ) : <Empty>Ninguém em atraso.</Empty>}
          </Section>
        )}

        <Section title="Saíram" count={r.left.length}>
          {r.left.length ? (
            <>
              <div className="flex flex-wrap gap-1.5">
                {r.leftByReason.map(([k, n]) => (
                  <span key={k} className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white/[0.06] text-white">
                    {k}: <span className="num-tabular">{n}</span>
                  </span>
                ))}
              </div>
              <ul className="divide-y divide-white/[0.06]">
                {r.left.map((s) => (
                  <Row
                    key={s.id}
                    left={s.name}
                    sub={`Saiu ${formatDateBR(s.inactive_at)} · ${exitReasonLabel(s.inactive_reason)}${s.inactive_note ? ` · ${s.inactive_note}` : ''}`}
                    right={formatBRL(s.plan_price || 0)}
                  />
                ))}
              </ul>
              <p className="text-[11px] text-[var(--g-mut)]">
                Valor dos planos que deixaram de ser renovados: <strong className="text-white num-tabular">{formatBRL(r.lostRevenue)}</strong>
              </p>
            </>
          ) : <Empty>Nenhuma matrícula encerrada no mês.</Empty>}
        </Section>

        {isCurrent && (
          <Section title="Em risco de sair" count={r.atRisk.length}>
            {r.atRisk.length ? (
              <ul className="divide-y divide-white/[0.06]">
                {r.atRisk.map((s) => <Row key={s.id} left={s.name} sub={`Sem pagar há ${Math.abs(s.sem.daysUntilDue)} dias`} right={formatBRL(s.plan_price || 0)} />)}
              </ul>
            ) : <Empty>Ninguém está há mais de 30 dias sem pagar.</Empty>}
          </Section>
        )}
      </div>

      <p className="text-[11px] text-[var(--g-mut)]">
        {r.tuitionCount} mensalidades recebidas · {r.activeNow} alunos em dia hoje. "Pagaram com atraso" considera a tolerância de {tolerance} dias da academia.
      </p>
    </div>
  );
}
