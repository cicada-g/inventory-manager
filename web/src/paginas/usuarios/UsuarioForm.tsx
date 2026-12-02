import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../../api/cliente';
import { FormularioCatalogo } from '../../componentes/FormularioCatalogo';
import type { CampoFormulario } from '../../componentes/catalogo';

export function UsuarioForm() {
  const { id } = useParams();
  const [roles, setRoles] = useState<{ valor: number; etiqueta: string }[]>([]);

  useEffect(() => {
    api<any>('/roles?size=50')
      .then((r) => setRoles(((r.roles ?? []) as any[]).map((rol) => ({ valor: rol.id, etiqueta: rol.nombre }))))
      .catch(() => undefined);
  }, []);

  const campos: CampoFormulario[] = [
    { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto', requerido: true },
    { nombre: 'apellidos', etiqueta: 'Apellidos', tipo: 'texto', requerido: true },
    { nombre: 'correo', etiqueta: 'Correo', tipo: 'email', requerido: true },
    { nombre: 'telefono', etiqueta: 'Teléfono', tipo: 'texto' },
    {
      nombre: 'contrasena',
      etiqueta: 'Contraseña',
      tipo: 'contrasena',
      requerido: !id,
      ayuda: id ? 'Dejalo vacio para conservar la contraseña actual.' : 'Minimo 8 caracteres.',
    },
    { nombre: 'rolId', etiqueta: 'Rol en este negocio', tipo: 'select', opciones: roles, requerido: true },
  ];

  return (
    <FormularioCatalogo
      ruta="/usuarios"
      titulo={id ? 'Editar usuario' : 'Registrar usuario'}
      campos={campos}
      idEdicion={id ? Number(id) : undefined}
      rutaListado="/usuarios"
      mensajeExito="Usuario guardado correctamente."
    />
  );
}
