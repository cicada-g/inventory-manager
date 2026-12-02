import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../../api/cliente';
import { FormularioCatalogo } from '../../componentes/FormularioCatalogo';
import type { CampoFormulario } from '../../componentes/catalogo';

export function AlmacenForm() {
  const { id } = useParams();
  const [usuarios, setUsuarios] = useState<{ valor: number; etiqueta: string }[]>([]);

  useEffect(() => {
    api<any>('/usuarios?size=100')
      .then((respuesta) =>
        setUsuarios(
          ((respuesta.usuarios ?? []) as any[]).map((u) => ({
            valor: u.id,
            etiqueta: u.nombreCompleto,
          })),
        ),
      )
      .catch(() => undefined);
  }, []);

  const campos: CampoFormulario[] = [
    { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto', requerido: true },
    {
      nombre: 'codigo',
      etiqueta: 'Código',
      tipo: 'texto',
      requerido: true,
      ayuda: 'Identificador corto del almacen, unico en el negocio.',
    },
    { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'area' },
    { nombre: 'direccion', etiqueta: 'Dirección', tipo: 'texto' },
    {
      nombre: 'responsableId',
      etiqueta: 'Responsable',
      tipo: 'select',
      opciones: usuarios,
      ayuda: 'Debe ser un usuario vinculado a este negocio.',
    },
  ];

  return (
    <FormularioCatalogo
      ruta="/almacenes"
      titulo={id ? 'Editar almacén' : 'Registrar almacén'}
      campos={campos}
      idEdicion={id ? Number(id) : undefined}
      rutaListado="/almacenes"
      mensajeExito="Almacén guardado correctamente."
    />
  );
}
