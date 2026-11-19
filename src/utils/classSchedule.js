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

// minutos desde 00:00 de "HH:MM"
const minutesOf = (hhmm) => {
  const [h, m] = String(hhmm || '00:00').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

// Na entrada pela recepção: qual reserva de hoje desse aluno vale como presença?
// Vale de 60 min antes do início até o fim da aula. Se houver mais de uma, a mais próxima do horário.
export function bookingForCheckin(bookings = [], classes = [], studentId, at = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  const today = `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`;
  const now = at.getHours() * 60 + at.getMinutes();
  const options = bookings
    .filter((b) => b.student_id === studentId && b.date === today)
    .map((b) => {
      const cls = classes.find((c) => c.id === b.class_id);
      const start = minutesOf(b.start || cls?.start);
      const end = start + Number(cls?.duration_min || 60);
      return { b, start, end };
    })
    .filter((o) => now >= o.start - 60 && now <= o.end)
    .sort((a, b) => Math.abs(a.start - now) - Math.abs(b.start - now));
  return options[0]?.b || null;
}
