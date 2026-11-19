// Aulas coletivas: grade semanal (cadastro) + próximas aulas com quem reservou
import React, { useState } from 'react';
import { Plus, Pencil, Trash2, Users, X } from 'lucide-react';
import { useHeracles } from '../../context/HeraclesContext';
import { useGymMetrics } from '../../hooks/useGymMetrics';
import { WEEKDAYS, WEEKDAYS_SHORT, upcomingSessions, dayLabel } from '../../utils/classSchedule';

const EMPTY = { name: '', weekday: 1, start: '19:00', duration_min: 45, capacity: 20, instructor: '' };

function ClassModal({ value, onClose, onSave, teachers = [] }) {
  const [form, setForm] = useState({ ...EMPTY, ...value });
  const [days, setDays] = useState(value?.id ? [Number(value.weekday)] : [Number(EMPTY.weekday)]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const editing = Boolean(value?.id);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError('Dê um nome para a aula.');
    if (!days.length) return setError('Escolha pelo menos um dia.');
    setBusy(true);
    try {
      // novo: um cadastro por dia escolhido (ex.: Spinning seg/qua/sex)
      for (const d of editing ? [days[0]] : days) await onSave({ ...form, weekday: d });
      onClose();
    } catch (err) {
      setError(err?.message || 'Não foi possível salvar.');
    } finally {
      setBusy(false);
    }
  };

  const input = 'w-full bg-[#101010] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00]';
  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md grid place-items-center p-4" role="dialog" aria-modal="true" aria-labelledby="cls-title">
      <form onSubmit={submit} className="w-full max-w-md rounded-3xl bg-[#161616] border border-white/10 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 id="cls-title" className="text-base font-extrabold text-white">{editing ? 'Editar aula' : 'Nova aula'}</h2>
          <button type="button" onClick={onClose} aria-label="Fechar" className="p-1 rounded-lg text-[var(--g-mut)] hover:text-white"><X className="w-5 h-5" /></button>
        </div>
        <label className="block space-y-1 text-[11px] font-bold text-white">
          Nome
          <input className={input} value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Spinning, Funcional, Yoga…" maxLength={40} />
        </label>
        <fieldset className="space-y-1">
          <legend className="text-[11px] font-bold text-white mb-1">{editing ? 'Dia da semana' : 'Dias da semana'}</legend>
          <div className="flex flex-wrap gap-1.5">
            {WEEKDAYS_SHORT.map((d, i) => {
              const on = days.includes(i);
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setDays((cur) => (editing ? [i] : on ? cur.filter((x) => x !== i) : [...cur, i]))}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${on ? 'bg-[#CCFF00] text-[#101010] border-[#CCFF00]' : 'border-white/10 text-[var(--g-mut)] hover:text-white'}`}
                >
                  {d}
                </button>
              );
            })}
          </div>
        </fieldset>
        <div className="grid grid-cols-3 gap-2">
          <label className="block space-y-1 text-[11px] font-bold text-white">Início<input type="time" className={input} value={form.start} onChange={(e) => set('start', e.target.value)} /></label>
          <label className="block space-y-1 text-[11px] font-bold text-white">Minutos<input type="number" min="10" className={input} value={form.duration_min} onChange={(e) => set('duration_min', e.target.value)} /></label>
          <label className="block space-y-1 text-[11px] font-bold text-white">Vagas<input type="number" min="1" className={input} value={form.capacity} onChange={(e) => set('capacity', e.target.value)} /></label>
        </div>
        {teachers.length > 0 ? (
          <label className="block space-y-1 text-[11px] font-bold text-white">
            Professor (ele vê esta aula no painel dele)
            <select
              className={input}
              value={form.instructor_id || ''}
              onChange={(e) => {
                const t = teachers.find((x) => x.id === e.target.value);
                setForm((f) => ({ ...f, instructor_id: t ? t.id : null, instructor: t ? t.name.split(' (')[0] : '' }));
              }}
            >
              <option value="">Sem professor definido</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </label>
        ) : (
          <label className="block space-y-1 text-[11px] font-bold text-white">
            Professor (opcional)
            <input className={input} value={form.instructor} onChange={(e) => set('instructor', e.target.value)} maxLength={40} />
          </label>
        )}
        {error && <p role="alert" className="text-xs font-semibold text-[#EF4444]">{error}</p>}
        <div className="flex gap-2">
          <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-bold">Cancelar</button>
          <button type="submit" disabled={busy} className="flex-1 py-2.5 rounded-xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold disabled:opacity-50">{busy ? 'Salvando…' : 'Salvar'}</button>
        </div>
      </form>
    </div>
  );
}

export default function ClassesPage() {
  const { store, saveClass, deleteClass, session, instructorList } = useHeracles();
  // diretor escolhe o professor da aula; o professor cria aulas já como dele
  const teachers = session?.role === 'instructor' ? [] : instructorList();
  const metrics = useGymMetrics();
  const aid = metrics.academy?.id;
  const classes = (store?.classes || []).filter((c) => c.academy_id === aid);
  const sessions = upcomingSessions(classes, store?.class_bookings || []);
  const [editing, setEditing] = useState(null);
  const [openKey, setOpenKey] = useState('');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">Aulas coletivas</h1>
          <p className="text-xs sm:text-sm text-[var(--g-mut)] mt-0.5">Os alunos reservam a vaga pelo app. Quem está com a mensalidade vencida não consegue reservar.</p>
        </div>
        <button type="button" onClick={() => setEditing({})} className="self-start px-4 py-2.5 rounded-2xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5">
          <Plus className="w-4 h-4 stroke-[3]" /> Nova aula
        </button>
      </div>

      <section className="rounded-3xl bg-[#161616] border border-white/[0.08] p-5 space-y-3">
        <h2 className="text-sm font-extrabold text-white">Grade da semana</h2>
        {classes.length === 0 ? (
          <p className="text-xs text-[var(--g-mut)]">Nenhuma aula cadastrada.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-7 gap-2">
            {WEEKDAYS.map((d, i) => {
              const list = classes.filter((c) => Number(c.weekday) === i).sort((a, b) => a.start.localeCompare(b.start));
              return (
                <div key={d} className="rounded-2xl bg-[#101010] border border-white/[0.06] p-2.5 space-y-1.5 min-h-[80px]">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--g-mut)]">{d}</div>
                  {list.map((c) => (
                    <div key={c.id} className="group rounded-xl bg-white/[0.04] px-2 py-1.5 text-[11px]">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-white num-tabular">{c.start}</span>
                        <span className="flex gap-0.5 opacity-60 group-hover:opacity-100">
                          <button type="button" onClick={() => setEditing(c)} aria-label={`Editar ${c.name}`} className="p-0.5 hover:text-white text-[var(--g-mut)]"><Pencil className="w-3 h-3" /></button>
                          <button type="button" onClick={() => window.confirm(`Remover ${c.name} de ${d}? As reservas já feitas somem da agenda.`) && deleteClass(c.id)} aria-label={`Remover ${c.name}`} className="p-0.5 hover:text-[#EF4444] text-[var(--g-mut)]"><Trash2 className="w-3 h-3" /></button>
                        </span>
                      </div>
                      <div className="text-white/90 truncate">{c.name}</div>
                      <div className="text-[var(--g-mut)] truncate">{c.capacity} vagas{c.instructor ? ` · ${c.instructor}` : ''}</div>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="rounded-3xl bg-[#161616] border border-white/[0.08] p-5 space-y-3">
        <h2 className="text-sm font-extrabold text-white">Próximos 7 dias</h2>
        {sessions.length === 0 ? (
          <p className="text-xs text-[var(--g-mut)]">Sem aulas nos próximos dias.</p>
        ) : (
          <ul className="divide-y divide-white/[0.06]">
            {sessions.map((s) => {
              const pct = Math.round((s.booked.length / Math.max(1, Number(s.cls.capacity))) * 100);
              const open = openKey === s.key;
              return (
                <li key={s.key} className={`py-2.5 text-xs ${s.started ? 'opacity-60' : ''}`}>
                  <button type="button" onClick={() => setOpenKey(open ? '' : s.key)} aria-expanded={open} className="w-full flex items-center gap-3 text-left">
                    <span className="w-24 shrink-0 font-bold text-white">{dayLabel(s.date)} <span className="num-tabular">{s.cls.start}</span></span>
                    <span className="flex-1 min-w-0 truncate text-white">{s.cls.name}</span>
                    <span className="w-28 shrink-0 hidden sm:block">
                      <span className="block h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <span className="block h-full rounded-full" style={{ width: `${pct}%`, background: pct >= 100 ? '#EF4444' : '#CCFF00' }} />
                      </span>
                    </span>
                    <span className="shrink-0 num-tabular text-[var(--g-mut)] inline-flex items-center gap-1"><Users className="w-3.5 h-3.5" />{s.booked.length}/{s.cls.capacity}</span>
                  </button>
                  {open && (
                    <p className="mt-2 pl-24 text-[var(--g-mut)]">
                      {s.booked.length ? s.booked.map((b) => b.student_name).join(', ') : 'Ninguém reservou ainda.'}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {editing && <ClassModal value={editing} onClose={() => setEditing(null)} onSave={saveClass} teachers={teachers} />}
    </div>
  );
}
