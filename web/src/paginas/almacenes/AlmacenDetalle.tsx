import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, ApiError } from '../../api/cliente';
import { StatusBadge } from '../../componentes/StatusBadge';

export function AlmacenDetalle() {
  const { id } = useParams();
  const [datos, setDatos] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<any>('/almacenes/' + id)
      .then(setDatos)
      .catch((fallo: unknown) =>
        setError(fallo instanceof ApiError ? fallo.message : 'No se pudo cargar el almacen.'),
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
          <Link className="btn secondary" to="/almacenes">
            Volver
          </Link>
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <h2>Datos del almacén</h2>
          <dl className="info">
            <dt>Código</dt>
            <dd>{datos.codigo}</dd>
            <dt>Dirección</dt>
            <dd>{datos.direccion ?? '-'}</dd>
            <dt>Responsable</dt>
            <dd>{datos.responsable?.nombre ?? '-'}</dd>
            <dt>Movimientos</dt>
            <dd>{datos.movimientos ?? 0}</dd>
            <dt>Estado</dt>
            <dd>
              <StatusBadge estado={datos.estado} />
            </dd>
          </dl>
        </div>

        <div className="card">
          <h2>Productos con existencias</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Cantidad</th>
                </tr>
              </thead>
              <tbody>
                {(datos.productos ?? []).length === 0 && (
                  <tr>
                    <td colSpan={2} className="muted">
                      Este almacen no tiene existencias.
                    </td>
                  </tr>
                )}
                {(datos.productos ?? []).map((producto: any) => (
                  <tr key={producto.id}>
                    <td>{producto.nombre}</td>
                    <td>{producto.cantidad}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
