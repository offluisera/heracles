// Contas da equipe (Firebase Auth + custom claims) e login do aluno por CPF + PIN.
// O perfil (role) e a academia (academy_id) vão no token: é o que as regras do Firestore leem.
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { db, auth, REGION, logAction, requireMaster, ROLES_STAFF } from './lib/core.js';

const opts = { region: REGION, enforceAppCheck: false };

const cleanEmail = (e) => String(e || '').trim().toLowerCase();
const tempPassword = () => randomBytes(9).toString('base64url'); // 12 caracteres

function assertRole(role, academyId) {
  if (!ROLES_STAFF.includes(role)) throw new HttpsError('invalid-argument', 'Perfil inválido.');
  if (role !== 'super_admin' && !academyId) throw new HttpsError('invalid-argument', 'Escolha a academia.');
}

async function setProfile(uid, { name, email, role, academy_id, active = true }) {
  const claims = { role, academy_id: role === 'super_admin' ? null : academy_id };
  await auth.setCustomUserClaims(uid, claims);
  await db.collection('users').doc(uid).set(
    { id: uid, name, email, role, academy_id: claims.academy_id, active, updated_at: new Date().toISOString() },
    { merge: true }
  );
}

// ---------- equipe (só master) ----------

export const createStaffUser = onCall(opts, async (request) => {
  const actor = requireMaster(request);
  const { name, email, role, academy_id } = request.data || {};
  assertRole(role, academy_id);
  if (!String(name || '').trim()) throw new HttpsError('invalid-argument', 'Informe o nome.');

  const password = tempPassword();
  let user;
  try {
    user = await auth.createUser({ email: cleanEmail(email), password, displayName: String(name).trim() });
  } catch (err) {
    if (err.code === 'auth/email-already-exists') throw new HttpsError('already-exists', 'Já existe um acesso com este e-mail.');
    throw new HttpsError('internal', 'Não foi possível criar o acesso.');
  }
  await setProfile(user.uid, { name: String(name).trim(), email: cleanEmail(email), role, academy_id });
  await logAction('staff_create', { target_id: user.uid, target_name: name, role }, actor);
  // senha provisória volta uma vez para o master repassar
  return { uid: user.uid, password };
});

export const updateStaffUser = onCall(opts, async (request) => {
  const actor = requireMaster(request);
  const { uid, name, email, role, academy_id, active, resetPassword } = request.data || {};
  if (!uid) throw new HttpsError('invalid-argument', 'Usuário não informado.');
  const current = (await db.collection('users').doc(uid).get()).data();
  if (!current) throw new HttpsError('not-found', 'Usuário não encontrado.');

  const next = {
    name: name ?? current.name,
    email: email ? cleanEmail(email) : current.email,
    role: role ?? current.role,
    academy_id: academy_id ?? current.academy_id,
    active: active ?? current.active,
  };
  assertRole(next.role, next.academy_id);

  // não deixa o sistema sem master ativo
  if (current.role === 'super_admin' && (next.role !== 'super_admin' || next.active === false)) {
    const masters = await db.collection('users').where('role', '==', 'super_admin').where('active', '==', true).get();
    if (masters.size <= 1) throw new HttpsError('failed-precondition', 'Precisa existir pelo menos 1 master ativo.');
  }

  const authPatch = { displayName: next.name, email: next.email, disabled: next.active === false };
  let password;
  if (resetPassword) {
    password = tempPassword();
    authPatch.password = password;
  }
  await auth.updateUser(uid, authPatch);
  await setProfile(uid, next);
  // desativar ou trocar perfil derruba as sessões abertas
  if (next.active === false || next.role !== current.role || resetPassword) await auth.revokeRefreshTokens(uid);

  const action = resetPassword
    ? 'staff_password_reset'
    : active === false
    ? 'staff_disable'
    : active === true && current.active === false
    ? 'staff_enable'
    : 'staff_update';
  await logAction(action, { target_id: uid, target_name: next.name }, actor);
  return { ok: true, password };
});

export const deleteStaffUser = onCall(opts, async (request) => {
  const actor = requireMaster(request);
  const { uid } = request.data || {};
  const snap = await db.collection('users').doc(uid).get();
  if (!snap.exists) throw new HttpsError('not-found', 'Usuário não encontrado.');
  if (snap.data().role === 'super_admin') throw new HttpsError('failed-precondition', 'Master não pode ser removido; desative.');
  await auth.deleteUser(uid).catch(() => {});
  await snap.ref.delete();
  await logAction('staff_delete', { target_id: uid, target_name: snap.data().name }, actor);
  return { ok: true };
});

// ---------- aluno: CPF + PIN -> token próprio ----------

const MAX_FAILS = 5;
const LOCK_MIN = 15;
const hashCpf = (cpf) => createHash('sha256').update(`heracles:${cpf}`).digest('hex');

// PIN guardado com scrypt (pin_hash = "salt:hash"). Aceita pin_password antigo só para migrar.
export function hashPin(pin) {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(String(pin), salt, 32).toString('hex')}`;
}
function checkPin(pin, student) {
  if (student.pin_hash) {
    const [salt, hex] = student.pin_hash.split(':');
    const a = Buffer.from(hex, 'hex');
    const b = scryptSync(String(pin), salt, 32);
    return a.length === b.length && timingSafeEqual(a, b);
  }
  const legacy = student.pin_password || String(student.cpf || '').replace(/\D/g, '').slice(-4);
  return String(pin) === String(legacy);
}

export const studentLogin = onCall(opts, async (request) => {
  const cpf = String(request.data?.cpf || '').replace(/\D/g, '');
  const pin = String(request.data?.pin || '').replace(/\D/g, '');
  if (cpf.length !== 11 || pin.length < 4) throw new HttpsError('invalid-argument', 'CPF ou PIN inválido.');

  // trava depois de 5 erros seguidos (15 min), por CPF
  const lockRef = db.collection('login_attempts').doc(hashCpf(cpf));
  const lock = (await lockRef.get()).data();
  if (lock?.locked_until && lock.locked_until > Date.now()) {
    throw new HttpsError('resource-exhausted', `Muitas tentativas. Tente de novo em ${LOCK_MIN} minutos.`);
  }

  const found = await db.collectionGroup('students').where('cpf', '==', cpf).limit(1).get();
  const doc = found.docs[0];
  if (!doc || !checkPin(pin, doc.data())) {
    const fails = (lock?.fails || 0) + 1;
    await lockRef.set({ fails, locked_until: fails >= MAX_FAILS ? Date.now() + LOCK_MIN * 60000 : null }, { merge: true });
    throw new HttpsError('unauthenticated', 'CPF ou PIN incorretos.');
  }
  await lockRef.delete().catch(() => {});

  const student = doc.data();
  const academyId = doc.ref.parent.parent.id;
  // migra o PIN antigo (texto) para hash na primeira entrada
  if (!student.pin_hash) await doc.ref.update({ pin_hash: hashPin(pin), pin_password: null });

  // uid do aluno = id do documento (as regras comparam request.auth.uid com studentId)
  const token = await auth.createCustomToken(doc.id, { role: 'student', academy_id: academyId });
  return { token, name: student.name };
});
