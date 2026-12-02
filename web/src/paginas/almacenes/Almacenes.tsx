import { ListadoCatalogo } from '../../componentes/catalogo';
import type { Columna } from '../../componentes/DataTable';
import { StatusBadge } from '../../componentes/StatusBadge';

interface Almacen {
  id: number;
  nombre: string;
  codigo: string;
  direccion: string | null;
  responsable: string | null;
  productos: number;
  estado: string;
}

export function Almacenes() {
  const columnas: Columna<Almacen>[] = [
    { clave: 'nombre', titulo: 'Almacén', render: (f) => f.nombre },
    { clave: 'codigo', titulo: 'Código', render: (f) => f.codigo },
    { clave: 'direccion', titulo: 'Dirección', render: (f) => f.direccion ?? '-' },
    { clave: 'responsable', titulo: 'Responsable', render: (f) => f.responsable ?? '-' },
    { clave: 'productos', titulo: 'Productos', render: (f) => f.productos },
    { clave: 'estado', titulo: 'Estado', render: (f) => <StatusBadge estado={f.estado} /> },
  ];

  return (
    <ListadoCatalogo<Almacen>
      ruta="/almacenes"
      titulo="Almacenes"
      columnas={columnas}
      claveFila={(fila) => fila.id}
      rutaCrear="/almacenes/nuevo"
      rutaDetalle={(fila) => '/almacenes/' + fila.id}
      etiquetaEstado={(fila) => fila.estado}
      placeholderBusqueda="Buscar almacén..."
    />
  );
}
