import { useState, useMemo } from 'react';

export function useTenantFilters(academiesWithMetrics) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [planFilter, setPlanFilter] = useState('all');
  const [sortBy, setSortBy] = useState('urgency');

  const filteredAcademies = useMemo(() => {
    let result = [...(academiesWithMetrics || [])];

    // Busca textual por nome, cidade ou proprietário
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      result = result.filter(
        (a) =>
          a.name.toLowerCase().includes(q) ||
          (a.city_state && a.city_state.toLowerCase().includes(q)) ||
          (a.owner_name && a.owner_name.toLowerCase().includes(q)) ||
          (a.slug && a.slug.toLowerCase().includes(q))
      );
    }

    // Filtro por status
    if (statusFilter !== 'all') {
      result = result.filter((a) => a.status === statusFilter);
    }

    // Filtro por plano
    if (planFilter !== 'all') {
      result = result.filter((a) => (a.saas_plan || '').toLowerCase() === planFilter.toLowerCase());
    }

    // Ordenação
    result.sort((a, b) => {
      if (sortBy === 'urgency') {
        // Atrasadas têm prioridade máxima (ordenadas da mais antiga para a mais recente)
        const aIsOverdue = a.status === 'overdue';
        const bIsOverdue = b.status === 'overdue';
        if (aIsOverdue && !bIsOverdue) return -1;
        if (!aIsOverdue && bIsOverdue) return 1;
        if (aIsOverdue && bIsOverdue) return a.daysUntilDue - b.daysUntilDue;

        // Entre as não-atrasadas, suspensas ficam por último
        const aIsSuspended = a.status === 'suspended';
        const bIsSuspended = b.status === 'suspended';
        if (aIsSuspended && !bIsSuspended) return 1;
        if (!aIsSuspended && bIsSuspended) return -1;

        // Demais: pelo vencimento mais próximo
        return a.daysUntilDue - b.daysUntilDue;
      }

      if (sortBy === 'name') {
        return a.name.localeCompare(b.name, 'pt-BR');
      }

      if (sortBy === 'students') {
        return (b.computed_students || 0) - (a.computed_students || 0);
      }

      if (sortBy === 'fee') {
        return Number(b.monthly_fee || 0) - Number(a.monthly_fee || 0);
      }

      return 0;
    });

    return result;
  }, [academiesWithMetrics, search, statusFilter, planFilter, sortBy]);

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setPlanFilter('all');
    setSortBy('urgency');
  };

  const hasActiveFilters = search.trim() !== '' || statusFilter !== 'all' || planFilter !== 'all';

  return {
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    planFilter,
    setPlanFilter,
    sortBy,
    setSortBy,
    filteredAcademies,
    clearFilters,
    hasActiveFilters,
  };
}

