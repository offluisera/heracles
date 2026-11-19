// src/components/student/StudentDetails.jsx
// Aba "Detalhes": treinos completos do mês escolhido (data, hora, tempo, kcal, exercícios, região)
import React, { useState } from 'react';
import { ChevronDown, Clock, Flame, Dumbbell, CalendarDays } from 'lucide-react';
import {
  WEEKDAYS_PT,
  MONTHS_SHORT,
  monthKeyOf,
  monthLabel,
  summarizeMonth,
  formatDuration,
} from '../../utils/workoutInsights';
import LoadProgressCard from './LoadProgressCard';

const pad = (n) => String(n).padStart(2, '0');

export default function StudentDetails({ logs }) {
  const currentKey = monthKeyOf(new Date());
  const [monthKey, setMonthKey] = useState(currentKey);

  const keys = Array.from(new Set([currentKey, ...logs.map((l) => monthKeyOf(l.completed_at))])).sort(
    (a, b) => b.localeCompare(a)
  );
  const safeKey = keys.includes(monthKey) ? monthKey : currentKey;
  const summary = summarizeMonth(logs, safeKey);
  const list = [...summary.list].sort((a, b) => b.completed_at.localeCompare(a.completed_at));

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Detalhes de Treino
          </h1>
          <p className="text-xs sm:text-sm text-[var(--g-mut)] mt-0.5">
            Seus treinos registrados no app
          </p>
        </div>

        <div className="relative shrink-0">
          <CalendarDays className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#CCFF00] pointer-events-none" />
          <select
            value={safeKey}
            onChange={(e) => setMonthKey(e.target.value)}
            aria-label="Escolher mês"
            className="appearance-none bg-[var(--g-card)] border border-white/10 rounded-2xl pl-9 pr-8 py-2.5 text-xs font-bold text-white focus:outline-none focus:border-[#CCFF00]"
          >
            {keys.map((k) => (
              <option key={k} value={k}>
                {monthLabel(k)}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--g-mut)] pointer-events-none" />
        </div>
      </header>

      <LoadProgressCard logs={logs} />

      {/* Resumo do mês */}
      <section className="grid grid-cols-3 gap-2.5">
        {[
          { icon: Dumbbell, value: summary.count, label: 'Treinos' },
          {
            icon: Clock,
            value: summary.count ? formatDuration(summary.avgSec) : '—',
            label: 'Tempo médio',
          },
          {
            icon: Flame,
            value: summary.count ? summary.avgKcal : '—',
            label: 'Calorias médias',
          },
        ].map(({ icon: Icon, value, label }) => (
          <div key={label} className="gym-card !p-3 text-center">
            <Icon className="w-4 h-4 text-[#CCFF00] mx-auto mb-1.5" />
            <div className="num-tabular text-lg sm:text-xl font-extrabold tracking-tight text-white leading-tight">
              {value}
            </div>
            <div className="text-[10px] text-[var(--g-mut)] mt-0.5">{label}</div>
          </div>
        ))}
      </section>

      {/* Lista de treinos */}
      <section className="space-y-2.5" aria-label="Treinos do mês">
        {list.length === 0 ? (
          <div className="gym-card text-center text-xs text-[var(--g-mut)]">
            Nenhum treino registrado em {monthLabel(safeKey)}.
          </div>
        ) : (
          list.map((log) => {
            const d = new Date(log.completed_at);
            const started = log.started_at ? new Date(log.started_at) : d;
            return (
              <div
                key={log.id}
                className="rounded-[20px] bg-[var(--g-card)] border border-white/[0.04] p-3.5 flex items-center gap-3"
              >
                <div className="w-12 shrink-0 text-center rounded-xl bg-[#101010] border border-white/[0.06] py-1.5">
                  <div className="num-tabular text-lg font-extrabold text-[#CCFF00] leading-none">
                    {pad(d.getDate())}
                  </div>
                  <div className="text-[10px] font-bold uppercase text-[var(--g-mut)] mt-0.5">
                    {MONTHS_SHORT[d.getMonth()]}
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="text-sm font-extrabold text-white truncate">
                    {WEEKDAYS_PT[d.getDay()]} · {pad(started.getHours())}:{pad(started.getMinutes())}
                  </div>
                  <div className="flex items-center flex-wrap gap-x-3 gap-y-0.5 mt-1 text-[11px] text-[var(--g-mut)] num-tabular">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatDuration(log.duration_seconds)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Flame className="w-3 h-3 text-[#F59E0B]" />
                      {log.calories} kcal
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Dumbbell className="w-3 h-3" />
                      {log.exercises_count} exercícios
                    </span>
                  </div>
                </div>

                <span className="shrink-0 px-2.5 py-1 rounded-full bg-[#CCFF00]/10 border border-[#CCFF00]/30 text-[10px] font-extrabold text-[#CCFF00] whitespace-nowrap">
                  {log.region}
                </span>
              </div>
            );
          })
        )}
      </section>
    </div>
  );
}
