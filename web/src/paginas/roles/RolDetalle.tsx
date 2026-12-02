import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, ApiError } from '../../api/cliente';
import { StatusBadge } from '../../componentes/StatusBadge';

export function RolDetalle() {
  const { id } = useParams();
  const [datos, setDatos] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<any>('/roles/' + id)
      .then(setDatos)
      .catch((fallo: unknown) =>
        setError(fallo instanceof ApiError ? fallo.message : 'No se pudo cargar el rol.'),
      );
  }, [id]);

  if (error) {
    return (
      <div className="alert err" role="alert">
        {error}
      </div>
    );
  }

  if (!datos) {
    return (
      <div className="card">
        <p className="muted">Cargando...</p>
      </div>
    );
  }

  return (
    <>
      <div className="page-head">
        <h1>{datos.nombre}</h1>
        <div>
          <Link className="btn" to={'/roles/' + id + '/permisos'}>Configurar permisos</Link>{' '}
          <Link className="btn secondary" to="/roles">Volver</Link>
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <h2>Datos del rol</h2>
          <dl className="info">
            <dt>Descripción</dt>
            <dd>{datos.descripcion ?? '-'}</dd>
            <dt>Tipo</dt>
            <dd>
              {datos.esPredeterminado ? (
                <span className="badge info">Predeterminado</span>
              ) : (
                <span className="badge">Personalizado</span>
              )}
            </dd>
            <dt>Usuarios con este rol</dt>
            <dd>{datos.usuarios}</dd>
            <dt>Estado</dt>
            <dd>
              <StatusBadge estado={datos.estado} />
            </dd>
          </dl>
        </div>

        <div className="card">
          <h2>Permisos ({datos.permisos?.length ?? 0})</h2>
          <ul className="plain">
            {(datos.permisos ?? []).map((permiso: string) => (
              <li key={permiso}>{permiso}</li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}
