// App do aluno: aulas coletivas dos próximos 7 dias com reserva de vaga
import React, { useState } from 'react';
import { CalendarDays, Users, Clock } from 'lucide-react';
import { useHeracles } from '../../context/HeraclesContext';
import { upcomingSessions, dayLabel } from '../../utils/classSchedule';

export default function StudentClasses({ student, blocked }) {
  const { store, bookClass, cancelBooking, session, showToast } = useHeracles();
  const [busy, setBusy] = useState('');
  const classes = (store?.classes || []).filter((c) => c.academy_id === student.academy_id);
  const sessions = upcomingSessions(classes, store?.class_bookings || []);
  const canAct = session?.role === 'student';

  const run = async (key, fn) => {
    setBusy(key);
    try {
      await fn();
    } catch (err) {
      showToast(err?.message || 'Não foi possível concluir.', 'error');
    } finally {
      setBusy('');
    }
  };

  const days = [...new Set(sessions.map((s) => s.date))];

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">Aulas coletivas</h1>
        <p className="text-xs sm:text-sm text-[var(--g-mut)] mt-0.5">Reserve sua vaga para os próximos 7 dias.</p>
      </header>

      {blocked && (
        <p className="rounded-2xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs font-semibold text-[#EF4444]">
          Mensalidade vencida: regularize na recepção para reservar.
        </p>
      )}

      {sessions.length === 0 ? (
        <div className="gym-card text-center text-xs text-[var(--g-mut)]">A academia ainda não cadastrou aulas coletivas.</div>
      ) : (
        days.map((date) => (
          <section key={date} className="space-y-2" aria-label={dayLabel(date)}>
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#CCFF00] inline-flex items-center gap-1.5">
              <CalendarDays className="w-3.5 h-3.5" /> {dayLabel(date)}
            </h2>
            {sessions
              .filter((s) => s.date === date)
              .map((s) => {
                const mine = s.booked.find((b) => b.student_id === student.id);
                const full = s.left === 0 && !mine;
                return (
                  <div key={s.key} className={`rounded-[20px] border p-3.5 flex items-center gap-3 ${mine ? 'border-[#CCFF00]/50 bg-[#CCFF00]/[0.06]' : 'border-white/[0.06] bg-[var(--g-card)]'} ${s.started ? 'opacity-50' : ''}`}>
                    <div className="w-14 shrink-0 text-center">
                      <div className="num-tabular text-lg font-extrabold text-white leading-none">{s.cls.start}</div>
                      <div className="text-[10px] text-[var(--g-mut)] mt-1 inline-flex items-center gap-0.5"><Clock className="w-3 h-3" />{s.cls.duration_min} min</div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-extrabold text-white truncate">{s.cls.name}</div>
                      <div className="text-[11px] text-[var(--g-mut)] truncate">
                        {s.cls.instructor ? `${s.cls.instructor} · ` : ''}
                        <span className="inline-flex items-center gap-0.5"><Users className="w-3 h-3" />{s.left} {s.left === 1 ? 'vaga' : 'vagas'}</span>
                      </div>
                    </div>
                    {s.started ? (
                      <span className="text-[11px] text-[var(--g-mut)] shrink-0">{mine ? 'Você reservou' : 'Já começou'}</span>
                    ) : mine ? (
                      <button type="button" disabled={!canAct || busy === s.key} onClick={() => run(s.key, () => cancelBooking(mine.id))} className="shrink-0 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold disabled:opacity-50">
                        Cancelar
                      </button>
                    ) : (
                      <button type="button" disabled={!canAct || blocked || full || busy === s.key} onClick={() => run(s.key, () => bookClass(s.cls.id, s.date))} className="shrink-0 px-3 py-2 rounded-xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold disabled:opacity-40">
                        {full ? 'Lotada' : 'Reservar'}
                      </button>
                    )}
                  </div>
                );
              })}
          </section>
        ))
      )}
    </div>
  );
}
