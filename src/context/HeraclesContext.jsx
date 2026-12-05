// HERACLES — estado global (Provider).
// Aqui ficam: o estado (store/sessão), a sincronização com o Firestore e as tarefas automáticas.
// As ações ficam separadas por área em ./actions:
//   accounts.js  login, sessão, equipe, acesso do aluno, "Entrar como"
//   student.js   LGPD, conquistas e ranking, lembrete, encerrar/reativar matrícula, limite do plano
//   academy.js   planos, configurações, mensalidades, caixa, despesas, ajudantes das coleções
//   frontdesk.js recepção (check-in), professor responsável, aulas e reservas
//   counter.js   balcão (produtos e vendas) e cupons
//   enrollment.js matrícula e importação de alunos
//   workouts.js  fichas, carga, treino concluído, avaliações
//   master.js    funil, comunicados, status, site (CMS e galeria)
//   saas.js      academias clientes, licenças, box de prêmios
//   masterData.js dados de exemplo, catálogo global, backup, reset da demo
// Constantes e funções puras: ./shared.js
import { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import {
  collection,
  doc,
  getDocs,
  setDoc,
  updateDoc,
  onSnapshot,
  writeBatch,
  query,
  where,
  limit,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';
import { IS_DEMO } from '../lib/env';
import {
  REAL_AUTH,
  watchAuth,
} from '../lib/realAuth';
import { buildBaseConfig } from '../lib/baseConfig';
import { buildDemoSeed } from '../lib/demoSeed';
import { diffDaysFromToday, getTodayISO } from '../utils/formatters';
import {
  STORAGE_KEY,
  SESSION_KEY,
  AUDIT_MAX,
  LEGACY_INVOICE_IDS,
  readValidSession,
  mergeCatalog,
  emptyRealStore,
} from './shared';
import { createAccountActions } from './actions/accounts';
import { createStudentActions } from './actions/student';
import { createAcademyActions } from './actions/academy';
import { createFrontdeskActions } from './actions/frontdesk';
import { createCounterActions } from './actions/counter';
import { createEnrollmentActions } from './actions/enrollment';
import { createWorkoutActions } from './actions/workouts';
import { createMasterActions } from './actions/master';
import { createSaasActions } from './actions/saas';
import { createMasterDataActions } from './actions/masterData';
import { newId } from '../utils/ids';
import { useRealtimeSync } from './useRealtimeSync';
import { commitInChunks, seedCatalogIfEmpty, writeSampleData } from './sampleData';
import { toList } from './shared';
import { HeraclesContext, SIGNED_IN_HINT } from './heraclesStore';

// mantido para quem ainda importa daqui
export { useHeracles } from './heraclesStore';

// mantidos aqui para quem já importa de HeraclesContext
export { DEFAULT_PLANS, sampleIds, missingCatalogItems } from './shared';



export function HeraclesProvider({ children }) {
  const [store, setStore] = useState(() => {
    // Login real: o Firestore é a única fonte. Nada de dados de exemplo nem cópia no navegador.
    // Fora do demo e sem Firebase configurado: store vazio (o login fica bloqueado).
    if (REAL_AUTH || !IS_DEMO) {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        // ignore
      }
      return emptyRealStore(buildBaseConfig());
    }
    const seed = buildDemoSeed();
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return {
            ...seed,
            ...parsed,
            academies: Array.isArray(parsed.academies) && parsed.academies.length > 0 ? parsed.academies : seed.academies,
            users: Array.isArray(parsed.users) && parsed.users.length > 0 ? parsed.users : seed.users,
            saas_invoices:
              Array.isArray(parsed.saas_invoices) &&
              parsed.saas_invoices.length > 0 &&
              !parsed.saas_invoices.some((i) => LEGACY_INVOICE_IDS.has(i.id))
                ? parsed.saas_invoices
                : seed.saas_invoices,
            audit_log: Array.isArray(parsed.audit_log) ? parsed.audit_log : [],
            exercises_catalog: mergeCatalog(parsed.exercises_catalog, seed.exercises_catalog, parsed.catalog_version),
            catalog_version: seed.catalog_version,
            workout_sheets: Array.isArray(parsed.workout_sheets) && parsed.workout_sheets.length > 0 ? parsed.workout_sheets : seed.workout_sheets,
            students: Array.isArray(parsed.students) && parsed.students.length > 0 ? parsed.students : seed.students,
            payments: Array.isArray(parsed.payments) && parsed.payments.length > 0 ? parsed.payments : seed.payments,
            expenses: Array.isArray(parsed.expenses) && parsed.expenses.length > 0 ? parsed.expenses : seed.expenses,
            cms_gallery: Array.isArray(parsed.cms_gallery) && parsed.cms_gallery.length > 0 ? parsed.cms_gallery : seed.cms_gallery,
            cms_settings: { ...seed.cms_settings, ...(parsed.cms_settings || {}) },
          };
        }
      }
    } catch {
      // ignore parse errors
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    return seed;
  });

  // Sem sessão salva e válida contra o store, session é null (nunca auto-loga)
  const [session, setSession] = useState(() => (REAL_AUTH ? null : readValidSession(store)));
  // login real: uid do Firebase e se o primeiro evento de login já chegou
  const [authUid, setAuthUid] = useState(null);
  const [authReady, setAuthReady] = useState(!REAL_AUTH);

  const [isLoading, setIsLoading] = useState(true);
  const [firebaseConnected, setFirebaseConnected] = useState(false);
  const firebaseConnectedRef = useRef(false);
  useEffect(() => {
    firebaseConnectedRef.current = firebaseConnected;
  }, [firebaseConnected]);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ id: Date.now(), message, type });
  }, []);

  // Registro de ações do painel master (quem fez o quê, quando). Guardado no store.
  const logAction = useCallback(
    (action, detail = {}, actor = null) => {
      const entry = {
        id: newId('log'),
        at: new Date().toISOString(),
        action,
        // no "Entrar como", quem responde é o master
        actor_id: actor?.impersonation?.original?.userId ?? actor?.userId ?? null,
        actor_name: actor?.name ?? 'Sistema',
        ...detail,
      };
      setStore((prev) => ({ ...prev, audit_log: [entry, ...(prev.audit_log || [])].slice(0, AUDIT_MAX) }));
      if (firebaseConnectedRef.current && db) {
        setDoc(doc(db, 'audit_log', entry.id), entry).catch((err) => console.warn('Falha ao gravar o registro de auditoria:', err));
      }
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  // Persistência local imediata + escuta entre abas
  useEffect(() => {
    if (REAL_AUTH) return; // login real: dados só no Firestore
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // ignore quota
    }
  }, [store]);

  // Login real: o Firebase Auth manda a sessão (perfil e academia vêm do token)
  useEffect(() => {
    if (!REAL_AUTH) return undefined;
    return watchAuth((next, message) => {
      setAuthUid(next?.userId || null);
      // renovação do token não pode desfazer um "Entrar como" em andamento
      setSession((prev) => {
        if (prev?.impersonation && next && prev.impersonation.original?.userId === next.userId) return prev;
        // dono com várias unidades: a renovação do token mantém a unidade escolhida
        if (next && prev?.userId === next.userId && prev.academyId && (next.academyIds || []).includes(prev.academyId)) {
          return { ...next, academyId: prev.academyId };
        }
        return next;
      });
      if (message) showToast(message, 'error');
      setAuthReady(true);
    });
  }, [showToast]);

  useEffect(() => {
    if (REAL_AUTH) return; // o Firebase guarda a sessão sozinho
    try {
      if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      else localStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
  }, [session]);

  // Revalida a sessão ativa caso o store seja modificado (ex: usuário removido)
  useEffect(() => {
    if (session && !REAL_AUTH) {
      const valid = readValidSession(store);
      if (!valid) {
        setSession(null);
      }
    }
    // só revalida quando o store muda (session entra na conta pelo valor atual)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store]);

  useEffect(() => {
    const onStorageChange = (e) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          const newStore = JSON.parse(e.newValue);
          setStore(newStore);
          if (!REAL_AUTH) {
            setSession((prev) => {
              if (!prev) return null;
              return readValidSession(newStore);
            });
          }
        } catch {
          // ignore
        }
      } else if (e.key === SESSION_KEY && !REAL_AUTH) {
        if (!e.newValue) {
          setSession(null);
        } else {
          setSession(readValidSession(store));
        }
      }
    };
    window.addEventListener('storage', onStorageChange);
    return () => window.removeEventListener('storage', onStorageChange);
  }, [store]);

  // Sincronização com o Cloud Firestore.
  // Modo demonstração: tenta ler/gravar sem login (as regras bloqueiam; segue com cache local).
  // Login real: o Firestore é a única fonte. Cada perfil assina só o que as regras liberam.

  // vitrine (pública) + comportamento antigo do modo demonstração
  useEffect(() => {
    const unsubs = [];
    const sub = (ref, onData) => unsubs.push(onSnapshot(ref, onData, () => {}));

    async function seedIfEmptyDemo() {
      const acadSnap = await getDocs(collection(db, 'academies'));
      if (!acadSnap.empty) return;
      await writeSampleData();
    }

    (async () => {
      if (!isFirebaseConfigured || !db) {
        setTimeout(() => setIsLoading(false), 260);
        return;
      }
      try {
        sub(doc(db, 'cms', 'settings'), (snap) => {
          if (snap.exists()) setStore((prev) => ({ ...prev, cms_settings: { ...prev.cms_settings, ...snap.data() } }));
        });
        // aviso de instabilidade: público (site, login, painel e app do aluno)
        if (REAL_AUTH) {
          sub(doc(db, 'cms', 'status'), (snap) =>
            setStore((prev) => ({ ...prev, system_status: snap.exists() ? snap.data() : { level: 'ok', message: '' } }))
          );
        }
        if (!REAL_AUTH) {
          await seedIfEmptyDemo();
          sub(collection(db, 'academies', 'acad_olympus', 'students'), (snap) => {
            if (!snap.empty) setStore((prev) => ({ ...prev, students: toList(snap) }));
          });
          setFirebaseConnected(true);
        }
      } catch (err) {
        console.warn('Firestore operando com cache local:', err);
      } finally {
        setIsLoading(false);
      }
    })();
    return () => unsubs.forEach((u) => u());
  }, []);

  // Login real: quem está logado de verdade (no "Entrar como" continua sendo o master)
  const me = session?.impersonation?.original || session;
  const meRole = REAL_AUTH && authUid ? me?.role || null : null;
  // academia em foco: a do perfil, ou a que o master escolheu para operar
  const scopeAcademyId = REAL_AUTH && authUid ? session?.academyId || null : null;
  const scopeStudentId = REAL_AUTH && authUid && session?.role === 'student' ? session.studentId || null : null;

  useEffect(() => {
    if (!REAL_AUTH) return;
    setFirebaseConnected(Boolean(authUid));
    // a landing (sem Firebase) usa esta marca para abrir o app completo para quem está logado
    if (authReady) {
      try {
        if (authUid) localStorage.setItem(SIGNED_IN_HINT, '1');
        else localStorage.removeItem(SIGNED_IN_HINT);
      } catch {
        /* ignore */
      }
    }
    if (!authUid) setStore((prev) => emptyRealStore({ ...buildBaseConfig(), cms_settings: prev.cms_settings, system_status: prev.system_status }));
  }, [authUid, authReady]);

  // assinaturas do Firestore (login real): ./useRealtimeSync.js
  useRealtimeSync({ authUid, meRole, scopeAcademyId, scopeStudentId, session, setStore });

  // catálogo padrão e dados de exemplo: ./sampleData.js



  // falha ao gravar no servidor: no login real, avisa (não pode sumir em silêncio)
  const syncFailed = (err) => {
    console.warn('Falha ao gravar no Firestore:', err);
    if (REAL_AUTH) {
      const denied = err?.code === 'permission-denied';
      showToast(denied ? 'Sem permissão para salvar isso.' : 'Não foi salvo no servidor. Verifique a internet.', 'error');
    }
  };




  // encerra o "Entrar como" sozinho quando passa de 30 min
  useEffect(() => {
    const until = session?.impersonation?.until;
    if (!until) return undefined;
    const ms = until - Date.now();
    if (ms <= 0) {
      endImpersonation(true);
      return undefined;
    }
    const t = setTimeout(() => endImpersonation(true), ms);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.impersonation?.until]);

  // Rotina do dia (plano Spark, sem servidor): roda 1x por dia quando o master abre o painel.
  //  - licença vencida além da tolerância -> atrasada; atrasada há 15+ dias -> suspensa
  //  - apaga do registro o que tem mais de 180 dias
  const dailyRunRef = useRef(false);
  useEffect(() => {
    if (!REAL_AUTH || !firebaseConnected || dailyRunRef.current) return;
    const me = session?.impersonation?.original || session;
    if (me?.role !== 'super_admin' || !(store.academies || []).length) return;
    const today = getTodayISO();
    const KEY = 'heracles_daily_run';
    try {
      if (localStorage.getItem(KEY) === today) return;
    } catch {
      // segue
    }
    dailyRunRef.current = true;
    (async () => {
      const SUSPEND_AFTER = 15;
      const now = new Date().toISOString();
      for (const a of store.academies) {
        if (!a.due_date || !['active', 'trial', 'overdue'].includes(a.status)) continue;
        const late = -diffDaysFromToday(a.due_date);
        const tolerance = Number(a.tolerance_days || 0);
        let next = null;
        if ((a.status === 'active' || a.status === 'trial') && late > tolerance) next = 'overdue';
        else if (a.status === 'overdue' && late > SUSPEND_AFTER) next = 'suspended';
        if (!next) continue;
        try {
          await updateDoc(doc(db, 'academies', a.id), { status: next, status_changed_at: now, ...(next === 'suspended' ? { churned_at: now } : {}) });
          logAction('academy_status', { academy_id: a.id, academy_name: a.name, status: next, auto: true }, me);
        } catch (err) {
          console.warn('Rotina do dia: falha ao atualizar', a.id, err);
        }
      }
      try {
        const cutoff = new Date(Date.now() - 180 * 86400000).toISOString();
        const old = await getDocs(query(collection(db, 'audit_log'), where('at', '<', cutoff), limit(200)));
        if (!old.empty) {
          const batch = writeBatch(db);
          old.forEach((d) => batch.delete(d.ref));
          await batch.commit();
        }
      } catch {
        // limpeza fica para o próximo dia
      }
      try {
        localStorage.setItem(KEY, today);
      } catch {
        // ignore
      }
    })();
  }, [firebaseConnected, session, store.academies, logAction]);



  // ==========================================================
  // CAMADA 3: FICHAS DE TREINO, CARGA INLINE & STREAKS
  // ==========================================================
  const getStudentWorkoutSheet = useCallback(
    (studentId) => {
      const individual = store.workout_sheets.find(
        (w) => w.student_id === studentId && !w.is_template
      );
      if (individual) return individual;
      const defaultTemplate = store.workout_sheets.find((w) => w.is_template);
      return defaultTemplate || null;
    },
    [store.workout_sheets]
  );

  // ---------- ações por área (src/context/actions) ----------
  // a ordem importa: cada área pode usar as ações das áreas montadas antes dela
  const c = { store, setStore, session, setSession, me, meRole, authUid, scopeAcademyId, firebaseConnected, setFirebaseConnected, firebaseConnectedRef, toList, showToast, logAction, syncFailed, commitInChunks, writeSampleData, seedCatalogIfEmpty, getStudentWorkoutSheet };
  Object.assign(c, createAccountActions(c));
  Object.assign(c, createStudentActions(c));
  Object.assign(c, createAcademyActions(c));
  Object.assign(c, createFrontdeskActions(c));
  Object.assign(c, createCounterActions(c));
  Object.assign(c, createEnrollmentActions(c));
  Object.assign(c, createWorkoutActions(c));
  Object.assign(c, createMasterActions(c));
  Object.assign(c, createSaasActions(c));
  Object.assign(c, createMasterDataActions(c));
  const {
    logout,
    loginAdmin,
    loginStudentByCPF,
    selectActiveStudentForPreview,
    selectActiveAcademy,
    createStudentAccess,
    resetStudentPin,
    changeMyPin,
    createStaffUser,
    deleteStaffUser,
    updateStaffUser,
    impersonateStaffUser,
    endImpersonation,
    needsTermsAcceptance,
    acceptTerms,
    setHealthConsent,
    requestDataDeletion,
    anonymizeStudent,
    setMonthGoal,
    setRankingOptIn,
    setMyReminder,
    endEnrollment,
    reactivateEnrollment,
    savePlan,
    updateAcademySettings,
    markReminderSent,
    confirmStudentPayment,
    registerCounterSale,
    checkInStudent,
    setStudentInstructor,
    instructorList,
    saveClass,
    deleteClass,
    bookClass,
    cancelBooking,
    saveProduct,
    deleteProduct,
    registerSale,
    saveCoupon,
    deleteCoupon,
    registerExpense,
    importStudents,
    createStudent,
    saveStudentWorkoutSheet,
    updateExerciseWeightInline,
    finishStudentWorkout,
    rotateStudentSheet,
    requestWorkoutSheetChange,
    addStudentAssessment,
    loadSampleData,
    clearSampleData,
    submitLead,
    updateLead,
    deleteLead,
    saveAnnouncement,
    deleteAnnouncement,
    updateSystemStatus,
    updateCmsSettings,
    addCmsGalleryItem,
    removeCmsGalleryItem,
    moveCmsGalleryItem,
    createSaasAcademy,
    updateSaasAcademy,
    updateSaasAcademyStatus,
    renewSaasAcademyLicense,
    undoLicenseRenewal,
    setPrizeBoxStatus,
    deleteSaasAcademy,
    addCatalogExercise,
    completeCatalog,
    removeCatalogExercise,
    duplicateGlobalTemplateToAcademy,
    exportSystemBackupJSON,
    resetDemoData,
  } = c;



  // professor vê só os próprios alunos e aulas (no login real a consulta já vem filtrada)
  const isInstructor = session?.role === 'instructor';
  const visibleStore = useMemo(() => {
    if (!isInstructor) return store;
    const uid = session?.userId;
    return {
      ...store,
      students: (store.students || []).filter((x) => x.instructor_id === uid),
      classes: (store.classes || []).filter((x) => x.instructor_id === uid),
      payments: [],
      expenses: [],
    };
  }, [store, isInstructor, session?.userId]);

  return (
    <HeraclesContext.Provider
      value={{
        store: visibleStore,
        session,
        isLoading: isLoading || !authReady,
        firebaseConnected,
        toast,
        showToast,
        loginAdmin,
        logout,
        loginStudentByCPF,
        selectActiveStudentForPreview,
        selectActiveAcademy,
        updateCmsSettings,
        addCmsGalleryItem,
        removeCmsGalleryItem,
        moveCmsGalleryItem,
        createSaasAcademy,
        updateSaasAcademy,
        updateSaasAcademyStatus,
        renewSaasAcademyLicense,
        deleteSaasAcademy,
        createStaffUser,
        deleteStaffUser,
        impersonateStaffUser,
        endImpersonation,
        realAuth: REAL_AUTH,
        createStudentAccess,
        resetStudentPin,
        endEnrollment,
        reactivateEnrollment,
        changeMyPin,
        setMyReminder,
        needsTermsAcceptance,
        acceptTerms,
        requestDataDeletion,
        anonymizeStudent,
        setHealthConsent,
        importStudents,
        setMonthGoal,
        setRankingOptIn,
        checkInStudent,
        setStudentInstructor,
        instructorList,
        saveClass,
        deleteClass,
        bookClass,
        cancelBooking,
        saveProduct,
        deleteProduct,
        registerSale,
        saveCoupon,
        deleteCoupon,
        submitLead,
        updateLead,
        deleteLead,
        updateSystemStatus,
        saveAnnouncement,
        deleteAnnouncement,
        loadSampleData,
        clearSampleData,
        savePlan,
        updateAcademySettings,
        markReminderSent,
        updateStaffUser,
        undoLicenseRenewal,
        setPrizeBoxStatus,
        logAction,
        addCatalogExercise,
        removeCatalogExercise,
        completeCatalog,
        duplicateGlobalTemplateToAcademy,
        exportSystemBackupJSON,
        confirmStudentPayment,
        registerCounterSale,
        registerExpense,
        createStudent,
        getStudentWorkoutSheet,
        saveStudentWorkoutSheet,
        updateExerciseWeightInline,
        finishStudentWorkout,
        rotateStudentSheet,
        requestWorkoutSheetChange,
        addStudentAssessment,
        resetDemoData,
      }}
    >
      {children}
    </HeraclesContext.Provider>
  );
}
