import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useListado } from '../../hooks/useListado';
import { DataTable } from '../../componentes/DataTable';
import type { Columna } from '../../componentes/DataTable';
import { StatusBadge } from '../../componentes/StatusBadge';

interface Rol {
  id: number;
  nombre: string;
  descripcion: string | null;
  esPredeterminado: boolean;
  usuarios: number;
  estado: string;
}

export function Roles() {
  const [busqueda, setBusqueda] = useState('');

  const { filas, total, cargando, error, pagina, setPagina, setFiltros } = useListado<Rol>(
    '/roles',
    { busqueda },
  );

  const columnas: Columna<Rol>[] = [
    { clave: 'nombre', titulo: 'Rol', render: (f) => f.nombre },
    { clave: 'descripcion', titulo: 'Descripción', render: (f) => f.descripcion ?? '-' },
    {
      clave: 'esPredeterminado',
      titulo: 'Tipo',
      render: (f) => (
        f.esPredeterminado ? (
          <span className="badge info">Predeterminado</span>
        ) : (
          <span className="badge">Personalizado</span>
        )
      ),
    },
    { clave: 'usuarios', titulo: 'Usuarios', render: (f) => f.usuarios },
    { clave: 'estado', titulo: 'Estado', render: (f) => <StatusBadge estado={f.estado} /> },
    {
      clave: '__acciones',
      titulo: 'Acciones',
      render: (f) => (
        <span className="actions">
          <Link className="btn small secondary" to={'/roles/' + f.id}>Ver</Link>{' '}
          <Link className="btn small secondary" to={'/roles/' + f.id + '/permisos'}>Permisos</Link>
        </span>
      ),
    },
  ];

  return (
    <>
      <div className="page-head">
        <h1>Roles y permisos</h1>
        <div>
          <Link className="btn" to="/roles/nuevo">+ Crear rol</Link>
        </div>
      </div>

      <div className="filters card">
        <div>
          <label htmlFor="q">Buscar</label>
          <input
            id="q"
            type="search"
            placeholder="Buscar rol..."
            value={busqueda}
            onChange={(e) => {
              setBusqueda(e.target.value);
              setFiltros({ busqueda: e.target.value });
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
