// src/pages/StudentDemoPage.jsx
// App do Aluno REAL (mesmos componentes de StudentAppPage) com dados de demonstração.
// Rota pública /demo/aluno, feita para rodar dentro de um <iframe> de 390px na landing
// (PhoneScroll): o iframe tem largura de celular, então o layout mobile responsivo é o de verdade.
//
// Controle externo: window.postMessage({ type: 'heracles-phone', step }) — 0 Início · 1 Treino
// (cargas) · 2 Cronômetro de descanso · 3 Mensalidade vencida (PIX + semáforo) · 4 PIX confirmado,
// ficha liberada (usado no hero, junto com o 3).
// ?aluno=stu_2 escolhe o aluno do seed (padrão stu_1).
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { buildInitialSeedData } from '../lib/seedData';
import { evaluateStudentSemaphore } from '../utils/semaphore';
import { addDaysISO, getTodayISO } from '../utils/formatters';
import { pickTodayDivision, regionOfItems } from '../utils/workoutInsights';
import StudentSidebar from '../components/student/StudentSidebar';
import StudentHome from '../components/student/StudentHome';
import StudentWorkout from '../components/student/StudentWorkout';
import StudentSession from '../components/student/StudentSession';

const noop = () => {};
const MAX_STEP = 4;
const clampStep = (v) => Math.min(MAX_STEP, Math.max(0, Number(v) || 0));

function readStep() {
  return clampStep(new URLSearchParams(window.location.search).get('step'));
}

function readStudentId(seed) {
  const id = new URLSearchParams(window.location.search).get('aluno');
  return seed.students.some((s) => s.id === id) ? id : 'stu_1';
}

// Barra de status do iOS (a área do notch fica livre, como num app instalado)
function StatusBar() {
  return (
    <div className="h-[46px] px-7 flex items-end justify-between pb-1.5 text-white select-none" aria-hidden="true">
      <span className="text-[14px] font-bold tracking-tight num-tabular">9:41</span>
      <span className="flex items-center gap-1.5">
        <span className="flex items-end gap-[2px] h-3">
          {[5, 7, 9, 11].map((h) => (
            <i key={h} className="w-[3px] rounded-[1px] bg-white" style={{ height: h }} />
          ))}
        </span>
        <span className="text-[11px] font-bold">5G</span>
        <span className="w-[24px] h-[12px] rounded-[4px] border border-white/60 p-[1.5px] flex">
          <i className="w-[78%] h-full rounded-[2px] bg-[#CCFF00]" />
        </span>
      </span>
    </div>
  );
}

export default function StudentDemoPage() {
  const seed = useMemo(() => buildInitialSeedData(), []);
  const STUDENT_ID = useMemo(() => readStudentId(seed), [seed]);
  const [step, setStep] = useState(readStep);
  const [sheet, setSheet] = useState(
    () =>
      seed.workout_sheets.find((w) => w.student_id === STUDENT_ID && !w.is_template) ||
      seed.workout_sheets.find((w) => w.is_template)
  );
  const stageRef = useRef(null);
  const embed = window.self !== window.top;

  // No iframe da landing não há toque do usuário: vibrate só gera aviso no console
  useEffect(() => {
    if (!embed || !navigator.vibrate) return;
    try {
      Object.defineProperty(navigator, 'vibrate', { value: () => false, configurable: true });
    } catch {
      /* navegador não deixa sobrescrever: sem problema */
    }
  }, [embed]);

  // Recebe o passo da landing
  useEffect(() => {
    const onMsg = (e) => {
      if (e.origin !== window.location.origin) return;
      if (e.data?.type === 'heracles-phone') setStep(clampStep(e.data.step));
    };
    window.addEventListener('message', onMsg);
    if (embed) window.parent.postMessage({ type: 'heracles-phone-ready' }, window.location.origin);
    return () => window.removeEventListener('message', onMsg);
  }, [embed]);

  const academy = seed.academies.find((a) => a.id === 'acad_olympus');
  const baseStudent = seed.students.find((s) => s.id === STUDENT_ID);
  // Passo 3: mensalidade vencida (trava + PIX). Passo 4: acabou de pagar (renovada, em dia).
  const student =
    step === 3
      ? { ...baseStudent, due_date: addDaysISO(getTodayISO(), -3) }
      : step === 4
      ? { ...baseStudent, due_date: addDaysISO(getTodayISO(), 30) }
      : baseStudent;
  const sem = evaluateStudentSemaphore(student, 0);
  const logs = [...seed.workout_logs]
    .filter((l) => l.student_id === STUDENT_ID)
    .sort((a, b) => String(b.completed_at).localeCompare(String(a.completed_at)));
  const assessments = seed.assessments.filter((a) => a.student_id === STUDENT_ID);
  const todayDivision = pickTodayDivision(sheet, new Date(), logs[0]?.division) || 'A';
  const todayRegion = regionOfItems(sheet?.divisions?.[todayDivision] || []);
  const view = step === 0 ? 'home' : 'workout';

  // Transição entre telas (igual ao app)
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    if (!stageRef.current) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo(stageRef.current, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.34, ease: 'power3.out' });
    }, stageRef);
    return () => ctx.revert();
  }, [step]);

  // Passo 1: a carga do 1º exercício sobe sozinha (registro em um toque)
  useEffect(() => {
    if (step !== 1) return undefined;
    const first = sheet?.divisions?.[todayDivision]?.[0];
    if (!first) return undefined;
    const base = Number(first.weight_kg) || 20;
    const id = setTimeout(() => updateWeight(todayDivision, first.id, String(base + 2)), 1100);
    return () => {
      clearTimeout(id);
      updateWeight(todayDivision, first.id, String(base));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  // Passo 2: marca a 1ª série como feita => cronômetro de descanso dispara
  useEffect(() => {
    if (step !== 2) return undefined;
    const id = setTimeout(() => {
      document.querySelector('.kinetic-exercise-card button')?.click();
    }, 650);
    return () => clearTimeout(id);
  }, [step]);

  function updateWeight(division, itemId, value) {
    setSheet((prev) => ({
      ...prev,
      divisions: {
        ...prev.divisions,
        [division]: prev.divisions[division].map((it) => (it.id === itemId ? { ...it, weight_kg: value } : it)),
      },
    }));
  }

  return (
    <div className={`gym-theme min-h-screen bg-[var(--g-page)] ${embed ? 'demo-embed' : ''}`}>
      {embed && (
        // overflow-x: clip (e não hidden) para o body não virar contêiner de rolagem e o
        // cronômetro "sticky" da sessão ficar colado no rodapé
        <style>{`html,body{overflow-x:clip!important;scrollbar-width:none;overscroll-behavior:none}html::-webkit-scrollbar,body::-webkit-scrollbar{display:none}`}</style>
      )}
      <StatusBar />
      <div className="px-1.5 pb-1.5">
        <div className="gym-frame flex flex-col min-h-[calc(100vh-52px)] p-1.5 shadow-2xl overflow-clip">
          <StudentSidebar
            academyName={academy?.name}
            session={{ role: 'student', name: student.name }}
            firebaseConnected
            onLogout={noop}
            view={view}
            onNavigate={noop}
            onPlus={noop}
          />
          <main className="gym-panel p-3.5 pb-28 relative min-h-[500px]">
            <div ref={stageRef} className="w-full mx-auto space-y-4">
              {step === 0 && (
                <StudentHome
                  student={student}
                  academy={academy}
                  logs={logs}
                  assessments={assessments}
                  sem={sem}
                  todayDivision={todayDivision}
                  todayRegion={todayRegion}
                  onOpenWorkout={noop}
                />
              )}
              {(step === 1 || step === 2) && (
                <StudentSession
                  key={`sess-${step}`}
                  student={student}
                  sheet={sheet}
                  division={todayDivision}
                  onFinish={noop}
                  onCancel={noop}
                  onWeightChange={updateWeight}
                />
              )}
              {/* Passo 4: mesmo aviso que o app mostra quando a recepção dá baixa */}
              {step === 4 && (
                <div className="p-4 rounded-[20px] bg-[#CCFF00] text-[#101010] text-center space-y-0.5">
                  <p className="text-[10px] font-extrabold uppercase tracking-widest">
                    PIX confirmado na recepção
                  </p>
                  <p className="text-xl font-extrabold tracking-tight">Ficha liberada. Bom treino! 🔓</p>
                </div>
              )}
              {(step === 3 || step === 4) && (
                <StudentWorkout
                  student={student}
                  academy={academy}
                  sheet={sheet}
                  blocked={Boolean(sem.isWorkoutBlocked)}
                  shownDivision={todayDivision}
                  onSelectDivision={noop}
                  todayDivision={todayDivision}
                  onStart={noop}
                  onLockedClick={noop}
                  onRequestChange={noop}
                  copiedPix={false}
                  onCopyPix={noop}
                />
              )}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
