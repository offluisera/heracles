// src/pages/gym/WorkoutsPage.jsx
import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Dumbbell,
  Plus,
  Copy,
  Check,
  X,
  User,
  Search,
  Sparkles,
  Flame,
  Clock,
  Layers,
} from 'lucide-react';
import { useHeracles } from '../../context/HeraclesContext';
import { normalizeExerciseName } from '../../lib/exerciseCatalog';
import ExerciseCombobox from '../../components/gym/ExerciseCombobox';
import { useGymMetrics } from '../../hooks/useGymMetrics';
import { useGymMotion } from '../../hooks/useGymMotion';
import { CYCLE_OPTIONS, cycleStatus, feelingSummary } from '../../utils/workoutCycle';
import { formatDateBR } from '../../utils/formatters';

export default function WorkoutsPage() {
  const {
    store,
    session,
    getStudentWorkoutSheet,
    saveStudentWorkoutSheet,
    rotateStudentSheet,
    showToast,
  } = useHeracles();
  const metrics = useGymMetrics();
  const [searchParams] = useSearchParams();

  const preselectedStudentId = searchParams.get('studentId');
  const [selectedStudentId, setSelectedStudentId] = useState(
    preselectedStudentId || metrics.students[0]?.id || ''
  );

  const [activeDiv, setActiveDiv] = useState('A');
  const [sheetTitle, setSheetTitle] = useState('Ficha Hipertrofia & Densidade');
  const [sheetGoal, setSheetGoal] = useState('Ganho de Massa Muscular');
  const [sheetDivisions, setSheetDivisions] = useState({
    A: [],
    B: [],
    C: [],
    D: [],
    E: [],
  });

  const [searchStudent, setSearchStudent] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [cycleWeeks, setCycleWeeks] = useState(0);
  const [autoRotate, setAutoRotate] = useState(true);
  const [rotating, setRotating] = useState(false);

  const pageRef = useRef(null);
  useGymMotion(pageRef, [selectedStudentId, activeDiv]);

  const currentStudent = metrics.students.find((s) => s.id === selectedStudentId);

  // Carrega a ficha atual do aluno selecionado
  useEffect(() => {
    if (!selectedStudentId) return;
    const existingSheet = getStudentWorkoutSheet(selectedStudentId);
    if (existingSheet) {
      setSheetTitle(existingSheet.title || 'Ficha Personalizada');
      setSheetGoal(existingSheet.goal || 'Condicionamento & Força');
      setCycleWeeks(existingSheet.is_template ? 0 : Number(existingSheet.cycle_weeks || 0));
      setAutoRotate(existingSheet.auto_rotate !== false);
      setSheetDivisions({
        A: existingSheet.divisions?.A || [],
        B: existingSheet.divisions?.B || [],
        C: existingSheet.divisions?.C || [],
        D: existingSheet.divisions?.D || [],
        E: existingSheet.divisions?.E || [],
      });
    } else {
      setSheetTitle('Ficha A/B/C/D');
      setSheetGoal('Hipertrofia');
      setSheetDivisions({ A: [], B: [], C: [], D: [], E: [] });
      setCycleWeeks(0);
      setAutoRotate(true);
    }
  }, [selectedStudentId, getStudentWorkoutSheet]);

  const applyTemplate = (templateId) => {
    const tpl = (store?.workout_sheets || []).find((w) => w.id === templateId);
    if (!tpl) return;
    setSheetTitle(tpl.title);
    setSheetGoal(tpl.goal || 'Hipertrofia');
    setSheetDivisions({
      A: JSON.parse(JSON.stringify(tpl.divisions?.A || [])),
      B: JSON.parse(JSON.stringify(tpl.divisions?.B || [])),
      C: JSON.parse(JSON.stringify(tpl.divisions?.C || [])),
      D: JSON.parse(JSON.stringify(tpl.divisions?.D || [])),
      E: JSON.parse(JSON.stringify(tpl.divisions?.E || [])),
    });
  };

  const addExercise = () => {
    const newEx = {
      id: `ex_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      exercise_name: 'Supino Reto com Barra',
      sets: 4,
      reps: '8 a 12',
      weight_kg: '20',
      rest_seconds: 60,
    };
    setSheetDivisions((prev) => ({
      ...prev,
      [activeDiv]: [...(prev[activeDiv] || []), newEx],
    }));
  };

  const updateExercise = (idx, field, value) => {
    setSheetDivisions((prev) => {
      const list = [...(prev[activeDiv] || [])];
      list[idx] = { ...list[idx], [field]: value };
      return { ...prev, [activeDiv]: list };
    });
  };

  const removeExercise = (idx) => {
    setSheetDivisions((prev) => {
      const list = [...(prev[activeDiv] || [])];
      list.splice(idx, 1);
      return { ...prev, [activeDiv]: list };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!selectedStudentId) return;

    setIsSaving(true);
    try {
      await saveStudentWorkoutSheet({
        student_id: selectedStudentId,
        academy_id: currentStudent?.academy_id || session?.academyId,
        title: sheetTitle,
        goal: sheetGoal,
        divisions: sheetDivisions,
        cycle_weeks: cycleWeeks,
        auto_rotate: autoRotate,
        // ligou o ciclo agora: começa a contar hoje
        ...(cycleWeeks && !ownSheet?.cycle_weeks ? { cycle_start: new Date().toISOString().slice(0, 10) } : {}),
      });
    } catch (err) {
      showToast(err?.message || 'Não foi possível salvar a ficha.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const requestStudents = metrics.students.filter((s) => s.workout_request);
  // ficha própria do aluno (o ciclo só vale para ela, não para o modelo da academia)
  const ownSheet = (store?.workout_sheets || []).find((w) => w.student_id === selectedStudentId && !w.is_template) || null;
  const cycle = cycleStatus(ownSheet);
  const feel = feelingSummary(store?.workout_logs || [], selectedStudentId);
  const cycleOf = (sid) => cycleStatus((store?.workout_sheets || []).find((w) => w.student_id === sid && !w.is_template));
  const rotateDue = metrics.students.filter((s) => cycleOf(s.id).due);
  const rotateNow = async () => {
    setRotating(true);
    try {
      const next = await rotateStudentSheet(selectedStudentId);
      setSheetDivisions({ A: next.divisions?.A || [], B: next.divisions?.B || [], C: next.divisions?.C || [], D: next.divisions?.D || [], E: next.divisions?.E || [] });
    } catch (err) {
      showToast(err?.message || 'Não foi possível trocar.', 'error');
    } finally {
      setRotating(false);
    }
  };

  const filteredStudents = metrics.students.filter((s) =>
    !searchStudent.trim() ||
    s.name.toLowerCase().includes(searchStudent.toLowerCase()) ||
    (s.cpf && s.cpf.includes(searchStudent))
  );

  const templates = (store?.workout_sheets || []).filter((w) => w.is_template);
  // catálogo global: sugere o nome e preenche o grupo muscular (usado na região do treino no app)
  const catalog = store?.exercises_catalog || [];
  const catalogByName = new Map(catalog.map((c) => [normalizeExerciseName(c.name), c]));
  const setExerciseName = (idx, name) => {
    updateExercise(idx, 'exercise_name', name);
    const hit = catalogByName.get(normalizeExerciseName(name));
    if (hit) updateExercise(idx, 'muscle_group', hit.muscle_group);
  };

  return (
    <div ref={pageRef} className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Prescrição Biomecânica
          </h1>
          <p className="text-xs sm:text-sm text-[var(--g-mut)] mt-0.5">
            Editor de treinos A–E, clonagem de protocolos e controle de cargas
          </p>
        </div>

        {rotateDue.length > 0 && (
          <div className="px-3.5 py-1.5 rounded-2xl bg-[#F59E0B]/15 border border-[#F59E0B]/30 text-[#F59E0B] text-xs font-bold self-start sm:self-auto">
            {rotateDue.length} {rotateDue.length === 1 ? 'ficha passou' : 'fichas passaram'} do ciclo
          </div>
        )}
        {requestStudents.length > 0 && (
          <div className="px-3.5 py-1.5 rounded-2xl bg-[#EF4444]/15 border border-[#EF4444]/30 text-[#EF4444] text-xs font-bold flex items-center gap-2 self-start sm:self-auto">
            <span className="w-2 h-2 rounded-full bg-[#EF4444] animate-pulse" />
            <span>{requestStudents.length} alunos pediram nova ficha</span>
          </div>
        )}
      </div>

      {/* Grid Principal: [Coluna de Seleção de Aluno (260px) | Editor de Ficha (1fr)] */}
      <div className="grid grid-cols-1 lg:grid-cols-[270px_1fr] gap-5">
        {/* Seletor Lateral de Alunos */}
        <div data-in className="gym-card space-y-3.5">
          <div className="text-xs font-extrabold text-white uppercase tracking-wider">
            Alunos ({metrics.students.length})
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--g-mut)]" />
            <input
              type="text"
              value={searchStudent}
              onChange={(e) => setSearchStudent(e.target.value)}
              placeholder="Buscar aluno..."
              className="w-full bg-[#161616] border border-white/10 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
            />
          </div>

          <div className="space-y-1.5 max-h-[540px] overflow-y-auto no-scrollbar">
            {filteredStudents.map((stu) => {
              const isSelected = stu.id === selectedStudentId;
              return (
                <button
                  key={stu.id}
                  type="button"
                  onClick={() => setSelectedStudentId(stu.id)}
                  className={`w-full text-left p-2.5 rounded-xl border transition-all text-xs flex items-center justify-between ${
                    isSelected
                      ? 'bg-[#CCFF00] text-[#101010] border-[#CCFF00] font-bold'
                      : 'bg-[#101010] text-white border-white/[0.04] hover:bg-white/5'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate">{stu.name}</div>
                    <div
                      className={`text-[10px] mt-0.5 ${
                        isSelected ? 'text-[#101010]/70' : 'text-[var(--g-mut)]'
                      }`}
                    >
                      {stu.plan_name}
                    </div>
                  </div>

                  {!stu.workout_request && cycleOf(stu.id).due && (
                    <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full ${isSelected ? 'bg-[#101010] text-[#F59E0B]' : 'bg-[#F59E0B] text-[#101010]'}`}>
                      Trocar
                    </span>
                  )}
                  {stu.workout_request && (
                    <span
                      className={`text-[9px] font-black px-1.5 py-0.5 rounded-full ${
                        isSelected
                          ? 'bg-[#101010] text-[#CCFF00]'
                          : 'bg-[#EF4444] text-white'
                      }`}
                    >
                      Novo
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Editor de Ficha A–E */}
        <div data-in className="gym-card space-y-5">
          {currentStudent ? (
            <form onSubmit={handleSave} className="space-y-5">
              {/* Informações do Aluno Selecionado */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#CCFF00]">
                    Prescrição Head Coach
                  </span>
                  <h2 className="text-xl font-extrabold text-white mt-0.5">
                    {currentStudent.name}
                  </h2>
                  <p className="text-xs text-[var(--g-mut)] mt-0.5">
                    Anamnese: {currentStudent.medical_notes || 'Sem restrições relatadas.'}
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2.5 rounded-xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5 shadow-lg shadow-[#CCFF00]/15 shrink-0 self-start sm:self-auto disabled:opacity-50"
                >
                  <Check className="w-4 h-4 stroke-[3]" />
                  <span>{isSaving ? 'Salvando...' : 'Salvar Ficha'}</span>
                </button>
              </div>

              {/* Como o aluno sente o treino */}
              {feel.total > 0 && (
                <div className={`p-3 rounded-2xl border text-xs ${feel.tip ? 'bg-[#CCFF00]/[0.06] border-[#CCFF00]/25' : 'bg-[#101010] border-white/[0.06]'}`}>
                  <span className="font-extrabold text-white">Últimos treinos: </span>
                  <span className="text-[var(--g-mut)]">{feel.easy} fácil · {feel.total - feel.easy - feel.hard} na medida · {feel.hard} difícil</span>
                  {feel.tip && <div className="mt-1 font-bold text-[#CCFF00]">{feel.tip}</div>}
                </div>
              )}

              {/* Ciclo da ficha: troca a cada 6–8 semanas */}
              <div className="p-3.5 bg-[#101010] rounded-2xl border border-white/[0.06] space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-extrabold uppercase text-[#CCFF00] flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5" /> Ciclo da ficha
                    </span>
                    <p className="text-[11px] text-[var(--g-mut)] mt-0.5">
                      {cycle.enabled
                        ? cycle.due
                          ? `Fase ${cycle.phase} terminou em ${formatDateBR(cycle.endsAt)}.${cycle.auto ? ' Troca sozinha quando o aluno abrir o app.' : ''}`
                          : `Fase ${cycle.phase} · troca em ${formatDateBR(cycle.endsAt)} (${cycle.daysLeft} dias)`
                        : 'Sem troca programada. Escolha de quantas em quantas semanas a ficha muda.'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {CYCLE_OPTIONS.map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => setCycleWeeks(w)}
                        aria-pressed={cycleWeeks === w}
                        className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border ${cycleWeeks === w ? 'bg-[#CCFF00] text-[#101010] border-[#CCFF00]' : 'bg-[#1F1F1F] text-white border-white/10 hover:bg-white/10'}`}
                      >
                        {w ? `${w} sem` : 'Não trocar'}
                      </button>
                    ))}
                  </div>
                </div>
                {cycleWeeks > 0 && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-[11px] text-white/90 cursor-pointer">
                      <input type="checkbox" checked={autoRotate} onChange={(e) => setAutoRotate(e.target.checked)} className="accent-[#CCFF00]" />
                      Trocar sozinha no fim do ciclo (gera variação com exercícios do mesmo grupo)
                    </label>
                    {ownSheet && (
                      <button type="button" disabled={rotating} onClick={rotateNow} className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-[11px] font-bold disabled:opacity-50 shrink-0">
                        {rotating ? 'Trocando…' : 'Trocar agora'}
                      </button>
                    )}
                  </div>
                )}
                {ownSheet?.history?.length > 0 && (
                  <p className="text-[10px] text-[var(--g-mut)]">Fases anteriores guardadas: {ownSheet.history.map((h) => `fase ${h.phase} (até ${formatDateBR(h.ended_at)})`).join(' · ')}</p>
                )}
              </div>

              {/* Clonagem Rápida de Templates Validados */}
              {templates.length > 0 && (
                <div className="p-3.5 bg-[#101010] rounded-2xl border border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-extrabold uppercase text-[#CCFF00] flex items-center gap-1.5">
                      <Copy className="w-3.5 h-3.5" />
                      Clonar Protocolo da Academia (1 Clique)
                    </span>
                    <p className="text-[11px] text-[var(--g-mut)] mt-0.5">
                      Carrega instantaneamente todas as divisões e séries do template.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {templates.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => applyTemplate(tpl.id)}
                        className="px-3 py-1.5 rounded-xl bg-[#1F1F1F] hover:bg-white/10 text-white border border-white/10 text-xs font-bold uppercase transition-colors"
                      >
                        {tpl.title}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Título & Objetivo */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--g-mut)] mb-1">
                    Título da Ficha
                  </label>
                  <input
                    type="text"
                    required
                    value={sheetTitle}
                    onChange={(e) => setSheetTitle(e.target.value)}
                    className="w-full bg-[#101010] border border-white/10 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-[#CCFF00]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--g-mut)] mb-1">
                    Objetivo Fisiológico
                  </label>
                  <input
                    type="text"
                    value={sheetGoal}
                    onChange={(e) => setSheetGoal(e.target.value)}
                    className="w-full bg-[#101010] border border-white/10 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-[#CCFF00]"
                  />
                </div>
              </div>

              {/* Seletor de Divisões A, B, C, D, E */}
              <div className="flex items-center justify-between flex-wrap gap-3 pt-2 border-t border-white/[0.06]">
                <div className="flex items-center gap-1.5">
                  {['A', 'B', 'C', 'D', 'E'].map((divKey) => {
                    const count = (sheetDivisions[divKey] || []).length;
                    const isActive = activeDiv === divKey;
                    return (
                      <button
                        key={divKey}
                        type="button"
                        onClick={() => setActiveDiv(divKey)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold uppercase transition-all flex items-center gap-1.5 ${
                          isActive
                            ? 'bg-[#CCFF00] text-[#101010]'
                            : 'bg-[#101010] text-[var(--g-mut)] hover:text-white'
                        }`}
                      >
                        <span>Treino {divKey}</span>
                        <span
                          className={`text-[10px] font-black px-1.5 py-0.2 rounded-full ${
                            isActive
                              ? 'bg-[#101010]/20 text-[#101010]'
                              : 'bg-white/10 text-white/70'
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={addExercise}
                  className="px-3.5 py-2 rounded-xl bg-[#1F1F1F] hover:bg-white/10 text-white border border-white/10 text-xs font-bold uppercase inline-flex items-center gap-1.5 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5 text-[#CCFF00]" />
                  <span>+ Exercício no Treino {activeDiv}</span>
                </button>
              </div>

              {/* Lista de Exercícios na Divisão Selecionada */}
              <div className="space-y-2">
                {(sheetDivisions[activeDiv] || []).length === 0 ? (
                  <div className="p-8 text-center text-xs text-[var(--g-mut)] bg-[#101010] rounded-2xl border border-white/[0.04]">
                    Nenhum exercício prescrito no Treino {activeDiv}. Clique no botão acima para adicionar.
                  </div>
                ) : (
                  (sheetDivisions[activeDiv] || []).map((ex, idx) => (
                    <div
                      key={ex.id || idx}
                      className="p-3 bg-[#101010] rounded-2xl border border-white/[0.06] grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end text-xs"
                    >
                      <div className="sm:col-span-4">
                        <label className="block text-[10px] font-bold uppercase text-[var(--g-mut)] mb-1 truncate">
                          Exercício{ex.muscle_group ? <span className="normal-case font-semibold text-[#CCFF00]/80"> · {ex.muscle_group}</span> : null}
                        </label>
                        <ExerciseCombobox
                          value={ex.exercise_name}
                          catalog={catalog}
                          onChange={(name) => setExerciseName(idx, name)}
                          className="w-full bg-[#161616] border border-white/10 rounded-xl px-3 py-1.5 text-white focus:outline-none focus:border-[#CCFF00]"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-bold uppercase text-[var(--g-mut)] mb-1">
                          Séries
                        </label>
                        <input
                          type="number"
                          value={ex.sets}
                          onChange={(e) =>
                            updateExercise(idx, 'sets', Number(e.target.value))
                          }
                          className="w-full bg-[#161616] border border-white/10 rounded-xl px-2.5 py-1.5 text-white font-mono text-center focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-bold uppercase text-[var(--g-mut)] mb-1">
                          Reps
                        </label>
                        <input
                          type="text"
                          value={ex.reps}
                          onChange={(e) =>
                            updateExercise(idx, 'reps', e.target.value)
                          }
                          className="w-full bg-[#161616] border border-white/10 rounded-xl px-2.5 py-1.5 text-white font-mono text-center focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-bold uppercase text-[var(--g-mut)] mb-1">
                          Carga (kg)
                        </label>
                        <input
                          type="text"
                          value={ex.weight_kg}
                          onChange={(e) =>
                            updateExercise(idx, 'weight_kg', e.target.value)
                          }
                          className="w-full bg-[#161616] border border-white/10 rounded-xl px-2.5 py-1.5 text-[#CCFF00] font-bold font-mono text-center focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-2 flex items-center gap-1.5">
                        <div className="flex-1">
                          <label className="block text-[10px] font-bold uppercase text-[var(--g-mut)] mb-1">
                            Pausa (s)
                          </label>
                          <input
                            type="number"
                            value={ex.rest_seconds}
                            onChange={(e) =>
                              updateExercise(
                                idx,
                                'rest_seconds',
                                Number(e.target.value)
                              )
                            }
                            className="w-full bg-[#161616] border border-white/10 rounded-xl px-2 py-1.5 text-white font-mono text-center focus:outline-none"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => removeExercise(idx)}
                          className="p-2 rounded-xl bg-white/5 hover:bg-[#EF4444]/20 text-[var(--g-mut)] hover:text-[#EF4444] transition-colors self-end mb-0.5"
                          title="Remover exercício"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </form>
          ) : (
            <div className="p-12 text-center text-xs text-[var(--g-mut)]">
              Selecione um aluno na coluna lateral para editar sua prescrição biomecânica.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
