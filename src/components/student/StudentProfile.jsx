// src/components/student/StudentProfile.jsx
// Aba "Perfil": dados pessoais, financeiro (faturas), academia e evolução de medidas
import React from 'react';
import {
  Cake,
  Scale,
  Ruler,
  Building2,
  Wallet,
  LogOut,
  Phone,
  CreditCard,
  Flame,
  ShieldAlert,
} from 'lucide-react';
import StatusPill from '../gym/StatusPill';
import {
  formatBRL,
  formatDateBR,
  formatPhoneBR,
} from '../../utils/formatters';
import { getAge, getInitials } from '../../utils/workoutInsights';
import { useHeracles } from '../../context/HeraclesContext';
import ChangePinCard from './ChangePinCard';
import TrainingReminderCard from './TrainingReminderCard';
import InstallAppCard from './InstallAppCard';
import MyDataCard from './MyDataCard';
import ReferralCard from './ReferralCard';
import PaymentHistoryCard from './PaymentHistoryCard';
import MetricLineChart from '../charts/MetricLineChart';

const fmtM = (v, unit) => (v === null || v === undefined || v === '' ? '—' : `${v} ${unit}`);

function InfoTile({ icon: Icon, label, value }) {
  return (
    <div className="gym-card !p-3.5 flex items-center gap-3 min-w-0">
      <div className="w-9 h-9 rounded-xl bg-white/[0.05] border border-white/[0.08] flex items-center justify-center text-[#CCFF00] shrink-0">
        <Icon className="w-4 h-4" />
      </div>
      <div className="min-w-0">
        <div className="text-[10px] font-semibold text-[var(--g-mut)]">{label}</div>
        <div className="text-sm font-extrabold text-white truncate">{value}</div>
      </div>
    </div>
  );
}

function FinanceRow({ label, value, tone = 'text-white', sub }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5 border-b border-white/[0.06] last:border-b-0">
      <div className="min-w-0">
        <div className="text-xs font-semibold text-white/90">{label}</div>
        {sub && <div className="text-[10px] text-[var(--g-mut)]">{sub}</div>}
      </div>
      <div className={`num-tabular text-sm font-extrabold ${tone} shrink-0`}>{value}</div>
    </div>
  );
}

export default function StudentProfile({
  student,
  academy,
  sem,
  assessments,
  streak,
  onLogout,
}) {
  const { session, store } = useHeracles();
  const isStudent = session?.role === 'student';
  const sorted = [...assessments].sort((a, b) =>
    String(b.assessed_at).localeCompare(String(a.assessed_at))
  );
  const latest = sorted[0];
  const oldest = sorted[sorted.length - 1];
  const age = getAge(student.birth_date);
  const price = Number(student.plan_price || 0);

  const overdue = sem.paymentStatus === 'overdue';
  // Pendente = vence em até 7 dias; Vencida = em atraso
  const pendingAmount = !overdue && sem.daysUntilDue <= 7 ? price : 0;
  const overdueAmount = overdue ? price : 0;

  const diff = (key, fix = 1) =>
    latest && oldest && sorted.length >= 2
      ? (Number(latest[key] || 0) - Number(oldest[key] || 0)).toFixed(fix)
      : null;
  const signed = (v) => (Number(v) >= 0 ? `+${v}` : v);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">Meu Perfil</h1>

      {/* Cartão do aluno */}
      <section className="gym-card flex items-center gap-4">
        <div className="w-16 h-16 rounded-2xl bg-[#CCFF00] text-[#101010] flex items-center justify-center font-black text-2xl shrink-0">
          {getInitials(student.name)}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-extrabold tracking-tight text-white truncate">
            {student.name}
          </h2>
          <p className="text-xs text-[var(--g-mut)] truncate">Plano {student.plan_name}</p>
          <div className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#CCFF00]">
            <Flame className="w-3.5 h-3.5 fill-[#CCFF00]" />
            <span className="num-tabular">{streak} treinos de ofensiva</span>
          </div>
        </div>
      </section>

      {/* Dados */}
      <section className="grid grid-cols-2 gap-3">
        <InfoTile icon={Cake} label="Idade" value={age !== null ? `${age} anos` : '—'} />
        <InfoTile icon={Scale} label="Peso" value={latest ? `${latest.weight_kg} kg` : '—'} />
        <InfoTile
          icon={Ruler}
          label="Altura"
          value={latest?.height_cm ? `${(Number(latest.height_cm) / 100).toFixed(2)} m` : '—'}
        />
        <InfoTile icon={Building2} label="Academia" value={academy?.name || '—'} />
        <InfoTile icon={Phone} label="Telefone" value={student.phone ? formatPhoneBR(student.phone) : '—'} />
        <InfoTile icon={CreditCard} label="Plano" value={student.plan_name || '—'} />
      </section>

      {student.medical_notes && (
        <section className="rounded-2xl bg-white/[0.03] border border-white/[0.06] p-3 flex items-start gap-2 text-[11px] text-[var(--g-mut)]">
          <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0 text-[#F59E0B]" />
          <span>
            <strong className="text-white">Observações de saúde: </strong>
            {student.medical_notes}
          </span>
        </section>
      )}

      {/* Financeiro */}
      <section className="gym-card">
        <div className="flex items-center justify-between gap-3 mb-1">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#CCFF00]/10 border border-[#CCFF00]/25 flex items-center justify-center text-[#CCFF00]">
              <Wallet className="w-4 h-4" />
            </div>
            <h2 className="text-base font-extrabold tracking-tight text-white">Financeiro</h2>
          </div>
          <StatusPill status={sem.paymentStatus} size="xs" />
        </div>

        <FinanceRow
          label="Próxima a vencer"
          sub={overdue ? 'Regularize a fatura vencida' : `Vencimento ${formatDateBR(student.due_date)}`}
          value={overdue ? '—' : formatBRL(price)}
          tone="text-[#CCFF00]"
        />
        <FinanceRow
          label="Fatura pendente"
          sub={pendingAmount ? `Vence em ${Math.max(0, sem.daysUntilDue)} dia(s)` : 'Nada pendente'}
          value={formatBRL(pendingAmount)}
          tone={pendingAmount ? 'text-[#F59E0B]' : 'text-white'}
        />
        <FinanceRow
          label="Fatura vencida"
          sub={overdue ? `Venceu em ${formatDateBR(student.due_date)}` : 'Nenhuma em atraso'}
          value={formatBRL(overdueAmount)}
          tone={overdueAmount ? 'text-[#EF4444]' : 'text-white'}
        />
      </section>

      <PaymentHistoryCard student={student} academy={academy} payments={store?.payments || []} />

      {/* Medidas & evolução */}
      <section className="space-y-3" aria-label="Medidas e evolução">
        <div className="gym-card">
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#CCFF00]">
            Biometria & Hipertrofia
          </span>
          <h2 className="text-lg font-extrabold tracking-tight text-white mt-0.5">
            Medidas & Evolução
          </h2>
        </div>

        {sorted.length >= 2 && (
          <div className="grid grid-cols-3 rounded-[20px] border border-[#CCFF00]/30 bg-[var(--g-card)] overflow-hidden">
            {[
              ['Peso', `${signed(diff('weight_kg'))} kg`],
              ['Peitoral', `${signed(diff('chest_cm'))} cm`],
              ['Braço', `${signed(diff('arm_cm'))} cm`],
            ].map(([label, value], i) => (
              <div key={label} className={`p-3 ${i < 2 ? 'border-r border-white/[0.08]' : ''}`}>
                <span className="block text-[9px] font-bold uppercase text-[var(--g-mut)]">
                  Evolução {label}
                </span>
                <span className="num-tabular text-base sm:text-lg font-extrabold text-[#CCFF00]">
                  {value}
                </span>
              </div>
            ))}
          </div>
        )}

        {sorted.length >= 2 && (
          <div className="grid grid-cols-2 gap-2.5">
            {[
              ['weight_kg', 'Peso', 'kg', 'neutral'],
              ['body_fat_pct', 'Gordura', '%', 'down'],
              ['waist_cm', 'Cintura', 'cm', 'down'],
              ['arm_cm', 'Braço', 'cm', 'up'],
            ].map(([key, title, unit, good]) => {
              const points = [...sorted]
                .reverse()
                .filter((a) => a[key] !== null && a[key] !== undefined && a[key] !== '')
                .map((a) => ({ at: a.assessed_at, value: Number(a[key]) }));
              return points.length >= 2 ? <MetricLineChart key={key} title={title} unit={unit} goodWhen={good} points={points} /> : null;
            })}
          </div>
        )}

        {sorted.length === 0 ? (
          <div className="gym-card text-center text-xs text-[var(--g-mut)]">
            Nenhuma avaliação antropométrica registrada ainda.
          </div>
        ) : (
          sorted.map((ass) => (
            <div key={ass.id} className="gym-card space-y-3">
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
                <span className="text-xs font-extrabold uppercase text-white">Avaliação Física</span>
                <span className="num-tabular text-xs font-bold text-[#CCFF00]">
                  {formatDateBR(ass.assessed_at)}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                {[
                  ['Peso', fmtM(ass.weight_kg, 'kg'), false],
                  ['Peitoral', fmtM(ass.chest_cm, 'cm'), false],
                  ['Braço', fmtM(ass.arm_cm, 'cm'), true],
                  ['Cintura', fmtM(ass.waist_cm, 'cm'), false],
                  ['Coxa', fmtM(ass.thigh_cm, 'cm'), false],
                  ['Altura', fmtM(ass.height_cm, 'cm'), false],
                ].map(([label, value, hot]) => (
                  <div key={label} className="p-2.5 rounded-xl bg-[#101010] border border-white/[0.06]">
                    <span className="block text-[10px] text-[var(--g-mut)] uppercase">{label}</span>
                    <span
                      className={`num-tabular text-sm font-extrabold ${hot ? 'text-[#CCFF00]' : 'text-white'}`}
                    >
                      {value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </section>

      <ReferralCard student={student} academy={academy} />
      <TrainingReminderCard student={student} />
      {isStudent && <ChangePinCard />}
      <InstallAppCard />
      <MyDataCard student={student} />

      {/* Sair */}
      <button
        type="button"
        onClick={onLogout}
        className="w-full py-3.5 rounded-2xl border border-[#CCFF00]/40 text-[#CCFF00] hover:bg-[#CCFF00] hover:text-[#101010] text-xs font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors active:scale-95"
      >
        <LogOut className="w-4 h-4" />
        <span>Sair da conta</span>
      </button>
    </div>
  );
}
