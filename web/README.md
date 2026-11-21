# Aplicación web — Inventory Manager

React + TypeScript + Vite. Reutiliza la guía de estilos del prototipo del Taller N.º 9.

## Reglas de estilo

1. **Mismos nombres de clase que el prototipo** (`card`, `kpi`, `form-grid`, `badge`, `modal`, `pagination`, `table-wrap`). El CSS pesa 9,3 KB y no se toca: la interfaz final se ve igual que la maqueta.
2. Las tres hojas del prototipo se copian tal cual a `src/styles/`: `variables.css`, `main.css`, `responsive.css`.
3. Layout fijo: barra lateral de 240 px + barra superior + migas de pan. Responsive de 360 px a 1920 px (RNF-06).
4. **Cualquier módulo se alcanza en máximo dos clics desde el dashboard** (RNF-01).
5. Todo campo de formulario tiene etiqueta asociada y contraste AA (RNF-05).

## Estados obligatorios de cada pantalla

Cargando · con datos · vacía («No se encontraron productos») · con error (mensajes EX de la HU).

## Rutas

| Módulo | Rutas | Pantalla del prototipo |
| --- | --- | --- |
| Autenticación | `/`, `/login`, `/negocios` | index, login, select-business |
| Dashboard | `/dashboard` | dashboard, dashboard-super, dashboard-vet |
| Productos | `/productos`, `/productos/nuevo`, `/productos/:id`, `/productos/:id/editar` | 6 pantallas |
| Categorías | `/categorias`, `/categorias/nueva`, `/categorias/:id/editar` | 5 pantallas |
| Proveedores | `/proveedores`, `/proveedores/nuevo`, `/proveedores/:id` | 3 pantallas |
| Almacenes | `/almacenes`, `/almacenes/nuevo`, `/almacenes/:id` | 3 pantallas |
| Inventario | `/inventario`, `/inventario/:productoId`, `/inventario/ajuste` | stock, stock-detail, adjustment |
| Movimientos | `/movimientos`, `/movimientos/entrada`, `/movimientos/salida`, `/movimientos/:id` | 4 pantallas |
| Usuarios | `/usuarios`, `/usuarios/nuevo`, `/usuarios/:id`, `/usuarios/:id/editar` | 4 pantallas |
| Roles | `/roles`, `/roles/nuevo`, `/roles/:id`, `/roles/:id/permisos` | 4 pantallas |
| Reportes, configuración, perfil | `/reportes`, `/configuracion`, `/perfil` | reports, settings, profile |

## Componentes base a construir

`AppShell` · `Sidebar` · `Topbar` (negocio activo, campana, menú de usuario) · `Breadcrumb` · `DataTable` (búsqueda, filtros, orden, paginación) · `FormField` · `Modal` · `StatusBadge` · `DatePicker` (**AAAA-MM-DD, no el nativo del navegador**) · `Toast` (éxito y error) · `EmptyState` · `KpiCard` · `BarChart`.

## Fecha: el detalle que más se olvida

El prototipo usa `<input type="date">`, que muestra el formato del navegador (punto 5 de los puntos abiertos del SRS). La versión final usa un `DatePicker` propio que **siempre** muestra `AAAA-MM-DD` (RNF-04).
