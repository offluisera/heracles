// Master: academias clientes (criar, editar, status, renovar licença, box de prêmios, remover).
// Recebe o contexto (estado + ações já montadas) e devolve as ações desta área.
import { doc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { addDaysISO, diffDaysFromToday, getTodayISO } from '../../utils/formatters';
import { newId } from '../../utils/ids';
import { fromCents, toCents } from '../../utils/money';

export function createSaasActions(c) {
  const { store, setStore, session, firebaseConnected, showToast, logAction, syncFailed } = c;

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
    const acadId = newId('acad');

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
          id: newId('usr'),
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
      id: newId('inv'),
      academy_id: acad.id,
      academy_name: acad.name,
      saas_plan: acad.saas_plan,
      amount: fromCents(toCents(acad.monthly_fee || 249) * months),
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

  return {
    createSaasAcademy,
    updateSaasAcademy,
    updateSaasAcademyStatus,
    renewSaasAcademyLicense,
    undoLicenseRenewal,
    setPrizeBoxStatus,
    deleteSaasAcademy,
  };
}
