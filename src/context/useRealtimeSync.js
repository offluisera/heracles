// Login real: assina no Firestore só o que cada perfil pode ler (as regras também barram).
// Master: dados globais. Equipe/aluno: a academia em foco.
import { useEffect } from 'react';
import { collection, doc, limit, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { REAL_AUTH } from '../lib/realAuth';
import { addDaysISO, getTodayISO } from '../utils/formatters';
import { monthKeyNow } from '../lib/ranking';
import { ACADEMY_SCOPED, AUDIT_MAX, DEFAULT_PLANS, sortPlans, toList } from './shared';
import { seedCatalogIfEmpty } from './sampleData';

export function useRealtimeSync({ authUid, meRole, scopeAcademyId, scopeStudentId, session, setStore }) {
  // dados globais do master: academias, equipe, faturas, registro e catálogo
  useEffect(() => {
    if (!REAL_AUTH || !authUid || !meRole) return undefined;
    const unsubs = [];
    const sub = (ref, onData) =>
      unsubs.push(onSnapshot(ref, onData, (err) => console.warn('Firestore:', ref.path || '', err.code)));

    // catálogo (exercícios e fichas modelo): todo mundo logado lê; só o master grava
    sub(collection(db, 'catalog_exercises'), (snap) => setStore((prev) => ({ ...prev, exercises_catalog: toList(snap) })));
    sub(collection(db, 'catalog_templates'), (snap) => setStore((prev) => ({ ...prev, catalog_templates: toList(snap) })));

    // comunicados: o master vê todos; a equipe das academias vê os ativos
    if (meRole === 'super_admin') {
      sub(collection(db, 'announcements'), (snap) => setStore((prev) => ({ ...prev, announcements: toList(snap) })));
    } else if (meRole && meRole !== 'student') {
      sub(query(collection(db, 'announcements'), where('active', '==', true)), (snap) => setStore((prev) => ({ ...prev, announcements: toList(snap) })));
    }

    if (meRole === 'super_admin') {
      seedCatalogIfEmpty().catch((err) => console.warn('Catálogo padrão:', err));
      sub(collection(db, 'academies'), (snap) => setStore((prev) => ({ ...prev, academies: toList(snap) })));
      // alunos também têm perfil em users; a tela de Equipe mostra só a equipe
      sub(collection(db, 'users'), (snap) =>
        setStore((prev) => ({
          ...prev,
          users: toList(snap).filter((u) => u.role !== 'student' && !u.removed),
          removed_users: toList(snap).filter((u) => u.removed),
        }))
      );
      sub(collection(db, 'saas_invoices'), (snap) => setStore((prev) => ({ ...prev, saas_invoices: toList(snap) })));
      sub(query(collection(db, 'leads'), orderBy('created_at', 'desc'), limit(300)), (snap) =>
        setStore((prev) => ({ ...prev, leads: toList(snap) }))
      );
      sub(query(collection(db, 'audit_log'), orderBy('at', 'desc'), limit(AUDIT_MAX)), (snap) =>
        setStore((prev) => ({ ...prev, audit_log: toList(snap) }))
      );
    }
    return () => unsubs.forEach((u) => u());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authUid, meRole]);

  // dados da academia em foco (equipe, master operando ou aluno)
  useEffect(() => {
    if (!REAL_AUTH || !authUid || !scopeAcademyId) return undefined;
    const unsubs = [];
    const sub = (ref, onData) =>
      unsubs.push(onSnapshot(ref, onData, (err) => console.warn('Firestore:', err.code)));
    const col = (name) => collection(db, 'academies', scopeAcademyId, name);
    const put = (key) => (snap) => setStore((prev) => ({ ...prev, [key]: toList(snap) }));

    // troca de academia: limpa antes para não misturar dados
    setStore((prev) => ({ ...prev, plans: DEFAULT_PLANS, ...Object.fromEntries(ACADEMY_SCOPED.map((k) => [k, []])) }));
    // planos da academia (todo mundo logado nela lê; aluno não precisa)
    if (session?.role !== 'student') {
      sub(col('plans'), (snap) =>
        setStore((prev) => ({ ...prev, plans: snap.empty ? DEFAULT_PLANS : sortPlans(toList(snap)) }))
      );
    }

    if (meRole !== 'super_admin') {
      // a unidade em foco + as outras do mesmo dono (para o seletor de unidade)
      const units = [...new Set([scopeAcademyId, ...(session?.academyIds || [])])];
      const got = {};
      units.forEach((uid) =>
        sub(doc(db, 'academies', uid), (snap) => {
          if (!snap.exists()) return;
          got[uid] = { id: snap.id, ...snap.data() };
          setStore((prev) => ({ ...prev, academies: units.map((u) => got[u]).filter(Boolean) }));
        })
      );
    }

    if (session?.role === 'student' && meRole === 'student') {
      if (!scopeStudentId) return undefined;
      sub(doc(db, 'academies', scopeAcademyId, 'students', scopeStudentId), (snap) => {
        if (snap.exists()) setStore((prev) => ({ ...prev, students: [{ id: snap.id, ...snap.data() }] }));
      });
      // ficha própria + modelos da academia (as regras só liberam esses)
      const sheets = {};
      const mergeSheets = (key) => (snap) => {
        sheets[key] = toList(snap);
        setStore((prev) => ({ ...prev, workout_sheets: [...(sheets.own || []), ...(sheets.tpl || [])] }));
      };
      sub(query(col('workout_sheets'), where('student_id', '==', scopeStudentId)), mergeSheets('own'));
      sub(query(col('workout_sheets'), where('is_template', '==', true)), mergeSheets('tpl'));
      sub(query(col('workout_logs'), where('student_id', '==', scopeStudentId)), put('workout_logs'));
      sub(query(col('assessments'), where('student_id', '==', scopeStudentId)), put('assessments'));
      // aulas da academia, reservas de hoje em diante e as próprias entradas
      sub(col('classes'), put('classes'));
      sub(query(col('class_bookings'), where('date', '>=', getTodayISO())), put('class_bookings'));
      sub(query(col('checkins'), where('student_id', '==', scopeStudentId)), put('checkins'));
      sub(query(col('payments'), where('student_id', '==', scopeStudentId)), put('payments'));
      sub(query(col('ranking'), where('month_key', '==', monthKeyNow())), put('ranking'));
    } else {
      // professor: só os alunos dele e nada do financeiro (as regras também barram)
      if (meRole === 'instructor') {
        sub(query(col('students'), where('instructor_id', '==', authUid)), put('students'));
      } else {
        sub(col('students'), put('students'));
        sub(col('payments'), put('payments'));
        sub(col('expenses'), put('expenses'));
      }
      // diretor (ou master operando): professores da unidade, para escolher o responsável pelo aluno
      if (meRole === 'gym_admin' || meRole === 'super_admin') {
        sub(query(collection(db, 'users'), where('academy_id', '==', scopeAcademyId), where('role', '==', 'instructor')), (snap) =>
          setStore((prev) => ({ ...prev, instructors: toList(snap).filter((u) => !u.removed) }))
        );
      }
      sub(col('workout_sheets'), put('workout_sheets'));
      sub(col('assessments'), put('assessments'));
      sub(query(col('workout_logs'), orderBy('completed_at', 'desc'), limit(500)), put('workout_logs'));
      sub(col('classes'), put('classes'));
      sub(query(col('class_bookings'), where('date', '>=', addDaysISO(getTodayISO(), -7))), put('class_bookings'));
      sub(query(col('checkins'), where('at', '>=', addDaysISO(getTodayISO(), -45))), put('checkins'));
      sub(col('products'), put('products'));
      sub(col('coupons'), put('coupons'));
      sub(query(col('ranking'), where('month_key', '==', monthKeyNow())), put('ranking'));
    }
    return () => unsubs.forEach((u) => u());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authUid, meRole, scopeAcademyId, scopeStudentId]);
}
