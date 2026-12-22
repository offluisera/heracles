// Testes das regras do Firestore. Rodam no emulador: npm run test:rules
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc, updateDoc } from 'firebase/firestore';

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
    await setDoc(doc(db, 'prospects', 'pr_forca-pouso-alegre-mg'), {
      id: 'pr_forca-pouso-alegre-mg',
      nome: 'Academia Força',
      cidade: 'Pouso Alegre',
      uf: 'MG',
      distancia_km: 12,
      fontes: ['https://instagram.com/forca'],
      status: 'novo',
      notas: '',
      responsavel: '',
      criado_em: '2026-12-20T10:00:00Z',
      criado_por: 'Master',
    });
    await setDoc(doc(db, 'prospect_settings', 'templates'), {
      oferta: '60 dias grátis',
      templates: { primeiro: 'Oi, {academia}!' },
      atualizado_em: '2026-12-20T10:00:00Z',
      atualizado_por: 'Master',
    });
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

describe('prospecção ativa', () => {
  const validProspect = {
    id: 'pr_iron-itajuba-mg',
    nome: 'Iron Fit',
    cidade: 'Itajubá',
    uf: 'MG',
    endereco: 'Av. Principal, 100',
    telefone: '(35) 99999-0000',
    whatsapp: '35999990000',
    instagram: '@ironfit',
    site: '',
    cnpj: '',
    razao_social: 'Iron Fit LTDA',
    tipo: 'independente',
    confianca: 'alta',
    obs: 'Boa estrutura',
    distancia_km: 45,
    fontes: ['https://maps.google.com/?q=iron'],
    status: 'novo',
    notas: '',
    responsavel: '',
    criado_em: '2026-12-20T12:00:00Z',
    criado_por: 'Master',
  };

  it('master lê, cria, atualiza e apaga prospects', async () => {
    const db = as('master');
    await assertSucceeds(getDoc(doc(db, 'prospects', 'pr_forca-pouso-alegre-mg')));
    await assertSucceeds(getDocs(collection(db, 'prospects')));
    await assertSucceeds(setDoc(doc(db, 'prospects', validProspect.id), validProspect));
    await assertSucceeds(
      updateDoc(doc(db, 'prospects', validProspect.id), {
        status: 'contatado',
        contatado_em: '2026-12-20T12:10:00Z',
        contatado_por: 'Master',
        responsavel: 'Master',
        contatos: 1,
        ultimo_modelo: 'primeiro',
        notas: 'Falou com o dono',
        atualizado_em: '2026-12-20T12:10:00Z',
        atualizado_por: 'Master',
      })
    );
    await assertSucceeds(deleteDoc(doc(db, 'prospects', validProspect.id)));
  });

  it('master lê e grava prospect_settings/templates com validação', async () => {
    const db = as('master');
    await assertSucceeds(getDoc(doc(db, 'prospect_settings', 'templates')));
    await assertSucceeds(
      setDoc(
        doc(db, 'prospect_settings', 'templates'),
        {
          oferta: '60 dias grátis com migração',
          templates: { primeiro: 'Oi {academia}', followup: 'Passando de novo', direct: 'Oi no direct' },
          atualizado_em: '2026-12-20T12:20:00Z',
          atualizado_por: 'Master',
        },
        { merge: true }
      )
    );
    await assertFails(setDoc(doc(db, 'prospect_settings', 'templates'), { extra: true }, { merge: true }));
    await assertFails(
      setDoc(doc(db, 'prospect_settings', 'templates'), { templates: { primeiro: 'x'.repeat(4001) } }, { merge: true })
    );
    await assertFails(setDoc(doc(db, 'prospect_settings', 'outro'), { oferta: 'x' }));
  });

  it('bloqueia prospects inválidos (campos extras, status, imutáveis e limites)', async () => {
    const db = as('master');
    await assertFails(setDoc(doc(db, 'prospects', 'pr_extra'), { ...validProspect, id: 'pr_extra', extra: 1 }));
    await assertFails(setDoc(doc(db, 'prospects', 'pr_id_errado'), { ...validProspect, id: 'outro' }));
    await assertFails(setDoc(doc(db, 'prospects', 'pr_status'), { ...validProspect, id: 'pr_status', status: 'invalido' }));
    await assertFails(setDoc(doc(db, 'prospects', 'pr_url'), { ...validProspect, id: 'pr_url', fontes: ['javascript:alert(1)'] }));
    await assertFails(
      updateDoc(doc(db, 'prospects', 'pr_forca-pouso-alegre-mg'), { criado_em: '2020-01-01T00:00:00Z' })
    );
    await assertFails(
      updateDoc(doc(db, 'prospects', 'pr_forca-pouso-alegre-mg'), { notas: 'a'.repeat(1001) })
    );
  });

  it('ninguém além do master lê ou grava prospects e prospect_settings', async () => {
    for (const db of [anon(), as('director'), as('coach'), as('student1')]) {
      await assertFails(getDoc(doc(db, 'prospects', 'pr_forca-pouso-alegre-mg')));
      await assertFails(getDocs(collection(db, 'prospects')));
      await assertFails(setDoc(doc(db, 'prospects', validProspect.id), validProspect));
      await assertFails(updateDoc(doc(db, 'prospects', 'pr_forca-pouso-alegre-mg'), { status: 'contatado' }));
      await assertFails(deleteDoc(doc(db, 'prospects', 'pr_forca-pouso-alegre-mg')));

      await assertFails(getDoc(doc(db, 'prospect_settings', 'templates')));
      await assertFails(setDoc(doc(db, 'prospect_settings', 'templates'), { oferta: 'hack' }, { merge: true }));
      await assertFails(updateDoc(doc(db, 'prospect_settings', 'templates'), { oferta: 'hack' }));
      await assertFails(deleteDoc(doc(db, 'prospect_settings', 'templates')));
    }
  });
});
