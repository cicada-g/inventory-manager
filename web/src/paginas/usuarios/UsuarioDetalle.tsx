import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, ApiError } from '../../api/cliente';
import { StatusBadge } from '../../componentes/StatusBadge';

export function UsuarioDetalle() {
  const { id } = useParams();
  const [datos, setDatos] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<any>('/usuarios/' + id)
      .then(setDatos)
      .catch((fallo: unknown) =>
        setError(fallo instanceof ApiError ? fallo.message : 'No se pudo cargar el usuario.'),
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
        <h1>{datos.nombreCompleto}</h1>
        <div>
          <Link className="btn secondary" to={'/usuarios/' + id + '/editar'}>Editar</Link>{' '}
          <Link className="btn secondary" to="/usuarios">Volver</Link>
        </div>
      </div>

      <div className="card">
        <h2>Datos del usuario</h2>
        <dl className="info">
          <dt>Correo</dt>
          <dd>{datos.correo}</dd>
          <dt>Teléfono</dt>
          <dd>{datos.telefono ?? '-'}</dd>
          <dt>Rol en este negocio</dt>
          <dd>{datos.rol ?? '-'}</dd>
          <dt>Fecha de vinculación</dt>
          <dd>{datos.fechaVinculacion}</dd>
          <dt>Último acceso</dt>
          <dd>{datos.ultimoAcceso ?? 'Nunca'}</dd>
          <dt>Estado</dt>
          <dd>
            <StatusBadge estado={datos.estado} />
          </dd>
        </dl>
      </div>
    </>
  );
}
