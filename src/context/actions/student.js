// LGPD, conquistas/ranking, lembrete e matrícula (encerrar, reativar, limite do plano).
// Recebe o contexto (estado + ações já montadas) e devolve as ações desta área.
import {
  collection,
  doc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  runTransaction,
  writeBatch,
  increment,
  query,
  where,
  limit,
  orderBy,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../../lib/firebase';
import { IS_DEMO } from '../../lib/env';
import {
  REAL_AUTH,
  watchAuth,
  signInStaff,
  signInStudent,
  signOutAll,
  createAuthAccount,
  changeAccountPassword,
  requestPasswordReset,
  studentEmail,
  genPin,
  changeOwnPin,
  weakPinReason,
  deleteOwnAccount,
} from '../../lib/realAuth';
import { TERMS_VERSION } from '../../lib/legal';
import { buildInitialSeedData, CATALOG_VERSION } from '../../lib/seedData';
import { buildExerciseCatalog, normalizeExerciseName } from '../../lib/exerciseCatalog';
import { addDaysISO, cleanCPF, diffDaysFromToday, getTodayISO, formatBRL } from '../../utils/formatters';
import { evaluateStudentSemaphore } from '../../utils/semaphore';
import { checkCoupon, findByReferralCode, normalizeCouponCode } from '../../utils/growth';
import { monthKeyNow, shortName } from '../../lib/ranking';
import { limitError } from '../../lib/license';
import { regionOfItems, estimateCalories } from '../../utils/workoutInsights';
import {
  STORAGE_KEY,
  SESSION_KEY,
  SESSION_TTL_MS,
  IMPERSONATION_TTL_MS,
  AUDIT_MAX,
  LEGACY_INVOICE_IDS,
  readValidSession,
  ACADEMY_SCOPED,
  DEFAULT_PLANS,
  sortPlans,
  mergeCatalog,
  missingCatalogItems,
  emptyRealStore,
  sampleIds,
} from '../shared';

export function createStudentActions(c) {
  const {
    store,
    setStore,
    session,
    setSession,
    me,
    meRole,
    authUid,
    scopeAcademyId,
    firebaseConnected,
    setFirebaseConnected,
    firebaseConnectedRef,
    toList,
    showToast,
    logAction,
    syncFailed,
    commitInChunks,
    writeSampleData,
    seedCatalogIfEmpty,
    getStudentWorkoutSheet,
    DEMO_ONLY_MSG,
    logout,
    loginAdmin,
    loginStudentByCPF,
    selectActiveStudentForPreview,
    selectActiveAcademy,
    masterGuard,
    createStaffUserReal,
    updateStaffUserReal,
    deleteStaffUserReal,
    createStudentAccessReal,
    createStudentAccess,
    resetStudentPin,
    changeMyPin,
    createStaffUser,
    deleteStaffUser,
    updateStaffUser,
    impersonateStaffUser,
    endImpersonation,
  } = c;

  // ---------- LGPD ----------
  // versão dos termos que a pessoa logada aceitou (no "Entrar como" quem responde é o master)
  const myTermsVersion = (() => {
    if (!session || session.impersonation) return TERMS_VERSION;
    if (REAL_AUTH) return session.termsVersion || null;
    if (session.role === 'student') return (store?.students || []).find((s) => s.id === session.studentId)?.terms_version || null;
    return (store?.users || []).find((u) => u.id === session.userId)?.terms_version || null;
  })();
  const needsTermsAcceptance = Boolean(session) && myTermsVersion !== TERMS_VERSION;

  const acceptTerms = async ({ healthConsent = false } = {}) => {
    if (!session) return;
    const at = new Date().toISOString();
    const patch = { terms_version: TERMS_VERSION, terms_accepted_at: at };
    const isStudent = session.role === 'student';
    if (isStudent) patch.health_consent = Boolean(healthConsent);
    if (REAL_AUTH && db) {
      await updateDoc(doc(db, 'users', session.userId), patch);
      if (isStudent && session.studentId && session.academyId) {
        await updateDoc(doc(db, 'academies', session.academyId, 'students', session.studentId), { health_consent: Boolean(healthConsent) }).catch(() => {});
      }
      setSession((prev) => (prev ? { ...prev, termsVersion: TERMS_VERSION } : prev));
    }
    setStore((prev) =>
      isStudent
        ? { ...prev, students: prev.students.map((s) => (s.id === session.studentId ? { ...s, ...patch } : s)) }
        : { ...prev, users: prev.users.map((u) => (u.id === session.userId ? { ...u, ...patch } : u)) }
    );
  };

  // aluno autoriza ou revoga o uso dos dados de saúde
  const setHealthConsent = async (value) => {
    if (session?.role !== 'student') return;
    const student = (store?.students || []).find((s) => s.id === session.studentId);
    if (!student) return;
    const v = Boolean(value);
    if (REAL_AUTH && db) {
      await updateDoc(doc(db, 'academies', student.academy_id, 'students', student.id), { health_consent: v });
      await updateDoc(doc(db, 'users', session.userId), { health_consent: v }).catch(() => {});
    }
    setStore((prev) => ({ ...prev, students: prev.students.map((s) => (s.id === student.id ? { ...s, health_consent: v } : s)) }));
    showToast(v ? 'Uso dos dados de saúde autorizado.' : 'Autorização dos dados de saúde revogada.');
  };

  // aluno pede a exclusão dos próprios dados: a academia é avisada e conclui
  const requestDataDeletion = async (cancel = false) => {
    if (session?.role !== 'student') return;
    const student = (store?.students || []).find((s) => s.id === session.studentId);
    if (!student) return;
    const value = cancel ? null : new Date().toISOString();
    if (REAL_AUTH && db) {
      await updateDoc(doc(db, 'academies', student.academy_id, 'students', student.id), { data_deletion_requested_at: value });
    }
    setStore((prev) => ({ ...prev, students: prev.students.map((s) => (s.id === student.id ? { ...s, data_deletion_requested_at: value } : s)) }));
    showToast(cancel ? 'Pedido de exclusão cancelado.' : 'Pedido enviado. A academia vai concluir a exclusão.');
  };

  // academia exclui os dados pessoais do aluno: apaga saúde, treinos e avaliações; mantém os pagamentos sem nome
  const anonymizeStudent = async (studentId) => {
    if (!session || session.role === 'student') throw new Error('Só a equipe da academia pode excluir dados.');
    const student = (store?.students || []).find((s) => s.id === studentId);
    if (!student) throw new Error('Aluno não encontrado.');
    const at = new Date().toISOString();
    const label = 'Aluno removido (LGPD)';
    const studentPatch = {
      name: label,
      cpf: '',
      phone: '',
      birth_date: null,
      medical_notes: '',
      pin_password: null,
      auth_uid: null,
      active: false,
      inactive_at: student.inactive_at || getTodayISO(),
      inactive_reason: 'lgpd',
      inactive_note: '',
      workout_request: false,
      anonymized_at: at,
      data_deletion_requested_at: student.data_deletion_requested_at || null,
    };
    const assessments = (store?.assessments || []).filter((a) => a.student_id === studentId);
    const logs = (store?.workout_logs || []).filter((l) => l.student_id === studentId);
    const sheets = (store?.workout_sheets || []).filter((w) => w.student_id === studentId && !w.is_template);
    const pays = (store?.payments || []).filter((p) => p.student_id === studentId);

    if (REAL_AUTH && db) {
      // conta de login do aluno: apaga entrando com o PIN guardado (sem servidor)
      if (student.auth_uid && student.pin_password && student.cpf) {
        await deleteOwnAccount(studentEmail(student.cpf), student.pin_password).catch(() => {});
      }
      const col = (name, id) => doc(db, 'academies', student.academy_id, name, id);
      const ops = [
        (b) => b.update(col('students', studentId), studentPatch),
        ...assessments.map((a) => (b) => b.delete(col('assessments', a.id))),
        ...sheets.map((w) => (b) => b.delete(col('workout_sheets', w.id))),
        ...pays.map((p) => (b) => b.update(col('payments', p.id), { student_name: label, description: String(p.description || '').replace(student.name, label) })),
      ];
      await commitInChunks(ops);
      // treinos: o registro do servidor tem id próprio, então busca pelo aluno
      const logSnap = await getDocs(query(collection(db, 'academies', student.academy_id, 'workout_logs'), where('student_id', '==', studentId)));
      await commitInChunks(logSnap.docs.map((d) => (b) => b.delete(d.ref)));
      if (student.auth_uid) {
        await updateDoc(doc(db, 'users', student.auth_uid), { active: false, name: label }).catch(() => {});
      }
    }
    setStore((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === studentId ? { ...s, ...studentPatch } : s)),
      assessments: (prev.assessments || []).filter((a) => a.student_id !== studentId),
      workout_logs: (prev.workout_logs || []).filter((l) => l.student_id !== studentId),
      workout_sheets: (prev.workout_sheets || []).filter((w) => !(w.student_id === studentId && !w.is_template)),
      payments: (prev.payments || []).map((p) =>
        p.student_id === studentId ? { ...p, student_name: label, description: String(p.description || '').replace(student.name, label) } : p
      ),
    }));
    logAction('student_anonymize', { target_id: studentId, academy_id: student.academy_id }, session);
    showToast('Dados pessoais do aluno excluídos.');
  };

  // lembrete de treino: quantos dias sem treinar até avisar (0 = desligado)
  // ---------- conquistas e ranking ----------
  const myStudent = () => (session?.role === 'student' ? (store?.students || []).find((s) => s.id === session.studentId) : null);
  const patchMyStudent = async (student, patch) => {
    setStore((prev) => ({ ...prev, students: prev.students.map((s) => (s.id === student.id ? { ...s, ...patch } : s)) }));
    if (REAL_AUTH && db) await updateDoc(doc(db, 'academies', student.academy_id, 'students', student.id), patch);
  };
  const setMonthGoal = async (n) => {
    const student = myStudent();
    if (!student) return;
    await patchMyStudent(student, { month_goal: Math.max(4, Math.min(31, Number(n) || 12)) }).catch(syncFailed);
  };

  // registro do ranking: só nome curto e contagem do mês
  const writeRankingEntry = async (student, workouts) => {
    const month = monthKeyNow();
    const entry = {
      id: student.id,
      academy_id: student.academy_id,
      student_id: student.id,
      name: shortName(student.name),
      month_key: month,
      workouts: Math.max(0, Math.min(62, Math.floor(workouts))),
      streak: Number(student.streak_count || 0),
      opt_in: true,
      updated_at: new Date().toISOString(),
    };
    setStore((prev) => ({ ...prev, ranking: [entry, ...(prev.ranking || []).filter((e) => e.id !== entry.id)] }));
    if (REAL_AUTH && db) await setDoc(doc(db, 'academies', student.academy_id, 'ranking', student.id), entry);
  };
  const setRankingOptIn = async (on) => {
    const student = myStudent();
    if (!student) return;
    const month = monthKeyNow();
    if (on) {
      const count = (store?.workout_logs || []).filter((l) => l.student_id === student.id && String(l.completed_at).slice(0, 7) === month).length;
      await patchMyStudent(student, { ranking_opt_in: true });
      await writeRankingEntry({ ...student, ranking_opt_in: true }, count).catch(syncFailed);
      showToast('Você entrou no ranking do mês.');
    } else {
      await patchMyStudent(student, { ranking_opt_in: false });
      setStore((prev) => ({ ...prev, ranking: (prev.ranking || []).filter((e) => e.id !== student.id) }));
      if (REAL_AUTH && db) await deleteDoc(doc(db, 'academies', student.academy_id, 'ranking', student.id)).catch(syncFailed);
      showToast('Você saiu do ranking. Seu nome não aparece mais.');
    }
  };

  const setMyReminder = async (days) => {
    if (session?.role !== 'student') return;
    const student = (store?.students || []).find((s) => s.id === session.studentId);
    if (!student) return;
    const value = Math.max(0, Math.min(30, Number(days) || 0));
    setStore((prev) => ({ ...prev, students: prev.students.map((s) => (s.id === student.id ? { ...s, reminder_opt: value } : s)) }));
    if (REAL_AUTH && db) {
      await updateDoc(doc(db, 'academies', student.academy_id, 'students', student.id), { reminder_opt: value }).catch(syncFailed);
    }
  };

  // Encerrar matrícula: sai das listas e cobranças, perde o login do app, fica no histórico (relatório "Saíram")
  const ENROLLMENT_FIELDS = ['active', 'inactive_at', 'inactive_reason', 'inactive_note'];
  const setEnrollment = async (studentId, patch, action) => {
    const student = (store?.students || []).find((s) => s.id === studentId);
    if (!student) throw new Error('Aluno não encontrado.');
    const clean = Object.fromEntries(Object.entries(patch).filter(([k]) => ENROLLMENT_FIELDS.includes(k)));
    if (REAL_AUTH && db) {
      await updateDoc(doc(db, 'academies', student.academy_id, 'students', studentId), clean);
      if (student.auth_uid) {
        await updateDoc(doc(db, 'users', student.auth_uid), { active: clean.active }).catch(() => {});
      }
    }
    setStore((prev) => ({ ...prev, students: prev.students.map((s) => (s.id === studentId ? { ...s, ...clean } : s)) }));
    logAction(action, { target_id: studentId, target_name: student.name, academy_id: student.academy_id, reason: clean.inactive_reason || '' }, session);
    return student;
  };
  const endEnrollment = async (studentId, { reason = 'other', note = '' } = {}) => {
    const s = await setEnrollment(
      studentId,
      { active: false, inactive_at: getTodayISO(), inactive_reason: reason, inactive_note: String(note).slice(0, 200) },
      'student_end'
    );
    showToast(`Matrícula de ${s.name.split(' ')[0]} encerrada.`);
  };
  // limite de alunos ativos do plano (Spartan 150, Titan 500, Olympus livre)
  const assertPlanRoom = (academyId, adding = 1) => {
    const academy = (store?.academies || []).find((a) => a.id === academyId);
    if (!academy) return;
    const active = (store?.students || []).filter((s) => s.academy_id === academyId && s.active !== false).length;
    const msg = limitError(academy, active, adding);
    if (msg) throw new Error(msg);
  };

  const reactivateEnrollment = async (studentId) => {
    const target = (store?.students || []).find((s) => s.id === studentId);
    if (target) assertPlanRoom(target.academy_id, 1);
    const s = await setEnrollment(studentId, { active: true, inactive_at: null, inactive_reason: null, inactive_note: null }, 'student_reactivate');
    showToast(`${s.name.split(' ')[0]} voltou a ser aluno. Ajuste o vencimento se precisar.`);
  };

  return {
    myTermsVersion,
    needsTermsAcceptance,
    acceptTerms,
    setHealthConsent,
    requestDataDeletion,
    anonymizeStudent,
    myStudent,
    patchMyStudent,
    setMonthGoal,
    writeRankingEntry,
    setRankingOptIn,
    setMyReminder,
    ENROLLMENT_FIELDS,
    setEnrollment,
    endEnrollment,
    assertPlanRoom,
    reactivateEnrollment,
  };
}
