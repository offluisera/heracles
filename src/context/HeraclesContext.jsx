import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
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

const STORAGE_KEY = 'heracles_olympic_store_v1';
const SESSION_KEY = 'heracles_active_session_v1';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 horas de validade
const IMPERSONATION_TTL_MS = 30 * 60 * 1000; // "Entrar como" dura no máximo 30 min
const AUDIT_MAX = 500;
// faturas do seed antigo que apontavam para academias que não existem
const LEGACY_INVOICE_IDS = new Set(['inv_102', 'inv_103', 'inv_104']);

function readValidSession(currentStore) {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    let s = JSON.parse(raw);
    if (!s?.role || !s?.userId) return null;
    // "Entrar como" vencido: volta para a sessão original do master
    if (s.impersonation?.original && Date.now() > (s.impersonation.until || 0)) {
      s = s.impersonation.original;
    }
    if (!s.expiresAt || Date.now() > s.expiresAt) return null;

    if (s.role === 'student') {
      if (!(currentStore?.students || []).some((st) => st.id === s.userId && st.active !== false)) return null;
    } else {
      const u = (currentStore?.users || []).find((x) => x.id === s.userId);
      if (!u || u.role !== s.role || u.active === false) return null;
    }
    return s;
  } catch {
    return null;
  }
}

// Store vazio do login real: só configuração (planos, textos do site); o resto vem do Firestore
const ACADEMY_SCOPED = ['students', 'payments', 'expenses', 'workout_sheets', 'assessments', 'workout_logs', 'classes', 'class_bookings', 'checkins', 'products', 'coupons', 'ranking'];
// planos padrão (usados enquanto a academia não salvou os próprios)
export const DEFAULT_PLANS = buildInitialSeedData().plans.map(({ academy_id, ...p }) => ({ ...p, is_default: true }));
const sortPlans = (list) => [...list].sort((a, b) => Number(a.duration_days) - Number(b.duration_days));

// demo: quando a biblioteca padrão cresce, junta os exercícios novos uma vez só (sem trazer de volta os removidos depois)
function mergeCatalog(saved, defaults, savedVersion) {
  if (!Array.isArray(saved) || saved.length === 0) return defaults;
  if (savedVersion === CATALOG_VERSION) return saved;
  return [...saved, ...missingCatalogItems(saved, defaults)];
}
export function missingCatalogItems(current = [], defaults = buildExerciseCatalog()) {
  const ids = new Set(current.map((e) => e.id));
  const names = new Set(current.map((e) => normalizeExerciseName(e.name)));
  return defaults.filter((e) => !ids.has(e.id) && !names.has(normalizeExerciseName(e.name)));
}

function emptyRealStore(seed) {
  return {
    ...seed,
    plans: DEFAULT_PLANS,
    academies: [],
    users: [],
    removed_users: [],
    saas_invoices: [],
    audit_log: [],
    cms_gallery: [],
    exercises_catalog: [],
    catalog_templates: [],
    leads: [],
    announcements: [],
    ...Object.fromEntries(ACADEMY_SCOPED.map((k) => [k, []])),
  };
}

// ids do conjunto de exemplo (para carregar e apagar)
export function sampleIds() {
  const seed = buildInitialSeedData();
  return {
    academies: seed.academies.map((a) => a.id),
    invoices: seed.saas_invoices.map((i) => i.id),
  };
}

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
      setSession((prev) =>
        prev?.impersonation && next && prev.impersonation.original?.userId === next.userId ? prev : next
      );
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
      sub(doc(db, 'academies', scopeAcademyId), (snap) => {
        if (snap.exists()) setStore((prev) => ({ ...prev, academies: [{ id: snap.id, ...snap.data() }] }));
      });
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
      sub(query(col('ranking'), where('month_key', '==', monthKeyNow())), put('ranking'));
    } else {
      sub(col('students'), put('students'));
      sub(col('payments'), put('payments'));
      sub(col('expenses'), put('expenses'));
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

  // master: carrega o conjunto de exemplo (academias, alunos, faturas)
  const loadSampleData = async () => {
    if (!REAL_AUTH) return;
    if (me?.role !== 'super_admin') throw new Error('Só o master pode fazer isso.');
    await writeSampleData();
    logAction('sample_load', {}, me);
    showToast('Dados de exemplo carregados.');
  };

  // master: apaga tudo que veio do conjunto de exemplo (academias de exemplo e tudo dentro delas)
  const clearSampleData = async () => {
    if (!REAL_AUTH) return { removed: 0 };
    if (me?.role !== 'super_admin') throw new Error('Só o master pode fazer isso.');
    const ids = sampleIds();
    const ops = [];
    for (const academyId of ids.academies) {
      for (const sub of [...ACADEMY_SCOPED, 'plans']) {
        const snap = await getDocs(collection(db, 'academies', academyId, sub));
        snap.forEach((d) => ops.push((b) => b.delete(d.ref)));
      }
      ops.push((b) => b.delete(doc(db, 'academies', academyId)));
      const inv = await getDocs(query(collection(db, 'saas_invoices'), where('academy_id', '==', academyId)));
      inv.forEach((d) => ops.push((b) => b.delete(d.ref)));
    }
    // acessos ligados às academias de exemplo (equipe e alunos) ficam desativados
    const linked = await getDocs(query(collection(db, 'users'), where('academy_id', 'in', ids.academies)));
    linked.forEach((d) => ops.push((b) => b.update(d.ref, { active: false, removed: true, updated_at: new Date().toISOString() })));
    await commitInChunks(ops);
    if (ids.academies.includes(session?.academyId)) setSession((prev) => (prev ? { ...prev, academyId: null } : prev));
    logAction('sample_clear', { count: ops.length }, me);
    showToast(`Dados de exemplo apagados (${ops.length} registros).`);
    return { removed: ops.length };
  };

  // ---------- planos da academia ----------
  // salva (cria ou edita) um plano. Na primeira edição, os planos padrão viram da academia.
  const savePlan = async (plan) => {
    const academyId = session?.academyId;
    if (!academyId) throw new Error('Escolha uma academia primeiro.');
    const name = String(plan.name || '').trim();
    const price = Number(plan.price);
    const days = Math.round(Number(plan.duration_days));
    if (!name) throw new Error('Dê um nome ao plano.');
    if (!(price > 0)) throw new Error('Informe um valor maior que zero.');
    if (!(days >= 1 && days <= 730)) throw new Error('Duração entre 1 e 730 dias.');
    const now = new Date().toISOString();
    const saved = {
      id: plan.id || `plan_${Date.now()}`,
      academy_id: academyId,
      name,
      price: Math.round(price * 100) / 100,
      duration_days: days,
      active: plan.active !== false,
      updated_at: now,
    };
    const current = store.plans || [];
    const usingDefaults = current.some((p) => p.is_default);
    const base = usingDefaults ? current.map(({ is_default, ...p }) => ({ ...p, academy_id: academyId })) : current;
    const next = sortPlans([...base.filter((p) => p.id !== saved.id), saved]);
    if (next.filter((p) => p.active !== false).length === 0) throw new Error('Deixe pelo menos 1 plano ativo.');
    setStore((prev) => ({ ...prev, plans: next }));
    if (REAL_AUTH) {
      const batch = writeBatch(db);
      const toWrite = usingDefaults ? next : [saved];
      toWrite.forEach((p) => batch.set(doc(db, 'academies', academyId, 'plans', p.id), { ...p, updated_at: now }));
      await batch.commit().catch((err) => {
        syncFailed(err);
        throw new Error('Não foi possível salvar o plano.');
      });
    }
    showToast(plan.id ? `Plano ${name} salvo.` : `Plano ${name} criado.`);
    return saved;
  };

  // ---------- configurações da academia (diretor) ----------
  // só campos operacionais; plano, valor, vencimento e status ficam com o master
  const ACADEMY_EDITABLE = ['pix_key', 'pix_name', 'pix_city', 'onboarding_dismissed', 'reminder_template', 'referral_active', 'referral_reward', 'referral_friend_discount'];
  const updateAcademySettings = async (fields) => {
    const academyId = session?.academyId;
    if (!academyId) throw new Error('Escolha uma academia primeiro.');
    const clean = Object.fromEntries(Object.entries(fields).filter(([k]) => ACADEMY_EDITABLE.includes(k)));
    setStore((prev) => ({
      ...prev,
      academies: prev.academies.map((a) => (a.id === academyId ? { ...a, ...clean } : a)),
    }));
    if (REAL_AUTH) {
      await updateDoc(doc(db, 'academies', academyId), { ...clean, updated_at: new Date().toISOString() }).catch((err) => {
        syncFailed(err);
        throw new Error('Não foi possível salvar.');
      });
    }
  };

  // aviso de vencimento enviado (para não mandar duas vezes no mesmo ciclo)
  const markReminderSent = async (studentId) => {
    const student = (store?.students || []).find((s) => s.id === studentId);
    if (!student) return;
    const patch = { reminder_sent_for: student.due_date, reminder_sent_at: new Date().toISOString() };
    setStore((prev) => ({ ...prev, students: prev.students.map((s) => (s.id === studentId ? { ...s, ...patch } : s)) }));
    if (REAL_AUTH) {
      await updateDoc(doc(db, 'academies', student.academy_id, 'students', studentId), patch).catch(syncFailed);
    }
  };

  // falha ao gravar no servidor: no login real, avisa (não pode sumir em silêncio)
  const syncFailed = (err) => {
    console.warn('Falha ao gravar no Firestore:', err);
    if (REAL_AUTH) {
      const denied = err?.code === 'permission-denied';
      showToast(denied ? 'Sem permissão para salvar isso.' : 'Não foi salvo no servidor. Verifique a internet.', 'error');
    }
  };

  // ==========================================================
  // AUTENTICAÇÃO E TROCA DE PERFIL / AMBIENTE
  // ==========================================================
  const DEMO_ONLY_MSG =
    'Login local desativado. Ative VITE_DEMO_MODE=true para demonstração ou integre o Firebase Auth.';

  const logout = () => {
    if (REAL_AUTH) signOutAll().catch(() => {});
    setSession(null);
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
    showToast('Sessão encerrada.');
  };

  const loginAdmin = (email, password) => {
    // login real: o Firebase valida; a sessão chega pelo watchAuth
    if (REAL_AUTH) {
      return signInStaff(email, password).then(() => showToast('Sessão iniciada.'));
    }
    if (!IS_DEMO) throw new Error(DEMO_ONLY_MSG);
    const user = (store?.users || []).find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password_plain === password
    );
    if (!user) {
      throw new Error('E-mail ou senha incorretos.');
    }
    if (user.active === false) {
      throw new Error('Este acesso está desativado. Fale com o administrador.');
    }
    const newSession = {
      role: user.role,
      userId: user.id,
      academyId: user.role === 'super_admin' ? null : user.academy_id || 'acad_olympus',
      studentId: 'stu_1',
      name: user.name,
      expiresAt: Date.now() + SESSION_TTL_MS,
    };
    setSession(newSession);
    const loginAt = new Date().toISOString();
    setStore((prev) => ({ ...prev, users: prev.users.map((u) => (u.id === user.id ? { ...u, last_login_at: loginAt } : u)) }));
    if (user.role === 'super_admin') logAction('login', {}, newSession);
    showToast(`Sessão iniciada: ${user.name}`);
    return newSession;
  };

  const loginStudentByCPF = (cpfInput, pinInput) => {
    if (REAL_AUTH) {
      return signInStudent(cpfInput, pinInput).then(() => showToast('Bem-vindo ao treino!'));
    }
    if (!IS_DEMO) throw new Error(DEMO_ONLY_MSG);
    const clean = cleanCPF(cpfInput);
    const student = (store?.students || []).find((s) => cleanCPF(s.cpf) === clean);
    if (!student) {
      throw new Error('CPF não encontrado na base de alunos da unidade.');
    }
    if (student.active === false) {
      throw new Error('Sua matrícula está encerrada. Fale com a recepção.');
    }
    const expectedPin = student.pin_password || clean.slice(-4);
    if (!pinInput || pinInput.trim() !== expectedPin) {
      throw new Error('Senha incorreta (utilize os 4 últimos dígitos do CPF).');
    }
    const newSession = {
      role: 'student',
      userId: student.id,
      academyId: student.academy_id,
      studentId: student.id,
      name: student.name,
      expiresAt: Date.now() + SESSION_TTL_MS,
    };
    setSession(newSession);
    showToast(`Bem-vindo ao treino, ${student.name.split(' ')[0]}!`);
    return newSession;
  };

  const selectActiveStudentForPreview = (studentId) => {
    if (!session || session.role === 'student') return;
    const student = (store?.students || []).find((s) => s.id === studentId);
    if (!student) return;
    setSession((prev) => ({
      ...prev,
      studentId: student.id,
      academyId: student.academy_id,
    }));
  };

  const selectActiveAcademy = (academyId) => {
    if (!session || session.role !== 'super_admin') return;
    const target = (store?.academies || []).find((a) => a.id === academyId);
    if ((session.academyId || null) === (academyId || null)) return;
    setSession((prev) => ({
      ...prev,
      academyId,
    }));
    if (target) {
      logAction('operate_academy', { academy_id: target.id, academy_name: target.name }, session);
      showToast(`Operando a unidade: ${target.name}`);
    }
  };

  // ==========================================================
  // CAMADA 1: MASTER ADMIN SAAS & CMS
  // ==========================================================
  // ---------- Funil de vendas: pedidos de demonstração do site ----------
  const LEAD_FIELDS = ['name', 'gym_name', 'city_state', 'students_count', 'phone', 'plan_interest'];
  const submitLead = async (form) => {
    const clean = Object.fromEntries(LEAD_FIELDS.map((k) => [k, String(form?.[k] || '').trim().slice(0, k === 'phone' ? 20 : 80)]));
    const lead = { id: `lead_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, ...clean, status: 'new', created_at: new Date().toISOString() };
    if (REAL_AUTH && db) {
      // visitante sem login: só cria (as regras validam os campos); não lê nada
      await setDoc(doc(db, 'leads', lead.id), lead).catch((err) => console.warn('Lead não salvo:', err?.code));
      return;
    }
    setStore((prev) => ({ ...prev, leads: [lead, ...(prev.leads || [])] }));
  };
  const LEAD_STATUSES = ['new', 'contacted', 'trial', 'won', 'lost'];
  const updateLead = async (leadId, patch) => {
    if (session?.role !== 'super_admin') return;
    const clean = {};
    if (patch.status && LEAD_STATUSES.includes(patch.status)) clean.status = patch.status;
    if ('notes' in patch) clean.notes = String(patch.notes || '').slice(0, 500);
    if ('lost_reason' in patch) clean.lost_reason = String(patch.lost_reason || '').slice(0, 120);
    clean.updated_at = new Date().toISOString();
    setStore((prev) => ({ ...prev, leads: (prev.leads || []).map((l) => (l.id === leadId ? { ...l, ...clean } : l)) }));
    if (REAL_AUTH && db) await updateDoc(doc(db, 'leads', leadId), clean).catch(syncFailed);
  };
  const deleteLead = async (leadId) => {
    if (session?.role !== 'super_admin') return;
    setStore((prev) => ({ ...prev, leads: (prev.leads || []).filter((l) => l.id !== leadId) }));
    if (REAL_AUTH && db) await deleteDoc(doc(db, 'leads', leadId)).catch(syncFailed);
  };

  // ---------- Comunicados do master para as academias ----------
  const ANN_LEVELS = ['novidade', 'manutencao', 'importante', 'info'];
  const saveAnnouncement = async (a) => {
    if (session?.role !== 'super_admin' || session?.impersonation) throw new Error('Só o master publica comunicados.');
    const title = String(a.title || '').trim().slice(0, 80);
    if (!title) throw new Error('Dê um título ao comunicado.');
    const audience = Array.isArray(a.audience) && a.audience.length ? a.audience.slice(0, 200) : 'all';
    const item = {
      id: a.id || `ann_${Date.now()}`,
      title,
      body: String(a.body || '').trim().slice(0, 600),
      level: ANN_LEVELS.includes(a.level) ? a.level : 'info',
      audience,
      active: a.active !== false,
      created_at: a.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString(),
      expires_at: a.expires_at || null,
      by: session.name || 'Master',
    };
    setStore((prev) => ({ ...prev, announcements: [item, ...(prev.announcements || []).filter((x) => x.id !== item.id)] }));
    if (REAL_AUTH && db) await setDoc(doc(db, 'announcements', item.id), item);
    logAction('announcement_save', { target_name: item.title, active: item.active }, session);
    showToast(item.active ? 'Comunicado publicado para as academias.' : 'Comunicado salvo (desligado).');
    return item;
  };
  const deleteAnnouncement = async (id) => {
    if (session?.role !== 'super_admin') return;
    setStore((prev) => ({ ...prev, announcements: (prev.announcements || []).filter((x) => x.id !== id) }));
    if (REAL_AUTH && db) await deleteDoc(doc(db, 'announcements', id)).catch(syncFailed);
  };

  // ---------- Página de status: aviso quando algo estiver fora do ar ----------
  const STATUS_LEVELS = ['ok', 'degraded', 'down', 'maintenance'];
  const updateSystemStatus = async ({ level, message }) => {
    if (session?.role !== 'super_admin') return;
    const next = {
      level: STATUS_LEVELS.includes(level) ? level : 'ok',
      message: String(message || '').trim().slice(0, 280),
      updated_at: new Date().toISOString(),
      updated_by: session.name || 'Master',
    };
    const history = [{ ...next }, ...((store.system_status?.history || []).slice(0, 19))];
    const doc_ = { ...next, history };
    setStore((prev) => ({ ...prev, system_status: doc_ }));
    if (REAL_AUTH && db) await setDoc(doc(db, 'cms', 'status'), doc_);
    logAction('status_update', { level: next.level, message: next.message }, session);
    showToast(next.level === 'ok' ? 'Status: tudo funcionando.' : 'Aviso publicado para os clientes.');
  };

  const updateCmsSettings = async (partialSettings, syncContracts = false) => {
    const updated = {
      ...store.cms_settings,
      ...partialSettings,
      updated_at: new Date().toISOString(),
    };
    const feeMap = {
      spartan: Number(updated.price_spartan || 149),
      titan: Number(updated.price_titan || 249),
      olympus: Number(updated.price_olympus || 399),
    };

    setStore((prev) => ({
      ...prev,
      cms_settings: updated,
      academies: syncContracts
        ? prev.academies.map((a) => ({
            ...a,
            monthly_fee: feeMap[a.saas_plan] || a.monthly_fee,
          }))
        : prev.academies,
    }));

    if (firebaseConnected && db) {
      try {
        await setDoc(doc(db, 'cms', 'settings'), updated, { merge: true });
      } catch (err) {
        syncFailed(err);
      }
    }
    logAction('cms_publish', { sync_contracts: Boolean(syncContracts) }, session);
    showToast(syncContracts ? 'Site e contratos atualizados.' : 'Site atualizado.');
  };

  const addCmsGalleryItem = async ({ title, category, image_url }) => {
    const newItem = {
      id: `gal_${Date.now()}`,
      title,
      category,
      image_url,
      display_order: (store?.cms_gallery || []).length + 1,
    };
    setStore((prev) => ({
      ...prev,
      cms_gallery: [...prev.cms_gallery, newItem],
    }));
    if (firebaseConnected && db) {
      try {
        await setDoc(doc(db, 'cms_gallery', newItem.id), newItem);
      } catch (err) {
        syncFailed(err);
      }
    }
    showToast('Fotografia adicionada à Galeria Olímpica.');
  };

  const removeCmsGalleryItem = async (photoId) => {
    setStore((prev) => ({
      ...prev,
      cms_gallery: prev.cms_gallery.filter((g) => g.id !== photoId),
    }));
    if (firebaseConnected && db) {
      try {
        await deleteDoc(doc(db, 'cms_gallery', photoId));
      } catch (err) {
        syncFailed(err);
      }
    }
    showToast('Fotografia removida da vitrine.');
  };

  const moveCmsGalleryItem = (photoId, direction = 'up') => {
    setStore((prev) => {
      const list = [...prev.cms_gallery];
      const idx = list.findIndex((g) => g.id === photoId);
      if (idx === -1) return prev;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= list.length) return prev;
      const temp = list[idx];
      list[idx] = list[targetIdx];
      list[targetIdx] = temp;
      const reordered = list.map((item, i) => ({ ...item, display_order: i + 1 }));
      return { ...prev, cms_gallery: reordered };
    });
    showToast('Ordem da Galeria Olímpica atualizada.');
  };

  const createSaasAcademy = async (payload) => {
    const feeMap = {
      spartan: Number(store.cms_settings.price_spartan || 149),
      titan: Number(store.cms_settings.price_titan || 249),
      olympus: Number(store.cms_settings.price_olympus || 399),
    };
    const slugClean =
      payload.slug ||
      payload.name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    const acadId = `acad_${Date.now()}`;

    const newAcademy = {
      id: acadId,
      name: payload.name,
      slug: slugClean,
      cnpj: payload.cnpj || '',
      owner_name: payload.owner_name,
      owner_phone: payload.owner_phone,
      pix_key: payload.pix_key || payload.owner_phone,
      city_state: payload.city_state,
      saas_plan: payload.saas_plan || 'titan',
      monthly_fee: feeMap[payload.saas_plan || 'titan'],
      due_date: addDaysISO(getTodayISO(), 30),
      tolerance_days: Number(payload.tolerance_days ?? 0),
      status: payload.status || 'active',
      active_students_count: 0,
      created_at: new Date().toISOString(),
    };

    // Provisiona credencial automática de Diretor para a nova unidade se informado
    const autoAdminUser = payload.admin_email
      ? {
          id: `usr_${Date.now()}`,
          academy_id: acadId,
          name: `${payload.owner_name} (Diretor)`,
          email: payload.admin_email.trim().toLowerCase(),
          password_plain: payload.admin_password || 'heracles123',
          role: 'gym_admin',
        }
      : null;

    setStore((prev) => ({
      ...prev,
      academies: [newAcademy, ...prev.academies],
      users: autoAdminUser ? [autoAdminUser, ...prev.users] : prev.users,
    }));

    if (firebaseConnected && db) {
      try {
        await setDoc(doc(db, 'academies', newAcademy.id), newAcademy);
      } catch (err) {
        syncFailed(err);
      }
    }
    logAction('academy_create', { academy_id: newAcademy.id, academy_name: newAcademy.name, plan: newAcademy.saas_plan }, session);
    showToast(`Academia ${newAcademy.name} criada.`);
  };

  const updateSaasAcademy = async (academyId, payload) => {
    const feeMap = {
      spartan: Number(store.cms_settings.price_spartan || 149),
      titan: Number(store.cms_settings.price_titan || 249),
      olympus: Number(store.cms_settings.price_olympus || 399),
    };
    const nextPlan = payload.saas_plan || 'titan';
    const nextFee =
      payload.monthly_fee !== undefined && payload.monthly_fee !== ''
        ? Number(payload.monthly_fee)
        : feeMap[nextPlan];

    const updatedFields = {
      ...payload,
      saas_plan: nextPlan,
      monthly_fee: nextFee,
      tolerance_days: Number(payload.tolerance_days ?? 0),
    };

    setStore((prev) => ({
      ...prev,
      academies: prev.academies.map((a) =>
        a.id === academyId ? { ...a, ...updatedFields } : a
      ),
    }));

    if (firebaseConnected && db) {
      try {
        await updateDoc(doc(db, 'academies', academyId), updatedFields);
      } catch (err) {
        syncFailed(err);
      }
    }
    logAction('academy_update', { academy_id: academyId, academy_name: payload.name || '' }, session);
    showToast(`Dados de ${payload.name || 'academia'} salvos.`);
  };

  const updateSaasAcademyStatus = async (academyId, newStatus) => {
    setStore((prev) => ({
      ...prev,
      academies: prev.academies.map((a) =>
        a.id === academyId ? { ...a, status: newStatus } : a
      ),
    }));
    if (firebaseConnected && db) {
      try {
        await updateDoc(doc(db, 'academies', academyId), { status: newStatus });
      } catch (err) {
        syncFailed(err);
      }
    }
    const STATUS_PT = { active: 'Ativa', trial: 'Trial', overdue: 'Atrasada', suspended: 'Suspensa' };
    const acad = (store?.academies || []).find((a) => a.id === academyId);
    logAction('academy_status', { academy_id: academyId, academy_name: acad?.name, status: newStatus }, session);
    showToast(`Licença agora: ${STATUS_PT[newStatus] || newStatus}.`);
  };

  const renewSaasAcademyLicense = async (academyId, days = 30) => {
    const acad = store.academies.find((a) => a.id === academyId);
    if (!acad) return;

    const today = getTodayISO();
    const daysUntilDue = diffDaysFromToday(acad.due_date);
    const baseIso = daysUntilDue < -15 ? today : acad.due_date;
    const addDays = [30, 60, 90].includes(Number(days)) ? Number(days) : 30;
    const months = addDays / 30;
    const newDueDate = addDaysISO(baseIso, addDays);

    const newInvoice = {
      id: `inv_${Date.now()}`,
      academy_id: acad.id,
      academy_name: acad.name,
      saas_plan: acad.saas_plan,
      amount: Number(acad.monthly_fee || 249) * months,
      status: 'paid',
      created_at: today,
      due_date: newDueDate,
      paid_at: new Date().toISOString(),
      months,
    };
    const previous = { status: acad.status, due_date: acad.due_date };

    setStore((prev) => ({
      ...prev,
      academies: prev.academies.map((a) =>
        a.id === academyId ? { ...a, status: 'active', due_date: newDueDate } : a
      ),
      saas_invoices: [newInvoice, ...(prev.saas_invoices || [])],
    }));

    if (firebaseConnected && db) {
      try {
        await updateDoc(doc(db, 'academies', academyId), {
          status: 'active',
          due_date: newDueDate,
        });
      } catch (err) {
        syncFailed(err);
      }
    }
    logAction('license_renew', { academy_id: acad.id, academy_name: acad.name, days: addDays, amount: newInvoice.amount, invoice_id: newInvoice.id }, session);
    showToast(`${acad.name} renovada até ${newDueDate.split('-').reverse().join('/')}.`);
    return { invoiceId: newInvoice.id, previous };
  };

  // Desfaz uma renovação feita há pouco (botão "Desfazer" do aviso)
  const undoLicenseRenewal = async (academyId, invoiceId, previous) => {
    setStore((prev) => ({
      ...prev,
      academies: prev.academies.map((a) => (a.id === academyId ? { ...a, ...previous } : a)),
      saas_invoices: (prev.saas_invoices || []).filter((i) => i.id !== invoiceId),
    }));
    if (firebaseConnected && db) {
      try {
        await updateDoc(doc(db, 'academies', academyId), previous);
      } catch (err) {
        syncFailed(err);
      }
    }
    const acad = (store?.academies || []).find((a) => a.id === academyId);
    logAction('license_renew_undo', { academy_id: academyId, academy_name: acad?.name, invoice_id: invoiceId }, session);
    showToast('Renovação desfeita.');
  };

  // Box de prêmios (Titan/Olympus): pendente -> enviada -> entregue
  const setPrizeBoxStatus = async (academyId, prizeStatus) => {
    const acad = (store?.academies || []).find((a) => a.id === academyId);
    if (!acad) return;
    const fields = { prize_box_status: prizeStatus, prize_box_updated_at: new Date().toISOString() };
    setStore((prev) => ({
      ...prev,
      academies: prev.academies.map((a) => (a.id === academyId ? { ...a, ...fields } : a)),
    }));
    if (firebaseConnected && db) {
      try {
        await updateDoc(doc(db, 'academies', academyId), fields);
      } catch (err) {
        syncFailed(err);
      }
    }
    logAction('prize_box', { academy_id: academyId, academy_name: acad.name, status: prizeStatus }, session);
    const PT = { pending: 'pendente', shipped: 'enviada', delivered: 'entregue' };
    showToast(`Box de ${acad.name}: ${PT[prizeStatus] || prizeStatus}.`);
  };

  const deleteSaasAcademy = async (academyId) => {
    const target = (store?.academies || []).find((a) => a.id === academyId);
    if (!target) return;
    if ((store?.academies || []).length <= 1) {
      showToast('Mantenha pelo menos 1 unidade ativa no ecossistema.');
      return;
    }

    setStore((prev) => ({
      ...prev,
      academies: prev.academies.filter((a) => a.id !== academyId),
      users: prev.users.filter((u) => u.academy_id !== academyId),
    }));

    if (firebaseConnected && db) {
      try {
        await deleteDoc(doc(db, 'academies', academyId));
      } catch (err) {
        syncFailed(err);
      }
    }
    logAction('academy_delete', { academy_id: academyId, academy_name: target.name }, session);
    showToast(`Academia ${target.name} removida.`);
  };

  // ==========================================================
  // GESTÃO DE OPERADORES & CREDENCIAIS (RBAC)
  // ==========================================================
  // Login real no plano Spark: a conta nasce no Auth pelo navegador e o perfil vai para users/{uid}.
  const masterGuard = (target, next) => {
    const masters = (store?.users || []).filter((u) => u.role === 'super_admin' && u.active !== false);
    const losesMaster = target.role === 'super_admin' && ((next.role && next.role !== 'super_admin') || next.active === false || next.removed);
    if (losesMaster && masters.length <= 1) throw new Error('Precisa existir pelo menos 1 master ativo.');
    if (target.id === session?.userId && (next.active === false || next.removed)) {
      throw new Error('Você não pode desativar o próprio acesso.');
    }
  };

  const createStaffUserReal = async ({ name, email, password_plain, role, academy_id }) => {
    const cleanMail = email.trim().toLowerCase();
    const profile = {
      name: name.trim(),
      email: cleanMail,
      role: role || 'gym_admin',
      academy_id: role === 'super_admin' ? null : academy_id || store.academies[0]?.id || null,
      active: true,
      removed: false,
      updated_at: new Date().toISOString(),
    };
    // e-mail removido antes: reativa o mesmo acesso e manda link para criar senha
    const old = (store?.removed_users || []).find((u) => (u.email || '').toLowerCase() === cleanMail);
    if (old) {
      await setDoc(doc(db, 'users', old.id), { ...profile, id: old.id }, { merge: true });
      await requestPasswordReset(cleanMail).catch(() => {});
      logAction('staff_create', { target_id: old.id, target_name: profile.name, role: profile.role }, session);
      showToast(`Acesso de ${profile.name} reativado. Enviamos um e-mail para criar a senha.`);
      return { emailSent: true };
    }
    const password = password_plain || genPin() + genPin();
    const uid = await createAuthAccount(cleanMail, password, profile.name);
    await setDoc(doc(db, 'users', uid), { ...profile, id: uid, created_at: profile.updated_at });
    logAction('staff_create', { target_id: uid, target_name: profile.name, role: profile.role }, session);
    showToast(`Acesso criado para ${profile.name}.`);
    return { uid, password };
  };

  const updateStaffUserReal = async (userId, fields) => {
    const target = (store?.users || []).find((u) => u.id === userId);
    if (!target) throw new Error('Acesso não encontrado.');
    if ('password_plain' in fields) {
      // sem servidor não dá para trocar a senha de outra pessoa: vai um link por e-mail
      await requestPasswordReset(target.email);
      logAction('staff_password_reset', { target_id: userId, target_name: target.name }, session);
      showToast(`Enviamos para ${target.email} um link para criar nova senha.`);
      return { emailSent: true, email: target.email };
    }
    const clean = { ...fields };
    if (clean.email && clean.email.trim().toLowerCase() !== (target.email || '').toLowerCase()) {
      throw new Error('Para trocar o e-mail, remova este acesso e crie outro com o e-mail novo.');
    }
    delete clean.email;
    if (clean.role === 'super_admin') clean.academy_id = null;
    masterGuard(target, clean);
    await updateDoc(doc(db, 'users', userId), { ...clean, updated_at: new Date().toISOString() });
    const what =
      'active' in clean && Object.keys(clean).length === 1 ? (clean.active ? 'staff_enable' : 'staff_disable') : 'staff_update';
    logAction(what, { target_id: userId, target_name: target.name }, session);
    showToast(
      what === 'staff_disable'
        ? `Acesso de ${target.name} desativado.`
        : what === 'staff_enable'
        ? `Acesso de ${target.name} reativado.`
        : `Dados de ${target.name} salvos.`
    );
    return {};
  };

  const deleteStaffUserReal = async (userId) => {
    const target = (store?.users || []).find((u) => u.id === userId);
    if (!target) return;
    masterGuard(target, { removed: true });
    // a conta continua no Auth, mas sem perfil ativo não entra nem lê nada
    await updateDoc(doc(db, 'users', userId), { active: false, removed: true, updated_at: new Date().toISOString() });
    logAction('staff_delete', { target_id: target.id, target_name: target.name, role: target.role }, session);
    showToast(`Acesso de ${target.name} removido.`);
  };

  // ---------- acesso do aluno ao app (CPF + PIN de 6 dígitos) ----------
  const createStudentAccessReal = async (student) => {
    const pin = genPin();
    const uid = await createAuthAccount(studentEmail(student.cpf), pin, student.name).catch((err) => {
      if (/já tem uma conta/.test(err.message)) throw new Error('Este CPF já tem acesso ao app.');
      throw err;
    });
    await setDoc(doc(db, 'users', uid), {
      id: uid,
      name: student.name,
      role: 'student',
      academy_id: student.academy_id,
      student_id: student.id,
      active: true,
      created_at: new Date().toISOString(),
    });
    return { uid, pin };
  };

  // aluno antigo (sem acesso): cria a conta e grava o PIN na ficha
  const createStudentAccess = async (studentId) => {
    const student = (store?.students || []).find((s) => s.id === studentId);
    if (!student) throw new Error('Aluno não encontrado.');
    if (!REAL_AUTH) {
      const pin = genPin();
      setStore((prev) => ({
        ...prev,
        students: prev.students.map((s) => (s.id === studentId ? { ...s, pin_password: pin, auth_uid: `demo_${s.id}` } : s)),
      }));
      showToast(`Acesso criado. PIN: ${pin}`);
      return { pin };
    }
    const { uid, pin } = await createStudentAccessReal(student);
    const patch = { auth_uid: uid, pin_password: pin };
    setStore((prev) => ({ ...prev, students: prev.students.map((s) => (s.id === studentId ? { ...s, ...patch } : s)) }));
    await updateDoc(doc(db, 'academies', student.academy_id, 'students', studentId), patch);
    showToast(`Acesso ao app criado. PIN: ${pin}`);
    return { pin };
  };

  // novo PIN: entra na conta com o PIN atual e troca (funciona sem servidor)
  const resetStudentPin = async (studentId) => {
    const student = (store?.students || []).find((s) => s.id === studentId);
    if (!student) throw new Error('Aluno não encontrado.');
    const pin = genPin();
    if (REAL_AUTH) {
      if (!student.auth_uid || !student.pin_password) throw new Error('Este aluno ainda não tem acesso ao app.');
      await changeAccountPassword(studentEmail(student.cpf), student.pin_password, pin);
      await updateDoc(doc(db, 'academies', student.academy_id, 'students', studentId), { pin_password: pin });
    }
    setStore((prev) => ({ ...prev, students: prev.students.map((s) => (s.id === studentId ? { ...s, pin_password: pin } : s)) }));
    showToast(`Novo PIN de ${student.name.split(' ')[0]}: ${pin}`);
    return { pin };
  };

  // o próprio aluno troca o PIN pelo app (confirma o atual)
  const changeMyPin = async (currentPin, nextPin) => {
    if (session?.role !== 'student') throw new Error('Só o aluno pode trocar o próprio PIN.');
    const student = (store?.students || []).find((s) => s.id === session.studentId);
    if (!student) throw new Error('Aluno não encontrado.');
    const cur = String(currentPin || '').trim();
    const next = String(nextPin || '').trim();
    const weak = weakPinReason(next);
    if (weak) throw new Error(weak);
    if (next === cur) throw new Error('O PIN novo precisa ser diferente do atual.');
    if (REAL_AUTH) {
      await changeOwnPin(cur, next);
      try {
        await updateDoc(doc(db, 'academies', student.academy_id, 'students', student.id), { pin_password: next });
      } catch (err) {
        // a recepção precisa do PIN gravado para gerar outro; se não gravou, volta o PIN antigo
        await changeOwnPin(next, cur).catch(() => {});
        throw new Error('Não foi possível salvar o PIN novo. Tente de novo.');
      }
    } else {
      const expected = student.pin_password || cleanCPF(student.cpf).slice(-4);
      if (cur !== expected) throw new Error('PIN atual incorreto.');
    }
    setStore((prev) => ({ ...prev, students: prev.students.map((s) => (s.id === student.id ? { ...s, pin_password: next } : s)) }));
    showToast('PIN trocado. Use o novo no próximo acesso.');
  };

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
  const createStaffUser = ({ name, email, password_plain, role, academy_id }) => {
    if (REAL_AUTH) return createStaffUserReal({ name, email, password_plain, role, academy_id });
    const cleanMail = email.trim().toLowerCase();
    if (store.users.some((u) => u.email.toLowerCase() === cleanMail)) {
      throw new Error('Já existe um operador cadastrado com este e-mail.');
    }
    const newUser = {
      id: `usr_${Date.now()}`,
      name: name.trim(),
      email: cleanMail,
      password_plain: password_plain || 'heracles123',
      role: role || 'gym_admin',
      academy_id: role === 'super_admin' ? null : academy_id || store.academies[0]?.id,
    };
    setStore((prev) => ({
      ...prev,
      users: [newUser, ...prev.users],
    }));
    logAction('staff_create', { target_id: newUser.id, target_name: newUser.name, role: newUser.role }, session);
    showToast(`Acesso criado para ${newUser.name}.`);
    return newUser;
  };

  const deleteStaffUser = (userId) => {
    if (REAL_AUTH) return deleteStaffUserReal(userId);
    const target = (store?.users || []).find((u) => u.id === userId);
    if (!target) return;
    if (target.role === 'super_admin' && (store?.users || []).filter((u) => u.role === 'super_admin').length <= 1) {
      showToast('Não é permitido remover o único Super Admin Master.');
      return;
    }
    setStore((prev) => ({
      ...prev,
      users: prev.users.filter((u) => u.id !== userId),
    }));
    logAction('staff_delete', { target_id: target.id, target_name: target.name, role: target.role }, session);
    showToast(`Acesso de ${target.name} removido.`);
  };

  // Editar operador (nome, perfil, academia, ativo) e redefinir senha
  const updateStaffUser = (userId, fields) => {
    if (REAL_AUTH) return updateStaffUserReal(userId, fields);
    const target = (store?.users || []).find((u) => u.id === userId);
    if (!target) return;
    const clean = { ...fields };
    if (clean.email) {
      clean.email = clean.email.trim().toLowerCase();
      if (store.users.some((u) => u.id !== userId && u.email.toLowerCase() === clean.email)) {
        throw new Error('Já existe um operador com este e-mail.');
      }
    }
    if (clean.role === 'super_admin') clean.academy_id = null;
    if (
      target.role === 'super_admin' &&
      (clean.role && clean.role !== 'super_admin' || clean.active === false) &&
      store.users.filter((u) => u.role === 'super_admin' && u.active !== false).length <= 1
    ) {
      throw new Error('Precisa existir pelo menos 1 Super Admin ativo.');
    }
    setStore((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, ...clean } : u)),
    }));
    const what = 'password_plain' in clean ? 'staff_password_reset' : 'active' in clean && Object.keys(clean).length === 1 ? (clean.active ? 'staff_enable' : 'staff_disable') : 'staff_update';
    logAction(what, { target_id: userId, target_name: target.name }, session);
    showToast(
      what === 'staff_password_reset'
        ? `Senha de ${target.name} redefinida.`
        : what === 'staff_disable'
        ? `Acesso de ${target.name} desativado.`
        : what === 'staff_enable'
        ? `Acesso de ${target.name} reativado.`
        : `Dados de ${target.name} salvos.`
    );
  };

  const impersonateStaffUser = (userId, reason = '') => {
    if (session?.role !== 'super_admin') return null;
    const user = (store?.users || []).find((u) => u.id === userId);
    if (!user) return null;
    if (user.id === session.userId) return session;
    const until = Date.now() + IMPERSONATION_TTL_MS;
    const newSession = {
      role: user.role,
      userId: user.id,
      academyId: user.role === 'super_admin' ? null : user.academy_id || store.academies[0]?.id || 'acad_olympus',
      studentId: 'stu_1',
      name: user.name,
      expiresAt: until,
      // volta para o master quando o tempo acabar ou ao clicar em "Voltar ao master"
      impersonation: {
        by: { userId: session.userId, name: session.name },
        reason: String(reason || '').slice(0, 200),
        until,
        original: { ...session, academyId: null },
      },
    };
    logAction('impersonate_start', { target_id: user.id, target_name: user.name, role: user.role, reason: newSession.impersonation.reason }, session);
    setSession(newSession);
    showToast(`Você está como ${user.name} por até 30 min.`);
    return newSession;
  };

  const endImpersonation = (expired = false) => {
    const imp = session?.impersonation;
    if (!imp?.original) return null;
    const back = { ...imp.original, expiresAt: Math.max(imp.original.expiresAt || 0, Date.now() + 60 * 60 * 1000) };
    logAction(expired ? 'impersonate_expire' : 'impersonate_end', { target_id: session.userId, target_name: session.name }, imp.by);
    setSession(back);
    showToast(expired ? 'Tempo do acesso acabou. Você voltou ao master.' : 'Você voltou ao master.');
    return back;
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
          await updateDoc(doc(db, 'academies', a.id), { status: next, status_changed_at: now });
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
  // MATRIZ BIOMECÂNICA GLOBAL (CATÁLOGO DE EXERCÍCIOS & TEMPLATES)
  // ==========================================================
  const addCatalogExercise = ({ name, muscle_group }) => {
    if (!name || !name.trim()) return;
    const newEx = {
      id: `ex_${Date.now()}`,
      name: name.trim(),
      muscle_group: muscle_group || 'Peitoral',
    };
    setStore((prev) => ({
      ...prev,
      exercises_catalog: [newEx, ...prev.exercises_catalog],
    }));
    if (REAL_AUTH) setDoc(doc(db, 'catalog_exercises', newEx.id), newEx).catch(syncFailed);
    logAction('catalog_add', { target_name: newEx.name }, session);
    showToast(`Exercício "${newEx.name}" adicionado ao catálogo.`);
  };

  // completa o catálogo com os exercícios da biblioteca padrão que ainda não estão nele
  const completeCatalog = async () => {
    if (session?.role !== 'super_admin') return 0;
    const missing = missingCatalogItems(store?.exercises_catalog || []);
    if (missing.length === 0) {
      showToast('O catálogo já tem todos os exercícios da biblioteca padrão.');
      return 0;
    }
    if (REAL_AUTH && db) {
      await commitInChunks(missing.map((ex) => (b) => b.set(doc(db, 'catalog_exercises', ex.id), ex)));
    }
    setStore((prev) => ({ ...prev, exercises_catalog: [...prev.exercises_catalog, ...missingCatalogItems(prev.exercises_catalog)] }));
    logAction('catalog_add', { target_name: `${missing.length} exercícios da biblioteca padrão` }, session);
    showToast(`${missing.length} exercícios adicionados ao catálogo.`);
    return missing.length;
  };

  const removeCatalogExercise = (exerciseId) => {
    const ex = (store?.exercises_catalog || []).find((e) => e.id === exerciseId);
    logAction('catalog_remove', { target_name: ex?.name }, session);
    setStore((prev) => ({
      ...prev,
      exercises_catalog: prev.exercises_catalog.filter((e) => e.id !== exerciseId),
    }));
    if (REAL_AUTH) deleteDoc(doc(db, 'catalog_exercises', exerciseId)).catch(syncFailed);
    showToast('Exercício removido do catálogo global.');
  };

  const duplicateGlobalTemplateToAcademy = (templateId, targetAcademyId) => {
    const tpl = [...(store.catalog_templates || []), ...store.workout_sheets].find((w) => w.id === templateId && w.is_template);
    const acad = store.academies.find((a) => a.id === targetAcademyId);
    if (!tpl || !acad) return;

    const cloned = {
      ...JSON.parse(JSON.stringify(tpl)),
      id: `tpl_${Date.now()}`,
      academy_id: targetAcademyId,
      title: `${tpl.title} (${acad.name})`,
      updated_at: new Date().toISOString(),
    };

    setStore((prev) => ({
      ...prev,
      workout_sheets: [cloned, ...prev.workout_sheets],
    }));
    if (REAL_AUTH) setDoc(doc(db, 'academies', targetAcademyId, 'workout_sheets', cloned.id), cloned).catch(syncFailed);
    logAction('template_send', { academy_id: acad.id, academy_name: acad.name, target_name: tpl.title }, session);
    showToast(`Ficha modelo enviada para ${acad.name}.`);
  };

  // Backup completo. No login real o master não tem os alunos de todas as academias carregados,
  // então busca tudo no Firestore (coleções globais + subcoleções de cada academia).
  const BACKUP_GLOBAL = ['academies', 'users', 'saas_invoices', 'catalog_exercises', 'catalog_templates', 'cms', 'cms_gallery', 'leads', 'audit_log'];
  const BACKUP_SCOPED = ['students', 'payments', 'expenses', 'workout_sheets', 'assessments', 'workout_logs', 'plans'];
  const exportSystemBackupJSON = async () => {
    let payload = store;
    if (REAL_AUTH && db) {
      if (session?.role !== 'super_admin') return;
      showToast('Gerando backup completo…');
      const read = async (ref) => (await getDocs(ref)).docs.map((d) => ({ id: d.id, ...d.data() }));
      const global = {};
      for (const name of BACKUP_GLOBAL) global[name] = await read(collection(db, name)).catch(() => []);
      const academiesData = {};
      for (const a of global.academies) {
        academiesData[a.id] = {};
        for (const sub of BACKUP_SCOPED) {
          academiesData[a.id][sub] = await read(collection(db, 'academies', a.id, sub)).catch(() => []);
        }
      }
      payload = {
        backup_format: 'heracles-firestore-v1',
        exported_at: new Date().toISOString(),
        project: 'heracles-olympic-saas',
        collections: global,
        academies_data: academiesData,
      };
    }
    const dataStr = JSON.stringify(payload, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `heracles_saas_backup_${getTodayISO()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    try {
      localStorage.setItem('heracles_last_backup_at', new Date().toISOString());
    } catch {
      /* sem armazenamento local: o registro do painel ainda guarda a data */
    }
    logAction('backup_export', {}, session);
    showToast('Backup baixado. Guarde o arquivo em local seguro: ele tem dados pessoais.');
  };

  // ==========================================================
  // CAMADA 2: OPERAÇÃO DA ACADEMIA (SEMÁFORO & DRE)
  // ==========================================================
  const confirmStudentPayment = async (studentId, paymentMethod = 'pix') => {
    const student = (store?.students || []).find((s) => s.id === studentId);
    if (!student) return;

    const today = getTodayISO();
    const daysUntilDue = diffDaysFromToday(student.due_date);
    const durationDays = Number(student.plan_duration_days || 30);
    const fullPrice = Number(student.plan_price || 149.9);
    // crédito de indicação ou desconto de matrícula ainda não usado
    const discount = Math.min(fullPrice, Number(student.next_discount || 0));
    const amount = Math.round((fullPrice - discount) * 100) / 100;

    // Se atrasado > 15 dias, reinicia ciclo a partir de hoje; senão preserva o dia de vencimento
    const baseIso = daysUntilDue < -15 ? today : student.due_date;
    const newDueDate = addDaysISO(baseIso, durationDays);

    const newPayment = {
      id: `pay_${Date.now()}`,
      academy_id: student.academy_id,
      student_id: student.id,
      student_name: student.name,
      description: `Mensalidade (${student.plan_name || 'Mensal'}) - ${student.name}${discount ? ` (desconto: ${student.next_discount_reason || 'crédito'})` : ''}`,
      amount,
      ...(discount ? { discount, discount_reason: student.next_discount_reason || 'crédito' } : {}),
      reference_due_date: student.due_date,
      month_key: today.slice(0, 7),
      payment_method: paymentMethod,
      paid_at: new Date().toISOString(),
    };

    setStore((prev) => ({
      ...prev,
      students: (prev.students || []).map((s) =>
        s.id === studentId ? { ...s, due_date: newDueDate, active: true, next_discount: null, next_discount_reason: null } : s
      ),
      payments: [newPayment, ...(prev.payments || [])],
    }));

    if (firebaseConnected && db) {
      try {
        const studentRef = doc(db, 'academies', student.academy_id, 'students', student.id);
        const paymentRef = doc(db, 'academies', student.academy_id, 'payments', newPayment.id);
        await runTransaction(db, async (tx) => {
          tx.update(studentRef, { due_date: newDueDate, active: true, next_discount: null, next_discount_reason: null });
          tx.set(paymentRef, newPayment);
        });
      } catch (err) {
        syncFailed(err);
      }
    }

    showToast(
      `Baixa confirmada (${paymentMethod.toUpperCase()}): ${student.name.split(' ')[0]} renovado até ${newDueDate.split('-').reverse().join('/')}.`
    );
  };

  const registerCounterSale = async ({ description, amount, payment_method, academyId }) => {
    const today = getTodayISO();
    const targetAcademy = academyId || session.academyId || 'acad_olympus';
    const newPayment = {
      id: `pay_${Date.now()}`,
      academy_id: targetAcademy,
      student_id: null,
      student_name: 'Venda Balcão',
      description,
      amount: Number(amount),
      reference_due_date: today,
      month_key: today.slice(0, 7),
      payment_method: payment_method || 'pix',
      paid_at: new Date().toISOString(),
    };

    setStore((prev) => ({
      ...prev,
      payments: [newPayment, ...prev.payments],
    }));

    if (firebaseConnected && db) {
      try {
        await setDoc(doc(db, 'academies', targetAcademy, 'payments', newPayment.id), newPayment);
      } catch (err) {
        syncFailed(err);
      }
    }
    showToast(`Entrada avulsa registrada no caixa: ${description}`);
  };

  // ==========================================================
  // RECEPÇÃO, AULAS, BALCÃO E CUPONS (coleções da academia)
  // ==========================================================
  const academyInFocus = () => session?.academyId || null;
  const putLocal = (key, item) =>
    setStore((prev) => {
      const list = prev[key] || [];
      return { ...prev, [key]: list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? { ...x, ...item } : x)) : [item, ...list] };
    });
  const dropLocal = (key, id) => setStore((prev) => ({ ...prev, [key]: (prev[key] || []).filter((x) => x.id !== id) }));
  const saveAcademyDoc = async (key, item) => {
    putLocal(key, item);
    if (REAL_AUTH && db) await setDoc(doc(db, 'academies', item.academy_id, key, item.id), item, { merge: true });
    return item;
  };
  const deleteAcademyDoc = async (key, item) => {
    dropLocal(key, item.id);
    if (REAL_AUTH && db) await deleteDoc(doc(db, 'academies', item.academy_id, key, item.id));
  };
  const staffOnly = () => {
    if (!session || session.role === 'student') throw new Error('Só a equipe da academia pode fazer isso.');
    const aid = academyInFocus();
    if (!aid) throw new Error('Escolha a academia primeiro.');
    return aid;
  };

  // ---------- Check-in na recepção ----------
  // Registra a entrada (mesmo em atraso: a recepção decide). Entrada repetida em menos de 3 h não duplica.
  const checkInStudent = async (studentId, method = 'qr') => {
    const aid = staffOnly();
    const student = (store?.students || []).find((s) => s.id === studentId && s.academy_id === aid);
    if (!student) throw new Error('Aluno não encontrado nesta academia.');
    const academy = (store?.academies || []).find((a) => a.id === aid);
    const sem = evaluateStudentSemaphore(student, academy?.tolerance_days || 0);
    const recent = (store?.checkins || []).find(
      (c) => c.student_id === studentId && Date.now() - Date.parse(c.at) < 3 * 60 * 60 * 1000
    );
    if (recent) return { checkin: recent, duplicate: true, sem };
    const checkin = {
      id: `chk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      academy_id: aid,
      student_id: studentId,
      student_name: student.name,
      at: new Date().toISOString(),
      payment_status: sem.paymentStatus,
      blocked: Boolean(sem.isWorkoutBlocked),
      method,
      by: session.name || '',
    };
    await saveAcademyDoc('checkins', checkin).catch(syncFailed);
    return { checkin, duplicate: false, sem };
  };

  // ---------- Aulas coletivas ----------
  const saveClass = async (cls) => {
    const aid = staffOnly();
    const item = {
      id: cls.id || `cls_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      academy_id: aid,
      name: String(cls.name || '').trim().slice(0, 40) || 'Aula',
      weekday: Number(cls.weekday),
      start: String(cls.start || '07:00').slice(0, 5),
      duration_min: Math.max(10, Number(cls.duration_min) || 50),
      capacity: Math.max(1, Number(cls.capacity) || 10),
      instructor: String(cls.instructor || '').trim().slice(0, 40),
      active: cls.active !== false,
    };
    await saveAcademyDoc('classes', item);
    showToast(`Aula ${item.name} salva.`);
    return item;
  };
  const deleteClass = async (classId) => {
    staffOnly();
    const cls = (store?.classes || []).find((c) => c.id === classId);
    if (cls) await deleteAcademyDoc('classes', cls);
    showToast('Aula removida.');
  };
  // reserva: id fixo por aula+data+aluno (não duplica); vaga conferida antes de gravar
  const bookClass = async (classId, date, studentIdArg) => {
    const studentId = session?.role === 'student' ? session.studentId : studentIdArg;
    const student = (store?.students || []).find((s) => s.id === studentId);
    const cls = (store?.classes || []).find((c) => c.id === classId);
    if (!student || !cls) throw new Error('Aula ou aluno não encontrado.');
    const academy = (store?.academies || []).find((a) => a.id === student.academy_id);
    if (evaluateStudentSemaphore(student, academy?.tolerance_days || 0).isWorkoutBlocked) {
      throw new Error('Mensalidade vencida: regularize para reservar.');
    }
    const taken = (store?.class_bookings || []).filter((b) => b.class_id === classId && b.date === date).length;
    if (taken >= Number(cls.capacity)) throw new Error('Aula lotada.');
    const booking = {
      id: `${classId}_${date}_${studentId}`,
      academy_id: student.academy_id,
      class_id: classId,
      class_name: cls.name,
      date,
      start: cls.start,
      student_id: studentId,
      student_name: String(student.name || '').split(' ')[0],
      created_at: new Date().toISOString(),
    };
    await saveAcademyDoc('class_bookings', booking);
    // contador de aulas reservadas (medalhas)
    const booked = Number(student.classes_booked || 0) + 1;
    setStore((prev) => ({ ...prev, students: prev.students.map((s) => (s.id === studentId ? { ...s, classes_booked: booked } : s)) }));
    if (REAL_AUTH && db) updateDoc(doc(db, 'academies', student.academy_id, 'students', studentId), { classes_booked: booked }).catch(() => {});
    showToast(`Vaga reservada: ${cls.name} às ${cls.start}.`);
    return booking;
  };
  const cancelBooking = async (bookingId) => {
    const b = (store?.class_bookings || []).find((x) => x.id === bookingId);
    if (!b) return;
    await deleteAcademyDoc('class_bookings', b);
    showToast('Reserva cancelada.');
  };

  // ---------- Balcão ----------
  const PRODUCT_CATEGORIES = ['drink', 'food', 'supplement', 'day_pass', 'other'];
  const saveProduct = async (p) => {
    const aid = staffOnly();
    const item = {
      id: p.id || `prd_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      academy_id: aid,
      name: String(p.name || '').trim().slice(0, 50) || 'Produto',
      price: Math.max(0, Number(p.price) || 0),
      category: PRODUCT_CATEGORIES.includes(p.category) ? p.category : 'other',
      stock: p.stock === '' || p.stock === null || p.stock === undefined ? null : Math.max(0, Math.floor(Number(p.stock))),
      active: p.active !== false,
    };
    await saveAcademyDoc('products', item);
    showToast(`${item.name} salvo.`);
    return item;
  };
  const deleteProduct = async (productId) => {
    staffOnly();
    const p = (store?.products || []).find((x) => x.id === productId);
    if (p) await deleteAcademyDoc('products', p);
  };
  // venda: entra no caixa como recebimento (sem aluno) e baixa o estoque
  const registerSale = async ({ items = [], payment_method = 'pix', buyer_name = '' }) => {
    const aid = staffOnly();
    const lines = items.filter((i) => Number(i.qty) > 0);
    if (lines.length === 0) throw new Error('Carrinho vazio.');
    const products = store?.products || [];
    for (const l of lines) {
      const p = products.find((x) => x.id === l.product_id);
      if (p && p.stock !== null && p.stock !== undefined && Number(l.qty) > Number(p.stock)) {
        throw new Error(`Estoque insuficiente de ${p.name} (${p.stock}).`);
      }
    }
    const total = Math.round(lines.reduce((a, l) => a + Number(l.price) * Number(l.qty), 0) * 100) / 100;
    const today = getTodayISO();
    const summary = lines.map((l) => `${l.qty}x ${l.name}`).join(', ');
    const payment = {
      id: `pay_${Date.now()}`,
      academy_id: aid,
      kind: 'sale',
      student_id: null,
      student_name: buyer_name ? String(buyer_name).slice(0, 60) : 'Venda Balcão',
      description: `Balcão: ${summary}`.slice(0, 200),
      items: lines.map((l) => ({ product_id: l.product_id, name: l.name, price: Number(l.price), qty: Number(l.qty) })),
      amount: total,
      reference_due_date: today,
      month_key: today.slice(0, 7),
      payment_method,
      paid_at: new Date().toISOString(),
      by: session.name || '',
    };
    const stockUpdates = lines
      .map((l) => ({ l, p: products.find((x) => x.id === l.product_id) }))
      .filter(({ p }) => p && p.stock !== null && p.stock !== undefined)
      .map(({ l, p }) => ({ ...p, stock: Number(p.stock) - Number(l.qty) }));
    setStore((prev) => ({
      ...prev,
      payments: [payment, ...(prev.payments || [])],
      products: (prev.products || []).map((p) => stockUpdates.find((u) => u.id === p.id) || p),
    }));
    if (REAL_AUTH && db) {
      await commitInChunks([
        (b) => b.set(doc(db, 'academies', aid, 'payments', payment.id), payment),
        ...stockUpdates.map((u) => (b) => b.update(doc(db, 'academies', aid, 'products', u.id), { stock: increment(-Number(lines.find((l) => l.product_id === u.id).qty)) })),
      ]).catch(syncFailed);
    }
    showToast(`Venda de ${formatBRL(total)} registrada no caixa.`);
    return payment;
  };

  // ---------- Cupons ----------
  const saveCoupon = async (c) => {
    const aid = staffOnly();
    const code = normalizeCouponCode(c.code);
    if (code.length < 3) throw new Error('O código precisa ter pelo menos 3 letras ou números.');
    if ((store?.coupons || []).some((x) => x.id !== c.id && normalizeCouponCode(x.code) === code)) throw new Error('Já existe um cupom com esse código.');
    const item = {
      id: c.id || `cpn_${Date.now()}`,
      academy_id: aid,
      code,
      kind: c.kind === 'amount' ? 'amount' : 'percent',
      value: Math.max(0, Number(c.value) || 0),
      max_uses: Math.max(0, Math.floor(Number(c.max_uses) || 0)),
      uses: Number(c.uses || 0),
      expires_at: c.expires_at || null,
      active: c.active !== false,
    };
    if (item.kind === 'percent' && item.value > 100) throw new Error('Desconto em % vai até 100.');
    await saveAcademyDoc('coupons', item);
    showToast(`Cupom ${item.code} salvo.`);
    return item;
  };
  const deleteCoupon = async (couponId) => {
    staffOnly();
    const c = (store?.coupons || []).find((x) => x.id === couponId);
    if (c) await deleteAcademyDoc('coupons', c);
  };

  const registerExpense = async ({ title, category, amount, academyId }) => {
    const today = getTodayISO();
    const targetAcademy = academyId || session.academyId || 'acad_olympus';
    const newExpense = {
      id: `exp_${Date.now()}`,
      academy_id: targetAcademy,
      title,
      category: category || 'fixed',
      amount: Number(amount),
      month_key: today.slice(0, 7),
      paid_at: today,
    };

    setStore((prev) => ({
      ...prev,
      expenses: [newExpense, ...prev.expenses],
    }));

    if (firebaseConnected && db) {
      try {
        await setDoc(doc(db, 'academies', targetAcademy, 'expenses', newExpense.id), newExpense);
      } catch (err) {
        syncFailed(err);
      }
    }
    showToast(`Despesa lançada no DRE: ${title}`);
  };

  // importa vários alunos de uma vez (planilha). Não cria o acesso ao app: isso é feito depois, em lote ou na ficha.
  const importStudents = async (items = []) => {
    if (!session || session.role === 'student') throw new Error('Só a equipe da academia pode importar alunos.');
    const academyId = session.academyId;
    if (!academyId) throw new Error('Escolha a academia antes de importar.');
    const now = new Date().toISOString();
    const base = Date.now();
    assertPlanRoom(academyId, items.length);
    const docs = items.map((d, i) => ({
      id: `stu_${base}_${i}`,
      academy_id: academyId,
      name: d.name,
      cpf: d.cpf,
      pin_password: REAL_AUTH ? null : d.cpf.slice(-4),
      phone: d.phone || '',
      birth_date: d.birth_date || null,
      medical_notes: d.medical_notes || '',
      plan_id: d.plan_id,
      plan_name: d.plan_name,
      plan_price: Number(d.plan_price || 0),
      plan_duration_days: Number(d.plan_duration_days || 30),
      due_date: d.due_date,
      workout_request: false,
      created_at: now,
      imported_at: now,
      streak_count: 0,
      last_workout_at: null,
      active: true,
    }));
    if (REAL_AUTH && db) {
      await commitInChunks(docs.map((s) => (b) => b.set(doc(db, 'academies', academyId, 'students', s.id), s)));
    }
    setStore((prev) => ({ ...prev, students: [...docs, ...(prev.students || [])] }));
    logAction('students_import', { academy_id: academyId, count: docs.length }, session);
    showToast(`${docs.length} ${docs.length === 1 ? 'aluno importado' : 'alunos importados'}.`);
    return docs.map((s) => s.id);
  };

  const createStudent = async (payload) => {
    const targetAcademy = payload.academy_id || session?.academyId || 'acad_olympus';
    const plan =
      (store?.plans || []).find((p) => p.id === payload.plan_id) ||
      (store?.plans || [])[0] || {
        id: 'plan_gold',
        name: 'Plano Gold',
        price: 149.9,
        duration_days: 30,
      };
    const cpfClean = cleanCPF(payload.cpf || '');
    const today = getTodayISO();
    const durationDays = Number(plan.duration_days || 30);
    const dueDate = payload.due_date || addDaysISO(today, durationDays);

    assertPlanRoom(targetAcademy, 1);
    const exStudent = cpfClean && (store?.students || []).find((s) => s.academy_id === targetAcademy && s.active === false && cleanCPF(s.cpf) === cpfClean);
    if (exStudent) {
      throw new Error(`Este CPF é de ${exStudent.name}, ex-aluno. Reative em Alunos → Ex-alunos.`);
    }

    // cupom e indicação: conferidos antes de criar qualquer coisa
    const academy = (store?.academies || []).find((a) => a.id === targetAcademy) || {};
    const price = Number(plan.price);
    let couponHit = null;
    if (String(payload.coupon_code || '').trim()) {
      const c = checkCoupon((store?.coupons || []).filter((x) => x.academy_id === targetAcademy), payload.coupon_code, price);
      if (!c.ok) throw new Error(c.reason || 'Cupom inválido.');
      couponHit = c;
    }
    let referrer = null;
    if (String(payload.referral_code || '').trim()) {
      referrer = findByReferralCode((store?.students || []).filter((s) => s.academy_id === targetAcademy), payload.referral_code);
      if (!referrer) throw new Error('Código de indicação não encontrado.');
    }
    const referralOn = academy.referral_active !== false;
    const friendDiscount = referrer && referralOn ? Number(academy.referral_friend_discount || 0) : 0;
    const discount = Math.min(price, Math.round(((couponHit?.discount || 0) + friendDiscount) * 100) / 100);
    const discountReason = [couponHit ? `cupom ${couponHit.coupon.code}` : null, friendDiscount ? `indicação de ${referrer.name.split(' ')[0]}` : null]
      .filter(Boolean)
      .join(' + ');

    const newStudent = {
      id: `stu_${Date.now()}`,
      academy_id: targetAcademy,
      name: payload.name,
      cpf: cpfClean,
      pin_password: cpfClean.length >= 4 ? cpfClean.slice(-4) : '1234',
      phone: payload.phone,
      birth_date: payload.birth_date || '1998-01-01',
      medical_notes: payload.medical_notes || 'Sem restrições relatadas na anamnese.',
      plan_id: plan.id,
      plan_name: plan.name,
      plan_price: Number(plan.price),
      plan_duration_days: durationDays,
      due_date: dueDate,
      workout_request: true,
      created_at: new Date().toISOString(),
      streak_count: 0,
      last_workout_at: new Date().toISOString(),
      active: true,
      ...(couponHit ? { coupon_code: couponHit.coupon.code } : {}),
      ...(referrer ? { referred_by: referrer.id, referred_by_name: referrer.name } : {}),
      // desconto ainda não usado vai para a próxima mensalidade
      ...(discount > 0 && !payload.first_payment_received ? { next_discount: discount, next_discount_reason: discountReason } : {}),
    };

    // login real: o aluno já sai com acesso ao app (PIN aleatório de 6 dígitos)
    if (REAL_AUTH) {
      const access = await createStudentAccessReal(newStudent);
      newStudent.auth_uid = access.uid;
      newStudent.pin_password = access.pin;
    }

    let initialPayment = null;
    if (payload.first_payment_received) {
      initialPayment = {
        id: `pay_${Date.now()}`,
        academy_id: targetAcademy,
        student_id: newStudent.id,
        student_name: newStudent.name,
        description: `Matrícula + 1ª Mensalidade (${plan.name}) - ${newStudent.name}${discount ? ` (desconto: ${discountReason})` : ''}`,
        amount: Math.max(0, Math.round((price - discount) * 100) / 100),
        ...(discount ? { discount, discount_reason: discountReason } : {}),
        reference_due_date: dueDate,
        month_key: today.slice(0, 7),
        payment_method: payload.payment_method || 'pix',
        paid_at: new Date().toISOString(),
      };
    }

    // quem indicou ganha crédito na próxima mensalidade
    const reward = referrer && referralOn ? Number(academy.referral_reward || 0) : 0;
    const referrerPatch = referrer
      ? {
          referral_count: Number(referrer.referral_count || 0) + 1,
          ...(reward > 0
            ? {
                next_discount: Math.round((Number(referrer.next_discount || 0) + reward) * 100) / 100,
                next_discount_reason: [referrer.next_discount_reason, `indicou ${newStudent.name.split(' ')[0]}`].filter(Boolean).join(' + '),
              }
            : {}),
        }
      : null;

    setStore((prev) => ({
      ...prev,
      students: [newStudent, ...(prev.students || []).map((s) => (referrer && s.id === referrer.id ? { ...s, ...referrerPatch } : s))],
      payments: initialPayment ? [initialPayment, ...(prev.payments || [])] : (prev.payments || []),
      coupons: couponHit
        ? (prev.coupons || []).map((c) => (c.id === couponHit.coupon.id ? { ...c, uses: Number(c.uses || 0) + 1 } : c))
        : prev.coupons,
    }));

    if (firebaseConnected && db) {
      try {
        await setDoc(doc(db, 'academies', targetAcademy, 'students', newStudent.id), newStudent);
        if (initialPayment) {
          await setDoc(doc(db, 'academies', targetAcademy, 'payments', initialPayment.id), initialPayment);
        }
        if (referrerPatch) await updateDoc(doc(db, 'academies', targetAcademy, 'students', referrer.id), referrerPatch);
        if (couponHit) await updateDoc(doc(db, 'academies', targetAcademy, 'coupons', couponHit.coupon.id), { uses: increment(1) });
      } catch (err) {
        syncFailed(err);
      }
    }
    showToast(
      REAL_AUTH
        ? `${newStudent.name} matriculado. PIN do app: ${newStudent.pin_password}`
        : `Aluno ${newStudent.name} matriculado com sucesso.`
    );
    return newStudent;
  };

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

  const resetDemoData = () => {
    if (!IS_DEMO) return;
    const seed = buildInitialSeedData();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    setStore(seed);
    showToast('Base de dados Olímpica restaurada para o estado inicial.');
  };

  return (
    <HeraclesContext.Provider
      value={{
        store,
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

