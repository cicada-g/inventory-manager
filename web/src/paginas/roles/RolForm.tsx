import { useParams } from 'react-router-dom';
import { FormularioCatalogo } from '../../componentes/FormularioCatalogo';
import type { CampoFormulario } from '../../componentes/catalogo';

export function RolForm() {
  const { id } = useParams();

  const campos: CampoFormulario[] = [
    { nombre: 'nombre', etiqueta: 'Nombre del rol', tipo: 'texto', requerido: true },
    { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'area' },
  ];

  return (
    <FormularioCatalogo
      ruta="/roles"
      titulo="Crear rol personalizado"
      campos={campos}
      idEdicion={id ? Number(id) : undefined}
      rutaListado="/roles"
      mensajeExito="Rol creado correctamente."
    />
  );
}
