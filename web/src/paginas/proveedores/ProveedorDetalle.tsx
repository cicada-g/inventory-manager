import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, ApiError } from '../../api/cliente';
import { StatusBadge } from '../../componentes/StatusBadge';

export function ProveedorDetalle() {
  const { id } = useParams();
  const [datos, setDatos] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<any>('/proveedores/' + id)
      .then(setDatos)
      .catch((fallo: unknown) =>
        setError(fallo instanceof ApiError ? fallo.message : 'No se pudo cargar el proveedor.'),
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
        <h1>{datos.razonSocial}</h1>
        <div>
          <Link className="btn secondary" to="/proveedores">
            Volver
          </Link>
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <h2>Datos del proveedor</h2>
          <dl className="info">
            <dt>Identificación</dt>
            <dd>{datos.tipoIdentificacion} {datos.numeroIdentificacion}</dd>
            <dt>Contacto</dt>
            <dd>{datos.nombreContacto ?? '-'}</dd>
            <dt>Teléfono</dt>
            <dd>{datos.telefono ?? '-'}</dd>
            <dt>Correo</dt>
            <dd>{datos.correo ?? '-'}</dd>
            <dt>Dirección</dt>
            <dd>{datos.direccion ?? '-'}</dd>
            <dt>Ciudad</dt>
            <dd>{datos.ciudad ?? '-'}</dd>
            <dt>Estado</dt>
            <dd>
              <StatusBadge estado={datos.estado} />
            </dd>
          </dl>
        </div>

        <div className="card">
          <h2>Productos asociados</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Producto</th>
                </tr>
              </thead>
              <tbody>
                {(datos.productos ?? []).length === 0 && (
                  <tr>
                    <td colSpan={2} className="muted">
                      Este proveedor no tiene productos.
                    </td>
                  </tr>
                )}
                {(datos.productos ?? []).map((producto: any) => (
                  <tr key={producto.id}>
                    <td>{producto.sku}</td>
                    <td>{producto.nombre}</td>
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
