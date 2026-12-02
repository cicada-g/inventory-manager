import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, ApiError } from '../../api/cliente';
import { formatearMoneda } from '../../api/formato';
import { StatusBadge } from '../../componentes/StatusBadge';

export function MovimientoDetalle() {
  const { id } = useParams();
  const [datos, setDatos] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<any>('/movimientos/' + id)
      .then(setDatos)
      .catch((fallo: unknown) =>
        setError(fallo instanceof ApiError ? fallo.message : 'No se pudo cargar el movimiento.'),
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
        <h1>Movimiento {datos.numero}</h1>
        <div>
          <Link className="btn secondary" to="/movimientos">Volver</Link>
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <h2>Datos del movimiento</h2>
          <dl className="info">
            <dt>Número</dt>
            <dd>{datos.numero}</dd>
            <dt>Tipo</dt>
            <dd>{datos.tipo}</dd>
            <dt>Fecha</dt>
            <dd>{datos.fecha}</dd>
            <dt>Estado</dt>
            <dd>
              <StatusBadge estado={datos.estado} />
            </dd>
            <dt>Costo total</dt>
            <dd>{formatearMoneda(datos.costoTotal)}</dd>
            <dt>Observaciones</dt>
            <dd>{datos.observaciones ?? '-'}</dd>
          </dl>
        </div>

        <div className="card">
          <h2>Detalle</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Almacén</th>
                  <th>Cantidad</th>
                  <th>Costo unitario</th>
                </tr>
              </thead>
              <tbody>
                {(datos.lineas ?? []).map((linea: any, indice: number) => (
                  <tr key={indice}>
                    <td>{linea.producto ?? '-'}</td>
                    <td>{linea.almacen ?? '-'}</td>
                    <td>{linea.cantidad}</td>
                    <td>{linea.costoUnitario === null ? '-' : formatearMoneda(linea.costoUnitario)}</td>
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
