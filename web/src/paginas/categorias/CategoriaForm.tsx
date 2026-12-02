import { useEffect, useState } from 'react';
import { api } from '../../api/cliente';
import { FormularioCatalogo } from '../../componentes/FormularioCatalogo';
import type { CampoFormulario } from '../../componentes/catalogo';
import { useParams } from 'react-router-dom';

export function CategoriaForm() {
  const { id } = useParams();
  const [opciones, setOpciones] = useState<{ valor: number; etiqueta: string }[]>([]);

  useEffect(() => {
    api<any>('/categorias?size=100')
      .then((respuesta) => {
        const lista = (respuesta.categorias ?? []) as any[];
        setOpciones(
          lista
            .filter((c) => String(id) === '' || c.id !== Number(id))
            .map((c) => ({ valor: c.id, etiqueta: c.nombre })),
        );
      })
      .catch(() => undefined);
  }, [id]);

  const campos: CampoFormulario[] = [
    { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto', requerido: true },
    { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'area' },
    {
      nombre: 'categoriaPadreId',
      etiqueta: 'Categoría padre',
      tipo: 'select',
      opciones,
      ayuda: 'Opcional: permite organizar los productos en una jerarquia.',
    },
  ];

  return (
    <FormularioCatalogo
      ruta="/categorias"
      titulo={id ? 'Editar categoría' : 'Registrar categoría'}
      campos={campos}
      idEdicion={id ? Number(id) : undefined}
      rutaListado="/categorias"
      mensajeExito="Categoría guardada correctamente."
    />
  );
}
