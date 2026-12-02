import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useListado } from '../../hooks/useListado';
import { DataTable } from '../../componentes/DataTable';
import type { Columna } from '../../componentes/DataTable';
import { StatusBadge } from '../../componentes/StatusBadge';

interface Movimiento {
  id: number;
  numero: string;
  tipo: string;
  estado: string;
  fecha: string;
  producto: string | null;
  almacen: string | null;
  cantidad: number;
}

export function Movimientos() {
  const [tipo, setTipo] = useState('');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');

  const { filas, total, cargando, error, pagina, setPagina, setFiltros } = useListado<Movimiento>(
    '/movimientos',
    { tipo, fechaDesde, fechaHasta },
  );

  const columnas: Columna<Movimiento>[] = [
    { clave: 'numero', titulo: 'Número', render: (f) => f.numero },
    { clave: 'tipo', titulo: 'Tipo', render: (f) => f.tipo },
    { clave: 'producto', titulo: 'Producto', render: (f) => f.producto ?? '-' },
    { clave: 'almacen', titulo: 'Almacén', render: (f) => f.almacen ?? '-' },
    { clave: 'cantidad', titulo: 'Cantidad', render: (f) => f.cantidad },
    { clave: 'fecha', titulo: 'Fecha' },
    { clave: 'estado', titulo: 'Estado', render: (f) => <StatusBadge estado={f.estado} /> },
    {
      clave: '__acciones',
      titulo: 'Acciones',
      render: (f) => (
        <span className="actions">
          <Link className="btn small secondary" to={'/movimientos/' + f.id}>Ver</Link>
        </span>
      ),
    },
  ];

  return (
    <>
      <div className="page-head">
        <h1>Movimientos</h1>
        <div>
          <Link className="btn" to="/movimientos/entrada">+ Entrada</Link>{' '}
          <Link className="btn secondary" to="/movimientos/salida">+ Salida</Link>{' '}
          <Link className="btn secondary" to="/movimientos/ajuste">+ Ajuste</Link>
        </div>
      </div>

      <div className="filters card">
        <div>
          <label htmlFor="tipo">Tipo</label>
          <select
            id="tipo"
            value={tipo}
            onChange={(e) => {
              setTipo(e.target.value);
              setFiltros({ tipo: e.target.value, fechaDesde, fechaHasta });
            }}
          >
            <option value="">Todos</option>
            <option value="ENTRADA">Entrada</option>
            <option value="SALIDA">Salida</option>
            <option value="AJUSTE">Ajuste</option>
          </select>
        </div>
        <div>
          <label htmlFor="desde">Desde</label>
          <input
            id="desde"
            type="text"
            placeholder="AAAA-MM-DD"
            value={fechaDesde}
            onChange={(e) => {
              setFechaDesde(e.target.value);
              setFiltros({ tipo, fechaDesde: e.target.value, fechaHasta });
            }}
          />
        </div>
        <div>
          <label htmlFor="hasta">Hasta</label>
          <input
            id="hasta"
            type="text"
            placeholder="AAAA-MM-DD"
            value={fechaHasta}
            onChange={(e) => {
              setFechaHasta(e.target.value);
              setFiltros({ tipo, fechaDesde, fechaHasta: e.target.value });
            }}
          />
        </div>
      </div>

      <DataTable
        columnas={columnas}
        filas={filas}
        claveFila={(f) => f.id}
        cargando={cargando}
        error={error}
        total={total}
        pagina={pagina}
        onPagina={setPagina}
      />
    </>
  );
}
