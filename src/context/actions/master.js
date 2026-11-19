// Painel master: funil, comunicados, status, site, academias, catálogo, backup e dados de exemplo.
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

export function createMasterActions(c) {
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
    saveStudentWorkoutSheet,
    updateExerciseWeightInline,
    finishStudentWorkout,
    requestWorkoutSheetChange,
    addStudentAssessment,
  } = c;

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
    const nowIso = new Date().toISOString();
    // suspensa = saiu (conta no churn); voltou a ativa = limpa a saída
    const patch = { status: newStatus, status_changed_at: nowIso, churned_at: newStatus === 'suspended' ? nowIso : null };
    setStore((prev) => ({
      ...prev,
      academies: prev.academies.map((a) =>
        a.id === academyId ? { ...a, ...patch } : a
      ),
    }));
    if (firebaseConnected && db) {
      try {
        await updateDoc(doc(db, 'academies', academyId), patch);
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

  const resetDemoData = () => {
    if (!IS_DEMO) return;
    const seed = buildInitialSeedData();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    setStore(seed);
    showToast('Base de dados Olímpica restaurada para o estado inicial.');
  };

  return {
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
  };
}
