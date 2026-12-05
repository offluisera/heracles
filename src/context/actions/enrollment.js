// Matrícula: cadastro de aluno (cupom, indicação, 1ª mensalidade) e importação por planilha.
// Recebe o contexto (estado + ações já montadas) e devolve as ações desta área.
import { doc, setDoc, updateDoc, increment } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { REAL_AUTH } from '../../lib/realAuth';
import { addDaysISO, cleanCPF, getTodayISO } from '../../utils/formatters';
import { checkCoupon, findByReferralCode } from '../../utils/growth';
import { newId } from '../../utils/ids';
import { money } from '../../utils/money';

export function createEnrollmentActions(c) {
  const { store, setStore, session, firebaseConnected, showToast, logAction, syncFailed, commitInChunks, createStudentAccessReal, assertPlanRoom } = c;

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
      plan_price: money(d.plan_price),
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
      id: newId('stu'),
      academy_id: targetAcademy,
      name: payload.name,
      cpf: cpfClean,
      // demo: 4 últimos do CPF; login real: PIN aleatório que não fica guardado (logo abaixo)
      pin_password: !REAL_AUTH && cpfClean.length >= 4 ? cpfClean.slice(-4) : null,
      phone: payload.phone,
      birth_date: payload.birth_date || null,
      medical_notes: payload.medical_notes || '',
      plan_id: plan.id,
      plan_name: plan.name,
      plan_price: money(plan.price),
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
    let appPin = null;
    if (REAL_AUTH) {
      const access = await createStudentAccessReal(newStudent);
      newStudent.auth_uid = access.uid;
      appPin = access.pin;
    }

    let initialPayment = null;
    if (payload.first_payment_received) {
      initialPayment = {
        id: newId('pay'),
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
        ? `${newStudent.name} matriculado. PIN do app: ${appPin}`
        : `Aluno ${newStudent.name} matriculado com sucesso.`
    );
    return newStudent;
  };

  return {
    importStudents,
    createStudent,
  };
}
