import { ListadoCatalogo } from '../../componentes/catalogo';
import type { Columna } from '../../componentes/DataTable';
import { StatusBadge } from '../../componentes/StatusBadge';

interface Categoria {
  id: number;
  nombre: string;
  descripcion: string | null;
  categoriaPadre: string | null;
  productos: number;
  estado: string;
}

export function Categorias() {
  const columnas: Columna<Categoria>[] = [
    { clave: 'nombre', titulo: 'Categoría', render: (f) => f.nombre },
    { clave: 'descripcion', titulo: 'Descripción', render: (f) => f.descripcion ?? '-' },
    { clave: 'categoriaPadre', titulo: 'Categoría padre', render: (f) => f.categoriaPadre ?? '-' },
    { clave: 'productos', titulo: 'Productos', render: (f) => f.productos },
    { clave: 'estado', titulo: 'Estado', render: (f) => <StatusBadge estado={f.estado} /> },
  ];

  return (
    <ListadoCatalogo<Categoria>
      ruta="/categorias"
      titulo="Categorías"
      columnas={columnas}
      claveFila={(fila) => fila.id}
      rutaCrear="/categorias/nueva"
      rutaEditar={(fila) => '/categorias/' + fila.id + '/editar'}
      etiquetaEstado={(fila) => fila.estado}
      placeholderBusqueda="Buscar categoría..."
    />
  );
}
