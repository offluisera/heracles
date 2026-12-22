// Receita do HERACLES por academia e cancelamentos (churn). Funções puras: recebem os dados e devolvem números.
// "Saiu" = licença suspensa (o sistema suspende sozinho após 15 dias de atraso, ou o master suspende).
import { getTodayISO } from '../utils/formatters';
import { addMoney } from '../utils/money';

const BILLING = ['active', 'overdue'];
const monthOf = (iso) => String(iso || '').slice(0, 7);
const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

// últimos n meses (YYYY-MM), do mais antigo ao atual
export function lastMonths(n = 6, today = getTodayISO()) {
  const [y, m] = today.split('-').map(Number);
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(y, m - 1 - i, 1);
    out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }
  return out;
}

const MONTH_PT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export const monthLabel = (ym) => `${MONTH_PT[Number(ym.slice(5, 7)) - 1]}/${ym.slice(2, 4)}`;

// data em que a academia saiu (suspensa); null se continua
// academia interna (teste do dono): fora da cobrança, do MRR e dos relatórios
export const isInternalAcademy = (a) => a?.internal === true;

export const churnedAt = (a) => (a?.status === 'suspended' ? a.churned_at || a.status_changed_at || null : null);

// quanto cada academia já pagou e há quanto tempo é cliente
export function revenueByAcademy(academies = [], invoices = [], today = getTodayISO()) {
  return academies
    .filter((a) => !isInternalAcademy(a))
    .map((a) => {
      const inv = invoices.filter((i) => i.academy_id === a.id);
      const paid = inv.filter((i) => i.status === 'paid');
      const paidTotal = paid.reduce(addMoney('amount'), 0);
      const open = inv.filter((i) => i.status === 'pending' || i.status === 'overdue').reduce(addMoney('amount'), 0);
      const end = churnedAt(a) ? String(churnedAt(a)).slice(0, 10) : today;
      const start = String(a.created_at || end).slice(0, 10);
      const months = Math.max(1, Math.round(daysBetween(start, end) / 30.44));
      const lastPaid = paid.map((i) => i.paid_at).filter(Boolean).sort().pop() || null;
      return {
        id: a.id,
        name: a.name,
        plan: a.saas_plan,
        status: a.status,
        fee: Number(a.monthly_fee || 0),
        paidTotal: Math.round(paidTotal * 100) / 100,
        paidCount: paid.length,
        open: Math.round(open * 100) / 100,
        months,
        perMonth: Math.round((paidTotal / months) * 100) / 100,
        lastPaid,
        churnedAt: churnedAt(a),
      };
    })
    .sort((x, y) => y.paidTotal - x.paidTotal);
}

// churn (cancelamentos) e crescimento da receita recorrente
export function churnStats(allAcademies = [], invoices = [], today = getTodayISO()) {
  const academies = allAcademies.filter((a) => !isInternalAcademy(a));
  const mrrOf = (list) => list.reduce(addMoney('monthly_fee'), 0);
  const billing = academies.filter((a) => BILLING.includes(a.status));
  const mrr = mrrOf(billing);

  // últimos 30 dias
  const recent = academies.filter((a) => {
    const at = churnedAt(a);
    return at && daysBetween(String(at).slice(0, 10), today) <= 30;
  });
  const mrrLost30 = mrrOf(recent);
  const base = billing.length + recent.length;
  const logoChurn = base ? recent.length / base : 0;
  const revenueChurn = mrr + mrrLost30 ? mrrLost30 / (mrr + mrrLost30) : 0;

  // por mês: entrou (virou cliente pagante) x saiu
  const months = lastMonths(6, today);
  const byMonth = months.map((ym) => {
    const gone = academies.filter((a) => monthOf(churnedAt(a)) === ym);
    const joined = academies.filter((a) => a.status !== 'trial' && monthOf(a.created_at) === ym);
    const received = invoices
      .filter((i) => i.status === 'paid' && monthOf(i.paid_at) === ym)
      .reduce(addMoney('amount'), 0);
    return {
      month: ym,
      label: monthLabel(ym),
      joined: joined.length,
      gone: gone.length,
      newMrr: mrrOf(joined),
      lostMrr: mrrOf(gone),
      netMrr: mrrOf(joined) - mrrOf(gone),
      received: Math.round(received * 100) / 100,
    };
  });

  // valor médio que uma academia deixa (LTV) = mensalidade média ÷ churn mensal
  const avgFee = billing.length ? mrr / billing.length : 0;
  const ltv = logoChurn > 0 ? avgFee / logoChurn : null;

  return {
    mrr,
    arr: mrr * 12,
    billingCount: billing.length,
    churned30: recent,
    mrrLost30,
    logoChurn,
    revenueChurn,
    avgFee,
    ltv,
    byMonth,
    thisMonth: byMonth[byMonth.length - 1],
  };
}
