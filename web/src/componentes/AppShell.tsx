import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api/cliente';
import { useAuth } from '../contexto/AuthContext';
import { iniciales } from '../api/formato';

interface ItemMenu {
  titulo: string;
  grupo: string;
  ruta: string;
  modulo: string;
  accion?: string;
}

const MENU: ItemMenu[] = [
  { titulo: 'Dashboard', grupo: 'GENERAL', ruta: '/dashboard', modulo: 'DASHBOARD' },
  { titulo: 'Productos', grupo: 'GESTIÓN DE INVENTARIO', ruta: '/productos', modulo: 'PRODUCTOS' },
  { titulo: 'Categorías', grupo: 'GESTIÓN DE INVENTARIO', ruta: '/categorias', modulo: 'CATEGORIAS' },
  { titulo: 'Proveedores', grupo: 'GESTIÓN DE INVENTARIO', ruta: '/proveedores', modulo: 'PROVEEDORES' },
  { titulo: 'Almacenes', grupo: 'GESTIÓN DE INVENTARIO', ruta: '/almacenes', modulo: 'ALMACENES' },
  { titulo: 'Inventario', grupo: 'GESTIÓN DE INVENTARIO', ruta: '/inventario', modulo: 'INVENTARIO' },
  { titulo: 'Movimientos', grupo: 'GESTIÓN DE INVENTARIO', ruta: '/movimientos', modulo: 'MOVIMIENTOS' },
  { titulo: 'Usuarios', grupo: 'ADMINISTRACIÓN', ruta: '/usuarios', modulo: 'USUARIOS' },
  { titulo: 'Roles y permisos', grupo: 'ADMINISTRACIÓN', ruta: '/roles', modulo: 'ROLES' },
  { titulo: 'Configuración del negocio', grupo: 'ADMINISTRACIÓN', ruta: '/configuracion', modulo: 'CONFIGURACION' },
  { titulo: 'Reportes', grupo: 'ANÁLISIS', ruta: '/reportes', modulo: 'REPORTES' },
];

const MIGA: Record<string, string[]> = {
  '/dashboard': ['Dashboard'],
  '/productos': ['Productos'],
  '/categorias': ['Categorías'],
  '/proveedores': ['Proveedores'],
  '/almacenes': ['Almacenes'],
  '/inventario': ['Inventario'],
  '/movimientos': ['Movimientos'],
  '/usuarios': ['Usuarios'],
  '/roles': ['Roles y permisos'],
  '/configuracion': ['Configuración del negocio'],
  '/reportes': ['Reportes'],
  '/perfil': ['Mi perfil'],
};

export function AppShell() {
  const { sesion, negocios, salir, seleccionarNegocio, puede } = useAuth();
  const navegar = useNavigate();
  const ubicacion = useLocation();
  const [alertas, setAlertas] = useState<{ id: number; mensaje: string; tipo: string; leida: boolean }[]>([]);
  const [noLeidas, setNoLeidas] = useState(0);

  useEffect(() => {
    if (!sesion) return;
    let vigente = true;
    api<{ notificaciones: any[]; noLeidas: number }>('/notificaciones')
      .then((respuesta) => {
        if (vigente) {
          setAlertas(respuesta.notificaciones);
          setNoLeidas(respuesta.noLeidas);
        }
      })
      .catch(() => undefined);
    return () => {
      vigente = false;
    };
  }, [sesion, ubicacion.pathname]);

  async function marcarLeida(id: number): Promise<void> {
    await api('/notificaciones/' + id + '/leida', { metodo: 'PATCH' });
    setAlertas((previas) => previas.map((a) => (a.id === id ? { ...a, leida: true } : a)));
    setNoLeidas((valor) => Math.max(0, valor - 1));
  }

  async function cambiarNegocio(negocioId: number): Promise<void> {
    await seleccionarNegocio(negocioId);
    navegar('/dashboard');
  }

  const visibles = MENU.filter((item) => puede(item.modulo, item.accion ?? 'CONSULTAR'));

  const grupos: { titulo: string; items: ItemMenu[] }[] = [];
  for (const item of visibles) {
    const grupo = grupos.find((g) => g.titulo === item.grupo);
    if (grupo) {
      grupo.items.push(item);
    } else {
      grupos.push({ titulo: item.grupo, items: [item] });
    }
  }

  const migas = MIGA[ubicacion.pathname] ?? [ubicacion.pathname.replace('/', '')];

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">📦 Inventory Manager</div>
        <nav aria-label="Navegación principal">
          {grupos.map((grupo) => (
            <div key={grupo.titulo}>
              <div className="nav-title">{grupo.titulo}</div>
              {grupo.items.map((item) => (
                <NavLink
                  key={item.ruta}
                  to={item.ruta}
                  className={({ isActive }) => (isActive ? 'active' : '')}
                >
                  {item.titulo}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="biz">
            <strong>
              🏪 {sesion?.negocioActivo?.nombre ?? 'Sin negocio seleccionado'}
            </strong>
            <span className="muted">
              {sesion?.rol ? 'Rol: ' + sesion.rol : ''}
            </span>
          </div>

          <details className="dropdown">
            <summary>
              🏬 <span className="muted">Cambiar de negocio</span>
            </summary>
            <div className="menu">
              {negocios.map((negocio) => (
                <button
                  key={negocio.id}
                  type="button"
                  className="btn small secondary"
                  style={{ width: '100%', marginBottom: 4 }}
                  onClick={() => cambiarNegocio(negocio.id)}
                >
                  {negocio.nombreComercial} · {negocio.rol}
                </button>
              ))}
            </div>
          </details>

          <details className="dropdown">
            <summary>
              🔔 {noLeidas > 0 && <span className="badge warn">{noLeidas}</span>}
            </summary>
            <div className="menu">
              {alertas.length === 0 && <p className="muted" style={{ padding: 8 }}>Sin alertas</p>}
              {alertas.slice(0, 8).map((alerta) => (
                <button
                  key={alerta.id}
                  type="button"
                  className="btn small secondary"
                  style={{ width: '100%', marginBottom: 4, textAlign: 'left' }}
                  onClick={() => marcarLeida(alerta.id)}
                >
                  {alerta.leida ? '• ' : '🔴 '}
                  {alerta.mensaje}
                </button>
              ))}
            </div>
          </details>

          <details className="dropdown">
            <summary>
              <span className="avatar">
                {iniciales(sesion?.nombreCompleto ?? 'Usuario')}
              </span>
              <span>
                <strong>{sesion?.nombreCompleto}</strong>
                <br />
                <span className="muted">{sesion?.rol}</span>
              </span>
            </summary>
            <div className="menu">
              <Link to="/perfil">Mi perfil</Link>
              <Link to="/negocios">Cambiar de negocio</Link>
              <a
                href="#"
                onClick={(evento) => {
                  evento.preventDefault();
                  void salir().then(() => navegar('/login'));
                }}
              >
                Cerrar sesión
              </a>
            </div>
          </details>
        </header>

        <main className="content">
          <div className="breadcrumb">
            <Link to="/dashboard">Dashboard</Link>
            {migas.map((miga) => (
              <span key={miga}> / {miga}</span>
            ))}
          </div>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
