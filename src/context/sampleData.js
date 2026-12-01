// Gravações em lote no Firestore: catálogo padrão e conjunto de exemplo do painel master.
import { collection, doc, getDocs, limit, query, writeBatch } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { loadSeedModule } from '../lib/demoSeed';

// grava em lotes de até 450 operações
export async function commitInChunks(ops) {
  for (let i = 0; i < ops.length; i += 450) {
    const batch = writeBatch(db);
    ops.slice(i, i + 450).forEach((op) => op(batch));
    await batch.commit();
  }
}

// catálogo padrão (exercícios e fichas modelo) na primeira vez que o master entra
export async function seedCatalogIfEmpty() {
  const snap = await getDocs(query(collection(db, 'catalog_exercises'), limit(1)));
  if (!snap.empty) return;
  const seed = (await loadSeedModule()).buildInitialSeedData();
  const ops = [];
  seed.exercises_catalog.forEach((ex) => ops.push((b) => b.set(doc(db, 'catalog_exercises', ex.id), ex)));
  seed.workout_sheets
    .filter((w) => w.is_template)
    .forEach((tpl) => ops.push((b) => b.set(doc(db, 'catalog_templates', tpl.id), { ...tpl, academy_id: null })));
  await commitInChunks(ops);
}

export async function writeSampleData() {
  const seed = (await loadSeedModule()).buildInitialSeedData();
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
