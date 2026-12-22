import { useMemo } from 'react';
import { diffDaysFromToday } from '../../../utils/formatters';
import { addMoney } from '../../../utils/money';
import { isInternalAcademy } from '../../../lib/saasMetrics';

export function useMasterMetrics(store) {
  return useMemo(() => {
    const academies = store?.academies || [];
    const students = (store?.students || []).filter((s) => s.active !== false);

    const academiesWithMetrics = academies.map((acad) => {
      const realStudentsCount = students.filter(
        (s) => s.academy_id === acad.id
      ).length;
      const computedStudents = Math.max(
        Number(acad.active_students_count || 0),
        realStudentsCount
      );
      const daysUntilDue = diffDaysFromToday(acad.due_date);

      return {
        ...acad,
        computed_students: computedStudents,
        daysUntilDue,
      };
    });

    // contas internas (academia de teste do dono) ficam fora de receita, risco e alertas
    const counted = academiesWithMetrics.filter((a) => !isInternalAcademy(a));

    const billingAcademies = counted.filter(
      (a) => a.status === 'active' || a.status === 'overdue'
    );

    const mrr = billingAcademies.reduce(
      (sum, a) => sum + Number(a.monthly_fee || 0),
      0
    );

    const arr = mrr * 12;

    const atRiskAcademies = counted.filter(
      (a) => a.status === 'overdue' || a.status === 'suspended'
    );

    const atRiskRevenue = atRiskAcademies.reduce(
      (sum, a) => sum + Number(a.monthly_fee || 0),
      0
    );

    const expiringIn7Days = counted.filter(
      (a) => a.status !== 'suspended' && a.daysUntilDue >= 0 && a.daysUntilDue <= 7
    );

    const totalStudents = counted.reduce(
      (sum, a) => sum + a.computed_students,
      0
    );

    const statusCounts = {
      all: academiesWithMetrics.length,
      active: academiesWithMetrics.filter((a) => a.status === 'active').length,
      trial: academiesWithMetrics.filter((a) => a.status === 'trial').length,
      overdue: academiesWithMetrics.filter((a) => a.status === 'overdue').length,
      suspended: academiesWithMetrics.filter((a) => a.status === 'suspended').length,
    };

    const mrrByPlan = {
      spartan: billingAcademies
        .filter((a) => a.saas_plan === 'spartan')
        .reduce(addMoney('monthly_fee'), 0),
      titan: billingAcademies
        .filter((a) => a.saas_plan === 'titan')
        .reduce(addMoney('monthly_fee'), 0),
      olympus: billingAcademies
        .filter((a) => a.saas_plan === 'olympus')
        .reduce(addMoney('monthly_fee'), 0),
    };

    // Lista de "Atenção agora" ordenada por urgência:
    // 1. Licenças atrasadas (mais atrasadas primeiro: daysUntilDue negativo menor)
    // 2. Licenças vencendo em até 7 dias
    // 3. Trials vencendo em até 5 dias
    const overdueList = counted
      .filter((a) => a.status === 'overdue')
      .sort((a, b) => a.daysUntilDue - b.daysUntilDue);

    const expiringSoonList = counted
      .filter((a) => a.status === 'active' && a.daysUntilDue >= 0 && a.daysUntilDue <= 7)
      .sort((a, b) => a.daysUntilDue - b.daysUntilDue);

    const trialExpiringList = counted
      .filter((a) => a.status === 'trial' && a.daysUntilDue <= 5)
      .sort((a, b) => a.daysUntilDue - b.daysUntilDue);

    const attentionItems = [
      ...overdueList,
      ...expiringSoonList,
      ...trialExpiringList,
    ].slice(0, 5);

    return {
      academies: academiesWithMetrics || [],
      mrr: mrr || 0,
      arr: arr || 0,
      atRiskRevenue: atRiskRevenue || 0,
      atRiskCount: (atRiskAcademies || []).length,
      expiringIn7DaysCount: (expiringIn7Days || []).length,
      totalStudents: totalStudents || 0,
      statusCounts: statusCounts || { all: 0, active: 0, trial: 0, overdue: 0, suspended: 0 },
      mrrByPlan: mrrByPlan || { spartan: 0, titan: 0, olympus: 0 },
      attentionItems: attentionItems || [],
    };
  }, [store?.academies, store?.students]);
}

