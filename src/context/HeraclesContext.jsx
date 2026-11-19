// HERACLES — estado global (Provider).
// Aqui ficam: o estado (store/sessão), a sincronização com o Firestore e as tarefas automáticas.
// As ações ficam separadas por área em ./actions:
//   accounts.js  login, sessão, equipe, acesso do aluno, "Entrar como"
//   student.js   LGPD, conquistas e ranking, lembrete, encerrar/reativar matrícula, limite do plano
//   academy.js   planos, mensalidades, caixa, recepção, aulas, balcão, cupons, importação, matrícula
//   workouts.js  fichas, carga, treino concluído, avaliações
//   master.js    funil, comunicados, status, site, academias, catálogo, backup, dados de exemplo
// Constantes e funções puras: ./shared.js
import React, { createContext, useContext, useEffect, useState, useCallback, useRef, useMemo } from 'react';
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
import { db, isFirebaseConfigured } from '../lib/firebase';
import { IS_DEMO } from '../lib/env';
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
} from '../lib/realAuth';
import { TERMS_VERSION } from '../lib/legal';
import { buildInitialSeedData, CATALOG_VERSION } from '../lib/seedData';
import { buildExerciseCatalog, normalizeExerciseName } from '../lib/exerciseCatalog';
import { addDaysISO, cleanCPF, diffDaysFromToday, getTodayISO, formatBRL } from '../utils/formatters';
import { evaluateStudentSemaphore } from '../utils/semaphore';
import { checkCoupon, findByReferralCode, normalizeCouponCode } from '../utils/growth';
import { monthKeyNow, shortName } from '../lib/ranking';
import { limitError } from '../lib/license';
import { regionOfItems, estimateCalories } from '../utils/workoutInsights';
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
} from './shared';
import { createAccountActions } from './actions/accounts';
import { createStudentActions } from './actions/student';
import { createAcademyActions } from './actions/academy';
import { createWorkoutActions } from './actions/workouts';
import { createMasterActions } from './actions/master';

// mantidos aqui para quem já importa de HeraclesContext
export { DEFAULT_PLANS, sampleIds, missingCatalogItems } from './shared';


const HeraclesContext = createContext(null);

export function HeraclesProvider({ children }) {
  const [store, setStore] = useState(() => {
    const seed = buildInitialSeedData();
    // Login real: o Firestore é a única fonte. Nada de dados de exemplo nem cópia no navegador.
    if (REAL_AUTH) {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        // ignore
      }
      return emptyRealStore(seed);
    }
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
        id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        at: new Date().toISOString(),
        action,
        // no "Entrar como", quem responde é o master
        actor_id: actor?.impersonation?.original?.userId ?? actor?.userId ?? null,
        actor_name: actor?.name ?? 'Sistema',
        ...detail,
      };
      setStore((prev) => ({ ...prev, audit_log: [entry, ...(prev.audit_log || [])].slice(0, AUDIT_MAX) }));
      if (firebaseConnectedRef.current && db) {
        setDoc(doc(db, 'audit_log', entry.id), entry).catch(() => {});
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
  const toList = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    if (!authUid) setStore((prev) => emptyRealStore({ ...buildInitialSeedData(), cms_settings: prev.cms_settings, system_status: prev.system_status }));
  }, [authUid]);

  // dados globais do master: academias, equipe, faturas, registro e catálogo
  useEffect(() => {
    if (!REAL_AUTH || !authUid || !meRole) return undefined;
    const unsubs = [];
    const sub = (ref, onData) =>
      unsubs.push(onSnapshot(ref, onData, (err) => console.warn('Firestore:', ref.path || '', err.code)));

    // catálogo (exercícios e fichas modelo): todo mundo logado lê; só o master grava
    sub(collection(db, 'catalog_exercises'), (snap) => setStore((prev) => ({ ...prev, exercises_catalog: toList(snap) })));
    sub(collection(db, 'catalog_templates'), (snap) => setStore((prev) => ({ ...prev, catalog_templates: toList(snap) })));

    // comunicados: o master vê todos; a equipe das academias vê os ativos
    if (meRole === 'super_admin') {
      sub(collection(db, 'announcements'), (snap) => setStore((prev) => ({ ...prev, announcements: toList(snap) })));
    } else if (meRole && meRole !== 'student') {
      sub(query(collection(db, 'announcements'), where('active', '==', true)), (snap) => setStore((prev) => ({ ...prev, announcements: toList(snap) })));
    }

    if (meRole === 'super_admin') {
      seedCatalogIfEmpty().catch((err) => console.warn('Catálogo padrão:', err));
      sub(collection(db, 'academies'), (snap) => setStore((prev) => ({ ...prev, academies: toList(snap) })));
      // alunos também têm perfil em users; a tela de Equipe mostra só a equipe
      sub(collection(db, 'users'), (snap) =>
        setStore((prev) => ({
          ...prev,
          users: toList(snap).filter((u) => u.role !== 'student' && !u.removed),
          removed_users: toList(snap).filter((u) => u.removed),
        }))
      );
      sub(collection(db, 'saas_invoices'), (snap) => setStore((prev) => ({ ...prev, saas_invoices: toList(snap) })));
      sub(query(collection(db, 'leads'), orderBy('created_at', 'desc'), limit(300)), (snap) =>
        setStore((prev) => ({ ...prev, leads: toList(snap) }))
      );
      sub(query(collection(db, 'audit_log'), orderBy('at', 'desc'), limit(AUDIT_MAX)), (snap) =>
        setStore((prev) => ({ ...prev, audit_log: toList(snap) }))
      );
    }
    return () => unsubs.forEach((u) => u());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authUid, meRole]);

  // dados da academia em foco (equipe, master operando ou aluno)
  useEffect(() => {
    if (!REAL_AUTH || !authUid || !scopeAcademyId) return undefined;
    const unsubs = [];
    const sub = (ref, onData) =>
      unsubs.push(onSnapshot(ref, onData, (err) => console.warn('Firestore:', err.code)));
    const col = (name) => collection(db, 'academies', scopeAcademyId, name);
    const put = (key) => (snap) => setStore((prev) => ({ ...prev, [key]: toList(snap) }));

    // troca de academia: limpa antes para não misturar dados
    setStore((prev) => ({ ...prev, plans: DEFAULT_PLANS, ...Object.fromEntries(ACADEMY_SCOPED.map((k) => [k, []])) }));
    // planos da academia (todo mundo logado nela lê; aluno não precisa)
    if (session?.role !== 'student') {
      sub(col('plans'), (snap) =>
        setStore((prev) => ({ ...prev, plans: snap.empty ? DEFAULT_PLANS : sortPlans(toList(snap)) }))
      );
    }

    if (meRole !== 'super_admin') {
      // a unidade em foco + as outras do mesmo dono (para o seletor de unidade)
      const units = [...new Set([scopeAcademyId, ...(session?.academyIds || [])])];
      const got = {};
      units.forEach((uid) =>
        sub(doc(db, 'academies', uid), (snap) => {
          if (!snap.exists()) return;
          got[uid] = { id: snap.id, ...snap.data() };
          setStore((prev) => ({ ...prev, academies: units.map((u) => got[u]).filter(Boolean) }));
        })
      );
    }

    if (session?.role === 'student' && meRole === 'student') {
      if (!scopeStudentId) return undefined;
      sub(doc(db, 'academies', scopeAcademyId, 'students', scopeStudentId), (snap) => {
        if (snap.exists()) setStore((prev) => ({ ...prev, students: [{ id: snap.id, ...snap.data() }] }));
      });
      // ficha própria + modelos da academia (as regras só liberam esses)
      const sheets = {};
      const mergeSheets = (key) => (snap) => {
        sheets[key] = toList(snap);
        setStore((prev) => ({ ...prev, workout_sheets: [...(sheets.own || []), ...(sheets.tpl || [])] }));
      };
      sub(query(col('workout_sheets'), where('student_id', '==', scopeStudentId)), mergeSheets('own'));
      sub(query(col('workout_sheets'), where('is_template', '==', true)), mergeSheets('tpl'));
      sub(query(col('workout_logs'), where('student_id', '==', scopeStudentId)), put('workout_logs'));
      sub(query(col('assessments'), where('student_id', '==', scopeStudentId)), put('assessments'));
      // aulas da academia, reservas de hoje em diante e as próprias entradas
      sub(col('classes'), put('classes'));
      sub(query(col('class_bookings'), where('date', '>=', getTodayISO())), put('class_bookings'));
      sub(query(col('checkins'), where('student_id', '==', scopeStudentId)), put('checkins'));
      sub(query(col('payments'), where('student_id', '==', scopeStudentId)), put('payments'));
      sub(query(col('ranking'), where('month_key', '==', monthKeyNow())), put('ranking'));
    } else {
      // professor: só os alunos dele e nada do financeiro (as regras também barram)
      if (meRole === 'instructor') {
        sub(query(col('students'), where('instructor_id', '==', authUid)), put('students'));
      } else {
        sub(col('students'), put('students'));
        sub(col('payments'), put('payments'));
        sub(col('expenses'), put('expenses'));
      }
      // diretor (ou master operando): professores da unidade, para escolher o responsável pelo aluno
      if (meRole === 'gym_admin' || meRole === 'super_admin') {
        sub(query(collection(db, 'users'), where('academy_id', '==', scopeAcademyId), where('role', '==', 'instructor')), (snap) =>
          setStore((prev) => ({ ...prev, instructors: toList(snap).filter((u) => !u.removed) }))
        );
      }
      sub(col('workout_sheets'), put('workout_sheets'));
      sub(col('assessments'), put('assessments'));
      sub(query(col('workout_logs'), orderBy('completed_at', 'desc'), limit(500)), put('workout_logs'));
      sub(col('classes'), put('classes'));
      sub(query(col('class_bookings'), where('date', '>=', addDaysISO(getTodayISO(), -7))), put('class_bookings'));
      sub(query(col('checkins'), where('at', '>=', addDaysISO(getTodayISO(), -45))), put('checkins'));
      sub(col('products'), put('products'));
      sub(col('coupons'), put('coupons'));
      sub(query(col('ranking'), where('month_key', '==', monthKeyNow())), put('ranking'));
    }
    return () => unsubs.forEach((u) => u());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authUid, meRole, scopeAcademyId, scopeStudentId]);

  // ---------- catálogo padrão e dados de exemplo ----------
  // grava em lotes de até 450 operações
  async function commitInChunks(ops) {
    for (let i = 0; i < ops.length; i += 450) {
      const batch = writeBatch(db);
      ops.slice(i, i + 450).forEach((op) => op(batch));
      await batch.commit();
    }
  }

  // catálogo padrão (exercícios e fichas modelo) na primeira vez que o master entra
  async function seedCatalogIfEmpty() {
    const snap = await getDocs(query(collection(db, 'catalog_exercises'), limit(1)));
    if (!snap.empty) return;
    const seed = buildInitialSeedData();
    const ops = [];
    seed.exercises_catalog.forEach((ex) => ops.push((b) => b.set(doc(db, 'catalog_exercises', ex.id), ex)));
    seed.workout_sheets
      .filter((w) => w.is_template)
      .forEach((tpl) => ops.push((b) => b.set(doc(db, 'catalog_templates', tpl.id), { ...tpl, academy_id: null })));
    await commitInChunks(ops);
  }

  async function writeSampleData() {
    const seed = buildInitialSeedData();
    const ops = [];
    const set = (ref, data) => ops.push((b) => b.set(ref, { ...data, sample: true }));
    seed.academies.forEach((a) => set(doc(db, 'academies', a.id), a));
    seed.students.forEach((s) => set(doc(db, 'academies', s.academy_id, 'students', s.id), s));
    seed.payments.forEach((p) => set(doc(db, 'academies', p.academy_id, 'payments', p.id), p));
    seed.expenses.forEach((e) => set(doc(db, 'academies', e.academy_id, 'expenses', e.id), e));
    seed.workout_sheets.forEach((w) => set(doc(db, 'academies', w.academy_id, 'workout_sheets', w.id), w));
    (seed.assessments || []).forEach((a) => {
      const acad = seed.students.find((s) => s.id === a.student_id)?.academy_id || 'acad_olympus';
      set(doc(db, 'academies', acad, 'assessments', a.id), { ...a, academy_id: acad });
    });
    (seed.workout_logs || []).forEach((l) => set(doc(db, 'academies', l.academy_id, 'workout_logs', l.id), l));
    ['classes', 'products', 'coupons'].forEach((k) =>
      (seed[k] || []).forEach((x) => set(doc(db, 'academies', x.academy_id, k, x.id), x))
    );
    seed.saas_invoices.forEach((i) => set(doc(db, 'saas_invoices', i.id), i));
    await commitInChunks(ops);
  }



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
  Object.assign(c, createWorkoutActions(c));
  Object.assign(c, createMasterActions(c));
  const {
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
    setStudentInstructor,
    instructorList,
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
    saveStudentWorkoutSheet,
    updateExerciseWeightInline,
    finishStudentWorkout,
    rotateStudentSheet,
    requestWorkoutSheetChange,
    addStudentAssessment,
    loadSampleData,
    clearSampleData,
    LEAD_FIELDS,
    submitLead,
    LEAD_STATUSES,
    updateLead,
    deleteLead,
    ANN_LEVELS,
    saveAnnouncement,
    deleteAnnouncement,
    STATUS_LEVELS,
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
    BACKUP_GLOBAL,
    BACKUP_SCOPED,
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

export function useHeracles() {
  const ctx = useContext(HeraclesContext);
  if (!ctx) throw new Error('useHeracles deve ser utilizado dentro de HeraclesProvider');
  return ctx;
}

