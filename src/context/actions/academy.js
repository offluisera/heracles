// Operação da academia: planos, configurações, mensalidades, caixa, recepção, aulas, balcão, cupons, importação e matrícula.
// Recebe o contexto (estado + ações já montadas) e devolve as ações desta área.
import {
  collection,
  doc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  runTransaction,
  writeBatch,
  increment,
  query,
  where,
  limit,
  orderBy,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../../lib/firebase';
import { IS_DEMO } from '../../lib/env';
import {
  REAL_AUTH,
  watchAuth,
  signInStaff,
  signInStudent,
  signOutAll,
  createAuthAccount,
  changeAccountPassword,
  requestPasswordReset,
  studentEmail,
  genPin,
  changeOwnPin,
  weakPinReason,
  deleteOwnAccount,
} from '../../lib/realAuth';
import { TERMS_VERSION } from '../../lib/legal';
import { buildInitialSeedData, CATALOG_VERSION } from '../../lib/seedData';
import { buildExerciseCatalog, normalizeExerciseName } from '../../lib/exerciseCatalog';
import { addDaysISO, cleanCPF, diffDaysFromToday, getTodayISO, formatBRL } from '../../utils/formatters';
import { evaluateStudentSemaphore } from '../../utils/semaphore';
import { checkCoupon, findByReferralCode, normalizeCouponCode } from '../../utils/growth';
import { monthKeyNow, shortName } from '../../lib/ranking';
import { limitError } from '../../lib/license';
import { regionOfItems, estimateCalories } from '../../utils/workoutInsights';
import { bookingForCheckin } from '../../utils/classSchedule';
import {
  STORAGE_KEY,
  SESSION_KEY,
  SESSION_TTL_MS,
  IMPERSONATION_TTL_MS,
  AUDIT_MAX,
  LEGACY_INVOICE_IDS,
  readValidSession,
  ACADEMY_SCOPED,
  DEFAULT_PLANS,
  sortPlans,
  mergeCatalog,
  missingCatalogItems,
  emptyRealStore,
  sampleIds,
} from '../shared';

export function createAcademyActions(c) {
  const {
    store,
    setStore,
    session,
    setSession,
    me,
    meRole,
    authUid,
    scopeAcademyId,
    firebaseConnected,
    setFirebaseConnected,
    firebaseConnectedRef,
    toList,
    showToast,
    logAction,
    syncFailed,
    commitInChunks,
    writeSampleData,
    seedCatalogIfEmpty,
    getStudentWorkoutSheet,
    DEMO_ONLY_MSG,
    logout,
    loginAdmin,
    loginStudentByCPF,
    selectActiveStudentForPreview,
    selectActiveAcademy,
    masterGuard,
    createStaffUserReal,
    updateStaffUserReal,
    deleteStaffUserReal,
    createStudentAccessReal,
    createStudentAccess,
    resetStudentPin,
    changeMyPin,
    createStaffUser,
    deleteStaffUser,
    updateStaffUser,
    impersonateStaffUser,
    endImpersonation,
    myTermsVersion,
    needsTermsAcceptance,
    acceptTerms,
    setHealthConsent,
    requestDataDeletion,
    anonymizeStudent,
    myStudent,
    patchMyStudent,
    setMonthGoal,
    writeRankingEntry,
    setRankingOptIn,
    setMyReminder,
    ENROLLMENT_FIELDS,
    setEnrollment,
    endEnrollment,
    assertPlanRoom,
    reactivateEnrollment,
  } = c;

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
      id: plan.id || `plan_${Date.now()}`,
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
      id: `pay_${Date.now()}`,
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
      id: `pay_${Date.now()}`,
      academy_id: targetAcademy,
      student_id: null,
      student_name: 'Venda Balcão',
      description,
      amount: Number(amount),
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

  // ---------- Check-in na recepção ----------
  // Registra a entrada (mesmo em atraso: a recepção decide). Entrada repetida em menos de 3 h não duplica.
  const checkInStudent = async (studentId, method = 'qr') => {
    const aid = staffOnly();
    const student = (store?.students || []).find((s) => s.id === studentId && s.academy_id === aid);
    if (!student) throw new Error('Aluno não encontrado nesta academia.');
    const academy = (store?.academies || []).find((a) => a.id === aid);
    const sem = evaluateStudentSemaphore(student, academy?.tolerance_days || 0);
    const recent = (store?.checkins || []).find(
      (c) => c.student_id === studentId && Date.now() - Date.parse(c.at) < 3 * 60 * 60 * 1000
    );
    // aula reservada para agora: a entrada vale como presença (mesmo se já tinha entrado antes)
    const markClass = async (chk) => {
      const booking = bookingForCheckin(store?.class_bookings || [], store?.classes || [], studentId);
      if (!booking || booking.attended_at) return booking;
      const patch = { ...booking, attended_at: chk.at, checkin_id: chk.id };
      putLocal('class_bookings', patch);
      if (REAL_AUTH && db) {
        await updateDoc(doc(db, 'academies', aid, 'class_bookings', booking.id), { attended_at: chk.at, checkin_id: chk.id }).catch(syncFailed);
      }
      return patch;
    };
    if (recent) return { checkin: recent, duplicate: true, sem, classBooking: await markClass(recent) };
    const checkin = {
      id: `chk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      academy_id: aid,
      student_id: studentId,
      student_name: student.name,
      at: new Date().toISOString(),
      payment_status: sem.paymentStatus,
      blocked: Boolean(sem.isWorkoutBlocked),
      method,
      by: session.name || '',
    };
    await saveAcademyDoc('checkins', checkin).catch(syncFailed);
    return { checkin, duplicate: false, sem, classBooking: await markClass(checkin) };
  };

  // ---------- Professor responsável pelo aluno (diretor) ----------
  const setStudentInstructor = async (studentId, instructorId) => {
    staffOnly();
    if (session?.role === 'instructor') throw new Error('Só o diretor troca o professor responsável.');
    const student = (store?.students || []).find((x) => x.id === studentId);
    if (!student) throw new Error('Aluno não encontrado.');
    const teacher = instructorList().find((u) => u.id === instructorId);
    const patch = { instructor_id: teacher ? teacher.id : null, instructor_name: teacher ? teacher.name : null };
    setStore((prev) => ({ ...prev, students: prev.students.map((x) => (x.id === studentId ? { ...x, ...patch } : x)) }));
    if (REAL_AUTH && db) {
      await updateDoc(doc(db, 'academies', student.academy_id, 'students', studentId), patch).catch((err) => {
        syncFailed(err);
        throw new Error('Não foi possível salvar.');
      });
    }
    showToast(teacher ? `${student.name.split(' ')[0]} agora é aluno de ${teacher.name.split(' (')[0]}.` : 'Aluno sem professor responsável.');
  };
  // professores da unidade em foco (login real: users; demonstração: equipe do store)
  const instructorList = () => {
    const aid = academyInFocus();
    const src = REAL_AUTH ? store?.instructors || [] : store?.users || [];
    return src.filter((u) => u.role === 'instructor' && u.academy_id === aid && !u.removed);
  };

  // ---------- Aulas coletivas ----------
  const saveClass = async (cls) => {
    const aid = staffOnly();
    const item = {
      id: cls.id || `cls_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      academy_id: aid,
      name: String(cls.name || '').trim().slice(0, 40) || 'Aula',
      weekday: Number(cls.weekday),
      start: String(cls.start || '07:00').slice(0, 5),
      duration_min: Math.max(10, Number(cls.duration_min) || 50),
      capacity: Math.max(1, Number(cls.capacity) || 10),
      instructor: String(cls.instructor || (session?.role === 'instructor' ? session.name : '') || '').trim().slice(0, 40),
      // professor só enxerga as aulas dele: quem cria é o responsável, a não ser que o diretor escolha
      instructor_id: session?.role === 'instructor' ? session.userId : cls.instructor_id || null,
      active: cls.active !== false,
    };
    await saveAcademyDoc('classes', item);
    showToast(`Aula ${item.name} salva.`);
    return item;
  };
  const deleteClass = async (classId) => {
    staffOnly();
    const cls = (store?.classes || []).find((c) => c.id === classId);
    if (cls) await deleteAcademyDoc('classes', cls);
    showToast('Aula removida.');
  };
  // reserva: id fixo por aula+data+aluno (não duplica); vaga conferida antes de gravar
  const bookClass = async (classId, date, studentIdArg) => {
    const studentId = session?.role === 'student' ? session.studentId : studentIdArg;
    const student = (store?.students || []).find((s) => s.id === studentId);
    const cls = (store?.classes || []).find((c) => c.id === classId);
    if (!student || !cls) throw new Error('Aula ou aluno não encontrado.');
    const academy = (store?.academies || []).find((a) => a.id === student.academy_id);
    if (evaluateStudentSemaphore(student, academy?.tolerance_days || 0).isWorkoutBlocked) {
      throw new Error('Mensalidade vencida: regularize para reservar.');
    }
    const taken = (store?.class_bookings || []).filter((b) => b.class_id === classId && b.date === date).length;
    if (taken >= Number(cls.capacity)) throw new Error('Aula lotada.');
    const booking = {
      id: `${classId}_${date}_${studentId}`,
      academy_id: student.academy_id,
      class_id: classId,
      class_name: cls.name,
      date,
      start: cls.start,
      student_id: studentId,
      student_name: String(student.name || '').split(' ')[0],
      created_at: new Date().toISOString(),
    };
    await saveAcademyDoc('class_bookings', booking);
    // contador de aulas reservadas (medalhas)
    const booked = Number(student.classes_booked || 0) + 1;
    setStore((prev) => ({ ...prev, students: prev.students.map((s) => (s.id === studentId ? { ...s, classes_booked: booked } : s)) }));
    if (REAL_AUTH && db) updateDoc(doc(db, 'academies', student.academy_id, 'students', studentId), { classes_booked: booked }).catch(() => {});
    showToast(`Vaga reservada: ${cls.name} às ${cls.start}.`);
    return booking;
  };
  const cancelBooking = async (bookingId) => {
    const b = (store?.class_bookings || []).find((x) => x.id === bookingId);
    if (!b) return;
    await deleteAcademyDoc('class_bookings', b);
    showToast('Reserva cancelada.');
  };

  // ---------- Balcão ----------
  const PRODUCT_CATEGORIES = ['drink', 'food', 'supplement', 'day_pass', 'other'];
  const saveProduct = async (p) => {
    const aid = staffOnly();
    const item = {
      id: p.id || `prd_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      academy_id: aid,
      name: String(p.name || '').trim().slice(0, 50) || 'Produto',
      price: Math.max(0, Number(p.price) || 0),
      category: PRODUCT_CATEGORIES.includes(p.category) ? p.category : 'other',
      stock: p.stock === '' || p.stock === null || p.stock === undefined ? null : Math.max(0, Math.floor(Number(p.stock))),
      active: p.active !== false,
    };
    await saveAcademyDoc('products', item);
    showToast(`${item.name} salvo.`);
    return item;
  };
  const deleteProduct = async (productId) => {
    staffOnly();
    const p = (store?.products || []).find((x) => x.id === productId);
    if (p) await deleteAcademyDoc('products', p);
  };
  // venda: entra no caixa como recebimento (sem aluno) e baixa o estoque
  const registerSale = async ({ items = [], payment_method = 'pix', buyer_name = '' }) => {
    const aid = staffOnly();
    const lines = items.filter((i) => Number(i.qty) > 0);
    if (lines.length === 0) throw new Error('Carrinho vazio.');
    const products = store?.products || [];
    for (const l of lines) {
      const p = products.find((x) => x.id === l.product_id);
      if (p && p.stock !== null && p.stock !== undefined && Number(l.qty) > Number(p.stock)) {
        throw new Error(`Estoque insuficiente de ${p.name} (${p.stock}).`);
      }
    }
    const total = Math.round(lines.reduce((a, l) => a + Number(l.price) * Number(l.qty), 0) * 100) / 100;
    const today = getTodayISO();
    const summary = lines.map((l) => `${l.qty}x ${l.name}`).join(', ');
    const payment = {
      id: `pay_${Date.now()}`,
      academy_id: aid,
      kind: 'sale',
      student_id: null,
      student_name: buyer_name ? String(buyer_name).slice(0, 60) : 'Venda Balcão',
      description: `Balcão: ${summary}`.slice(0, 200),
      items: lines.map((l) => ({ product_id: l.product_id, name: l.name, price: Number(l.price), qty: Number(l.qty) })),
      amount: total,
      reference_due_date: today,
      month_key: today.slice(0, 7),
      payment_method,
      paid_at: new Date().toISOString(),
      by: session.name || '',
    };
    const stockUpdates = lines
      .map((l) => ({ l, p: products.find((x) => x.id === l.product_id) }))
      .filter(({ p }) => p && p.stock !== null && p.stock !== undefined)
      .map(({ l, p }) => ({ ...p, stock: Number(p.stock) - Number(l.qty) }));
    setStore((prev) => ({
      ...prev,
      payments: [payment, ...(prev.payments || [])],
      products: (prev.products || []).map((p) => stockUpdates.find((u) => u.id === p.id) || p),
    }));
    if (REAL_AUTH && db) {
      await commitInChunks([
        (b) => b.set(doc(db, 'academies', aid, 'payments', payment.id), payment),
        ...stockUpdates.map((u) => (b) => b.update(doc(db, 'academies', aid, 'products', u.id), { stock: increment(-Number(lines.find((l) => l.product_id === u.id).qty)) })),
      ]).catch(syncFailed);
    }
    showToast(`Venda de ${formatBRL(total)} registrada no caixa.`);
    return payment;
  };

  // ---------- Cupons ----------
  const saveCoupon = async (c) => {
    const aid = staffOnly();
    const code = normalizeCouponCode(c.code);
    if (code.length < 3) throw new Error('O código precisa ter pelo menos 3 letras ou números.');
    if ((store?.coupons || []).some((x) => x.id !== c.id && normalizeCouponCode(x.code) === code)) throw new Error('Já existe um cupom com esse código.');
    const item = {
      id: c.id || `cpn_${Date.now()}`,
      academy_id: aid,
      code,
      kind: c.kind === 'amount' ? 'amount' : 'percent',
      value: Math.max(0, Number(c.value) || 0),
      max_uses: Math.max(0, Math.floor(Number(c.max_uses) || 0)),
      uses: Number(c.uses || 0),
      expires_at: c.expires_at || null,
      active: c.active !== false,
    };
    if (item.kind === 'percent' && item.value > 100) throw new Error('Desconto em % vai até 100.');
    await saveAcademyDoc('coupons', item);
    showToast(`Cupom ${item.code} salvo.`);
    return item;
  };
  const deleteCoupon = async (couponId) => {
    staffOnly();
    const c = (store?.coupons || []).find((x) => x.id === couponId);
    if (c) await deleteAcademyDoc('coupons', c);
  };

  const registerExpense = async ({ title, category, amount, academyId }) => {
    const today = getTodayISO();
    const targetAcademy = academyId || session.academyId || 'acad_olympus';
    const newExpense = {
      id: `exp_${Date.now()}`,
      academy_id: targetAcademy,
      title,
      category: category || 'fixed',
      amount: Number(amount),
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

  // importa vários alunos de uma vez (planilha). Não cria o acesso ao app: isso é feito depois, em lote ou na ficha.
  const importStudents = async (items = []) => {
    if (!session || session.role === 'student') throw new Error('Só a equipe da academia pode importar alunos.');
    const academyId = session.academyId;
    if (!academyId) throw new Error('Escolha a academia antes de importar.');
    const now = new Date().toISOString();
    const base = Date.now();
    assertPlanRoom(academyId, items.length);
    const docs = items.map((d, i) => ({
      id: `stu_${base}_${i}`,
      academy_id: academyId,
      name: d.name,
      cpf: d.cpf,
      pin_password: REAL_AUTH ? null : d.cpf.slice(-4),
      phone: d.phone || '',
      birth_date: d.birth_date || null,
      medical_notes: d.medical_notes || '',
      plan_id: d.plan_id,
      plan_name: d.plan_name,
      plan_price: Number(d.plan_price || 0),
      plan_duration_days: Number(d.plan_duration_days || 30),
      due_date: d.due_date,
      workout_request: false,
      created_at: now,
      imported_at: now,
      streak_count: 0,
      last_workout_at: null,
      active: true,
      ...(session?.role === 'instructor' ? { instructor_id: session.userId, instructor_name: session.name || '' } : {}),
    }));
    if (REAL_AUTH && db) {
      await commitInChunks(docs.map((s) => (b) => b.set(doc(db, 'academies', academyId, 'students', s.id), s)));
    }
    setStore((prev) => ({ ...prev, students: [...docs, ...(prev.students || [])] }));
    logAction('students_import', { academy_id: academyId, count: docs.length }, session);
    showToast(`${docs.length} ${docs.length === 1 ? 'aluno importado' : 'alunos importados'}.`);
    return docs.map((s) => s.id);
  };

  const createStudent = async (payload) => {
    const targetAcademy = payload.academy_id || session?.academyId || 'acad_olympus';
    const plan =
      (store?.plans || []).find((p) => p.id === payload.plan_id) ||
      (store?.plans || [])[0] || {
        id: 'plan_gold',
        name: 'Plano Gold',
        price: 149.9,
        duration_days: 30,
      };
    const cpfClean = cleanCPF(payload.cpf || '');
    const today = getTodayISO();
    const durationDays = Number(plan.duration_days || 30);
    const dueDate = payload.due_date || addDaysISO(today, durationDays);

    assertPlanRoom(targetAcademy, 1);
    const exStudent = cpfClean && (store?.students || []).find((s) => s.academy_id === targetAcademy && s.active === false && cleanCPF(s.cpf) === cpfClean);
    if (exStudent) {
      throw new Error(`Este CPF é de ${exStudent.name}, ex-aluno. Reative em Alunos → Ex-alunos.`);
    }

    // cupom e indicação: conferidos antes de criar qualquer coisa
    const academy = (store?.academies || []).find((a) => a.id === targetAcademy) || {};
    const price = Number(plan.price);
    let couponHit = null;
    if (String(payload.coupon_code || '').trim()) {
      const c = checkCoupon((store?.coupons || []).filter((x) => x.academy_id === targetAcademy), payload.coupon_code, price);
      if (!c.ok) throw new Error(c.reason || 'Cupom inválido.');
      couponHit = c;
    }
    let referrer = null;
    if (String(payload.referral_code || '').trim()) {
      referrer = findByReferralCode((store?.students || []).filter((s) => s.academy_id === targetAcademy), payload.referral_code);
      if (!referrer) throw new Error('Código de indicação não encontrado.');
    }
    const referralOn = academy.referral_active !== false;
    const friendDiscount = referrer && referralOn ? Number(academy.referral_friend_discount || 0) : 0;
    const discount = Math.min(price, Math.round(((couponHit?.discount || 0) + friendDiscount) * 100) / 100);
    const discountReason = [couponHit ? `cupom ${couponHit.coupon.code}` : null, friendDiscount ? `indicação de ${referrer.name.split(' ')[0]}` : null]
      .filter(Boolean)
      .join(' + ');

    const newStudent = {
      id: `stu_${Date.now()}`,
      academy_id: targetAcademy,
      name: payload.name,
      cpf: cpfClean,
      pin_password: cpfClean.length >= 4 ? cpfClean.slice(-4) : '1234',
      phone: payload.phone,
      birth_date: payload.birth_date || '1998-01-01',
      medical_notes: payload.medical_notes || 'Sem restrições relatadas na anamnese.',
      plan_id: plan.id,
      plan_name: plan.name,
      plan_price: Number(plan.price),
      plan_duration_days: durationDays,
      due_date: dueDate,
      workout_request: true,
      created_at: new Date().toISOString(),
      streak_count: 0,
      last_workout_at: new Date().toISOString(),
      active: true,
      ...(couponHit ? { coupon_code: couponHit.coupon.code } : {}),
      ...(referrer ? { referred_by: referrer.id, referred_by_name: referrer.name } : {}),
      // professor que cadastra fica responsável pelo aluno; o diretor pode escolher
      ...(session?.role === 'instructor'
        ? { instructor_id: session.userId, instructor_name: session.name || '' }
        : payload.instructor_id
          ? { instructor_id: payload.instructor_id, instructor_name: payload.instructor_name || '' }
          : {}),
      // desconto ainda não usado vai para a próxima mensalidade
      ...(discount > 0 && !payload.first_payment_received ? { next_discount: discount, next_discount_reason: discountReason } : {}),
    };

    // login real: o aluno já sai com acesso ao app (PIN aleatório de 6 dígitos)
    if (REAL_AUTH) {
      const access = await createStudentAccessReal(newStudent);
      newStudent.auth_uid = access.uid;
      newStudent.pin_password = access.pin;
    }

    let initialPayment = null;
    if (payload.first_payment_received) {
      initialPayment = {
        id: `pay_${Date.now()}`,
        academy_id: targetAcademy,
        student_id: newStudent.id,
        student_name: newStudent.name,
        description: `Matrícula + 1ª Mensalidade (${plan.name}) - ${newStudent.name}${discount ? ` (desconto: ${discountReason})` : ''}`,
        amount: Math.max(0, Math.round((price - discount) * 100) / 100),
        ...(discount ? { discount, discount_reason: discountReason } : {}),
        reference_due_date: dueDate,
        month_key: today.slice(0, 7),
        payment_method: payload.payment_method || 'pix',
        paid_at: new Date().toISOString(),
      };
    }

    // quem indicou ganha crédito na próxima mensalidade
    const reward = referrer && referralOn ? Number(academy.referral_reward || 0) : 0;
    const referrerPatch = referrer
      ? {
          referral_count: Number(referrer.referral_count || 0) + 1,
          ...(reward > 0
            ? {
                next_discount: Math.round((Number(referrer.next_discount || 0) + reward) * 100) / 100,
                next_discount_reason: [referrer.next_discount_reason, `indicou ${newStudent.name.split(' ')[0]}`].filter(Boolean).join(' + '),
              }
            : {}),
        }
      : null;

    setStore((prev) => ({
      ...prev,
      students: [newStudent, ...(prev.students || []).map((s) => (referrer && s.id === referrer.id ? { ...s, ...referrerPatch } : s))],
      payments: initialPayment ? [initialPayment, ...(prev.payments || [])] : (prev.payments || []),
      coupons: couponHit
        ? (prev.coupons || []).map((c) => (c.id === couponHit.coupon.id ? { ...c, uses: Number(c.uses || 0) + 1 } : c))
        : prev.coupons,
    }));

    if (firebaseConnected && db) {
      try {
        await setDoc(doc(db, 'academies', targetAcademy, 'students', newStudent.id), newStudent);
        if (initialPayment) {
          await setDoc(doc(db, 'academies', targetAcademy, 'payments', initialPayment.id), initialPayment);
        }
        if (referrerPatch) await updateDoc(doc(db, 'academies', targetAcademy, 'students', referrer.id), referrerPatch);
        if (couponHit) await updateDoc(doc(db, 'academies', targetAcademy, 'coupons', couponHit.coupon.id), { uses: increment(1) });
      } catch (err) {
        syncFailed(err);
      }
    }
    showToast(
      REAL_AUTH
        ? `${newStudent.name} matriculado. PIN do app: ${newStudent.pin_password}`
        : `Aluno ${newStudent.name} matriculado com sucesso.`
    );
    return newStudent;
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
    checkInStudent,
    setStudentInstructor,
    instructorList,
    saveClass,
    deleteClass,
    bookClass,
    cancelBooking,
    PRODUCT_CATEGORIES,
    saveProduct,
    deleteProduct,
    registerSale,
    saveCoupon,
    deleteCoupon,
    registerExpense,
    importStudents,
    createStudent,
  };
}
