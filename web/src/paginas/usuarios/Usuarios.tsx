import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useListado } from '../../hooks/useListado';
import { DataTable } from '../../componentes/DataTable';
import type { Columna } from '../../componentes/DataTable';
import { StatusBadge } from '../../componentes/StatusBadge';

interface Usuario {
  id: number;
  nombreCompleto: string | null;
  correo: string | null;
  rol: string | null;
  fechaVinculacion: string;
  estado: string;
}

export function Usuarios() {
  const [busqueda, setBusqueda] = useState('');
  const [estado, setEstado] = useState('');

  const { filas, total, cargando, error, pagina, setPagina, setFiltros } = useListado<Usuario>(
    '/usuarios',
    { busqueda, estado },
  );

  const columnas: Columna<Usuario>[] = [
    { clave: 'nombreCompleto', titulo: 'Usuario', render: (f) => f.nombreCompleto ?? '-' },
    { clave: 'correo', titulo: 'Correo', render: (f) => f.correo ?? '-' },
    { clave: 'rol', titulo: 'Rol', render: (f) => f.rol ?? '-' },
    { clave: 'fechaVinculacion', titulo: 'Vinculado' },
    { clave: 'estado', titulo: 'Estado', render: (f) => <StatusBadge estado={f.estado} /> },
    {
      clave: '__acciones',
      titulo: 'Acciones',
      render: (f) => (
        <span className="actions">
          <Link className="btn small secondary" to={'/usuarios/' + f.id}>Ver</Link>{' '}
          <Link className="btn small secondary" to={'/usuarios/' + f.id + '/editar'}>Editar</Link>
        </span>
      ),
    },
  ];

  return (
    <>
      <div className="page-head">
        <h1>Usuarios</h1>
        <div>
          <Link className="btn" to="/usuarios/nuevo">+ Registrar usuario</Link>
        </div>
      </div>

      <div className="filters card">
        <div>
          <label htmlFor="q">Buscar</label>
          <input
            id="q"
            type="search"
            placeholder="Buscar por nombre o correo..."
            value={busqueda}
            onChange={(e) => {
              setBusqueda(e.target.value);
              setFiltros({ busqueda: e.target.value, estado });
            }}
          />
        </div>
        <div>
          <label htmlFor="est">Estado</label>
          <select
            id="est"
            value={estado}
            onChange={(e) => {
              setEstado(e.target.value);
              setFiltros({ busqueda, estado: e.target.value });
            }}
          >
            <option value="">Todos</option>
            <option value="ACTIVO">Activo</option>
            <option value="INACTIVO">Inactivo</option>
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
      />
    </>
  );
}
