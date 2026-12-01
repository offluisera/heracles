// Master: dados de exemplo, catálogo global de exercícios e fichas modelo, backup e reset da demo.
// Recebe o contexto (estado + ações já montadas) e devolve as ações desta área.
import { collection, doc, getDocs, setDoc, deleteDoc, query, where } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { IS_DEMO } from '../../lib/env';
import { REAL_AUTH } from '../../lib/realAuth';
import { buildDemoSeed } from '../../lib/demoSeed';
import { getTodayISO } from '../../utils/formatters';
import { STORAGE_KEY, ACADEMY_SCOPED, missingCatalogItems, sampleIds } from '../shared';
import { newId } from '../../utils/ids';

export function createMasterDataActions(c) {
  const { store, setStore, session, setSession, me, showToast, logAction, syncFailed, commitInChunks, writeSampleData } = c;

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
  // MATRIZ BIOMECÂNICA GLOBAL (CATÁLOGO DE EXERCÍCIOS & TEMPLATES)
  // ==========================================================
  const addCatalogExercise = ({ name, muscle_group }) => {
    if (!name || !name.trim()) return;
    const newEx = {
      id: newId('ex'),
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
      id: newId('tpl'),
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
    const seed = buildDemoSeed();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    setStore(seed);
    showToast('Base de dados Olímpica restaurada para o estado inicial.');
  };

  return {
    loadSampleData,
    clearSampleData,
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
