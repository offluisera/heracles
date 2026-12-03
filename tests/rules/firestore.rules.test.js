// Testes das regras do Firestore. Rodam no emulador: npm run test:rules
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';

let env;

const USERS = {
  master: { role: 'super_admin', academy_id: null },
  director: { role: 'gym_admin', academy_id: 'acad_a' },
  coach: { role: 'instructor', academy_id: 'acad_a' },
  student1: { role: 'student', academy_id: 'acad_a', student_id: 'stu_1' },
  otherDirector: { role: 'gym_admin', academy_id: 'acad_b' },
};

const as = (uid) => env.authenticatedContext(uid).firestore();
const anon = () => env.unauthenticatedContext().firestore();

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-heracles',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  });
});

afterAll(async () => {
  await env?.cleanup();
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    for (const [uid, data] of Object.entries(USERS)) await setDoc(doc(db, 'users', uid), { id: uid, ...data });
    await setDoc(doc(db, 'cms', 'main'), { title: 'HERACLES' });
    await setDoc(doc(db, 'academies', 'acad_a'), { name: 'A', monthly_fee: 249, pix_key: 'a@pix' });
    await setDoc(doc(db, 'academies', 'acad_b'), { name: 'B', monthly_fee: 249, pix_key: 'b@pix' });
    await setDoc(doc(db, 'academies', 'acad_a', 'students', 'stu_1'), { id: 'stu_1', name: 'Ana', due_date: '2026-12-01', streak_count: 3, instructor_id: 'coach' });
    await setDoc(doc(db, 'academies', 'acad_a', 'students', 'stu_2'), { id: 'stu_2', name: 'Bia', due_date: '2026-12-01', streak_count: 0, instructor_id: 'outro' });
    await setDoc(doc(db, 'academies', 'acad_a', 'payments', 'pay_1'), { student_id: 'stu_1', amount: 149.9 });
  });
});

describe('site público', () => {
  it('visitante lê os textos do site', async () => {
    await assertSucceeds(getDoc(doc(anon(), 'cms', 'main')));
  });
  it('visitante não lê academias', async () => {
    await assertFails(getDoc(doc(anon(), 'academies', 'acad_a')));
  });
  it('visitante cria pedido de demonstração só com os campos permitidos', async () => {
    const lead = { id: 'lead_1', name: 'Carla', gym_name: 'Força', city_state: 'Campinas/SP', students_count: '150', phone: '19987654321', plan_interest: 'Titan', status: 'new', created_at: '2026-11-29T10:00:00Z' };
    await assertSucceeds(setDoc(doc(anon(), 'leads', 'lead_1'), lead));
    await assertFails(setDoc(doc(anon(), 'leads', 'lead_2'), { ...lead, id: 'lead_2', admin: true }));
    await assertFails(setDoc(doc(anon(), 'leads', 'lead_3'), { ...lead, id: 'lead_3', status: 'won' }));
  });
});

describe('separação entre academias', () => {
  it('diretor não lê outra academia', async () => {
    await assertSucceeds(getDoc(doc(as('director'), 'academies', 'acad_a')));
    await assertFails(getDoc(doc(as('director'), 'academies', 'acad_b')));
    await assertFails(getDoc(doc(as('otherDirector'), 'academies', 'acad_a', 'students', 'stu_1')));
  });
  it('diretor não muda valor da licença', async () => {
    await assertSucceeds(updateDoc(doc(as('director'), 'academies', 'acad_a'), { name: 'A+' }));
    await assertFails(updateDoc(doc(as('director'), 'academies', 'acad_a'), { monthly_fee: 1 }));
  });
  it('equipe não dá acesso a outra unidade para um aluno', async () => {
    const profile = { id: 'stu_new', role: 'student', academy_id: 'acad_a', student_id: 'stu_2' };
    await assertSucceeds(setDoc(doc(as('director'), 'users', 'stu_new'), profile));
    await assertFails(setDoc(doc(as('director'), 'users', 'stu_evil'), { ...profile, id: 'stu_evil', academy_ids: ['acad_b'] }));
    await assertFails(updateDoc(doc(as('director'), 'users', 'student1'), { academy_ids: ['acad_b'] }));
  });
  it('equipe não promove aluno a diretor', async () => {
    await assertFails(updateDoc(doc(as('director'), 'users', 'student1'), { role: 'gym_admin' }));
  });
});

describe('professor', () => {
  it('vê só os próprios alunos', async () => {
    await assertSucceeds(getDoc(doc(as('coach'), 'academies', 'acad_a', 'students', 'stu_1')));
    await assertFails(getDoc(doc(as('coach'), 'academies', 'acad_a', 'students', 'stu_2')));
  });
  it('muda só os próprios alunos', async () => {
    await assertSucceeds(updateDoc(doc(as('coach'), 'academies', 'acad_a', 'students', 'stu_1'), { workout_request: false }));
    await assertFails(updateDoc(doc(as('coach'), 'academies', 'acad_a', 'students', 'stu_2'), { workout_request: false }));
    await assertFails(updateDoc(doc(as('coach'), 'academies', 'acad_a', 'students', 'stu_1'), { instructor_id: 'outro' }));
  });
  it('não mexe nos planos', async () => {
    await assertFails(setDoc(doc(as('coach'), 'academies', 'acad_a', 'plans', 'p1'), { name: 'X', price: 1 }));
    await assertSucceeds(setDoc(doc(as('director'), 'academies', 'acad_a', 'plans', 'p1'), { name: 'X', price: 1 }));
  });
  it('não vê o financeiro', async () => {
    await assertFails(getDoc(doc(as('coach'), 'academies', 'acad_a', 'payments', 'pay_1')));
    await assertSucceeds(getDoc(doc(as('director'), 'academies', 'acad_a', 'payments', 'pay_1')));
  });
});

describe('aluno', () => {
  it('lê a própria ficha e não a dos outros', async () => {
    await assertSucceeds(getDoc(doc(as('student1'), 'academies', 'acad_a', 'students', 'stu_1')));
    await assertFails(getDoc(doc(as('student1'), 'academies', 'acad_a', 'students', 'stu_2')));
  });
  it('não muda o próprio vencimento', async () => {
    await assertFails(updateDoc(doc(as('student1'), 'academies', 'acad_a', 'students', 'stu_1'), { due_date: '2030-01-01' }));
  });
  it('ofensiva sobe de 1 em 1', async () => {
    const ref = doc(as('student1'), 'academies', 'acad_a', 'students', 'stu_1');
    await assertSucceeds(updateDoc(ref, { streak_count: 4 }));
    await assertFails(updateDoc(ref, { streak_count: 40 }));
  });
  it('lê os próprios pagamentos', async () => {
    await assertSucceeds(getDoc(doc(as('student1'), 'academies', 'acad_a', 'payments', 'pay_1')));
  });
  it('não se dá papel de master', async () => {
    await assertFails(updateDoc(doc(as('student1'), 'users', 'student1'), { role: 'super_admin' }));
    await assertSucceeds(updateDoc(doc(as('student1'), 'users', 'student1'), { last_login_at: '2026-11-29T10:00:00Z' }));
  });
});

describe('PIN do aluno', () => {
  it('ninguém grava o PIN na ficha (ele vive só no Firebase Auth)', async () => {
    const ref = (uid) => doc(as(uid), 'academies', 'acad_a', 'students', 'stu_1');
    await assertFails(updateDoc(ref('director'), { pin_password: '123456' }));
    await assertFails(updateDoc(ref('coach'), { pin_password: '123456' }));
    await assertFails(updateDoc(ref('student1'), { pin_password: '123456' }));
    await assertFails(setDoc(doc(as('director'), 'academies', 'acad_a', 'students', 'stu_9'), { id: 'stu_9', name: 'Caio', pin_password: '123456' }));
    // apagar (null) continua valendo: é o que a exclusão LGPD faz
    await assertSucceeds(updateDoc(ref('director'), { pin_password: null }));
  });
});
