import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useHeracles } from '../../context/HeraclesContext';
import { resolvePostLoginPath } from '../../utils/access';

// Envolve /login. Quem já tem sessão (ou acabou de logar) é enviado ao destino correto.
export default function GuestOnlyRoute({ children }) {
  const { session } = useHeracles();
  const location = useLocation();

  if (session) {
    return <Navigate to={resolvePostLoginPath(session.role, location.state?.from)} replace />;
  }
  return children;
}
