import { useAuth } from '../contexto/AuthContext';
import { StatusBadge } from '../componentes/StatusBadge';

export function Perfil() {
  const { sesion } = useAuth();

  return (
    <>
      <div className="page-head">
        <h1>Mi perfil</h1>
        <div />
      </div>

      <div className="card">
        <dl className="info">
          <dt>Nombre</dt>
          <dd>{sesion?.nombreCompleto ?? '-'}</dd>
          <dt>Correo</dt>
          <dd>{sesion?.correo ?? '-'}</dd>
          <dt>Rol en el negocio</dt>
          <dd>{sesion?.rol ?? '-'}</dd>
          <dt>Negocio activo</dt>
          <dd>{sesion?.negocioActivo?.nombre ?? '-'}</dd>
          <dt>Último acceso</dt>
          <dd>{sesion?.ultimoAcceso ?? 'Sin registro'}</dd>
          <dt>Permisos</dt>
          <dd>
            {(sesion?.permisos ?? []).length} permiso(s)
          </dd>
        </dl>
      </div>

      <div className="card">
        <h2>Mis permisos</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Módulo</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {(sesion?.permisos ?? []).map((permiso) => {
                const [modulo, accion] = permiso.split(':');
                return (
                  <tr key={permiso}>
                    <td>{modulo}</td>
                    <td>
                      <StatusBadge estado={accion === 'CONSULTAR' ? 'DISPONIBLE' : 'COMPLETADO'} /> {accion.toLowerCase()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
