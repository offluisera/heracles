import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { Navigate } from 'react-router-dom';
import gsap from 'gsap';
import { Play, CalendarDays, Lock, MessageCircle, QrCode, Users, Trophy } from 'lucide-react';
import { useHeracles } from '../context/HeraclesContext';
import { buildWhatsAppUrl } from '../utils/formatters';
import { evaluateStudentSemaphore } from '../utils/semaphore';
import { homeForRole } from '../utils/access';
import { DEFAULT_REMINDER_DAYS, syncReminder } from '../lib/pwa';
import {
  pickTodayDivision,
  regionOfItems,
  WEEKDAYS_PT,
} from '../utils/workoutInsights';
import StudentSidebar from '../components/student/StudentSidebar';
import StudentHome from '../components/student/StudentHome';
import StudentWorkout from '../components/student/StudentWorkout';
import StudentSession from '../components/student/StudentSession';
import StudentDetails from '../components/student/StudentDetails';
import StudentProfile from '../components/student/StudentProfile';
import StudentModal from '../components/student/StudentModal';
import StudentClasses from '../components/student/StudentClasses';
import CheckinQr from '../components/student/CheckinQr';
import StudentAchievements from '../components/student/StudentAchievements';
import BadgeMedal from '../components/student/BadgeMedal';
import { useAchievements, readSeen, markSeen } from '../hooks/useAchievements';
import { TIERS } from '../lib/achievements';
import { cycleStatus } from '../utils/workoutCycle';

export default function StudentAppPage() {
  const {
    store,
    session,
    toast,
    logout,
    firebaseConnected,
    selectActiveStudentForPreview,
    getStudentWorkoutSheet,
    updateExerciseWeightInline,
    finishStudentWorkout,
    requestWorkoutSheetChange,
    rotateStudentSheet,
    showToast,
  } = useHeracles();

  const currentStudent =
    session?.role === 'student'
      ? (store?.students || []).find((s) => s.id === session.studentId)
      : (store?.students || []).find((s) => s.id === session?.studentId) || (store?.students || [])[0];
  const currentAcademy =
    (store?.academies || []).find((a) => a.id === currentStudent?.academy_id) ||
    (store?.academies || [])[0];

  const sem = currentStudent
    ? evaluateStudentSemaphore(currentStudent, currentAcademy?.tolerance_days || 0)
    : {};
  const workoutSheet = currentStudent ? getStudentWorkoutSheet(currentStudent.id) : null;

  // Navegação interna do app: 'home' | 'workout' | 'details' | 'profile'
  const [view, setView] = useState('home');
  const [viewDivision, setViewDivision] = useState(null);
  const [sessionDivision, setSessionDivision] = useState(null);
  const [plusOpen, setPlusOpen] = useState(false);
  const [lockOpen, setLockOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [copiedPix, setCopiedPix] = useState(false);
  const [celebration, setCelebration] = useState(null);

  const frameRef = useRef(null);
  const toastRef = useRef(null);
  const stageRef = useRef(null);

  // Abertura com revelação em círculo crescente (mesma do painel da academia)
  useLayoutEffect(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      if (frameRef.current) {
        gsap.fromTo(
          frameRef.current,
          { clipPath: 'circle(0% at 14% 10%)' },
          {
            clipPath: 'circle(150% at 14% 10%)',
            duration: 1.1,
            ease: 'power3.inOut',
            clearProps: 'clipPath',
          }
        );
      }
    });
    return () => mm.revert();
  }, []);

  // Toast flutuante com leve inclinação física
  useLayoutEffect(() => {
    if (!toast || !toastRef.current) return undefined;
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo(
        toastRef.current,
        { opacity: 0, y: 20, rotate: -2 },
        { opacity: 1, y: 0, rotate: 0, duration: 0.45, ease: 'back.out(1.6)' }
      );
    });
    return () => mm.revert();
    // anima só quando chega um aviso novo (id muda)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast?.id]);

  // Transição ao trocar de aba / iniciar treino
  useEffect(() => {
    window.scrollTo({ top: 0 });
    if (!stageRef.current) return undefined;
    const reduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        stageRef.current,
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.34, ease: 'power3.out' }
      );
    }, stageRef);
    return () => ctx.revert();
  }, [view, sessionDivision, currentStudent?.id]);

  // Ao trocar de aluno (modo prévia) volta para o Início
  useEffect(() => {
    setView('home');
    setViewDivision(null);
    setSessionDivision(null);
    setCelebration(null);
  }, [currentStudent?.id]);

  // conquistas + aviso de medalha nova (a primeira vez marca tudo como visto, sem enxurrada)
  const achievements = useAchievements(currentStudent);
  const [newBadges, setNewBadges] = useState([]);
  const unlockedKey = achievements ? achievements.unlocked.map((b) => b.id).join('|') : '';
  useEffect(() => {
    if (!achievements || session?.role !== 'student' || !currentStudent) return;
    const ids = achievements.unlocked.map((b) => b.id);
    const seen = readSeen(currentStudent.id);
    if (!seen) {
      markSeen(currentStudent.id, ids);
      return;
    }
    const fresh = achievements.unlocked.filter((b) => !seen.has(b.id));
    if (fresh.length) setNewBadges(fresh);
  }, [unlockedKey, session?.role, currentStudent?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const closeNewBadges = () => {
    if (currentStudent && achievements) markSeen(currentStudent.id, achievements.unlocked.map((b) => b.id));
    setNewBadges([]);
  };

  // Lembrete de treino com o app fechado: passa o último treino e o limite para o service worker
  const lastWorkoutIso = currentStudent?.last_workout_at || null;
  const reminderDays = currentStudent?.reminder_opt ?? DEFAULT_REMINDER_DAYS;
  const firstName = String(currentStudent?.name || '').split(' ')[0];
  useEffect(() => {
    if (session?.role !== 'student' || !currentStudent) return;
    syncReminder({ name: firstName, lastWorkoutAt: lastWorkoutIso, days: reminderDays });
  }, [session?.role, currentStudent?.id, lastWorkoutIso, reminderDays, firstName]); // eslint-disable-line react-hooks/exhaustive-deps

  // Ciclo da ficha: passou das 6–8 semanas e a troca automática está ligada -> começa a fase nova
  const rotatedRef = useRef(false);
  const cycle = cycleStatus(workoutSheet);
  useEffect(() => {
    if (session?.role !== 'student' || !currentStudent || rotatedRef.current) return;
    if (!cycle.enabled || !cycle.due || !cycle.auto) return;
    rotatedRef.current = true;
    rotateStudentSheet(currentStudent.id, { silent: true })
      .then((next) => showToast(`Ficha nova! Começou a fase ${next.phase} do seu treino.`))
      .catch(() => {
        rotatedRef.current = false;
      });
  }, [session?.role, currentStudent?.id, cycle.enabled, cycle.due, cycle.auto]); // eslint-disable-line react-hooks/exhaustive-deps

  // Defesa em profundidade: sem sessão ou sem aluno válido, redireciona para login
  if (!session || !currentStudent) {
    return <Navigate to="/login" replace />;
  }

  const isStaff = session?.role !== 'student';
  const staffHome =
    session?.role === 'super_admin' && !session?.academyId
      ? '/master'
      : session?.role === 'super_admin'
      ? '/gym'
      : homeForRole(session?.role);

  const studentOptions = isStaff
    ? (store?.students || []).map((stu) => {
        const sEval = evaluateStudentSemaphore(stu, currentAcademy?.tolerance_days || 0);
        return {
          id: stu.id,
          label: `${stu.name} (${sEval.isWorkoutBlocked ? 'Mensalidade Vencida' : 'Em Dia'})`,
        };
      })
    : [];

  // Dados derivados
  const studentLogs = [...(store?.workout_logs || [])]
    .filter((l) => l.student_id === currentStudent.id)
    .sort((a, b) => String(b.completed_at).localeCompare(String(a.completed_at)));
  const studentAssessments = (store?.assessments || []).filter(
    (a) => a.student_id === currentStudent.id
  );

  const todayDivision = pickTodayDivision(workoutSheet, new Date(), studentLogs[0]?.division);
  const todayItems = todayDivision ? workoutSheet?.divisions?.[todayDivision] || [] : [];
  const todayRegion = regionOfItems(todayItems);
  const shownDivision = viewDivision || todayDivision || 'A';

  // Ações
  const navigate = (next) => {
    if (sessionDivision) {
      const leave = window.confirm('Sair do treino em andamento? O progresso não será salvo.');
      if (!leave) return;
      setSessionDivision(null);
    }
    setView(next);
  };

  const startWorkout = (division) => {
    setPlusOpen(false);
    if (sem.isWorkoutBlocked) {
      setSessionDivision(null);
      setView('workout');
      showToast('Mensalidade vencida: regularize para liberar o treino.', 'error');
      return;
    }
    if (!division) {
      setView('workout');
      showToast('Nenhuma ficha de treino cadastrada ainda. Fale com a recepção.', 'error');
      return;
    }
    setCelebration(null);
    setSessionDivision(division);
    setView('workout');
  };

  const handleFinish = async (meta) => {
    const division = sessionDivision;
    await finishStudentWorkout(currentStudent.id, division, meta);
    setSessionDivision(null);
    setView('home');
    setCelebration({ division, streak: Number(currentStudent.streak_count || 0) + 1 });
    setTimeout(() => setCelebration(null), 4200);
  };

  const handleCopyPix = () => {
    const pix = currentAcademy?.pix_key || 'financeiro@olympusiron.com.br';
    if (navigator.clipboard) {
      navigator.clipboard.writeText(pix);
    }
    setCopiedPix(true);
    showToast(`Chave PIX copiada: ${pix}`);
    setTimeout(() => setCopiedPix(false), 2500);
  };

  const handleSelectStudent = (id) => {
    selectActiveStudentForPreview(id);
  };

  const activeNav = sessionDivision ? 'workout' : view;

  return (
    <div className="gym-theme min-h-screen bg-[var(--g-page)] p-1.5 sm:p-3 selection:bg-[#CCFF00] selection:text-[#101010]">
      {/* Frame Externo Neon (overflow-clip mantém elementos sticky funcionando) */}
      <div
        ref={frameRef}
        className="gym-frame flex flex-col md:grid md:grid-cols-[232px_1fr] min-h-[calc(100vh-12px)] sm:min-h-[calc(100vh-24px)] p-1.5 sm:p-2.5 md:pl-0 shadow-2xl overflow-clip"
      >
        <StudentSidebar
          academyName={currentAcademy?.name}
          session={session}
          firebaseConnected={firebaseConnected}
          onLogout={logout}
          isStaff={isStaff}
          homePath={staffHome}
          studentOptions={studentOptions}
          currentStudentId={currentStudent.id}
          onSelectStudent={handleSelectStudent}
          view={activeNav}
          onNavigate={navigate}
          onPlus={() => setPlusOpen(true)}
        />

        {/* Painel Principal Escuro em Obsidiana */}
        <main className="gym-panel p-3.5 sm:p-6 lg:p-7 pb-28 md:pb-7 relative min-h-[500px]">
          {/* Toast Flutuante (acima da barra inferior no celular) */}
          {toast && (
            <div
              ref={toastRef}
              role={toast.type === 'error' ? 'alert' : 'status'}
              aria-live="polite"
              className={`fixed bottom-24 md:bottom-6 left-4 right-4 md:left-auto md:right-6 z-50 px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-3 text-xs font-bold border backdrop-blur-md ${
                toast.type === 'error'
                  ? 'bg-[#EF4444]/90 text-white border-[#EF4444]'
                  : 'bg-[#101010]/95 text-white border-white/20'
              }`}
            >
              <span
                className={`w-2 h-2 shrink-0 rounded-full ${
                  toast.type === 'error' ? 'bg-white' : 'bg-[#CCFF00]'
                }`}
              />
              <span>{toast.message}</span>
            </div>
          )}

          <div ref={stageRef} className="w-full max-w-[720px] mx-auto space-y-4">
            {/* Banner quando o aluno finaliza o treino */}
            {celebration && (
              <div className="p-5 rounded-[20px] bg-[#CCFF00] text-[#101010] space-y-1 text-center">
                <p className="text-[10px] font-extrabold uppercase tracking-widest">
                  Os 12 Trabalhos • Sessão registrada
                </p>
                <h3 className="text-2xl font-extrabold tracking-tight">
                  Treino {celebration.division} concluído! 🔥
                </h3>
                <p className="text-xs font-bold">
                  Sua ofensiva subiu para {celebration.streak} dias e sua presença foi confirmada.
                </p>
              </div>
            )}

            {sessionDivision ? (
              <StudentSession
                key={`${currentStudent.id}-${sessionDivision}`}
                student={currentStudent}
                sheet={workoutSheet}
                division={sessionDivision}
                onFinish={handleFinish}
                onCancel={() => {
                  setSessionDivision(null);
                  setView('workout');
                }}
                onWeightChange={(division, itemId, value) =>
                  updateExerciseWeightInline(currentStudent.id, division, itemId, value)
                }
              />
            ) : view === 'home' ? (
              <StudentHome
                student={currentStudent}
                academy={currentAcademy}
                logs={studentLogs}
                assessments={studentAssessments}
                sem={sem}
                todayDivision={todayDivision}
                todayRegion={todayRegion}
                onOpenWorkout={() => {
                  setViewDivision(null);
                  setView('workout');
                }}
                onOpenQr={() => setQrOpen(true)}
                onOpenClasses={() => navigate('classes')}
                achievements={achievements}
                onOpenAchievements={() => navigate('achievements')}
              />
            ) : view === 'workout' ? (
              <StudentWorkout
                student={currentStudent}
                academy={currentAcademy}
                sheet={workoutSheet}
                blocked={Boolean(sem.isWorkoutBlocked)}
                shownDivision={shownDivision}
                onSelectDivision={setViewDivision}
                todayDivision={todayDivision}
                onStart={startWorkout}
                onLockedClick={() => setLockOpen(true)}
                onRequestChange={requestWorkoutSheetChange}
                copiedPix={copiedPix}
                onCopyPix={handleCopyPix}
              />
            ) : view === 'details' ? (
              <StudentDetails logs={studentLogs} />
            ) : view === 'achievements' ? (
              <StudentAchievements student={currentStudent} data={achievements} />
            ) : view === 'classes' ? (
              <StudentClasses student={currentStudent} blocked={Boolean(sem.isWorkoutBlocked)} />
            ) : (
              <StudentProfile
                student={currentStudent}
                academy={currentAcademy}
                sem={sem}
                assessments={studentAssessments}
                streak={currentStudent.streak_count}
                onLogout={logout}
              />
            )}
          </div>
        </main>
      </div>

      {/* Menu "+" : Iniciar treino automático / Ver detalhes */}
      <StudentModal open={plusOpen} onClose={() => setPlusOpen(false)} title="Opções">
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => startWorkout(todayDivision)}
            className="w-full text-left rounded-2xl bg-[var(--g-card)] border border-white/[0.06] hover:border-[#CCFF00]/50 p-4 flex items-center gap-4 transition-colors"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#CCFF00] text-[#101010] flex items-center justify-center shrink-0">
              <Play className="w-6 h-6 fill-[#101010]" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-extrabold text-white">Iniciar treino</div>
              <div className="text-[11px] text-[var(--g-mut)] leading-snug">
                {todayDivision
                  ? `Hoje (${WEEKDAYS_PT[new Date().getDay()]}): Treino ${todayDivision} · ${todayRegion}. Puxa a ficha automaticamente.`
                  : 'Puxa seu treino do dia automaticamente.'}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setPlusOpen(false);
              navigate('details');
            }}
            className="w-full text-left rounded-2xl bg-[var(--g-card)] border border-white/[0.06] hover:border-[#CCFF00]/50 p-4 flex items-center gap-4 transition-colors"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#CCFF00]/10 border border-[#CCFF00]/25 text-[#CCFF00] flex items-center justify-center shrink-0">
              <CalendarDays className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-extrabold text-white">Ver detalhes de treino</div>
              <div className="text-[11px] text-[var(--g-mut)] leading-snug">
                Confira todos os treinos do mês.
              </div>
            </div>
          </button>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setPlusOpen(false);
                setQrOpen(true);
              }}
              className="rounded-2xl bg-[var(--g-card)] border border-white/[0.06] hover:border-[#CCFF00]/50 p-4 flex flex-col items-start gap-2 text-left transition-colors"
            >
              <QrCode className="w-6 h-6 text-[#CCFF00]" />
              <span className="text-sm font-extrabold text-white">QR de entrada</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPlusOpen(false);
                navigate('classes');
              }}
              className="rounded-2xl bg-[var(--g-card)] border border-white/[0.06] hover:border-[#CCFF00]/50 p-4 flex flex-col items-start gap-2 text-left transition-colors"
            >
              <Users className="w-6 h-6 text-[#CCFF00]" />
              <span className="text-sm font-extrabold text-white">Aulas coletivas</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setPlusOpen(false);
              navigate('achievements');
            }}
            className="w-full rounded-2xl bg-[var(--g-card)] border border-white/[0.06] hover:border-[#CCFF00]/50 p-4 flex items-center gap-3 text-left transition-colors"
          >
            <Trophy className="w-6 h-6 text-[#F5C542]" />
            <span className="text-sm font-extrabold text-white">Conquistas e ranking</span>
          </button>

          <button
            type="button"
            onClick={() => setPlusOpen(false)}
            className="w-full py-3 rounded-2xl bg-white/[0.05] hover:bg-white/10 text-xs font-extrabold text-white transition-colors"
          >
            Cancelar
          </button>
        </div>
      </StudentModal>

      <StudentModal open={newBadges.length > 0} onClose={closeNewBadges} title={newBadges.length > 1 ? `${newBadges.length} novas conquistas!` : 'Nova conquista!'}>
        <div className="space-y-3">
          {newBadges.slice(0, 4).map((b) => (
            <div key={b.id} className="flex items-center gap-3 rounded-2xl bg-white/[0.03] border border-white/[0.06] p-3">
              <BadgeMedal badge={b} size={56} />
              <div className="min-w-0">
                <div className="text-sm font-extrabold text-white">{b.name}</div>
                <div className="text-[11px] text-[var(--g-mut)]">{b.desc}</div>
                <div className="text-[10px] font-bold mt-0.5" style={{ color: TIERS[b.tier].color }}>
                  {TIERS[b.tier].label} · +{TIERS[b.tier].xp} XP
                </div>
              </div>
            </div>
          ))}
          {newBadges.length > 4 && <p className="text-[11px] text-[var(--g-mut)] text-center">e mais {newBadges.length - 4}…</p>}
          <button
            type="button"
            onClick={() => {
              closeNewBadges();
              navigate('achievements');
            }}
            className="w-full py-3 rounded-2xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold uppercase tracking-wider"
          >
            Ver conquistas
          </button>
        </div>
      </StudentModal>

      <StudentModal open={qrOpen} onClose={() => setQrOpen(false)} title="QR de entrada">
        <CheckinQr student={currentStudent} blocked={Boolean(sem.isWorkoutBlocked)} />
      </StudentModal>

      {/* Modal do cadeado: edição livre depende da recepção */}
      <StudentModal open={lockOpen} onClose={() => setLockOpen(false)} title="Edição bloqueada">
        <div className="space-y-4 text-center">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[#CCFF00]/10 border border-[#CCFF00]/30 flex items-center justify-center text-[#CCFF00]">
            <Lock className="w-8 h-8" />
          </div>
          <p className="text-sm font-bold text-white leading-relaxed">
            Peça à recepção para liberar a edição livre do treino.
          </p>
          <p className="text-xs text-[var(--g-mut)] leading-relaxed">
            A ficha é montada pelo seu personal na recepção. Durante o treino você ainda pode
            ajustar a carga (kg) de cada exercício.
          </p>
          <div className="space-y-2">
            {currentAcademy?.owner_phone && (
              <a
                href={buildWhatsAppUrl(
                  currentAcademy.owner_phone,
                  `Olá! Sou ${currentStudent.name} e gostaria de pedir a liberação da edição livre da minha ficha de treino.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3.5 rounded-2xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-transform active:scale-95"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Chamar a recepção</span>
              </a>
            )}
            <button
              type="button"
              onClick={() => setLockOpen(false)}
              className="w-full py-3 rounded-2xl bg-white/[0.05] hover:bg-white/10 text-xs font-extrabold text-white transition-colors"
            >
              Entendi
            </button>
          </div>
        </div>
      </StudentModal>
    </div>
  );
}
