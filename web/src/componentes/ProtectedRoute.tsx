import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '../contexto/AuthContext';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { cargando, sesion } = useAuth();
  const ubicacion = useLocation();

  if (cargando) {
    return (
      <div className="auth">
        <div className="card">
          <p className="muted">Cargando...</p>
        </div>
      </div>
    );
  }

  if (!sesion) {
    return <Navigate to="/login" state={{ desde: ubicacion.pathname }} replace />;
  }

  if (!sesion.negocioActivo) {
    return <Navigate to="/negocios" replace />;
  }

  return <>{children}</>;
}
