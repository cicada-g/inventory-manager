import { ListadoCatalogo } from '../../componentes/catalogo';
import type { Columna } from '../../componentes/DataTable';
import { StatusBadge } from '../../componentes/StatusBadge';

interface Proveedor {
  id: number;
  tipoIdentificacion: string;
  numeroIdentificacion: string;
  razonSocial: string;
  telefono: string | null;
  correo: string | null;
  ciudad: string | null;
  productos: number;
  estado: string;
}

export function Proveedores() {
  const columnas: Columna<Proveedor>[] = [
    { clave: 'razonSocial', titulo: 'Razón social', render: (f) => f.razonSocial },
    {
      clave: 'numeroIdentificacion',
      titulo: 'Identificación',
      render: (f) => f.tipoIdentificacion + ' ' + f.numeroIdentificacion,
    },
    { clave: 'telefono', titulo: 'Teléfono', render: (f) => f.telefono ?? '-' },
    { clave: 'correo', titulo: 'Correo', render: (f) => f.correo ?? '-' },
    { clave: 'ciudad', titulo: 'Ciudad', render: (f) => f.ciudad ?? '-' },
    { clave: 'productos', titulo: 'Productos', render: (f) => f.productos },
    { clave: 'estado', titulo: 'Estado', render: (f) => <StatusBadge estado={f.estado} /> },
  ];

  return (
    <ListadoCatalogo<Proveedor>
      ruta="/proveedores"
      titulo="Proveedores"
      columnas={columnas}
      claveFila={(fila) => fila.id}
      rutaCrear="/proveedores/nuevo"
      rutaDetalle={(fila) => '/proveedores/' + fila.id}
      etiquetaEstado={(fila) => fila.estado}
      placeholderBusqueda="Buscar proveedor..."
    />
  );
}
