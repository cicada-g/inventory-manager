import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useListado } from '../../hooks/useListado';
import { DataTable } from '../../componentes/DataTable';
import type { Columna } from '../../componentes/DataTable';
import { StatusBadge } from '../../componentes/StatusBadge';

interface Existencia {
  productoId: number;
  producto: string | null;
  sku: string | null;
  almacen: string | null;
  almacenId: number;
  cantidad: number;
  stockMinimo: number;
  stockMaximo: number;
  estadoStock: string;
}

export function Existencias() {
  const [estado, setEstado] = useState('');
  const { filas, total, cargando, error, pagina, setPagina, setFiltros } = useListado<Existencia>(
    '/existencias',
    { estado },
  );

  const columnas: Columna<Existencia>[] = [
    { clave: 'producto', titulo: 'Producto', render: (f) => f.producto ?? '-' },
    { clave: 'sku', titulo: 'SKU', render: (f) => f.sku ?? '-' },
    { clave: 'almacen', titulo: 'Almacén', render: (f) => f.almacen ?? '-' },
    { clave: 'cantidad', titulo: 'Existencias', render: (f) => f.cantidad },
    { clave: 'stockMinimo', titulo: 'Mínimo', render: (f) => f.stockMinimo },
    { clave: 'stockMaximo', titulo: 'Máximo', render: (f) => f.stockMaximo },
    {
      clave: 'estadoStock',
      titulo: 'Estado',
      render: (f) => <StatusBadge estado={f.estadoStock} />,
    },
    {
      clave: '__acciones',
      titulo: 'Acciones',
      render: (f) => (
        <span className="actions">
          <Link className="btn small secondary" to={'/inventario/' + f.productoId}>
            Ver
          </Link>
        </span>
      ),
    },
  ];

  return (
    <>
      <div className="page-head">
        <h1>Inventario</h1>
        <div>
          <Link className="btn" to="/inventario/ajuste">
            + Aplicar ajuste
          </Link>
        </div>
      </div>

      <div className="filters card">
        <div>
          <label htmlFor="est">Estado</label>
          <select
            id="est"
            value={estado}
            onChange={(evento) => {
              setEstado(evento.target.value);
              setFiltros({ estado: evento.target.value });
            }}
          >
            <option value="">Todos</option>
            <option value="DISPONIBLE">Disponible</option>
            <option value="STOCK_BAJO">Stock bajo</option>
            <option value="AGOTADO">Agotado</option>
          </select>
        </div>
      </div>

      <DataTable
        columnas={columnas}
        filas={filas}
        claveFila={(f) => f.productoId + '-' + f.almacenId}
        cargando={cargando}
        error={error}
        total={total}
        pagina={pagina}
        onPagina={setPagina}
      />
    </>
  );
}
