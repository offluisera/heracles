import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useHeracles } from '../../context/HeraclesContext';
import { homeForRole } from '../../utils/access';

export default function ProtectedRoute({ roles, children }) {
  const { session } = useHeracles();
  const location = useLocation();

  // 1) Sem sessão: vai para o login e lembra onde queria ir
  if (!session) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }

  // 2) Logado, mas perfil errado: vai para a PRÓPRIA home (evita loop com /login)
  if (roles?.length && !roles.includes(session.role)) {
    return <Navigate to={homeForRole(session.role)} replace />;
  }

  return children;
}
