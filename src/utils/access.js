// src/utils/access.js - Fonte única de verdade para perfis e controle de acesso
export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  GYM_ADMIN: 'gym_admin',
  INSTRUCTOR: 'instructor',
  STUDENT: 'student',
};

export const homeForRole = (role) =>
  ({
    super_admin: '/master',
    gym_admin: '/gym',
    instructor: '/gym',
    student: '/app',
  }[role] || '/login');

// Só caminhos internos seguros. Bloqueia open-redirect ("//evil.com", "https://...").
export const isSafeInternalPath = (p) =>
  typeof p === 'string' && p.startsWith('/') && !p.startsWith('//');

export const canAccessPath = (role, path = '') => {
  if (!role) return false;
  if (path.startsWith('/master')) return role === 'super_admin';
  if (path.startsWith('/gym/mensalidades') || path.startsWith('/gym/caixa'))
    return ['gym_admin', 'super_admin'].includes(role);
  if (path.startsWith('/gym')) return ['gym_admin', 'instructor', 'super_admin'].includes(role);
  if (path.startsWith('/app')) return true;
  return false;
};

export const resolvePostLoginPath = (role, from) =>
  isSafeInternalPath(from) && canAccessPath(role, from) ? from : homeForRole(role);
