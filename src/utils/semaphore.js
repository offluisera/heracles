import { diffDaysFromToday, daysSinceDate } from './formatters';

/**
 * Calcula o status do Semáforo de Vencimentos e Retenção (Zero Catraca)
 * - 'overdue': due_date < Hoje (Mensalidade atrasada)
 * - 'expiring': due_date entre Hoje e Hoje + 3 dias (Vencendo nos próximos 3 dias)
 * - 'ok': due_date >= Hoje
 *
 * Também identifica flag independente de retenção:
 * - isMissing10d: aluno em dia (due_date >= Hoje), porém > 10 dias sem finalizar treino
 */
export function evaluateStudentSemaphore(student, toleranceDays = 0) {
  const daysUntilDue = diffDaysFromToday(student.due_date);
  const daysSinceWorkout = daysSinceDate(student.last_workout_at);

  let paymentStatus = 'ok';
  if (daysUntilDue < 0) {
    paymentStatus = 'overdue';
  } else if (daysUntilDue <= 3) {
    paymentStatus = 'expiring';
  }

  const isMissing10d = paymentStatus !== 'overdue' && daysSinceWorkout >= 10;
  const isWorkoutBlocked = daysUntilDue < -Math.abs(Number(toleranceDays || 0));

  return {
    paymentStatus,       // 'ok' | 'expiring' | 'overdue'
    daysUntilDue,        // negativo = dias em atraso; positivo = dias restantes
    daysSinceWorkout,    // dias desde o último treino concluído
    isMissing10d,        // true quando em dia mas ausente há +10 dias
    isWorkoutBlocked,    // true quando bloqueia a ficha no celular do aluno
  };
}

