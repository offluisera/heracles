// src/components/student/StudentWorkout.jsx
// Aba "Treino": ficha prescrita pela recepção/personal (somente leitura, com cadeado)
import React, { useState } from 'react';
import { Lock, Dumbbell, Play, RefreshCw, Timer, Info, PlayCircle } from 'lucide-react';
import StudentModal from './StudentModal';
import ExerciseAnimation from '../motion/ExerciseAnimation';
import BlockedCard from './BlockedCard';
import {
  DIVISION_KEYS,
  WEEKDAYS_PT,
  regionOfItems,
} from '../../utils/workoutInsights';

const BTN_PRIMARY =
  'rounded-2xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-transform active:scale-95 shadow-lg shadow-[#CCFF00]/15';

export default function StudentWorkout({
  student,
  academy,
  sheet,
  blocked,
  shownDivision,
  onSelectDivision,
  todayDivision,
  onStart,
  onLockedClick,
  onRequestChange,
  copiedPix,
  onCopyPix,
}) {
  const [preview, setPreview] = useState(null);
  if (blocked) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-extrabold tracking-tight text-white">Meu Treino</h1>
        <BlockedCard
          student={student}
          academy={academy}
          sheet={sheet}
          copiedPix={copiedPix}
          onCopyPix={onCopyPix}
        />
      </div>
    );
  }

  const items = sheet?.divisions?.[shownDivision] || [];
  const region = regionOfItems(items);
  const isToday = shownDivision === todayDivision;
  const todayLabel = WEEKDAYS_PT[new Date().getDay()];

  return (
    <div className="space-y-4">
      {/* Título + cadeado */}
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Meu Treino
          </h1>
          <p className="text-xs sm:text-sm text-[var(--g-mut)] mt-0.5 truncate">
            {sheet?.title || 'Nenhuma ficha cadastrada'}
          </p>
        </div>
        <button
          type="button"
          onClick={onLockedClick}
          aria-label="Edição bloqueada. Toque para saber mais"
          className="p-2.5 rounded-2xl bg-[var(--g-card)] border border-white/10 text-[#CCFF00] hover:border-[#CCFF00]/40 transition-colors shrink-0"
        >
          <Lock className="w-5 h-5" />
        </button>
      </header>

      {/* Aviso de edição bloqueada */}
      <button
        type="button"
        onClick={onLockedClick}
        className="w-full text-left rounded-[20px] border border-[#CCFF00]/40 bg-[#CCFF00]/[0.06] p-3.5 flex items-center gap-3 hover:bg-[#CCFF00]/10 transition-colors"
      >
        <div className="w-10 h-10 rounded-xl bg-[#CCFF00]/15 flex items-center justify-center text-[#CCFF00] shrink-0">
          <Lock className="w-5 h-5" />
        </div>
        <p className="text-xs font-bold text-white leading-snug">
          Peça à recepção para liberar a edição livre do treino.
        </p>
      </button>

      {/* Seletor de divisão A–E */}
      <div className="relative grid grid-cols-5 rounded-2xl bg-[var(--g-card)] p-1 border border-white/[0.06]">
        <div
          aria-hidden="true"
          className="absolute top-1 bottom-1 left-1 w-[calc((100%-0.5rem)/5)] rounded-xl bg-[#CCFF00] transition-transform duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
          style={{
            transform: `translate3d(${DIVISION_KEYS.indexOf(shownDivision) * 100}%, 0, 0)`,
          }}
        />
        {DIVISION_KEYS.map((divKey) => {
          const count = (sheet?.divisions?.[divKey] || []).length;
          const selected = shownDivision === divKey;
          return (
            <button
              key={divKey}
              type="button"
              onClick={() => onSelectDivision(divKey)}
              className={`relative z-10 min-h-[46px] flex flex-col items-center justify-center transition-colors duration-300 ${
                selected ? 'text-[#101010]' : 'text-white hover:text-[#CCFF00]'
              }`}
            >
              <span className="text-[11px] font-extrabold uppercase flex items-center gap-1">
                {divKey}
                {todayDivision === divKey && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${selected ? 'bg-[#101010]' : 'bg-[#CCFF00]'}`}
                    title="Treino de hoje"
                  />
                )}
              </span>
              <span
                className={`num-tabular text-[10px] ${
                  selected ? 'text-[#101010]/80 font-bold' : 'text-[var(--g-mut)]'
                }`}
              >
                {count} ex.
              </span>
            </button>
          );
        })}
      </div>

      {/* Treino do dia */}
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl bg-[#CCFF00]/10 border border-[#CCFF00]/25 flex items-center justify-center text-[#CCFF00] shrink-0">
          <Dumbbell className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <h2 className="text-base font-extrabold tracking-tight text-white">
            {isToday ? 'Treino do Dia' : `Treino ${shownDivision}`}
          </h2>
          <p className="text-xs text-[var(--g-mut)]">
            {isToday ? `${todayLabel} · ` : ''}
            {items.length ? region : 'Sem exercícios'}
          </p>
        </div>
      </div>

      {/* Exercícios (somente leitura) */}
      <div className="space-y-2.5">
        {items.length === 0 ? (
          <div className="gym-card text-center text-xs text-[var(--g-mut)]">
            Nenhum exercício prescrito nesta divisão.
          </div>
        ) : (
          items.map((item, idx) => (
            <button
              key={item.id || idx}
              type="button"
              onClick={() => setPreview(item)}
              aria-label={`Ver como fazer ${item.exercise_name}`}
              className="w-full text-left rounded-[20px] bg-[var(--g-card)] border border-white/[0.04] hover:border-white/10 p-3.5 flex items-center gap-3 transition-colors"
            >
              <div className="w-10 h-10 rounded-xl bg-[#101010] border border-white/[0.08] flex items-center justify-center text-[11px] font-black text-[#CCFF00] num-tabular shrink-0">
                {String(idx + 1).padStart(2, '0')}
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#CCFF00] block truncate">
                  {item.muscle_group}
                </span>
                <h3 className="text-sm font-extrabold text-white leading-snug truncate">
                  {item.exercise_name}
                </h3>
                <p className="num-tabular text-xs text-[var(--g-mut)] mt-0.5">
                  {item.sets} x {item.reps}
                  {item.weight_kg ? ` · ${item.weight_kg} kg` : ''}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0 text-[var(--g-mut)]">
                <PlayCircle className="w-5 h-5 text-white" />
                <span className="num-tabular text-[10px] font-bold inline-flex items-center gap-0.5">
                  <Timer className="w-3 h-3" />
                  {item.rest_seconds}s
                </span>
              </div>
            </button>
          ))
        )}
      </div>

      {sheet?.notes && (
        <div className="rounded-2xl bg-white/[0.03] border border-white/[0.06] p-3 flex items-start gap-2 text-[11px] text-[var(--g-mut)]">
          <Info className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#CCFF00]" />
          <span>{sheet.notes}</span>
        </div>
      )}

      {/* Ações */}
      <div className="sticky bottom-24 md:bottom-3 z-10 space-y-2 pt-1">
        <button
          type="button"
          onClick={() => onStart(shownDivision)}
          disabled={items.length === 0}
          className={`${BTN_PRIMARY} w-full py-4 text-sm disabled:opacity-40 disabled:cursor-not-allowed`}
        >
          <Play className="w-5 h-5 fill-[#101010]" />
          <span>Iniciar Treino {shownDivision}</span>
        </button>
        <button
          type="button"
          onClick={() => onRequestChange(student.id)}
          disabled={student.workout_request}
          className={`btn-tactile w-full py-2.5 rounded-2xl text-[11px] font-extrabold uppercase tracking-wider border flex items-center justify-center gap-1.5 backdrop-blur-md ${
            student.workout_request
              ? 'bg-[#CCFF00]/15 text-[#CCFF00] border-[#CCFF00]/40'
              : 'bg-[#101010]/90 text-[var(--g-mut)] border-white/10 hover:text-white'
          }`}
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>{student.workout_request ? 'Troca solicitada ⚡' : 'Pedir nova ficha'}</span>
        </button>
      </div>

      <StudentModal open={Boolean(preview)} onClose={() => setPreview(null)} title={preview?.exercise_name || ''}>
        {preview && (
          <div className="space-y-3">
            <ExerciseAnimation name={preview.exercise_name} muscleGroup={preview.muscle_group} />
            <p className="num-tabular text-xs text-[var(--g-mut)] text-center">
              {preview.sets} séries x {preview.reps}
              {preview.weight_kg ? ` · ${preview.weight_kg} kg` : ''} · descanso {preview.rest_seconds}s
            </p>
          </div>
        )}
      </StudentModal>
    </div>
  );
}
