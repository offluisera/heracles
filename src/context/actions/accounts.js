// Login, sessão, equipe, acesso do aluno e "Entrar como".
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

export function createAccountActions(c) {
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
  } = c;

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
      academyIds: user.role === 'super_admin' ? [] : [...new Set([user.academy_id, ...(user.academy_ids || [])].filter(Boolean))],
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
    if (!session) return;
    // dono com várias unidades troca entre as dele
    if (session.role !== 'super_admin') {
      if (!(session.academyIds || []).includes(academyId) || session.academyId === academyId) return;
      setSession((prev) => ({ ...prev, academyId }));
      const unit = (store?.academies || []).find((a) => a.id === academyId);
      showToast(`Unidade: ${unit?.name || academyId}`);
      return;
    }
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

  return {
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
  };
}
