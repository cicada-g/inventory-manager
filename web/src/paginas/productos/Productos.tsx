import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useListado } from '../../hooks/useListado';
import { DataTable } from '../../componentes/DataTable';
import type { Columna } from '../../componentes/DataTable';
import { StatusBadge } from '../../componentes/StatusBadge';
import { formatearMoneda } from '../../api/formato';

interface Producto {
  id: number;
  nombre: string;
  sku: string;
  categoria: string | null;
  proveedor: string | null;
  precioCompra: number;
  precioVenta: number;
  existencias: number;
  estadoStock: string;
  estado: string;
}

export function Productos() {
  const [busqueda, setBusqueda] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [estado, setEstado] = useState('');
  const [orden, setOrden] = useState('nombre');

  const { filas, total, cargando, error, pagina, setPagina, setFiltros } = useListado<Producto>(
    '/productos',
    { busqueda, categoriaId, estado, sort: orden },
  );

  const columnas: Columna<Producto>[] = [
    {
      clave: 'nombre',
      titulo: 'Producto',
      ordenable: true,
      render: (f) => (
        <span>
          <span className="thumb">
            {f.nombre.split(' ').slice(0, 2).map((p) => p[0]).join('').toUpperCase()}
          </span>
          {f.nombre}
        </span>
      ),
    },
    { clave: 'sku', titulo: 'SKU' },
    { clave: 'categoria', titulo: 'Categoría', render: (f) => f.categoria ?? '-' },
    { clave: 'proveedor', titulo: 'Proveedor', render: (f) => f.proveedor ?? '-' },
    {
      clave: 'precioCompra',
      titulo: 'Compra',
      render: (f) => <span className="cifra">{formatearMoneda(f.precioCompra)}</span>,
    },
    {
      clave: 'precioVenta',
      titulo: 'Venta',
      render: (f) => <span className="cifra">{formatearMoneda(f.precioVenta)}</span>,
    },
    {
      clave: 'existencias',
      titulo: 'Existencias',
      ordenable: true,
      render: (f) => <span className="cifra">{f.existencias}</span>,
    },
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
          <Link className="btn small secondary" to={'/productos/' + f.id}>
            Ver
          </Link>{' '}
          <Link className="btn small secondary" to={'/productos/' + f.id + '/editar'}>
            Editar
          </Link>
        </span>
      ),
    },
  ];

  return (
    <>
      <div className="page-head">
        <h1>Productos</h1>
        <div>
          <Link className="btn" to="/productos/nuevo">
            + Registrar producto
          </Link>
        </div>
      </div>

      <div className="filters card">
        <div>
          <label htmlFor="q">Buscar</label>
          <input
            id="q"
            type="search"
            placeholder="Buscar por nombre o SKU..."
            value={busqueda}
            onChange={(evento) => {
              setBusqueda(evento.target.value);
              setFiltros({ busqueda: evento.target.value, categoriaId, estado, sort: orden });
            }}
          />
        </div>
        <div>
          <label htmlFor="cat">Categoría</label>
          <select
            id="cat"
            value={categoriaId}
            onChange={(evento) => {
              setCategoriaId(evento.target.value);
              setFiltros({ busqueda, categoriaId: evento.target.value, estado, sort: orden });
            }}
          >
            <option value="">Todas</option>
          </select>
        </div>
        <div>
          <label htmlFor="est">Estado</label>
          <select
            id="est"
            value={estado}
            onChange={(evento) => {
              setEstado(evento.target.value);
              setFiltros({ busqueda, categoriaId, estado: evento.target.value, sort: orden });
            }}
          >
            <option value="">Todos</option>
            <option value="DISPONIBLE">Disponible</option>
            <option value="STOCK_BAJO">Stock bajo</option>
            <option value="AGOTADO">Agotado</option>
          </select>
        </div>
        <div>
          <label htmlFor="ord">Ordenar por</label>
          <select
            id="ord"
            value={orden}
            onChange={(evento) => {
              setOrden(evento.target.value);
              setFiltros({ busqueda, categoriaId, estado, sort: evento.target.value });
            }}
          >
            <option value="nombre">Nombre (A-Z)</option>
            <option value="precio">Precio</option>
            <option value="existencias">Existencias</option>
          </select>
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
        onOrden={(columna) => {
          setOrden(columna);
          setFiltros({ busqueda, categoriaId, estado, sort: columna });
        }}
        orden={orden}
      />
    </>
  );
}
