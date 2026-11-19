// Fichas de treino, carga, treino concluído e avaliações.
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
import { rotateSheet } from '../../utils/workoutCycle';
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

export function createWorkoutActions(c) {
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
    savePlan,
    ACADEMY_EDITABLE,
    updateAcademySettings,
    markReminderSent,
    confirmStudentPayment,
    registerCounterSale,
    academyInFocus,
    putLocal,
    dropLocal,
    saveAcademyDoc,
    deleteAcademyDoc,
    staffOnly,
    checkInStudent,
    saveClass,
    deleteClass,
    bookClass,
    cancelBooking,
    PRODUCT_CATEGORIES,
    saveProduct,
    deleteProduct,
    registerSale,
    saveCoupon,
    deleteCoupon,
    registerExpense,
    importStudents,
    createStudent,
  } = c;

  // aceita (studentId, dados) ou um objeto só { student_id, title, goal, divisions }
  const saveStudentWorkoutSheet = async (arg1, arg2) => {
    const single = arg1 && typeof arg1 === 'object';
    const studentId = single ? arg1.student_id : arg1;
    const sheetData = (single ? arg1 : arg2) || {};
    if (!studentId) throw new Error('Escolha o aluno antes de salvar a ficha.');
    const student = store.students.find((s) => s.id === studentId);
    const academyId = student?.academy_id || session.academyId || 'acad_olympus';
    const existing = store.workout_sheets.find(
      (w) => w.student_id === studentId && !w.is_template
    );

    const updatedSheet = {
      id: existing ? existing.id : `sheet_${studentId}`,
      academy_id: academyId,
      student_id: studentId,
      is_template: false,
      title: sheetData.title || 'Protocolo Individual Personalizado',
      goal: sheetData.goal || 'Hipertrofia & Condicionamento',
      notes: sheetData.notes || '',
      divisions: sheetData.divisions || { A: [], B: [], C: [], D: [], E: [] },
      // ciclo: troca de ficha a cada 6–8 semanas (0 = desligado)
      cycle_weeks: Number(sheetData.cycle_weeks ?? existing?.cycle_weeks ?? 0) || 0,
      cycle_start: sheetData.cycle_start || existing?.cycle_start || getTodayISO(),
      auto_rotate: sheetData.auto_rotate ?? existing?.auto_rotate ?? true,
      phase: Number(existing?.phase || 1),
      next_divisions: sheetData.next_divisions !== undefined ? sheetData.next_divisions : existing?.next_divisions || null,
      history: existing?.history || [],
      updated_at: new Date().toISOString(),
    };

    setStore((prev) => {
      const others = prev.workout_sheets.filter((w) => w.id !== updatedSheet.id);
      return {
        ...prev,
        workout_sheets: [...others, updatedSheet],
        students: prev.students.map((s) =>
          s.id === studentId ? { ...s, workout_request: false } : s
        ),
      };
    });

    if (firebaseConnected && db) {
      try {
        await setDoc(
          doc(db, 'academies', academyId, 'workout_sheets', updatedSheet.id),
          updatedSheet
        );
        await updateDoc(doc(db, 'academies', academyId, 'students', studentId), {
          workout_request: false,
        });
      } catch (err) {
        syncFailed(err);
        throw new Error('A ficha não foi salva no servidor. Confira a internet e tente de novo.');
      }
    }

    showToast(`Ficha de treino prescrita e liberada no celular do aluno.`);
  };

  const updateExerciseWeightInline = async (studentId, divisionKey, itemId, newWeightKg) => {
    const currentSheet = getStudentWorkoutSheet(studentId);
    if (!currentSheet) return;

    const updatedDivisions = { ...currentSheet.divisions };
    updatedDivisions[divisionKey] = (updatedDivisions[divisionKey] || []).map((item) =>
      item.id === itemId ? { ...item, weight_kg: String(newWeightKg) } : item
    );

    const sheetToSave = {
      ...currentSheet,
      id: currentSheet.is_template ? `sheet_${studentId}` : currentSheet.id,
      student_id: studentId,
      is_template: false,
      divisions: updatedDivisions,
      updated_at: new Date().toISOString(),
    };

    setStore((prev) => {
      const others = prev.workout_sheets.filter((w) => w.id !== sheetToSave.id);
      return {
        ...prev,
        workout_sheets: [...others, sheetToSave],
      };
    });

    if (firebaseConnected && db) {
      try {
        await setDoc(
          doc(db, 'academies', sheetToSave.academy_id, 'workout_sheets', sheetToSave.id),
          sheetToSave
        );
      } catch (err) {
        syncFailed(err);
      }
    }
  };

  const finishStudentWorkout = async (studentId, divisionKey, meta = {}) => {
    const student = store.students.find((s) => s.id === studentId);
    if (!student) return;

    const nowIso = new Date().toISOString();
    const newStreak = Number(student.streak_count || 0) + 1;

    // Registro do treino (alimenta a aba Detalhes do App do Aluno)
    const sheet = getStudentWorkoutSheet(studentId);
    const items = sheet?.divisions?.[divisionKey] || [];
    const durationSeconds = Math.max(60, Number(meta.durationSeconds || 45 * 60));
    const latestAssessment = [...(store.assessments || [])]
      .filter((a) => a.student_id === studentId)
      .sort((a, b) => String(b.assessed_at).localeCompare(String(a.assessed_at)))[0];
    const workoutLog = {
      id: `wlog_${Date.now()}`,
      academy_id: student.academy_id,
      student_id: studentId,
      student_name: student.name,
      division: divisionKey,
      region: regionOfItems(items),
      exercises_count: Number(meta.exercisesDone) > 0 ? Number(meta.exercisesDone) : items.length,
      started_at: new Date(Date.now() - durationSeconds * 1000).toISOString(),
      completed_at: nowIso,
      duration_seconds: durationSeconds,
      calories: estimateCalories(durationSeconds, latestAssessment?.weight_kg),
      // como o aluno sentiu (fácil / na medida / difícil): o professor ajusta a carga
      ...(['facil', 'ok', 'dificil'].includes(meta.feeling) ? { feeling: meta.feeling } : {}),
      // carga de cada exercício no dia (alimenta o gráfico de evolução)
      loads: items
        .map((it) => ({ item_id: it.id, exercise_name: it.exercise_name, weight_kg: Number(String(it.weight_kg ?? '').replace(',', '.')) }))
        .filter((l) => l.weight_kg > 0),
    };

    setStore((prev) => ({
      ...prev,
      workout_logs: [workoutLog, ...(prev.workout_logs || [])],
      students: prev.students.map((s) =>
        s.id === studentId
          ? { ...s, streak_count: newStreak, last_workout_at: nowIso }
          : s
      ),
    }));

    if (firebaseConnected && db) {
      try {
        const batch = writeBatch(db);
        const stuRef = doc(db, 'academies', student.academy_id, 'students', studentId);
        const logRef = doc(
          collection(db, 'academies', student.academy_id, 'workout_logs')
        );
        batch.update(stuRef, {
          streak_count: increment(1),
          last_workout_at: nowIso,
        });
        batch.set(logRef, workoutLog);
        await batch.commit();
      } catch (err) {
        syncFailed(err);
      }
    }

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([60, 40, 90]);
    }
    // ranking do mês: +1 para quem participa
    if (student.ranking_opt_in && session?.role === 'student') {
      const month = monthKeyNow();
      const mine = (store?.ranking || []).find((e) => e.id === studentId && e.month_key === month);
      writeRankingEntry({ ...student, streak_count: newStreak }, (mine?.workouts || 0) + 1).catch(syncFailed);
    }
    showToast(`TREINO ${divisionKey} CONCLUÍDO! Ofensiva subiu para 🔥 ${newStreak} treinos!`);
  };

  // troca a ficha para a próxima fase do ciclo (a preparada pelo professor ou uma variação automática)
  const rotateStudentSheet = async (studentId, { silent = false } = {}) => {
    const sheet = store.workout_sheets.find((w) => w.student_id === studentId && !w.is_template);
    if (!sheet) throw new Error('O aluno ainda não tem ficha própria.');
    const next = rotateSheet(sheet, store.exercises_catalog || []);
    setStore((prev) => ({ ...prev, workout_sheets: [...prev.workout_sheets.filter((w) => w.id !== next.id), next] }));
    if (firebaseConnected && db) {
      await setDoc(doc(db, 'academies', next.academy_id, 'workout_sheets', next.id), next).catch((err) => {
        syncFailed(err);
        throw new Error('A troca não foi salva. Confira a internet.');
      });
    }
    if (!silent) showToast(`Fase ${next.phase} da ficha começou${next.rotated_auto ? ' (variação automática)' : ''}.`);
    return next;
  };

  const requestWorkoutSheetChange = async (studentId) => {
    const student = store.students.find((s) => s.id === studentId);
    if (!student) return;

    setStore((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === studentId ? { ...s, workout_request: true } : s
      ),
    }));

    if (firebaseConnected && db) {
      try {
        await updateDoc(doc(db, 'academies', student.academy_id, 'students', studentId), {
          workout_request: true,
        });
      } catch (err) {
        syncFailed(err);
      }
    }

    showToast('Solicitação de nova ficha enviada ao Head Coach da unidade!');
  };

  const addStudentAssessment = async (studentId, payload) => {
    const student = store.students.find((s) => s.id === studentId);
    const academyId = student?.academy_id || session.academyId || 'acad_olympus';
    const opt = (v) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
    const newAssessment = {
      id: `ass_${Date.now()}`,
      academy_id: academyId,
      student_id: studentId,
      weight_kg: Number(payload.weight_kg),
      height_cm: opt(payload.height_cm),
      body_fat_pct: opt(payload.body_fat_pct),
      chest_cm: opt(payload.chest_cm),
      waist_cm: opt(payload.waist_cm),
      hip_cm: opt(payload.hip_cm),
      arm_cm: opt(payload.arm_cm),
      thigh_cm: opt(payload.thigh_cm),
      notes: String(payload.notes || '').slice(0, 300),
      assessed_at: payload.assessed_at || getTodayISO(),
    };

    setStore((prev) => ({
      ...prev,
      assessments: [newAssessment, ...prev.assessments],
    }));

    if (firebaseConnected && db) {
      try {
        await setDoc(
          doc(db, 'academies', academyId, 'assessments', newAssessment.id),
          newAssessment
        );
      } catch (err) {
        syncFailed(err);
      }
    }

    showToast(`Avaliação física registrada para ${student?.name || 'o aluno'}.`);
  };

  return {
    saveStudentWorkoutSheet,
    updateExerciseWeightInline,
    finishStudentWorkout,
    rotateStudentSheet,
    requestWorkoutSheetChange,
    addStudentAssessment,
  };
}
