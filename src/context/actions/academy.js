// Operação da academia: planos, configurações, mensalidades, caixa e ajudantes das coleções da academia.
// Recebe o contexto (estado + ações já montadas) e devolve as ações desta área.
import { doc, setDoc, updateDoc, deleteDoc, runTransaction, writeBatch } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { REAL_AUTH } from '../../lib/realAuth';
import { addDaysISO, diffDaysFromToday, getTodayISO } from '../../utils/formatters';
import { sortPlans } from '../shared';
import { newId } from '../../utils/ids';
import { money } from '../../utils/money';

export function createAcademyActions(c) {
  const { store, setStore, session, firebaseConnected, showToast, syncFailed } = c;

  // ---------- planos da academia ----------
  // salva (cria ou edita) um plano. Na primeira edição, os planos padrão viram da academia.
  const savePlan = async (plan) => {
    const academyId = session?.academyId;
    if (!academyId) throw new Error('Escolha uma academia primeiro.');
    const name = String(plan.name || '').trim();
    const price = Number(plan.price);
    const days = Math.round(Number(plan.duration_days));
    if (!name) throw new Error('Dê um nome ao plano.');
    if (!(price > 0)) throw new Error('Informe um valor maior que zero.');
    if (!(days >= 1 && days <= 730)) throw new Error('Duração entre 1 e 730 dias.');
    const now = new Date().toISOString();
    const saved = {
      id: plan.id || newId('plan'),
      academy_id: academyId,
      name,
      price: Math.round(price * 100) / 100,
      duration_days: days,
      active: plan.active !== false,
      updated_at: now,
    };
    const current = store.plans || [];
    const usingDefaults = current.some((p) => p.is_default);
    const base = usingDefaults ? current.map(({ is_default, ...p }) => ({ ...p, academy_id: academyId })) : current;
    const next = sortPlans([...base.filter((p) => p.id !== saved.id), saved]);
    if (next.filter((p) => p.active !== false).length === 0) throw new Error('Deixe pelo menos 1 plano ativo.');
    setStore((prev) => ({ ...prev, plans: next }));
    if (REAL_AUTH) {
      const batch = writeBatch(db);
      const toWrite = usingDefaults ? next : [saved];
      toWrite.forEach((p) => batch.set(doc(db, 'academies', academyId, 'plans', p.id), { ...p, updated_at: now }));
      await batch.commit().catch((err) => {
        syncFailed(err);
        throw new Error('Não foi possível salvar o plano.');
      });
    }
    showToast(plan.id ? `Plano ${name} salvo.` : `Plano ${name} criado.`);
    return saved;
  };

  // ---------- configurações da academia (diretor) ----------
  // só campos operacionais; plano, valor, vencimento e status ficam com o master
  const ACADEMY_EDITABLE = ['pix_key', 'pix_name', 'pix_city', 'onboarding_dismissed', 'reminder_template', 'referral_active', 'referral_reward', 'referral_friend_discount'];
  const updateAcademySettings = async (fields) => {
    const academyId = session?.academyId;
    if (!academyId) throw new Error('Escolha uma academia primeiro.');
    const clean = Object.fromEntries(Object.entries(fields).filter(([k]) => ACADEMY_EDITABLE.includes(k)));
    setStore((prev) => ({
      ...prev,
      academies: prev.academies.map((a) => (a.id === academyId ? { ...a, ...clean } : a)),
    }));
    if (REAL_AUTH) {
      await updateDoc(doc(db, 'academies', academyId), { ...clean, updated_at: new Date().toISOString() }).catch((err) => {
        syncFailed(err);
        throw new Error('Não foi possível salvar.');
      });
    }
  };

  // aviso de vencimento enviado (para não mandar duas vezes no mesmo ciclo)
  const markReminderSent = async (studentId) => {
    const student = (store?.students || []).find((s) => s.id === studentId);
    if (!student) return;
    const patch = { reminder_sent_for: student.due_date, reminder_sent_at: new Date().toISOString() };
    setStore((prev) => ({ ...prev, students: prev.students.map((s) => (s.id === studentId ? { ...s, ...patch } : s)) }));
    if (REAL_AUTH) {
      await updateDoc(doc(db, 'academies', student.academy_id, 'students', studentId), patch).catch(syncFailed);
    }
  };

  // ==========================================================
  // CAMADA 2: OPERAÇÃO DA ACADEMIA (SEMÁFORO & DRE)
  // ==========================================================
  const confirmStudentPayment = async (studentId, paymentMethod = 'pix') => {
    const student = (store?.students || []).find((s) => s.id === studentId);
    if (!student) return;

    const today = getTodayISO();
    const daysUntilDue = diffDaysFromToday(student.due_date);
    const durationDays = Number(student.plan_duration_days || 30);
    const fullPrice = Number(student.plan_price || 149.9);
    // crédito de indicação ou desconto de matrícula ainda não usado
    const discount = Math.min(fullPrice, Number(student.next_discount || 0));
    const amount = Math.round((fullPrice - discount) * 100) / 100;

    // Se atrasado > 15 dias, reinicia ciclo a partir de hoje; senão preserva o dia de vencimento
    const baseIso = daysUntilDue < -15 ? today : student.due_date;
    const newDueDate = addDaysISO(baseIso, durationDays);

    const newPayment = {
      id: newId('pay'),
      academy_id: student.academy_id,
      student_id: student.id,
      student_name: student.name,
      description: `Mensalidade (${student.plan_name || 'Mensal'}) - ${student.name}${discount ? ` (desconto: ${student.next_discount_reason || 'crédito'})` : ''}`,
      amount,
      ...(discount ? { discount, discount_reason: student.next_discount_reason || 'crédito' } : {}),
      reference_due_date: student.due_date,
      month_key: today.slice(0, 7),
      payment_method: paymentMethod,
      paid_at: new Date().toISOString(),
    };

    setStore((prev) => ({
      ...prev,
      students: (prev.students || []).map((s) =>
        s.id === studentId ? { ...s, due_date: newDueDate, active: true, next_discount: null, next_discount_reason: null } : s
      ),
      payments: [newPayment, ...(prev.payments || [])],
    }));

    if (firebaseConnected && db) {
      try {
        const studentRef = doc(db, 'academies', student.academy_id, 'students', student.id);
        const paymentRef = doc(db, 'academies', student.academy_id, 'payments', newPayment.id);
        await runTransaction(db, async (tx) => {
          tx.update(studentRef, { due_date: newDueDate, active: true, next_discount: null, next_discount_reason: null });
          tx.set(paymentRef, newPayment);
        });
      } catch (err) {
        syncFailed(err);
      }
    }

    showToast(
      `Baixa confirmada (${paymentMethod.toUpperCase()}): ${student.name.split(' ')[0]} renovado até ${newDueDate.split('-').reverse().join('/')}.`
    );
  };

  const registerCounterSale = async ({ description, amount, payment_method, academyId }) => {
    const today = getTodayISO();
    const targetAcademy = academyId || session.academyId || 'acad_olympus';
    const newPayment = {
      id: newId('pay'),
      academy_id: targetAcademy,
      student_id: null,
      student_name: 'Venda Balcão',
      description,
      amount: money(amount),
      reference_due_date: today,
      month_key: today.slice(0, 7),
      payment_method: payment_method || 'pix',
      paid_at: new Date().toISOString(),
    };

    setStore((prev) => ({
      ...prev,
      payments: [newPayment, ...prev.payments],
    }));

    if (firebaseConnected && db) {
      try {
        await setDoc(doc(db, 'academies', targetAcademy, 'payments', newPayment.id), newPayment);
      } catch (err) {
        syncFailed(err);
      }
    }
    showToast(`Entrada avulsa registrada no caixa: ${description}`);
  };

  // ==========================================================
  // RECEPÇÃO, AULAS, BALCÃO E CUPONS (coleções da academia)
  // ==========================================================
  const academyInFocus = () => session?.academyId || null;
  const putLocal = (key, item) =>
    setStore((prev) => {
      const list = prev[key] || [];
      return { ...prev, [key]: list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? { ...x, ...item } : x)) : [item, ...list] };
    });
  const dropLocal = (key, id) => setStore((prev) => ({ ...prev, [key]: (prev[key] || []).filter((x) => x.id !== id) }));
  const saveAcademyDoc = async (key, item) => {
    putLocal(key, item);
    if (REAL_AUTH && db) await setDoc(doc(db, 'academies', item.academy_id, key, item.id), item, { merge: true });
    return item;
  };
  const deleteAcademyDoc = async (key, item) => {
    dropLocal(key, item.id);
    if (REAL_AUTH && db) await deleteDoc(doc(db, 'academies', item.academy_id, key, item.id));
  };
  const staffOnly = () => {
    if (!session || session.role === 'student') throw new Error('Só a equipe da academia pode fazer isso.');
    const aid = academyInFocus();
    if (!aid) throw new Error('Escolha a academia primeiro.');
    return aid;
  };

  const registerExpense = async ({ title, category, amount, academyId }) => {
    const today = getTodayISO();
    const targetAcademy = academyId || session.academyId || 'acad_olympus';
    const newExpense = {
      id: newId('exp'),
      academy_id: targetAcademy,
      title,
      category: category || 'fixed',
      amount: money(amount),
      month_key: today.slice(0, 7),
      paid_at: today,
    };

    setStore((prev) => ({
      ...prev,
      expenses: [newExpense, ...prev.expenses],
    }));

    if (firebaseConnected && db) {
      try {
        await setDoc(doc(db, 'academies', targetAcademy, 'expenses', newExpense.id), newExpense);
      } catch (err) {
        syncFailed(err);
      }
    }
    showToast(`Despesa lançada no DRE: ${title}`);
  };

  return {
    savePlan,
    ACADEMY_EDITABLE,
    updateAcademySettings,
    markReminderSent,
    confirmStudentPayment,
    registerCounterSale,
    academyInFocus,
    putLocal,
    dropLocal,
    saveAcademyDoc,
    deleteAcademyDoc,
    staffOnly,
    registerExpense,
  };
}
