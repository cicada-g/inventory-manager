import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, ApiError } from '../../api/cliente';
import { formatearMoneda } from '../../api/formato';
import { StatusBadge } from '../../componentes/StatusBadge';

export function ProductoDetalle() {
  const { id } = useParams();
  const [datos, setDatos] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<any>('/productos/' + id)
      .then(setDatos)
      .catch((fallo: unknown) =>
        setError(fallo instanceof ApiError ? fallo.message : 'No se pudo cargar el producto.'),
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
          <Link className="btn secondary" to={'/productos/' + id + '/editar'}>
            Editar
          </Link>{' '}
          <Link className="btn secondary" to="/productos">
            Volver
          </Link>
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <h2>Información del producto</h2>
          <dl className="info">
            <dt>SKU</dt>
            <dd>{datos.sku}</dd>
            <dt>Categoría</dt>
            <dd>{datos.categoria ?? '-'}</dd>
            <dt>Proveedor</dt>
            <dd>{datos.proveedor ?? '-'}</dd>
            <dt>Unidad</dt>
            <dd>{datos.unidadMedida ?? '-'}</dd>
            <dt>Precio de compra</dt>
            <dd>{formatearMoneda(datos.precioCompra)}</dd>
            <dt>Precio de venta</dt>
            <dd>{formatearMoneda(datos.precioVenta)}</dd>
            <dt>Stock mínimo</dt>
            <dd>{datos.stockMinimo}</dd>
            <dt>Stock máximo</dt>
            <dd>{datos.stockMaximo}</dd>
            <dt>Existencias</dt>
            <dd>{datos.existencias}</dd>
            <dt>Estado del stock</dt>
            <dd>
              <StatusBadge estado={datos.estadoStock} />
            </dd>
          </dl>
        </div>

        <div className="card">
          <h2>Existencias por almacén</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Almacén</th>
                  <th>Cantidad</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {(datos.existenciasPorAlmacen ?? []).length === 0 && (
                  <tr>
                    <td colSpan={3} className="muted">
                      Este producto todavia no tiene existencias.
                    </td>
                  </tr>
                )}
                {(datos.existenciasPorAlmacen ?? []).map((linea: any) => (
                  <tr key={linea.almacenId}>
                    <td>{linea.almacen}</td>
                    <td>{linea.cantidad}</td>
                    <td>
                      <StatusBadge estado={linea.estado} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2 style={{ marginTop: 20 }}>Historial de movimientos</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Numero</th>
                  <th>Tipo</th>
                  <th>Cantidad</th>
                  <th>Fecha</th>
                </tr>
              </thead>
              <tbody>
                {(datos.movimientos ?? []).length === 0 && (
                  <tr>
                    <td colSpan={4} className="muted">
                      Sin movimientos registrados.
                    </td>
                  </tr>
                )}
                {(datos.movimientos ?? []).map((movimiento: any) => (
                  <tr key={movimiento.numero}>
                    <td>{movimiento.numero}</td>
                    <td>{movimiento.tipo}</td>
                    <td>{movimiento.cantidad}</td>
                    <td>{movimiento.fecha}</td>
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
