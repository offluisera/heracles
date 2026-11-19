// Agenda de aulas semanais: gera as próximas ocorrências e conta as vagas
import { addDaysISO, getTodayISO } from './formatters';

export const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
export const WEEKDAYS_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const weekdayOf = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
};

// já começou? (não dá para reservar aula que começou)
export function hasStarted(dateISO, start) {
  const [y, m, d] = dateISO.split('-').map(Number);
  const [hh, mm] = String(start || '00:00').split(':').map(Number);
  return new Date(y, m - 1, d, hh, mm).getTime() <= Date.now();
}

export function upcomingSessions(classes = [], bookings = [], days = 7, from = getTodayISO()) {
  const out = [];
  for (let i = 0; i < days; i++) {
    const date = addDaysISO(from, i);
    const wd = weekdayOf(date);
    classes
      .filter((c) => c.active !== false && Number(c.weekday) === wd)
      .forEach((c) => {
        const list = bookings.filter((b) => b.class_id === c.id && b.date === date);
        out.push({ key: `${c.id}_${date}`, cls: c, date, weekday: wd, booked: list, left: Math.max(0, Number(c.capacity) - list.length), started: hasStarted(date, c.start) });
      });
  }
  return out.sort((a, b) => (a.date + a.cls.start).localeCompare(b.date + b.cls.start));
}

export const dayLabel = (iso) => {
  const today = getTodayISO();
  if (iso === today) return 'Hoje';
  if (iso === addDaysISO(today, 1)) return 'Amanhã';
  const [, m, d] = iso.split('-');
  return `${WEEKDAYS_SHORT[weekdayOf(iso)]} ${d}/${m}`;
};
