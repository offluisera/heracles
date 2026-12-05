// Acesso do aluno ao app, feito no servidor (Admin SDK) para o PIN não ficar guardado no Firestore.
//  POST /api/students/pin           {academyId, studentId} -> gera PIN novo e devolve UMA vez
//  POST /api/students/delete-login  {academyId, studentId} -> apaga a conta de login (LGPD)
// Quem chama manda "Authorization: Bearer <ID token do Firebase>". Permissões iguais às do firestore.rules.
import { randomInt } from 'node:crypto';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue } from 'firebase-admin/firestore';
import { db, logAction, log } from './core.js';

const auth = getAuth();
const STUDENT_EMAIL_DOMAIN = 'aluno.heracles.app';

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function caller(req) {
  const m = /^Bearer (.+)$/.exec(req.headers.authorization || '');
  if (!m) throw new HttpError(401, 'Faça login de novo.');
  let token;
  try {
    token = await auth.verifyIdToken(m[1], true); // true: recusa token de conta desativada/revogada
  } catch {
    throw new HttpError(401, 'Sessão expirada. Entre de novo.');
  }
  const snap = await db.collection('users').doc(token.uid).get();
  const p = snap.data();
  if (!p || p.active === false) throw new HttpError(403, 'Acesso desativado.');
  return { ...p, uid: token.uid, name: p.name || token.email || 'Equipe' };
}

const inAcademy = (p, id) => p.academy_id === id || (Array.isArray(p.academy_ids) && p.academy_ids.includes(id));

// mesma regra do update de students no firestore.rules
function canManage(p, academyId, student) {
  if (p.role === 'super_admin') return true;
  if (!inAcademy(p, academyId)) return false;
  if (p.role === 'gym_admin') return true;
  return p.role === 'instructor' && student.instructor_id === p.uid;
}

// Carrega o aluno e a conta de login dele, conferindo que a conta é MESMO desse aluno.
// Sem isso, quem edita a ficha poderia trocar o auth_uid pelo uid de outra pessoa (ex.: o master)
// e usar o "Novo PIN" para mudar a senha dela.
async function loadStudentLogin(p, academyId, studentId) {
  if (typeof academyId !== 'string' || typeof studentId !== 'string' || !academyId || !studentId)
    throw new HttpError(400, 'Dados incompletos.');
  const ref = db.collection('academies').doc(academyId).collection('students').doc(studentId);
  const snap = await ref.get();
  if (!snap.exists) throw new HttpError(404, 'Aluno não encontrado.');
  const student = snap.data();
  if (!canManage(p, academyId, student)) throw new HttpError(403, 'Você não pode mexer neste aluno.');
  const uid = student.auth_uid;
  if (!uid) return { ref, student, uid: null };

  const prof = (await db.collection('users').doc(uid).get()).data();
  let user = null;
  try {
    user = await auth.getUser(uid);
  } catch (err) {
    if (err?.code !== 'auth/user-not-found') throw err;
  }
  const ok =
    prof?.role === 'student' &&
    prof.academy_id === academyId &&
    prof.student_id === studentId &&
    (!user || String(user.email || '').endsWith(`@${STUDENT_EMAIL_DOMAIN}`));
  if (!ok) {
    log('acesso de aluno recusado: auth_uid não confere', academyId, studentId, 'por', p.uid);
    await logAction('student_login_mismatch', { academy_id: academyId, student_id: studentId, actor_id: p.uid, actor_name: p.name });
    throw new HttpError(409, 'O acesso deste aluno está inconsistente. Fale com o suporte.');
  }
  return { ref, student, uid, user };
}

export async function resetPin(req, body) {
  const p = await caller(req);
  const { ref, student, uid, user } = await loadStudentLogin(p, body.academyId, body.studentId);
  if (!uid || !user) throw new HttpError(409, 'Este aluno ainda não tem acesso ao app.');
  const pin = String(randomInt(0, 1_000_000)).padStart(6, '0');
  await auth.updateUser(uid, { password: pin });
  // revoga sessões abertas com o PIN antigo
  await auth.revokeRefreshTokens(uid);
  await ref.update({ pin_password: FieldValue.delete() });
  await logAction('student_pin_reset', {
    academy_id: body.academyId,
    student_id: body.studentId,
    student_name: student.name,
    actor_id: p.uid,
    actor_name: p.name,
  });
  return { pin };
}

export async function deleteLogin(req, body) {
  const p = await caller(req);
  if (!(p.role === 'super_admin' || (p.role === 'gym_admin' && inAcademy(p, body.academyId))))
    throw new HttpError(403, 'Só a direção pode excluir dados de aluno.');
  const { uid, user } = await loadStudentLogin(p, body.academyId, body.studentId);
  if (!uid) return { deleted: false };
  if (user) await auth.deleteUser(uid);
  await db.collection('users').doc(uid).delete();
  await logAction('student_login_deleted', { academy_id: body.academyId, student_id: body.studentId, actor_id: p.uid, actor_name: p.name });
  return { deleted: true };
}
