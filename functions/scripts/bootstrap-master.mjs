// Cria (ou promove) o PRIMEIRO master no Firebase Auth. Rode uma vez, no seu computador:
//
//   1. Baixe a chave da conta de serviço: Console Firebase > Configurações do projeto >
//      Contas de serviço > "Gerar nova chave privada". Guarde FORA do projeto (nunca no git).
//   2. cd functions
//      set GOOGLE_APPLICATION_CREDENTIALS=C:\caminho\chave.json      (PowerShell: $env:GOOGLE_APPLICATION_CREDENTIALS="C:\caminho\chave.json")
//      node scripts/bootstrap-master.mjs voce@email.com "Seu Nome"
//
// Se o e-mail ainda não existe no Auth, cria com uma senha provisória (mostrada aqui uma vez).
// Depois disso, os outros acessos são criados pelo painel master (Equipe).
import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { randomBytes } from 'node:crypto';

const [email, ...nameParts] = process.argv.slice(2);
const name = nameParts.join(' ') || 'Master';
if (!email) {
  console.error('Uso: node scripts/bootstrap-master.mjs email@exemplo.com "Nome"');
  process.exit(1);
}

initializeApp({ credential: applicationDefault(), projectId: 'heracles-olympic-saas' });
const auth = getAuth();
const db = getFirestore();

let user;
let password = null;
try {
  user = await auth.getUserByEmail(email);
  console.log('Usuário já existe no Auth, vou só dar o perfil de master.');
} catch {
  password = randomBytes(9).toString('base64url');
  user = await auth.createUser({ email, password, displayName: name });
  console.log('Usuário criado no Auth.');
}

await auth.setCustomUserClaims(user.uid, { role: 'super_admin', academy_id: null });
await db.collection('users').doc(user.uid).set(
  { id: user.uid, name, email, role: 'super_admin', academy_id: null, active: true, updated_at: new Date().toISOString() },
  { merge: true }
);
await auth.revokeRefreshTokens(user.uid); // força pegar o token novo com o perfil

console.log(`\nPronto: ${email} agora é master.`);
if (password) console.log(`Senha provisória (troque depois em "Esqueci minha senha"): ${password}`);
