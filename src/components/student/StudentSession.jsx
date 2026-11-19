// src/components/student/StudentSession.jsx
// Treino em andamento: checklist, cronômetro de sessão, descanso e carga (kg)
import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowLeft, Check, CheckCircle2, RotateCcw, Timer, Clock, PlayCircle, ChevronUp } from 'lucide-react';
import ExerciseAnimation from '../motion/ExerciseAnimation';
import { formatClock, regionOfItems } from '../../utils/workoutInsights';

const BTN_PRIMARY =
  'rounded-2xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-transform active:scale-95 shadow-lg shadow-[#CCFF00]/15';

export default function StudentSession({
  student,
  sheet,
  division,
  onFinish,
  onCancel,
  onWeightChange,
}) {
  const items = sheet?.divisions?.[division] || [];
  const region = regionOfItems(items);

  const startRef = useRef(Date.now());
  const listRef = useRef(null);
  const [elapsed, setElapsed] = useState(0);
  const [done, setDone] = useState({});
  const [restLeft, setRestLeft] = useState(0);
  const [restTotal, setRestTotal] = useState(60);
  const [asking, setAsking] = useState(false); // pergunta "como foi?" antes de fechar o treino
  // treino guiado: o exercício da vez fica aberto com a animação
  const [openId, setOpenId] = useState(() => items[0]?.id ?? null);

  // Relógio da sessão
  useEffect(() => {
    const id = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startRef.current) / 1000));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  // Cronômetro de descanso
  useEffect(() => {
    if (restLeft <= 0) return undefined;
    const id = setInterval(() => {
      setRestLeft((prev) => {
        if (prev <= 1) {
          if (typeof navigator !== 'undefined' && navigator.vibrate) {
            navigator.vibrate([80, 50, 80]);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [restLeft]);

  // Stagger de entrada
  useEffect(() => {
    if (!listRef.current) return undefined;
    const reduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.kinetic-exercise-card',
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.35, stagger: 0.045, ease: 'power3.out' }
      );
    }, listRef);
    return () => ctx.revert();
  }, [division]);

  const doneCount = items.filter((it) => done[it.id]).length;
  const progress = items.length ? Math.round((doneCount / items.length) * 100) : 0;

  const startRest = (sec) => {
    setRestTotal(sec);
    setRestLeft(sec);
  };

  const toggle = (item) => {
    const next = !done[item.id];
    setDone((prev) => ({ ...prev, [item.id]: next }));
    if (next && openId === item.id) {
      const nextItem = items.find((it) => it.id !== item.id && !done[it.id]);
      setOpenId(nextItem ? nextItem.id : null);
    }
    if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(35);
    if (next) startRest(Number(item.rest_seconds || 60));
  };

  return (
    <div className="space-y-4">
      {/* Cabeçalho da sessão */}
      <header className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-[var(--g-card)] border border-white/10 text-xs font-bold text-[var(--g-mut)] hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Sair</span>
        </button>
        <div className="flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-[#CCFF00]/10 border border-[#CCFF00]/30 text-[#CCFF00]">
          <Clock className="w-4 h-4" />
          <span className="num-tabular text-sm font-extrabold">{formatClock(elapsed)}</span>
        </div>
      </header>

      <div className="gym-card space-y-2">
        <span className="text-[10px] font-bold uppercase tracking-widest text-[#CCFF00]">
          Treino em andamento
        </span>
        <h1 className="text-2xl font-extrabold tracking-tight text-white">
          Treino {division} · {region}
        </h1>
        <div className="pt-1">
          <div className="flex justify-between text-[10px] font-bold uppercase mb-1.5">
            <span className="text-[var(--g-mut)]">Progresso da sessão</span>
            <span className="num-tabular text-[#CCFF00]">
              {doneCount}/{items.length} ({progress}%)
            </span>
          </div>
          <div className="h-1.5 w-full bg-[#101010] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#CCFF00] rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Exercícios */}
      <div ref={listRef} className="space-y-2.5">
        {items.map((item, idx) => {
          const isDone = Boolean(done[item.id]);
          return (
            <div
              key={item.id || idx}
              className={`kinetic-exercise-card p-3.5 rounded-[20px] border transition-colors duration-150 ${
                isDone
                  ? 'bg-[var(--g-card)]/60 border-[#CCFF00]/50'
                  : 'bg-[var(--g-card)] border-white/[0.04]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <button
                  type="button"
                  onClick={() => toggle(item)}
                  className="btn-tactile flex items-start gap-3 text-left flex-1 min-h-[44px]"
                >
                  <div
                    className={`w-7 h-7 mt-0.5 shrink-0 rounded-xl border flex items-center justify-center transition-colors ${
                      isDone
                        ? 'bg-[#CCFF00] border-[#CCFF00] text-[#101010]'
                        : 'bg-[#101010] border-white/20 text-transparent'
                    }`}
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#CCFF00] block">
                      {item.muscle_group}
                    </span>
                    <h3
                      className={`text-sm font-extrabold leading-snug ${
                        isDone ? 'line-through text-[var(--g-mut)]' : 'text-white'
                      }`}
                    >
                      {item.exercise_name}
                    </h3>
                    {item.notes && (
                      <p className="text-[11px] text-[var(--g-mut)] mt-0.5">{item.notes}</p>
                    )}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setOpenId(openId === item.id ? null : item.id)}
                  aria-expanded={openId === item.id}
                  aria-label={openId === item.id ? `Fechar execução de ${item.exercise_name}` : `Ver execução de ${item.exercise_name}`}
                  className="btn-tactile p-1.5 rounded-xl bg-[#101010] border border-white/10 text-white hover:text-[#CCFF00] shrink-0"
                >
                  {openId === item.id ? <ChevronUp className="w-4 h-4" /> : <PlayCircle className="w-4 h-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => startRest(Number(item.rest_seconds || 60))}
                  className="btn-tactile px-2.5 py-1.5 rounded-xl bg-[#101010] border border-white/10 text-[11px] num-tabular font-bold text-[var(--g-mut)] hover:text-[#CCFF00] flex items-center gap-1 shrink-0"
                  title="Iniciar cronômetro de descanso"
                >
                  <Timer className="w-3.5 h-3.5 text-[#CCFF00]" />
                  <span>{item.rest_seconds}s</span>
                </button>
              </div>

              {openId === item.id && (
                <ExerciseAnimation name={item.exercise_name} muscleGroup={item.muscle_group} className="mt-3 max-w-[320px] mx-auto" />
              )}

              <div className="mt-3 pt-2.5 border-t border-white/[0.06] grid grid-cols-3 gap-2 items-center">
                <div className="rounded-xl bg-[#101010] px-2.5 py-1.5 border border-white/[0.05]">
                  <span className="block text-[9px] uppercase text-[var(--g-mut)] font-bold">
                    Séries
                  </span>
                  <span className="num-tabular text-xs font-extrabold text-white">{item.sets}</span>
                </div>
                <div className="rounded-xl bg-[#101010] px-2.5 py-1.5 border border-white/[0.05]">
                  <span className="block text-[9px] uppercase text-[var(--g-mut)] font-bold">
                    Reps
                  </span>
                  <span className="num-tabular text-xs font-extrabold text-white">{item.reps}</span>
                </div>
                <label className="rounded-xl bg-[#101010] px-2.5 py-1 border border-[#CCFF00]/40 flex flex-col">
                  <span className="text-[9px] uppercase text-[#CCFF00] font-bold">Carga</span>
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={item.weight_kg || ''}
                      onChange={(e) => onWeightChange(division, item.id, e.target.value)}
                      className="num-tabular w-full min-w-0 bg-transparent text-xs font-extrabold text-white focus:outline-none"
                      aria-label={`Carga em kg para ${item.exercise_name}`}
                    />
                    <span className="text-[10px] font-bold text-[var(--g-mut)]">kg</span>
                  </div>
                </label>
              </div>
            </div>
          );
        })}
      </div>

      {/* Descanso + finalizar (colados no rodapé) */}
      <div className="sticky bottom-24 md:bottom-3 z-10 space-y-2">
        <div className="rounded-[20px] bg-[var(--g-card)]/95 backdrop-blur-md border border-white/10 shadow-[var(--g-shadow)] p-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 shrink-0 rounded-xl bg-[#101010] border border-[#CCFF00]/40 flex items-center justify-center text-[#CCFF00]">
              <Timer className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[var(--g-mut)]">
                Descanso
              </span>
              <span className="num-tabular text-xl font-extrabold tracking-tight text-white">
                {restLeft > 0 ? formatClock(restLeft) : 'PRONTO'}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {[60, 90, 120].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => startRest(sec)}
                className={`btn-tactile num-tabular px-2.5 py-2 rounded-xl text-xs font-extrabold border ${
                  restLeft > 0 && restTotal === sec
                    ? 'bg-[#CCFF00] text-[#101010] border-[#CCFF00]'
                    : 'bg-[#101010] text-white border-white/10'
                }`}
              >
                {sec}s
              </button>
            ))}
            {restLeft > 0 && (
              <button
                type="button"
                onClick={() => setRestLeft(0)}
                className="btn-tactile p-2 rounded-xl bg-[#101010] text-[var(--g-mut)] hover:text-white border border-white/10"
                title="Zerar cronômetro"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {asking ? (
          <div className="rounded-2xl bg-[#161616] border border-[#CCFF00]/30 p-4 space-y-3" role="group" aria-label="Como foi o treino">
            <p className="text-sm font-extrabold text-white text-center">Como foi o treino {division}?</p>
            <p className="text-[11px] text-[var(--g-mut)] text-center -mt-2">Seu professor usa isso para ajustar a carga.</p>
            <div className="grid grid-cols-3 gap-2">
              {[
                ['facil', 'Fácil', 'border-[#22C55E]/40 text-[#22C55E] hover:bg-[#22C55E]/10'],
                ['ok', 'Na medida', 'border-white/20 text-white hover:bg-white/10'],
                ['dificil', 'Difícil', 'border-[#EF4444]/40 text-[#EF4444] hover:bg-[#EF4444]/10'],
              ].map(([key, label, cls]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => onFinish({ durationSeconds: elapsed, exercisesDone: doneCount, feeling: key })}
                  className={`btn-tactile py-3 rounded-xl border bg-[#101010] text-xs font-extrabold ${cls}`}
                >
                  {label}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => onFinish({ durationSeconds: elapsed, exercisesDone: doneCount })} className="w-full text-[11px] font-bold text-[var(--g-mut)] hover:text-white">
              Pular e finalizar
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAsking(true)}
            className={`${BTN_PRIMARY} w-full py-4 text-sm`}
          >
            <CheckCircle2 className="w-5 h-5" />
            <span>Finalizar Treino {division}</span>
          </button>
        )}
      </div>
    </div>
  );
}
