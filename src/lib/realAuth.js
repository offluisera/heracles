// src/lib/realAuth.js
// Login real com Firebase Auth. Liga quando VITE_DEMO_MODE=false e o Firebase está configurado.
// No modo demonstração (padrão local) o app continua com o login de exemplo.
//
// Funciona no plano Spark (sem Cloud Functions):
//  - O perfil (role, academia, ativo) fica em users/{uid} no Firestore. As regras leem esse documento.
//  - O master cria contas pelo navegador com um "app secundário", sem sair da própria sessão.
//  - Aluno: conta interna `<cpf>@aluno.heracles.app`, senha = PIN de 6 dígitos.
//    O PIN não fica no Firestore: a recepção gera outro pelo servidor da VPS (server/src/students.js).
// Quando o projeto for para o Blaze, as Functions em functions/ continuam gravando o mesmo users/{uid}.
import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  onIdTokenChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updatePassword,
  updateProfile,
  signOut,
  sendPasswordResetEmail,
  verifyPasswordResetCode,
  confirmPasswordReset,
  applyActionCode,
  reauthenticateWithCredential,
  EmailAuthProvider,
} from 'firebase/auth';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { auth, db, firebaseConfig, isFirebaseConfigured } from './firebase';
import { IS_DEMO } from './env';
import { cleanCPF } from '../utils/formatters';

export const REAL_AUTH = !IS_DEMO && isFirebaseConfigured && Boolean(auth);

export const STUDENT_EMAIL_DOMAIN = 'aluno.heracles.app';
export const studentEmail = (cpf) => `${cleanCPF(cpf)}@${STUDENT_EMAIL_DOMAIN}`;
export const PIN_LENGTH = 6;
export const genPin = () => {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 10 ** PIN_LENGTH;
  return String(n).padStart(PIN_LENGTH, '0');
};

const AUTH_ERRORS = {
  'auth/invalid-credential': 'E-mail ou senha incorretos.',
  'auth/invalid-login-credentials': 'E-mail ou senha incorretos.',
  'auth/wrong-password': 'E-mail ou senha incorretos.',
  'auth/user-not-found': 'E-mail ou senha incorretos.',
  'auth/invalid-email': 'E-mail inválido.',
  'auth/user-disabled': 'Este acesso está desativado. Fale com o administrador.',
  'auth/too-many-requests': 'Muitas tentativas. Espere alguns minutos e tente de novo.',
  'auth/network-request-failed': 'Sem conexão. Verifique a internet.',
  'auth/email-already-in-use': 'Esse e-mail já tem uma conta. Reative o acesso em vez de criar outro.',
  'auth/weak-password': 'Senha fraca: use pelo menos 6 caracteres.',
  'auth/operation-not-allowed': 'Login por e-mail/senha não está ativado no Firebase.',
  'auth/expired-action-code': 'Este link expirou. Peça um novo em "Esqueci minha senha".',
  'auth/invalid-action-code': 'Este link não vale mais (já foi usado ou é antigo). Peça um novo.',
};
export const authMessage = (err, fallback = 'Não foi possível entrar agora.') =>
  AUTH_ERRORS[err?.code] || err?.message || fallback;

export async function signInStaff(email, password) {
  try {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  } catch (err) {
    throw new Error(authMessage(err));
  }
}

export async function signInStudent(cpf, pin) {
  if (cleanCPF(cpf).length !== 11) throw new Error('Digite os 11 números do CPF.');
  try {
    await signInWithEmailAndPassword(auth, studentEmail(cpf), String(pin || '').trim());
  } catch (err) {
    const msg = ['auth/invalid-credential', 'auth/invalid-login-credentials', 'auth/wrong-password', 'auth/user-not-found'].includes(err?.code)
      ? 'CPF ou PIN incorretos. Peça o PIN na recepção.'
      : authMessage(err);
    throw new Error(msg);
  }
}

export const signOutAll = () => (auth ? signOut(auth) : Promise.resolve());

// PIN fraco: tudo igual (000000) ou sequência (123456 / 654321)
export function weakPinReason(pin) {
  if (!new RegExp(`^\\d{${PIN_LENGTH}}$`).test(pin)) return `O PIN precisa ter ${PIN_LENGTH} números.`;
  if (/^(\d)\1+$/.test(pin)) return 'Evite números todos iguais.';
  const seq = '01234567890';
  if (seq.includes(pin) || seq.split('').reverse().join('').includes(pin)) return 'Evite sequências como 123456.';
  return '';
}

// O próprio aluno troca o PIN: confirma o PIN atual e grava o novo
export async function changeOwnPin(currentPin, nextPin) {
  const user = auth?.currentUser;
  if (!user?.email) throw new Error('Entre de novo para trocar o PIN.');
  try {
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, currentPin));
  } catch (err) {
    const code = err?.code || '';
    if (/invalid-credential|wrong-password|invalid-login/.test(code)) throw new Error('PIN atual incorreto.');
    throw new Error(authMessage(err, 'Não foi possível confirmar o PIN atual.'));
  }
  await updatePassword(user, nextPin);
}

// "Esqueci minha senha": o worker manda o e-mail do HERACLES (link para /auth/acao).
// Se o worker não tem e-mail configurado ou não responde, usa o e-mail padrão do Firebase.
export async function requestPasswordReset(email) {
  const clean = email.trim();
  try {
    const res = await fetch('/api/auth/reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: clean }),
    });
    const data = await res.json();
    if (res.ok && data.ok) return;
  } catch {
    /* sem worker: segue para o Firebase */
  }
  await sendPasswordResetEmail(auth, clean, { url: `${window.location.origin}/login` });
}

// página /auth/acao: confere o código do link e grava a senha nova
export async function checkResetCode(code) {
  try {
    return await verifyPasswordResetCode(auth, code);
  } catch (err) {
    throw new Error(authMessage(err, 'Link inválido.'));
  }
}

export async function finishPasswordReset(code, password) {
  try {
    await confirmPasswordReset(auth, code, password);
  } catch (err) {
    throw new Error(authMessage(err, 'Não foi possível trocar a senha.'));
  }
}

export async function confirmEmailLink(code) {
  try {
    await applyActionCode(auth, code);
  } catch (err) {
    throw new Error(authMessage(err, 'Link inválido.'));
  }
}

// ---------- app secundário: cria contas sem derrubar a sessão de quem está logado ----------
function secondaryAuth() {
  const name = 'heracles-secondary';
  const existing = getApps().find((a) => a.name === name);
  return getAuth(existing || initializeApp(firebaseConfig, name));
}

// cria a conta no Auth e devolve o uid (a sessão principal não muda)
export async function createAuthAccount(email, password, displayName) {
  const sec = secondaryAuth();
  try {
    const cred = await createUserWithEmailAndPassword(sec, email.trim().toLowerCase(), password);
    if (displayName) await updateProfile(cred.user, { displayName }).catch(() => {});
    return cred.user.uid;
  } catch (err) {
    throw new Error(authMessage(err, 'Não foi possível criar o acesso.'));
  } finally {
    await signOut(sec).catch(() => {});
  }
}

// "Novo PIN" e apagar o login do aluno (LGPD) ficam no servidor: src/lib/serverApi.js -> server/src/students.js

// Observa o login e monta a sessão do app a partir de users/{uid}
export function watchAuth(onSession) {
  if (!REAL_AUTH) return () => {};
  return onIdTokenChanged(auth, async (user) => {
    if (!user) return onSession(null);
    let profile = null;
    try {
      const snap = await getDoc(doc(db, 'users', user.uid));
      profile = snap.exists() ? snap.data() : null;
    } catch {
      profile = null;
    }
    if (!profile?.role) {
      // conta sem perfil (criada fora do painel ou removida): não entra
      await signOut(auth);
      return onSession(null, 'Conta sem perfil de acesso. Fale com o administrador.');
    }
    if (profile.active === false) {
      await signOut(auth);
      return onSession(null, 'Este acesso está desativado. Fale com o administrador.');
    }
    onSession({
      role: profile.role,
      userId: user.uid,
      academyId: profile.academy_id || null,
      // dono com mais de uma unidade (plano Olympus)
      academyIds: [...new Set([profile.academy_id, ...(profile.academy_ids || [])].filter(Boolean))],
      studentId: profile.role === 'student' ? profile.student_id || null : null,
      name: profile.name || user.displayName || user.email || 'Usuário',
      email: user.email,
      expiresAt: Date.now() + 12 * 60 * 60 * 1000, // o SDK renova sozinho
      real: true,
      termsVersion: profile.terms_version || null,
    });
    // último acesso da equipe (alimenta a "Saúde das academias" do master). No máximo 1 gravação a cada 6 h.
    if (profile.role !== 'student') {
      const last = Date.parse(profile.last_login_at || '') || 0;
      if (Date.now() - last > 6 * 60 * 60 * 1000) {
        updateDoc(doc(db, 'users', user.uid), { last_login_at: new Date().toISOString() }).catch(() => {});
      }
    }
  });
}
