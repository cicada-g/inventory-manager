import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './componentes/AppShell';
import { ProtectedRoute } from './componentes/ProtectedRoute';
import { Login } from './paginas/auth/Login';
import { SelectBusiness } from './paginas/auth/SelectBusiness';
import { Dashboard } from './paginas/Dashboard';
import { Productos } from './paginas/productos/Productos';
import { ProductoForm } from './paginas/productos/ProductoForm';
import { ProductoDetalle } from './paginas/productos/ProductoDetalle';
import { Categorias } from './paginas/categorias/Categorias';
import { CategoriaForm } from './paginas/categorias/CategoriaForm';
import { Proveedores } from './paginas/proveedores/Proveedores';
import { ProveedorForm } from './paginas/proveedores/ProveedorForm';
import { ProveedorDetalle } from './paginas/proveedores/ProveedorDetalle';
import { Almacenes } from './paginas/almacenes/Almacenes';
import { AlmacenForm } from './paginas/almacenes/AlmacenForm';
import { AlmacenDetalle } from './paginas/almacenes/AlmacenDetalle';
import { Existencias } from './paginas/inventario/Existencias';
import { AjusteInventario } from './paginas/inventario/AjusteInventario';
import { Movimientos } from './paginas/movimientos/Movimientos';
import { MovimientoForm } from './paginas/movimientos/MovimientoForm';
import { MovimientoDetalle } from './paginas/movimientos/MovimientoDetalle';
import { Usuarios } from './paginas/usuarios/Usuarios';
import { UsuarioForm } from './paginas/usuarios/UsuarioForm';
import { UsuarioDetalle } from './paginas/usuarios/UsuarioDetalle';
import { Roles } from './paginas/roles/Roles';
import { RolForm } from './paginas/roles/RolForm';
import { RolDetalle } from './paginas/roles/RolDetalle';
import { RolPermisos } from './paginas/roles/RolPermisos';
import { Reportes } from './paginas/reportes/Reportes';
import { Configuracion } from './paginas/configuracion/Configuracion';
import { Perfil } from './paginas/Perfil';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/login" element={<Login />} />
      <Route path="/negocios" element={<SelectBusiness />} />

      <Route
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />

        <Route path="/productos" element={<Productos />} />
        <Route path="/productos/nuevo" element={<ProductoForm />} />
        <Route path="/productos/:id/editar" element={<ProductoForm />} />
        <Route path="/productos/:id" element={<ProductoDetalle />} />

        <Route path="/categorias" element={<Categorias />} />
        <Route path="/categorias/nueva" element={<CategoriaForm />} />
        <Route path="/categorias/:id/editar" element={<CategoriaForm />} />

        <Route path="/proveedores" element={<Proveedores />} />
        <Route path="/proveedores/nuevo" element={<ProveedorForm />} />
        <Route path="/proveedores/:id" element={<ProveedorDetalle />} />

        <Route path="/almacenes" element={<Almacenes />} />
        <Route path="/almacenes/nuevo" element={<AlmacenForm />} />
        <Route path="/almacenes/:id" element={<AlmacenDetalle />} />

        <Route path="/inventario" element={<Existencias />} />
        <Route path="/inventario/ajuste" element={<AjusteInventario />} />
        <Route path="/inventario/:productoId" element={<Existencias />} />

        <Route path="/movimientos" element={<Movimientos />} />
        <Route path="/movimientos/entrada" element={<MovimientoForm tipo="ENTRADA" />} />
        <Route path="/movimientos/salida" element={<MovimientoForm tipo="SALIDA" />} />
        <Route path="/movimientos/ajuste" element={<MovimientoForm tipo="AJUSTE" />} />
        <Route path="/movimientos/:id" element={<MovimientoDetalle />} />

        <Route path="/usuarios" element={<Usuarios />} />
        <Route path="/usuarios/nuevo" element={<UsuarioForm />} />
        <Route path="/usuarios/:id/editar" element={<UsuarioForm />} />
        <Route path="/usuarios/:id" element={<UsuarioDetalle />} />

        <Route path="/roles" element={<Roles />} />
        <Route path="/roles/nuevo" element={<RolForm />} />
        <Route path="/roles/:id/permisos" element={<RolPermisos />} />
        <Route path="/roles/:id" element={<RolDetalle />} />

        <Route path="/reportes" element={<Reportes />} />
        <Route path="/configuracion" element={<Configuracion />} />
        <Route path="/perfil" element={<Perfil />} />
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
