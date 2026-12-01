// Recepção e aulas: check-in, professor responsável, aulas coletivas e reservas.
// Recebe o contexto (estado + ações já montadas) e devolve as ações desta área.
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { REAL_AUTH } from '../../lib/realAuth';
import { evaluateStudentSemaphore } from '../../utils/semaphore';
import { bookingForCheckin } from '../../utils/classSchedule';
import { newId } from '../../utils/ids';

export function createFrontdeskActions(c) {
  const { store, setStore, session, showToast, syncFailed, academyInFocus, putLocal, saveAcademyDoc, deleteAcademyDoc, staffOnly } = c;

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
      id: newId('chk'),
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
      id: cls.id || newId('cls'),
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
    if (REAL_AUTH && db) updateDoc(doc(db, 'academies', student.academy_id, 'students', studentId), { classes_booked: booked }).catch(syncFailed);
    showToast(`Vaga reservada: ${cls.name} às ${cls.start}.`);
    return booking;
  };
  const cancelBooking = async (bookingId) => {
    const b = (store?.class_bookings || []).find((x) => x.id === bookingId);
    if (!b) return;
    await deleteAcademyDoc('class_bookings', b);
    showToast('Reserva cancelada.');
  };

  return {
    checkInStudent,
    setStudentInstructor,
    instructorList,
    saveClass,
    deleteClass,
    bookClass,
    cancelBooking,
  };
}
