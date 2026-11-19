// src/components/student/StudentHome.jsx
// Aba "Início": pizza de treinos do mês, estatísticas, próximo treino, peso e dicas
import React from 'react';
import {
  Flame,
  Trophy,
  Dumbbell,
  CalendarDays,
  Building2,
  ChevronRight,
  Scale,
  Lightbulb,
  Clock,
  Zap,
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  BellRing,
  QrCode,
  Users,
} from 'lucide-react';
import { useHeracles } from '../../context/HeraclesContext';
import { dayLabel } from '../../utils/classSchedule';
import InstallAppCard from './InstallAppCard';
import { DEFAULT_REMINDER_DAYS } from '../../lib/pwa';
import { KineticNumber } from '../ui/KineticComponents';
import StatusPill from '../gym/StatusPill';
import DonutRing from './DonutRing';
import { formatDateBR, getTodayISO } from '../../utils/formatters';
import {
  WEEKDAYS_PT,
  monthKeyOf,
  monthLabel,
  daysInMonthOf,
  summarizeMonth,
  formatDuration,
  tipOfDay,
  getInitials,
} from '../../utils/workoutInsights';

function MiniStat({ icon: Icon, label, value, sub }) {
  return (
    <div className="gym-card flex flex-col gap-2 !p-3.5">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-xl bg-white/[0.05] border border-white/[0.08] flex items-center justify-center text-[#CCFF00] shrink-0">
          <Icon className="w-4 h-4" />
        </div>
        <span className="text-[11px] font-semibold text-[var(--g-mut)] leading-tight">{label}</span>
      </div>
      <div>
        <div className="text-xl font-extrabold tracking-tight text-white num-tabular leading-tight">
          {value}
        </div>
        {sub && <div className="text-[10px] text-[var(--g-mut)] mt-0.5">{sub}</div>}
      </div>
    </div>
  );
}

export default function StudentHome({
  student,
  academy,
  logs,
  assessments,
  sem,
  todayDivision,
  todayRegion,
  onOpenWorkout,
  onOpenQr,
  onOpenClasses,
  achievements,
  onOpenAchievements,
}) {
  const { store } = useHeracles();
  const myNext = (store?.class_bookings || [])
    .filter((b) => b.student_id === student.id && b.date >= getTodayISO())
    .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))[0];
  const now = new Date();
  const monthKey = monthKeyOf(now);
  const month = summarizeMonth(logs, monthKey);
  const daysInMonth = daysInMonthOf(monthKey);
  const consistency = Math.min(100, Math.round((month.days / Math.max(1, now.getDate())) * 100));

  const cheer =
    consistency >= 70
      ? 'Você está mandando bem!'
      : consistency >= 40
      ? 'Bom ritmo, continue!'
      : 'Bora retomar o ritmo!';

  const lastIso = logs[0]?.completed_at || student.last_workout_at;
  const lastDate = lastIso ? new Date(lastIso) : null;
  const entryWeekday = lastDate ? WEEKDAYS_PT[lastDate.getDay()] : '—';
  const idleDays = lastDate ? Math.floor((now.getTime() - lastDate.getTime()) / 86400000) : null;
  const reminderDays = student.reminder_opt ?? DEFAULT_REMINDER_DAYS;

  const sorted = [...assessments].sort((a, b) =>
    String(b.assessed_at).localeCompare(String(a.assessed_at))
  );
  const latest = sorted[0];
  const previous = sorted[1];
  const weightDelta =
    latest && previous ? Number(latest.weight_kg) - Number(previous.weight_kg) : null;

  const firstName = (student.name || 'Aluno').split(' ')[0];

  const dueText =
    sem.daysUntilDue < 0
      ? `Venceu há ${Math.abs(sem.daysUntilDue)} dia(s)`
      : sem.daysUntilDue === 0
      ? 'Vence hoje'
      : `Vence em ${sem.daysUntilDue} dia(s)`;

  return (
    <div className="space-y-4">
      {/* Saudação */}
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-12 h-12 rounded-2xl bg-[#CCFF00] text-[#101010] flex items-center justify-center font-black text-base shrink-0">
            {getInitials(student.name)}
          </div>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white truncate">
              Olá, {firstName}! 👋
            </h1>
            <p className="text-xs text-[var(--g-mut)] font-semibold truncate">
              Bora evoluir hoje? · {academy?.name}
            </p>
          </div>
        </div>

        <div
          className="px-3 py-2 rounded-2xl bg-[#CCFF00]/10 border border-[#CCFF00]/30 flex items-center gap-1.5 shrink-0"
          title="Ofensiva de treinos concluídos"
        >
          <Flame className="w-4 h-4 text-[#CCFF00] fill-[#CCFF00]" />
          <KineticNumber
            value={student.streak_count}
            className="text-sm font-extrabold text-[#CCFF00]"
          />
          <span className="text-[10px] font-bold uppercase text-[var(--g-mut)]">Dias</span>
        </div>
      </header>

      {idleDays !== null && reminderDays > 0 && idleDays >= reminderDays && !sem.isWorkoutBlocked && (
        <section role="status" className="rounded-[20px] border border-[#F59E0B]/40 bg-[#F59E0B]/[0.08] p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#F59E0B]/20 text-[#F59E0B] flex items-center justify-center shrink-0">
            <BellRing className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-extrabold text-white">Faz {idleDays} dias sem treinar</p>
            <p className="text-[11px] text-[var(--g-mut)]">
              {todayDivision ? `Seu treino de hoje é o ${todayDivision}${todayRegion ? ` (${todayRegion})` : ''}.` : 'Sua ficha está esperando.'} Bora retomar a ofensiva?
            </p>
          </div>
          <button type="button" onClick={onOpenWorkout} className="shrink-0 px-3 py-2 rounded-xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold">
            Treinar
          </button>
        </section>
      )}

      {(onOpenQr || onOpenClasses) && (
        <div className="grid grid-cols-2 gap-3">
          {onOpenQr && (
            <button type="button" onClick={onOpenQr} className="gym-card !p-3.5 flex items-center gap-3 text-left hover:border-[#CCFF00]/40">
              <QrCode className="w-6 h-6 text-[#CCFF00] shrink-0" />
              <span className="text-xs font-extrabold text-white leading-tight">QR de entrada<span className="block text-[10px] font-semibold text-[var(--g-mut)]">Mostre na recepção</span></span>
            </button>
          )}
          {onOpenClasses && (
            <button type="button" onClick={onOpenClasses} className="gym-card !p-3.5 flex items-center gap-3 text-left hover:border-[#CCFF00]/40">
              <Users className="w-6 h-6 text-[#CCFF00] shrink-0" />
              <span className="text-xs font-extrabold text-white leading-tight">Aulas coletivas<span className="block text-[10px] font-semibold text-[var(--g-mut)] truncate">{myNext ? `${dayLabel(myNext.date)} ${myNext.start} · ${myNext.class_name}` : 'Reservar vaga'}</span></span>
            </button>
          )}
        </div>
      )}

      {achievements && onOpenAchievements && (
        <button type="button" onClick={onOpenAchievements} className="gym-card w-full text-left flex items-center gap-3.5 hover:border-[#CCFF00]/40">
          <div className="w-12 h-12 shrink-0 rounded-2xl bg-[#CCFF00] text-[#101010] grid place-items-center leading-none text-center">
            <span>
              <span className="block text-[8px] font-black uppercase">Nível</span>
              <span className="block text-lg font-black num-tabular">{achievements.level.index}</span>
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-extrabold text-white truncate">{achievements.level.name}</span>
              <span className="text-[11px] text-[var(--g-mut)] num-tabular shrink-0">{achievements.unlocked.length}/{achievements.total} medalhas</span>
            </div>
            <div className="mt-1.5 h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div className="h-full rounded-full bg-[#CCFF00]" style={{ width: `${Math.round(achievements.level.pct * 100)}%` }} />
            </div>
            <p className="text-[10px] text-[var(--g-mut)] mt-1 truncate">
              {achievements.nextUp[0] ? `Próxima: ${achievements.nextUp[0].name} (${achievements.nextUp[0].current}/${achievements.nextUp[0].goal})` : 'Veja suas medalhas e o ranking do mês'}
            </p>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--g-mut)] shrink-0" />
        </button>
      )}

      <InstallAppCard dismissible />

      {/* Pizza: treinos do mês */}
      <section className="gym-card">
        <div className="mb-3">
          <h2 className="text-base font-extrabold tracking-tight text-white">
            Treinos consecutivos
          </h2>
          <p className="text-xs text-[var(--g-mut)]">Neste mês · {monthLabel(monthKey)}</p>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-5 sm:gap-8">
          <DonutRing
            value={month.days}
            total={daysInMonth}
            label={month.days}
            sublabel={`de ${daysInMonth} dias`}
            ariaLabel={`${month.days} dias treinados de ${daysInMonth} neste mês`}
          />

          <div className="flex-1 w-full space-y-3 text-center sm:text-left">
            <div className="inline-flex sm:flex items-center gap-2 text-[#CCFF00] justify-center sm:justify-start">
              <Trophy className="w-6 h-6" />
              <span className="text-sm font-extrabold text-white">{cheer}</span>
            </div>
            <div className="flex items-center gap-2 justify-center sm:justify-start">
              <Flame className="w-4 h-4 text-[#F59E0B]" />
              <span className="num-tabular text-2xl font-extrabold text-[#CCFF00]">
                +{consistency}%
              </span>
              <span className="text-xs text-[var(--g-mut)]">de consistência</span>
            </div>
            <p className="text-[11px] text-[var(--g-mut)]">
              Dias treinados ÷ dias do mês até hoje.
            </p>
          </div>
        </div>
      </section>

      {/* Total de treinos + Dia da semana */}
      <section className="grid grid-cols-2 gap-3">
        <MiniStat
          icon={Dumbbell}
          label="Total de treinos"
          value={logs.length}
          sub={`${month.count} neste mês`}
        />
        <MiniStat
          icon={CalendarDays}
          label="Dia da semana que entrou"
          value={entryWeekday}
          sub={lastDate ? `Último treino · ${formatDateBR(lastIso.slice(0, 10))}` : 'Sem treinos ainda'}
        />
      </section>

      {/* Próximo treino */}
      <button
        type="button"
        onClick={onOpenWorkout}
        className="w-full text-left gym-card flex items-center justify-between gap-3 hover:-translate-y-0.5 transition-transform border border-white/[0.04] hover:border-white/10"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-[#CCFF00]/10 border border-[#CCFF00]/25 flex items-center justify-center text-[#CCFF00] shrink-0">
            <CalendarDays className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-semibold text-[var(--g-mut)]">Próximo treino</span>
            <div className="text-lg font-extrabold tracking-tight text-white truncate">
              {todayDivision ? `Treino ${todayDivision} · ${todayRegion}` : 'Sem ficha cadastrada'}
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-[var(--g-mut)] mt-0.5">
              <Building2 className="w-3.5 h-3.5" />
              <span className="truncate">{academy?.name}</span>
            </div>
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-[#CCFF00] shrink-0" />
      </button>

      {/* Peso atual + Dica do dia */}
      <section className="grid grid-cols-2 gap-3">
        <div className="gym-card flex flex-col gap-2 !p-3.5">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-white/[0.05] border border-white/[0.08] flex items-center justify-center text-[#CCFF00] shrink-0">
              <Scale className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-semibold text-[var(--g-mut)]">Peso atual</span>
          </div>
          <div className="flex items-end gap-2 flex-wrap">
            <span className="num-tabular text-xl font-extrabold tracking-tight text-white leading-tight">
              {latest ? `${latest.weight_kg} kg` : '—'}
            </span>
            {weightDelta !== null && (
              <span
                className={`inline-flex items-center text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                  weightDelta >= 0
                    ? 'bg-[#22C55E]/15 text-[#22C55E]'
                    : 'bg-[#F59E0B]/15 text-[#F59E0B]'
                }`}
              >
                {weightDelta >= 0 ? (
                  <ArrowUpRight className="w-3 h-3" />
                ) : (
                  <ArrowDownRight className="w-3 h-3" />
                )}
                {Math.abs(weightDelta).toFixed(1)}
              </span>
            )}
          </div>
          <div className="text-[10px] text-[var(--g-mut)]">
            {latest ? `Avaliação de ${formatDateBR(latest.assessed_at)}` : 'Sem avaliação registrada'}
          </div>
        </div>

        <div className="gym-card flex flex-col gap-2 !p-3.5 border border-[#CCFF00]/25">
          <div className="flex items-center gap-2 text-[#CCFF00]">
            <Lightbulb className="w-4 h-4" />
            <span className="text-[11px] font-extrabold">Dica do dia</span>
          </div>
          <p className="text-xs text-white/90 leading-relaxed">{tipOfDay(now)}</p>
        </div>
      </section>

      {/* Informações interessantes */}
      <section aria-label="Resumo do mês" className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <MiniStat
          icon={Clock}
          label="Tempo treinado no mês"
          value={month.totalSec ? formatDuration(month.totalSec) : '—'}
          sub={month.count ? `Média ${formatDuration(month.avgSec)} por treino` : 'Faça seu 1º treino'}
        />
        <MiniStat
          icon={Zap}
          label="Calorias queimadas no mês"
          value={month.totalKcal ? `${month.totalKcal.toLocaleString('pt-BR')} kcal` : '—'}
          sub={month.count ? `Média ${month.avgKcal} kcal por treino` : 'Estimativa por treino'}
        />
        <div className="gym-card flex flex-col gap-2 !p-3.5">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-white/[0.05] border border-white/[0.08] flex items-center justify-center text-[#CCFF00] shrink-0">
              <Wallet className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-semibold text-[var(--g-mut)]">Mensalidade</span>
          </div>
          <div>
            <StatusPill status={sem.paymentStatus} size="xs" />
          </div>
          <div className="text-[10px] text-[var(--g-mut)]">
            {dueText} · {formatDateBR(student.due_date)}
          </div>
        </div>
      </section>
    </div>
  );
}
