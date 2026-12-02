import type { ReactNode } from 'react';

export interface PropsPageState {
  cargando: boolean;
  error: string | null;
  vacio?: boolean;
  mensajeVacio?: string;
  children: ReactNode;
}

/**
 * Envoltoria de los cuatro estados obligatorios de cada pantalla (SDD 4.2):
 * cargando, con datos, vacia y con error.
 */
export function PageState({
  cargando,
  error,
  vacio,
  mensajeVacio = 'No se encontraron registros.',
  children,
}: PropsPageState) {
  if (cargando) {
    return (
      <div className="card">
        <p className="muted">Cargando...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert err" role="alert">
        {error}
      </div>
    );
  }

  if (vacio) {
    return <div className="empty">{mensajeVacio}</div>;
  }

  return <>{children}</>;
}
