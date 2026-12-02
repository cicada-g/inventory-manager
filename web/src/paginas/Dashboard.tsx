import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../api/cliente';
import { formatearMoneda } from '../api/formato';
import { useAuth } from '../contexto/AuthContext';
import { BarChart } from '../componentes/BarChart';
import { KpiCard } from '../componentes/KpiCard';
import { StatusBadge } from '../componentes/StatusBadge';

interface RespuestaDashboard {
  indicadores: {
    totalProductos: number;
    disponibles: number;
    stockBajo: number;
    agotados: number;
    valorInventario: number;
  };
  movimientosMensuales: { mes: string; entradas: number; salidas: number; ajustes: number }[];
  ultimosMovimientos: any[];
  productosConExistenciasBajas: any[];
  actividadReciente: any[];
}

const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

export function Dashboard() {
  const { sesion, puede } = useAuth();
  const [datos, setDatos] = useState<RespuestaDashboard | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let vigente = true;
    api<RespuestaDashboard>('/dashboard')
      .then((respuesta) => {
        if (vigente) setDatos(respuesta);
      })
      .catch((fallo: unknown) => {
        if (vigente) {
          setError(fallo instanceof ApiError ? fallo.message : 'No se pudo cargar el dashboard.');
        }
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });
    return () => {
      vigente = false;
    };
  }, []);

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

  if (!datos) {
    return null;
  }

  const k = datos.indicadores;
  const puntos = datos.movimientosMensuales.map((mes) => ({
    etiqueta: MESES[Number(mes.mes.slice(5, 7)) - 1] ?? mes.mes,
    valor: mes.entradas,
    valorSecundario: mes.salidas,
  }));

  return (
    <>
      <div className="page-head">
        <h1>Dashboard</h1>
        <div className="muted">
          {sesion?.negocioActivo?.nombre} · {sesion?.rol}
        </div>
      </div>

      <div className="grid grid-4">
        <KpiCard valor={k.totalProductos} etiqueta="Total de productos" />
        <KpiCard valor={k.disponibles} etiqueta="Disponibles" tono="ok" />
        <KpiCard valor={k.stockBajo} etiqueta="Stock bajo" tono="warn" />
        <KpiCard valor={k.agotados} etiqueta="Agotados" tono="err" />
        <KpiCard valor={formatearMoneda(k.valorInventario)} etiqueta="Valor del inventario" />
      </div>

      <div className="grid grid-2">
        <div className="card">
          <h2>Entradas y salidas</h2>
          <BarChart puntos={puntos} />
        </div>

        <div className="card">
          <h2>Accesos rápidos</h2>
          <p>
            {puede('ENTRADAS', 'CREAR') && (
              <Link className="btn" to="/movimientos/entrada">
                + Entrada
              </Link>
            )}{' '}
            {puede('SALIDAS', 'CREAR') && (
              <Link className="btn secondary" to="/movimientos/salida">
                + Salida
              </Link>
            )}{' '}
            {puede('PRODUCTOS', 'CREAR') && (
              <Link className="btn secondary" to="/productos/nuevo">
                + Producto
              </Link>
            )}{' '}
            {puede('REPORTES', 'CONSULTAR') && (
              <Link className="btn secondary" to="/reportes">
                Reportes
              </Link>
            )}
          </p>

          <h2 style={{ marginTop: 20 }}>Actividad reciente</h2>
          <ul className="plain">
            {datos.actividadReciente.length === 0 && (
              <li className="muted">Sin actividad registrada.</li>
            )}
            {datos.actividadReciente.map((registro) => (
              <li key={registro.id}>{registro.descripcion ?? registro.accion}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <h2>Productos con existencias bajas</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Stock</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {datos.productosConExistenciasBajas.length === 0 && (
                  <tr>
                    <td colSpan={3} className="muted">
                      Todos los productos tienen stock suficiente.
                    </td>
                  </tr>
                )}
                {datos.productosConExistenciasBajas.map((producto) => (
                  <tr key={producto.id}>
                    <td>{producto.nombre}</td>
                    <td>{producto.existencias}</td>
                    <td>
                      <StatusBadge estado={producto.estadoStock} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h2>Últimos movimientos</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Numero</th>
                  <th>Tipo</th>
                  <th>Producto</th>
                  <th>Cantidad</th>
                  <th>Fecha</th>
                </tr>
              </thead>
              <tbody>
                {datos.ultimosMovimientos.map((movimiento) => (
                  <tr key={movimiento.id}>
                    <td>{movimiento.numero}</td>
                    <td>{movimiento.tipo}</td>
                    <td>{movimiento.producto ?? '-'}</td>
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
